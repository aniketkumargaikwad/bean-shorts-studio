import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, Paper, Vignette, SW} from '../engine/Toon';
import {Banner, BigText, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const ROAD = '#3a3d4a';
const NIGHT = {c1: '#0a0f2c', c2: '#1f2d63'};

/** Dark night backdrop with a road slab starting at y. */
const Night: React.FC<{t: number; fog?: number}> = ({t, fog = 0}) => (
  <g>
    <PlainBG c1={NIGHT.c1} c2={NIGHT.c2} />
    {Array.from({length: 18}, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={80 + ((i * 131) % 520)} r={3 + (i % 3)} fill="white" opacity={0.5 + 0.4 * Math.sin(t * 2 + i)} />)}
    {fog > 0 && Array.from({length: 7}, (_, i) => <ellipse key={i} cx={((i * 260 + t * 40 * (i % 2 ? 1 : -1)) % 1500) - 200} cy={620 + i * 170} rx={420} ry={90} fill="white" opacity={0.2 * fog} />)}
  </g>
);

const Wheel: React.FC<{x: number; y: number; r: number; rot: number}> = ({x, y, r, rot}) => (
  <g transform={`translate(${x},${y - r})`}>
    <circle r={r} fill="#202024" stroke={INK} strokeWidth={SW} />
    <circle r={r * 0.6} fill="#9a9fab" stroke={INK} strokeWidth={5} />
    <g transform={`rotate(${rot})`}>{[0, 72, 144, 216, 288].map((a) => <line key={a} x1={0} y1={0} x2={0} y2={-r * 0.55} stroke={INK} strokeWidth={8} strokeLinecap="round" transform={`rotate(${a})`} />)}</g>
    <circle r={r * 0.14} fill={INK} />
  </g>
);

const Car: React.FC<{fx: number; y: number; s: number; color: string; lights?: boolean}> = ({fx, y, s, color, lights}) => (
  <g transform={`translate(${fx},${y}) scale(${s})`}>
    <rect x={-390} y={-170} width={500} height={95} rx={26} fill={color} stroke={INK} strokeWidth={SW} />
    <path d="M-310,-170 L-270,-255 L-70,-255 L-20,-170 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-285,-175 L-255,-240 L-170,-240 L-170,-175 Z M-150,-175 L-150,-240 L-80,-240 L-45,-175 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    <ellipse cx={104} cy={-135} rx={16} ry={22} fill={lights ? '#fff6a0' : '#ccc'} stroke={INK} strokeWidth={5} />
  </g>
);

/** Cut-away road stud. Origin (x,y) = road surface at the stud centre. press 0..1 sinks the rubber block. */
const Stud: React.FC<{x: number; y: number; s: number; t: number; press?: number; dirt?: number; glow?: number; water?: boolean}> = ({x, y, s, t, press = 0, dirt = 0, glow = 0, water}) => {
  const eyeY = -45 + press * 135;
  const eyeFill = glow > 0.5 ? '#fffbd0' : '#9fd8f5';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-160} y={0} width={320} height={185} fill="#0e0e14" stroke="#7b7f8c" strokeWidth={14} />
      {water && <rect x={-146} y={140} width={292} height={38} fill="#4aa8ff" />}
      <g transform={`translate(0,${press * 135})`}>
        <path d="M-135,12 Q-130,-130 0,-140 Q130,-130 135,12 Z" fill="#f4efe2" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      </g>
      {[-55, 55].map((ex) => <g key={ex}>
        {glow > 0.5 && <circle cx={ex} cy={eyeY} r={52 + Math.sin(t * 6) * 4} fill="#fff6a0" opacity={0.45 * glow} />}
        <circle cx={ex} cy={eyeY} r={28} fill={eyeFill} stroke={INK} strokeWidth={6} />
        <circle cx={ex - 9} cy={eyeY - 9} r={8} fill="white" />
        {dirt > 0 && <g opacity={Math.min(1, dirt * 1.4)}><ellipse cx={ex + 2} cy={eyeY + 2} rx={30 * dirt + 2} ry={26 * dirt + 2} fill="#6b4a2b" /><circle cx={ex - 12} cy={eyeY + 8} r={8} fill="#4a301a" /></g>}
      </g>)}
      {[-55, 55].map((ex) => <rect key={'w' + ex} x={ex - 36} y={4} width={72} height={12} rx={4} fill="#2a2a30" stroke={INK} strokeWidth={4} />)}
      {water && press > 0.25 && press < 0.98 && Array.from({length: 10}, (_, i) => {
        const k = (t * 2.2 + i * 0.1) % 1;
        return <circle key={i} cx={(i % 2 ? 55 : -55) + (i - 5) * 9} cy={150 - k * 230} r={9 - k * 4} fill="#7cc4ff" stroke="#2f7fd0" strokeWidth={3} />;
      })}
      <rect x={-700} y={0} width={540} height={400} fill={ROAD} stroke={INK} strokeWidth={SW} />
      <rect x={160} y={0} width={540} height={400} fill={ROAD} stroke={INK} strokeWidth={SW} />
      <rect x={-700} y={-6} width={540} height={10} fill="#6a6e7e" />
      <rect x={160} y={-6} width={540} height={10} fill="#6a6e7e" />
    </g>
  );
};

const Beam: React.FC<{x0: number; y0: number; x1: number; y1: number; spread?: number; o?: number}> = ({x0, y0, x1, y1, spread = 70, o = 0.3}) => (
  <path d={`M${x0},${y0} L${x1},${y1 - spread} L${x1},${y1 + spread} Z`} fill="#fff3a0" opacity={o} />
);

const Rain: React.FC<{t: number}> = ({t}) => <g>{Array.from({length: 26}, (_, i) => {
  const k = (t * 1.6 + (i * 0.37) % 1) % 1; const x = (i * 83) % 1080;
  return <line key={i} x1={x} y1={k * 1500} x2={x - 14} y2={k * 1500 + 60} stroke="#8fc8ff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />;
})}</g>;

// stud geometry shared between shots and sfx
const SX = 540, SY = 1080, SS = 1.9;
const sinkTc = (tl: Timeline) => Math.max(0.5, wordT(tl, 'sinks') - shotOf(tl, 'sink').s - 0.15);
const washTc = (tl: Timeline) => Math.max(0.6, wordT(tl, 'rainwater') - shotOf(tl, 'wash').s + 0.1);
const pressOf = (wx: number) => easeOut(clamp(1 - Math.abs(wx) / 240));
const CAR_STUD_X = 700;
const carFx = (t: number) => 300 + t * 220;

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><Night t={t} />
    <Beam x0={-40} y0={1000} x1={SX - 80} y1={SY - 70} o={0.28} />
    <Stud x={SX} y={SY} s={SS} t={t} glow={1} />
    <Bean x={200} y={1790} s={1.0} t={t} mood="shock" pose="point" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  dark: {C: ({t}) => <Frame><Defs /><Night t={t} fog={1} />
    <rect y={1250} width={1080} height={670} fill={ROAD} />
    <rect y={1244} width={1080} height={10} fill="#6a6e7e" />
    {Array.from({length: 6}, (_, i) => <rect key={i} x={((i * 240 - t * 300) % 1440 + 1440) % 1440 - 200} y={1560} width={120} height={14} rx={6} fill="#d8d8d8" opacity={0.5} />)}
    <Bean x={540} y={1700} s={1.5} t={t} mood="worried" pose="shrug" body="#2f6fd6" />
    <g opacity={0.35}>{Array.from({length: 5}, (_, i) => <ellipse key={i} cx={200 + i * 170 + Math.sin(t + i) * 30} cy={1000 + (i % 2) * 120} rx={260} ry={80} fill="white" />)}</g>
    <Vignette /></Frame>, zoom: 0.06},
  patent: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9b8" c2="#e2a65a" rays t={t} />
    <Paper x={540} y={900} s={1.5} title="PATENT" lines={5} rot={-4} />
    <Bean x={540} y={1760} s={1.4} t={t} mood="smug" pose="hold" hair="cap" hairColor="#5a3b1c" body="#8a5a2b" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  cat: {C: ({t}) => {
    const blink = Math.sin(t * 2.2) > 0.97 ? 0.1 : 1;
    return <Frame><Defs /><Night t={t} />
      <Beam x0={-40} y0={1300} x1={600} y1={1000} spread={120} o={0.22} />
      <g transform="translate(700,1000)">
        <path d="M-170,-60 L-190,-230 L-50,-150 Z M170,-60 L190,-230 L50,-150 Z" fill="#4a4a58" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <ellipse cx={0} cy={0} rx={190} ry={160} fill="#4a4a58" stroke={INK} strokeWidth={SW} />
        {[-80, 80].map((ex) => <g key={ex}><circle cx={ex} cy={-10} r={70} fill="#fff6a0" opacity={0.4} /><ellipse cx={ex} cy={-10} rx={42} ry={44 * blink} fill="#fff200" stroke={INK} strokeWidth={5} /><ellipse cx={ex} cy={-10} rx={9} ry={38 * blink} fill={INK} /></g>)}
        <path d="M-14,40 L14,40 L0,56 Z" fill="#ff8aa0" stroke={INK} strokeWidth={4} />
        {[-1, 1].map((d) => [0, 1].map((k) => <line key={d * 10 + k} x1={d * 40} y1={56 + k * 12} x2={d * 150} y2={36 + k * 40} stroke="#ddd" strokeWidth={4} strokeLinecap="round" />))}
      </g>
      <Bean x={230} y={1780} s={1.2} t={t} mood="shock" pose="point" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.07},
  glass: {C: ({t}) => <Frame><Defs /><Night t={t} />
    <Beam x0={164} y0={1065} x1={639} y1={1128} spread={50} o={0.3} />
    <Stud x={730} y={1200} s={1.6} t={t} glow={1} />
    <Car fx={60} y={1200} s={1.0} color="#e3262b" lights />
    <Wheel x={60} y={1200} r={55} rot={t * 200} /><Wheel x={-230} y={1200} r={55} rot={t * 200} />
    {[-55, 55].map((ex) => <line key={ex} x1={730 + ex * 1.6 - 28} y1={1122 + ex * 0.1} x2={190} y2={1050 + ex * 0.2} stroke="white" strokeWidth={6} strokeDasharray="22 16" strokeDashoffset={-t * 120} strokeLinecap="round" opacity={0.85} />)}
    <Vignette /></Frame>, zoom: 0.05},
  dirty: {C: ({t}) => <Frame><Defs /><Night t={t} /><Rain t={t} />
    <Stud x={SX} y={SY} s={SS} t={t} dirt={clamp(t / 1.2)} />
    {Array.from({length: 7}, (_, i) => { const k = clamp(t / 1.0 - i * 0.08); const x = 300 + ((i * 97) % 480); return k > 0 && k < 1 ? <circle key={i} cx={x} cy={300 + k * (SY - 420)} r={22} fill="#6b4a2b" stroke={INK} strokeWidth={4} /> : null; })}
    <Bean x={210} y={1790} s={1.0} t={t} mood="sad" pose="shrug" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  sink: {C: ({t}) => {
    const wx = (t - sinkTc(tl)) * 450, press = pressOf(wx);
    return <Frame><Defs /><Night t={t} />
      <Stud x={SX} y={SY} s={SS} t={t} press={press} dirt={0.6} />
      <Wheel x={SX + wx} y={SY} r={150} rot={wx * 0.5} />
      <Vignette /></Frame>;
  }, zoom: 0.04},
  wash: {C: ({t}) => {
    const wx = (t - washTc(tl)) * 300, press = pressOf(wx);
    const dirt = 1 - clamp((wx + 60) / 160);
    return <Frame><Defs /><Night t={t} /><Rain t={t} />
      <Stud x={SX} y={SY} s={SS} t={t} press={press} dirt={dirt} water />
      <Wheel x={SX + wx} y={SY} r={150} rot={wx * 0.5} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.04},
  spring: {C: ({t}) => {
    const press = 1 - easeOut(clamp(t / 0.5));
    return <Frame><Defs /><Night t={t} />
      <Beam x0={-40} y0={1000} x1={SX - 80} y1={SY - 70} o={0.28} />
      <Stud x={SX} y={SY} s={SS} t={t} press={press} glow={press < 0.3 ? 1 : 0} />
      <Bean x={210} y={1790} s={1.0} t={t} mood="happy" pose="armsUp" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'leak', zoom: 0.05},
  car: {C: ({t}) => {
    const fx = carFx(t), press = pressOf((fx - CAR_STUD_X) * 1.2);
    return <Frame><Defs /><Night t={t} />
      <Beam x0={fx - 620 + 105 * 1.0} y0={1000} x1={CAR_STUD_X - 40} y1={1100} spread={100} o={0.2} />
      <Stud x={CAR_STUD_X} y={1150} s={1.2} t={t} press={press} glow={1} water />
      <Car fx={fx - 620} y={1150} s={1.0} color="#2f9e5a" lights />
      <Wheel x={fx - 620} y={1150} r={55} rot={t * 300} /><Wheel x={fx - 910} y={1150} r={55} rot={t * 300} />
      <Car fx={fx} y={1150} s={1.0} color="#e3262b" />
      <Wheel x={fx} y={1150} r={55} rot={t * 300} /><Wheel x={fx - 290} y={1150} r={55} rot={t * 300} />
      <Vignette /></Frame>;
  }, zoom: 0.04},
  nobat: {C: ({t}) => <Frame><Defs /><Night t={t} />
    <Beam x0={-40} y0={1000} x1={SX - 80} y1={SY - 70} o={0.28} />
    <Stud x={SX} y={SY} s={SS} t={t} glow={1} />
    <Bean x={210} y={1790} s={1.0} t={t} mood="smug" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#bcd6f2" c2="#6d8fb8" />
    <rect y={1420} width={1080} height={500} fill="#6b5a4a" /><rect y={1416} width={1080} height={22} fill="#9aa0ad" stroke={INK} strokeWidth={5} />
    <g transform={`translate(540,${1416 - 230})`}><circle r={230} fill="#6c717d" stroke={INK} strokeWidth={SW} /><circle r={140} fill="#9a9fab" stroke={INK} strokeWidth={5} /><circle r={30} fill={INK} />
      <g transform={`rotate(${t * 40})`}>{[0, 60, 120, 180, 240, 300].map((a) => <line key={a} x1={0} y1={0} x2={0} y2={-135} stroke={INK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${a})`} />)}</g></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const patented = wordT(tl, 'patented');
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="How do road cat's eyes glow with no power?" to={S('dark')} color="#1d1d22" />
      <BigText text="NO POWER?" from={0.1} to={S('dark')} y={0.3} size={130} />
      <Pill text="NIGHT + FOG" from={S('dark') + 0.1} to={S('patent')} y={0.28} color="#ffffff" />
      <BigText text="1934" from={patented - 0.1} to={S('cat')} y={0.27} size={170} />
      <Pill text="PERCY SHAW" from={S('patent') + 0.1} to={patented - 0.1} y={0.27} />
      <Pill text="GLASS BEADS" from={S('glass') + 0.1} to={S('dirty')} y={0.27} />
      <DrawArrow d="M 330 360 C 450 300 600 300 700 380" from={S('glass') + 1.2} dur={0.6} to={S('dirty')} />
      <Pill text="RUBBER" from={S('sink') + 0.1} to={S('wash')} y={0.26} />
      <Pill text="WIPER" from={S('wash') + 0.1} to={wordT(tl, 'rainwater')} y={0.26} color="#ffffff" />
      <Pill text="RAINWATER" from={wordT(tl, 'rainwater') - 0.05} to={S('spring')} y={0.26} color="#7cc4ff" />
      <StarBurst at={S('spring') + 0.5} x={0.5} y={0.5} r={380} />
      <Pill text="CLEAN + BRIGHT" from={S('spring') + 0.2} to={S('car')} y={0.26} />
      <KineticTitle text="NO BATTERY. NO WIRE." from={S('nobat') + 0.05} to={S('next')} y={0.28} size={110} accent={['battery', 'wire']} />
      <Pill text="NEXT: TRAIN WHEELS" from={S('next') + 0.1} y={0.3} size={52} color="#ffffff" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: 0.5, name: 'pop', vol: 0.45}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('dark') + 0.1, name: 'pop', vol: 0.4}, {at: wordT(tl, 'patented'), name: 'stamp', vol: 0.6});
  out.push({at: S('cat') + 0.3, name: 'ding', vol: 0.35}, {at: S('glass') + 0.15, name: 'pop', vol: 0.45}, {at: S('glass') + 1.2, name: 'blip', vol: 0.35});
  for (let k = 0; k < 5; k++) out.push({at: S('dirty') + 0.1 + k * 0.2, name: 'tick', vol: 0.25});
  out.push({at: S('sink') + 0.1, name: 'pop', vol: 0.4}, {at: S('sink') + sinkTc(tl), name: 'thud', vol: 0.6});
  out.push({at: S('wash') + 0.1, name: 'pop', vol: 0.4}, {at: S('wash') + washTc(tl), name: 'thud', vol: 0.55}, {at: wordT(tl, 'rainwater'), name: 'pop', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('wash') + washTc(tl) + k * 0.12, name: 'blip', vol: 0.2});
  out.push({at: S('spring') + 0.4, name: 'ding', vol: 0.5}, {at: S('spring') + 0.5, name: 'pop', vol: 0.5});
  out.push({at: S('car') + (CAR_STUD_X - 300) / 220, name: 'thud', vol: 0.55});
  out.push({at: S('nobat') - 0.5, name: 'riser', vol: 0.3}, {at: S('nobat') + 0.05, name: 'impact', vol: 0.55}, {at: wordT(tl, 'wire') - 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('next') + 0.1, name: 'pop', vol: 0.4});
  return out;
};

export const catseye: EpisodeModule = {Visual, sfx};
