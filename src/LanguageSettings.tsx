import React from 'react';
import { View } from 'react-native';
import { Text } from './LocalizedText';
import { LANGUAGES } from './languages';
import { useLanguage } from './LanguageProvider';
import { Card, Chip, u } from './ui';
export function LanguageSettings({onError}:{onError:(s:string)=>void}) {
  const {language,setLanguage,pending}=useLanguage();
  return <Card><Text style={u.h2}>Interface language</Text><View style={u.row}>{LANGUAGES.map(l=><Chip key={l.id} selected={l.id===language} disabled={pending} onPress={()=>void setLanguage(l.id).catch(()=>onError('Language could not be saved. Your forest has not changed.'))}>{l.name}</Chip>)}</View>{pending&&<Text style={u.muted}>Saving language…</Text>}<Text style={u.body}>Core screens are translated. Some descriptions, tree names and technical messages remain in English. Your notes and saved records stay unchanged.</Text></Card>;
}
