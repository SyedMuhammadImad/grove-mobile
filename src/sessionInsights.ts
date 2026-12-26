import { CATALOG, type Species } from './catalog';
import { dayKey, type Tree } from './engine';

type Filters = { now: number; since: number; until: number; tag: string | null; species: Species | null; day: string | null };
export function tagInsights(trees: readonly Tree[]) {
  const totals = new Map<string, { name: string; minutes: number; grown: number; total: number }>();
  for (const tree of trees) {
    const row = totals.get(tree.tag) ?? { name: tree.tag, minutes: 0, grown: 0, total: 0 };
    row.total++;
    if (tree.outcome === 'grown') { row.grown++; row.minutes += tree.minutes; }
    totals.set(tree.tag, row);
  }
  return [...totals.values()].sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name));
}
export function sessionInsights(trees: readonly Tree[], filters: Filters) {
  const selected: Tree[] = [];
  const byDesign = new Map<Species, { species: Species; minutes: number; grown: number; withered: number }>();
  for (const tree of trees) {
    if (tree.finishedAt > filters.now || tree.finishedAt < filters.since || tree.finishedAt >= filters.until ||
      (filters.tag !== null && tree.tag !== filters.tag) || (filters.day !== null && dayKey(tree.finishedAt) !== filters.day)) continue;
    const row = byDesign.get(tree.species) ?? { species: tree.species, minutes: 0, grown: 0, withered: 0 };
    if (tree.outcome === 'grown') { row.minutes += tree.minutes; row.grown++; } else row.withered++;
    byDesign.set(tree.species, row);
    if (filters.species === null || tree.species === filters.species) selected.push(tree);
  }
  const designs = [...byDesign.values()].sort((a, b) => b.minutes - a.minutes || CATALOG[a.species].name.localeCompare(CATALOG[b.species].name));
  selected.sort((a, b) => a.finishedAt - b.finishedAt || a.id.localeCompare(b.id));
  return { selected, designs };
}
