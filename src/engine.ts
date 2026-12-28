import type { WeeklyGoal } from './weeklyGoal';
import { CATALOG, SOUNDS, SPECIES, Sound, Species, SoundLayers, validLayers, TAG_COLORS } from './catalog';
import { LandStyle, validLandStyle } from './landStyles';
import { eventClaim, eventCoins, eventUnlocked, monthlyEvent } from './events';
import { seasonalClaim, seasonalCoins, seasonalUnlocked, seasonTrack } from './seasons';
export { SPECIES, Species } from './catalog';
export const TAGS = ['Study', 'Work', 'Read', 'Create', 'Unwind'] as const;
export type Tag = string;
export type FocusMode = 'countdown' | 'stopwatch' | 'pomodoro';
export const STORAGE_KEY = 'grove.state.v1';
export const MAX_PAUSE = 300_000;
export type PlantingPreset = { id: string; name: string; minutes: number; species: Species; tag: string; mode: FocusMode };
export type Session = { id: string; startedAt: number; endsAt: number; minutes: number; species: Species; tag: Tag;
  note?: string; coinMultiplier?: 1 | 3; targetMinutes?: number; blocking?: boolean; mode?: FocusMode; pausedAt?: number; pausedMs?: number; elapsedMs?: number; roomId?: string; roomOffsetMs?: number };
export type Tree = Session & { outcome: 'grown' | 'withered'; finishedAt: number; editedAt?: number };
export type GuardWindow = { id: string; name: string; days: number[]; start: number; end: number; enabled: boolean };
export type GroveState = { weeklyGoal?: WeeklyGoal; landStyle: LandStyle; allowPause: boolean; version: 1; minutes: number; species: Species; tag: Tag; goal: number; alerts: boolean;
  strict: boolean; active: Session | null; trees: Tree[]; mode: FocusMode; tags: string[]; tagColors: Record<string, string>; purchases: Species[];
  claimed: string[]; layers: SoundLayers; sound: Sound; volume: number; breakMinutes: number; longBreakMinutes: number;
  autoFocus: boolean; breakEndsAt: number | null; reminderMinutes: number | null; guardMode: 'blocklist' | 'allowlist'; windows: GuardWindow[]; extendTimer: boolean; nextNote: string; presets: PlantingPreset[] };
export const initialState = (): GroveState => ({ landStyle: 'meadow', allowPause: true, version: 1, minutes: 25, species: 'oak', tag: 'Study', goal: 60,
  alerts: false, strict: false, active: null, trees: [], mode: 'countdown', tags: [...TAGS], tagColors: {}, purchases: [], claimed: [],
  sound: 'off', layers: {}, volume: .35, breakMinutes: 5, longBreakMinutes: 15, autoFocus: false, breakEndsAt: null, reminderMinutes: null,
  guardMode: 'blocklist', windows: [], extendTimer: false, nextNote: '', presets: [] });
export type Action =
  | { type: 'weekly-goal'; goal: WeeklyGoal | null }
  | { type: 'choose'; allowPause?: boolean; landStyle?: LandStyle; minutes?: number; species?: Species; tag?: Tag; goal?: number; alerts?: boolean; strict?: boolean;
      mode?: FocusMode; extendTimer?: boolean; sound?: Sound; volume?: number; breakMinutes?: number; longBreakMinutes?: number;
      autoFocus?: boolean; reminderMinutes?: number | null; guardMode?: 'blocklist' | 'allowlist' }
  | { type: 'preset-save'; id: string; name: string }
  | { type: 'preset-use' | 'preset-remove'; id: string }
  | { type: 'note'; text: string }
  | { type: 'edit-tree'; id: string; tag: string; note: string; now: number }
  | { type: 'tag-remove'; name: string }
  | { type: 'tag-color'; tag: string; color: string }
  | { type: 'start'; now: number; id: string; roomId?: string; roomOffsetMs?: number; roomSpecies?: Species }
  | { type: 'room-result'; id: string; outcome: 'grown' | 'withered'; now: number }
  | { type: 'tick' | 'abandon' | 'finish' | 'pause' | 'resume'; now: number }
  | { type: 'tag'; name: string }
  | { type: 'buy'; species: Species }
  | { type: 'claim'; id: string; now: number }
  | { type: 'windows'; windows: GuardWindow[] }
  | { type: 'audio'; sound?: Sound; volume?: number; layers?: SoundLayers }
  | { type: 'skip-break' };
const time = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const mins = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 5 && v <= 180;
const tagValid = (v: unknown): v is string => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 24 && !/[\x00-\x1f]/.test(v);
const modes = ['countdown', 'stopwatch', 'pomodoro'];
export function dayKey(t: number): string { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function clock(n: number): string { const seconds = Math.max(0, Math.floor(n)); return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`; }
export function deadline(s: Session): number { return s.endsAt + (s.pausedAt === undefined ? 0 : MAX_PAUSE) - (s.roomOffsetMs ?? 0); }
export function targetDeadline(s: Session): number { return s.targetMinutes === undefined ? deadline(s) : s.startedAt + s.targetMinutes * 60_000 + (s.pausedMs ?? 0) + (s.pausedAt === undefined ? 0 : MAX_PAUSE); }
export function extending(s: Session, now: number): boolean { return s.targetMinutes !== undefined && elapsed(s, now) >= s.targetMinutes * 60_000; }
export function overtimeSeconds(s: Session, now: number): number { return s.targetMinutes === undefined ? 0 : Math.max(0, Math.floor((elapsed(s, now) - s.targetMinutes * 60_000) / 1000)); }
export function remaining(s: Session, now: number): number { return Math.max(0, Math.min((s.targetMinutes ?? s.minutes) * 60, Math.ceil(((s.targetMinutes === undefined ? s.endsAt : s.startedAt + s.targetMinutes * 60_000 + (s.pausedMs ?? 0)) - (s.pausedAt ?? now + (s.roomOffsetMs ?? 0))) / 1000))); }
export function elapsed(s: Session, now: number): number { return Math.max(0, Math.min(s.minutes * 60_000, (s.pausedAt ?? now + (s.roomOffsetMs ?? 0)) - s.startedAt - (s.pausedMs ?? 0))); }
function resume(s: Session, now: number): Session { if (s.pausedAt === undefined) return s; const pause = Math.min(MAX_PAUSE, Math.max(0, now - s.pausedAt)); const next = { ...s, endsAt: s.endsAt + pause, pausedMs: (s.pausedMs ?? 0) + pause }; delete next.pausedAt; return next; }
function settle(state: GroveState, now: number, action: 'tick' | 'abandon' | 'finish'): GroveState {
  if (!state.active || !time(now)) return state;
  let active = state.active;
  if (active.roomId && action === 'tick') return state;
  if (active.pausedAt !== undefined && (now >= active.pausedAt + MAX_PAUSE || action !== 'tick')) active = resume(active, now);
  const automatic = active.pausedAt === undefined && now >= active.endsAt;
  const stopwatchFinish = action === 'finish' && active.mode === 'stopwatch';
  if (!automatic && action === 'tick') return active === state.active ? state : { ...state, active };
  const duration = elapsed(active, automatic ? active.endsAt : now);
  const extendedFinish = action === 'finish' && active.targetMinutes !== undefined && now >= targetDeadline(active);
  const grown = !active.roomId && (automatic || extendedFinish || (stopwatchFinish && duration >= 60_000));
  const tree: Tree = { ...active, outcome: grown ? 'grown' : 'withered', finishedAt: automatic ? active.endsAt : Math.max(active.startedAt + (active.pausedMs ?? 0), now),
    ...((active.mode === 'stopwatch' || active.targetMinutes !== undefined) ? { minutes: Math.max(1, Math.floor(duration / 60_000)), elapsedMs: duration } : {}),
    ...(active.roomId ? { finishedAt: Math.max(active.startedAt, Math.min(active.endsAt - 1, now + (active.roomOffsetMs ?? 0))) } : {}) };
  delete tree.pausedAt;
  const trees = [...state.trees, tree];
  const pomodoros = trees.filter(t => t.outcome === 'grown' && t.mode === 'pomodoro').length;
  const breakEndsAt = grown && active.mode === 'pomodoro' ? tree.finishedAt + (pomodoros % 4 === 0 ? state.longBreakMinutes : state.breakMinutes) * 60_000 : null;
  return { ...state, active: null, trees, breakEndsAt };
}
export function reduce(state: GroveState, action: Action): GroveState {
  switch (action.type) {
    case 'choose': {
      if (state.active) return state;
      return { ...state, allowPause: typeof action.allowPause === 'boolean' ? action.allowPause : state.allowPause, landStyle: validLandStyle(action.landStyle) ? action.landStyle : state.landStyle, minutes: mins(action.minutes) ? action.minutes : state.minutes,
        species: SPECIES.includes(action.species!) && unlocked(state, action.species!) ? action.species! : state.species,
        tag: state.tags.includes(action.tag!) ? action.tag! : state.tag, goal: [30, 60, 90, 120].includes(action.goal!) ? action.goal! : state.goal,
        alerts: typeof action.alerts === 'boolean' ? action.alerts : state.alerts,
        strict: typeof action.strict === 'boolean' ? action.strict : state.strict,
        mode: modes.includes(action.mode!) ? action.mode! : state.mode,
        extendTimer: typeof action.extendTimer === 'boolean' ? action.extendTimer : state.extendTimer,
        sound: SOUNDS.includes(action.sound!) ? action.sound! : state.sound,
        volume: typeof action.volume === 'number' && Number.isFinite(action.volume) && action.volume >= 0 && action.volume <= 1 ? action.volume : state.volume,
        breakMinutes: [1, 3, 5, 10, 15].includes(action.breakMinutes!) ? action.breakMinutes! : state.breakMinutes,
        longBreakMinutes: [10, 15, 20, 30].includes(action.longBreakMinutes!) ? action.longBreakMinutes! : state.longBreakMinutes,
        reminderMinutes: action.reminderMinutes === null || (Number.isInteger(action.reminderMinutes) && action.reminderMinutes! >= 0 && action.reminderMinutes! < 1440) ? action.reminderMinutes! : state.reminderMinutes,
        autoFocus: typeof action.autoFocus === 'boolean' ? action.autoFocus : state.autoFocus,
        guardMode: action.guardMode === 'allowlist' || action.guardMode === 'blocklist' ? action.guardMode : state.guardMode };
    }
    case 'start':
      if (state.active || !time(action.now) || !action.id || state.trees.some(t => t.id === action.id)) return state;
      return { ...state, breakEndsAt: null, active: { id: action.id, startedAt: action.now,
        endsAt: action.now + (state.mode === 'stopwatch' ? 180 : state.extendTimer && state.mode === 'countdown' && !action.roomId ? 180 : state.minutes) * 60_000,
        minutes: state.mode === 'stopwatch' || (state.extendTimer && state.mode === 'countdown' && !action.roomId) ? 180 : state.minutes,
        ...(state.extendTimer && state.mode === 'countdown' && !action.roomId ? { targetMinutes: state.minutes } : {}), note: state.nextNote, species: action.roomId && SPECIES.includes(action.roomSpecies!) ? action.roomSpecies! : state.species, tag: state.tag,
        coinMultiplier: 3, blocking: state.strict, mode: state.mode, ...(action.roomId ? { roomId: action.roomId, roomOffsetMs: action.roomOffsetMs ?? 0 } : {}) } };
    case 'room-result': {
      const active = state.active;
      if (!active?.roomId || active.roomId !== action.id || !time(action.now) || (action.outcome === 'grown' && action.now < active.endsAt)) return state;
      const tree: Tree = { ...active, outcome: action.outcome, finishedAt: action.outcome === 'grown' ? active.endsAt : Math.max(active.startedAt, Math.min(active.endsAt - 1, action.now)) };
      return { ...state, active: null, trees: [...state.trees, tree] };
    }
    case 'tick': case 'abandon': case 'finish': return settle(state, action.now, action.type);
    case 'pause':
      if (!state.allowPause || !state.active || state.active.blocking || state.active.roomId || state.active.pausedAt !== undefined || !time(action.now) || action.now < state.active.startedAt || action.now >= state.active.endsAt) return state;
      return { ...state, active: { ...state.active, pausedAt: action.now } };
    case 'resume': return state.active && time(action.now) && state.active.pausedAt !== undefined && action.now >= state.active.pausedAt ? { ...state, active: resume(state.active, action.now) } : state;
    case 'weekly-goal': {
      if (state.active) return state;
      if (!action.goal) {
        const { weeklyGoal, ...rest } = state;
        return rest;
      }
      const { minutes } = action.goal;
      const name = action.goal.task.trim();
      if (!tagValid(name) || !Number.isInteger(minutes) || minutes < 1 || minutes > 7 * 1440) return state;
      const existing = state.tags.find(t => t.toLowerCase() === name.toLowerCase());
      if (!existing && state.tags.length >= 20) return state;
      const task = existing ?? name;
      return { ...state, tag: task, tags: existing ? state.tags : [...state.tags, task], weeklyGoal: { task, minutes } };
    }
    case 'tag': { const name = action.name.trim(); return !state.active && tagValid(name) && state.tags.length < 20 && !state.tags.some(t => t.toLowerCase() === name.toLowerCase()) ? { ...state, tags: [...state.tags, name] } : state; }
    case 'edit-tree': { const tree = state.trees.find(t => t.id === action.id); return tree && tagValid(action.tag) && (state.tags.includes(action.tag) || tree.tag === action.tag) && validNote(action.note) && time(action.now) ? { ...state, trees: state.trees.map(t => t === tree ? { ...tree, tag: action.tag, note: action.note, editedAt: Math.max(tree.finishedAt, (tree.editedAt ?? tree.finishedAt) + 1, action.now) } : t) } : state; }
    case 'note': return !state.active && validNote(action.text) ? { ...state, nextNote: action.text } : state;
    case 'tag-color': return !state.active && state.tags.includes(action.tag) && Object.values(TAG_COLORS).includes(action.color as typeof TAG_COLORS.Moss) ? { ...state, tagColors: { ...state.tagColors, [action.tag]: action.color } } : state;
    case 'tag-remove': { if (state.weeklyGoal?.task === action.name || state.active || state.tags.length <= 1 || !state.tags.includes(action.name)) return state; const tags = state.tags.filter(t => t !== action.name); return { ...state, tags, tagColors: Object.fromEntries(Object.entries(state.tagColors).filter(([t]) => t !== action.name)), tag: state.tag === action.name ? tags[0] : state.tag, presets: state.presets.filter(p => p.tag !== action.name) }; }
    case 'preset-save': { const name = action.name.trim(); return !state.active && state.presets.length < 8 && /^[a-zA-Z0-9-]{1,60}$/.test(action.id) && tagValid(name) && !state.presets.some(p => p.id === action.id || p.name.toLowerCase() === name.toLowerCase()) ? { ...state, presets: [...state.presets, { id: action.id, name, minutes: state.minutes, species: state.species, tag: state.tag, mode: state.mode }] } : state; }
    case 'preset-remove': return !state.active ? { ...state, presets: state.presets.filter(p => p.id !== action.id) } : state;
    case 'preset-use': { const p = state.presets.find(p => p.id === action.id); return p ? reduce(state, { type: 'choose', minutes: p.minutes, species: p.species, tag: p.tag, mode: p.mode }) : state; }
    case 'buy': return !CATALOG[action.species]?.season && !state.active && SPECIES.includes(action.species) && !unlocked(state, action.species) && wallet(state) >= CATALOG[action.species].cost ? { ...state, purchases: [...state.purchases, action.species] } : state;
    case 'claim': return time(action.now) && [...challenges(state, action.now), ...seasonTrack(state, action.now).tiers, ...monthlyEvent(state, action.now).tiers].some(c => c.id === action.id && c.done && !c.claimed) ? { ...state, claimed: [...state.claimed, action.id] } : state;
    case 'windows': return !state.active && validWindows(action.windows) ? { ...state, windows: action.windows } : state;
    case 'skip-break': return state.breakEndsAt !== null ? { ...state, breakEndsAt: null } : state;
    case 'audio': return { ...state, layers: action.layers !== undefined && validLayers(action.layers) ? { ...action.layers } : action.sound !== undefined ? {} : state.layers, sound: SOUNDS.includes(action.sound!) ? action.sound! : state.sound,
      volume: typeof action.volume === 'number' && Number.isFinite(action.volume) && action.volume >= 0 && action.volume <= 1 ? action.volume : state.volume };
  }
}
export const unlocked = (s: GroveState, species: Species) => (CATALOG[species].season ? seasonalUnlocked(s.claimed, CATALOG[species].season!) : CATALOG[species].cost === 0 || s.purchases.includes(species) || eventUnlocked(s.claimed, species));
const rewardFor = (id: string) => eventClaim(id) ? eventCoins(id) : seasonalClaim(id) ? seasonalCoins(id) : id.startsWith('daily25:') ? 10 : id.startsWith('daily60:') ? 25 : id.startsWith('weekly180:') ? 60 : id.startsWith('monthly20:') ? 100 : 0;
export const earnedCoins = (tree: Tree) => tree.outcome === 'grown' ? tree.minutes * (tree.coinMultiplier ?? 1) : 0;
export const wallet = (s: GroveState) => Math.max(0, s.trees.reduce((n, t) => n + earnedCoins(t), 0) + s.claimed.reduce((n, id) => n + rewardFor(id), 0) - s.purchases.reduce((n, id) => n + CATALOG[id].cost, 0));
export function challenges(s: GroveState, now: number) {
  const d = new Date(now), today = dayKey(now), month = today.slice(0, 7), weekDate = new Date(d); weekDate.setDate(d.getDate() - (d.getDay() + 6) % 7); const week = dayKey(weekDate.getTime());
  const grown = s.trees.filter(t => t.outcome === 'grown' && t.finishedAt <= now);
  const sum = (filter: (t: Tree) => boolean) => grown.filter(filter).reduce((n, t) => n + t.minutes, 0);
  return [
    { id: `daily25:${today}`, title: 'A little beginning', target: 25, value: sum(t => dayKey(t.finishedAt) === today), unit: 'minutes today' },
    { id: `daily60:${today}`, title: 'An hour for yourself', target: 60, value: sum(t => dayKey(t.finishedAt) === today), unit: 'minutes today' },
    { id: `weekly180:${week}`, title: 'Steady roots', target: 180, value: sum(t => dayKey(t.finishedAt) >= week && t.finishedAt <= now), unit: 'minutes this week' },
    { id: `monthly20:${month}`, title: 'A growing habit', target: 20, value: grown.filter(t => dayKey(t.finishedAt).startsWith(month)).length, unit: 'trees this month' },
  ].map(c => ({ ...c, reward: rewardFor(c.id), done: c.value >= c.target, claimed: s.claimed.includes(c.id) }));
}
export function achievements(trees: Tree[], now = Date.now()) { const eligible = trees.filter(t => t.finishedAt <= now); const grown = eligible.filter(t => t.outcome === 'grown'); const minutes = grown.reduce((n, t) => n + t.minutes, 0); return [
  { name: 'First roots', note: 'Grow your first tree', earned: grown.length >= 1 },
  { name: 'A little woodland', note: 'Grow 10 trees', earned: grown.length >= 10 },
  { name: 'Deep roots', note: 'Focus for 10 hours', earned: minutes >= 600 },
  { name: 'A flourishing forest', note: 'Grow 100 trees', earned: grown.length >= 100 },
  { name: 'Seven steady days', note: 'Reach a seven-day streak', earned: longestStreak(eligible) >= 7 },
]; }
function longestStreak(trees: Tree[]) { const days = [...new Set(trees.filter(t => t.outcome === 'grown').map(t => dayKey(t.finishedAt)))].sort(); let n = 0, best = 0, previous = ''; for (const day of days) { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() - 1); n = dayKey(d.getTime()) === previous ? n + 1 : 1; previous = day; best = Math.max(best, n); } return best; }
export function getStats(trees: Tree[], now: number) {
  const grown = trees.filter(t => t.outcome === 'grown' && t.finishedAt <= now), daily = new Map<string, number>();
  grown.forEach(t => daily.set(dayKey(t.finishedAt), (daily.get(dayKey(t.finishedAt)) ?? 0) + t.minutes));
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (6 - i)); return { key: dayKey(d.getTime()), label: d.toLocaleDateString('en', { weekday: 'narrow' }), minutes: daily.get(dayKey(d.getTime())) ?? 0 }; });
  let streak = 0; const d = new Date(now); if (!daily.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  while (daily.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }
  return { grown, today: daily.get(dayKey(now)) ?? 0, total: grown.reduce((n, t) => n + t.minutes, 0), streak, week };
}
export function validWindows(v: unknown): v is GuardWindow[] { return Array.isArray(v) && v.length <= 2 && new Set(v.map(w => w?.id)).size === v.length && v.every(w => w && typeof w.id === 'string' && /^[a-zA-Z0-9-]{1,60}$/.test(w.id) && tagValid(w.name) && Array.isArray(w.days) && w.days.length > 0 && w.days.length <= 7 && new Set(w.days).size === w.days.length && w.days.every((d: unknown) => Number.isInteger(d) && Number(d) >= 0 && Number(d) <= 6) && Number.isInteger(w.start) && w.start >= 0 && w.start < 1440 && Number.isInteger(w.end) && w.end >= 0 && w.end < 1440 && (w.end - w.start + 1440) % 1440 >= 15 && typeof w.enabled === 'boolean'); }
function object(v: unknown): v is Record<string, unknown> { return !!v && typeof v === 'object' && !Array.isArray(v); }
const validNote = (v: unknown): v is string => typeof v === 'string' && v.length <= 280 && !/[\x00-\x08\x0b-\x1f]/.test(v);
function isSession(v: unknown, tree = false): v is Session {
  if (!object(v) || typeof v.id !== 'string' || !v.id.length || v.id.length > 150 || !time(v.startedAt) || !time(v.endsAt) || !SPECIES.includes(v.species as Species) || !tagValid(v.tag) || (v.blocking !== undefined && typeof v.blocking !== 'boolean') || (v.mode !== undefined && !modes.includes(v.mode as string))) return false;
  if ((v.coinMultiplier !== undefined && v.coinMultiplier !== 1 && v.coinMultiplier !== 3) || (v.note !== undefined && !validNote(v.note)) || (v.targetMinutes !== undefined && (!mins(v.targetMinutes) || v.mode !== 'countdown' || v.roomId !== undefined))) return false;
  const paused = v.pausedMs ?? 0;
  if (!time(paused) || (v.pausedAt !== undefined && (!time(v.pausedAt) || v.pausedAt < v.startedAt || v.pausedAt >= v.endsAt || v.blocking === true)) || (v.roomId !== undefined && (typeof v.roomId !== 'string' || v.roomId.length > 80)) || (v.roomOffsetMs !== undefined && (typeof v.roomOffsetMs !== 'number' || !Number.isSafeInteger(v.roomOffsetMs) || Math.abs(v.roomOffsetMs) > 315_360_000_000))) return false;
  if ((v.mode === 'stopwatch' || v.targetMinutes !== undefined) && tree) return Number.isInteger(v.minutes) && Number(v.minutes) >= 1 && Number(v.minutes) <= 180 && time(v.elapsedMs) && v.elapsedMs <= 10_800_000 && time(v.finishedAt) && v.finishedAt <= v.endsAt && v.elapsedMs === Math.min(10_800_000, v.finishedAt - v.startedAt - paused) && v.minutes === Math.max(1, Math.floor(v.elapsedMs / 60_000)) && (v.targetMinutes === undefined || v.endsAt - v.startedAt === 10_800_000 + paused);
  return mins(v.minutes) && (v.targetMinutes === undefined || v.minutes === 180) && v.endsAt - v.startedAt === v.minutes * 60_000 + paused;
}
export function parseSaved(raw: string | null): GroveState {
  if (raw === null) return initialState();
  const v: unknown = JSON.parse(raw);
  if (!object(v) || v.version !== 1 || !mins(v.minutes) || !SPECIES.includes(v.species as Species) || !tagValid(v.tag) || ![30, 60, 90, 120].includes(v.goal as number) || !Array.isArray(v.trees) || (v.active !== null && !isSession(v.active)) || (v.alerts !== undefined && typeof v.alerts !== 'boolean') || (v.strict !== undefined && typeof v.strict !== 'boolean') || (v.pendingStart !== undefined && !isSession(v.pendingStart))) throw new Error('Saved progress has an unsupported format.');
  const ids = new Set<string>();
  for (const value of v.trees) {
    if (!isSession(value, true)) throw new Error('Saved progress could not be validated.');
    const t = value as Tree;
    if ((t.editedAt !== undefined && (!time(t.editedAt) || t.editedAt < t.finishedAt)) || !['grown', 'withered'].includes(t.outcome) || !time(t.finishedAt) || t.finishedAt < t.startedAt || (t.mode === 'stopwatch' || t.targetMinutes !== undefined ? (t.elapsedMs as number) > t.finishedAt - t.startedAt || (t.outcome === 'grown' && (t.elapsedMs as number) < (t.targetMinutes ?? 1) * 60_000) : t.outcome === 'grown' ? t.finishedAt !== t.endsAt : t.finishedAt >= t.endsAt) || ids.has(t.id)) throw new Error('Saved progress could not be validated.');
    ids.add(t.id);
  }
  if (v.active && ids.has((v.active as Session).id)) throw new Error('Duplicate active session.');
  const result = { ...initialState(), ...v, active: v.active as Session | null, trees: v.trees as Tree[] } as GroveState & { pendingStart?: Session };
  delete result.pendingStart;
  if (typeof result.allowPause !== 'boolean' || !validLandStyle(result.landStyle) || !modes.includes(result.mode) || !Array.isArray(result.tags) || result.tags.length > 20 || !result.tags.length || result.tags.some(t => !tagValid(t)) || new Set(result.tags.map(t => t.toLowerCase())).size !== result.tags.length || !result.tags.includes(result.tag) || !Array.isArray(result.purchases) || result.purchases.some(p => !SPECIES.includes(p) || CATALOG[p].cost === 0) || new Set(result.purchases).size !== result.purchases.length || !unlocked(result, result.species) || !Array.isArray(result.claimed) || result.claimed.length > 20_000 || result.claimed.some(id => typeof id !== 'string' || (!seasonalClaim(id) && !eventClaim(id) && !/^(daily25|daily60|weekly180):\d{4}-\d{2}-\d{2}$|^monthly20:\d{4}-\d{2}$/.test(id))) || new Set(result.claimed).size !== result.claimed.length || !SOUNDS.includes(result.sound) || !Number.isFinite(result.volume) || result.volume < 0 || result.volume > 1 || ![1, 3, 5, 10, 15].includes(result.breakMinutes) || ![10, 15, 20, 30].includes(result.longBreakMinutes) || typeof result.autoFocus !== 'boolean' || !['blocklist', 'allowlist'].includes(result.guardMode) || !validWindows(result.windows) || (result.reminderMinutes !== null && (!Number.isInteger(result.reminderMinutes) || result.reminderMinutes < 0 || result.reminderMinutes >= 1440)) || (result.breakEndsAt !== null && !time(result.breakEndsAt))) throw new Error('Saved preferences could not be validated.');
  if (!object(result.tagColors) || Object.entries(result.tagColors).length > 20 || Object.entries(result.tagColors).some(([tag, color]) => !result.tags.includes(tag) || !Object.values(TAG_COLORS).includes(color as typeof TAG_COLORS.Moss)) || !validLayers(result.layers) || typeof result.extendTimer !== 'boolean' || !validNote(result.nextNote) || !Array.isArray(result.presets) || result.presets.length > 8 || new Set(result.presets.map(p => p.id)).size !== result.presets.length || new Set(result.presets.map(p => p.name.toLowerCase())).size !== result.presets.length || result.presets.some(p => !p || typeof p.id !== 'string' || !/^[a-zA-Z0-9-]{1,60}$/.test(p.id) || !tagValid(p.name) || !mins(p.minutes) || !SPECIES.includes(p.species) || !unlocked(result, p.species) || !result.tags.includes(p.tag) || !modes.includes(p.mode))) throw new Error('Saved planting preferences could not be validated.');
  if (result.weeklyGoal !== undefined) {
    const plan = result.weeklyGoal;
    if (!plan || !tagValid(plan.task) || !result.tags.includes(plan.task) ||
        !Number.isInteger(plan.minutes) || plan.minutes < 1 || plan.minutes > 7 * 1440) {
      throw new Error('Check your weekly goal and try again.');
    }
    result.weeklyGoal = { task: plan.task, minutes: plan.minutes };
  }
  return result;
}
export function exportBackup(s: GroveState): string { return JSON.stringify({ format: 'grove-backup', schema: 1, exportedAt: new Date().toISOString(), state: { ...s, active: null, breakEndsAt: null } }, null, 2); }
export function importBackup(current: GroveState, raw: string): GroveState {
  if (current.active) throw new Error('Finish your session before importing progress.');
  if (raw.length > 20_000_000) throw new Error('Backup exceeds the 20 MB limit.');
  const payload: unknown = JSON.parse(raw);
  if (!object(payload) || payload.format !== 'grove-backup' || payload.schema !== 1 || !object(payload.state)) throw new Error('Choose a Grove backup JSON file.');
  const incoming = parseSaved(JSON.stringify(payload.state));
  if (incoming.active) throw new Error('A backup cannot contain an active session.');
  const map = new Map(current.trees.map(t => [t.id, t]));
  const signature = (t: Tree) => JSON.stringify(Object.entries(t).sort(([a], [b]) => a.localeCompare(b)));
  const identity = (t: Tree) => { const { tag, note, editedAt, ...immutable } = t; return signature(immutable as Tree); };
  for (const t of incoming.trees) {
    const prior = map.get(t.id);
    if (!prior) { map.set(t.id, t); continue; }
    if (signature(prior) === signature(t)) continue;
    const oldEdit = prior.editedAt ?? prior.finishedAt, newEdit = t.editedAt ?? t.finishedAt;
    if (identity(prior) !== identity(t) || oldEdit === newEdit) throw new Error('Conflicting session IDs. Your current progress has been kept.');
    if (newEdit > oldEdit) map.set(t.id, t);
  }
  const merged = { ...current, trees: [...map.values()].sort((a, b) => a.finishedAt - b.finishedAt), purchases: [...new Set([...current.purchases, ...incoming.purchases])], claimed: [...new Set([...current.claimed, ...incoming.claimed])] };
  const earned = merged.trees.reduce((n, t) => n + earnedCoins(t), 0) + merged.claimed.reduce((n, id) => n + rewardFor(id), 0);
  if (merged.purchases.reduce((n, p) => n + CATALOG[p].cost, 0) > earned) throw new Error('Merged purchases exceed earned coins. Export each forest before resolving this conflict.');
  if (!current.weeklyGoal && incoming.weeklyGoal) {
    const restored = reduce(merged,{type:'weekly-goal',goal:incoming.weeklyGoal});
    return parseSaved(JSON.stringify(restored));
  }
  return parseSaved(JSON.stringify(merged));
}
