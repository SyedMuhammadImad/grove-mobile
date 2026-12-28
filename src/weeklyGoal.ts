import type { Tree } from './engine';

export type WeeklyGoal = { task: string; minutes: number };

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && `${hours}h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ');
}

// Use local calendar dates, including weeks when the clock changes.
// Today's target stays fixed during the day. Redistribute missed or extra
// time across the remaining days each morning, rounding whole minutes up.
export function weeklyProgress(goal: WeeklyGoal, trees: Tree[], now: number) {
  const date = new Date(now);
  date.setHours(0,0,0,0);
  const today = date.getTime(), day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  const monday = date.getTime();
  let weekDone = 0, todayDone = 0;
  for (const tree of trees) {
    if (tree.outcome !== 'grown' || tree.tag !== goal.task ||
        tree.finishedAt < monday || tree.finishedAt > now) continue;
    weekDone += tree.minutes;
    if (tree.finishedAt >= today) todayDone += tree.minutes;
  }
  const daily = Math.max(0, Math.ceil((goal.minutes - weekDone + todayDone) / (7 - day)));
  const left = Math.max(0, daily - todayDone);
  const weekLeft = Math.max(0, goal.minutes - weekDone);
  return { daily, left, todayDone, weekDone, weekLeft, day };
}
