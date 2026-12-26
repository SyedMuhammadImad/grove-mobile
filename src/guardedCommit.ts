// Local backup merge must not publish progress after account consent changes
// while the durable write is pending.
export async function guardedCommit<T>(previous: T, next: T, save: (value: T) => Promise<void>, guard?: () => void, publish?: (value: T) => void): Promise<void> {
  if (!guard) {
    await save(next);
    publish?.(next);
    return;
  }
  guard?.();
  try {
    await save(next);
    guard?.();
    publish?.(next);
  } catch (cause) {
    try { await save(previous); }
    catch {
      try { await save(previous); }
      catch { throw new Error('Cloud sync stopped, but local progress could not be restored. Retry saving your forest before syncing again.'); }
    }
    throw cause;
  }
}
