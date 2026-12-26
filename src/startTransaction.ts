import { GroveState, Session, Species, reduce } from './engine';
export async function startTransaction(previous: GroveState, now: number, id: string, services: {
  write: (state: GroveState & { pendingStart?: Session }) => Promise<void>;
  prepare: (session: Session) => Promise<void>;
  cleanup: (id: string) => Promise<void>;
}, roomId?: string, roomOffsetMs?: number, roomSpecies?: Species): Promise<GroveState> {
  const next = reduce(previous, { type: 'start', now, id, roomId, roomOffsetMs, roomSpecies });
  if (next === previous) return previous;
  try {
    await services.write({ ...previous, pendingStart: next.active! });
    await services.prepare(next.active!);
    await services.write(next);
    return next;
  } catch (cause) {
    let cleanupFailed = false;
    try { await services.cleanup(id); } catch { cleanupFailed = true; }
    try { await services.write(previous); } catch { /* Existing pending record remains non-creditable. */ }
    if (cleanupFailed) throw new Error('Session could not start. Open your phone’s blocking controls to check that access is restored.');
    throw cause;
  }
}
