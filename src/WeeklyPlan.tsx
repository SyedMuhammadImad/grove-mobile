import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './LocalizedText';
import { Button, Chip, Field, u } from './ui';
import { COLORS as C } from './art';
import type { GroveState, Action } from './engine';
import { duration, weeklyProgress } from './weeklyGoal';

type Props = { state: GroveState; now: number };

export function GoalStatus({ state, now, edit }: Props & { edit?: () => void }) {
  const goal = state.weeklyGoal;
  const stats = useMemo(() => goal && weeklyProgress(goal, state.trees, now),
    [goal, state.trees, Math.floor(now / 60000)]);
  if (!goal || !stats) return null;
  const { weekDone, weekLeft, left } = stats;
  return <View style={styles.status}>
    <View style={styles.line}>
      <Text verbatim numberOfLines={1} style={styles.task}>{goal.task}</Text>
      {edit && <Pressable accessibilityRole="button" onPress={edit} style={styles.edit}>
        <Text style={styles.action}>Edit goal</Text>
      </Pressable>}
    </View>
    <View style={styles.line}>
      <Text style={styles.today}>{!weekLeft ? 'Weekly goal reached!' : !left ? 'Done for today!' : <>{duration(left)} <Text>left today</Text></>}</Text>
      <Text style={u.small}><Text>This week</Text> · {duration(weekDone)} / {duration(goal.minutes)}</Text>
    </View>
    <View style={styles.track}><View style={[styles.fill,{width:`${Math.min(100,100*weekDone/goal.minutes)}%`}]}/></View>
  </View>;
}

export function GoalEditor({ state, now, dispatch, close }: Props & { dispatch: (action: Action) => void; close: () => void }) {
  const goal = state.weeklyGoal;
  const [name, setName] = useState(goal?.task ?? '');
  const [hours,setHours] = useState(goal ? String(Math.floor(goal.minutes / 60)) : '');
  const [minutes,setMinutes] = useState(goal ? String(goal.minutes % 60) : '');
  const [removing,setRemoving] = useState(false);
  const task = state.tags.find(t => t.toLowerCase() === name.trim().toLowerCase()) ?? name.trim();
  const total = Number(hours)*60 + Number(minutes);
  const valid = /^\d{0,3}$/.test(hours) && /^\d{0,2}$/.test(minutes) && Number(minutes)<60 && total>0 && total<=10080;
  const full = !state.tags.includes(task) && state.tags.length >= 20;
  const plan = useMemo(() => valid && task ? weeklyProgress({task,minutes:total},state.trees,now) : null,
    [valid, task, total, state.trees, Math.floor(now/60000)]);
  if (removing) return <View style={styles.form}>
    <Text style={u.body}>Remove this goal? Your past sessions will stay saved.</Text>
    <Button onPress={() => {dispatch({type:'weekly-goal',goal:null});close();}}>Remove goal</Button>
    <Button secondary onPress={() => setRemoving(false)}>Keep goal</Button>
  </View>;
  return <View style={styles.form}>
    <Text style={styles.task}>What do you want to do?</Text>
    <Field accessibilityLabel="Activity" placeholder="For example, Programming" maxLength={24} value={name} onChangeText={setName}/>
    <View style={u.row}>{state.tags.slice(0,full ? 20 : 3).map(t => <Chip key={t} selected={t===task} onPress={() => setName(t)}>{t}</Chip>)}</View>
    {full && <Text style={u.error}>Choose an existing task. You already have 20.</Text>}
    <Text style={styles.task}>How much time each week?</Text>
    <View style={u.row}>
      <View style={styles.field}><Text style={u.body}>Hours</Text><Field accessibilityLabel="Hours" keyboardType="number-pad" maxLength={3} placeholder="9" value={hours} onChangeText={setHours}/></View>
      <View style={styles.field}><Text style={u.body}>Minutes</Text><Field accessibilityLabel="Minutes" keyboardType="number-pad" maxLength={2} placeholder="0" value={minutes} onChangeText={setMinutes}/></View>
    </View>
    {!valid && !!(hours || minutes) && <Text style={u.error}>Use 1 minute to 168 hours. Minutes must be under 60.</Text>}
    {plan && <Text style={styles.today}>{plan.left ? <>{duration(plan.left)} <Text>left today</Text></> : 'Done for today!'}</Text>}
    <Button disabled={!task || !valid || full || /[\x00-\x1f]/.test(task)} onPress={() => {dispatch({type:'weekly-goal',goal:{task,minutes:total}});close();}}>Save goal</Button>
    <Text style={u.body}>The week starts on Monday. Grove splits the time left across the remaining days. You can do it in short sessions.</Text>
    {goal && <Button secondary onPress={() => setRemoving(true)}>Remove goal</Button>}
  </View>;
}

const styles=StyleSheet.create({
  status:{gap:4, marginBottom:10},
  line:{flexDirection:'row', flexWrap:'wrap', alignItems:'center',justifyContent:'space-between',columnGap:6},
  task:{fontSize:18,fontWeight:'600',color:C.ink,flexShrink:1},
  edit:{minHeight:40,justifyContent:'center',paddingHorizontal:4},
  action:{fontSize:14,color:C.green,textDecorationLine:'underline'},
  today:{fontSize:15,color:C.ink,fontWeight:'600'},
  track:{height:6,borderRadius:3,backgroundColor:'#DFE7D7',marginTop:4},
  fill:{height:6,borderRadius:3,backgroundColor:C.green},
  form:{gap:9,paddingBottom:12},field:{flex:1,minWidth:80,gap:3}
});
