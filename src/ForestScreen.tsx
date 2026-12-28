import React, { useState } from 'react';
import { Text } from './LocalizedText';
import { Pressable, View } from 'react-native';
import { TreeArt } from './art';
import { Nursery } from './Nursery';
import { SessionJournal } from './SessionJournal';
import { EventsScreen } from './EventsScreen';
import { seasonTrack } from './seasons';
import { ForestGarden } from './ForestGarden';
import { LAND_STYLES, LandStyle } from './landStyles';
import { CATALOG } from './catalog';
import { challenges, dayKey, getStats, GroveState, wallet, Action } from './engine';
import { Button, Card, Chip, Heading, u } from './ui';
function ForestScreenView({ state, now, dispatch, onFocus, initialSection = 'forest' }: { state: GroveState; now: number; dispatch: (action: Action) => void; onFocus: () => void; initialSection?: 'forest' | 'nursery' }) {
  const [section, setSection] = useState<'forest' | 'nursery' | 'challenges' | 'season' | 'events'>(initialSection), [filter, setFilter] = useState('All'), [visible, setVisible] = useState(24);
  const [journal, setJournal] = useState<string | null>(null);
  const season = seasonTrack(state, now);
  const [options, setOptions] = useState(false);
  const [garden, setGarden] = useState(true);
  const stats = getStats(state.trees, now), coins = wallet(state);
  const trees = [...state.trees].reverse().filter(t => filter === 'All' || (filter === 'Today' ? dayKey(t.finishedAt) === dayKey(now) : t.outcome === filter.toLowerCase()));
  return <><Heading title="My forest" note={`${stats.grown.length} ${stats.grown.length === 1 ? 'tree' : 'trees'} grown · ${stats.total} focused ${stats.total === 1 ? 'minute' : 'minutes'} · ${coins} ${coins === 1 ? 'coin' : 'coins'}`}/><View style={[u.row, { marginBottom: 18 }]}>{(['forest', 'nursery', 'challenges', 'season', 'events'] as const).map(t => <Chip key={t} selected={section === t} onPress={() => setSection(t)}>{t === 'forest' ? 'Your forest' : t === 'nursery' ? 'Tree shop' : t === 'season' ? 'Season' : t === 'events' ? 'Events' : 'Challenges'}</Chip>)}</View>
    {section === 'forest' && !state.trees.length && <Card>
      <View style={{alignItems:'center'}}><TreeArt species={state.species} size={132} growth={.55}/></View>
      <Text style={u.h2}>Grow your first tree</Text>
      <Text style={u.body}>Finish a focus session to add a tree here.</Text>
      <Button onPress={onFocus}>{state.active ? 'Back to timer' : 'Choose a time'}</Button>
    </Card>}
    {section === 'forest' && !!state.trees.length && <>
      {garden && <ForestGarden landStyle={state.landStyle} onSelect={tree => setJournal(tree.id)} trees={trees} title={filter === 'All' ? 'My forest' : filter}/>}
      <View style={[u.row,{marginVertical:12}]}>
        <Chip selected={garden} onPress={() => setGarden(true)}>Garden</Chip>
        <Chip selected={!garden} onPress={() => setGarden(false)}>History</Chip>
        <Chip selected={options} onPress={() => setOptions(!options)}>{options ? 'Hide options' : 'Options'}</Chip>
      </View>
      {options && <>
        <View style={[u.row, { marginBottom: 18 }]}>{['All', 'Today', 'Grown', 'Withered'].map(t => <Chip key={t} selected={filter === t} onPress={() => { setFilter(t); setVisible(24); }}>{t}</Chip>)}</View>
        {garden && <><Text style={u.small}>Background</Text><View style={[u.row, {marginBottom:12}]}>{(Object.entries(LAND_STYLES) as [LandStyle, typeof LAND_STYLES[LandStyle]][]).map(([id, land])=><Chip key={id} selected={state.landStyle===id} disabled={!!state.active} onPress={()=>dispatch({type:'choose',landStyle:id})}>{land.name}</Chip>)}</View></>}
      </>}
      {!garden && !trees.length && <Card><TreeArt species="oak" size={170} growth={.45}/><Text style={u.h2}>No matching trees</Text><Button secondary onPress={() => setFilter('All')}>Show all trees</Button></Card>}{!garden && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{trees.slice(0, visible).map(t => <Pressable accessibilityRole="button" accessibilityLabel={`Reflect on ${CATALOG[t.species].name}`} onPress={() => setJournal(t.id)} key={t.id} style={{ width: '48%', alignItems: 'center', backgroundColor: '#EDF2E4', borderRadius: 18, paddingVertical: 12, marginBottom: 5 }}><TreeArt species={t.species} size={126} withered={t.outcome === 'withered'}/><Text verbatim style={u.small}>{CATALOG[t.species].name}</Text><Text style={u.muted}>{t.outcome === 'grown' ? `${t.minutes} min · ${t.tag}` : 'Withered'}</Text><Text style={u.muted}>{new Date(t.finishedAt).toLocaleDateString()}</Text>{!!t.note && <Text verbatim style={[u.body, { paddingHorizontal: 12 }]}>{t.note}</Text>}</Pressable>)}</View>}{!garden && visible < trees.length && <Button secondary onPress={() => setVisible(n => n + 24)}>Show more trees</Button>}</>}
    {section === 'nursery' && <Nursery state={state} dispatch={dispatch} openSeason={() => setSection('season')}/>}
    {section === 'season' && <><Card><Text style={u.pill}>{season.id}</Text><TreeArt species={season.species} size={170}/><Text style={u.h2}>{season.title}</Text><Text style={u.body}>A season of little beginnings. Grow for 750 minutes this calendar quarter to earn {CATALOG[season.species].name}. Once collected, the tree stays yours. These are Grove's original seasonal gardens.</Text><Text style={u.metric}>{season.minutes} min</Text><Text style={u.muted}>Ends {new Date(season.end - 1).toLocaleDateString()}. Rewards must be collected this season.</Text></Card>{season.tiers.map(t => <Card key={t.id}><Text style={u.h2}>{t.species ? CATALOG[t.species].name : `${t.coins} nursery coins`}</Text><Text style={u.body}>{Math.min(season.minutes, t.target)} / {t.target} minutes</Text><Button secondary disabled={!t.done || t.claimed} onPress={() => dispatch({ type: 'claim', id: t.id, now })}>{t.claimed ? 'Reward collected' : t.done ? 'Collect seasonal reward' : 'Keep growing'}</Button></Card>)}</>}
    {section === 'challenges' && challenges(state, now).map(c => <Card key={c.id}><View style={u.between}><Text style={u.h2}>{c.title}</Text><Text style={u.pill}>+{c.reward} coins</Text></View><Text style={u.body}>{Math.min(c.value, c.target)} / {c.target} {c.unit}</Text><View style={{ backgroundColor: '#E8EDDE', height: 7, borderRadius: 4 }}><View style={{ height: 7, width: `${Math.min(1, c.value / c.target) * 100}%`, backgroundColor: '#6C9063', borderRadius: 4 }}/></View><Button secondary disabled={!c.done || c.claimed} onPress={() => dispatch({ type: 'claim', id: c.id, now })}>{c.claimed ? 'Reward collected' : c.done ? 'Collect reward' : 'Keep growing'}</Button></Card>)}
    {section === 'events' && <EventsScreen state={state} now={now} dispatch={dispatch}/>}
    <SessionJournal state={state} id={journal} dispatch={dispatch} close={() => setJournal(null)}/>
  </>;
}

export const ForestScreen = React.memo(ForestScreenView, (a, b) => a.state === b.state && a.initialSection === b.initialSection && a.dispatch === b.dispatch && Math.floor(a.now / 60_000) === Math.floor(b.now / 60_000));
