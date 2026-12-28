import React, { useRef, useState } from 'react';
import { Text } from './LocalizedText';
import { View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { TreeArt } from './art';
import { Tree } from './engine';
import { Button, u } from './ui';
import { shareForestImage } from './transfer';
import { LAND_STYLES, LandStyle } from './landStyles';

export function ForestGarden({ trees, title, landStyle = 'meadow', onSelect }: { trees: Tree[]; title: string; landStyle?: LandStyle; onSelect?: (tree: Tree) => void }) {
  const land = LAND_STYLES[landStyle];
  const svg = useRef<Svg>(null), [page, setPage] = useState(0), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const pages = Math.max(1, Math.ceil(trees.length / 16)), safePage = Math.min(page, pages - 1);
  const visible = trees.slice(safePage * 16, safePage * 16 + 16);
  const share = () => {
    if (busy || !svg.current) return;
    setBusy(true); setError('');
    try { svg.current.toDataURL(data => { void shareForestImage(data).catch(e => setError(e.message)).finally(() => setBusy(false)); }); }
    catch { setBusy(false); setError('The forest image could not be prepared on this device.'); }
  };
  return <View style={{ gap: 12, marginBottom: 20 }}>
    <Svg ref={svg} width="100%" height={340} viewBox="0 0 440 370" accessibilityLabel={`${title}, ${land.name}, ${visible.length} ${visible.length === 1 ? 'tree' : 'trees'} on garden page ${safePage + 1}`}>
      <Rect width={440} height={370} rx={24} fill={land.sky}/>
      <SvgText x={22} y={30} fontSize={17} fill={land.ink}>grove. · {title}</SvgText>
      {landStyle === 'night' && <G fill="#EAF0D7"><Ellipse cx={366} cy={66} rx={17} ry={17}/><Path d="m83 77 2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2Z M303 43 h3 v3 h-3Z M129 49 h3 v3 h-3Z"/></G>}
      <Path d="M24 188 218 75 416 189 220 308Z" fill={land.top}/>
      <Path d="m24 188 196 120 196-119v18L220 327 24 206Z" fill={land.edge}/>
      <Path d={land.detail} fill={land.accent}/>
      {visible.map((tree, i) => { const row = Math.floor(i / 4), col = i % 4, x = 177 + (col - row) * 45, y = 50 + (col + row) * 26; return <G key={tree.id} onPress={() => onSelect?.(tree)} transform={`translate(${x}, ${y})`}><Ellipse cx={37} cy={70} rx={25} ry={10} fill={land.shadow}/><TreeArt species={tree.species} withered={tree.outcome === 'withered'} size={76}/></G>; })}
      {!visible.length && <SvgText x={220} y={200} textAnchor="middle" fill={land.ink}>No trees match this filter.</SvgText>}
      <SvgText x={22} y={347} fontSize={12} fill={land.ink}>{`Grown trees: ${visible.filter(t => t.outcome === 'grown').length} · garden ${safePage + 1} of ${pages}`}</SvgText>
    </Svg>
    {pages > 1 && <View style={u.between}><Button secondary disabled={safePage <= 0} onPress={() => setPage(safePage - 1)}>Previous garden</Button><Button secondary disabled={safePage >= pages - 1} onPress={() => setPage(safePage + 1)}>Next garden</Button></View>}
    <Button secondary disabled={busy} onPress={share}>{busy ? 'Preparing image…' : 'Share this garden image'}</Button>
    {!!error && <Text accessibilityRole="alert" style={u.error}>{error}</Text>}
  </View>;
}
