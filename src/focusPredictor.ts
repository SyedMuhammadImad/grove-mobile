import type { Tree } from './engine';

export type FocusPrediction = { hour: number; weekday: number; nextAt: number; minutes: number; probability: number; evidence: number; confidence: 'limited' | 'moderate'; tag: string };
export type FocusReview = { period: 'week' | 'month'; start: number; end: number; sessions: number; completed: number; minutes: number; priorMinutes: number; notes: string[] };

// A small, locally fitted empirical model. Each candidate's successes and failures
// are shrunk toward the user's own completion baseline to limit sparse-data noise.
export function trainFocusPredictor(trees: readonly Tree[], now: number, activeTags?: readonly string[]) {
  const allowed = activeTags ? new Set(activeTags) : null;
  const history = trees.filter(t => (!allowed || allowed.has(t.tag)) && Number.isFinite(t.startedAt) && Number.isFinite(t.finishedAt) && t.finishedAt <= now && t.finishedAt >= now - 90 * 86400_000 && t.finishedAt >= t.startedAt && Number.isFinite(t.minutes) && t.minutes > 0 && t.minutes <= 1440 && (t.outcome === 'grown' || t.outcome === 'withered'));
  const total = history.length, successes = history.filter(t => t.outcome === 'grown').length;
  const baseline = (successes + 1) / (total + 2);
  const durations = history.filter(t => t.outcome === 'grown').map(t => t.minutes).sort((a,b) => a-b);
  const minutes = durations.length >= 3 ? Math.max(5, Math.min(90, Math.round(durations[Math.floor((durations.length - 1) / 2)] / 5) * 5)) : 25;
  const exact = new Map<string, { count: number; wins: number }>();
  const hourly = new Map<string, { count: number; wins: number }>();
  for (const tree of history) {
    const date = new Date(tree.startedAt), hour = date.getHours();
    const keys = [[exact, JSON.stringify([tree.tag,date.getDay(),hour])], [hourly, JSON.stringify([tree.tag,hour])]] as const;
    for (const [map,key] of keys) { const row = map.get(key) ?? { count: 0, wins: 0 }; row.count++; if (tree.outcome === 'grown') row.wins++; map.set(key,row); }
  }
  const candidates: FocusPrediction[] = [];
  for (const [key, matches] of exact) {
    const [tag, weekday, hour] = JSON.parse(key) as [string, number, number];
    const context = hourly.get(JSON.stringify([tag,hour])) ?? { count: 0, wins: 0 };
    const n = matches.count + context.count * .25;
    const wins = matches.wins + context.wins * .25;
    const probability = (wins + 6 * baseline) / (n + 6);
    const next = new Date(now); next.setHours(0,0,0,0); next.setDate(next.getDate() + (weekday-next.getDay()+7)%7); next.setHours(hour,0,0,0);
    if (next.getTime() <= now || next.getDay() !== weekday || next.getHours() !== hour) { next.setDate(next.getDate()+7); next.setHours(hour,0,0,0); }
    if (next.getDay() !== weekday || next.getHours() !== hour) continue;
    candidates.push({ hour, weekday, nextAt: next.getTime(), minutes, probability, evidence: matches.count, confidence: total >= 12 && n >= 4 ? 'moderate' : 'limited', tag });
  }
  let best: FocusPrediction | null = null;
  for (const candidate of candidates) if (!best || candidate.probability > best.probability || (candidate.probability === best.probability && (candidate.evidence > best.evidence || (candidate.evidence === best.evidence && candidate.nextAt < best.nextAt)))) best = candidate;
  return { baseline, count: total, completed: successes, recommendation: total >= 5 && successes >= 3 ? best : null, suggestedMinutes: minutes };
}

export function focusReview(trees: readonly Tree[], now: number, period: 'week' | 'month'): FocusReview {
  const date = new Date(now); date.setHours(0,0,0,0);
  if (period === 'week') date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  else date.setDate(1);
  const start = date.getTime();
  const endDate = new Date(start); if (period === 'week') endDate.setDate(endDate.getDate()+7); else endDate.setMonth(endDate.getMonth()+1);
  const end = Math.min(endDate.getTime(), now + 1);
  const prior = new Date(start); if (period === 'week') prior.setDate(prior.getDate()-7); else prior.setMonth(prior.getMonth()-1);
  const valid = trees.filter(t => Number.isFinite(t.finishedAt) && t.finishedAt <= now && Number.isFinite(t.minutes) && t.minutes > 0 && t.minutes <= 1440);
  const current = valid.filter(t => t.finishedAt >= start && t.finishedAt < end);
  const priorMinutes = valid.filter(t => t.finishedAt >= prior.getTime() && t.finishedAt < start && t.outcome === 'grown').reduce((n,t) => n+t.minutes,0);
  return { period,start,end,sessions:current.length,completed:current.filter(t=>t.outcome==='grown').length,minutes:current.filter(t=>t.outcome==='grown').reduce((n,t)=>n+t.minutes,0),priorMinutes,notes:current.filter(t=>!!t.note?.trim()).sort((a,b)=>b.finishedAt-a.finishedAt).slice(0,3).map(t=>t.note!.trim()) };
}
