import React, { useEffect, useState } from 'react';
import { Text } from './LocalizedText';
import { Modal, ScrollView, View } from 'react-native';
import { Action, GroveState } from './engine';
import { CATALOG } from './catalog';
import { Button, Chip, Field, u } from './ui';
import { s } from './styles';
export function SessionJournal({ state, id, dispatch, close }: { state: GroveState; id: string | null; dispatch: (a: Action) => void; close: () => void }) {
  const tree = state.trees.find(t => t.id === id), [note, setNote] = useState(''), [tag, setTag] = useState('');
  useEffect(() => { setNote(tree?.note ?? ''); setTag(tree?.tag ?? state.tag); }, [id]);
  return <Modal visible={!!tree} transparent animationType="slide" onRequestClose={close}><View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal><ScrollView contentContainerStyle={{ gap: 14 }}><Text style={u.h2}>{tree ? CATALOG[tree.species].name : 'Your session'}</Text><Text style={u.body}>{tree ? `${new Date(tree.finishedAt).toLocaleString()} · ${tree.outcome === 'grown' ? `${tree.minutes} focused minutes` : 'Withered'}` : ''}</Text><Text style={u.small}>Your intention</Text><View style={u.row}>{[...new Set([tag, ...state.tags])].filter(Boolean).map(name => <Chip key={name} selected={tag === name} onPress={() => setTag(name)}>{name}</Chip>)}</View><Field accessibilityLabel="Edit session note" placeholder="What did you make time for?" multiline maxLength={280} value={note} onChangeText={setNote}/><Button onPress={() => { if (tree) dispatch({ type: 'edit-tree', id: tree.id, tag, note, now: Date.now() }); close(); }}>Save reflection</Button><Button secondary onPress={close}>Cancel</Button></ScrollView></View></View></Modal>;
}
