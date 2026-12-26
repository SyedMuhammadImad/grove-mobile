export type UsageReport = { authorized: boolean; start: number; end: number; apps: { id: string; name: string; milliseconds: number }[] };
export const usageRangeChanged = (current: 1 | 7, next: 1 | 7) => current !== next;
export const usageReplyIsCurrent = (request: number, latest: number) => request === latest;
export type UsageState = { status: 'loading' | 'denied' | 'authorized' | 'error'; report: UsageReport | null; range: 1 | 7; day: string };
export class UsageController {
  state: UsageState;
  private request = 0;
  private listener: (state: UsageState) => void;
  constructor(range: 1 | 7, day: string, listener: (state: UsageState) => void) {
    this.state = { status: 'loading', report: null, range, day };
    this.listener = listener;
  }
  private publish(state: UsageState) { this.state = state; this.listener(state); }
  invalidate(range = this.state.range, day = this.state.day) {
    this.request++;
    this.publish({ status: 'loading', report: null, range, day });
  }
  cancel() { this.request++; }
  async read(range: 1 | 7, day: string, fetch: (range: 1 | 7) => Promise<unknown>, clock: () => number) {
    const current = ++this.request;
    this.publish({ status: 'loading', report: null, range, day });
    try {
      const raw = await fetch(range);
      if (current !== this.request) return;
      if (raw && typeof raw === 'object' && (raw as { authorized?: unknown }).authorized === false) {
        this.publish({ status: 'denied', report: null, range, day });
      } else {
        const result = usageInsights(raw, range, clock());
        this.publish(result ? { status: 'authorized', report: result.report, range, day } : { status: 'error', report: null, range, day });
      }
    } catch {
      if (current === this.request) this.publish({ status: 'error', report: null, range, day });
    }
  }
}

// Native usage events are estimates. Keep malformed or stale replies off screen.
export function usageInsights(value: unknown, days: 1 | 7, now: number): { report: UsageReport } | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<UsageReport>;
  if (raw.authorized !== true || !Number.isFinite(raw.start) || !Number.isFinite(raw.end) || !Number.isFinite(now) || !Array.isArray(raw.apps)) return null;
  const end = raw.end as number, start = raw.start as number;
  const expected = new Date(end);
  expected.setHours(0, 0, 0, 0);
  expected.setDate(expected.getDate() + 1 - days);
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  if (start !== expected.getTime() || end < start || end > now + 60_000 || end < now - 10 * 60_000 ||
      new Date(end).setHours(0, 0, 0, 0) !== today.getTime()) return null;
  const validApps = raw.apps.filter(app => app && typeof app.id === 'string' && app.id.length > 0 && typeof app.name === 'string' &&
    Number.isFinite(app.milliseconds) && app.milliseconds >= 0 && app.milliseconds <= (raw.end as number) - (raw.start as number))
    .map(app => ({ id: app.id, name: app.name, milliseconds: app.milliseconds }));
  if (raw.apps.length > 0 && validApps.length === 0) return null;
  const byId = new Map<string, (typeof validApps)[number]>();
  for (const app of validApps) {
    const prior = byId.get(app.id);
    if (!prior || app.milliseconds > prior.milliseconds) byId.set(app.id, app);
  }
  const apps = [...byId.values()].sort((a, b) => b.milliseconds - a.milliseconds || a.name.localeCompare(b.name));
  const report = { authorized: true, start: raw.start as number, end: raw.end as number, apps };
  return { report };
}
