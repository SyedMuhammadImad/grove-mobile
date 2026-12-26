import type { TreeDesign } from './catalogExtra';
export type VectorPath = { d: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number };
const cache = new Map<string, readonly VectorPath[]>();
const f = (value: number) => Math.round(value * 100) / 100;
const oval = (x: number, y: number, rx: number, ry: number) => `M${f(x-rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx*2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx*2)} 0Z`;

// Stable original vector designs: no random changes between sessions or devices.
export function designPaths(design: TreeDesign, leaf: string, light: string, withered = false): readonly VectorPath[] {
  const key = `${design.seed}/${design.shape}/${leaf}/${light}/${withered}`;
  const saved = cache.get(key); if (saved) return saved;
  const paths: VectorPath[] = [], wood = withered ? '#A09176' : '#947452', accent = withered ? '#BCAD90' : design.accent;
  const n = (i: number, lo: number, hi: number) => f(lo + ((Math.imul(design.seed, 15485863) + Math.imul(i, 32452843)) >>> 0) % 1000 / 999 * (hi-lo));
  const add = (d: string, fill = leaf, stroke?: string, strokeWidth?: number, opacity?: number) => paths.push({ d, fill, ...(stroke ? { stroke, strokeWidth } : {}), ...(opacity === undefined ? {} : { opacity }) });
  const line = (d: string, color = wood, width = 4) => add(d, 'none', color, width);
  const dot = (x: number, y: number, rx: number, ry = rx, color = leaf, opacity?: number) => add(oval(x,y,rx,ry),color,undefined,undefined,opacity);
  const trunk = (width = 7) => add(`M${100-width} 177L${n(1,96,101)} 70h6l${width} 107Z`,wood);
  const shape = design.shape;
  if (shape === 'palm') {
    line(`M96 176Q${n(2,108,124)} 124 100 68`,wood,10);
    const count = 7 + design.seed % 3;
    for(let i=0;i<count;i++) {
      const angle = -150 + i*300/(count-1), a=angle*Math.PI/180;
      const x=100+Math.sin(a)*n(i+8,65,85), y=70-Math.cos(a)*n(i+12,38,56);
      add(`M100 70Q${f((100+x)/2-12)} ${f((70+y)/2-18)} ${f(x)} ${f(y)}Q${f((100+x)/2+10)} ${f((70+y)/2+14)} 100 70Z`,i%2?leaf:light);
    }
    for(let i=0;i<4;i++) line(`M${98+i} ${100+i*17}l7 2`,accent,2);
  } else if (shape === 'bamboo') {
    for(let i=0;i<5;i++) {
      const x=58+i*21, top=n(i+3,45,75);
      line(`M${x} 176Q${x-5} 118 ${x+4} ${top}`,i%2?light:leaf,7);
      for(let y=top+22;y<170;y+=23) {
        line(`M${x-4} ${f(y)}h9`,accent,2);
        const side=(i+Math.floor(y))%2?-1:1;
        add(`M${x} ${f(y)}q${side*14} -22 ${side*29} -17q${-side*7} 17 ${-side*29} 17Z`,i%2?leaf:light);
      }
    }
  } else if (shape === 'fern') {
    line('M98 177Q107 143 100 84',wood,11);
    for(let i=0;i<7;i++) for(const side of [-1,1]) {
      const x=100+side*(22+i*9), y=38+i*13;
      line(`M100 88Q${100+side*30} ${y-12} ${x} ${y}`,i%2?leaf:light,5);
      for(let j=1;j<4;j++) dot(100+side*(j*(x-100)*side/4),65+(y-65)*j/4,4,10,i%2?light:leaf);
    }
  } else if (shape === 'cactus') {
    const width=n(5,14,24);
    line(`M100 173V${n(6,40,57)}`,leaf,width);
    for(const side of [-1,1]) {
      const x=100+side*n(side+12,32,46), y=n(side+20,90,125);
      line(`M100 ${y}H${x}V${y-37}`,side<0?leaf:light,width*.7);
      if(design.seed%2===0) dot(x,y-43,width*.55,width*.7,light);
    }
    for(let i=0;i<7;i++) line(`M95 ${65+i*15}h10`,accent,1.5);
    dot(100,38,5,4,accent);
  } else if (shape === 'arch') {
    line('M53 175C28 110 53 37 99 39C147 39 175 111 147 175',wood,16);
    line('M48 139C32 82 67 35 100 39C138 35 172 84 153 139',leaf,17);
    for(let i=0;i<13;i++) {
      const a=Math.PI+i*Math.PI/12;
      dot(100+Math.cos(a)*57,101+Math.sin(a)*62,n(i+3,7,12),n(i+7,6,10),i%3?leaf:light);
    }
  } else if (shape === 'coral') {
    line('M100 176V114',wood,11);
    for(const side of [-1,0,1]) {
      const x=100+side*40,y=side===0?65:90;
      line(`M100 128Q${x} 118 ${x} ${y}`,leaf,9);
      for(let i=0;i<3;i++) {
        const tx=x+(i-1)*n(i+4,15,25),ty=y-n(i+9,22,36);
        line(`M${x} ${y+14}Q${tx} ${y} ${tx} ${ty}`,i%2?light:leaf,5);
        dot(tx,ty,4,6,accent);
      }
    }
  } else if (shape === 'crystal') {
    trunk();
    for(let i=0;i<7;i++) {
      const x=n(i+1,48,149),y=n(i+11,52,116),w=n(i+21,12,24),h=n(i+31,23,37);
      add(`M${x} ${y-h}l${w} ${h}-${w} ${h}-${w}-${h}Z`,i%2?leaf:light);
      line(`M${x} ${y-h}V${y+h}`,accent,1.5);
    }
  } else if (shape === 'bottle') {
    const width=n(3,18,28);
    add(`M${100-width} 177Q${100-width-10} 129 89 75h20Q${100+width+10} 129 ${100+width} 177Z`,wood);
    for(let i=0;i<4;i++) {
      const x=48+i*34,y=n(i+4,43,60);
      line(`M100 111L${x} ${y+8}`,wood,9); dot(x,y,27,n(i+11,13,22),i%2?leaf:light);
      if(i%2) dot(x+5,y-5,4,4,accent);
    }
  } else if (shape === 'weeping') {
    trunk(); dot(100,65,n(1,52,66),n(2,30,40),leaf);
    for(let i=0;i<8;i++) {
      const x=43+i*16, end=n(i+7,125,158);
      line(`M${x} ${n(i+10,54,78)}Q${x-13} 105 ${x+4} ${end}`,i%2?leaf:light,n(i+15,6,11));
    }
  } else if (shape === 'conifer' || shape === 'columnar') {
    trunk();
    const count=shape==='columnar'?7:5;
    for(let i=count-1;i>=0;i--) {
      const y=30+i*19, w=shape==='columnar'?n(i+10,16,25):19+i*9+n(i+20,-4,4);
      add(`M100 ${y-17}Q${100-w/2} ${y+10} ${100-w} ${y+26}Q100 ${y+34} ${100+w} ${y+26}Q${100+w/2} ${y+10} 100 ${y-17}Z`,i%2?leaf:light);
    }
    line('M100 48V157',leaf,2);
  } else {
    trunk();
    const count=shape==='cloud'?9:7;
    for(let i=0;i<count;i++) {
      const a=i*Math.PI*2/count, x=100+Math.cos(a)*n(i+5,24,40), y=77+Math.sin(a)*n(i+15,24,40);
      dot(x,y,n(i+23,23,33),n(i+33,22,31),i%3?leaf:light);
    }
    dot(100,76,27,34,light,.5);
    line('M100 142V85m0 27L72 88m28 13 24-29',wood,4);
    if(shape==='flowering') for(let i=0;i<6;i++) {
      const x=n(i+2,54,146),y=n(i+12,42,112);
      for(let j=0;j<5;j++) dot(x+Math.cos(j*Math.PI*2/5)*4,y+Math.sin(j*Math.PI*2/5)*4,3,3,accent);
      dot(x,y,2,2,light);
    }
    if(shape==='fruit') for(let i=0;i<7;i++) dot(n(i+5,56,145),n(i+15,51,115),4.5,5.5,accent);
    if(shape==='cloud') for(let i=0;i<5;i++) {
      const x=n(i+3,54,145),y=n(i+13,48,106); add(`M${x} ${y-6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`,accent);
    }
  }
  const result=Object.freeze(paths.map(path=>Object.freeze(path))); cache.set(key,result); return result;
}
