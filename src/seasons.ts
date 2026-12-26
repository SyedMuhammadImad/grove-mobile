import type { GroveState } from './engine';
import type { Species } from './catalog';

const names = ['Winter stillness', 'Spring beginnings', 'Summer shade', 'Autumn lanterns'];
const trees: Species[] = ['snowbirch', 'wisteria', 'palmetto', 'lantern'];
export function seasonAt(now: number) {
  // Calendar quarters are the same on both hemispheres; names describe Grove's fictional garden.
  const date = new Date(now), quarter = Math.floor(date.getMonth() / 3) + 1;
  return { id: `${date.getFullYear()}-Q${quarter}`, quarter, title: names[quarter - 1], species: trees[quarter - 1],
    start: new Date(date.getFullYear(), (quarter - 1) * 3, 1).getTime(), end: new Date(date.getFullYear(), quarter * 3, 1).getTime() };
}
export function seasonTrack(state: GroveState, now: number) {
  const season = seasonAt(now);
  const minutes = state.trees.filter(t => t.outcome === 'grown' && t.finishedAt >= season.start && t.finishedAt < season.end && t.finishedAt <= now).reduce((n, t) => n + t.minutes, 0);
  return { ...season, minutes, tiers: [120, 360, 750].map((target, i) => ({ id: `season:${season.id}:${i + 1}`, target,
    coins: i === 0 ? 30 : i === 1 ? 75 : 0, species: i === 2 ? season.species : null, done: minutes >= target,
    claimed: state.claimed.includes(`season:${season.id}:${i + 1}`) })) };
}
export const seasonalClaim = (id: string) => /^season:\d{4}-Q[1-4]:[1-3]$/.test(id);
export const seasonalCoins = (id: string) => seasonalClaim(id) ? id.endsWith(':1') ? 30 : id.endsWith(':2') ? 75 : 0 : 0;
export const seasonalUnlocked = (claimed: string[], quarter: number) => claimed.some(id => seasonalClaim(id) && id.endsWith(`Q${quarter}:3`));
