import { validLayers, type SoundLayers } from './catalog';
export type SavedMix = { name: string; layers: SoundLayers };
export function validSavedMix(value: unknown): value is SavedMix {
  if (!value || typeof value !== 'object') return false;
  const mix = value as Partial<SavedMix>;
  return typeof mix.name === 'string' && mix.name.trim() === mix.name && mix.name.length > 0 && mix.name.length <= 30 && validLayers(mix.layers) && Object.values(mix.layers).some(level => !!level && level > 0);
}
export function parseSavedMixes(raw: string | null): SavedMix[] {
  if (raw === null) return [];
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new Error('Saved mixes could not be read safely.'); }
  if (!Array.isArray(value) || value.length > 12 || !value.every(validSavedMix) || new Set(value.map((mix: SavedMix) => mix.name.toLowerCase())).size !== value.length) throw new Error('Saved mixes could not be read safely.');
  return value;
}
export function serializeSavedMixes(mixes: SavedMix[]): string {
  if (mixes.length > 12 || !mixes.every(validSavedMix) || new Set(mixes.map(mix => mix.name.toLowerCase())).size !== mixes.length) throw new Error('The saved mix is invalid.');
  return JSON.stringify(mixes);
}
