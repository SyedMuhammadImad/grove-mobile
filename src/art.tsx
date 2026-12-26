import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { Species } from './engine';
import { CATALOG } from './catalog';
import { CollectionArt } from './CollectionArt';

export const COLORS = { ink: '#203D32', green: '#426A45', sage: '#E9EFDE', cream: '#FAF9F3',
  muted: '#626F61', line: '#E5E7DD', orange: '#BC6D40', white: '#FFFFFF', pale: '#F0F3E9' };
export type IconName = 'leaf' | 'forest' | 'chart' | 'settings' | 'close' | 'plus' | 'minus' | 'check' | 'arrow' | 'sun' | 'flame' | 'clock';
export function Icon({ name, size = 22, color = COLORS.ink }: { name: IconName; size?: number; color?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    leaf: <><Path d="M20 3C7 2 2 7 5 15c3 7 14 4 15-12Z"/><Path d="M4 21 15 9M9 16l-1-6M12 13l5 0"/></>,
    forest: <><Path d="m8 3-5 8h3l-4 6h5v4h2v-4h5l-4-6h3L8 3ZM17 7l-3 5h2l-3 5h4v4h2v-4h3l-3-5h2l-4-5Z"/></>,
    chart: <><Path d="M4 20V11h3v9M11 20V4h3v16M18 20v-7h3v7"/></>,
    settings: <><Circle cx="12" cy="12" r="8"/><Circle cx="12" cy="12" r="3"/><Path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/></>,
    close: <Path d="m6 6 12 12M18 6 6 18"/>, plus: <Path d="M12 5v14M5 12h14"/>, minus: <Path d="M5 12h14"/>,
    check: <Path d="m5 12 4 4 10-10"/>, arrow: <Path d="M4 12h15m-5-5 5 5-5 5"/>,
    sun: <><Circle cx="12" cy="12" r="4"/><Path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/></>,
    flame: <Path d="M13 2c1 5-5 6-3 11 2-1 3-3 4-5 6 5 6 13-2 14C3 23 0 12 7 7c-1 4 0 5 1 6C7 8 12 7 13 2Z"/>,
    clock: <><Circle cx="12" cy="12" r="9"/><Path d="M12 6v6l4 2"/></>,
  };
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">{paths[name]}</Svg>;
}

export function TreeArt({ species = 'oak', size = 180, growth = 1, withered = false }: { species?: Species; size?: number; growth?: number; withered?: boolean }) {
  const progress = Math.max(.22, Math.min(1, growth));
  const leaf = withered ? '#A89A78' : CATALOG[species].leaf;
  const light = withered ? '#C1B697' : CATALOG[species].light;
  const design = CATALOG[species].design;
  return <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityLabel={`${withered ? 'Withered' : 'Growing'} ${CATALOG[species].name}`}>
    <Ellipse cx="100" cy="181" rx="49" ry="9" fill={withered ? '#DAD2BE' : '#CAD6B9'} opacity={.65}/>
    <G transform={`translate(${100 - 100 * progress}, ${179 - 179 * progress}) scale(${progress})`}>
      {!design && <Path d="M94 175 98 81h8l2 94Z" fill="#91704D"/>}
      {design ? <CollectionArt design={design} leaf={leaf} light={light} withered={withered}/> : species === 'pine' || species === 'cedar' ? <>
        <Path d="m100 24-43 63h22l-33 42h29l-25 31h100l-25-31h29l-33-42h22Z" fill={leaf}/>
        <Path d="M100 24v136h50l-25-31h29l-33-42h22Z" fill={light} opacity={.48}/>
        <Path d="m80 97 20-15m0 43 27-15" stroke="#426A45" strokeWidth="2" opacity={.4}/>
      </> : species === 'willow' || species === 'wisteria' ? <><Ellipse cx="100" cy="70" rx="65" ry="43" fill={leaf}/>{[45, 65, 85, 115, 135, 155].map((x, i) => <Path key={x} d={`M${x} 60Q${x - 16} 106 ${x + (i % 2 ? 8 : -8)} 148`} stroke={light} strokeWidth="13" strokeLinecap="round" fill="none"/>)}<Path d="M100 55v115" stroke="#91704D" strokeWidth="8"/></> : species === 'baobab' ? <><Path d="M75 177 88 70h24l17 107Z" fill="#A38A6D"/><Path d="M96 96 62 55m45 37 35-39" stroke="#A38A6D" strokeWidth="13"/><Ellipse cx="62" cy="50" rx="36" ry="20" fill={leaf}/><Ellipse cx="140" cy="49" rx="36" ry="22" fill={light}/><Ellipse cx="100" cy="35" rx="36" ry="20" fill={leaf}/></> : <>
        <Circle cx="76" cy="91" r="35" fill={leaf}/><Circle cx="126" cy="86" r="36" fill={leaf}/>
        <Circle cx="101" cy="58" r="35" fill={light}/><Circle cx="63" cy="65" r="23" fill={light}/>
        <Circle cx="135" cy="55" r="25" fill={light}/><Circle cx="105" cy="94" r="38" fill={leaf}/>
        <Path d="M101 137V78m0 34L78 91m23 10 22-27" stroke="#7A6545" strokeWidth="5" fill="none" strokeLinecap="round"/>
        <Circle cx="83" cy="50" r="7" fill={light} opacity={.65}/><Circle cx="126" cy="100" r="13" fill={light} opacity={.5}/>
        {species === 'snowbirch' && <G><Path d="M95 170 99 80h7l3 90Z" fill="#F6F3E8"/><Path d="M98 118h8m-9 21h10m-10 17h6" stroke="#687C78" strokeWidth="3"/>{[[69,65],[120,43],[133,91]].map(([x,y]) => <Ellipse key={x} cx={x} cy={y} rx={18} ry={5} fill="#FAFCF5"/>)}</G>}
        {species === 'lantern' && <G fill="#FFCF78" stroke="#BE7748">{[[65,74],[122,49],[136,91],[92,106]].map(([x,y]) => <G key={x}><Line x1={x} y1={y-13} x2={x} y2={y}/><Ellipse cx={x} cy={y} rx={5} ry={8}/></G>)}</G>}
        {species === 'palmetto' && <G fill="#397F66">{[-65,-30,0,30,65].map(a => <Path key={a} transform={`rotate(${a} 101 77)`} d="M101 78Q68 46 101 14Q134 46 101 78Z"/>)}</G>}
        {species === 'blossom' && <G fill="#FFE4D2"><Circle cx="69" cy="73" r="4"/><Circle cx="119" cy="48" r="4"/><Circle cx="134" cy="89" r="4"/><Circle cx="93" cy="101" r="3"/></G>}
        {species === 'moonflower' && <G fill="#FFF9DB">{[[62, 65], [101, 34], [137, 63], [95, 97]].map(([x, y]) => <Path key={x} d={`M${x} ${y - 8}l3 5 6 3-6 3-3 6-3-6-6-3 6-3Z`}/>)}</G>}
        {species === 'maple' && <G fill="#F4CC80">{[[63, 65], [115, 48], [134, 91]].map(([x, y]) => <Path key={x} d={`M${x} ${y - 9}l3 6 5-3-2 7 5 2-9 4-9-4 5-2-2-7 5 3Z`}/>)}</G>}
      </>}
      <Path d="m90 179 9-9 12 9" fill="#91704D"/>
    </G>
    <Path d="m58 180-3-6m6 6 3-9m76 10 2-7m-5 7-2-4" stroke="#86A077" strokeWidth="2" strokeLinecap="round"/>
  </Svg>;
}

export function Meadow({ species, growth, withered = false }: { species: Species; growth: number; withered?: boolean }) {
  return <Svg width="100%" height="185" viewBox="0 0 350 235" preserveAspectRatio="xMidYMid slice">
    <Circle cx="178" cy="111" r="85" fill="#E1E9D4"/>
    <Circle cx="238" cy="44" r="14" fill="#F0D7A0"/>
    <Path d="M0 202Q50 147 106 179T232 178t118 9v48H0Z" fill="#D9E3CD"/>
    <Path d="M0 218q90-57 173-13t177-7v37H0Z" fill="#C6D5B9"/>
    <G transform="translate(75 6)"><TreeArt species={species} growth={growth} withered={withered} size={200}/></G>
    <G fill="#88A277"><Ellipse cx="46" cy="202" rx="3" ry="2"/><Ellipse cx="287" cy="213" rx="4" ry="2"/></G>
    <Path d="m26 99 5-3 5 3m257-13 4-3 5 3" stroke="#A7B49A" fill="none" strokeWidth="1.4" strokeLinecap="round"/>
  </Svg>;
}
