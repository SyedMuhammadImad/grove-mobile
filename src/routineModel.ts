import type { FocusMode } from './engine';
import type { Tree } from './engine';
import { trainFocusPredictor } from './focusPredictor';

export type FocusRoutine = { id: 'student' | 'professional' | 'creator'; name: string; minutes: number; mode: FocusMode };
export const ROUTINE_KEY = 'grove.focus-routines.v1';
export const defaultRoutines: FocusRoutine[] = [
  { id: 'student', name: 'Student', minutes: 25, mode: 'pomodoro' },
  { id: 'professional', name: 'Professional', minutes: 45, mode: 'countdown' },
  { id: 'creator', name: 'Creator', minutes: 60, mode: 'countdown' },
];

export type AdaptivePlan = { minutes: number; mode: FocusMode; tag: string; nextAt: number; evidence: number };
export function adaptivePlan(trees: readonly Tree[], tags: readonly string[], now: number): AdaptivePlan | null {
  const model = trainFocusPredictor(trees, now, tags);
  const choice = model.recommendation;
  if (!choice || choice.confidence !== 'moderate' || choice.evidence < 3 || choice.probability <= model.baseline || !tags.includes(choice.tag) ||
    !Number.isInteger(choice.minutes) || choice.minutes < 5 || choice.minutes > 180 || choice.nextAt <= now) return null;
  return { minutes: choice.minutes, mode: 'countdown', tag: choice.tag, nextAt: choice.nextAt, evidence: choice.evidence };
}

export function canApplyAdaptivePlan(plan: AdaptivePlan | null, tags: readonly string[], active: boolean, starting: boolean): plan is AdaptivePlan {
  return !!plan && !active && !starting && tags.includes(plan.tag) && Number.isInteger(plan.minutes) && plan.minutes >= 5 && plan.minutes <= 180;
}

export function validRoutines(value: unknown): value is FocusRoutine[] {
  if (!Array.isArray(value) || value.length !== 3) return false;
  return defaultRoutines.every((item, index) => {
    const r = value[index];
    return r && r.id === item.id && typeof r.name === 'string' && r.name.trim() === r.name && r.name.length >= 1 && r.name.length <= 24 && !/[\x00-\x1f]/.test(r.name) &&
      Number.isInteger(r.minutes) && r.minutes >= 5 && r.minutes <= 180 && ['countdown', 'pomodoro'].includes(r.mode);
  });
}

export function editRoutine(routines: FocusRoutine[], id: FocusRoutine['id'], minutes: number, mode: FocusRoutine['mode']): FocusRoutine[] {
  const next = routines.map(r => r.id === id ? { ...r, minutes, mode } : r);
  if (!validRoutines(next)) throw new Error('Choose 5–180 whole minutes and a supported timer mode.');
  return next;
}

export async function persistRoutineEdit(routines: FocusRoutine[], id: FocusRoutine['id'], minutes: number, mode: FocusRoutine['mode'], write: (key: string, value: string) => Promise<void>): Promise<FocusRoutine[]> {
  const next = editRoutine(routines, id, minutes, mode);
  await write(ROUTINE_KEY, JSON.stringify(next));
  return next;
}

export async function persistRoutineEditWhenReady(ready: boolean, routines: FocusRoutine[], id: FocusRoutine['id'], minutes: number, mode: FocusRoutine['mode'], write: (key: string, value: string) => Promise<void>): Promise<FocusRoutine[]> {
  if (!ready) throw new Error('Saved routines must load before editing.');
  return persistRoutineEdit(routines, id, minutes, mode, write);
}
