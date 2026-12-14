import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeIn, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, Sign, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const DAY = {top: '#6ec3f5', bottom: '#d6f0ff', ground: '#3f8fc4', hills: '#9bb5a0'};
const GOLD = '#f2c14e';

/** Vasa warship, side view. Origin = centre of the waterline. */
const Ship: React.FC<{x: number; y: number; s?: number; tilt?: number; sink?: number; open?: boolean; t: number; flag?: boolean}> = ({x, y, s = 1, tilt = 0, sink = 0, open = false, t, flag = true}) => (
  <g transform={`translate(${x},${y + sink}) rotate(${tilt}) scale(${s})`}>
    {[-190, 30, 235].map((mx, i) => {
      const top = -820 + i * 40;
      return <g key={mx}>
        <line x1={mx} y1={-170} x2={mx} y2={top} stroke="#5a3a1c" strokeWidth={18} strokeLinecap="round" />
        <path d={`M${mx - 120},${top + 60} Q${mx},${top + 110 + Math.sin(t * 2 + i) * 14} ${mx + 120},${top + 60} L${mx + 120},${top + 250} Q${mx},${top + 290} ${mx - 120},${top + 250} Z`} fill="#fbf3dc" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M${mx - 100},${top + 330} Q${mx},${top + 360} ${mx + 100},${top + 330} L${mx + 100},${top + 470} Q${mx},${top + 500} ${mx - 100},${top + 470} Z`} fill="#fbf3dc" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {flag && <path d={`M${mx},${top} l${70 + Math.sin(t * 6 + i) * 8},14 l-70,14 Z`} fill="#2a64c4" stroke={INK} strokeWidth={4} />}
      </g>;
    })}
    <path d="M-350,-190 L360,-190 L395,-330 L330,-330 L300,-230 L-350,-230 Z" fill="#6e4524" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-370,-190 L370,-190 L320,0 Q0,50 -320,0 Z" fill="#8a5a2b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-370,-190 L370,-190 L365,-160 L-365,-160 Z" fill={GOLD} stroke={INK} strokeWidth={5} />
    {[-120, -55].map((py, row) => [-270, -180, -90, 0, 90, 180, 270].map((px) => {
      const o = open || row === 0;
      return <g key={px + '_' + py}>
        <rect x={px - 24} y={py - 24} width={48} height={44} rx={5} fill={o ? INK : '#7a4c22'} stroke={INK} strokeWidth={4} />
        {o && open && <rect x={px - 10} y={py - 12} width={46} height={18} rx={6} fill="#3d3f45" stroke={INK} strokeWidth={3} />}
      </g>;
    }))}
    <path d="M330,-330 q40,-10 50,20 l-20,30 z" fill={GOLD} stroke={INK} strokeWidth={4} />
    <circle cx={-390} cy={-170} r={14} fill={GOLD} stroke={INK} strokeWidth={4} />
  </g>
);

const Sea: React.FC<{t: number; y: number; c?: string; alpha?: number}> = ({t, y, c = '#2f86c9', alpha = 0.92}) => {
  const pts: string[] = [];
  for (let i = 0; i <= 27; i++) pts.push(`${i * 40},${y + Math.sin(i * 0.7 + t * 2.5) * 14}`);
  return <g><path d={`M0,${y + 40} L${pts.join(' L')} L1080,1920 L0,1920 Z`} fill={c} opacity={alpha} />
    <path d={`M${pts.join(' L')}`} fill="none" stroke="white" strokeWidth={6} opacity={0.5} /></g>;
};

const Dock: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-20} y={-30} width={300} height={30} fill="#8a6a40" stroke={INK} strokeWidth={5} />
    {[0, 90, 180, 270].map((p) => <rect key={p} x={p - 10} y={0} width={22} height={150} fill="#5a3a1c" stroke={INK} strokeWidth={4} />)}
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${60 + i * 110},-30)`}><rect x={-40} y={-110} width={80} height={110} fill={['#e8a05a', '#d9c07a', '#c06a4a'][i]} stroke={INK} strokeWidth={5} /><path d="M-50,-110 L0,-165 L50,-110 Z" fill="#8a3b2e" stroke={INK} strokeWidth={5} strokeLinejoin="round" /></g>)}
  </g>
);

const Cannon: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-120} y={-40} width={230} height={50} rx={22} fill="#3d3f45" stroke={INK} strokeWidth={SW} />
    <circle cx={-110} cy={0} r={40} fill="#2c2d33" stroke={INK} strokeWidth={SW} />
    <circle cx={-20} cy={50} r={36} fill="#8a5a2b" stroke={INK} strokeWidth={SW} />
    <circle cx={80} cy={50} r={36} fill="#8a5a2b" stroke={INK} strokeWidth={SW} />
  </g>
);

const Bubbles: React.FC<{t: number; x0: number; x1: number; y: number}> = ({t, x0, x1, y}) => <g>{Array.from({length: 10}, (_, i) => {
  const k = (t * 0.5 + i * 0.1) % 1; return <circle key={i} cx={x0 + ((x1 - x0) * ((i * 37) % 10)) / 10 + Math.sin(t * 3 + i) * 12} cy={y - k * 700} r={10 + (i % 3) * 6} fill="white" opacity={0.5 * (1 - k)} />;
})}</g>;

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1450} sun />
    <Ship x={540} y={1500} s={1.2} tilt={Math.sin(t * 1.5) * 1.5} t={t} />
    <Sea t={t} y={1480} /><Vignette /></Frame>, zoom: 0.08},
  top: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1450} sun={false} />
    <Ship x={540} y={1500} s={1.2} tilt={Math.sin(t * 3) * 3 + 3} t={t} open />
    <Sea t={t} y={1480} /><Vignette /></Frame>, zoom: 0.07},
  king: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f7e4b0" c2="#d9a05a" />
    <Bean x={300} y={1600} s={1.6} t={t} mood="smug" pose="point" body="#7a2a8a" hair="bun" hairColor="#c9a227" />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.3)) * 500})`}><Cannon x={780} y={1320} s={1.3} /><Cannon x={780} y={1500} s={1.3} /></g>
    <g transform={`translate(700,1000) scale(${pop(fr(t), 0.15)})`}><Sign x={0} y={0} text="MORE GUNS!" bg="#7a2a8a" fg="white" /></g>
    <Vignette /></Frame>, zoom: 0.07},
  ballast: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1450} sun={false} />
    <Ship x={540} y={1500} s={1.2} tilt={Math.sin(t * 2.2) * 4 + 4} t={t} open />
    {[0, 1, 2].map((i) => <ellipse key={i} cx={470 + i * 50} cy={1590 - (i % 2) * 14} rx={32} ry={22} fill="#8d8f96" stroke={INK} strokeWidth={5} />)}
    <Sea t={t} y={1480} alpha={0.55} /><Vignette /></Frame>, zoom: 0.07},
  ports: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1450} sun={false} />
    <Ship x={500} y={1560} s={1.5} tilt={Math.sin(t * 2) * 2 + 2} t={t} open />
    <Sea t={t} y={1500} /><Vignette /></Frame>, zoom: 0.06},
  gust: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#6b7f99" bottom="#c4d0dc" ground="#2c6a9e" hills="#7b8a8a" horizon={1450} sun={false} />
    {Array.from({length: 8}, (_, i) => { const x = (((i * 190 - t * 2400) % 1500) + 1500) % 1500 - 200; return <line key={i} x1={x} y1={500 + i * 120} x2={x + 240} y2={500 + i * 120} stroke="white" strokeWidth={9} strokeLinecap="round" opacity={0.7} />; })}
    <Ship x={480} y={1540} s={1.1} tilt={clamp(t / 0.8) * 16} t={t} open />
    <Sea t={t * 2} y={1500} /><Vignette /></Frame>, zoom: 0.06},
  water: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#6b7f99" bottom="#c4d0dc" ground="#2c6a9e" hills="#7b8a8a" horizon={1450} sun={false} />
    <Ship x={500} y={1480} s={1.5} tilt={20 + Math.sin(t * 5) * 2} sink={clamp(t / 2) * 60} t={t} open />
    {[0, 1, 2, 3, 4].map((i) => { const k = (t * 1.6 + i * 0.2) % 1; return <path key={i} d={`M${240 + i * 110},${1420 + i * 22} q${50 * k},${60 * k} ${70 * k},${180 * k}`} stroke="#4aa3e0" strokeWidth={16} fill="none" strokeLinecap="round" />; })}
    <Sea t={t * 2} y={1530} /><Vignette /></Frame>, zoom: 0.07},
  knew: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e9d3a2" c2="#8a6a40" />
    <Bean x={540} y={1750} s={1.9} t={t} mood="worried" pose="shrug" hair="army" body="#55632c" tie="#a33" />
    <g transform={`translate(540,560) scale(${pop(fr(t), 0.25)})`}><Sign x={0} y={0} text="THEY KNEW" bg="#E3262B" fg="white" /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.09},
  test: {C: ({t}) => {
    const rot = Math.sin(t * 4) * 6;
    return <Frame><Defs /><PlainBG c1="#f6e7bd" c2="#c9985a" />
      <g transform={`translate(540,1500) rotate(${rot})`}>
        <rect x={-460} y={-30} width={920} height={60} rx={12} fill="#8a5a2b" stroke={INK} strokeWidth={SW} />
        {[0, 1, 2, 3, 4].map((i) => <Bean key={i} x={-340 + i * 170 + Math.sin(t * 4 + i) * 40} y={-30} s={0.62} t={t} mood="worried" pose="run" body={['#2f6fd6', '#d65a2f', '#3f8f4a', '#8a5aa8', '#c9a227'][i]} seed={i} flip={Math.cos(t * 4) < 0} />)}
      </g><Vignette /></Frame>;
  }, zoom: 0.07},
  run: {C: ({t}) => {
    const rot = Math.sin(t * 3.2) * 12;
    return <Frame><Defs /><PlainBG c1="#f6e7bd" c2="#c9985a" />
      <g transform={`translate(540,1560) rotate(${rot})`}><rect x={-460} y={-30} width={920} height={60} rx={12} fill="#8a5a2b" stroke={INK} strokeWidth={SW} />
        {[0, 1, 2].map((i) => <Bean key={i} x={-260 + i * 260} y={-30} s={0.62} t={t} mood="scream" pose="armsUp" body={['#2f6fd6', '#d65a2f', '#3f8f4a'][i]} seed={i} />)}</g>
      <Bean x={170} y={1000} s={0.9} t={t} mood="shock" pose="point" hair="army" body="#55632c" tie="#a33" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.07},
  anyway: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1450} sun />
    <Ship x={720} y={1500} s={0.95} tilt={Math.sin(t * 2) * 2} t={t} />
    <Sea t={t} y={1480} />
    <Bean x={250} y={1850} s={1.5} t={t} mood="smug" pose="wave" body="#7a2a8a" hair="bun" hairColor="#c9a227" />
    <Vignette /></Frame>, zoom: 0.07},
  sank: {C: ({t, d}) => {
    const p = clamp(t / (d * 0.9));
    return <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1350} sun />
      <Dock x={40} y={1420} />
      <Ship x={760} y={1470} s={1.0} tilt={20 + p * 60} sink={easeIn(p) * 520} t={t} open flag={false} />
      <Sea t={t} y={1440} />
      <Bubbles t={t} x0={560} x1={900} y={1700} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.04},
  mud: {C: ({t}) => <Frame><Defs /><PlainBG c1="#2b6f8f" c2="#0c2a40" />
    <Bubbles t={t} x0={100} x1={980} y={1500} />
    <path d="M0,1560 Q270,1500 540,1560 T1080,1540 L1080,1920 L0,1920 Z" fill="#5a4a3a" stroke={INK} strokeWidth={SW} />
    <Ship x={540} y={1600} s={1.15} t={t} flag={false} />
    <path d="M0,1560 Q270,1500 540,1560 T1080,1540 L1080,1920 L0,1920 Z" fill="#5a4a3a" opacity={0.0} />
    <Vignette /></Frame>, zoom: 0.06},
  lift: {C: ({t, d}) => {
    const p = easeOut(clamp(t / (d * 0.85)));
    return <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1420} sun />
      <Ship x={540} y={1760 - p * 260} s={1.1} t={t} flag={false} />
      {[-1, 1].map((k) => <g key={k}><rect x={540 + k * 430 - 70} y={1640} width={140} height={90} rx={14} fill="#c9a227" stroke={INK} strokeWidth={SW} /><line x1={540 + k * 430} y1={1640} x2={540 + k * 200} y2={1760 - p * 260 - 100} stroke={INK} strokeWidth={8} /></g>)}
      <Sea t={t} y={1620} /><Vignette /></Frame>;
  }, tr: 'fade', zoom: 0.05},
  spray: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d8e4ee" c2="#6e8aa0" />
    <rect x={0} y={1750} width={1080} height={170} fill="#59646e" />
    <Ship x={540} y={1760} s={1.15} t={t} flag={false} />
    <rect x={80} y={330} width={920} height={30} rx={10} fill="#6b6f75" stroke={INK} strokeWidth={SW} />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i}><rect x={130 + i * 130} y={350} width={30} height={30} fill="#3d3f45" />{[0, 1, 2].map((k) => { const q = (t * 1.5 + k * 0.33 + i * 0.13) % 1; return <ellipse key={k} cx={145 + i * 130 + (k - 1) * 22 * q} cy={390 + q * 950} rx={7} ry={14} fill="#bfe6ff" stroke="#4aa3e0" strokeWidth={2} />; })}</g>)}
    <Vignette /></Frame>, zoom: 0.05},
  museum: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#a77a3e" rays t={t} />
    <rect x={0} y={1740} width={1080} height={180} fill="#6d4c2a" />
    <Ship x={540} y={1760} s={1.2} t={t} />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.06},
  failed: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <rect x={0} y={1740} width={1080} height={180} fill="#6d4c2a" />
    <Ship x={540} y={1760} s={1.2} t={t} />
    <Vignette /></Frame>, zoom: 0.08},
  end: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1450} sun />
    <Ship x={540} y={1500} s={1.2} tilt={Math.sin(t * 1.5) * 1.5} t={t} />
    <Sea t={t} y={1480} /><Vignette /></Frame>, zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Sweden's mightiest warship" to={S('top')} color="#1d1d22" />
      <BigText text="1" from={0.05} to={S('ports')} y={0.28} size={230} />
      <Pill text="TOP-HEAVY" from={S('top') + 0.1} to={S('king')} y={0.38} />
      <Pill text="BALLAST" from={wordT(tl, 'ballast', S('king'))} to={S('ports')} y={0.38} />
      <BigText text="2" from={S('ports')} to={S('knew')} y={0.28} size={230} />
      <Pill text="GUN PORTS OPEN" from={S('ports') + 0.3} to={S('gust')} y={0.37} />
      <Pill text="GUST OF WIND" from={S('gust') + 0.2} to={S('water')} y={0.37} />
      <Icon kind="warn" from={S('water') + 0.1} to={S('knew')} x={0.14} y={0.42} size={200} />
      <BigText text="3" from={S('knew')} to={S('sank')} y={0.28} size={230} />
      <Counter toVal={30} suffix=" MEN" from={S('test') + 0.1} to={S('run')} dur={0.8} y={0.4} size={100} />
      <KineticTitle text="ALMOST CAPSIZED" from={wordT(tl, 'capsized', S('run')) - 0.3} to={S('anyway')} y={0.37} size={100} accent={['capsized']} />
      <BigText text="1,300 M" sub="FROM THE DOCK" from={S('sank') + 0.1} to={S('mud')} y={0.3} size={140} />
      <DrawArrow d="M250,1250 C400,1150 560,1180 700,1280" from={S('sank') + 0.3} dur={0.7} to={S('mud')} />
      <Pill text="COLD BALTIC MUD" from={S('mud') + 0.1} to={S('lift')} y={0.34} />
      <Counter toVal={333} suffix=" YEARS" from={S('lift') + 0.1} to={S('spray')} dur={1.6} y={0.3} size={130} />
      <StarBurst at={wordT(tl, 'intact', S('lift'))} y={0.55} />
      <Counter toVal={17} suffix=" YEARS OF SPRAY" from={S('spray') + 0.2} to={S('museum')} dur={1.2} y={0.37} size={90} />
      <Pill text="BEST PRESERVED SHIP" from={S('museum') + 0.3} to={S('failed')} y={0.33} size={50} />
      <Burst at={S('failed') + 0.05} y={0.55} r={380} />
      <KineticTitle text="THE FAILURE SURVIVED" from={S('failed') + 0.2} to={S('end')} y={0.33} size={96} accent={['survived']} />
      <BigText text="3 + 1" from={S('end') + 0.2} y={0.28} size={200} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('top') + 0.1, name: 'pop', vol: 0.5}, {at: S('king') + 0.3, name: 'thud', vol: 0.55}, {at: S('ports'), name: 'impact', vol: 0.5});
  out.push({at: S('gust') + 0.1, name: 'riser', vol: 0.3}, {at: S('water') + 0.1, name: 'pop', vol: 0.5}, {at: S('knew'), name: 'impact', vol: 0.55});
  for (let k = 0; k < 6; k++) out.push({at: S('test') + 0.1 + k * 0.13, name: 'tick', vol: 0.25});
  out.push({at: S('run') + 0.2, name: 'stamp', vol: 0.5}, {at: S('sank') + 0.1, name: 'impact', vol: 0.6}, {at: S('sank') + 0.6, name: 'thud', vol: 0.6});
  out.push({at: S('mud') + 0.1, name: 'pop', vol: 0.4});
  for (let k = 0; k < 10; k++) out.push({at: S('lift') + 0.1 + k * 0.15, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'intact', S('lift')), name: 'ding', vol: 0.45}, {at: S('spray') + 0.2, name: 'pop', vol: 0.4});
  out.push({at: S('failed') - 0.8, name: 'riser', vol: 0.4}, {at: S('failed') + 0.05, name: 'impact', vol: 0.7}, {at: S('end') + 0.2, name: 'ding', vol: 0.4});
  return out;
};

export const vasa: EpisodeModule = {Visual, sfx};
