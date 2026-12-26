import React from 'react';
import { Text } from './LocalizedText';
import { View } from 'react-native';
import type { Action, GroveState } from './engine';
import { monthlyEvent } from './events';
import { CATALOG } from './catalog';
import { TreeArt } from './art';
import { Button, Card, u } from './ui';
export function EventsScreen({state,now,dispatch}:{state:GroveState;now:number;dispatch:(a:Action)=>void}) {
  const event=monthlyEvent(state,now);
  return <><Card><View style={{backgroundColor:event.color,borderRadius:18,padding:18,alignItems:'center'}}><Text style={u.pill}>All event rewards are free</Text><TreeArt species={event.species} size={160}/><Text style={u.h2}>{event.title}</Text><Text style={u.body}>{event.id} · {event.minutes} focused minutes</Text></View><Text style={u.body}>A new original theme every calendar month. All three reward tiers are yours to earn, without VIP payments. Only completed focus during this month counts.</Text><Text style={u.muted}>Collect before {new Date(event.end).toLocaleDateString()}. Existing unlocks are never charged again. Content ships with Grove and works offline; this is a personal event calendar, not a live global competition.</Text></Card>{event.tiers.map(t=><Card key={t.id}><Text style={u.h2}>{t.species?`Unlock ${CATALOG[t.species].name}`:`${t.coins} nursery coins`}</Text><Text style={u.body}>{Math.min(event.minutes,t.target)} / {t.target} minutes</Text><Button secondary disabled={!t.done||t.claimed} onPress={()=>dispatch({type:'claim',id:t.id,now})}>{t.claimed?'Reward collected':t.done?'Collect event reward':'Keep growing'}</Button></Card>)}<Card><Text style={u.h2}>Coming to your garden</Text>{[1,2,3].map(offset=>{const e=monthlyEvent(state,now,offset);return <View key={e.id} style={{paddingVertical:8}}><Text style={u.small}>{e.id} · {e.title}</Text><Text style={u.muted}>{CATALOG[e.species].name} · free reward track</Text></View>;})}</Card></>;
}
