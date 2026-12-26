import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { GroveState, Session, getStats, dayKey, deadline, targetDeadline } from './engine';
import { alertsSupported, notifications, requestAlerts, syncReminder } from './notifications';
import { CATALOG } from './catalog';
import { NoticeStatus } from './notificationCoordinator';
import { blocker, BlockingStatus, blockingAvailable, InstalledApp } from './blocking';

export function useFocusServices(state: GroveState | null) {
  const [reminderStatus, setReminderStatus] = useState<NoticeStatus>('off');
  const [noticeStatus, setNoticeStatus] = useState<NoticeStatus>('off');
  const [blockingStatus, setBlockingStatus] = useState<BlockingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [revision, setRevision] = useState(0);
  const current = useRef(state); current.current = state;
  const widgetQueue = useRef<Promise<unknown>>(Promise.resolve());
  const preparing = useRef<string | null>(null);
  const statusRead = useRef(0);
  const refreshBlocking = async () => {
    if (!blocker) return;
    const read = ++statusRead.current;
    try { const status = await blocker.getStatus(); if (read === statusRead.current) setBlockingStatus(status); }
    catch { if (read === statusRead.current) { setBlockingStatus(null); setError('Blocking status could not be read. Open blocking settings to check your permissions.'); } }
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', next => { if (next === 'active') { void refreshBlocking(); setRevision(n => n + 1); } });
    void refreshBlocking(); return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!state) return;
    if (state.active?.id === preparing.current) preparing.current = null;
    let alive = true;
    void notifications.sync(state.active, state.alerts).then(status => { if (alive) setNoticeStatus(status); });
    // Only committed blocking sessions may retain shields after a restart.
    if (blocker) void (async () => {
      let read = ++statusRead.current;
      try {
        const status = await blocker.getStatus();
        if (!alive) return;
        const orphanId = status.storedSessionId ?? status.activeSessionId;
        const committedId = current.current?.active?.blocking ? current.current.active.id : null;
        if (orphanId && orphanId !== committedId && orphanId !== preparing.current) {
          await blocker.endSession(orphanId);
          if (!alive) return;
          read = ++statusRead.current;
        }
        const confirmed = await blocker.getStatus();
        if (alive && read === statusRead.current) setBlockingStatus(confirmed);
      } catch { if (alive && read === statusRead.current) { setBlockingStatus(null); setError('Could not confirm app access. Check the blocking controls before leaving Grove.'); } }
    })();
    return () => { alive = false; };
  }, [state?.active?.id, state?.active?.endsAt, state?.active?.pausedAt, state?.alerts, state === null, revision]);
  useEffect(() => { if (!state) return; let alive = true; void syncReminder(state.reminderMinutes).then(status => { if (alive) setReminderStatus(status); }); return () => { alive = false; }; }, [state?.reminderMinutes, state === null, revision]);
  useEffect(() => {
    if (!state || !blocker?.updateWidget) return;
    const now = Date.now(), stats = getStats(state.trees, now), active = state.active;
    const raw = JSON.stringify({ day: dayKey(now), today: stats.today, grown: stats.grown.length, goal: state.goal, tree: CATALOG[active?.species ?? state.species].name,
      sessionId: active?.id ?? null, startedAt: active ? active.startedAt - (active.roomOffsetMs ?? 0) : null,
      endsAt: active ? deadline(active) : null, targetAt: active ? targetDeadline(active) : null, paused: active?.pausedAt !== undefined,
      mode: active?.mode ?? 'countdown', durationMs: active ? active.minutes * 60_000 : 0, targetMs: active ? (active.targetMinutes ?? active.minutes) * 60_000 : 0,
      baseEndAt: active ? active.endsAt - (active.roomOffsetMs ?? 0) : 0, pausedAt: active?.pausedAt === undefined ? 0 : active.pausedAt - (active.roomOffsetMs ?? 0), pausedMs: active?.pausedMs ?? 0 });
    widgetQueue.current = widgetQueue.current.catch(() => undefined).then(() => blocker!.updateWidget(raw)).catch(() => setError('Your forest is saved, but the home-screen widget could not refresh. Reopen Grove to retry.'));
  }, [state?.active, state?.trees, state?.species, state?.goal, revision]);
  const prepare = async (session: Session) => {
    if (!session.blocking) return;
    if (!blocker) throw new Error('App blocking needs Grove’s custom native build. Expo Go cannot load it.');
    const preparationRead = ++statusRead.current;
    const status = await blocker.getStatus().catch(error => { if (preparationRead === statusRead.current) setBlockingStatus(null); throw error; });
    if (!status.authorized) throw new Error('Authorize blocking in Settings before starting a protected session.');
    if (!status.selectedCount) throw new Error('Authorize protection and choose at least one app or supported website in Settings first.');
    if (Platform.OS === 'ios' && session.minutes < 15) throw new Error('Protected iPhone sessions need at least 15 minutes.');
    preparing.current = session.id;
    await blocker.startSession(session.id, session.endsAt - (session.roomOffsetMs ?? 0));
    const confirmationRead = ++statusRead.current;
    const confirmed = await blocker.getStatus().catch(error => { if (confirmationRead === statusRead.current) setBlockingStatus(null); throw error; });
    if (confirmed.activeSessionId !== session.id) throw new Error('The phone did not confirm app blocking. The session was not started.');
    if (confirmationRead === statusRead.current) setBlockingStatus(confirmed);
  };
  const cleanup = async (id: string) => { preparing.current = null; if (blocker) { await blocker.endSession(id); await refreshBlocking(); } };
  const enableAlerts = async () => {
    try { const granted = await requestAlerts(); if (!granted) setError(alertsSupported ? 'Allow notifications in your phone’s Settings to receive completion alerts.' : 'Completion alerts are available in the phone app, not this browser preview.'); return granted; }
    catch { setError('Notification permission could not be checked.'); return false; }
  };
  const configure = async () => {
    if (!blocker) { setError('App blocking needs a custom iPhone/Android build. It is unavailable in Expo Go and the browser.'); return; }
    if (current.current?.active) { setError('Finish your current session before changing blocked apps.'); return; }
    try {
      await blocker.authorize();
      if (Platform.OS === 'ios') await blocker.selectApps();
      else setApps(await blocker.listApps());
      await refreshBlocking();
    } catch (e) { setError(e instanceof Error ? e.message : 'Blocking setup could not finish.'); }
  };
  const selectAndroidApps = async (ids: string[]) => {
    try { await blocker?.setSelectedApps(ids); setApps([]); await refreshBlocking(); }
    catch { setError('Selected apps could not be saved.'); }
  };
  return { alertsSupported, noticeStatus, reminderStatus, enableAlerts, blockingAvailable, blockingStatus,
    configure, apps, selectAndroidApps, closeApps: () => setApps([]), prepare, cleanup,
    refreshBlocking, error, reportError: setError, dismissError: () => setError(null), retry: () => setRevision(n => n + 1) };
}
