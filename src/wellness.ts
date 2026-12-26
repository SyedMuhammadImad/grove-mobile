import type { SoundLayers } from './catalog';
export const BREATHING = [
  {id:'gentle',name:'Gentle return',steps:[4,0,6,0],note:'Let the out-breath soften. No breath holding.'},
  {id:'steady',name:'Steady rhythm',steps:[5,0,5,0],note:'An even, unhurried rhythm. Breathe at your own pace.'},
  {id:'square',name:'A quiet square',steps:[4,4,4,4],note:'Optional gentle pauses. Skip holds if they feel uncomfortable.'},
  {id:'unwind',name:'Slow evening',steps:[3,0,7,0],note:'A longer out-breath, without forcing it.'},
] as const;
export function breathPhase(steps: readonly number[], elapsed:number) {
  const total=steps.reduce((a,b)=>a+b,0);let position=Math.max(0,Math.floor(elapsed))%total;
  const names=['Breathe in','Rest gently','Breathe out','Rest gently'];
  for(let i=0;i<steps.length;i++){if(position<steps[i])return {name:names[i],index:i,duration:steps[i],remaining:steps[i]-position};position-=steps[i];}
  return {name:'Breathe in',index:0,duration:4,remaining:4};
}
export const WELLNESS_MIXES: {name:string;color:string;layers:SoundLayers}[]=[
  {name:'Rain in the clearing',color:'#DDE7E4',layers:{rain:.7,brook:.2}},
  {name:'A quiet shoreline',color:'#DCE8ED',layers:{ocean:.8,wind:.2}},
  {name:'Warm reading room',color:'#ECE0D0',layers:{fire:.6,warmth:.25}},
  {name:'Night under the trees',color:'#DFDFED',layers:{night:.7,wind:.2}},
  {name:'Still water',color:'#DEEADB',layers:{brook:.65,bells:.15}},
  {name:'Open sky',color:'#E2E9F0',layers:{wind:.65,bells:.1}},
  {name:'Soft shelter',color:'#EADDD8',layers:{rain:.35,fire:.45}},
  {name:'A place to return',color:'#E9E6D4',layers:{ocean:.4,warmth:.3,bells:.15}},
];
