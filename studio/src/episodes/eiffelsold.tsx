import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeIn, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, BeanProps, Defs, Frame, INK, Label, Paper, PlainBG, RoomBG, SkyBG, Sign, StreetBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const DUSK = {top: '#f59a6c', bottom: '#ffe0b0', ground: '#a8957c', hills: '#c79a76'};
const LUSTIG = {hair: 'short' as const, hairColor: '#3a2a1e', body: '#2b2f45', tie: '#c0392b'};
const POISSON = {hair: 'bald' as const, body: '#8a6440', tie: '#2f6b3a'};
const DEALER_COLORS = ['#5b7fa8', '#8a5a7a', '#6f8a4a', '#a8743a', '#4a6a6a', '#9a4a4a'];
const DEALER_HAIR = ['cap', 'short', 'bald', 'cap', 'spiky', 'short'] as const;

/* ---------- props ---------- */
const OUT = 'M-300,0 L-200,-280 L-115,-560 L-26,-1000 L26,-1000 L115,-560 L200,-280 L300,0 L190,0 Q0,-250 -190,0 Z';
/** Eiffel Tower, origin at the base, ~1090 px tall at s=1. */
const Tower: React.FC<{x: number; y: number; s?: number; glow?: boolean; color?: string}> = ({x, y, s = 1, glow, color = '#9a6b45'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <defs><pattern id="lat" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0,0 L44,44 M44,0 L0,44" stroke="#3d2a1c" strokeWidth="5" /></pattern></defs>
    {glow && <g><defs><radialGradient id="tglow"><stop offset="0" stopColor="#fff3b0" stopOpacity="0.55" /><stop offset="1" stopColor="#fff3b0" stopOpacity="0" /></radialGradient></defs><ellipse cx={0} cy={-560} rx={560} ry={760} fill="url(#tglow)" /></g>}
    <path d={OUT} fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d={OUT} fill="url(#lat)" opacity={0.5} />
    <path d={OUT} fill="none" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-240} y={-300} width={480} height={38} rx={6} fill="#7a5233" stroke={INK} strokeWidth={SW} />
    <rect x={-145} y={-580} width={290} height={32} rx={6} fill="#7a5233" stroke={INK} strokeWidth={SW} />
    <rect x={-36} y={-1034} width={72} height={44} rx={6} fill="#7a5233" stroke={INK} strokeWidth={SW} />
    <line x1={0} y1={-1034} x2={0} y2={-1100} stroke={INK} strokeWidth={10} strokeLinecap="round" />
  </g>
);

/** Victor Lustig: navy suit, red tie, moustache (moustache follows the Bean's bob). */
const Lustig: React.FC<Omit<BeanProps, 'hair' | 'body' | 'tie'>> = (p) => {
  const {x, y, s = 1, t, pose = 'idle', mood = 'neutral', seed = 0, flip} = p;
  let bob = Math.sin(t * 3 + seed) * 4, rot = 0;
  if (pose === 'walk' || pose === 'run') { const k = pose === 'run' ? 2 : 1; bob = -Math.abs(Math.sin(t * 8 * k + seed)) * 8 * k; rot = pose === 'run' ? 8 : 0; }
  if (pose === 'armsUp') bob += Math.abs(Math.sin(t * 6 + seed)) * -8;
  if (mood === 'scream' || mood === 'shock') bob += Math.sin(t * 40) * 2;
  return <g>
    <Bean {...p} {...LUSTIG} />
    {pose !== 'dance' && <g transform={`translate(${x},${y + bob * s}) scale(${flip ? -s : s},${s}) translate(0,-440) rotate(${rot},0,300)`}>
      <path d="M-52,-20 Q-30,-46 0,-30 Q30,-46 52,-20 Q28,-28 0,-20 Q-28,-28 -52,-20 Z" fill="#3a2a1e" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>}
  </g>;
};

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number}> = ({t, at, x, y, text, color = '#E3262B', rot = -12, size = 120}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const sc = 2.4 - 1.4 * easeOut(p);
  const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${sc})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.88} stroke={color} strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color={color} />
  </g>;
};

const Cash: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-80} y={-40} width={160} height={80} rx={8} fill="#7cc47a" stroke={INK} strokeWidth={6} />
    <rect x={-80} y={-28} width={160} height={10} fill="#5aa058" />
    <rect x={-18} y={-40} width={36} height={80} fill="#f2e6b8" stroke={INK} strokeWidth={4} />
    <circle cx={-50} cy={8} r={12} fill="#5aa058" /><circle cx={50} cy={8} r={12} fill="#5aa058" />
  </g>
);

const Bag: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-70,-60 Q-110,40 -60,70 L60,70 Q110,40 70,-60 Q40,-80 0,-80 Q-40,-80 -70,-60 Z" fill="#c9a46a" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-30,-82 L-45,-115 L45,-115 L30,-82 Z" fill="#b8915a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-40} y={-92} width={80} height={16} rx={6} fill="#ffc83d" stroke={INK} strokeWidth={5} />
    <circle cx={0} cy={10} r={30} fill="#ffc83d" stroke={INK} strokeWidth={6} /><circle cx={0} cy={10} r={14} fill="none" stroke={INK} strokeWidth={5} />
  </g>
);

const Hotel: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-470} y={-880} width={940} height={60} fill="#d8c6a3" stroke={INK} strokeWidth={SW} />
    <rect x={-450} y={-820} width={900} height={820} fill="#efe2c8" stroke={INK} strokeWidth={SW} />
    {Array.from({length: 6}, (_, i) => <rect key={i} x={-395 + i * 150} y={-660} width={40} height={560} fill="#fbf6ea" stroke={INK} strokeWidth={5} />)}
    {Array.from({length: 5}, (_, i) => <rect key={'w' + i} x={-330 + i * 150} y={-620} width={70} height={110} rx={30} fill="#ffd76a" stroke={INK} strokeWidth={5} />)}
    <rect x={-450} y={-110} width={900} height={110} fill="#d8c6a3" stroke={INK} strokeWidth={SW} />
    <path d="M-80,0 L-80,-260 Q0,-340 80,-260 L80,0 Z" fill="#6b3f2a" stroke={INK} strokeWidth={SW} />
    <rect x={-350} y={-800} width={700} height={100} rx={10} fill={INK} stroke="#ffc83d" strokeWidth={6} />
    <Label x={0} y={-732} text="HÔTEL DE CRILLON" size={56} color="#ffc83d" />
  </g>
);

const Board: React.FC<{x: number; y: number; t: number; cross: number}> = ({x, y, t, cross}) => (
  <g transform={`translate(${x},${y})`}>
    <line x1={-150} y1={250} x2={-200} y2={520} stroke="#6b4a2a" strokeWidth={16} strokeLinecap="round" />
    <line x1={150} y1={250} x2={200} y2={520} stroke="#6b4a2a" strokeWidth={16} strokeLinecap="round" />
    <rect x={-240} y={-320} width={480} height={580} rx={12} fill="#fffdf6" stroke={INK} strokeWidth={SW} />
    <Tower x={0} y={200} s={0.42} />
    {cross > 0 && <g stroke="#E3262B" strokeWidth={26} strokeLinecap="round">
      <line x1={-170} y1={-250} x2={-170 + 340 * clamp(cross * 2)} y2={-250 + 420 * clamp(cross * 2)} />
      {cross > 0.5 && <line x1={170} y1={-250} x2={170 - 340 * clamp(cross * 2 - 1)} y2={-250 + 420 * clamp(cross * 2 - 1)} />}
    </g>}
  </g>
);

const Beams: React.FC<{x: number; y: number; n: number}> = ({x, y, n}) => (
  <g transform={`translate(${x},${y})`}>
    {Array.from({length: n}, (_, i) => {
      const row = Math.floor(i / 4), col = i % 4; const bx = -330 + col * 180 + (row % 2) * 70, by = -row * 70;
      return <g key={i} transform={`translate(${bx},${by}) rotate(${((i * 37) % 9) - 4})`}>
        <rect x={0} y={-60} width={240} height={60} rx={6} fill="#7d6a5a" stroke={INK} strokeWidth={6} />
        <rect x={0} y={-40} width={240} height={20} fill="#5d4c40" />
      </g>;
    })}
  </g>
);

const Gavel: React.FC<{x: number; y: number; a: number}> = ({x, y, a}) => (
  <g transform={`translate(${x},${y}) rotate(${a})`}>
    <rect x={-14} y={-20} width={28} height={300} rx={12} fill="#8a5a33" stroke={INK} strokeWidth={6} />
    <rect x={-110} y={-90} width={220} height={90} rx={18} fill="#6b3f22" stroke={INK} strokeWidth={SW} />
    <rect x={-120} y={-90} width={30} height={90} rx={8} fill="#c9a46a" stroke={INK} strokeWidth={5} />
    <rect x={90} y={-90} width={30} height={90} rx={8} fill="#c9a46a" stroke={INK} strokeWidth={5} />
  </g>
);

const Desk: React.FC<{y: number; plaque?: string}> = ({y, plaque}) => (
  <g>
    <rect x={120} y={y} width={840} height={60} rx={10} fill="#8a5a33" stroke={INK} strokeWidth={SW} />
    <rect x={160} y={y + 60} width={760} height={400} fill="#6b4226" stroke={INK} strokeWidth={SW} />
    {plaque && <g><path d={`M300,${y} L330,${y - 70} L750,${y - 70} L780,${y} Z`} fill="#d9b25a" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><Label x={540} y={y - 20} text={plaque} size={40} /></g>}
  </g>
);

const Ship: React.FC<{x: number; y: number; t: number; s?: number}> = ({x, y, t, s = 1}) => (
  <g transform={`translate(${x},${y + Math.sin(t * 2) * 8}) rotate(${Math.sin(t * 1.6) * 1.5}) scale(${s})`}>
    {[0, 1].map((i) => { const k = (t * 0.7 + i * 0.5) % 1; return <circle key={i} cx={-60 + i * 170 + k * 40} cy={-420 - k * 200} r={40 + k * 50} fill="#777" opacity={0.5 * (1 - k)} />; })}
    <rect x={-120} y={-400} width={80} height={170} fill="#E3262B" stroke={INK} strokeWidth={SW} /><rect x={-120} y={-400} width={80} height={36} fill={INK} />
    <rect x={50} y={-400} width={80} height={170} fill="#E3262B" stroke={INK} strokeWidth={SW} /><rect x={50} y={-400} width={80} height={36} fill={INK} />
    <rect x={-260} y={-240} width={480} height={110} rx={8} fill="#f5f0e6" stroke={INK} strokeWidth={SW} />
    {Array.from({length: 6}, (_, i) => <circle key={i} cx={-210 + i * 76} cy={-185} r={18} fill="#2b3f5c" stroke={INK} strokeWidth={4} />)}
    <path d="M-440,-130 L420,-130 L330,40 L-360,40 Z" fill="#1f2a44" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-420} y={-110} width={820} height={18} fill="#E3262B" />
  </g>
);

const Sea: React.FC<{t: number; y: number}> = ({t, y}) => (
  <g>
    <rect y={y} width={1080} height={1920 - y} fill="#2f7fc1" />
    {Array.from({length: 14}, (_, i) => { const x = ((i * 157 - t * 120) % 1240 + 1240) % 1240 - 80; return <path key={i} d={`M${x},${y + 60 + (i % 4) * 110} q30,-20 60,0 t60,0`} stroke="#bfe3ff" strokeWidth={8} fill="none" strokeLinecap="round" />; })}
  </g>
);

/* ---------- shots ---------- */
const shots = (tl: Timeline): Record<string, ShotDef> => {
  const S = (id: string) => shotOf(tl, id).s;
  const rel = (w: string, id: string) => wordT(tl, w, S(id)) - S(id);
  return {
    hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} sun={false} />
      <Tower x={690} y={1560} s={1.1} />
      <g transform={`translate(690,${1000 + Math.sin(t * 3) * 10}) rotate(${Math.sin(t * 2) * 4})`}><line x1={-120} y1={-140} x2={-90} y2={-70} stroke={INK} strokeWidth={6} /><line x1={120} y1={-140} x2={90} y2={-70} stroke={INK} strokeWidth={6} /><Sign x={0} y={0} s={0.8} text="FOR SALE" bg="#ffc83d" w={480} /></g>
      <Lustig x={250} y={1740} s={1.25} t={t} mood="smug" pose="point" />
      <Vignette /></Frame>, zoom: 0.08},
    twice: {C: ({t}) => <Frame><Defs /><SkyBG t={t + 2} {...DUSK} sun={false} />
      <Tower x={690} y={1560} s={1.1} />
      <g transform={`translate(690,1000)`}><Sign x={0} y={0} s={0.8} text="SOLD" bg="#E3262B" fg="white" w={480} /></g>
      <Lustig x={250} y={1740} s={1.25} t={t} mood="happy" pose="armsUp" />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
    news: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old />
      <Tower x={540} y={1350} s={0.75} color="#8a6a50" />
      <Lustig x={230} y={1660} s={1.0} t={t} mood="neutral" pose="walk" />
      <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
    lustig: {C: ({t}) => {
      const fort = rel('fortune', 'lustig');
      return <Frame><Defs /><RoomBG window frame={false} />
        <Lustig x={540} y={1670} s={1.6} t={t} mood={t > fort ? 'smug' : 'neutral'} pose="hold" />
        <g transform={`translate(540,${1270 + Math.sin(t * 2) * 6})`}><Paper x={0} y={0} s={0.78} title="PARIS NEWS" sub="TOWER COSTS A FORTUNE" rot={0} lines={4} /></g>
        <Vignette /></Frame>;
    }, tr: 'cut', zoom: 0.07},
    fake: {C: ({t}) => {
      const fk = rel('fake', 'fake');
      return <Frame><Defs /><RoomBG night frame={false} />
        <Paper x={540} y={960} s={1.15} title="MINISTRY" sub="OFFICIAL LETTER" rot={-3} lines={5} />
        <Stamp t={t} at={fk} x={560} y={1050} text="FAKE" size={150} />
        <Lustig x={200} y={1900} s={0.85} t={t} mood="smug" pose="idle" />
        <Vignette /></Frame>;
    }, tr: 'whip', zoom: 0.06},
    ministry: {C: ({t}) => <Frame><Defs /><RoomBG window={false} wall="#d9e3ef" floor="#7a5a3a" frame={false} />
      <Lustig x={540} y={1600} s={1.4} t={t} mood="smug" pose="salute" />
      <Desk y={1590} plaque="DEPUTY DIRECTOR" />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
    dealers: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1250} />
      {DEALER_COLORS.map((c, i) => {
        const at = 0.1 + i * 0.12; if (t < at) return null;
        const row = i < 3 ? 0 : 1; const x = 220 + (i % 3) * 320 + row * 0; const y = row ? 1860 : 1440;
        return <g key={i} transform={`translate(${x},${y}) scale(${pop(fr(t), at)}) translate(${-x},${-y})`}><Bean x={x} y={y} s={row ? 0.78 : 0.62} t={t} seed={i} mood={i % 2 ? 'happy' : 'neutral'} pose="idle" hair={DEALER_HAIR[i]} body={c} hairColor="#4a3020" /></g>;
      })}
      <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
    hotel: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#283a6e" bottom="#e98a6a" ground="#8e8478" hills="#5a5068" sun={false} clouds={false} />
      <Hotel x={540} y={1270} s={0.8} />
      {[0, 1, 2].map((i) => <Bean key={i} x={340 + i * 200 + t * 30} y={1820} s={0.55} t={t} seed={i} pose="walk" hair={DEALER_HAIR[i]} body={DEALER_COLORS[i]} />)}
      <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
    pitch: {C: ({t, d}) => <Frame><Defs /><RoomBG window={false} wall="#e8d3b0" frame={false} />
      <Board x={720} y={980} t={t} cross={clamp((t - d * 0.35) / 0.5)} />
      <Lustig x={260} y={1760} s={1.2} t={t} mood="smug" pose="point" />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
    tons: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t} {...DUSK} sun={false} />
      <Tower x={540} y={1150} s={0.55} color="#8a6a50" />
      <g transform="translate(540,1860) scale(1.25) translate(-540,-1860)"><Beams x={560} y={1860} n={Math.floor(clamp(t / (d * 0.8)) * 20)} /></g>
      <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
    bidder: {C: ({t}) => {
      const slam = 0.55; const a = t < slam ? -40 + 25 * Math.sin(t * 6) : -40 + 60 * easeIn(clamp((t - slam) / 0.12));
      return <Frame><Defs /><PlainBG c1="#ffe9b0" c2="#e0954a" rays t={t} />
        <Gavel x={540} y={1000} a={a} />
        <rect x={340} y={1060} width={400} height={50} rx={12} fill="#6b3f22" stroke={INK} strokeWidth={SW} />
        {t > slam && <Burst at={slam} x={0.5} y={0.54} />}
        {[0, 1, 2, 3].map((i) => <Bean key={i} x={160 + i * 255} y={1880} s={0.6} t={t} seed={i} mood="happy" pose="armsUp" hair={DEALER_HAIR[i]} body={DEALER_COLORS[i]} />)}
        <Vignette /></Frame>;
    }, tr: 'whip', zoom: 0.06},
    secret: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b3550" c2="#0f0d18" />
      <Lustig x={540} y={2120} s={2.1} t={t} mood="smug" pose="facepalm" />
      <Stamp t={t} at={0.25} x={540} y={640} text="TOP SECRET" size={100} rot={-8} />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.12},
    poisson: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} sun={false} />
      <Tower x={850} y={1320} s={0.6} color="#8a6a50" />
      <Bean x={460} y={1800} s={1.5} t={t} mood="happy" pose="armsUp" {...POISSON} />
      <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
    doubts: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d9e6f2" c2="#7f97b3" />
      <Bean x={540} y={1800} s={1.5} t={t} mood="worried" pose="shrug" {...POISSON} />
      <g transform={`translate(800,760) scale(${pop(fr(t), 0.1)}) rotate(${Math.sin(t * 5) * 8})`}><Label x={0} y={0} text="?" size={240} color="#E3262B" /></g>
      <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
    confess: {C: ({t}) => <Frame><Defs /><RoomBG window={false} wall="#e8d3b0" frame={false} />
      <Lustig x={290} y={1600} s={1.1} t={t} mood="sad" pose="shrug" />
      <Bean x={800} y={1600} s={1.1} t={t} mood="worried" pose="idle" flip {...POISSON} />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
    poor: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f2e6c9" c2="#b89a6a" />
      <Lustig x={540} y={1860} s={1.55} t={t} mood="sad" pose="shrug" />
      {[0, 1].map((i) => <g key={i} transform={`translate(${380 + i * 320},${1560 + Math.sin(t * 3 + i) * 10})`}><path d="M-60,-60 L60,-60 L50,60 L-50,60 Z" fill="#e8e0d0" stroke={INK} strokeWidth={6} /><Label x={0} y={20} text="0" size={60} color="#999" /></g>)}
      <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
    bribe: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
      <Bean x={540} y={2000} s={2.0} t={t} mood="happy" pose="idle" {...POISSON} />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
    paid: {C: ({t, d}) => <Frame><Defs /><RoomBG window={false} wall="#e8d3b0" frame={false} />
      <Bean x={250} y={1600} s={1.0} t={t} mood="happy" pose="hold" {...POISSON} />
      <Lustig x={830} y={1600} s={1.0} t={t} mood="happy" pose="armsUp" flip />
      {Array.from({length: 6}, (_, i) => {
        const k = clamp((t - 0.25 - i * 0.22) / 0.55); if (k <= 0 || k >= 1) return null;
        const x = 280 + k * 520, y = 960 - Math.sin(k * Math.PI) * 380;
        return <Cash key={i} x={x} y={y} s={0.9} rot={k * 360} />;
      })}
      {t > d * 0.55 && <Bag x={830} y={850} s={0.9 * pop(fr(t), d * 0.55)} />}
      <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
    fled: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 3} top="#6ec3f5" bottom="#d6f0ff" ground="#b5a283" hills="#8fb46a" sun={false} />
      <g transform="translate(830,1180)"><rect x={-12} y={-20} width={24} height={360} fill="#7a5233" stroke={INK} strokeWidth={5} /><path d="M-170,-150 L130,-150 L190,-90 L130,-30 L-170,-30 Z" fill="#ffc83d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><Label x={-10} y={-68} text="AUSTRIA" size={56} /></g>
      <Lustig x={220 + t * 160} y={1640} s={1.05} t={t} mood="happy" pose="run" />
      <Bag x={330 + t * 160} y={1420 + Math.sin(t * 16) * 10} s={0.9} />
      <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
    weird: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
      <Bean x={540} y={2150} s={2.3} t={t} mood="shock" pose="idle" {...POISSON} />
      <Vignette /></Frame>, tr: 'leak', zoom: 0.14},
    shame: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffd9d0" c2="#c27a7a" />
      <Sign x={540} y={600} text="POLICE" bg="#1f3a8a" fg="white" w={480} />
      <Bean x={540} y={1840} s={1.55} t={t} mood="sad" pose="facepalm" blush {...POISSON} />
      <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
    back: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old />
      <Tower x={760} y={1350} s={0.75} color="#8a6a50" />
      <Lustig x={160 + t * 150} y={1660} s={1.05} t={t} mood="smug" pose="walk" />
      <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
    again: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} sun={false} />
      <Tower x={760} y={1380} s={0.8} />
      <Lustig x={250} y={1680} s={1.1} t={t} mood="smug" pose="point" />
      {[3, 4, 5].map((i, k) => <Bean key={i} x={560 + k * 190} y={1880} s={0.55} t={t} seed={i} mood="happy" pose="idle" hair={DEALER_HAIR[i]} body={DEALER_COLORS[i]} />)}
      <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
    police: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old />
      <Bean x={1040 - t * 260} y={1660} s={1.0} t={t} mood="angry" pose="run" hair="pilot" body="#1f2a44" flip />
      <Lustig x={260} y={1620} s={1.1} t={t} mood="shock" pose="armsUp" />
      <g transform={`translate(260,${720 + Math.sin(t * 9) * 8}) scale(${pop(fr(t), 0.2)})`}><Label x={0} y={0} text="!" size={220} color="#E3262B" /></g>
      <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
    america: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 2} top="#5fb4f2" bottom="#e6f5ff" ground="#2f7fc1" hills="#2f7fc1" horizon={1250} sun={false} />
      <Sea t={t} y={1250} />
      <g transform={`translate(${t * 50},0)`}>
        <Lustig x={470} y={1030} s={0.42} t={t} mood="happy" pose="wave" />
        <Ship x={500} y={1300} t={t} s={1.0} />
      </g>
      <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
    end: {C: ({t}) => {
      const nt = rel('not', 'end');
      return <Frame><Defs /><SkyBG t={t} top="#1d2a5a" bottom="#f59a6c" ground="#5a5068" hills="#3a3550" sun={false} clouds={false} />
        <Tower x={540} y={1700} s={1.3} glow />
        <Stamp t={t} at={nt} x={540} y={1000} text="NOT FOR SALE" size={96} rot={-8} />
        <Vignette /></Frame>;
    }, tr: 'fade', zoom: 0.07},
  };
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const paid = S('paid');
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="He sold the Eiffel Tower… twice" to={S('news')} color="#1d1d22" />
      <KineticTitle text="SOLD TWICE!" accent={['twice']} from={S('twice')} to={S('news')} y={0.3} size={130} />
      <Burst at={S('twice') + 0.05} y={0.3} r={320} />
      <BigText text="1925" from={S('news') + 0.05} to={S('lustig')} y={0.3} size={170} />
      <Pill text="VICTOR LUSTIG" from={wordT(tl, 'victor', S('lustig')) - 0.1} to={S('fake')} y={0.3} color="#ffffff" />
      <Pill text="MINISTRY OF POSTS & TELEGRAPHS" from={S('ministry') + 0.05} to={S('dealers')} y={0.3} size={40} />
      <BigText text="6 SCRAP DEALERS" from={wordT(tl, 'six', S('dealers')) - 0.05} to={S('hotel')} y={0.3} size={100} />
      <Pill text="SECRET MEETING" from={S('hotel') + 0.1} to={S('pitch')} y={0.28} color="#ffffff" />
      <Pill text="TEARING IT DOWN" from={S('pitch') + 0.4} to={S('tons')} y={0.28} />
      <BigText text="7,000 TONS" sub="OF IRON" from={S('tons') + 0.05} to={S('bidder')} y={0.3} size={140} />
      <Pill text="HIGHEST BIDDER" from={S('bidder') + 0.05} to={S('secret')} y={0.28} />
      <Pill text="ANDRÉ POISSON" from={S('poisson') + 0.1} to={S('doubts')} y={0.3} color="#ffffff" />
      <Pill text="NEEDS EXTRA CASH" from={S('poor') + 0.1} to={S('bribe')} y={0.3} />
      <KineticTitle text="A BRIBE?!" accent={['bribe']} from={S('bribe') + 0.02} to={wordT(tl, 'real', S('bribe'))} y={0.3} size={150} mode="pop" />
      <Icon kind="check" label="IT'S REAL!" from={wordT(tl, 'real', S('bribe')) - 0.05} to={S('paid')} y={0.3} size={240} />
      <DrawArrow d="M300,900 C430,520 680,520 800,840" from={paid + 0.15} dur={0.7} to={S('fled')} />
      <Icon kind="cross" from={S('shame') + 0.5} to={S('back')} y={0.312} size={280} />
      <BigText text="ATTEMPT #2" from={S('again') + 0.05} to={S('police')} y={0.3} size={130} />
      <Pill text="ESCAPED TO AMERICA" from={S('america') + 0.1} to={S('end')} y={0.3} />
      <StarBurst at={S('end') + 0.2} y={0.45} r={420} n={12} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('twice') + 0.02, name: 'stamp', vol: 0.7}, {at: S('news') + 0.05, name: 'ding', vol: 0.35});
  out.push({at: wordT(tl, 'victor', S('lustig')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'fake', S('fake')), name: 'stamp', vol: 0.7}, {at: S('ministry') + 0.05, name: 'pop', vol: 0.45});
  for (let i = 0; i < 6; i++) out.push({at: S('dealers') + 0.1 + i * 0.12, name: 'blip', vol: 0.25});
  out.push({at: wordT(tl, 'six', S('dealers')), name: 'pop', vol: 0.45}, {at: S('hotel') + 0.1, name: 'pop', vol: 0.4});
  out.push({at: S('pitch') + 0.4, name: 'pop', vol: 0.4});
  for (let k = 0; k < 12; k++) out.push({at: S('tons') + 0.1 + k * 0.1, name: 'tick', vol: 0.28});
  out.push({at: S('tons') + 0.05, name: 'thud', vol: 0.5}, {at: S('bidder') + 0.55, name: 'thud', vol: 0.7});
  out.push({at: S('secret') + 0.25, name: 'stamp', vol: 0.7}, {at: S('poisson') + 0.1, name: 'pop', vol: 0.45}, {at: S('doubts') + 0.1, name: 'blip', vol: 0.4});
  out.push({at: S('poor') + 0.1, name: 'pop', vol: 0.4}, {at: S('bribe') + 0.02, name: 'impact', vol: 0.5}, {at: wordT(tl, 'real', S('bribe')), name: 'ding', vol: 0.45});
  for (let i = 0; i < 6; i++) out.push({at: S('paid') + 0.25 + i * 0.22, name: 'blip', vol: 0.25});
  out.push({at: S('weird'), name: 'riser', vol: 0.4}, {at: S('shame') + 0.5, name: 'stamp', vol: 0.6});
  out.push({at: S('again') + 0.05, name: 'impact', vol: 0.45}, {at: S('police') + 0.2, name: 'pop', vol: 0.5});
  out.push({at: S('america') + 0.1, name: 'pop', vol: 0.4});
  out.push({at: S('end') - 1.2, name: 'riser', vol: 0.4}, {at: S('end') + 0.2, name: 'ding', vol: 0.4}, {at: wordT(tl, 'not', S('end')), name: 'stamp', vol: 0.7});
  return out;
};

export const eiffelsold: EpisodeModule = {Visual, sfx};
