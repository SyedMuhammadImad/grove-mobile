import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { deviceTools } from './blocking';
import type { GroveState } from './engine';
import { QuietState, quietLabel, quietPlan } from './quietPlan';
import { Text } from './LocalizedText';
import { Card, Button, u } from './ui';

type Action = 'access' | 'alarms' | 'apps' | 'enable' | 'disable' | 'sync';
export function useQuietTimer(state: GroveState | null | undefined, now: number) {
  const [status, setStatus] = useState<QuietState>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const queue = useRef(Promise.resolve());
  const { session, end } = quietPlan(state?.active ?? null, now);
  const available = Platform.OS === 'android' && !!deviceTools?.quietTimer && !!state;
  const run = useCallback((action: Action) => {
    if (!available) return;
    if (action !== 'sync') setBusy(true);
    // Apply changes in order, even on rapid start/stop or returning from Settings.
    queue.current = queue.current.then(async () => {
      try {
        if (action !== 'sync') await deviceTools!.quietTimer!(action, session, end);
        setStatus(await deviceTools!.quietTimer!('sync', session, end));
        setFailed(false);
      } catch {
        setFailed(true);
      } finally {
        if (action !== 'sync') setBusy(false);
      }
    });
  }, [available, session, end]);
  useEffect(() => {
    if (!available) return;
    run('sync');
    const listener = AppState.addEventListener('change', next => {
      if (next === 'active') run('sync');
    });
    return () => listener.remove();
  }, [available, run]);
  return { status, failed, busy, run, visible: available && (failed || status?.supported),
    label: quietLabel(status, failed, !!session) };
}

export function QuietSettings({ quiet }: { quiet: ReturnType<typeof useQuietTimer> }) {
  const { status, failed, busy, run } = quiet;
  return <Card>
    <Text style={u.body}>Silence app alerts during focus with Do Not Disturb. You can still open apps. Grove never reads your messages.</Text>
    <Text style={u.body}>Quiet mode stays on during pauses and ends when you stop or reach your goal. Alarms, media, starred contacts, repeat calls and urgent alerts may still come through.</Text>
    {failed && <>
      <Text style={u.body}>Check Do Not Disturb in Android settings. Turn off Grove focus there if needed.</Text>
      <Button disabled={busy} onPress={() => run('sync')}>Try again</Button>
    </>}
    {status && (!status.access ?
      <Button disabled={busy} onPress={() => run('access')}>Allow Do Not Disturb</Button> :
      !status.exact ? <>
        <Text style={u.body}>Allow alarms so Grove can end quiet mode when your screen is locked.</Text>
        <Button disabled={busy} onPress={() => run('alarms')}>Allow timer alarms</Button>
      </> : status.configured && !status.ready ?
        <Text style={u.body}>Turn on Grove focus in Android settings to use this rule.</Text> :
        (!status.enabled || !status.configured) ?
          <Button disabled={busy} onPress={() => run('enable')}>Turn on quiet mode</Button> : null)}
    {status?.configured && <>
      <Text style={u.h2}>Allowed apps</Text>
      <Text style={u.body}>In Do Not Disturb, look for Apps. Add apps to hear their alerts. Remove them to silence them again. Options vary by phone.</Text>
      <Text style={u.body}>No Apps list? Open the app’s notification settings and look for Override Do Not Disturb.</Text>
      {!status.perMode && <Text style={u.body}>These choices may also apply outside Grove when Do Not Disturb is on.</Text>}
      <Button disabled={busy} secondary onPress={() => run('apps')}>Choose allowed apps</Button>
    </>}
    {status?.enabled && <Button secondary disabled={busy} onPress={() => run('disable')}>Turn off quiet mode</Button>}
  </Card>;
}
