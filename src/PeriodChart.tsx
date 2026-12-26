import React from 'react';
import { Text } from './LocalizedText';
import { View } from 'react-native';
import type { CalendarPeriod, periodInsights } from './insightPeriods';
import { Button, Card, u } from './ui';

export function PeriodChart({ data, period, offset, change }: { data: ReturnType<typeof periodInsights>; period: CalendarPeriod; offset: number; change: (offset:number)=>void }) {
  const max=Math.max(1,...data.buckets.map(bucket=>bucket.minutes));
  return <Card><View style={u.between}><Button secondary accessibilityLabel={`Previous ${period}`} disabled={offset<=-1199} onPress={()=>change(offset-1)}>Previous</Button><Text style={[u.small,{flex:1,textAlign:'center'}]}>{data.title}</Text><Button secondary accessibilityLabel={`Next ${period}`} disabled={offset===0} onPress={()=>change(offset+1)}>Next</Button></View>
    <View style={{flexDirection:'row',alignItems:'flex-end',gap:2,height:126}}>{data.buckets.map((bucket,index)=><View key={`${bucket.date}-${index}`} accessible accessibilityLabel={`${bucket.label}, ${bucket.minutes} focus minutes`} style={{flex:1,alignItems:'center',justifyContent:'flex-end',height:126}}><View style={{width:'85%',height:Math.max(2,bucket.minutes/max*100),backgroundColor:bucket.minutes?'#73916A':'#E5E7DD',borderRadius:3}}/><Text style={[u.muted,{fontSize:9}]}>{data.buckets.length<=12 || index%6===0?bucket.label.replace(':00',''):''}</Text></View>)}</View>
    <Text style={u.body}>Previous full {period}: {data.previousMinutes} focused minutes.</Text><Text style={u.muted}>Sessions are grouped by local completion time. The selected current period includes completed sessions so far; the previous-period value covers the whole period. Week starts Monday.</Text>
  </Card>;
}
