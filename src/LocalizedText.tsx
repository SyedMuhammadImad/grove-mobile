import React from 'react';
import { Text as NativeText, type TextProps } from 'react-native';
import { useLanguage } from './LanguageProvider';
export function Text({children,verbatim=false,style,accessibilityLabel,...props}:TextProps&{verbatim?:boolean}) {
  const {language,tr}=useLanguage();
  const content=(node:React.ReactNode):React.ReactNode=>typeof node==='string'&&!verbatim?tr(node):Array.isArray(node)?node.map(content):node;
  return <NativeText {...props} accessibilityLabel={accessibilityLabel?tr(accessibilityLabel):undefined} style={[language==='ur'&&!verbatim&&{writingDirection:'rtl',textAlign:'right'},style]}>{content(children)}</NativeText>;
}
