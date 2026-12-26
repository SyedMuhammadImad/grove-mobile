"""Original deterministic, periodic synthetic textures. No samples or network downloads."""
from pathlib import Path
import math, random, struct, wave
out=Path(__file__).resolve().parent.parent/'assets/sounds'
rate=24000; duration=8; count=rate*duration
for name,seed in [('ocean',19),('wind',29),('fire',43),('bells',61)]:
 rng=random.Random(seed)
 partials=[(rng.randrange(40,6000),rng.random()*2*math.pi,1/(i+1)) for i in range(20)]
 samples=[]
 for n in range(count):
  t=n/count
  if name=='bells':
   envelope=math.sin(math.pi*(n/(rate*2)%1))**4
   value=sum(math.sin(2*math.pi*f*n/rate)/i for i,f in enumerate([220,330,440,660],1))*.035*envelope
  else:
   value=sum(math.sin(2*math.pi*k*t+phase)*amplitude for k,phase,amplitude in partials)*.025
   if name=='ocean':value*=.55+.45*math.sin(2*math.pi*t)**2
   if name=='wind':value*=.7+.3*math.sin(4*math.pi*t)
   if name=='fire':value*=.4+.6*math.sin(2*math.pi*43*t)**8
  samples.append(struct.pack('<h',max(-32767,min(32767,round(value*32767)))))
 with wave.open(str(out/(name+'.wav')),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(rate);f.writeframes(b''.join(samples))
 print(name, len(samples),'samples')
