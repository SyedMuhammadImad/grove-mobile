import { EXTRA_CATALOG, type TreeDesign } from './catalogExtra';
const CLASSIC_SPECIES = ['oak', 'pine', 'blossom', 'maple', 'willow', 'cedar', 'jacaranda', 'baobab', 'moonflower', 'wisteria', 'palmetto', 'lantern', 'snowbirch'] as const;
export const SPECIES = [...CLASSIC_SPECIES, ...Object.keys(EXTRA_CATALOG) as (keyof typeof EXTRA_CATALOG)[]] as const;
export type Species = typeof SPECIES[number];
export const CATALOG: Record<Species, { name: string; note: string; cost: number; leaf: string; light: string; season?: number; family?: string; design?: TreeDesign }> = {
  oak: { name: 'Little oak', note: 'Small beginnings. Strong roots.', cost: 0, leaf: '#5E8753', light: '#85A169' },
  pine: { name: 'Mountain pine', note: 'Find your own quiet place.', cost: 0, leaf: '#416B62', light: '#77A18A' },
  blossom: { name: 'Cherry blossom', note: 'Make a little room to bloom.', cost: 0, leaf: '#DCA49A', light: '#F0C2B7' },
  maple: { name: 'Autumn maple', note: 'A season of steady change.', cost: 50, leaf: '#BB6745', light: '#E5A55F' },
  willow: { name: 'Quiet willow', note: 'Bend gently. Keep growing.', cost: 80, leaf: '#71916B', light: '#AFBE86' },
  cedar: { name: 'Ancient cedar', note: 'Build a little staying power.', cost: 120, leaf: '#3F7165', light: '#719D85' },
  jacaranda: { name: 'Violet jacaranda', note: 'Let good habits blossom.', cost: 160, leaf: '#9276AD', light: '#C3A8D4' },
  baobab: { name: 'Sunset baobab', note: 'Make room for what matters.', cost: 240, leaf: '#7C8456', light: '#BDC186' },
  moonflower: { name: 'Moonlit garden', note: 'Find calm at the close of day.', cost: 320, leaf: '#8B9FAA', light: '#D7DFD3' },
  wisteria: { name: 'Spring wisteria', note: 'Patience, in purple cascades.', cost: 0, leaf: '#8E80AB', light: '#C9B6E0', season: 2 },
  palmetto: { name: 'Summer palmetto', note: 'A little shade for a bright day.', cost: 0, leaf: '#458B76', light: '#93C6A6', season: 3 },
  lantern: { name: 'Autumn lantern tree', note: 'Carry a little warmth into the evening.', cost: 0, leaf: '#A26542', light: '#E9AA65', season: 4 },
  snowbirch: { name: 'Winter silver birch', note: 'Quiet roots beneath the snow.', cost: 0, leaf: '#7B9B9C', light: '#DCE8E0', season: 1 },
  ...EXTRA_CATALOG,
};
export const SOUNDS = ['off', 'rain', 'brook', 'night', 'warmth', 'ocean', 'wind', 'fire', 'bells'] as const;
export type Sound = typeof SOUNDS[number];
export type SoundLayers = Partial<Record<Exclude<Sound, 'off'>, number>>;
export const validLayers = (v: unknown): v is SoundLayers => !!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).length <= 8 && Object.entries(v).every(([id, level]) => id !== 'off' && SOUNDS.includes(id as Sound) && typeof level === 'number' && Number.isFinite(level) && level >= 0 && level <= 1);
export const soundLevels = (sound: Sound, volume: number, layers: SoundLayers) => Object.fromEntries(SOUNDS.filter(id => id !== 'off').map(id => [id, volume * (Object.keys(layers).length ? layers[id as Exclude<Sound, 'off'>] ?? 0 : id === sound ? 1 : 0)])) as Record<Exclude<Sound, 'off'>, number>;
export const SOUND_NAMES: Record<Sound, string> = { off: 'Quiet', rain: 'Soft rainfall', brook: 'Little stream', night: 'Night garden', warmth: 'Warm brown noise', ocean: 'Ocean hush', wind: 'Open-sky wind', fire: 'Hearth glow', bells: 'Soft harmonics' };

export const TAG_COLORS = { Moss: '#426A45', Ocean: '#386985', Clay: '#9B593F', Violet: '#785B91', Gold: '#8A6B25', Rose: '#A15570' } as const;
