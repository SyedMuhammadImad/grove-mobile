import { CATALOG, SPECIES, type Species } from './catalog';
import { unlocked, wallet, type GroveState } from './engine';
export type NurseryFilter = 'all' | 'owned' | 'affordable' | 'locked';
export type NurserySort = 'collection' | 'price' | 'name';
export const familyOf = (id: Species) => CATALOG[id].family ?? (CATALOG[id].season ? 'Seasonal' : 'Classic');
export const NURSERY_FAMILIES = [...new Set(SPECIES.map(familyOf))];
const searchable = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function nurseryItems(state: GroveState, query: string, availability: NurseryFilter, family: string | null, sort: NurserySort): Species[] {
  const coins = wallet(state), term = searchable(query.trim());
  const items = SPECIES.filter(id => {
    const entry = CATALOG[id], owned = unlocked(state, id), affordable = !owned && !entry.season && entry.cost <= coins;
    return (!term || searchable(`${entry.name} ${familyOf(id)}`).includes(term)) && (!family || familyOf(id) === family) &&
      (availability === 'all' || (availability === 'owned' ? owned : availability === 'affordable' ? affordable : !owned));
  });
  if (sort === 'name') items.sort((a,b) => CATALOG[a].name.localeCompare(CATALOG[b].name));
  if (sort === 'price') items.sort((a,b) => (CATALOG[a].season ? Infinity : CATALOG[a].cost) - (CATALOG[b].season ? Infinity : CATALOG[b].cost) || CATALOG[a].name.localeCompare(CATALOG[b].name));
  return items;
}
export function quickPicks(state: GroveState): Species[] {
  return [...new Set([state.species, ...state.trees.slice(-30).reverse().map(tree => tree.species), ...SPECIES])].filter(id => unlocked(state,id)).slice(0,8);
}
