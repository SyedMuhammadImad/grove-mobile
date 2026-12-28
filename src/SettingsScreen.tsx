import { LanguageSettings } from './LanguageSettings';
import { expo as appConfiguration } from '../app.json';
import React, { useState } from 'react';
import { Text } from './LocalizedText';
import { Platform, Pressable, Switch, View } from 'react-native';
import { GuardWindow, importBackup, validWindows, wallet } from './engine';
import { useGrove } from './useGrove';
import { useFocusServices } from './useFocusServices';
import { useSoundscape } from './sounds';
import { SoundMixSettings } from './SoundMixSettings';
import { TAG_COLORS } from './catalog';
import { Button, Card, Chip, Field, u } from './ui';
import { s } from './styles';
import { FocusSettings } from './FocusSettings';
import { blocker } from './blocking';
import { chooseBackup, shareBackup } from './transfer';
const hm = (n: number) => `${Math.floor(n / 60).toString().padStart(2, '0')}:${(n % 60).toString().padStart(2, '0')}`;
const parseHM = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3)) : NaN;
export function SettingsScreen({ g, services, audio }: { g: ReturnType<typeof useGrove>; services: ReturnType<typeof useFocusServices>; audio: ReturnType<typeof useSoundscape> }) {
  const state = g.state!, locked = !!state.active || g.starting;
  const [reminderTime, setReminderTime] = useState(hm(state.reminderMinutes ?? 540));
  const [tag, setTag] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState(''), [pending, setPending] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const [windows, setWindows] = useState<GuardWindow[]>(state.windows), [mode, setMode] = useState(state.guardMode);
  const [times, setTimes] = useState<Record<string, { start: string; end: string }>>(Object.fromEntries(state.windows.map(w => [w.id, { start: hm(w.start), end: hm(w.end) }])));
  const run = async (task: () => Promise<void>) => { if (busy) return; setBusy(true); setError(''); setNotice(''); try { await task(); } catch (e) { setError(e instanceof Error ? e.message : 'This action could not finish.'); } finally { setBusy(false); } };
  const updateWindow = (id: string, values: Partial<GuardWindow>) => setWindows(old => old.map(w => w.id === id ? { ...w, ...values } : w));
  const saveProtection = () => run(async () => {
    if (!blocker || !services.blockingStatus?.supportsSchedules) throw new Error('Scheduled blocking needs the updated native Grove app.');
    const next = windows.map(w => ({ ...w, start: parseHM(times[w.id]?.start ?? hm(w.start)), end: parseHM(times[w.id]?.end ?? hm(w.end)) }));
    if (!validWindows(next)) throw new Error('Use valid HH:MM times, at least one day, and a 15-minute or longer window. Maximum two windows.');
    const status = await blocker.getStatus();
    if (next.some(w => w.enabled) && (!status.authorized || !status.selectedCount)) throw new Error('Authorize protection and choose apps or supported websites before enabling a schedule.');
    await g.configure(async previous => {
      await blocker!.setBlockingMode(mode); await blocker!.setSchedules(JSON.stringify(next));
      return { ...previous, guardMode: mode, windows: next };
    }, async previous => { await blocker!.setBlockingMode(previous.guardMode); await blocker!.setSchedules(JSON.stringify(previous.windows)); });
    setWindows(next); await services.refreshBlocking(); setNotice('Protection settings saved on your phone.');
  });
  const [section, setSection] = useState('');
  const sections = ['Timer and breaks', 'Goals and reminders', 'Focus sounds', 'Tasks and colors', 'Language', 'Backup and restore', 'Widget and about'];
  if (!section) return <View style={s.optionList}>
    {sections.map(name => <Pressable accessibilityRole="button" key={name} style={s.optionRow} onPress={() => setSection(name)}>
      <Text style={[s.optionName,{flex:1}]}>{name}</Text><Text style={s.arrow}>›</Text>
    </Pressable>)}
  </View>;
  return <>
    <View style={{marginBottom:12}}><Button secondary disabled={busy} onPress={() => { audio.stopPreview(); setSection(''); setError(''); setNotice(''); }}>Back to settings</Button></View>
    {!!error && <Text accessibilityRole="alert" style={u.error}>{error}</Text>}{!!notice && <Text accessibilityRole="alert" style={u.body}>{notice}</Text>}
    {section === 'Timer and breaks' && <>
    <Card><Text style={u.h2}>Pause the timer</Text><View style={u.between}><Text style={[u.body, { flex: 1 }]}>Let me pause the timer</Text><Switch accessibilityLabel="Let me pause the timer" disabled={locked} value={state.allowPause} onValueChange={allowPause => g.dispatch({ type: 'choose', allowPause })}/></View><Text style={u.body}>Choose before starting. Turn this off for an uninterrupted commitment. {Platform.OS === 'android' ? 'Shared' : 'Protected and shared'} sessions always keep pauses off; allowed pauses resume after at most five minutes.</Text></Card>
    <Card><Text style={u.h2}>Extra time</Text><View style={u.between}><Text style={[u.body, { flex: 1 }]}>Keep counting after time runs out</Text><Switch accessibilityLabel="Extend countdown after target" disabled={locked} value={state.extendTimer} onValueChange={extendTimer => g.dispatch({ type: 'choose', extendTimer })}/></View><Text style={u.body}>Countdowns can continue until you finish or reach three hours. Extra minutes earn coins; each session still grows one tree. Shared rooms and Pomodoro blocks keep their fixed deadline.</Text></Card>
    <Card><Text style={u.h2}>Break times</Text><Text style={u.body}>Take a short break after each timer and a long break after every fourth timer.</Text><Text style={u.small}>Short break</Text><View style={u.row}>{[1, 3, 5, 10, 15].map(n => <Chip key={n} disabled={locked} selected={state.breakMinutes === n} onPress={() => g.dispatch({ type: 'choose', breakMinutes: n })}>{`${n} min`}</Chip>)}</View><Text style={u.small}>Long break</Text><View style={u.row}>{[10, 15, 20, 30].map(n => <Chip key={n} disabled={locked} selected={state.longBreakMinutes === n} onPress={() => g.dispatch({ type: 'choose', longBreakMinutes: n })}>{`${n} min`}</Chip>)}</View><View style={u.between}><Text style={[u.small, { flex: 1 }]}>Start the next timer automatically</Text><Switch accessibilityLabel="Auto-start next focus" disabled={locked} value={state.autoFocus} onValueChange={autoFocus => g.dispatch({ type: 'choose', autoFocus })}/></View><Text style={u.muted}>Keep Grove open for the next timer to start automatically. {Platform.OS === 'android' ? 'Pauses are limited to five minutes and are unavailable during shared sessions.' : 'Protected sessions always need an explicit start. Pauses are limited to five minutes and are unavailable during protected or shared sessions.'}</Text></Card>
    </>}
    {section === 'Goals and reminders' && <>
    {state.weeklyGoal ? <Card><Text style={u.h2}>Weekly goal</Text><Text style={u.body}>To change your weekly goal, tap Edit goal on the Focus screen.</Text></Card> : <Card><Text style={u.h2}>Daily goal</Text><View style={u.row}>{[30, 60, 90, 120].map(n => <Chip key={n} disabled={locked} selected={state.goal === n} onPress={() => g.dispatch({ type: 'choose', goal: n })}>{`${n} min`}</Chip>)}</View><Text style={u.body}>Choose how many minutes to focus each day.</Text></Card>}
    <Card><Text style={u.h2}>Daily reminder</Text><Text style={u.body}>An optional reminder at your chosen local time. Your phone may delay or silence it.</Text><Field accessibilityLabel="Daily reminder time" placeholder="09:00" value={reminderTime} onChangeText={setReminderTime} editable={!locked} maxLength={5}/><Button secondary disabled={locked || !services.alertsSupported} onPress={() => void run(async () => { const minutes = parseHM(reminderTime); if (!Number.isFinite(minutes)) throw new Error('Use a local time in HH:MM format.'); if (await services.enableAlerts()) g.dispatch({ type: 'choose', reminderMinutes: minutes }); })}>Save daily reminder</Button>{state.reminderMinutes !== null && <Button secondary disabled={locked} onPress={() => g.dispatch({ type: 'choose', reminderMinutes: null })}>Turn off daily reminder</Button>}<Text style={u.muted}>{services.reminderStatus === 'scheduled' ? `Your phone confirms a daily reminder at ${hm(state.reminderMinutes!)}.` : services.reminderStatus === 'error' ? 'Reminder could not be scheduled. Save it again or check phone settings.' : services.reminderStatus === 'permission-needed' ? 'Notification permission is off.' : services.alertsSupported ? 'Reminders are off.' : 'Reminders require the phone app.'}</Text></Card>
    <Card><FocusSettings g={g} services={services}/></Card>
    {Platform.OS !== 'android' && <Card><Text style={u.h2}>Time Guard</Text><Text style={u.body}>Repeat app and configured website protection on selected weekdays, even while Grove is closed. Overnight windows are supported. These schedules are separate from focus-session shielding.</Text><View style={u.row}>{(['blocklist', 'allowlist'] as const).map(m => <Chip key={m} disabled={locked || !services.blockingStatus?.supportsAllowlist} selected={mode === m} onPress={() => setMode(m)}>{m === 'blocklist' ? 'Block chosen apps' : 'Allow chosen apps'}</Chip>)}</View><Text style={u.muted}>{mode === 'allowlist' ? 'The apps you choose are allowed. Other launchable apps are shielded; Grove and essential system apps stay accessible. On iPhone, select individual allowed apps in Apple’s picker.' : 'Only the distractions you choose are shielded.'}</Text>
      {!services.blockingStatus?.supportsSchedules && <Text style={u.muted}>{Platform.OS === 'web' ? 'Time Guard requires the native phone app.' : 'Install the updated native build to configure Time Guard.'}</Text>}
      {windows.map(w => <View key={w.id} style={{ gap: 10, paddingTop: 12, borderTopWidth: 1, borderColor: '#E5E7DD' }}><Field accessibilityLabel={`Schedule name ${w.id}`} maxLength={24} value={w.name} editable={!locked} onChangeText={name => updateWindow(w.id, { name })}/><View style={u.row}>{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d, i) => <Chip key={i} disabled={locked} selected={w.days.includes(i)} onPress={() => updateWindow(w.id, { days: w.days.includes(i) ? w.days.filter(day => day !== i) : [...w.days, i].sort() })}>{d}</Chip>)}</View><View style={u.row}><Field accessibilityLabel={`Start time ${w.id}`} value={times[w.id]?.start ?? hm(w.start)} maxLength={5} placeholder="09:00" editable={!locked} onChangeText={start => setTimes(old => ({ ...old, [w.id]: { start, end: old[w.id]?.end ?? hm(w.end) } }))}/><Text style={u.small}>to</Text><Field accessibilityLabel={`End time ${w.id}`} value={times[w.id]?.end ?? hm(w.end)} maxLength={5} placeholder="17:00" editable={!locked} onChangeText={end => setTimes(old => ({ ...old, [w.id]: { end, start: old[w.id]?.start ?? hm(w.start) } }))}/></View><View style={u.between}><Text style={u.small}>Enabled</Text><Switch accessibilityLabel={`Enable ${w.name}`} disabled={locked} value={w.enabled} onValueChange={enabled => updateWindow(w.id, { enabled })}/></View><Button secondary disabled={locked} onPress={() => setWindows(old => old.filter(item => item.id !== w.id))}>Remove window</Button></View>)}
      <Button secondary disabled={locked || windows.length >= 2 || !services.blockingStatus?.supportsSchedules} onPress={() => { const id = `guard-${Date.now()}`; setWindows(old => [...old, { id, name: 'Quiet hours', days: [1, 2, 3, 4, 5], start: 540, end: 1020, enabled: false }]); }}>Add weekly window</Button><Button disabled={locked || busy || !services.blockingStatus?.supportsSchedules} onPress={() => void saveProtection()}>Save protection settings</Button><Text style={u.muted}>System permission remains revocable. Changing blocked apps affects focus sessions and Time Guard windows. Disable schedules here before uninstalling if you no longer want them.</Text></Card>}
    </>}
    {section === 'Focus sounds' && <>
    <Card><SoundMixSettings sound={state.sound} volume={state.volume} layers={state.layers} active={!!state.active} operationBusy={g.starting} preview={audio.preview} audible={audio.audible} audioError={audio.error} onAudio={update => g.dispatch({ type: 'audio', ...update })} onPreview={audio.togglePreview}/></Card>
    </>}
    {section === 'Tasks and colors' && <>
    <Card><Text style={u.h2}>Tasks</Text><View style={u.row}>{state.tags.map(t => <Chip key={t} disabled={locked || state.tags.length <= 1 || state.weeklyGoal?.task === t} onPress={() => g.dispatch({ type: 'tag-remove', name: t })}>{state.weeklyGoal?.task === t ? t : `${t} ×`}</Chip>)}</View><Text style={u.muted}>Tap a task to remove it and its saved timers. Past sessions stay the same.</Text><Field accessibilityLabel="Custom focus tag" placeholder="New task" maxLength={24} value={tag} onChangeText={setTag} editable={!locked}/><Button secondary disabled={locked} onPress={() => { const name = tag.trim(); if (!name || state.tags.length >= 20 || state.tags.some(t => t.toLowerCase() === name.toLowerCase())) { setError('Choose a unique tag, up to 24 characters. Maximum 20 tags.'); return; } g.dispatch({ type: 'tag', name }); setTag(''); }}>Add task</Button></Card>
    {!!state.presets.length && <Card><Text style={u.h2}>Saved timers</Text>{state.presets.map(p => <Button key={p.id} secondary disabled={locked} onPress={() => g.dispatch({ type: 'preset-remove', id: p.id })}>{`Remove ${p.name}`}</Button>)}</Card>}
    <Card><Text style={u.h2}>Task colors</Text>{state.tags.map(name => <View key={name} style={{ gap: 8 }}><Text style={u.small}>{name}</Text><View style={u.row}>{Object.entries(TAG_COLORS).map(([label, color]) => <Chip key={label} accent={color} disabled={locked} selected={(state.tagColors[name] ?? TAG_COLORS.Moss) === color} onPress={() => g.dispatch({ type: 'tag-color', tag: name, color })}>{label}</Chip>)}</View></View>)}</Card>
    </>}
    {section === 'Language' && <>
    <LanguageSettings onError={setError}/>
    </>}
    {section === 'Backup and restore' && <>
    <Card><Text style={u.h2}>Backup and restore</Text><Text style={u.body}>Export a portable JSON backup or merge a previous backup. Your current preferences stay in place, session IDs prevent duplicate rewards, and conflicting records are rejected.</Text><Button secondary disabled={busy || locked} onPress={() => void run(() => shareBackup(state))}>Export forest backup</Button><Button secondary disabled={busy || locked} onPress={() => void run(async () => { const raw = await chooseBackup(); if (!raw) return; const merged = importBackup(state, raw); setNotice(`${merged.trees.length - state.trees.length} new sessions available; resulting balance ${wallet(merged)} coins. Review, then confirm the merge.`); setPending(raw); })}>Choose backup to merge</Button>{pending && <><Button disabled={busy || locked} onPress={() => void run(async () => { await g.replace(importBackup(g.state!, pending)); setPending(null); setNotice('Backup merged and saved.'); })}>Confirm backup merge</Button><Button secondary onPress={() => setPending(null)}>Cancel import</Button></>}</Card>
    {Platform.OS === 'android' && <Card><Text style={u.h2}>Android device backups</Text><Text style={u.body}>Your full forest is not part of Android's system backup for this build. Export a forest backup or enable Grove account sync before changing phones or clearing app storage. Your phone may separately back up or transfer widget snapshots and protection preferences from older versions. Review your phone's backup settings to control that. Sign-in credentials are excluded from those Android backups.</Text></Card>}
    </>}
    {section === 'Widget and about' && <>
    <Card><Text style={u.h2}>Home screen widget</Text><Text style={u.body}>Open your phone’s widget menu and choose A little Grove. Open Grove to refresh your tree and timer. Battery saving can delay updates. Anyone who sees your lock screen may see your timer.</Text></Card>
    <Card><Text style={u.h2}>How coins work</Text><Text style={u.body}>Grow a tree to earn 3 coins per minute. Spend coins on trees and designs. Coins have no cash value. Older sessions keep their original rate.</Text></Card>
    <Text style={u.muted}>GROVE {appConfiguration.version} · Independent focus and growing, with original trees and soundscapes. No real-tree donations are offered. Forest exports and Grove account sync are optional. Your phone’s system backup and transfer settings are separate.</Text>
    </>}
  </>;
}
