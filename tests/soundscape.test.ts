import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SoundscapeController, type SoundPlayer, type Track } from '../src/soundscapeController';
type FakePlayer = SoundPlayer & { playing: boolean; controls: boolean; removed: boolean; event(playing: boolean, buffering?: boolean, loaded?: boolean): void };
function setup(mediaControls = true, now: () => number = Date.now, expanded = false) {
  const tracks: Track[] = expanded ? ['rain', 'brook', 'night', 'warmth', 'ocean', 'wind', 'fire', 'bells'] : ['rain', 'brook', 'night', 'warmth'];
  let errors = 0;
  const players = Object.fromEntries(tracks.map(id => {
    let listener: ((status: { playing: boolean; isLoaded?: boolean; isBuffering?: boolean }) => void) | null = null;
    const player: FakePlayer = { loop: false, volume: 0, playing: false, controls: false, removed: false,
      play() { this.playing = true; }, pause() { this.playing = false; },
      setActiveForLockScreen(active: boolean) { this.controls = active; },
      addListener(_name: string, callback: typeof listener) { listener = callback; return { remove: () => { listener = null; this.removed = true; } }; },
      event(playing: boolean, isBuffering = false, isLoaded = true) { this.playing = playing; listener?.({ playing, isBuffering, isLoaded }); },
    };
    return [id, player];
  })) as Record<Track, FakePlayer>;
  const controller = new SoundscapeController(players, mediaControls, () => errors++, now); controller.attach();
  const levels = { rain: .5, brook: .3, night: 0, warmth: 0 };
  return { players, controller, levels, errors: () => errors };
}

test('one native media owner represents the mix and system pause/resume controls all audible layers', () => {
  const f = setup(); f.controller.update(f.levels, true);
  assert.deepEqual(Object.values(f.players).map(p => p.controls), [true, false, false, false]);
  assert.equal(f.players.rain.playing, true); assert.equal(f.players.brook.playing, true);
  assert.equal(f.players.night.playing, false);
  f.players.rain.event(true); f.players.rain.event(false);
  assert.equal(f.players.brook.playing, false);
  f.controller.update({ ...f.levels, brook: .8 }, true);
  assert.equal(f.players.brook.playing, false, 'Changing levels cannot undo a system pause');
  f.players.rain.event(true);
  assert.equal(f.players.brook.playing, true); assert.equal(f.players.brook.volume, .8);
  f.controller.dispose();
});

test('initial loading and buffering do not masquerade as a media pause', () => {
  const f = setup(); f.controller.update(f.levels, true);
  f.players.rain.event(false, false, false); assert.equal(f.players.brook.playing, true);
  f.players.rain.event(true); f.players.rain.event(false, true);
  assert.equal(f.players.brook.playing, true);
  f.controller.dispose();
});

test('changing the media owner releases its controls and ignores stale previous-player events', () => {
  const f = setup(); f.controller.update(f.levels, true); f.players.rain.event(true);
  f.controller.update({ ...f.levels, rain: 0 }, true);
  assert.equal(f.players.rain.controls, false); assert.equal(f.players.brook.controls, true);
  assert.equal(f.players.rain.playing, false);
  f.players.rain.event(false); assert.equal(f.players.brook.playing, true);
  f.players.brook.event(true); f.players.brook.event(false); assert.equal(f.players.rain.playing, false);
  f.controller.dispose();
});

test('stop, mute and disposal silence every player, remove media controls and do not accept late play events', () => {
  const f = setup(); f.controller.update(f.levels, true); f.players.rain.event(true);
  f.controller.stop(); f.players.rain.event(true);
  assert.equal(Object.values(f.players).every(p => !p.playing && !p.controls), true);
  f.controller.update(f.levels, false);
  assert.equal(Object.values(f.players).every(p => !p.playing), true);
  f.controller.update({ rain: 0, brook: 0, night: 0, warmth: 0 }, true);
  assert.equal(Object.values(f.players).every(p => !p.playing && !p.controls), true);
  f.controller.dispose(); assert.equal(Object.values(f.players).every(p => p.removed), true);
});

test('a failed companion playback silences the entire mix and reports a native failure', () => {
  const f = setup(); f.controller.update(f.levels, true); f.players.rain.event(true); f.players.rain.event(false);
  f.players.brook.play = () => { throw new Error('native player failed'); };
  f.players.rain.event(true);
  assert.equal(f.errors(), 1); assert.equal(Object.values(f.players).every(p => !p.playing && !p.controls), true);
  f.controller.dispose();
});

test('web playback does not claim native media controls', () => {
  const f = setup(false); f.controller.update(f.levels, true);
  assert.equal(f.players.rain.playing, true); assert.equal(f.players.brook.playing, true);
  assert.equal(Object.values(f.players).every(p => !p.controls), true);
  f.controller.dispose();
});

test('native playback heartbeat stops the mix at its hard deadline without a React update', () => {
  let now = 100;
  const f = setup(true, () => now); f.controller.update(f.levels, true, 200);
  f.players.rain.event(true); now = 199; f.players.brook.event(true);
  assert.equal(f.players.rain.playing, true);
  now = 200; f.players.brook.event(true);
  assert.equal(Object.values(f.players).every(p => !p.playing && !p.controls), true);
  f.players.rain.event(true);
  f.controller.update(f.levels, true, 200);
  assert.equal(Object.values(f.players).every(p => !p.playing && !p.controls), true);
  f.controller.update(f.levels, true, 300);
  assert.equal(f.players.rain.playing, true, 'A later session has its own deadline');
  f.controller.dispose();
});

test('expired or non-finite deadlines cannot start audio; explicit preview has no session deadline', () => {
  const f = setup(true, () => 100);
  for (const deadline of [99, 100, NaN, Infinity]) {
    f.controller.update(f.levels, true, deadline);
    assert.equal(Object.values(f.players).every(p => !p.playing && !p.controls), true);
  }
  f.controller.update(f.levels, true, null);
  f.players.rain.event(true); assert.equal(f.players.brook.playing, true);
  f.controller.dispose();
});


test('expanded sound library uses one owner and silences all eight layers on interruption', () => {
  const f=setup(true,Date.now,true);
  f.controller.update({ocean:.6,fire:.3,bells:.1},true);
  assert.equal(f.players.ocean.controls,true);assert.equal(f.players.fire.playing,true);assert.equal(f.players.rain.playing,false);
  f.players.ocean.event(true);f.players.ocean.event(false);assert.equal(f.players.bells.playing,false);
  f.players.ocean.event(true);assert.equal(f.players.bells.playing,true);
  f.controller.dispose();assert.equal(Object.values(f.players).every(p=>!p.playing&&p.removed),true);
});
