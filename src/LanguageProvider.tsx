import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translateText, validLanguage, type Language } from './languages';
const KEY='grove.interface-language.v1';
type Value={language:Language;pending:boolean;setLanguage:(l:Language)=>Promise<void>;tr:(s:string)=>string};
const Context=createContext<Value>({language:'en',pending:false,setLanguage:async()=>{},tr:s=>s});
export function LanguageProvider({children}:{children:React.ReactNode}) {
  const [language,setCurrent]=useState<Language>('en'),[pending,setPending]=useState(true),lock=useRef(true),alive=useRef(true);
  useEffect(()=>{alive.current=true;void AsyncStorage.getItem(KEY).then(value=>{if(alive.current&&validLanguage(value))setCurrent(value);}).catch(()=>{}).finally(()=>{if(alive.current){lock.current=false;setPending(false);}});return()=>{alive.current=false;};},[]);
  const setLanguage=async(next:Language)=>{if(lock.current)return;if(!validLanguage(next))throw new Error('Unsupported language.');lock.current=true;setPending(true);try{await AsyncStorage.setItem(KEY,next);if(alive.current)setCurrent(next);}finally{lock.current=false;if(alive.current)setPending(false);}};
  return <Context.Provider value={{language,pending,setLanguage,tr:s=>translateText(s,language)}}>{children}</Context.Provider>;
}
export const useLanguage=()=>useContext(Context);
