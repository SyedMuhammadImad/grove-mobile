import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { Sound, SoundLayers, soundLevels } from './catalog';
import { SoundscapeController } from './soundscapeController';
const assets = { rain: require('../assets/sounds/rain.wav'), brook: require('../assets/sounds/brook.wav'), night: require('../assets/sounds/night.wav'), warmth: require('../assets/sounds/warmth.wav'), ocean: require('../assets/sounds/ocean.wav'), wind: require('../assets/sounds/wind.wav'), fire: require('../assets/sounds/fire.wav'), bells: require('../assets/sounds/bells.wav') };
const empty: SoundLayers = {};
export function useSoundscape(sound: Sound, volume: number, focus: boolean, layers: SoundLayers = empty, expiresAt: number | null = null) {
  const rain = useAudioPlayer(assets.rain), brook = useAudioPlayer(assets.brook), night = useAudioPlayer(assets.night), warmth = useAudioPlayer(assets.warmth);
  const ocean = useAudioPlayer(assets.ocean), wind = useAudioPlayer(assets.wind), fire = useAudioPlayer(assets.fire), bells = useAudioPlayer(assets.bells);
  const [preview, setPreview] = useState(false), [error, setError] = useState<string | null>(null);
  const controller = useMemo(() => new SoundscapeController({ rain, brook, night, warmth, ocean, wind, fire, bells }, Platform.OS !== 'web', () => setError('Audio was interrupted. Try restarting the preview or focus sound.')), [rain, brook, night, warmth, ocean, wind, fire, bells]);
  useEffect(() => { controller.attach(); return () => controller.dispose(); }, [controller]);
  const levels = soundLevels(sound, volume, layers), key = JSON.stringify(levels);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
        if (!alive) return;
        controller.update(levels, focus || preview, focus ? expiresAt : null);
        setError(null);
      } catch { if (alive) { controller.stop(); setError('Audio could not start. Try another mix or check your audio output.'); } }
    })();
    return () => { alive = false; };
  }, [controller, key, focus, preview, expiresAt]);
  useEffect(() => { if (focus) setPreview(false); }, [focus]);
  return { preview, audible: Object.values(levels).some(n => n > 0), togglePreview: () => setPreview(p => !p), stopPreview: () => { if (!focus) controller.stop(); setPreview(false); }, error };
}
