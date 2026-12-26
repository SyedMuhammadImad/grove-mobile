import type { Tree } from './engine';

export function csv(trees: Tree[]) {
  const cell = (v: unknown) => `"${String(typeof v === 'string' && /^[=+@\-\t\r\n]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const rows: unknown[][] = [['id', 'started_at', 'finished_at', 'minutes', 'tag', 'tree', 'outcome', 'mode', 'intention_note']];
  for (const t of trees) rows.push([t.id, new Date(t.startedAt).toISOString(), new Date(t.finishedAt).toISOString(), t.minutes, t.tag, t.species, t.outcome, t.mode ?? 'countdown', t.note ?? '']);
  return rows.map(row => row.map(cell).join(',')).join('\r\n');
}
