import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cloudClient } from './cloud';
import { useGrove } from './useGrove';
type Pending = { id: string; begun: boolean };
export function useSoloRanking(uid: string | null, enabled: boolean, grove: ReturnType<typeof useGrove>) {
  const [status, setStatus] = useState('Off');
  const current = useRef({ uid, enabled, grove }); current.current = { uid, enabled, grove };
  const pending = useRef<{ uid: string | null; loaded: boolean; items: Pending[] }>({ uid: null, loaded: false, items: [] });
  const running = useRef(false), runner = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    pending.current = { uid, loaded: false, items: [] }; setStatus(enabled ? 'Waiting for a session' : 'Off');
    if (!uid) return;
    void AsyncStorage.getItem(`grove.ranking.${uid}`).then(raw => {
      if (current.current.uid !== uid) return;
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed) || parsed.length > 64 || parsed.some(p => !p || typeof p.id !== 'string' || !/^[a-zA-Z0-9-]{1,150}$/.test(p.id) || typeof p.begun !== 'boolean')) throw new Error('Invalid ranking queue');
      pending.current = { uid, loaded: true, items: parsed }; void runner.current();
    }).catch(() => { if (current.current.uid === uid) setStatus('Ranking history could not be read. Local focus is unaffected.'); });
  }, [uid]);
  runner.current = async () => {
    const { uid: owner, enabled: allowed } = current.current;
    if (!owner || !allowed || !cloudClient || running.current || !pending.current.loaded || pending.current.uid !== owner || AppState.currentState !== 'active') return;
    running.current = true;
    const check = () => { if (current.current.uid !== owner || !current.current.enabled) throw new Error('Account or ranking consent changed'); };
    const save = async (items: Pending[]) => { check(); await AsyncStorage.setItem(`grove.ranking.${owner}`, JSON.stringify(items)); check(); pending.current.items = items; };
    const call = async (action: string, payload: object) => { check(); const { data, error } = await cloudClient!.rpc('grove_solo', { action, payload }); check(); if (error || data?.error) throw error ?? new Error(data.error); return data; };
    try {
      const state = current.current.grove.getCurrent(); if (!state) return;
      let awaitingCredit = false;
      for (const item of [...pending.current.items]) {
        if (state.active?.id === item.id) continue;
        const tree = state.trees.find(t => t.id === item.id);
        const result = await call('finish', { id: item.id, outcome: tree?.outcome ?? 'withered', minutes: tree?.minutes ?? 0 });
        if (result.status === 'pending') awaitingCredit = true;
        else await save(pending.current.items.filter(p => p.id !== item.id));
      }
      const active = current.current.grove.getCurrent()?.active;
      if (active && !active.roomId && !awaitingCredit) {
        let item = pending.current.items.find(p => p.id === active.id);
        const recent = Date.now() - active.startedAt >= 0 && Date.now() - active.startedAt <= 30_000;
        if (!item && recent && pending.current.items.length < 64) { item = { id: active.id, begun: false }; await save([...pending.current.items, item]); }
        if (item && !item.begun) {
          // Never start a server timer late and retrospectively label offline elapsed time verified.
          if (!recent) await save(pending.current.items.filter(p => p.id !== active.id));
          else { await call('begin', { id: active.id, target: active.mode === 'stopwatch' ? 1 : active.targetMinutes ?? active.minutes, cap: active.minutes }); await save(pending.current.items.map(p => p.id === active.id ? { ...p, begun: true } : p)); }
        }
      }
      check(); setStatus(pending.current.items.length ? 'Online session registered; result pending' : 'Up to date');
    } catch { if (current.current.uid === owner) setStatus('Waiting for connection; local focus is safe'); }
    finally { running.current = false; }
  };
  useEffect(() => {
    if (!uid || !enabled) { setStatus('Off'); return; }
    void runner.current(); const timer = setInterval(() => void runner.current(), 5000);
    const sub = AppState.addEventListener('change', value => { if (value === 'active') void runner.current(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [uid, enabled, grove.state?.active?.id, grove.state?.trees]);
  return status;
}
