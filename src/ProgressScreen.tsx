import React, { useMemo, useState } from 'react';
import { Text } from './LocalizedText';
import { View } from 'react-native';
import { ScreenTimeReport } from './ScreenTimeReport';
import { FocusInsights } from './FocusInsights';
import { calendarWindow, periodInsights, type CalendarPeriod } from './insightPeriods';
import { PeriodChart } from './PeriodChart';
import { CATALOG, type Species } from './catalog';
import { sessionInsights, tagInsights } from './sessionInsights';
import { achievements, dayKey, getStats, GroveState } from './engine';
import { Button, Card, Chip, Heading, u } from './ui';
import { shareCSV } from './transfer';
function ProgressScreenView({ state, now, onFocus }: { state: GroveState; now: number; onFocus: () => void }) {
  const [details, setDetails] = useState(false);
  const [filters, setFilters] = useState(false);
  const [range, setRange] = useState<7 | 30 | 365 | 0 | CalendarPeriod>('week'), [tag, setTag] = useState<string | null>(null), [monthOffset, setMonthOffset] = useState(0), [day, setDay] = useState<string | null>(null), [error, setError] = useState('');
  const [periodOffset,setPeriodOffset]=useState(0);
  const [species, setSpecies] = useState<Species | null>(null), [visibleDesigns, setVisibleDesigns] = useState(12);
  const minute = Math.floor(now / 60_000);
  const calendarPeriod=typeof range==='string'?range:null;
  const selectedWindow=calendarPeriod?calendarWindow(calendarPeriod,now,periodOffset):null;
  const periodData=useMemo(()=>calendarPeriod?periodInsights(state.trees,calendarPeriod,now,periodOffset,tag,species):null,[state.trees,calendarPeriod,minute,periodOffset,tag,species]);
  const since = new Date(now); since.setHours(0, 0, 0, 0); if (typeof range==='number' && range) since.setDate(since.getDate() - range + 1);
  const insightData = useMemo(() => sessionInsights(state.trees, { now, since: selectedWindow?.start ?? (range ? since.getTime() : 0), until: selectedWindow?.end ?? Infinity, tag, day, species }), [state.trees, range, periodOffset, tag, day, species, minute]);
  const filtered = insightData.selected;
  const stats = useMemo(() => getStats(filtered, now), [filtered, minute]), all = useMemo(() => getStats(state.trees, now), [state.trees, minute]);
  const month = new Date(now); month.setDate(1); month.setMonth(month.getMonth() + monthOffset);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), leading = (month.getDay() + 6) % 7;
  const totals = new Map<string, number>(); for (const t of state.trees) if (t.outcome === 'grown' && t.finishedAt<=now) totals.set(dayKey(t.finishedAt), (totals.get(dayKey(t.finishedAt)) ?? 0) + t.minutes);
  const monthMinutes = [...totals].filter(([k]) => k.startsWith(dayKey(month.getTime()).slice(0, 7))).reduce((n, [, value]) => n + value, 0);
  const byTag = tagInsights(filtered);
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, minutes: stats.grown.filter(t => new Date(t.startedAt).getHours() === hour).reduce((n, t) => n + t.minutes, 0) })); const best = hours.reduce((a, b) => a.minutes >= b.minutes ? a : b);
  if (!state.trees.length) return <>
    <Heading title="My progress"/>
    <Card>
      <Text style={u.h2}>Your first session</Text>
      <Text style={u.body}>Finish a timer to see your minutes, trees and daily progress here.</Text>
      <Button onPress={onFocus}>{state.active ? 'Back to timer' : 'Choose a time'}</Button>
    </Card>
    <ScreenTimeReport now={now}/>
  </>;
  return <><Heading title="My progress"  note="See when you focused and for how long."/>
    <View style={[u.row,{marginBottom:12}]}>{(['day','week','month','year'] as const).map(value=><Chip key={value} selected={range===value} onPress={()=>{setRange(value);setPeriodOffset(0);setDay(null);}}>{{day:'Day',week:'Week',month:'Month',year:'Year'}[value]}</Chip>)}</View>
    <View style={{marginBottom:12}}>
      <Button secondary onPress={() => setFilters(!filters)}>{filters ? 'Hide filters' : 'Filter by time or task'}</Button>
      {typeof range === 'number' && <Text style={u.small}>{range ? `Last ${range} days` : 'All time'}</Text>}
      {tag && <Button secondary onPress={() => setTag(null)}>{`Clear task: ${tag}`}</Button>}
    </View>
    {filters && <>
    <View style={[u.row, { marginBottom: 15 }]}>{([7, 30, 365, 0] as const).map(n => <Chip key={n} selected={range === n} onPress={() => { setRange(n); setDay(null); }}>{n ? `${n} days` : 'All time'}</Chip>)}</View>
    <View style={[u.row, { marginBottom: 15 }]}>{[null, ...new Set([...state.tags, ...state.trees.map(t => t.tag)])].map(t => <Chip key={t ?? '__all__'} selected={tag === t} onPress={() => setTag(t)}>{t ?? 'All intentions'}</Chip>)}</View>
    </>}
    {species && <Button secondary onPress={() => setSpecies(null)}>{`Clear ${CATALOG[species].name} filter`}</Button>}
    <Card><View style={u.between}><View><Text style={u.metric}>{stats.total} min</Text><Text style={u.muted}>completed focus</Text></View><View><Text style={u.metric}>{all.streak}</Text><Text style={u.muted}>day streak</Text></View></View><Text style={u.body}>{stats.grown.length} grown · {filtered.length - stats.grown.length} withered · {filtered.length ? Math.round(stats.grown.length / filtered.length * 100) : 0}% completion</Text><Text style={u.muted}>{best.minutes ? `Most focused starting hour: ${String(best.hour).padStart(2, '0')}:00` : 'Finish a timer to see your progress.'}</Text></Card>

    {periodData && calendarPeriod && <PeriodChart data={periodData} period={calendarPeriod} offset={periodOffset} change={value=>{setPeriodOffset(value);setDay(null);}}/>}
    <View style={{marginBottom:14}}><Button secondary onPress={() => setDetails(!details)}>{details ? 'Hide details' : 'Calendar and more details'}</Button></View>
    {details && <>
    <FocusInsights trees={state.trees} tags={state.tags} now={now}/>
    <Card><View style={u.between}><Button secondary onPress={() => { setMonthOffset(n => n - 1); setDay(null); }}>Previous</Button><Text style={u.small}>{month.toLocaleDateString('en', { month: 'short', year: 'numeric' })}</Text><Button secondary disabled={monthOffset >= 0} onPress={() => { setMonthOffset(n => n + 1); setDay(null); }}>Next</Button></View><Text style={u.muted}>{monthMinutes} minutes this month across all designs and intentions · tap a date to filter</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={i} style={[u.muted, { width: '13.1%', textAlign: 'center' }]}>{d}</Text>)}{Array.from({ length: leading }, (_, i) => <View key={`blank-${i}`} style={{ width: '13.1%', height: 42 }}/>)}{Array.from({ length: days }, (_, i) => { const d = new Date(month.getFullYear(), month.getMonth(), i + 1), key = dayKey(d.getTime()), value = totals.get(key) ?? 0; return <View key={key} style={{ width: '13.1%' }}><Chip compact selected={day === key || value > 0} onPress={() => { setDay(day === key ? null : key); setRange(0); }}>{String(i + 1)}</Chip></View>; })}</View>{day && <Button secondary onPress={() => setDay(null)}>{`Clear ${day} filter`}</Button>}</Card>
    <Card><Text style={u.h2}>Time by task</Text><Text style={u.muted}>Completed minutes and sessions for the selected filters.</Text>{byTag.map(t => <View key={t.name}><View style={u.between}><Text verbatim style={u.small}>{t.name}</Text><Text style={u.muted}>{t.minutes} min · {t.grown}/{t.total} completed</Text></View><View style={{ height: 5, backgroundColor: '#EDF1E5', marginTop: 6, borderRadius: 4 }}><View style={{ height: 5, borderRadius: 4, backgroundColor: state.tagColors[t.name] ?? '#73916A', width: `${stats.total ? t.minutes / stats.total * 100 : 0}%` }}/></View></View>)}{!byTag.length && <Text style={u.body}>No sessions match these filters.</Text>}</Card>
    <Card><Text style={u.h2}>Focus by tree design</Text><Text style={u.body}>Your time and task filters apply here. Choose a design to filter the totals, chart, recent sessions and CSV.</Text><View style={u.row}><Chip selected={species === null} onPress={() => setSpecies(null)}>All designs</Chip>{insightData.designs.slice(0, visibleDesigns).map(row => <View key={row.species} style={{ maxWidth: '100%' }}><Chip selected={species === row.species} onPress={() => setSpecies(row.species)}>{`${CATALOG[row.species].name} · ${row.minutes} min`}</Chip><Text style={u.muted}>{row.grown} grown · {row.withered} withered</Text></View>)}</View>{visibleDesigns < insightData.designs.length && <Button secondary onPress={() => setVisibleDesigns(n => n + 12)}>Show more design insights</Button>}{!insightData.designs.length && <Text style={u.muted}>No tree designs match these dates and intention.</Text>}</Card>

    <Card><Text style={u.h2}>Achievements</Text>{achievements(state.trees, now).map(a => <View key={a.name} style={u.between}><View><Text style={u.small}>{a.earned ? '✓ ' : '○ '}{a.name}</Text><Text verbatim style={u.muted}>{a.note}</Text></View><Text style={u.pill}>{a.earned ? 'Earned' : 'Growing'}</Text></View>)}</Card>
    </>}
    <ScreenTimeReport now={now}/>
    <Card><Text style={u.h2}>Your recent sessions</Text>{filtered.slice(-20).reverse().map(t => <View key={t.id} style={u.between}><View style={{ flex: 1 }}><Text style={u.small}>{t.tag} · {CATALOG[t.species].name}</Text><Text style={u.muted}>{new Date(t.finishedAt).toLocaleString()} · {t.mode ?? 'countdown'}</Text>{!!t.note && <Text verbatim style={u.body}>{t.note}</Text>}</View><Text style={u.small}>{t.outcome === 'grown' ? `${t.minutes} min` : 'Withered'}</Text></View>)}{!filtered.length && <Text style={u.body}>No sessions match these filters.</Text>}<Button secondary onPress={() => void shareCSV(filtered).catch(e => setError(e.message))}>Export filtered sessions as CSV</Button>{!!error && <Text style={u.error}>{error}</Text>}</Card>
  </>;
}

export const ProgressScreen = React.memo(ProgressScreenView, (a, b) => a.state === b.state && Math.floor(a.now / 60_000) === Math.floor(b.now / 60_000));
