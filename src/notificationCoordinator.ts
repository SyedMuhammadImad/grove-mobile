import { Session, deadline, targetDeadline } from './engine';
export const NOTICE_PREFIX = 'grove-complete-';
export type ScheduledNotice = { identifier: string; sessionId?: string; endsAt?: number };
export interface NoticeAdapter {
  supported: boolean;
  granted(): Promise<boolean>;
  list(): Promise<ScheduledNotice[]>;
  cancel(identifier: string): Promise<void>;
  schedule(session: Session): Promise<void>;
}
export type NoticeStatus = 'off' | 'scheduled' | 'permission-needed' | 'unavailable' | 'error';
export class NotificationCoordinator {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private adapter: NoticeAdapter, private now = Date.now) {}
  sync(session: Session | null, enabled: boolean): Promise<NoticeStatus> {
    const run = this.queue.catch(() => undefined).then(async (): Promise<NoticeStatus> => {
      if (!this.adapter.supported) return enabled ? 'unavailable' : 'off';
      try {
        const notices = (await this.adapter.list()).filter(n => n.identifier.startsWith(NOTICE_PREFIX));
        const effective = session ? { ...session, endsAt: session.targetMinutes === undefined ? deadline(session) : targetDeadline(session) } : null;
        const wanted = enabled && effective && effective.endsAt > this.now() ? effective : null;
        const allowed = wanted ? await this.adapter.granted() : false;
        const keep = allowed && wanted ? notices.find(n => n.sessionId === wanted.id && n.endsAt === wanted.endsAt) : undefined;
        for (const n of notices) if (n.identifier !== keep?.identifier) await this.adapter.cancel(n.identifier);
        if (!wanted) return 'off';
        if (!allowed) return 'permission-needed';
        if (!keep) await this.adapter.schedule(wanted);
        return 'scheduled';
      } catch { return 'error'; }
    });
    this.queue = run;
    return run;
  }
}
