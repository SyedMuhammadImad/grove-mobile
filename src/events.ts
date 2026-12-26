import type { GroveState } from './engine';
import { CATALOG, type Species } from './catalog';
import manifest from '../content/events.json';
const thresholds = [90, 240, 600];
export function eventClaim(id: string) {
  const match=/^event:(\d{4})-(0[1-9]|1[0-2]):([1-3])$/.exec(id);
  return match ? { month:Number(match[2]), tier:Number(match[3]), year:Number(match[1]) } : null;
}
export const eventCoins = (id: string) => {const claim=eventClaim(id);return claim ? claim.tier===1?25:claim.tier===2?75:0 : 0;};
export const eventUnlocked = (claimed: string[], species: Species) => claimed.some(id=>{const c=eventClaim(id);return c?.tier===3 && manifest.themes[c.month-1].species===species;});
export function monthlyEvent(state: GroveState, now: number, offset=0) {
  const date=new Date(now), start=new Date(date.getFullYear(),date.getMonth()+offset,1).getTime(), d=new Date(start);
  const end=new Date(d.getFullYear(),d.getMonth()+1,1).getTime(), month=d.getMonth()+1;
  const theme=manifest.themes[month-1], species=theme.species as Species;
  if(!CATALOG[species]) throw new Error('Unknown event tree in content manifest.');
  const id=`${d.getFullYear()}-${String(month).padStart(2,'0')}`;
  const minutes=state.trees.filter(t=>t.outcome==='grown' && t.finishedAt>=start && t.finishedAt<end && t.finishedAt<=now).reduce((n,t)=>n+t.minutes,0);
  const active=now>=start && now<end;
  return {...theme,species,id,start,end,minutes,active,tiers:thresholds.map((target,i)=>({id:`event:${id}:${i+1}`,target,coins:i===0?25:i===1?75:0,species:i===2?species:null,done:active && minutes>=target,claimed:state.claimed.includes(`event:${id}:${i+1}`)}))};
}
