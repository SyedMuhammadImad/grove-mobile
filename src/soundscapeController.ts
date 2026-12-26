import type { Sound } from './catalog';
export type Track = Exclude<Sound, 'off'>;
type Status = { playing: boolean; isLoaded?: boolean; isBuffering?: boolean };
export interface SoundPlayer {
  loop: boolean;
  volume: number;
  play(): void;
  pause(): void;
  setActiveForLockScreen(active: boolean, metadata?: { title: string; artist: string }, options?: { showSeekForward: boolean; showSeekBackward: boolean }): void;
  addListener(name: 'playbackStatusUpdate', listener: (status: Status) => void): { remove(): void };
}

// Only one Expo player can own media controls. Its native pause/resume events
// control the other layers, so the system's Pause button silences the mix.
export class SoundscapeController {
  private get tracks(): Track[] { return Object.keys(this.players) as Track[]; }
  private leader: Track | null = null;
  private levels: Record<Track, number> = { rain: 0, brook: 0, night: 0, warmth: 0, ocean: 0, wind: 0, fire: 0, bells: 0 };
  private enabled = false;
  private heardPlayback = false;
  private systemPaused = false;
  private expiresAt: number | null = null;
  private subscriptions: { remove(): void }[] = [];
  constructor(private players: Record<Track, SoundPlayer>, private mediaControls: boolean, private onError: () => void, private now: () => number = Date.now) {}
  attach() {
    if (this.subscriptions.length) return;
    for (const id of this.tracks) this.subscriptions.push(this.players[id].addListener('playbackStatusUpdate', status => {
      try {
        // Native playback events continue independently of React's foreground tick.
        if (this.enabled && this.expiresAt !== null && this.now() >= this.expiresAt) this.stop();
        if (!this.enabled || (id !== this.leader && (this.systemPaused || this.levels[id] <= 0))) {
          if (status.playing) this.players[id].pause();
          return;
        }
        if (id !== this.leader || status.isLoaded === false || status.isBuffering) return;
        if (status.playing) {
          this.heardPlayback = true;
          if (this.systemPaused) {
            this.systemPaused = false;
            for (const other of this.tracks) if (other !== id && this.levels[other] > 0) this.players[other].play();
          }
        } else if (this.heardPlayback && !this.systemPaused) {
          this.systemPaused = true;
          for (const other of this.tracks) if (other !== id) this.players[other].pause();
        }
      } catch { this.stop(); this.onError(); }
    }));
  }
  update(input: Partial<Record<Track, number>>, requested: boolean, expiresAt: number | null = null) {
    const levels = Object.fromEntries(this.tracks.map(id => [id, input[id] ?? 0])) as Record<Track, number>;
    if (expiresAt !== null && (!Number.isFinite(expiresAt) || this.now() >= expiresAt)) { this.stop(); return; }
    this.expiresAt = expiresAt;
    this.levels = { ...levels };
    const next = requested ? this.leader && levels[this.leader] > 0 ? this.leader : this.tracks.find(id => levels[id] > 0) ?? null : null;
    const wasEnabled = this.enabled;
    this.enabled = next !== null;
    if (next !== this.leader) {
      const old = this.leader;
      this.leader = null; // Ignore delayed events from the previous media owner.
      if (old && this.mediaControls) this.players[old].setActiveForLockScreen(false);
      this.leader = next;
      this.heardPlayback = false;
      if (next && this.mediaControls) this.players[next].setActiveForLockScreen(true,
        { title: 'Grove focus soundscape', artist: 'Grove' }, { showSeekForward: false, showSeekBackward: false });
    }
    if (!this.enabled || !wasEnabled) this.systemPaused = false;
    for (const id of this.tracks) {
      const p = this.players[id]; p.loop = true; p.volume = levels[id];
      if (this.enabled && !this.systemPaused && levels[id] > 0) p.play(); else p.pause();
    }
  }
  stop() {
    this.enabled = false;
    const old = this.leader; this.leader = null; this.heardPlayback = false; this.systemPaused = false;
    for (const id of this.tracks) { try { this.players[id].pause(); } catch { /* Try every player even after a native failure. */ } }
    if (old && this.mediaControls) { try { this.players[old].setActiveForLockScreen(false); } catch { /* Best-effort cleanup. */ } }
  }
  dispose() {
    this.stop();
    for (const subscription of this.subscriptions) { try { subscription.remove(); } catch { /* Remove every remaining listener. */ } }
    this.subscriptions = [];
  }
}
