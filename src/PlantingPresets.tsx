import React, { useState } from 'react';
import { Text } from './LocalizedText';
import { View } from 'react-native';
import { Action, GroveState } from './engine';
import { Button, Card, Chip, Field, u } from './ui';
export function PlantingPresets({ state, dispatch }: { state: GroveState; dispatch: (a: Action) => void }) {
  const [name, setName] = useState('');
  return <Card><Text style={u.h2}>Your planting rituals</Text><Text style={u.body}>Save your current tree, timer and intention for next time. Up to eight rituals stay on this device.</Text>
    <View style={u.row}>{state.presets.map(p => <Chip key={p.id} onPress={() => dispatch({ type: 'preset-use', id: p.id })}>{`${p.name} · ${p.minutes} min`}</Chip>)}</View>
    <Field accessibilityLabel="Planting ritual name" placeholder="Name this ritual…" maxLength={24} value={name} onChangeText={setName}/>
    <Button secondary disabled={!name.trim() || state.presets.length >= 8 || state.presets.some(p => p.name.toLowerCase() === name.trim().toLowerCase())} onPress={() => { dispatch({ type: 'preset-save', id: `ritual-${Date.now()}`, name }); setName(''); }}>Save current choices</Button>
  </Card>;
}
