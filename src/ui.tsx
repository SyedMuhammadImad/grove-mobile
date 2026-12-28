import { useLanguage } from './LanguageProvider';
import React from 'react';
import { Text } from './LocalizedText';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { COLORS as C } from './art';
export function Button({ children, onPress, secondary = false, disabled = false, testID, accessibilityLabel }: { children: string; onPress: () => void; secondary?: boolean; disabled?: boolean; testID?: string; accessibilityLabel?: string }) {
  const {tr}=useLanguage();
  return <Pressable accessibilityRole="button" accessibilityLabel={tr(accessibilityLabel ?? children)} accessibilityState={{ disabled }} disabled={disabled} testID={testID} onPress={onPress} style={({ pressed }) => [u.button, secondary && u.secondary, { opacity: disabled ? .4 : pressed ? .7 : 1 }]}><Text style={[u.buttonText, secondary && { color: C.ink }]}>{children}</Text></Pressable>;
}
export function Chip({ children, onPress, selected = false, disabled = false, compact = false, accent }: { children: string; onPress: () => void; selected?: boolean; disabled?: boolean; compact?: boolean; accent?: string }) {
  const {tr}=useLanguage();
  return <Pressable accessibilityRole="button" accessibilityLabel={tr(children)} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={[u.chip, compact && { paddingHorizontal: 3, alignItems: 'center' }, selected && { backgroundColor: accent ? `${accent}22` : '#DCE7D0', borderColor: accent ?? '#93AF83' }, disabled && { opacity: .5 }]}><Text style={u.small}>{children}</Text></Pressable>;
}
export function Card({ children }: { children: React.ReactNode }) { return <View style={u.card}>{children}</View>; }
export function Field(props: TextInputProps) { const {tr}=useLanguage(); return <TextInput placeholderTextColor="#86917F" {...props} placeholder={props.placeholder ? tr(props.placeholder) : undefined} accessibilityLabel={props.accessibilityLabel ? tr(props.accessibilityLabel) : undefined} style={[u.input, props.style]}/>; }
export function Heading({ title, note }: { title: string; note?: string }) { return <View style={{ marginBottom: 18 }}><Text style={u.title}>{title}</Text>{note && <Text style={u.body}>{note}</Text>}</View>; }
export const u = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line, borderRadius: 22, padding: 20, marginBottom: 15, gap: 12 },
  title: { fontSize: 31, fontWeight: '600', color: C.ink, letterSpacing: -.8, marginBottom: 8 },
  h2: { color: C.ink, fontSize: 19, fontWeight: '600' }, body: { color: C.muted, fontSize: 14, lineHeight: 21 },
  small: { color: C.ink, fontSize: 12, lineHeight: 18 }, muted: { color: C.muted, fontSize: 11, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  button: { minHeight: 48, borderRadius: 13, backgroundColor: C.ink, padding: 14, alignItems: 'center', justifyContent: 'center' }, secondary: { backgroundColor: '#F4F6ED', borderWidth: 1, borderColor: '#C3CEB6' }, buttonText: { color: C.cream, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  chip: { minHeight: 43, borderColor: C.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, justifyContent: 'center', backgroundColor: '#F8F9F3' },
  input: { borderWidth: 1, borderColor: '#CED6C4', borderRadius: 12, padding: 13, minHeight: 46, color: C.ink, backgroundColor: '#FFFFFF', fontSize: 14 },
  metric: { color: C.ink, fontSize: 30, fontVariant: ['tabular-nums'] }, divider: { height: 1, backgroundColor: C.line, marginVertical: 5 },
  error: { backgroundColor: '#F7E8DE', padding: 13, borderRadius: 12, color: '#82472C', fontSize: 12, lineHeight: 19 },
  pill: { backgroundColor: '#E9EFDE', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 20, color: C.green, fontSize: 11 },
});
