import React, { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from './LocalizedText';
import { View } from 'react-native';
import type { Action, Tree } from './engine';
import { Button, Card, Chip, Field, u } from './ui';
import { adaptivePlan, canApplyAdaptivePlan, defaultRoutines, FocusRoutine, persistRoutineEditWhenReady, ROUTINE_KEY, validRoutines } from './routineModel';

export function useFocusRoutines() {
  const [routines, setRoutines] = useState<FocusRoutine[]>(defaultRoutines);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<FocusRoutine['id'] | null>(null);
  const [minutes, setMinutes] = useState('25');
  const [mode, setMode] = useState<FocusRoutine['mode']>('pomodoro');
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const saveLock = useRef(false);
  useEffect(() => {
    let live = true;
    void AsyncStorage.getItem(ROUTINE_KEY).then(raw => {
      if (!live) return;
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (!validRoutines(parsed)) throw new Error('Invalid routines');
        setRoutines(parsed);
      }
      setLoadError(null);
      setLoaded(true);
    }).catch(() => { if (live) { setLoaded(false); setLoadError('Saved routines could not be read. They were left untouched.'); } });
    return () => { live = false; };
  }, [retry]);
  const save = async (starting: boolean) => {
    if (!editing || saveLock.current || starting || !loaded || loadError) return;
    const value = Number(minutes);
    if (!/^\d+$/.test(minutes.trim()) || !Number.isInteger(value) || value < 5 || value > 180) { setError('Enter a whole number from 5 to 180 minutes.'); return; }
    saveLock.current = true;
    try {
      setBusy(true);
      const next = await persistRoutineEditWhenReady(loaded && !loadError, routines, editing, value, mode, AsyncStorage.setItem.bind(AsyncStorage));
      setRoutines(next); setEditing(null); setError(null);
    } catch { setError('Routine could not be saved on this device. Please retry.'); }
    finally { saveLock.current = false; setBusy(false); }
  };
  return { routines, loaded, loadError, setLoadError, editing, setEditing, minutes, setMinutes, mode, setMode, error, setError, busy, setRetry, setLoaded, save };
}
export function FocusRoutines({ dispatch, starting, active, trees, tags, now, model }: { dispatch: (action: Action) => void; starting: boolean; active: boolean; trees: readonly Tree[]; tags: readonly string[]; now: number; model: ReturnType<typeof useFocusRoutines> }) {
  const { routines, loaded, loadError, setLoadError, editing, setEditing, minutes, setMinutes, mode, setMode, error, setError, busy, setRetry, setLoaded, save } = model;
  const plan = useMemo(() => loaded && !loadError ? adaptivePlan(trees, tags, now) : null, [trees, tags, loaded, loadError, Math.floor(now / 60_000)]);
  const applyPlan = () => {
    if (!loaded || loadError) return;
    const fresh = adaptivePlan(trees, tags, Date.now());
    if (!canApplyAdaptivePlan(plan, tags, active, starting)) {
      if (!active && !starting) setError('That suggestion is no longer available. Review the updated plan.');
      return;
    }
    if (!fresh || fresh.minutes !== plan.minutes || fresh.mode !== plan.mode || fresh.tag !== plan.tag || fresh.nextAt !== plan.nextAt) {
      setError('Your suggestion has changed. Review the updated plan before applying it.');
      return;
    }
    dispatch({ type: 'choose', minutes: plan.minutes, mode: plan.mode, tag: plan.tag });
    setError(null);
  };
  return <Card><Text style={u.h2}>Focus routines</Text><Text style={u.body}>Choose a starting rhythm, then adjust it to fit your day. Changes stay on this device.</Text>
    {plan && <View style={{ gap: 7, paddingVertical: 8 }}><Text style={u.h2}>Suggested from your sessions</Text><Text style={u.body}>{`Try a ${plan.minutes}-minute Countdown for ${plan.tag}. Your strongest observed start is ${new Date(plan.nextAt).toLocaleString(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.`}</Text><Text style={u.muted}>{`Based on ${plan.evidence} matching sessions in the last 90 days. Applying this selects Countdown and ${plan.tag} for your next timer. This is a suggestion, not a guarantee. Your saved routines stay as they are.`}</Text><Button secondary disabled={active || starting} onPress={applyPlan}>Use suggested plan for next session</Button></View>}
    {starting && <Text accessibilityRole="alert" style={u.body}>Starting your session. Routine changes are paused.</Text>}
    {loadError && <Text accessibilityRole="alert" style={u.error}>{loadError}</Text>}
    {error && <Text accessibilityRole="alert" style={u.error}>{error}</Text>}
    {loadError && <Button secondary onPress={() => { setLoaded(false); setLoadError(null); setError(null); setRetry(n => n + 1); }}>Retry loading routines</Button>}
    {!loaded && !loadError ? <Text style={u.muted}>Loading routines…</Text> : loadError ? null : routines.map(r => <View key={r.id} style={{ gap: 7, paddingVertical: 6 }}>
      <Text style={u.h2}>{r.name}</Text><Text style={u.body}>{r.minutes} minutes · {r.mode === 'pomodoro' ? 'Pomodoro' : 'Countdown'}</Text>
      <View style={u.row}><Button secondary disabled={starting || busy || !!editing} onPress={() => { dispatch({ type: 'choose', minutes: r.minutes, mode: r.mode }); setError(null); }}>{`Use ${r.name}`}</Button><Button secondary disabled={starting || busy} onPress={() => { setEditing(editing === r.id ? null : r.id); setMinutes(String(r.minutes)); setMode(r.mode); setError(null); }}>{editing === r.id ? 'Cancel edit' : `Edit ${r.name}`}</Button></View>
      {editing === r.id && <View style={{ gap: 9 }}><Field accessibilityLabel={`${r.name} focus minutes`} keyboardType="number-pad" maxLength={3} editable={!starting && !busy} value={minutes} onChangeText={setMinutes}/><View style={u.row}><Chip disabled={starting || busy} selected={mode === 'countdown'} onPress={() => setMode('countdown')}>Countdown</Chip><Chip disabled={starting || busy} selected={mode === 'pomodoro'} onPress={() => setMode('pomodoro')}>Pomodoro</Chip></View><Button disabled={starting || busy} onPress={() => void save(starting)}>{`Save ${r.name} routine`}</Button></View>}
    </View>)}
  </Card>;
}
