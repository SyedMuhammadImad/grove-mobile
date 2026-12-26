import React, { useMemo } from 'react';
import { G, Path } from 'react-native-svg';
import type { TreeDesign } from './catalogExtra';
import { designPaths } from './treeGeometry';

export function CollectionArt({ design, leaf, light, withered }: { design: TreeDesign; leaf: string; light: string; withered: boolean }) {
  const paths = useMemo(() => designPaths(design, leaf, light, withered), [design, leaf, light, withered]);
  return <G>{paths.map((path, index) => <Path key={index} {...path} strokeLinecap="round" strokeLinejoin="round"/>)}</G>;
}
