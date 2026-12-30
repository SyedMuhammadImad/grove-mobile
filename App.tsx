import { GoalEditor, GoalStatus } from './src/WeeklyPlan';
import { weeklyProgress } from './src/weeklyGoal';
import { useLanguage } from './src/LanguageProvider';
import { LanguageProvider } from './src/LanguageProvider';
import { BrowserWriteGate } from './src/BrowserWriteGate';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from './src/LocalizedText';
import { ActivityIndicator, AppState, Platform, useWindowDimensions, Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { CATALOG } from './src/catalog';
import { deadline, extending, overtimeSeconds, clock, dayKey, earnedCoins, elapsed, FocusMode, getStats, remaining } from './src/engine';
import { COLORS as C, Icon, Meadow, TreeArt } from './src/art';
import { QuietSettings, useQuietTimer } from './src/QuietMode';
import { useGrove } from './src/useGrove';
import { useFocusServices } from './src/useFocusServices';
import { useSoundscape } from './src/sounds';
import { s } from './src/styles';
import { Button, Card, Chip, Field, u } from './src/ui';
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
  const { tr } = useLanguage();
  const compact = useWindowDimensions().height < 630;
  const [panel, setPanel] = useState<'Quiet mode' | 'Weekly goal' | 'More options' | 'Timer type' | 'Choose a tree' | 'Task and notes' | 'Saved timers' | null>(null);
  const closePanel = () => setPanel(null);
  const tabs: Record<Tab,string> = { Focus: 'Focus', Forest: 'Forest', Insights: 'Progress', Together: 'Together' };
  const g = useGrove(), state = g.state, services = useFocusServices(state);
  const quiet = useQuietTimer(state, g.now);
  const routineModel = useFocusRoutines();
  const audio = useSoundscape(state?.sound ?? 'off', state?.volume ?? .35, !!state?.active && state.active.pausedAt === undefined, state?.layers, state?.active ? deadline(state.active) : null);
  const community = useCommunity(g, services);
  const [breathing, setBreathing] = useState(false);
  const [tab, setTab] = useState<Tab>('Focus'), [settings, setSettings] = useState(false), [givingUp, setGivingUp] = useState(false);
  const [forestEntry,setForestEntry]=useState<'forest'|'nursery'>('forest');
  const closeSettings = () => { setSettings(false); audio.stopPreview(); };
  const plan = useMemo(() => state?.weeklyGoal && weeklyProgress(state.weeklyGoal, state.trees, g.now),
    [state?.weeklyGoal,state?.trees,Math.floor(g.now / 60000)]);
  const dailyStats = useMemo(() => state ? getStats(state.trees, g.now) : null, [state?.trees, Math.floor(g.now / 60_000)]);
  const autoAttempt = useRef<number | null>(null);
  useEffect(() => { if (state?.active) setPanel(null); }, [state?.active?.id]);
  useEffect(() => {
    if (panel || settings || breathing || tab !== 'Focus' || !state?.breakEndsAt || state.breakEndsAt > g.now || !state.autoFocus || state.strict || g.starting || state.active || AppState.currentState !== 'active' || autoAttempt.current === state.breakEndsAt) return;
    autoAttempt.current = state.breakEndsAt; g.dismissCompletion(); void g.begin(services.prepare, services.cleanup);
  }, [state?.breakEndsAt, state?.active, state?.autoFocus, state?.strict, panel, settings, breathing, tab, g.now]);
  if (!state) return <SafeAreaView style={s.loading}><Icon name="leaf" size={44}/><Text style={u.title}>Grove</Text>{g.loadError ? <><Text style={u.error}>Saved progress could not be read and has been left untouched.</Text><Button onPress={() => void g.retryLoad()}>Retry loading</Button></> : <ActivityIndicator color={C.green}/>}</SafeAreaView>;
  const completion = g.completion ?? state.trees.at(-1);
  const active = state.active, species = active?.species ?? state.species, stopwatch = (active?.mode ?? state.mode) === 'stopwatch';
  const seconds = active ? stopwatch ? Math.floor(elapsed(active, g.now) / 1000) : remaining(active, g.now) : stopwatch ? 0 : state.minutes * 60;
  const overtime = active ? extending(active, g.now) : false;
  const growth = active ? Math.min(1, .2 + .8 * elapsed(active, g.now) / ((active.targetMinutes ?? active.minutes) * 60_000)) : 1;
  const stats = dailyStats!;
  const modeName = stopwatch ? 'Stopwatch' : state.mode === 'pomodoro' ? 'Timer with breaks' : 'Countdown';
  const hasBreak = !active && state.breakEndsAt !== null;
  const start = () => { g.dispatch({ type: 'skip-break' }); void g.begin(services.prepare, services.cleanup); };
  const end = async () => { if (active?.roomId) await community.giveUp(); else await g.end(services.cleanup); setGivingUp(false); };
  return <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}><StatusBar style="dark"/><View style={s.shell}>
    <View style={[s.header,compact && {height:48}]}><View style={s.row}><View style={s.logo}><Icon name="leaf" color={C.cream} size={20}/></View><Text style={s.wordmark}>grove<Text style={{ color: C.orange }}>.</Text></Text></View><Pressable accessibilityRole="button" accessibilityLabel={tr("Settings")} onPress={() => setSettings(true)} style={s.iconButton}><Icon name="settings"/></Pressable></View>
    {g.saveStatus === 'error' && <View style={s.errorBanner}><Text accessibilityRole="alert" style={u.error}>Progress has not saved. Keep Grove open and retry.</Text><Button secondary onPress={g.retrySave}>Retry saving</Button></View>}
    {g.operationError && <View style={s.errorBanner}><Text accessibilityRole="alert" style={u.error}>{g.operationError}</Text><Button secondary onPress={g.dismissError}>Dismiss</Button></View>}
    {community.error && tab !== 'Together' && <View style={s.errorBanner}><Text accessibilityRole="alert" style={u.error}>{community.error}</Text><Button secondary onPress={community.clearError}>Dismiss</Button></View>}
    <ScrollView key={tab + (state.active ? '-running' : '-ready')} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { gap: 3 }]} showsVerticalScrollIndicator={false}>
      {tab === 'Focus' && <>
        {state.weeklyGoal ? <GoalStatus state={state} now={g.now} edit={active ? undefined : () => setPanel('Weekly goal')}/> :
          <View style={[s.daily,{marginBottom:6,marginTop:0}]}>
            <Text style={[s.dailyText,{flex:1}]}><Text>Today</Text> · {stats.today}/{state.goal} min</Text>
            {!active && <Pressable accessibilityRole="button" onPress={() => setPanel('Weekly goal')} style={s.modeLink}>
              <Text style={[s.dailyText,{color:C.green,textDecorationLine:'underline'}]}>Set a weekly goal</Text>
            </Pressable>}
          </View>}
        {state.weeklyGoal && (active?.tag ?? state.tag) !== state.weeklyGoal.task && <View style={{gap:6,marginBottom:8}}>
          <Text style={u.small}>This task won’t count toward your weekly goal.</Text>
          {!active && <Button secondary onPress={() => g.dispatch({type:'choose',tag:state.weeklyGoal!.task})}>Use goal task</Button>}
        </View>}
        {!active && state.breakEndsAt !== null && <Card><Text style={u.h2}>{state.breakEndsAt > g.now ? 'Break time' : 'Break finished'}</Text><Text style={u.metric}>{clock(Math.max(0, Math.ceil((state.breakEndsAt - g.now) / 1000)))}</Text><Text style={u.body}>Your tree is saved. Take a short rest.</Text><Button disabled={g.starting} onPress={start}>Start next timer</Button><Button secondary onPress={() => g.dispatch({ type: 'skip-break' })}>Skip break</Button></Card>}

        {!hasBreak && <LinearGradient colors={['#EFF3E6', '#E3ECD7']} style={[s.focusCard, { marginBottom: 12 }]}>
          <View style={s.cardTop}>
            {active ? <Text style={s.dailyText}>{active.pausedAt !== undefined ? 'Paused' : active.roomId ? 'Focusing together' : 'Focusing'}</Text> :
              <Pressable accessibilityRole="button" accessibilityLabel={tr(modeName)} onPress={() => setPanel('Timer type')} style={s.modeLink}><Text style={s.dailyText}>{modeName}</Text><Text style={s.dailyText}>⌄</Text></Pressable>}
            <Pressable disabled={!!active} accessibilityRole="button" onPress={() => setPanel('Task and notes')} style={[s.modeLink,{flexShrink:1}]}>
              <Text verbatim numberOfLines={1} style={[s.dailyText,{flexShrink:1}]}>{active?.tag ?? state.tag}</Text>
              {!active && <Text style={s.dailyText}>⌄</Text>}
            </Pressable>
          </View>
          <View style={compact ? {height:150, overflow:'hidden',justifyContent:'center'} : undefined}><Meadow species={species} growth={growth}/></View>
          <View style={s.timeRow}>
            {!active && !stopwatch && <Pressable accessibilityRole="button" accessibilityLabel={tr('Remove 5 minutes')} disabled={state.minutes <= 5} style={[s.stepper, state.minutes <= 5 && {opacity:.4}]} onPress={() => g.dispatch({type:'choose',minutes:state.minutes-5})}><Text style={s.stepText}>−5</Text></Pressable>}
            <View style={s.timer}><Text testID="timer" adjustsFontSizeToFit numberOfLines={1} style={s.timerText}>{overtime ? `+${clock(overtimeSeconds(active!,g.now))}` : clock(seconds)}</Text></View>
            {!active && !stopwatch && <Pressable accessibilityRole="button" accessibilityLabel={tr('Add 5 minutes')} disabled={state.minutes >= 180} style={[s.stepper, state.minutes >= 180 && {opacity:.4}]} onPress={() => g.dispatch({type:'choose',minutes:state.minutes+5})}><Text style={s.stepText}>+5</Text></Pressable>}
          </View>
          <Text style={s.simpleHint}>{active?.pausedAt !== undefined ? 'Resumes automatically after 5 minutes.' : overtime ? 'Extra time. Finish when ready.' : stopwatch ? 'Focus for at least 1 minute to grow a tree.' : active ? 'You can lock your phone. The timer will keep going.' : state.mode === 'pomodoro' ? 'Take a break after each timer.' : state.extendTimer ? 'The timer keeps going until you finish.' : 'Finish the timer to grow a tree.'}</Text>


          <View style={[s.cardAction, { gap: 10 }]}>{!active ? <Button disabled={g.starting} testID="plant" onPress={start}>{g.starting ? 'Starting…' : stopwatch ? 'Start stopwatch' : 'Start focus'}</Button> : <>
            {(stopwatch || overtime) && !active.roomId && <Button disabled={g.starting || (stopwatch && seconds < 60)} onPress={() => void g.end(services.cleanup, true)}>Finish</Button>}
            {(state.allowPause || active.pausedAt !== undefined) && !active.blocking && !active.roomId && <Button secondary onPress={() => g.dispatch({ type: active.pausedAt === undefined ? 'pause' : 'resume', now: Date.now() })}>{active.pausedAt === undefined ? 'Pause' : 'Resume'}</Button>}
            <Button secondary testID="give-up" disabled={g.starting} onPress={() => setGivingUp(true)}>{stopwatch || overtime ? 'Discard' : 'Stop'}</Button></>}</View>
        </LinearGradient>}
        {quiet.visible && <Pressable accessibilityRole="button" style={s.optionRow} onPress={() => setPanel('Quiet mode')}>
          <Text style={s.optionName}>Quiet mode</Text><Text style={s.optionValue}>{quiet.label}</Text><Text style={s.arrow}>›</Text>
        </Pressable>}
        {!active && !hasBreak && <View style={s.optionList}>
          <Pressable accessibilityRole="button" style={s.optionRow} onPress={() => setPanel('Timer type')}>
            <Text style={s.optionName}>Change timer</Text><Text style={s.optionValue}>{modeName}</Text><Text style={s.arrow}>›</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={s.optionRow} onPress={() => setPanel('More options')}>
            <Text style={[s.optionName,{flex:1}]}>More options</Text><Text style={s.arrow}>›</Text>
          </Pressable>
        </View>}
        {(active?.blocking || services.blockingStatus?.scheduledActive) && <Card><Text style={u.h2}>{active?.blocking ? 'Protected focus' : 'A gentle kind of focus'}</Text><Text style={u.body}>{active?.blocking ? services.blockingStatus?.protectionReady && services.blockingStatus.activeSessionId === active.id ? 'Last check confirmed protection for authorized selections until this session’s deadline. Some apps or websites may be unsupported.' : 'Protection is not confirmed. Check permission and your phone’s blocking controls.' : Platform.OS === 'android' ? 'Your timer continues while Grove is closed. This Android version does not block apps or websites.' : 'Lock your phone and settle in. Your timer continues while Grove is closed. Optional app shielding and scheduled quiet hours live in Settings.'}</Text>{services.blockingStatus?.scheduledActive && <Text style={u.pill}>A Time Guard window is active</Text>}</Card>}
      </>}
      {tab === 'Forest' && <ForestScreen onFocus={() => setTab('Focus')} key={forestEntry} state={state} now={g.now} dispatch={g.dispatch} initialSection={forestEntry}/>}
      {tab === 'Insights' && <><GoalStatus state={state} now={g.now}/><ProgressScreen onFocus={() => setTab('Focus')} state={state} now={g.now}/></>}
      {tab === 'Together' && <CommunityScreen cloud={community} active={!!active}/>}
      {g.saveStatus === 'saving' && <Text style={s.footer}>Saving…</Text>}
    </ScrollView>
    <SafeAreaView edges={['bottom']} style={s.navBackground}><View style={s.nav}>{((community.configured ? ['Focus', 'Forest', 'Insights', 'Together'] : ['Focus','Forest','Insights']) as Tab[]).map((name, i) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} accessibilityLabel={tr(tabs[name])} onPress={() => { if(name==='Forest') setForestEntry('forest'); setTab(name); }} style={s.navItem}><View style={[s.navIcon, tab === name && s.navActive]}><Icon name={(['leaf', 'forest', 'chart', 'sun'] as const)[i]} size={21} color={tab === name ? C.ink : '#627264'}/></View><Text style={[s.navLabel, tab === name && {color:C.ink,fontWeight:'700'}]}>{tabs[name]}</Text></Pressable>)}</View></SafeAreaView>
  </View>
  <Modal visible={!!panel && (!active || panel === 'Quiet mode')} transparent animationType="slide" onRequestClose={closePanel}>
    <View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal>
      <View style={s.sheetHeader}><Text style={s.sheetTitle}>{panel}</Text><Button secondary onPress={closePanel}>{panel === 'Weekly goal' ? 'Cancel' : 'Done'}</Button></View>
      <ScrollView automaticallyAdjustKeyboardInsets key={panel ?? 'closed'} keyboardShouldPersistTaps="handled" style={{flexShrink:1}}>
        {panel === 'Quiet mode' && <QuietSettings quiet={quiet}/>}
        {panel === 'Weekly goal' && <GoalEditor state={state} now={g.now} dispatch={g.dispatch} close={closePanel}/>}
        {panel === 'More options' && <>{!active && !hasBreak && <View style={s.optionList}>
          {(['Task and notes','Choose a tree','Saved timers'] as const).map(label =>
            <Pressable key={label} accessibilityRole="button" onPress={() => setPanel(label)} style={({pressed})=>[s.optionRow,pressed && {backgroundColor:C.sage}]}>
              <Text style={s.optionName}>{label}</Text>
              <Text numberOfLines={1} style={s.optionValue}>{label==='Choose a tree'?CATALOG[species].name:label==='Task and notes'?state.tag:''}</Text>
              <Text style={s.arrow}>›</Text>
            </Pressable>)}
          <Pressable accessibilityRole="button" onPress={() => {closePanel(); setBreathing(true);}} style={s.optionRow}><Text style={[s.optionName,{flex:1}]}>Breathing exercises</Text><Text style={s.arrow}>›</Text></Pressable>
        </View>}</>}
        {panel === 'Timer type' && <>
        {<View style={[u.row, { marginBottom: 16 }]}>{(['countdown', 'stopwatch', 'pomodoro'] as FocusMode[]).map(mode => <Chip key={mode} selected={state.mode === mode} onPress={() => g.dispatch({ type: 'choose', mode })}>{mode === 'countdown' ? 'Countdown' : mode === 'stopwatch' ? 'Stopwatch' : 'Timer with breaks'}</Chip>)}</View>}
          <Text style={u.body}>{stopwatch ? 'Count up from zero. Stop after 1 minute or more to grow a tree.' : state.mode==='pomodoro' ? 'Focus, then take a short break. Change break times in Settings.' : 'Choose how long to focus. The timer counts down to zero.'}</Text>
          {!active && !stopwatch && <View style={s.presets}>{[...new Set([10, 25, 45, 60, ...(plan && plan.left >= 5 && plan.left <= 180 && state.weeklyGoal?.task === state.tag ? [plan.left] : [])])].map(n => <Chip key={n} selected={state.minutes === n} onPress={() => g.dispatch({ type: 'choose', minutes: n })}>{`${n} min`}</Chip>)}</View>}
        </>}
        {panel === 'Choose a tree' && <>        {!active && <Card><View style={u.row}>{quickPicks(state).map(id => <Chip key={id} selected={species === id} onPress={() => g.dispatch({ type: 'choose', species: id })}>{CATALOG[id].name}</Chip>)}</View><Button secondary onPress={() => {closePanel();setForestEntry('nursery');setTab('Forest');}}>See all trees</Button></Card>}</>}
        {panel === 'Task and notes' && <>
        <Card><Text style={u.h2}>What are you working on?</Text><View style={u.row}>{state.tags.map(tag => <Chip key={tag} accent={state.tagColors[tag]} selected={state.tag === tag} disabled={!!active} onPress={() => g.dispatch({ type: 'choose', tag })}>{tag}</Chip>)}</View></Card>
        {!active && <><Card><Text style={u.h2}>Note</Text><Field accessibilityLabel="Session note" placeholder="What will you work on? (optional)" multiline maxLength={280} value={state.nextNote} onChangeText={text => g.dispatch({ type: 'note', text })}/>{state.extendTimer && state.mode === 'countdown' && <Text style={u.body}>After your target, keep focusing and finish when ready. {Platform.OS === 'android' ? 'The timer stops at three hours.' : 'Protection can continue up to three hours from the start.'} One tree earns the actual completed minutes.</Text>}</Card></>}
        </>}
        {panel === 'Saved timers' && <>
          <PlantingPresets state={state} dispatch={g.dispatch}/>
        {!active && <FocusRoutines dispatch={g.dispatch} starting={g.starting} active={!!active} trees={state.trees} tags={state.tags} now={g.now} model={routineModel}/>}
        </>}
      </ScrollView>
    </View></View>
  </Modal>
  <Modal visible={breathing} transparent animationType="fade" onRequestClose={() => setBreathing(false)}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal>{breathing && <ScrollView style={{flexShrink:1}} contentContainerStyle={{paddingBottom:16}}><BreathingSpace focusActive={!!state?.active}/></ScrollView>}<Button secondary onPress={() => setBreathing(false)}>Back to Grove</Button></View></View></Modal>
  <Modal visible={settings} transparent animationType="slide" onRequestClose={closeSettings}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal><View style={s.sheetHeader}><Text style={s.sheetTitle}>Settings</Text><Button secondary onPress={closeSettings}>Close</Button></View><ScrollView keyboardShouldPersistTaps="handled"><SettingsScreen g={g} services={services} audio={audio}/></ScrollView></View></View></Modal>
  <Modal visible={givingUp} transparent animationType="fade" onRequestClose={() => setGivingUp(false)}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal><Text style={u.h2}>{stopwatch || overtime ? 'Discard this session?' : 'Stop the timer?'}</Text><TreeArt species={species} size={150} growth={.5}/><Text style={[u.body, { marginBottom: 20 }]}>{active?.roomId ? 'Giving up ends this shared session for everyone. The room’s trees will wither.' : 'If you stop now, this tree won’t grow and this time won’t count.'}</Text><View style={{ gap: 10 }}><Button onPress={() => setGivingUp(false)}>Keep going</Button><Button secondary disabled={g.starting || community.busy} onPress={() => void end()}>{stopwatch || overtime ? 'Discard' : 'Stop session'}</Button></View></View></View></Modal>
  <Modal visible={!!g.completion && !settings && !givingUp} transparent animationType="fade" onRequestClose={g.dismissCompletion}><View style={s.overlay}><View style={[s.sheet, { alignItems: 'center', gap: 14 }]} accessibilityViewIsModal><TreeArt species={completion?.species} withered={completion?.outcome === 'withered'} size={185}/><Text style={u.title}>{completion?.outcome === 'grown' ? 'You grew a tree!' : 'Session ended'}</Text><Text style={u.body}>{completion?.outcome === 'grown' ? `${completion.minutes} ${completion.minutes === 1 ? 'minute' : 'minutes'} for ${completion.tag}. +${earnedCoins(completion)} ${earnedCoins(completion) === 1 ? 'coin' : 'coins'} for your nursery.` : 'Try again when you’re ready.'}</Text><View style={{ alignSelf: 'stretch', gap: 10 }}><Button onPress={() => { g.dismissCompletion(); setForestEntry('forest'); setTab('Forest'); }}>See my forest</Button><Button secondary onPress={g.dismissCompletion}>Back to focus</Button></View></View></View></Modal>
  </SafeAreaView>;
}
