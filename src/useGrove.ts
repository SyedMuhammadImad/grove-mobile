import { useCallback, useEffect, useRef, useState } from 'react';
import { platformState } from './platformState';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Action, GroveState, Session, Species, Tree, STORAGE_KEY, parseSaved, reduce } from './engine';
import { startTransaction } from './startTransaction';
import { guardedCommit } from './guardedCommit';

const restore = (raw: string | null) => platformState(parseSaved(raw), Platform.OS);

export function useGrove() {
  const [state, setState] = useState<GroveState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [completion, setCompletion] = useState<Tree | null>(null);
  const [now, setNow] = useState(Date.now());
  const [retrySave, setRetrySave] = useState(0);
  const [starting, setStarting] = useState(false);
  const [operationError, setOperationError] = useState<string | null>(null);
  const startLock = useRef(false);
  const current = useRef<GroveState | null>(null);
  const mounted = useRef(true);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const writeVersion = useRef(0);
  const save = useCallback((value: GroveState & { pendingStart?: Session }) => {
    const version = ++writeVersion.current;
    const raw = JSON.stringify(value);
    if (mounted.current) setSaveStatus('saving');
    const task = writeQueue.current.catch(() => undefined).then(async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, raw);
        if (mounted.current && version === writeVersion.current) setSaveStatus('saved');
      } catch (cause) {
        if (mounted.current && version === writeVersion.current) setSaveStatus('error');
        throw cause;
      }
    });
    writeQueue.current = task.catch(() => undefined);
    return task;
  }, []);
  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const saved = parseSaved(await AsyncStorage.getItem(STORAGE_KEY));
      const loaded = platformState(saved, Platform.OS);
      if (mounted.current && saved !== loaded) setOperationError('This Android version no longer blocks apps or websites. Protection and schedules are off. Existing timers keep their original deadlines.');
      const settled = reduce(loaded, { type: 'tick', now: Date.now() });
      if (!mounted.current) return;
      current.current = settled; setState(settled); setNow(Date.now());
      if (settled.trees.length > loaded.trees.length) setCompletion(settled.trees.at(-1)!);
    } catch { if (mounted.current) setLoadError(true); }
  }, []);
  const dispatch = useCallback((action: Action) => {
    if (!current.current || startLock.current) return;
    const previous = current.current;
    const next = platformState(reduce(previous, action), Platform.OS);
    if (next === previous) return;
    current.current = next; setState(next);
    if (next.trees.length > previous.trees.length) setCompletion(next.trees.at(-1)!);
  }, []);
  const begin = useCallback(async (prepare: (session: Session) => Promise<void>, cleanup: (id: string) => Promise<void>, options?: { id: string; now: number; minutes: number; roomId: string; offset: number; species?: Species }) => {
    if (startLock.current || !current.current || current.current.active) return;
    startLock.current = true; setStarting(true); setOperationError(null);
    try {
      const id = options?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const prior = options ? reduce(current.current, { type: 'choose', minutes: options.minutes, mode: 'countdown' }) : current.current;
      const next = await startTransaction(prior, options?.now ?? Date.now(), id, { write: save, prepare, cleanup }, options?.roomId, options?.offset, options?.species);
      current.current = next;
      if (mounted.current) setState(next);
    } catch (e) {
      if (mounted.current) setOperationError(e instanceof Error ? e.message : 'The session could not start. Please try again.');
    } finally {
      startLock.current = false; if (mounted.current) setStarting(false);
    }
  }, [save]);
  const end = useCallback(async (cleanup: (id: string) => Promise<void>, finish = false) => {
    if (startLock.current || !current.current?.active) return;
    startLock.current = true; setStarting(true); setOperationError(null);
    const id = current.current.active.id;
    try {
      const previous = current.current;
      const next = reduce(previous, { type: finish ? 'finish' : 'abandon', now: Date.now() });
      await save(next);
      current.current = next;
      if (mounted.current) { setState(next); setCompletion(next.trees.at(-1)!); }
      try { await cleanup(id); } catch { setOperationError('Your session ended, but app access could not be confirmed. Check your phone’s blocking controls.'); }
    } catch { if (mounted.current) setOperationError('The session could not be saved as ended. Please retry before closing Grove.'); }
    finally { startLock.current = false; if (mounted.current) setStarting(false); }
  }, [save]);
  const replace = useCallback(async (next: GroveState, notify = false) => {
    if (startLock.current) throw new Error('Wait for the current operation to finish.');
    if (current.current?.active && current.current.active.id !== next.active?.id && !notify) throw new Error('Finish your session before replacing progress.');
    startLock.current = true; setStarting(true);
    try { const checked = restore(JSON.stringify(next)); await save(checked); current.current = checked; if (mounted.current) { setState(checked); if (notify && checked.trees.length) setCompletion(checked.trees.at(-1)!); } }
    finally { startLock.current = false; if (mounted.current) setStarting(false); }
  }, [save]);
  const configure = useCallback(async (update: (previous: GroveState) => Promise<GroveState>, rollback: (previous: GroveState) => Promise<void>, commitGuard?: () => void) => {
    if (startLock.current || !current.current || current.current.active) throw new Error('Finish the current operation or focus session first.');
    startLock.current = true; setStarting(true); const previous = current.current;
    try {
      const next = restore(JSON.stringify(await update(previous)));
      await guardedCommit(previous, next, save, commitGuard, committed => { current.current = committed; if (mounted.current) setState(committed); });
    } catch (cause) {
      try { await rollback(previous); } catch { throw new Error('Protection settings could not be restored. Check your phone’s Screen Time settings.'); }
      throw cause;
    } finally { startLock.current = false; if (mounted.current) setStarting(false); }
  }, [save]);
  useEffect(() => {
    mounted.current = true; void load();
    return () => { mounted.current = false; };
  }, [load]);
  useEffect(() => {
    const tick = () => { const time = Date.now(); setNow(time); dispatch({ type: 'tick', now: time }); };
    const timer = setInterval(tick, 1000);
    const listener = AppState.addEventListener('change', next => { if (next === 'active') tick(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, [dispatch]);
  useEffect(() => {
    if (!state) return;
    void save(state).catch(() => undefined);
  }, [state, retrySave, save]);
  return { state, now, dispatch, completion, dismissCompletion: () => setCompletion(null),
    begin, end, replace, configure, getCurrent: () => current.current, isBusy: () => startLock.current, starting, operationError, dismissError: () => setOperationError(null),
    loadError, retryLoad: load, saveStatus, retrySave: () => setRetrySave(x => x + 1) };
}
