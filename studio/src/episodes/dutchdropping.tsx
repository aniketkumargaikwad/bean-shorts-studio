import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Sfx, Timeline, clamp, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, Sign, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const NIGHT = ['#0f1e3d', '#2a4a6e'] as const;
const KID = (i: number) => ({hair: (['short', 'bob', 'cap', 'spiky'] as const)[i % 4], body: ['#e8553d', '#3fa66b', '#f2b134', '#9a5fd1'][i % 4], hairColor: ['#3a2418', '#1d1d22', '#8a5a2b', '#c0541c'][i % 4]});
const LEADER = {hair: 'cap' as const, body: '#2f7a4a', hairColor: '#6b4a2a'};

const Moon: React.FC<{x?: number; y?: number}> = ({x = 840, y = 420}) => <g><circle cx={x} cy={y} r={110} fill="#fff6c8" opacity={0.18} /><circle cx={x} cy={y} r={70} fill="#fff6c8" stroke={INK} strokeWidth={5} /></g>;

const Pines: React.FC<{t: number; y?: number; n?: number; dark?: boolean; scale?: number}> = ({t, y = 1500, n = 8, dark, scale = 1}) => (
  <g>{Array.from({length: n}, (_, i) => {
    const x = (i * 1160) / n - 40 + ((i * 37) % 50), h = (330 + ((i * 71) % 160)) * scale, sw = Math.sin(t * 1.2 + i) * 3;
    const c = dark ? '#0b2a22' : '#14473a';
    return <g key={i} transform={`translate(${x},${y}) rotate(${sw})`}>
      <rect x={-14} y={-40} width={28} height={50} fill="#4a2f1b" stroke={INK} strokeWidth={5} />
      {[0, 1, 2].map((k) => <path key={k} d={`M${-110 + k * 22},${-40 - k * h * 0.28} L0,${-h * 0.5 - k * h * 0.28} L${110 - k * 22},${-40 - k * h * 0.28} Z`} fill={c} stroke={INK} strokeWidth={6} strokeLinejoin="round" />)}
    </g>;
  })}</g>
);

const Forest: React.FC<{t: number; moon?: boolean}> = ({t, moon = true}) => (
  <g><PlainBG c1={NIGHT[0]} c2={NIGHT[1]} />
    {Array.from({length: 22}, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={80 + ((i * 131) % 700)} r={3 + (i % 3)} fill="white" opacity={0.5 + 0.4 * Math.sin(t * 3 + i)} />)}
    {moon && <Moon />}
    <Pines t={t} y={1240} n={9} dark scale={0.8} />
    <rect x={0} y={1230} width={1080} height={700} fill="#123a2c" />
    <Pines t={t + 1} y={1500} n={7} />
    <rect x={0} y={1500} width={1080} height={420} fill="#0e2d22" />
  </g>
);

const Car: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => {
  const b = Math.sin(t * 14) * 3;
  return <g transform={`translate(${x},${y + b}) scale(${s})`}>
    <path d="M-250,-60 L-250,-150 L-150,-150 L-100,-230 L110,-230 L170,-150 L250,-140 L250,-60 Z" fill="#e8553d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-90,-215 L-125,-150 L-20,-150 L-20,-215 Z M0,-215 L0,-150 L150,-150 L100,-215 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    {[-150, 140].map((wx) => <g key={wx}><circle cx={wx} cy={-55} r={50} fill="#2a2a2a" stroke={INK} strokeWidth={SW} /><circle cx={wx} cy={-55} r={18} fill="#999" /></g>)}
    <path d="M250,-110 L520,-170 L520,-20 L250,-80 Z" fill="#fff6a0" opacity={0.35} />
    <circle cx={248} cy={-95} r={14} fill="#fff6a0" stroke={INK} strokeWidth={4} />
  </g>;
};

const Flash: React.FC<{x: number; y: number; ang?: number; len?: number}> = ({x, y, ang = 0, len = 520}) => (
  <g transform={`translate(${x},${y}) rotate(${ang})`}><path d={`M0,-12 L${len},-${len * 0.28} L${len},${len * 0.28} L0,12 Z`} fill="#fff6a0" opacity={0.3} /><circle r={16} fill="#fff6a0" stroke={INK} strokeWidth={4} /></g>
);

const Blindfold: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => <rect x={x - 62 * s} y={y - 6 * s} width={124 * s} height={22 * s} rx={8} fill="#1d1d22" />;

const MapSheet: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = -6}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-170} y={-120} width={340} height={240} rx={10} fill="#f6e6b8" stroke={INK} strokeWidth={SW} />
    <path d="M-130,70 Q-60,-20 0,30 T130,-60" fill="none" stroke="#c0541c" strokeWidth={8} strokeDasharray="16 12" />
    <path d="M-150,0 L150,10" stroke="#8a6a3e" strokeWidth={10} />
    <circle cx={130} cy={-60} r={14} fill="#E3262B" stroke={INK} strokeWidth={4} />
  </g>
);

const Camp: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-150,0 L0,-210 L150,0 Z" fill="#e8553d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-45,0 L0,-100 L45,0 Z" fill="#3a1d12" />
    <path d={`M200,0 q-30,-50 0,-90 q${10 + Math.sin(t * 12) * 6},40 30,60 q20,-20 -5,-60 q60,40 -25,90 Z`} fill="#ff9a2b" stroke={INK} strokeWidth={5} />
  </g>
);

const Vest: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => <g transform={`translate(${x},${y}) scale(${s})`}><path d="M-60,160 L-40,60 L40,60 L60,160 Z" fill="#c8ff2a" stroke={INK} strokeWidth={5} /><rect x={-58} y={110} width={116} height={14} fill="#fff" opacity={0.9} /></g>;

const Eyes: React.FC<{x: number; y: number; t: number}> = ({x, y, t}) => (
  <g opacity={Math.sin(t * 2) > -0.6 ? 1 : 0}><ellipse cx={x - 28} cy={y} rx={14} ry={20} fill="#ffe94a" stroke={INK} strokeWidth={4} /><ellipse cx={x + 28} cy={y} rx={14} ry={20} fill="#ffe94a" stroke={INK} strokeWidth={4} /><circle cx={x - 28} cy={y} r={6} fill={INK} /><circle cx={x + 28} cy={y} r={6} fill={INK} /></g>
);

const Bush: React.FC<{x: number; y: number; s?: number; t: number; shake?: boolean}> = ({x, y, s = 1, t, shake}) => (
  <g transform={`translate(${x + (shake ? Math.sin(t * 40) * 6 : 0)},${y}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={190} ry={110} fill="#1b5e3a" stroke={INK} strokeWidth={SW} />
    <ellipse cx={-90} cy={20} rx={110} ry={80} fill="#22714a" stroke={INK} strokeWidth={SW} />
    <ellipse cx={100} cy={30} rx={110} ry={74} fill="#22714a" stroke={INK} strokeWidth={SW} />
  </g>
);

const Group: React.FC<{t: number; y: number; s: number; moods?: ('neutral' | 'worried' | 'happy' | 'shock')[]; pose?: 'idle' | 'walk' | 'point'; blind?: boolean; vests?: boolean}> = ({t, y, s, moods = ['worried', 'worried', 'worried'], pose = 'idle', blind, vests}) => (
  <g>{[0, 1, 2].map((i) => {
    const x = 540 + (i - 1) * 290 * s / 1.1;
    return <g key={i}><Bean x={x} y={y + (i === 1 ? -40 : 0)} s={s} t={t} mood={moods[i]} pose={pose} seed={i * 2} {...KID(i)} />{blind && <Blindfold x={x} y={y + (i === 1 ? -40 : 0) - 505 * s} s={s * 1.1} />}{vests && <Vest x={x} y={y + (i === 1 ? -40 : 0) - 355 * s} s={s * 1.15} />}</g>;
  })}</g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Group t={t} y={1620} s={1.0} moods={['shock', 'worried', 'shock']} />
    <Vignette /></Frame>, zoom: 0.1},
  name: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <g transform={`translate(540,1500) scale(${pop(fr(t), 0.1)})`}><Sign x={0} y={0} text="DROPPING" bg="#ffc83d" w={720} /></g>
    <Bean x={540} y={1650} s={1.2} t={t} mood="happy" pose="point" {...LEADER} />
    <Vignette /></Frame>, zoom: 0.06},
  scout: {C: ({t}) => <Frame><Defs /><PlainBG c1="#2b6f4a" c2="#a8dca0" rays t={t} />
    <Camp x={760} y={1500} s={1.6} t={t} />
    <Bean x={300} y={1600} s={1.4} t={t} mood="happy" pose="wave" {...LEADER} />
    <Bean x={520} y={1720} s={1.0} t={t} mood="happy" pose="idle" seed={3} {...KID(0)} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  blind: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffd98a" c2="#e08a3c" />
    <Group t={t} y={1600} s={1.05} blind moods={['worried', 'shock', 'worried']} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  circles: {C: ({t}) => <Frame><Defs /><Forest t={t * 3} moon />
    <g transform={`translate(540,1100) rotate(${t * 140})`}><path d="M-300,0 A300,300 0 1,1 0,-300" fill="none" stroke="#fff" strokeWidth={14} strokeDasharray="40 30" opacity={0.6} /></g>
    <Car x={300 + Math.sin(t * 3) * 120} y={1620} s={1.2} t={t} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
  left: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Car x={300 - clamp((t - 0.8) / 1.2) * 700} y={1780} s={0.9} t={t} />
    <Group t={t} y={1560} s={1.0} moods={['worried', 'shock', 'worried']} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  map: {C: ({t}) => <Frame><Defs /><Forest t={t} moon={false} />
    <Group t={t} y={1620} s={0.9} moods={['neutral', 'worried', 'neutral']} />
    <MapSheet x={540} y={1050} s={1.1} rot={Math.sin(t * 2) * 4} />
    <Vignette /></Frame>, zoom: 0.07},
  walk: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    {[0, 1, 2].map((i) => <Bean key={i} x={200 + i * 230 + t * 90} y={1640 - i * 30} s={0.95} t={t} mood="happy" pose="walk" seed={i * 2} {...KID(i)} />)}
    <Flash x={820} y={1480} ang={-10} />
    <Camp x={930} y={1560} s={0.55} t={t} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  weird: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Eyes x={540} y={1250} t={t} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.12},
  phone: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Bush x={760} y={1560} s={1.3} t={t} />
    <Bean x={760} y={1500} s={0.8} t={t} mood="smug" pose="hold" {...LEADER} />
    <Bush x={760} y={1700} s={1.4} t={t} />
    <g transform={`translate(330,1050) scale(${pop(fr(t), 0.3)})`}><rect x={-80} y={-150} width={160} height={290} rx={26} fill="#1d1d22" stroke="#fff" strokeWidth={8} /><rect x={-62} y={-120} width={124} height={210} rx={10} fill="#8be0ff" /><Label x={0} y={30} text="SOS" size={56} color="#E3262B" /></g>
    <Vignette /></Frame>, zoom: 0.06},
  vest: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Group t={t} y={1620} s={1.05} vests moods={['happy', 'neutral', 'happy']} />
    <Car x={-200 + clamp(t / 2) * 1500} y={1830} s={0.6} t={t} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  small: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f2b86a" />
    <g transform="translate(540,1250)">
      <path d="M-230,-300 L-120,-380 L60,-340 L190,-230 L230,-60 L120,100 L-60,170 L-200,60 L-260,-120 Z" fill="#ff9a2b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <Label x={0} y={-90} text="SMALL" size={80} color="#fff" />
      <Label x={0} y={0} text="& CROWDED" size={56} color="#fff" />
    </g>
    {[0, 1, 2, 3, 4].map((i) => <Bean key={i} x={160 + i * 190} y={1780 - (i % 2) * 40} s={0.6} t={t} mood="neutral" seed={i} {...KID(i)} />)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  spooky: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Group t={t} y={1640} s={0.85} moods={['shock', 'shock', 'worried']} />
    <Bush x={250} y={1330} s={0.9} t={t} shake />
    <Eyes x={250} y={1290} t={t + 1} />
    <Bean x={850} y={1380} s={0.5} t={t} mood="smug" pose="hold" {...LEADER} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  acc: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f3e2c0" c2="#d9a86a" />
    <g transform={`translate(540,1300) scale(${pop(fr(t), 0.1)})`}><rect x={-300} y={-260} width={600} height={520} rx={40} fill="#fff" stroke={INK} strokeWidth={SW} /><path d="M0,-200 L190,130 L-190,130 Z" fill="#ffc83d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><Label x={0} y={90} text="!" size={190} /></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  fond: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe0a0" c2="#f08a3c" rays t={t} />
    <Bean x={540} y={1650} s={1.5} t={t} mood="happy" pose="wave" hair="bald" body="#6b7ab8" blush />
    <Bean x={200} y={1760} s={0.7} t={t} mood="smug" seed={4} hair="bun" body="#c25a8a" />
    <Bean x={880} y={1760} s={0.7} t={t} mood="happy" seed={5} hair="short" hairColor="#777" body="#4a8a5a" />
    <Vignette /></Frame>, zoom: 0.08},
  trust: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Bean x={380} y={1620} s={1.1} t={t} mood="happy" pose="idle" {...KID(0)} />
    <Bean x={700} y={1620} s={1.1} t={t} mood="happy" pose="wave" seed={2} {...KID(1)} />
    <Flash x={430} y={1440} ang={-30} len={600} />
    <Vignette /></Frame>, zoom: 0.08},
  end: {C: ({t}) => <Frame><Defs /><Forest t={t} />
    <Camp x={540} y={1640} s={1.4} t={t} />
    <Group t={t} y={1620} s={0.5} moods={['happy', 'happy', 'happy']} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
});

const Lesson: React.FC<{from: number}> = ({from}) => {
  const t = useCurrentFrame() / FPS;
  if (t < from) return null;
  return <div style={{position: 'absolute', left: 0, right: 0, top: '33%', display: 'flex', justifyContent: 'center', fontSize: 120, fontWeight: 900, color: '#ffc83d', WebkitTextStroke: '8px #1d1d22', paintOrder: 'stroke fill'}}>
    <Annotate kind="underline" from={from + 0.3}><span>= A LESSON</span></Annotate>
  </div>;
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Dutch kids get dropped in a forest" to={S('name')} color="#1d1d22" />
      <BigText text="AT NIGHT" from={0.1} to={S('name')} y={0.3} size={150} />
      <Burst at={wordT(tl, 'night')} y={0.6} r={300} />
      <KineticTitle text="THE DROPPING" from={S('name') + 0.05} to={S('scout')} y={0.3} size={120} accent={['dropping']} />
      <Pill text="SCOUTING TRADITION" from={S('scout') + 0.1} to={S('blind')} y={0.3} color="#ffffff" />
      <Pill text="BLINDFOLDED" from={S('blind') + 0.1} to={S('circles')} y={0.3} />
      <Pill text="DRIVEN IN CIRCLES" from={S('circles') + 0.1} to={S('left')} y={0.3} color="#ffffff" />
      <BigText text="NO ADULTS" from={S('map') + 0.05} to={wordT(tl, 'map', S('map'))} y={0.28} size={130} />
      <Pill text="SIMPLE MAP" from={wordT(tl, 'map', S('map')) - 0.1} to={S('walk')} y={0.28} />
      <DrawArrow d="M300,520 Q540,360 780,520" from={S('walk') + 0.2} dur={0.6} to={S('weird')} />
      <Pill text="TEAMWORK" from={S('walk') + 0.1} to={S('weird')} y={0.27} color="#ffffff" />
      <Pill text="PHONE FOR EMERGENCIES" from={wordT(tl, 'phone', S('phone')) - 0.1} to={S('vest')} y={0.3} size={46} />
      <StarBurst at={S('vest') + 0.15} x={0.5} y={0.62} r={380} />
      <Pill text="HI-VIS VESTS" from={S('vest') + 0.1} to={S('small')} y={0.3} />
      <Icon kind="cross" from={wordT(tl, 'bears', S('small'))} to={S('spooky')} y={0.3} size={200} label="NO BEARS" />
      <Pill text="SPOOKY NOISES" from={S('spooky') + 0.1} to={S('acc')} y={0.3} color="#ffffff" />
      <BigText text="RULES" from={S('acc') + 0.1} to={S('fond')} y={0.27} size={150} />
      <Pill text="FOND MEMORIES" from={S('fond') + 0.1} to={S('trust')} y={0.3} />
      <KineticTitle text="TRUST" from={S('trust') + 0.05} to={S('end')} y={0.3} size={140} accent={['trust']} />
      <KineticTitle text="GETTING LOST" from={S('end') + 0.1} y={0.28} size={100} />
      <Lesson from={wordT(tl, 'lesson', S('end')) - 0.3} />

    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}, {at: wordT(tl, 'night'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('name') + 0.1, name: 'stamp', vol: 0.6}, {at: S('scout') + 0.1, name: 'pop', vol: 0.45}, {at: S('blind') + 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('circles') + 0.2 + k * 0.3, name: 'tick', vol: 0.3});
  out.push({at: S('left') + 0.8, name: 'thud', vol: 0.5}, {at: S('map') + 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'map', S('map')), name: 'pop', vol: 0.45});
  out.push({at: S('weird'), name: 'riser', vol: 0.4}, {at: S('phone') + 0.3, name: 'blip', vol: 0.45}, {at: wordT(tl, 'phone', S('phone')), name: 'pop', vol: 0.4});
  out.push({at: S('vest') + 0.15, name: 'ding', vol: 0.4}, {at: wordT(tl, 'bears', S('small')), name: 'stamp', vol: 0.5});
  for (let k = 0; k < 5; k++) out.push({at: S('spooky') + 0.2 + k * 0.18, name: 'tick', vol: 0.3});
  out.push({at: S('acc') + 0.1, name: 'thud', vol: 0.5}, {at: S('fond') + 0.1, name: 'ding', vol: 0.35}, {at: S('trust') + 0.05, name: 'impact', vol: 0.5});
  out.push({at: S('end') - 0.6, name: 'riser', vol: 0.35}, {at: S('end') + 0.1, name: 'impact', vol: 0.6});
  return out;
};

export const dutchdropping: EpisodeModule = {Visual, sfx};
