import type { GroveState } from './engine';

// Old Android saves and imports can carry protection flags even without a shield.
export function platformState(state: GroveState, platform: string): GroveState {
  if (platform !== 'android' || !(state.strict || state.active?.blocking || state.windows.some(w => w.enabled))) return state;
  return {
    ...state, strict: false,
    active: state.active?.blocking ? { ...state.active, blocking: false } : state.active,
    windows: state.windows.map(w => w.enabled ? { ...w, enabled: false } : w),
  };
}
