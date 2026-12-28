import React, { useEffect, useRef, useState } from 'react';
import { Text } from './LocalizedText';
import { AppState, Platform, View } from 'react-native';
import { deviceTools } from './blocking';
import { Button, Card, Chip, u } from './ui';
import { UsageController, usageRangeChanged, type UsageState } from './usageInsights';
export function ScreenTimeReport({ now }: { now: number }) {
  const [days, setDays] = useState<1 | 7>(1), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);
  const localDay = new Date(now).toDateString();
  const [usage, setUsage] = useState<UsageState>({ status: 'loading', report: null, range: 1, day: localDay });
  const controller = useRef<UsageController | null>(null);
  if (!controller.current) controller.current = new UsageController(1, localDay, setUsage);
  const opening = useRef(false);
  const read = (range: 1 | 7, day = localDay) => {
    if (!deviceTools?.getUsageReport) return;
    setError('');
    void controller.current!.read(range, day, n => deviceTools!.getUsageReport(n), Date.now);
  };
  useEffect(() => { if (Platform.OS !== 'android' || !requested) return; read(days, localDay); const sub = AppState.addEventListener('change', state => { if (state === 'active') read(days, localDay); }); return () => { controller.current?.cancel(); sub.remove(); }; }, [days, localDay, requested]);
  const visible = usage.range === days && usage.day === localDay ? usage : { status: 'loading' as const, report: null };
  const report = visible.report;
  const totalUsageMs = report?.apps.reduce((sum, app) => sum + app.milliseconds, 0) ?? 0;
  if (Platform.OS === 'web' || !deviceTools) return <Card><Text style={u.h2}>Screen-time perspective</Text><Text style={u.body}>Phone usage reports require Grove’s native app and your phone’s permission.</Text></Card>;
  if (Platform.OS === 'android' && !requested) return <Card>
    <Text style={u.h2}>Optional screen-time report</Text>
    <Text style={u.body}>With Usage Access, Grove reads which apps you use and when you open and leave them to estimate time per app. This report stays on your phone and is excluded from backups, account sync and leaderboards. You can revoke Usage Access in Android Settings. The timer works without it.</Text>
    <Button onPress={() => setRequested(true)}>View usage report</Button>
  </Card>;
  return <Card><Text style={u.h2}>Your phone, in perspective</Text><Text style={u.body}>Usage reports stay in the device’s private report view, outside Grove backups, sync and leaderboards.</Text>
    <View style={u.row}>{([1, 7] as const).map(n => <Chip key={n} selected={days === n} disabled={Platform.OS === 'ios' && busy} onPress={() => { if (!usageRangeChanged(days, n)) return; controller.current?.invalidate(n, localDay); setDays(n); }}>{n === 1 ? 'Today' : 'Seven days'}</Chip>)}</View>
    {Platform.OS === 'ios' ? <><Text style={u.body}>Apple renders your activity privately in a Screen Time report. Screen Time authorization is required.</Text><Button disabled={busy} onPress={() => { if (opening.current) return; opening.current = true; setBusy(true); setError(''); void deviceTools!.presentUsageReport(days).catch(() => setError('Private Screen Time report could not be opened. Check Screen Time authorization.')).finally(() => { opening.current = false; setBusy(false); }); }}>Open private Screen Time report</Button></> : visible.status === 'loading' ? <Text style={u.body}>Reading phone usage…</Text> : visible.status === 'authorized' && report ? <><Text style={u.metric}>{Math.round(totalUsageMs / 60_000)} min</Text><Text style={u.muted}>Estimated foreground use across returned apps · Android may omit older events or count multi-window activity differently. Top 15 apps shown below.</Text>{report.apps.slice(0, 15).map(app => <View key={app.id} style={u.between}><Text verbatim style={[u.small, { flex: 1 }]}>{app.name}</Text><Text style={u.pill}>{`${Math.round(app.milliseconds / 60_000)} min · ${totalUsageMs ? Math.round(app.milliseconds / totalUsageMs * 100) : 0}%`}</Text></View>)}{!report.apps.length && <Text style={u.body}>Android has no retained usage events for this range.</Text>}<Button secondary onPress={() => read(days)}>Refresh usage</Button></> : visible.status === 'error' ? <><Text style={u.body}>Usage data could not be read. Try again.</Text><Button secondary onPress={() => read(days)}>Retry usage report</Button></> : <><Text style={u.body}>Optional Usage Access lets Grove read Android’s app usage events for this report. Grove estimates time per app on this phone only. Revoke it at any time in your phone’s settings.</Text><Button onPress={() => void deviceTools!.authorizeUsage().catch(() => setError('Usage settings could not be opened.'))}>Choose usage access in Settings</Button></>}
    {!!error && <Text accessibilityRole="alert" style={u.error}>{error}</Text>}
  </Card>;
}
