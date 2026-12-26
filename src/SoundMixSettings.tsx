import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Text } from './LocalizedText';
import { SOUNDS, SOUND_NAMES, type Sound, type SoundLayers } from './catalog';
import { WELLNESS_MIXES } from './wellness';
import { Button, Chip, Field, u } from './ui';
import { loadSavedMixes, storeSavedMixes, takeSavedMixWriteFailure, type SavedMix } from './savedMixes';

export function SoundMixSettings({ sound, volume, layers, active, operationBusy, preview, audible, audioError, onAudio, onPreview }: {
  sound: Sound; volume: number; layers: SoundLayers; active: boolean; operationBusy: boolean; preview: boolean; audible: boolean; audioError: string | null;
  onAudio: (update: { sound?: Sound; volume?: number; layers?: SoundLayers }) => void; onPreview: () => void;
}) {
  const [saved, setSaved] = useState<SavedMix[]>([]), [name, setName] = useState(''), [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false), [busy, setBusy] = useState(false), [readFailed, setReadFailed] = useState(false);
  const writing = useRef(false);
  const reading = useRef(false), mounted = useRef(true);
  const retryLoad = () => { if (reading.current || writing.current) return; reading.current = true; setReadFailed(false); setMessage(''); void loadSavedMixes().then(items => { if (mounted.current) { setSaved(items); setLoaded(true); if (takeSavedMixWriteFailure()) setMessage('A previous mix change could not be saved. Your stored mixes were reloaded.'); } }).catch(() => { if (mounted.current) { setLoaded(false); setReadFailed(true); setMessage('Saved mixes could not be read safely. Saving is disabled to protect existing mixes.'); } }).finally(() => { reading.current = false; }); };
  useEffect(() => { mounted.current = true; retryLoad(); return () => { mounted.current = false; }; }, []);
  const effective: SoundLayers = Object.keys(layers).length ? layers : sound === 'off' ? {} : { [sound]: 1 };
  const save = async () => {
    if (!loaded || writing.current) return;
    const clean = name.trim();
    if (!clean || clean.length > 30 || saved.some(m => m.name.toLowerCase() === clean.toLowerCase())) { setMessage('Choose a unique mix name, up to 30 characters.'); return; }
    if (saved.length >= 12) { setMessage('Remove a saved mix before adding another.'); return; }
    const selected = Object.fromEntries(Object.entries(effective).filter(([, level]) => level > 0)) as SoundLayers;
    if (!Object.keys(selected).length) { setMessage('Add at least one audible sound before saving.'); return; }
    const next = [...saved, { name: clean, layers: selected }];
    writing.current = true; setBusy(true);
    try { await storeSavedMixes(next); setSaved(next); setName(''); setMessage('Mix saved on this device.'); } catch { setMessage('Mix could not be saved on this device.'); }
    finally { writing.current = false; setBusy(false); }
  };
  const remove = async (index: number) => {
    if (!loaded || writing.current) return;
    const next = saved.filter((_, i) => i !== index);
    writing.current = true; setBusy(true);
    try { await storeSavedMixes(next); setSaved(next); setMessage('Saved mix removed.'); } catch { setMessage('Mix could not be removed.'); }
    finally { writing.current = false; setBusy(false); }
  };
  return <><Text style={u.h2}>Soundscapes</Text><Text style={u.body}>Original, offline sound. No microphone or streaming required.</Text>
    <View style={u.row}>{SOUNDS.map(id => <Chip key={id} disabled={operationBusy} selected={sound === id && !Object.keys(layers).length} onPress={() => onAudio({ sound: id, layers: {} })}>{SOUND_NAMES[id]}</Chip>)}</View>
    <View style={u.row}>{[.15, .35, .6, .85].map(level => <Chip key={level} disabled={operationBusy} selected={volume === level} onPress={() => onAudio({ volume: level })}>{`${Math.round(level * 100)}%`}</Chip>)}</View>
    <Text style={u.small}>Mix your own quiet place</Text><View style={u.row}>{WELLNESS_MIXES.map(m => <Chip key={m.name} disabled={operationBusy} onPress={() => onAudio({ sound: 'off', layers: m.layers })}>{m.name}</Chip>)}</View>
    {SOUNDS.filter(id => id !== 'off').map(id => <View key={id} style={{ gap: 8 }}><Text style={u.small}>{SOUND_NAMES[id]}</Text><View style={u.row}>{[0, .25, .5, .75, 1].map(level => <Chip key={level} disabled={operationBusy} selected={(effective[id] ?? 0) === level} onPress={() => onAudio({ sound: 'off', layers: { ...effective, [id]: level } })}>{`${Math.round(level * 100)}%`}</Chip>)}</View></View>)}
    <Text style={u.small}>Save this mix on your device ({saved.length}/12)</Text><Field accessibilityLabel="Saved mix name" placeholder="Name your mix" maxLength={30} value={name} onChangeText={setName} editable={loaded && !busy && saved.length < 12}/><Button secondary disabled={!loaded || busy || saved.length >= 12} onPress={() => void save()}>Save current mix</Button>
    {loaded && saved.length >= 12 && <Text style={u.muted}>Your saved mixes are full. Remove one to save another.</Text>}
    {saved.map((mix, i) => <View key={mix.name} style={u.row}><Button secondary disabled={operationBusy} onPress={() => onAudio({ sound: 'off', layers: mix.layers })}>{`Use ${mix.name}`}</Button><Button secondary disabled={!loaded || busy} onPress={() => void remove(i)}>{`Remove ${mix.name}`}</Button></View>)}
    {readFailed && <Button secondary onPress={retryLoad}>Retry loading saved mixes</Button>}
    {!!message && <Text accessibilityRole="alert" style={u.muted}>{message}</Text>}
    <Text style={u.muted}>Track levels are multiplied by the master volume above. Mixes stay on this device. All sounds are bundled for offline use. Phone media controls pause or resume the mix; other media may pause while Grove plays.</Text>
    <Button secondary disabled={!audible || active || operationBusy} onPress={onPreview}>{preview ? 'Stop preview' : 'Preview selected sound'}</Button>{audioError && <Text style={u.error}>{audioError}</Text>}</>;
}
