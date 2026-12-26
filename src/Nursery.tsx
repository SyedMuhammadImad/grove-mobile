import React, { useMemo, useState } from 'react';
import { Text } from './LocalizedText';
import { ScrollView, View } from 'react-native';
import { CATALOG, SPECIES } from './catalog';
import { TreeArt } from './art';
import { type GroveState, type Action, unlocked, wallet } from './engine';
import { familyOf, NURSERY_FAMILIES, nurseryItems, type NurseryFilter, type NurserySort } from './nurseryModel';
import { Button, Card, Chip, Field, u } from './ui';

export function Nursery({ state, dispatch, openSeason }: { state: GroveState; dispatch: (action: Action) => void; openSeason: () => void }) {
  const [query,setQuery]=useState(''), [availability,setAvailability]=useState<NurseryFilter>('all'), [family,setFamily]=useState<string|null>(null), [sort,setSort]=useState<NurserySort>('collection'), [visible,setVisible]=useState(12);
  const items=useMemo(()=>nurseryItems(state,query,availability,family,sort),[state,query,availability,family,sort]);
  const coins=wallet(state), locked=!!state.active;
  return <>
    <Card><Text style={u.h2}>{coins} coins to grow with</Text><Text style={u.body}>{SPECIES.filter(id=>unlocked(state,id)).length} / {SPECIES.length} original trees and garden plants collected. Earn one coin per completed focus minute; coins have no cash value. Botanical and imagined designs use Grove’s original vector artwork.</Text></Card>
    <Field accessibilityLabel="Search tree collection" autoCapitalize="none" autoCorrect={false} placeholder="Search trees or collections…" value={query} maxLength={80} onChangeText={value=>{setQuery(value);setVisible(12);}}/>
    <View style={[u.row,{marginVertical:12}]}>{(['all','owned','affordable','locked'] as const).map(value=><Chip key={value} selected={availability===value} onPress={()=>{setAvailability(value);setVisible(12);}}>{{all:'All designs',owned:'Collected',affordable:'Can unlock',locked:'Still to grow'}[value]}</Chip>)}</View>
    <Text style={u.muted}>{family?`${family} collection`:'All collections'} · swipe to explore</Text>
    <ScrollView horizontal accessibilityLabel="Tree collections" showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingVertical:6}} style={{marginBottom:12}}><Chip selected={family===null} onPress={()=>{setFamily(null);setVisible(12);}}>All collections</Chip>{NURSERY_FAMILIES.map(value=><Chip key={value} selected={family===value} onPress={()=>{setFamily(value);setVisible(12);}}>{value}</Chip>)}</ScrollView>
    <View style={[u.row,{marginBottom:12}]}>{(['collection','price','name'] as const).map(value=><Chip key={value} selected={sort===value} onPress={()=>{setSort(value);setVisible(12);}}>{{collection:'Collection order',price:'Coin price',name:'A–Z'}[value]}</Chip>)}</View>
    <Text accessibilityLiveRegion="polite" style={[u.muted,{marginBottom:12}]}>{items.length} designs match · showing {Math.min(visible,items.length)}</Text>
    {items.slice(0,visible).map(id=>{
      const entry=CATALOG[id], owned=unlocked(state,id), seasonal=!!entry.season && !owned;
      return <Card key={id}><View style={u.row}><TreeArt species={id} size={100}/><View style={{flex:1}}><Text verbatim style={u.h2}>{entry.name}</Text><Text style={u.muted}>{familyOf(id)}</Text><Text verbatim style={u.body}>{entry.note}</Text><Text style={u.pill}>{owned?'Collected':seasonal?'Seasonal reward':`${entry.cost} coins`}</Text></View></View>
        {seasonal?<><Text style={u.muted}>Earn this design through its calendar-quarter reward track. Once collected, it stays yours.</Text><Button secondary onPress={openSeason}>See this season’s rewards</Button></>:<Button secondary disabled={locked || (!owned && coins<entry.cost) || state.species===id} onPress={()=>dispatch(owned?{type:'choose',species:id}:{type:'buy',species:id})}>{state.species===id?'Selected for your next session':owned?'Choose this design':`Unlock for ${entry.cost} coins`}</Button>}
      </Card>;
    })}
    {!items.length && <Card><Text style={u.h2}>A little more room to explore.</Text><Text style={u.body}>No designs match these filters.</Text><Button secondary onPress={()=>{setQuery('');setAvailability('all');setFamily(null);setVisible(12);}}>Clear collection filters</Button></Card>}
    {visible<items.length && <Button secondary onPress={()=>setVisible(value=>value+12)}>Show 12 more designs</Button>}
  </>;
}
