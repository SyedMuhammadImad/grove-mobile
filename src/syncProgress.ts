import { exportBackup, GroveState, importBackup, initialState } from './engine';
export const progressKey = (s: GroveState) => JSON.stringify([s.trees, [...s.purchases].sort(), [...s.claimed].sort()]);
// Cloud copies contain progress only. File exports intentionally keep full settings.
export const cloudProgress = (s: GroveState) => JSON.parse(exportBackup({ ...initialState(), trees: s.trees, purchases: s.purchases, claimed: s.claimed }));
export type BackupStore = { read(): Promise<{ revision: number; progress: unknown } | null>; save(expected: number, payload: unknown): Promise<number> };
// The caller holds the local state transaction for the entire merge. Remote writes use CAS.
export async function syncProgress(current: GroveState, store: BackupStore, authorize: () => void = () => undefined): Promise<GroveState> {
  authorize();
  if (current.active) throw new Error('Finish your current session before syncing.');
  let merged = current;
  for (let attempt = 0; attempt < 3; attempt++) {
    authorize();
    const remote = await store.read();
    authorize();
    if (remote && (!Number.isSafeInteger(remote.revision) || remote.revision < 1)) throw new Error('The cloud returned an invalid backup revision.');
    merged = remote ? importBackup(merged, JSON.stringify(remote.progress)) : merged;
    authorize();
    const revision = await store.save(remote?.revision ?? 0, cloudProgress(merged));
    authorize();
    if (Number.isSafeInteger(revision) && revision > 0) return progressKey(current) === progressKey(merged) ? current : merged;
    if (revision !== 0) throw new Error('The cloud returned an invalid backup result.');
  }
  throw new Error('Another device kept changing the backup. Your local progress is safe; retry syncing.');
}
