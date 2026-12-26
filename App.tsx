import { LanguageProvider } from './src/LanguageProvider';
import { BrowserWriteGate } from './src/BrowserWriteGate';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from './src/LocalizedText';
import { ActivityIndicator, AppState, Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { CATALOG } from './src/catalog';
import { deadline, extending, overtimeSeconds, clock, dayKey, earnedCoins, elapsed, FocusMode, getStats, remaining } from './src/engine';
import { COLORS as C, Icon, Meadow, TreeArt } from './src/art';
import { useGrove } from './src/useGrove';
import { useFocusServices } from './src/useFocusServices';
import { useSoundscape } from './src/sounds';
import { s } from './src/styles';
import { Button, Card, Chip, Field, Heading, u } from './src/ui';
import { PlantingPresets } from './src/PlantingPresets';
import { FocusRoutines, useFocusRoutines } from './src/FocusRoutines';
import { ForestScreen } from './src/ForestScreen';
import { ProgressScreen } from './src/ProgressScreen';
import { SettingsScreen } from './src/SettingsScreen';
import { BreathingSpace } from './src/BreathingSpace';
import { CommunityScreen } from './src/CommunityScreen';
import { useCommunity } from './src/useCommunity';
import { quickPicks } from './src/nurseryModel';
type Tab = 'Focus' | 'Forest' | 'Insights' | 'Together';
export default function App() { return <LanguageProvider><SafeAreaProvider><BrowserWriteGate><GroveApp/></BrowserWriteGate></SafeAreaProvider></LanguageProvider>; }
function GroveApp() {
  const g = useGrove(), state = g.state, services = useFocusServices(state);
  const routineModel = useFocusRoutines();
  const audio = useSoundscape(state?.sound ?? 'off', state?.volume ?? .35, !!state?.active && state.active.pausedAt === undefined, state?.layers, state?.active ? deadline(state.active) : null);
  const community = useCommunity(g, services);
  const [breathing, setBreathing] = useState(false);
  const [tab, setTab] = useState<Tab>('Focus'), [settings, setSettings] = useState(false), [givingUp, setGivingUp] = useState(false);
  const [forestEntry,setForestEntry]=useState<'forest'|'nursery'>('forest');
  const closeSettings = () => { setSettings(false); audio.stopPreview(); };
  const dailyStats = useMemo(() => state ? getStats(state.trees, g.now) : null, [state?.trees, Math.floor(g.now / 60_000)]);
  const autoAttempt = useRef<number | null>(null);
  useEffect(() => {
    if (settings || breathing || tab !== 'Focus' || !state?.breakEndsAt || state.breakEndsAt > g.now || !state.autoFocus || state.strict || g.starting || state.active || AppState.currentState !== 'active' || autoAttempt.current === state.breakEndsAt) return;
    autoAttempt.current = state.breakEndsAt; g.dismissCompletion(); void g.begin(services.prepare, services.cleanup);
  }, [state?.breakEndsAt, state?.active, state?.autoFocus, state?.strict, settings, breathing, tab, g.now]);
  if (!state) return <SafeAreaView style={s.loading}><Icon name="leaf" size={44}/><Text style={u.title}>Grove</Text>{g.loadError ? <><Text style={u.error}>Saved progress could not be read and has been left untouched.</Text><Button onPress={() => void g.retryLoad()}>Retry loading</Button></> : <ActivityIndicator color={C.green}/>}</SafeAreaView>;
  const completion = g.completion ?? state.trees.at(-1);
  const active = state.active, species = active?.species ?? state.species, stopwatch = (active?.mode ?? state.mode) === 'stopwatch';
  const seconds = active ? stopwatch ? Math.floor(elapsed(active, g.now) / 1000) : remaining(active, g.now) : stopwatch ? 0 : state.minutes * 60;
  const overtime = active ? extending(active, g.now) : false;
  const growth = active ? Math.min(1, .2 + .8 * elapsed(active, g.now) / ((active.targetMinutes ?? active.minutes) * 60_000)) : 1;
  const stats = dailyStats!;
  const start = () => { g.dispatch({ type: 'skip-break' }); void g.begin(services.prepare, services.cleanup); };
  const end = async () => { if (active?.roomId) await community.giveUp(); else await g.end(services.cleanup); setGivingUp(false); };
  return <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}><StatusBar style="dark"/><View style={s.shell}>
    <View style={s.header}><View style={s.row}><View style={s.logo}><Icon name="leaf" color={C.cream} size={20}/></View><Text style={s.wordmark}>grove<Text style={{ color: C.orange }}>.</Text></Text></View><Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => setSettings(true)} style={s.iconButton}><Icon name="settings"/></Pressable></View>
    {g.saveStatus === 'error' && <View style={s.errorBanner}><Text accessibilityRole="alert" style={u.error}>Progress has not saved. Keep Grove open and retry.</Text><Button secondary onPress={g.retrySave}>Retry saving</Button></View>}
    {g.operationError && <View style={s.errorBanner}><Text accessibilityRole="alert" style={u.error}>{g.operationError}</Text><Button secondary onPress={g.dismissError}>Dismiss</Button></View>}
    {community.error && tab !== 'Together' && <View style={s.errorBanner}><Text accessibilityRole="alert" style={u.error}>{community.error}</Text><Button secondary onPress={community.clearError}>Dismiss</Button></View>}
    <ScrollView contentContainerStyle={[s.content, { gap: 3 }]} showsVerticalScrollIndicator={false}>
      {tab === 'Focus' && <><Heading title={active ? 'Let your focus grow.' : 'A little focus.\nA little more growth.'} note={active ? 'One thing at a time. Make room for what matters.' : 'Choose your rhythm. Plant a little promise to yourself.'}/>
        {!active && <View style={[u.row, { marginBottom: 16 }]}>{(['countdown', 'stopwatch', 'pomodoro'] as FocusMode[]).map(mode => <Chip key={mode} selected={state.mode === mode} onPress={() => g.dispatch({ type: 'choose', mode })}>{mode === 'countdown' ? 'Countdown' : mode === 'stopwatch' ? 'Stopwatch' : 'Pomodoro'}</Chip>)}</View>}
        {state.breakEndsAt !== null && !active && <Card><Text style={u.h2}>{state.breakEndsAt > g.now ? 'A little breathing room.' : 'Ready to begin again?'}</Text><Text style={u.metric}>{clock(Math.max(0, Math.ceil((state.breakEndsAt - g.now) / 1000)))}</Text><Text style={u.body}>Your tree is safe. Rest your eyes, stretch, and take a breath.</Text><Button disabled={g.starting} onPress={start}>Start next focus block</Button><Button secondary onPress={() => g.dispatch({ type: 'skip-break' })}>Dismiss break</Button></Card>}
        {!active && <FocusRoutines dispatch={g.dispatch} starting={g.starting} active={!!active} trees={state.trees} tags={state.tags} now={g.now} model={routineModel}/>}
        <LinearGradient colors={['#EFF3E6', '#E3ECD7']} style={[s.focusCard, { marginBottom: 20 }]}>
          <View style={s.cardTop}><Text style={s.badgeText}>{active?.pausedAt !== undefined ? 'A MOMENT TO RESET' : active ? active.roomId ? 'GROWING TOGETHER' : 'GROWING NOW' : 'YOUR NEXT LITTLE BEGINNING'}</Text><Icon name="sun" color="#A89463" size={20}/></View>
          <Meadow species={species} growth={growth}/><Text verbatim style={[u.h2, { textAlign: 'center' }]}>{CATALOG[species].name}</Text><Text verbatim style={[u.muted, { textAlign: 'center' }]}>{CATALOG[species].note}</Text>
          <View style={s.timeRow}>{!active && !stopwatch && <Button secondary disabled={state.minutes <= 5} onPress={() => g.dispatch({ type: 'choose', minutes: state.minutes - 5 })}>− 5</Button>}<View style={s.timer}><Text testID="timer" style={s.timerText}>{overtime ? `+${clock(overtimeSeconds(active!, g.now))}` : clock(seconds)}</Text><Text style={s.timerLabel}>{active?.pausedAt !== undefined ? 'PAUSED · AUTO-RESUMES IN 5 MIN' : overtime ? 'EXTRA TIME · FINISH WHEN READY' : stopwatch ? 'TIME WELL SPENT' : 'MINUTES OF INTENTION'}</Text></View>{!active && !stopwatch && <Button secondary disabled={state.minutes >= 180} onPress={() => g.dispatch({ type: 'choose', minutes: state.minutes + 5 })}>+ 5</Button>}</View>
          {!active && !stopwatch && <View style={s.presets}>{[10, 25, 45, 60].map(n => <Chip key={n} selected={state.minutes === n} onPress={() => g.dispatch({ type: 'choose', minutes: n })}>{`${n} min`}</Chip>)}</View>}
          {stopwatch && <Text style={[u.muted, { textAlign: 'center', marginTop: 10 }]}>Finish after at least one minute to grow a tree. Maximum three hours.</Text>}
          <Text style={[u.muted, { textAlign: 'center', marginTop: 12 }]}>{active && !active.coinMultiplier ? 'This earlier session keeps its original coin rate' : 'Free 3× nursery coins on new focus sessions'}</Text><View style={[s.cardAction, { gap: 10 }]}>{!active ? <Button disabled={g.starting} testID="plant" onPress={start}>{g.starting ? 'Preparing…' : 'Plant a tree'}</Button> : <>
            {(stopwatch || overtime) && !active.roomId && <Button disabled={g.starting} onPress={() => void g.end(services.cleanup, true)}>Finish and grow this tree</Button>}
            {(state.allowPause || active.pausedAt !== undefined) && !active.blocking && !active.roomId && <Button secondary onPress={() => g.dispatch({ type: active.pausedAt === undefined ? 'pause' : 'resume', now: Date.now() })}>{active.pausedAt === undefined ? 'Pause for a moment' : 'Resume growing'}</Button>}
            <Button secondary testID="give-up" disabled={g.starting} onPress={() => setGivingUp(true)}>Give up this session</Button></>}</View>
        </LinearGradient>
        {!active && <><PlantingPresets state={state} dispatch={g.dispatch}/><Card><Text style={u.h2}>One small intention</Text><Field accessibilityLabel="Session intention note" placeholder="What will you work on? (optional)" multiline maxLength={280} value={state.nextNote} onChangeText={text => g.dispatch({ type: 'note', text })}/>{state.extendTimer && state.mode === 'countdown' && <Text style={u.body}>After your target, keep focusing and finish when ready. Protection can continue up to three hours from the start. One tree earns the actual completed minutes.</Text>}</Card></>}
        {!active && <Card><Text style={u.h2}>Your next tree</Text><View style={u.row}>{quickPicks(state).map(id => <Chip key={id} selected={species === id} onPress={() => g.dispatch({ type: 'choose', species: id })}>{CATALOG[id].name}</Chip>)}</View><Button secondary onPress={() => {setForestEntry('nursery');setTab('Forest');}}>Visit the tree nursery</Button></Card>}
        {!active && <Card><Text style={u.h2}>Mindful space</Text><Text style={u.body}>Choose a free breathing guide, quiet scene and offline sound mix.</Text><Button secondary disabled={g.starting} onPress={() => setBreathing(true)}>Open mindful space</Button></Card>}
        <Card><Text style={u.h2}>What are you making time for?</Text><View style={u.row}>{state.tags.map(tag => <Chip key={tag} accent={state.tagColors[tag]} selected={state.tag === tag} disabled={!!active} onPress={() => g.dispatch({ type: 'choose', tag })}>{tag}</Chip>)}</View></Card>
        <Card><View style={u.between}><View><Text style={u.muted}>TODAY’S LITTLE WINS</Text><Text style={u.metric}>{stats.today} / {state.goal} min</Text></View><Text style={u.pill}>{stats.streak} day streak</Text></View><View style={{ height: 6, backgroundColor: '#E7EDDC', borderRadius: 4 }}><View style={{ height: 6, width: `${Math.min(1, stats.today / state.goal) * 100}%`, backgroundColor: C.green, borderRadius: 4 }}/></View><Text style={u.body}>{stats.grown.length} {stats.grown.length === 1 ? 'tree' : 'trees'} grown · {Math.floor(stats.total / 60)} hours made for what matters</Text></Card>
        <Card><Text style={u.h2}>{active?.blocking ? 'Protected focus' : 'A gentle kind of focus'}</Text><Text style={u.body}>{active?.blocking ? services.blockingStatus?.protectionReady && services.blockingStatus.activeSessionId === active.id ? 'Last check confirmed protection for authorized selections until this session’s deadline. Some apps or websites may be unsupported.' : 'Protection is not confirmed. Check permission and your phone’s blocking controls.' : 'Lock your phone and settle in. Your timer continues while Grove is closed. Optional app shielding and scheduled quiet hours live in Settings.'}</Text>{services.blockingStatus?.scheduledActive && <Text style={u.pill}>A Time Guard window is active</Text>}</Card>
      </>}
      {tab === 'Forest' && <ForestScreen key={forestEntry} state={state} now={g.now} dispatch={g.dispatch} initialSection={forestEntry}/>}
      {tab === 'Insights' && <ProgressScreen state={state} now={g.now}/>}
      {tab === 'Together' && <CommunityScreen cloud={community} active={!!active}/>}
      <Text style={s.footer}>{g.saveStatus === 'saving' ? 'Saving your little wins…' : g.saveStatus === 'error' ? 'Please retry saving above.' : 'A little more present. A little more you.\nYour forest is saved on this device.'}</Text>
    </ScrollView>
    <SafeAreaView edges={['bottom']} style={s.navBackground}><View style={s.nav}>{(['Focus', 'Forest', 'Insights', 'Together'] as Tab[]).map((name, i) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} accessibilityLabel={name} onPress={() => { if(name==='Forest') setForestEntry('forest'); setTab(name); }} style={s.navItem}><View style={[s.navIcon, tab === name && s.navActive]}><Icon name={(['leaf', 'forest', 'chart', 'sun'] as const)[i]} size={21} color={tab === name ? C.ink : '#929A8E'}/></View><Text style={s.navLabel}>{name}</Text></Pressable>)}</View></SafeAreaView>
  </View>
  <Modal visible={breathing} transparent animationType="fade" onRequestClose={() => setBreathing(false)}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal>{breathing && <ScrollView style={{flexShrink:1}} contentContainerStyle={{paddingBottom:16}}><BreathingSpace focusActive={!!state?.active}/></ScrollView>}<Button secondary onPress={() => setBreathing(false)}>Back to Grove</Button></View></View></Modal>
  <Modal visible={settings} transparent animationType="slide" onRequestClose={closeSettings}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal><View style={s.sheetHeader}><Text style={s.sheetTitle}>Make Grove your own</Text><Button secondary onPress={closeSettings}>Close</Button></View><ScrollView><SettingsScreen g={g} services={services} audio={audio}/></ScrollView></View></View></Modal>
  <Modal visible={givingUp} transparent animationType="fade" onRequestClose={() => setGivingUp(false)}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal><Text style={u.h2}>Leave this tree behind?</Text><TreeArt species={species} size={150} growth={.5}/><Text style={[u.body, { marginBottom: 20 }]}>{active?.roomId ? 'Giving up ends this shared session for everyone. The room’s trees will wither.' : 'This session will wither and earn no focus credit. A fresh beginning is always waiting.'}</Text><View style={{ gap: 10 }}><Button onPress={() => setGivingUp(false)}>Keep growing</Button><Button secondary disabled={g.starting || community.busy} onPress={() => void end()}>End session</Button></View></View></View></Modal>
  <Modal visible={!!g.completion && !settings && !givingUp} transparent animationType="fade" onRequestClose={g.dismissCompletion}><View style={s.overlay}><View style={[s.sheet, { alignItems: 'center', gap: 14 }]} accessibilityViewIsModal><TreeArt species={completion?.species} withered={completion?.outcome === 'withered'} size={185}/><Text style={u.title}>{completion?.outcome === 'grown' ? 'Look what you grew.' : 'Begin again, gently.'}</Text><Text style={u.body}>{completion?.outcome === 'grown' ? `${completion.minutes} ${completion.minutes === 1 ? 'minute' : 'minutes'} for ${completion.tag}. +${earnedCoins(completion)} ${earnedCoins(completion) === 1 ? 'coin' : 'coins'} for your nursery.` : 'This tree withered. Your next little beginning is waiting.'}</Text><View style={{ alignSelf: 'stretch', gap: 10 }}><Button onPress={() => { g.dismissCompletion(); setForestEntry('forest'); setTab('Forest'); }}>Visit my forest</Button><Button secondary onPress={g.dismissCompletion}>Back to focus</Button></View></View></View></Modal>
  </SafeAreaView>;
}
