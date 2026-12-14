import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, SW, Train, Vignette, Calendar} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const DAY = {top: '#6ec3f5', bottom: '#fff1c9', ground: '#9bc85a', hills: '#7fb85a'};
const DUSK = {top: '#ff9a62', bottom: '#ffe0a8', ground: '#8fb356', hills: '#c98f4a'};

const Wheel: React.FC<{x: number; y: number; r: number; a: number}> = ({x, y, r, a}) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={r} fill="#2c2c33" stroke={INK} strokeWidth={6} />
    <g transform={`rotate(${a})`}>{[0, 60, 120].map((k) => <line key={k} x1={-r * 0.8} y1={0} x2={r * 0.8} y2={0} stroke="#bbb" strokeWidth={6} transform={`rotate(${k})`} />)}</g>
    <circle r={r * 0.2} fill="#bbb" />
  </g>
);

const Face: React.FC<{x: number; y: number; k: number}> = ({x, y, k}) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={26} fill="#ffe2c4" stroke={INK} strokeWidth={4} />
    <circle cx={-9} cy={-3} r={3.5} fill={INK} /><circle cx={9} cy={-3} r={3.5} fill={INK} />
    <path d="M-9,8 Q0,16 9,8" stroke={INK} strokeWidth={3} fill="none" />
    <rect x={-27} y={-34} width={54} height={14} rx={7} fill={['#1d1d22', '#7a5233', '#b5523b', '#3f8f4a'][k % 4]} />
  </g>
);

/** Steam loco + one carriage, moving right. Origin = rail level, x centre of loco. */
const SteamTrain: React.FC<{x: number; y: number; s?: number; t: number; moving?: boolean; faces?: boolean; smoke?: boolean; rotate?: number}> = ({x, y, s = 1, t, moving, faces, smoke = true}) => {
  const a = moving ? t * 500 : 0; const bob = moving ? Math.sin(t * 30) * 2 : 0;
  return <g transform={`translate(${x},${y + bob}) scale(${s})`}>
    {/* carriage */}
    <rect x={-770} y={-250} width={420} height={190} rx={14} fill="#7a4b2a" stroke={INK} strokeWidth={SW} />
    <rect x={-785} y={-275} width={450} height={34} rx={10} fill="#4b2f1b" stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3].map((i) => <g key={i}><rect x={-740 + i * 95} y={-215} width={74} height={80} rx={10} fill="#ffe9a8" stroke={INK} strokeWidth={5} />{faces && <Face x={-703 + i * 95} y={-165} k={i} />}</g>)}
    <rect x={-350} y={-100} width={40} height={14} fill={INK} />
    <Wheel x={-690} y={-40} r={40} a={a} /><Wheel x={-430} y={-40} r={40} a={a} />
    {/* loco */}
    <rect x={-310} y={-90} width={520} height={30} fill="#333" stroke={INK} strokeWidth={5} />
    <rect x={-300} y={-330} width={150} height={240} rx={10} fill="#2d5d3a" stroke={INK} strokeWidth={SW} />
    <rect x={-320} y={-350} width={190} height={32} rx={8} fill="#1d3a25" stroke={INK} strokeWidth={6} />
    <rect x={-270} y={-290} width={80} height={70} rx={8} fill="#ffe9a8" stroke={INK} strokeWidth={5} />
    <rect x={-160} y={-260} width={330} height={170} rx={60} fill="#2d5d3a" stroke={INK} strokeWidth={SW} />
    <rect x={-120} y={-300} width={40} height={50} fill="#c7a23a" stroke={INK} strokeWidth={5} />
    <rect x={70} y={-340} width={60} height={90} fill="#222" stroke={INK} strokeWidth={6} />
    <rect x={55} y={-358} width={90} height={26} rx={8} fill="#222" stroke={INK} strokeWidth={6} />
    <circle cx={190} cy={-180} r={26} fill="#fff6c0" stroke={INK} strokeWidth={5} />
    <path d="M170,-90 L230,-60 L170,-60 Z" fill="#c9302c" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <Wheel x={-180} y={-70} r={70} a={a} /><Wheel x={0} y={-70} r={70} a={a} /><Wheel x={150} y={-45} r={45} a={a} />
    <line x1={-180} y1={-70} x2={0} y2={-70} stroke="#c7a23a" strokeWidth={10} />
    {smoke && [0, 1, 2, 3].map((i) => { const k = (t * 0.7 + i * 0.25) % 1; return <circle key={i} cx={100 - k * 170} cy={-370 - k * 330} r={30 + k * 60} fill="#f1f1f1" stroke="#cfcfcf" strokeWidth={3} opacity={0.9 * (1 - k)} />; })}
  </g>;
};

const Rails: React.FC<{y: number; t: number; speed?: number}> = ({y, t, speed = 0}) => (
  <g>
    <rect x={0} y={y} width={1080} height={420} fill="#7a5c3c" />
    {Array.from({length: 12}, (_, i) => <rect key={i} x={(((i * 110 - t * speed) % 1320) + 1320) % 1320 - 120} y={y + 8} width={52} height={30} rx={5} fill="#4a3320" />)}
    <rect x={0} y={y - 6} width={1080} height={12} fill="#c8ccd2" stroke={INK} strokeWidth={3} />
  </g>
);

const NODES: [number, number][] = [[540, 760], [250, 560], [830, 540], [160, 940], [900, 900], [380, 1150], [700, 1180], [520, 450], [120, 1250], [960, 1230], [300, 800], [760, 740]];
const LINKS: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 7], [2, 7], [3, 8], [4, 9], [5, 8], [6, 9], [0, 10], [0, 11], [10, 3], [11, 4]];

const NetMap: React.FC<{t: number; p: number}> = ({t, p}) => (
  <g>
    {LINKS.map(([a, b], i) => {
      const k = clamp(p * LINKS.length - i * 0.8, 0, 1) ; const A = NODES[a], B = NODES[b];
      return <line key={i} x1={A[0]} y1={A[1]} x2={A[0] + (B[0] - A[0]) * k} y2={A[1] + (B[1] - A[1]) * k} stroke="#ffc83d" strokeWidth={9} strokeLinecap="round" />;
    })}
    {NODES.map(([x, y], i) => { const k = i === 0 ? 1 : clamp(p * LINKS.length - i * 0.6, 0, 1); return k > 0 ? <circle key={i} cx={x} cy={y} r={(i === 0 ? 28 : 16) * (0.6 + 0.4 * k) + Math.sin(t * 5 + i) * 2} fill={i === 0 ? '#E3262B' : 'white'} stroke={INK} strokeWidth={5} /> : null; })}
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1340} t={t} speed={300} />
    <Train x={600 + Math.sin(t * 3) * 3} y={1330} s={0.85} />
    <Bean x={920} y={1700} s={1.1} t={t} mood="worried" pose="shrug" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  one: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} />
    <Rails y={1340} t={t} />
    <SteamTrain x={870} y={1330} s={0.95} t={t} />
    <Bean x={160} y={1700} s={1.1} t={t} mood="smug" pose="point" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  date: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9b8" c2="#f0a24c" rays t={t} />
    <g transform={`scale(${pop(fr(t), 0.05)})`} style={{transformOrigin: '540px 1000px'}}><Calendar x={540} y={1000} s={2.3} top="APR 1853" big="16" /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  board: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1340} t={t} />
    <SteamTrain x={870} y={1330} s={0.95} t={t} faces />
    {[0, 1, 2, 3, 4, 5].map((i) => <Bean key={i} x={80 + i * 90} y={1620 + (i % 2) * 40} s={0.55} t={t} mood="happy" pose={i % 2 ? 'wave' : 'idle'} body={['#2f6fd6', '#b5523b', '#3f8f4a', '#8a5a9b', '#d9a43a', '#2a9d8f'][i]} seed={i} />)}
    <Vignette /></Frame>, zoom: 0.07},
  steam: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d9efff" c2="#8cbfe6" />
    <g transform="translate(500,1050) scale(0.95)">
      <rect x={-420} y={-130} width={840} height={260} rx={110} fill="#2d5d3a" stroke={INK} strokeWidth={SW} />
      <rect x={-330} y={-60} width={440} height={110} rx={50} fill="#4aa8e8" stroke={INK} strokeWidth={6} />
      <Label x={-110} y={22} text="WATER" size={52} color="white" />
      <g transform={`translate(-380,0) scale(${0.8 + 0.2 * Math.sin(t * 14)})`}><path d="M0,60 Q-50,-10 0,-80 Q30,-20 60,-60 Q90,10 40,60 Z" fill="#ff8a1f" stroke={INK} strokeWidth={5} /><path d="M10,60 Q-10,10 20,-20 Q40,20 40,60 Z" fill="#ffd23d" /></g>
      <rect x={250} y={-30} width={150} height={60} fill="#c7a23a" stroke={INK} strokeWidth={6} />
      <rect x={380 + Math.sin(t * 14) * 30} y={-16} width={140} height={32} fill="#bbb" stroke={INK} strokeWidth={5} />
      {[0, 1, 2, 3].map((i) => { const k = (t * 1.3 + i * 0.25) % 1; return <circle key={i} cx={-60 + k * 330} cy={-100 - Math.sin(k * 3) * 20} r={14} fill="white" stroke="#cfe3f3" strokeWidth={3} opacity={1 - k} />; })}
    </g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  rolling: {C: ({t, d}) => {
    const p = clamp(t / d); const tx = 120 + 840 * easeOut(p) * 0.0 + 840 * p;
    return <Frame><Defs /><SkyBG t={t * 3} {...DAY} />
      <Rails y={1340} t={t} speed={900} />
      <SteamTrain x={720 + Math.sin(t * 2) * 4} y={1330} s={0.72} t={t} moving faces />
      <g transform="translate(0,0)"><line x1={120} y1={1620} x2={960} y2={1620} stroke="white" strokeWidth={10} strokeLinecap="round" strokeDasharray="4 22" />
        <circle cx={120} cy={1620} r={22} fill="#E3262B" stroke={INK} strokeWidth={5} /><circle cx={960} cy={1620} r={22} fill="#3f8f4a" stroke={INK} strokeWidth={5} />
        <circle cx={tx} cy={1620} r={16} fill="#ffc83d" stroke={INK} strokeWidth={5} />
        <Label x={170} y={1690} text="BORI BUNDER" size={36} color="white" /><Label x={920} y={1690} text="THANE" size={36} color="white" /></g>
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.05},
  whole: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} />
    <Rails y={1340} t={t} />
    <SteamTrain x={560} y={1330} s={0.8} t={t} smoke />
    <Bean x={900} y={1700} s={1.2} t={t} mood="smug" pose="idle" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  many: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    {Array.from({length: 15}, (_, i) => { const at = 0.1 + i * 0.09; return t > at && <g key={i} transform={`translate(${140 + (i % 5) * 200},${980 + ((i / 5) | 0) * 240}) scale(${pop(fr(t), at)})`}><Bean x={0} y={80} s={0.5} t={t} mood="happy" pose="idle" body={['#2f6fd6', '#b5523b', '#3f8f4a', '#8a5a9b', '#d9a43a'][i % 5]} seed={i} /></g>; })}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  more: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#27365e" c2="#0e1428" />
    <g transform="translate(0,190)"><NetMap t={t} p={clamp(t / (d * 0.85)) * 0.6} /></g>
    <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
  today: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#27365e" c2="#0e1428" />
    <g transform="translate(0,190)"><NetMap t={t} p={0.6 + clamp(t / (d * 0.5)) * 0.4} /></g>
    <Vignette /></Frame>, tr: 'leak', zoom: 0.04},
  ticket: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Bean x={540} y={1650} s={1.6} t={t} mood="happy" pose="hold" />
    <g transform={`translate(540,540) rotate(-6) scale(${pop(fr(t), 0.2)})`}><rect x={-230} y={-110} width={460} height={220} rx={18} fill="#fff" stroke={INK} strokeWidth={SW} /><rect x={-230} y={-110} width={460} height={50} fill="#3f8f4a" /><Label x={0} y={-72} text="TICKET" size={36} color="white" /><Label x={0} y={30} text="ANYWHERE" size={64} /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  end: {C: ({t, d}) => {
    const p = clamp((t - 0.1) / 0.5);
    return <Frame><Defs /><SkyBG t={t} {...DAY} />
      <Rails y={1340} t={t} />
      <g opacity={1 - p}><SteamTrain x={870} y={1330} s={0.95} t={t} /></g>
      <g opacity={p}><Train x={600} y={1330} s={0.85} /></g>
      <Vignette /></Frame>;
  }, tr: 'fade', zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1340} t={t} />
    <Train x={600} y={1330} s={0.85} />
    <Bean x={920} y={1700} s={1.1} t={t} mood="worried" pose="shrug" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const sRoll = S('rolling');
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Why can you take a train anywhere in India?" to={S('one')} color="#1d1d22" />
      <BigText text="1 RIDE" from={S('one') + 0.1} to={S('date')} y={0.3} size={170} />
      <Pill text="BORI BUNDER, BOMBAY" from={wordT(tl, 'bori') - 0.1} to={S('board')} y={0.3} color="#ffffff" />
      <BigText text="~400" sub="PEOPLE ON BOARD" from={wordT(tl, 'four', S('board'))} to={S('steam')} y={0.3} size={170} />
      <Pill text="STEAM POWER" from={wordT(tl, 'steam', S('steam')) - 0.1} to={S('rolling')} y={0.3} />
      <Counter toVal={34} suffix=" KM" from={sRoll + 0.05} to={S('whole')} dur={1.6} y={0.3} size={150} />
      <Pill text="THANE" from={wordT(tl, 'thane', sRoll) - 0.05} to={S('whole')} y={0.38} color="#ffffff" />
      <DrawArrow d="M120,1560 C400,1500 700,1500 940,1560" from={sRoll + 0.3} dur={1.4} to={S('whole')} />
      <KineticTitle text="THE WHOLE LINE" from={S('whole') + 0.05} to={S('many')} y={0.3} size={100} accent={['WHOLE']} />
      <BigText text="HUNDREDS" sub="AT ONCE" from={S('many') + 0.1} to={S('more')} y={0.3} size={140} />
      <KineticTitle text="LINE AFTER LINE" from={S('more') + 0.05} to={S('today')} y={0.3} size={100} accent={['LINE']} />
      <Counter toVal={68000} suffix=" KM" from={S('today') + 0.1} to={wordT(tl, 'seven', S('today'))} dur={1.6} y={0.3} size={140} />
      <BigText text="7,000+" sub="STATIONS" from={wordT(tl, 'seven', S('today'))} to={S('ticket')} y={0.3} size={150} />
      <StarBurst at={S('end') + 0.1} y={0.4} />
      <KineticTitle text="ONE RIDE = INDIAN RAILWAYS" from={S('end') + 0.15} to={S('next')} y={0.3} size={84} accent={['RIDE']} />
      <Burst at={wordT(tl, 'sixteenth')} y={0.35} r={300} />
      <Pill text="NEXT: WHY WHEELS STAY ON" from={S('next') + 0.1} y={0.3} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('one') + 0.1, name: 'pop', vol: 0.5}, {at: S('date') + 0.1, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'bori') - 0.1, name: 'pop', vol: 0.4}, {at: wordT(tl, 'four', S('board')), name: 'impact', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('steam') + 0.2 + k * 0.28, name: 'tick', vol: 0.3});
  out.push({at: S('rolling') + 0.05, name: 'riser', vol: 0.35});
  for (let k = 0; k < 10; k++) out.push({at: S('rolling') + 0.1 + k * 0.16, name: 'tick', vol: 0.25});
  out.push({at: S('whole') + 0.05, name: 'pop', vol: 0.45});
  for (let k = 0; k < 10; k++) out.push({at: S('many') + 0.1 + k * 0.14, name: 'blip', vol: 0.2});
  for (let k = 0; k < 8; k++) out.push({at: S('more') + 0.2 + k * 0.22, name: 'blip', vol: 0.2});
  out.push({at: S('today') + 0.1, name: 'riser', vol: 0.35});
  for (let k = 0; k < 8; k++) out.push({at: S('today') + 0.1 + k * 0.18, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'seven', S('today')), name: 'impact', vol: 0.5});
  out.push({at: S('ticket') + 0.2, name: 'ding', vol: 0.4});
  out.push({at: S('end') + 0.1, name: 'impact', vol: 0.6}, {at: S('end') + 0.15, name: 'ding', vol: 0.4});
  out.push({at: S('next') + 0.1, name: 'pop', vol: 0.4});
  return out;
};

export const railfirst1853: EpisodeModule = {Visual, sfx};
