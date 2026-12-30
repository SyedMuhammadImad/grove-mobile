import { Session, extending, targetDeadline } from './engine';

export type QuietState = {
  supported: boolean; access: boolean; exact: boolean; enabled: boolean;
  configured: boolean; ready: boolean; scheduled: boolean; perMode: boolean;
};

export function quietPlan(active: Session | null, now: number) {
  const end = active ? targetDeadline(active) : 0;
  if (!active || extending(active, now) || !Number.isSafeInteger(end) || end <= now || end - now > 185 * 60000)
    return { session: '', end: 0 };
  return { session: active.id, end };
}

export function quietLabel(state: QuietState | undefined, failed: boolean, running: boolean) {
  if (failed || !state) return 'Check settings';
  if (!state.enabled) return 'Off';
  if (!state.access || !state.exact || !state.ready || (running && !state.scheduled)) return 'Check settings';
  return running ? 'Scheduled' : 'On';
}
