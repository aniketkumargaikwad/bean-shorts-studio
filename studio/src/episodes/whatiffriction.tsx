import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, easeIn, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, PlainBG, SkyBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const ICE = {top: '#9fd8ff', bottom: '#e6f6ff', ground: '#cfeaf7', hills: '#a9d3ea'};

const Shoe: React.FC<{x: number; y: number; s?: number; open?: number}> = ({x, y, s = 1, open = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-170,0 L-170,-120 Q-170,-170 -110,-170 L-40,-170 Q-20,-110 60,-90 Q170,-80 190,-20 L190,0 Z" fill="#e8553d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-175} y={-10} width={370} height={34} rx={14} fill="white" stroke={INK} strokeWidth={SW} />
    {[0, 1, 2].map((i) => <line key={i} x1={-30 + i * 38} y1={-140 + i * 22} x2={-5 + i * 38} y2={-120 + i * 22} stroke="white" strokeWidth={9} strokeLinecap="round" />)}
    {/* laces: tied bow shrinking into loose strands */}
    <g opacity={1 - open}><path d="M-5,-165 q-60,-70 -10,-80 q50,10 10,80 q60,-70 10,-80 q-50,10 -10,80" fill="none" stroke="white" strokeWidth={10} strokeLinecap="round" /></g>
    <g opacity={open}><path d={`M-5,-165 q-40,${60 * open} -90,${120 * open + 10}`} fill="none" stroke="white" strokeWidth={10} strokeLinecap="round" /><path d={`M-5,-165 q50,${50 * open} 100,${118 * open + 8}`} fill="none" stroke="white" strokeWidth={10} strokeLinecap="round" /></g>
  </g>
);

const Knot: React.FC<{x: number; y: number; s?: number; k: number}> = ({x, y, s = 1, k}) => {
  const slip = easeOut(k) * 230;
  return <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d={`M-380,40 C-200,-60 -60,120 0,0 C${60 + slip * 0.3},-110 ${-40 + slip * 0.5},110 ${380},60`} fill="none" stroke="#c98f4a" strokeWidth={34} strokeLinecap="round" />
    <path d={`M-380,40 C-200,-60 -60,120 0,0 C${60 + slip * 0.3},-110 ${-40 + slip * 0.5},110 ${380},60`} fill="none" stroke="#e7c28a" strokeWidth={12} strokeLinecap="round" strokeDasharray="10 18" />
    {k < 0.5 && <circle cx={0} cy={0} r={46} fill="none" stroke="#c98f4a" strokeWidth={30} />}
  </g>;
};

const Wall: React.FC = () => <rect x={0} y={0} width={1080} height={1920} fill="#f3d9a8" />;

const Nail: React.FC<{x: number; y: number; out: number; rot?: number}> = ({x, y, out, rot = 0}) => (
  <g transform={`translate(${x},${y + out * 420}) rotate(${rot + out * 18})`}>
    <rect x={-8} y={-40} width={16} height={190} fill="#b8bec7" stroke={INK} strokeWidth={5} />
    <rect x={-40} y={-62} width={80} height={24} rx={8} fill="#8e96a3" stroke={INK} strokeWidth={5} />
  </g>
);

const Screw: React.FC<{x: number; y: number; out: number}> = ({x, y, out}) => (
  <g transform={`translate(${x},${y + out * 380}) rotate(${out * 40})`}>
    <ellipse cx={0} cy={-52} rx={44} ry={16} fill="#8e96a3" stroke={INK} strokeWidth={5} />
    <rect x={-14} y={-52} width={28} height={180} fill="#b8bec7" stroke={INK} strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-20} y1={-20 + i * 30} x2={20} y2={-8 + i * 30} stroke={INK} strokeWidth={5} />)}
  </g>
);

const Car: React.FC<{x: number; y: number; s?: number; rot?: number; t: number}> = ({x, y, s = 1, rot = 0, t}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-230,-70 L-200,-150 Q-180,-190 -120,-190 L60,-190 Q120,-190 150,-140 L220,-100 L240,-70 L240,0 L-240,0 Z" fill="#2f6fd6" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-150,-170 L50,-170 L100,-120 L-170,-120 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    {[-140, 140].map((wx) => <g key={wx} transform={`translate(${wx},0)`}><circle r={52} fill="#2a2a2a" stroke={INK} strokeWidth={SW} /><circle r={20} fill="#999" /><line x1={0} y1={-40} x2={0} y2={40} stroke="#999" strokeWidth={5} transform={`rotate(${t * 40})`} /></g>)}
  </g>
);

const Slip: React.FC<{x: number; y: number; t: number}> = ({x, y, t}) => <g>{[0, 1, 2].map((i) => <path key={i} d={`M${x - 90 - ((t * 3 + i * 0.3) % 1) * 60},${y + i * 22} l-60,0`} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={0.8} />)}</g>;

const Zoom: React.FC<{k: number}> = ({k}) => (
  <g>
    <rect width={1080} height={1920} fill="#10243d" />
    <rect width={1080} height={1920} fill="#183a5e" opacity={0.7} />
    {/* glass slab with bumpy surface, two blocks interlocking */}
    <path d={`M0,1180 ${Array.from({length: 28}, (_, i) => `L${i * 40 + 20},${1180 + (i % 2 ? -34 : 34)}`).join(' ')} L1080,1180 L1080,1920 L0,1920 Z`} fill="#7fc4e8" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <g transform={`translate(0,${-(1 - easeOut(k)) * 200})`}>
      <path d={`M0,1090 ${Array.from({length: 28}, (_, i) => `L${i * 40},${1090 + (i % 2 ? 34 : -34)}`).join(' ')} L1080,1090 L1080,-600 L0,-600 Z`} fill="#9fd8ff" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    </g>
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f2a54a" rays t={t} />
    <Shoe x={330} y={1720} s={1.15} open={0} />
    <Bean x={800} y={1700} s={1.5} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  three: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe2a8" c2="#d98b3a" />
    <Bean x={540} y={1700} s={1.7} t={t} mood="shock" pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  knots: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Knot x={470} y={1050} s={0.9} k={clamp((t - 0.6) / 1.2)} />
    <Shoe x={430} y={1620} s={1.0} open={clamp((t - 0.4) / 0.8)} />
    <Bean x={900} y={1800} s={0.95} t={t} mood={t > 0.8 ? 'shock' : 'neutral'} pose={t > 0.8 ? 'armsUp' : 'idle'} body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  nails: {C: ({t}) => <Frame><Defs /><Wall />
    <rect x={0} y={1500} width={1080} height={420} fill="#b9824e" />
    <Nail x={300} y={760} out={easeIn(clamp((t - 0.7) / 0.9))} />
    <Screw x={540} y={760} out={easeIn(clamp((t - 1.0) / 0.9))} />
    <Nail x={780} y={760} out={easeIn(clamp((t - 0.85) / 0.9))} rot={8} />
    <rect x={240} y={900} width={600} height={360} rx={16} fill="#c98f4a" stroke={INK} strokeWidth={SW} transform={`translate(0,${easeIn(clamp((t - 1.5) / 0.7)) * 520}) rotate(${easeIn(clamp((t - 1.5) / 0.7)) * 10},540,1080)`} />
    <Bean x={930} y={1850} s={0.95} t={t} mood={t > 1.2 ? 'scream' : 'neutral'} pose={t > 1.2 ? 'armsUp' : 'idle'} body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  walk: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...ICE} sun={false} horizon={1200} />
    <rect x={0} y={1200} width={1080} height={720} fill="#e6f6ff" />
    <Slip x={420} y={1620} t={t} />
    <Bean x={470 + Math.sin(t * 4) * 70} y={1650} s={1.2} t={t} mood="scream" pose="run" body="#2f6fd6" />
    <Car x={880 + t * 10} y={1450} s={0.6} t={t * 0} rot={0} />
    <Slip x={880} y={1450} t={t} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  slope: {C: ({t}) => {
    const k = easeIn(clamp((t - 0.3) / 1.6));
    const ang = 18;
    return <Frame><Defs /><SkyBG t={t} {...ICE} sun={false} horizon={1100} />
      <path d="M-50,1250 L1130,1650 L1130,1920 L-50,1920 Z" fill="#8ccf5a" stroke={INK} strokeWidth={SW} />
      <g transform={`translate(${130 + k * 820},${1260 + k * 380}) rotate(${ang})`}>
        <Car x={0} y={-5} s={0.55} t={t} />
        <Bean x={-300} y={0} s={0.6} t={t} mood="scream" pose="armsUp" body="#2f6fd6" />
      </g>
      <Slip x={200} y={1300} t={t} />
      <Vignette /></Frame>;
  }, zoom: 0.05},
  relax: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <Bean x={540} y={1850} s={2.0} t={t} mood="smug" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.12},
  rough: {C: ({t}) => <Frame><Defs />
    <Zoom k={clamp(t / 0.8)} />
    {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><circle cx={110 + i * 170} cy={1140} r={20} fill="#ffc83d" stroke={INK} strokeWidth={5} opacity={clamp((t - 0.9 - i * 0.1) / 0.2)} /></g>)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  glass: {C: ({t}) => <Frame><Defs /><PlainBG c1="#bfe6ff" c2="#6fb4e8" />
    <rect x={200} y={620} width={680} height={900} rx={30} fill="white" fillOpacity={0.45} stroke="white" strokeWidth={12} />
    <path d={`M200,1220 ${Array.from({length: 18}, (_, i) => `L${200 + i * 40},${1220 + (i % 2 ? -22 : 22)}`).join(' ')}`} fill="none" stroke={INK} strokeWidth={8} strokeLinejoin="round" opacity={clamp((t - 0.5) / 0.4)} />
    <Bean x={830} y={1850} s={1.0} t={t} mood="happy" pose="point" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Shoe x={330} y={1640} s={0.95} open={0} />
    <Bean x={800} y={1700} s={1.5} t={t} mood="happy" pose="wave" body="#2f6fd6" />
    <g transform={`translate(540,1230) scale(${pop(fr(t), 0.3)})`}><rect x={-120} y={-40} width={240} height={40} rx={12} fill="#7a5233" stroke={INK} strokeWidth={SW} /></g>
    <Vignette /></Frame>, zoom: 0.08},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#10243d" c2="#2a4a78" rays t={t} />
    <g transform={`translate(540,940)`}>{[0, 1, 2].map((i) => <g key={i} transform={`rotate(${t * 20 + i * 120 + 60}) translate(250,0) scale(0.8)`}><rect x={-40} y={-18} width={80} height={36} rx={8} fill="#cfd6e0" stroke={INK} strokeWidth={5} /><rect x={-80} y={-8} width={40} height={16} fill="#2f6fd6" stroke={INK} strokeWidth={4} /><rect x={40} y={-8} width={40} height={16} fill="#2f6fd6" stroke={INK} strokeWidth={4} /></g>)}</g>
    <Bean x={540} y={1760} s={1.3} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <BigText text="5 SECONDS" sub="NO FRICTION" from={0.05} to={S('three')} y={0.27} size={150} />
      <Burst at={wordT(tl, 'friction')} y={0.5} r={300} />
      <KineticTitle text="THE THIRD IS WILD" from={S('three') + 0.1} to={S('knots')} y={0.3} size={96} accent={['WILD']} />
      <BigText text="1" sub="KNOTS UNTIE" from={S('knots') + 0.1} to={S('nails')} y={0.28} size={170} />
      <BigText text="2" sub="NAILS SLIDE OUT" from={S('nails') + 0.1} to={S('walk')} y={0.28} size={170} />
      <BigText text="3" sub="NO GRIP" from={S('walk') + 0.1} to={S('slope')} y={0.28} size={170} />
      <Pill text="EVERYTHING SLIDES" from={S('slope') + 0.2} to={S('relax')} y={0.3} color="#ffffff" />
      <StarBurst at={S('slope') + 0.1} y={0.5} />
      <Pill text="IT CAN'T HAPPEN" from={S('relax') + 0.1} to={S('rough')} y={0.3} />
      <Pill text="ATOMS STICK" from={wordT(tl, 'atoms') - 0.1} to={S('glass')} y={0.3} />
      <StarBurst at={wordT(tl, 'atoms')} y={0.6} />
      <Pill text="SMOOTH GLASS IS BUMPY" from={S('glass') + 0.1} to={S('end')} y={0.3} size={46} color="#ffffff" />
      <KineticTitle text="FRICTION = STAYS PUT" from={S('end') + 0.1} to={S('next')} y={0.3} size={92} accent={['FRICTION']} />
      <BigText text="NEXT" sub="GPS SATELLITES OFF?" from={S('next') + 0.05} y={0.3} size={150} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: wordT(tl, 'friction'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('three') + 0.1, name: 'riser', vol: 0.3});
  for (const id of ['knots', 'nails', 'walk']) out.push({at: S(id) + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('knots') + 0.6, name: 'blip', vol: 0.3}, {at: S('nails') + 0.8, name: 'thud', vol: 0.4}, {at: S('nails') + 1.6, name: 'thud', vol: 0.6});
  for (let k = 0; k < 5; k++) out.push({at: S('walk') + 0.2 + k * 0.3, name: 'tick', vol: 0.3});
  out.push({at: S('slope') + 0.3, name: 'riser', vol: 0.3}, {at: S('relax') + 0.2, name: 'ding', vol: 0.4});
  out.push({at: wordT(tl, 'atoms'), name: 'pop', vol: 0.45}, {at: S('glass') + 0.5, name: 'blip', vol: 0.3});
  out.push({at: S('end') + 0.1, name: 'stamp', vol: 0.5}, {at: S('end') + 0.15, name: 'ding', vol: 0.4}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatiffriction: EpisodeModule = {Visual, sfx};
