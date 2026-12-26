import { dayKey, type Tree } from './engine';
import type { Species } from './catalog';
export type CalendarPeriod = 'day' | 'week' | 'month' | 'year';
export function calendarWindow(period: CalendarPeriod, now: number, offset = 0) {
  if (!Number.isFinite(now) || !Number.isInteger(offset) || offset > 0 || offset < -1200) throw new Error('Invalid calendar period');
  const start = new Date(now); start.setHours(0,0,0,0);
  if (!Number.isFinite(start.getTime())) throw new Error('Invalid calendar date');
  if (period === 'day') start.setDate(start.getDate()+offset);
  if (period === 'week') start.setDate(start.getDate()-(start.getDay()+6)%7+offset*7);
  if (period === 'month') { start.setDate(1); start.setMonth(start.getMonth()+offset); }
  if (period === 'year') { start.setMonth(0,1); start.setFullYear(start.getFullYear()+offset); }
  const end = new Date(start);
  if (period === 'day' || period === 'week') end.setDate(end.getDate()+(period==='day'?1:7));
  if (period === 'month') end.setMonth(end.getMonth()+1);
  if (period === 'year') end.setFullYear(end.getFullYear()+1);
  const title = period==='year'?String(start.getFullYear()):period==='month'?start.toLocaleDateString('en',{month:'long',year:'numeric'}):period==='day'?start.toLocaleDateString('en',{day:'numeric',month:'short',year:'numeric'}):`${start.toLocaleDateString('en',{day:'numeric',month:'short'})} – ${new Date(end.getTime()-1).toLocaleDateString('en',{day:'numeric',month:'short',year:'numeric'})}`;
  return {start:start.getTime(),end:end.getTime(),title};
}
export function periodInsights(trees: readonly Tree[], period: CalendarPeriod, now: number, offset=0, tag: string|null=null, species: Species|null=null) {
  if (!Number.isInteger(offset) || offset < -1199 || offset > 0) throw new Error('Invalid calendar offset');
  const window=calendarWindow(period,now,offset), previous=calendarWindow(period,now,offset-1);
  const accepts=(tree:Tree)=>tree.finishedAt<=now && (tag===null || tree.tag===tag) && (species===null || tree.species===species);
  const selected=trees.filter(tree=>accepts(tree)&&tree.finishedAt>=window.start&&tree.finishedAt<window.end);
  const previousMinutes=trees.filter(tree=>accepts(tree)&&tree.outcome==='grown'&&tree.finishedAt>=previous.start&&tree.finishedAt<previous.end).reduce((sum,tree)=>sum+tree.minutes,0);
  const first=new Date(window.start), days=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const count=period==='day'?24:period==='week'?7:period==='month'?days:12;
  const minutes=Array<number>(count).fill(0);
  for(const tree of selected) if(tree.outcome==='grown') {
    const date=new Date(tree.finishedAt);
    const index=period==='day'?date.getHours():period==='year'?date.getMonth():period==='month'?date.getDate()-1:(date.getDay()+6)%7;
    minutes[index]+=tree.minutes;
  }
  const buckets=minutes.map((value,index)=>{
    const date=period==='day'?new Date(first.getFullYear(),first.getMonth(),first.getDate(),index):period==='year'?new Date(first.getFullYear(),index,1):new Date(first.getFullYear(),first.getMonth(),first.getDate()+index);
    const label=period==='day'?`${String(index).padStart(2,'0')}:00`:period==='year'?date.toLocaleDateString('en',{month:'short'}):period==='week'?date.toLocaleDateString('en',{weekday:'short'}):String(index+1);
    return {label,minutes:value,date:dayKey(date.getTime())};
  });
  return {...window,previousMinutes,selected,buckets};
}
