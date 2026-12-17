import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, lerp, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, RoomBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const heatCol = (p: number) => `rgb(${Math.round(lerp(120, 255, p))},${Math.round(lerp(120, 70, p))},${Math.round(lerp(130, 40, p))})`;
const WORK = {c1: '#fff1c2', c2: '#f0b45e'};

const Flame: React.FC<{x: number; y: number; s?: number; t: number; seed?: number}> = ({x, y, s = 1, t, seed = 0}) => {
  const f = 1 + 0.15 * Math.sin(t * 14 + seed * 2);
  return <g transform={`translate(${x},${y}) scale(${s},${s * f})`}>
    <path d="M-45,0 Q-60,-80 0,-170 Q10,-100 45,-60 Q60,-20 45,0 Z" fill="#ff7a1a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-22,0 Q-30,-40 0,-90 Q8,-50 24,-30 Q30,-10 22,0 Z" fill="#ffd23d" />
  </g>;
};

/** Cartridge fuse. melt 0..1: wire thins, breaks, gap with sparks. glow 0..1: wire heats up. */
const Fuse: React.FC<{x: number; y: number; s?: number; melt?: number; glow?: number; t: number}> = ({x, y, s = 1, melt = 0, glow = 0, t}) => {
  const gap = melt * 150;
  const col = heatCol(Math.max(glow, melt > 0 ? 1 : 0));
  return <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-190} y={-62} width={380} height={124} rx={26} fill="#d9f3ff" fillOpacity={0.85} stroke={INK} strokeWidth={SW} />
    <rect x={-250} y={-72} width={80} height={144} rx={16} fill="#b8bcc6" stroke={INK} strokeWidth={SW} />
    <rect x={170} y={-72} width={80} height={144} rx={16} fill="#b8bcc6" stroke={INK} strokeWidth={SW} />
    {melt < 0.02
      ? <path d={`M-170,0 Q0,${-4 - glow * 10 * Math.sin(t * 20)} 170,0`} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" />
      : <g stroke={col} strokeWidth={8} strokeLinecap="round" fill="none">
          <path d={`M-170,0 L${-gap},${melt * 18}`} /><path d={`M170,0 L${gap},${melt * 18}`} />
        </g>}
    {melt > 0.02 && melt < 0.98 && [0, 1, 2].map((i) => <path key={i} d={`M${(i - 1) * 24},${-6 + (i % 2) * 12} l${12 * Math.sin(t * 40 + i)},-26 l16,12 z`} fill="#ffd23d" stroke={INK} strokeWidth={3} opacity={0.5 + 0.5 * Math.sin(t * 50 + i)} />)}
    {melt >= 0.98 && <circle cx={0} cy={0} r={0} />}
  </g>;
};

const Bulb: React.FC<{x: number; y: number; s?: number; on: boolean}> = ({x, y, s = 1, on}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {on && <circle r={150} fill="#ffe27a" opacity={0.35} />}
    <circle r={70} fill={on ? '#ffe27a' : '#8d8f99'} stroke={INK} strokeWidth={SW} />
    <rect x={-32} y={64} width={64} height={46} rx={8} fill="#b8bcc6" stroke={INK} strokeWidth={SW} />
  </g>
);

/** Small MCB board. lever: 0 = ON (up) .. 1 = OFF (down), applied to breaker index `hot`. */
const Board: React.FC<{x: number; y: number; s?: number; hot?: number; lever?: number}> = ({x, y, s = 1, hot = 1, lever = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-330} y={-250} width={660} height={500} rx={30} fill="#d5d9e0" stroke={INK} strokeWidth={SW} />
    <rect x={-290} y={-190} width={580} height={380} rx={16} fill="#4a4f5c" stroke={INK} strokeWidth={SW} />
    {[0, 1, 2].map((i) => {
      const lv = i === hot ? lever : 0;
      return <g key={i} transform={`translate(${-190 + i * 190},0)`}>
        <rect x={-70} y={-160} width={140} height={320} rx={14} fill="#f4f5f8" stroke={INK} strokeWidth={SW} />
        <rect x={-26} y={-110} width={52} height={150} rx={10} fill="#2a2d36" stroke={INK} strokeWidth={5} />
        <rect x={-24} y={lerp(-108, -10, lv)} width={48} height={50} rx={8} fill={i === hot ? '#E3262B' : '#9aa0ad'} stroke={INK} strokeWidth={5} />
        <Label x={0} y={118} text={lv > 0.5 ? 'OFF' : 'ON'} size={34} color={lv > 0.5 ? '#E3262B' : '#2e9b4a'} />
      </g>;
    })}
  </g>
);

const Bird: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y + Math.sin(t * 5) * 3}) scale(${s})`}>
    <ellipse cx={0} cy={-60} rx={80} ry={60} fill="#6ec3f5" stroke={INK} strokeWidth={SW} />
    <circle cx={60} cy={-120} r={42} fill="#6ec3f5" stroke={INK} strokeWidth={SW} />
    <path d="M96,-124 l46,10 l-46,14 z" fill="#ffc83d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <circle cx={72} cy={-130} r={7} fill={INK} />
    <path d="M-80,-60 l-70,20 l70,14 z" fill="#3d92c9" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <line x1={-14} y1={0} x2={-14} y2={-6} stroke={INK} strokeWidth={6} /><line x1={20} y1={0} x2={20} y2={-6} stroke={INK} strokeWidth={6} />
  </g>
);

const WallWire: React.FC<{y: number; p: number; t: number}> = ({y, p, t}) => (
  <g>
    <path d={`M-40,${y} C260,${y - 110} 760,${y + 110} 1120,${y}`} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" />
    <path d={`M-40,${y} C260,${y - 110} 760,${y + 110} 1120,${y}`} fill="none" stroke={heatCol(p)} strokeWidth={22} strokeLinecap="round" />
    {p > 0.6 && <path d={`M-40,${y} C260,${y - 110} 760,${y + 110} 1120,${y}`} fill="none" stroke="#ffd23d" strokeWidth={8} strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(t * 25)} />}
  </g>
);

const Bar: React.FC<{x: number; base: number; h: number; color: string}> = ({x, base, h, color}) => (
  <rect x={x - 70} y={base - h} width={140} height={h} rx={14} fill={color} stroke={INK} strokeWidth={SW} />
);

const shots = (_tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG c1={WORK.c1} c2={WORK.c2} rays t={t} />
    <Fuse x={540} y={650} s={1.5} t={t} />
    <Bean x={260} y={1740} s={1.5} t={t} mood="smug" pose="idle" />
    <Vignette /></Frame>, zoom: 0.08},
  relax: {C: ({t}) => <Frame><Defs /><PlainBG c1={WORK.c1} c2={WORK.c2} />
    <Bean x={540} y={2050} s={2.2} t={t} mood="smug" pose="idle" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.12},
  heat: {C: ({t, d}) => <Frame><Defs /><RoomBG window={false} frame={false} />
    <WallWire y={800} p={clamp(t / d) * 0.55} t={t} />
    <Bean x={320} y={1700} s={1.3} t={t} mood="worried" pose="idle" />
    <Vignette /></Frame>, zoom: 0.06},
  four: {C: ({t}) => <Frame><Defs /><PlainBG c1={WORK.c1} c2={WORK.c2} />
    <Bar x={230} base={1150} h={110} color="#4aa3e8" />
    <Bar x={430} base={1150} h={110 + 110 * easeOut(clamp((t - 0.2) / 0.4))} color="#4aa3e8" />
    <Bar x={680} base={1150} h={110} color="#ff9a3d" />
    <Bar x={880} base={1150} h={110 + 440 * easeOut(clamp((t - 0.5) / 0.6))} color="#E3262B" />
    <Label x={330} y={1225} text="CURRENT" size={46} /><Label x={780} y={1225} text="HEAT" size={46} />
    <Bean x={540} y={1850} s={0.8} t={t} mood="shock" pose="armsUp" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
  fire: {C: ({t, d}) => <Frame><Defs /><RoomBG window={false} frame={false} />
    <WallWire y={800} p={0.8 + 0.2 * clamp(t / d)} t={t} />
    {[250, 560, 860].map((x, i) => t > 0.3 + i * 0.25 && <Flame key={i} x={x} y={800 + (i === 1 ? 60 : -10)} s={1 + i * 0.1} t={t} seed={i} />)}
    <Bean x={540} y={1800} s={1.3} t={t} mood="scream" pose="armsUp" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  weak: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e9f3ff" c2="#8fb8e6" />
    <Fuse x={540} y={820} s={1.6} t={t} />
    <Bean x={260} y={1740} s={1.3} t={t} mood="smug" pose="point" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  thin: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e9f3ff" c2="#8fb8e6" />
    <Fuse x={540} y={1050} s={1.7} t={t} glow={0.25 + 0.25 * Math.sin(t * 6)} />
    <Vignette /></Frame>, zoom: 0.1},
  melt: {C: ({t, d}) => {
    const m = easeOut(clamp((t - 0.25) / 0.7));
    return <Frame><Defs /><PlainBG c1="#e9f3ff" c2="#8fb8e6" />
      <Fuse x={540} y={850} s={1.6} t={t} melt={m} glow={clamp(t / 0.3)} />
      <Bulb x={950} y={390} s={0.6} on={m < 0.3} />
      <Bean x={250} y={1760} s={1.2} t={t} mood={m > 0.5 ? 'smug' : 'shock'} pose="idle" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.06},
  annoy: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f3e6d2" c2="#c9a374" />
    {[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(${140 + i * 200},${800 - (i % 2) * 60}) rotate(${i * 35 - 70})`}><Fuse x={0} y={0} s={0.6} t={t} melt={1} /></g>)}
    <Bean x={540} y={1850} s={1.5} t={t} mood="sad" pose="facepalm" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  mcb: {C: ({t}) => <Frame><Defs /><RoomBG window={false} frame={false} wall="#e8ddc4" />
    <Board x={560} y={880} s={1.2} lever={0} />
    <Bean x={200} y={1800} s={1.1} t={t} mood="happy" pose="point" />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.06},
  bimetal: {C: ({t, d}) => {
    const p = easeOut(clamp((t - 0.2) / (d * 0.7)));
    const bend = -150 * p;
    return <Frame><Defs /><PlainBG c1="#f7f1e3" c2="#d9c9a8" />
      <path d={`M-40,850 L240,850 Q540,${850 + bend * 1.6} 840,1050 L840,1050`} fill="none" stroke="#9aa0ad" strokeWidth={50} strokeLinecap="round" transform="translate(120,0)" />
      <path d={`M-40,800 L240,800 Q540,${800 + bend * 1.6} 840,1000`} fill="none" stroke="#ff9a3d" strokeWidth={50} strokeLinecap="round" transform="translate(120,0)" />
      <path d={`M-40,850 L240,850 Q540,${850 + bend * 1.6} 840,1050`} fill="none" stroke={INK} strokeWidth={4} transform="translate(120,25)" opacity={0} />
      {p > 0.05 && [0, 1, 2].map((i) => <Flame key={i} x={480 + i * 170} y={1150} s={0.45 + p * 0.3} t={t} seed={i} />)}
      <Bean x={260} y={1840} s={1.0} t={t} mood="smug" pose="point" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  magnet: {C: ({t}) => {
    const hit = clamp((t - 0.35) / 0.12);
    return <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
      <Board x={560} y={880} s={1.2} lever={easeOut(hit)} />
      <path d="M130,460 l90,-120 l-20,100 l70,0 l-110,150 l30,-110 z" fill="#ffd23d" stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={t < 0.35 ? 1 : 0.3} />
      <Bean x={220} y={1840} s={1.0} t={t} mood={hit > 0.5 ? 'shock' : 'worried'} pose="idle" />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.05},
  flip: {C: ({t}) => <Frame><Defs /><RoomBG window={false} frame={false} wall="#e8ddc4" />
    <Board x={560} y={880} s={1.2} lever={1 - easeOut(clamp((t - 0.3) / 0.25))} />
    <Bean x={200} y={1800} s={1.1} t={t} mood="smug" pose="point" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  verdict: {C: ({t}) => <Frame><Defs /><PlainBG c1={WORK.c1} c2={WORK.c2} rays t={t} />
    <Fuse x={540} y={650} s={1.5} t={t} melt={1} />
    <Bean x={260} y={1740} s={1.5} t={t} mood="smug" pose="idle" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#bfe4ff" c2="#5aa6e0" />
    <line x1={-40} y1={1200} x2={1120} y2={1260} stroke={INK} strokeWidth={10} />
    <Bird x={420} y={1228} s={1.5} t={t} />
    <Bird x={760} y={1245} s={1.1} t={t + 1} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Why does a tiny wire save your house?" to={S('heat')} color="#1d1d22" />
      <KineticTitle text="IT'S MEANT TO DIE" from={S('relax') + 0.15} to={S('heat')} y={0.3} size={96} accent={['die']} />
      <Pill text="WALL WIRE" from={S('heat') + 0.2} to={S('four')} y={0.3} />
      <BigText text="2x CURRENT" from={wordT(tl, 'double') - 0.05} to={wordT(tl, 'four')} y={0.28} size={100} color="#4aa3e8" />
      <BigText text="4x HEAT" from={wordT(tl, 'four')} to={S('fire')} y={0.28} size={130} color="#ff6a3d" />
      <Burst at={wordT(tl, 'glow')} y={0.5} r={300} color="#ffd23d" />
      <BigText text="FIRE!" from={wordT(tl, 'glow') + 0.3} to={S('weak')} y={0.26} size={150} color="#E3262B" />
      <Pill text="FUSE" from={wordT(tl, 'fuse') - 0.05} to={S('thin')} y={0.3} />
      <Pill text="THIN WIRE" from={S('thin') + 0.1} to={S('melt')} y={0.3} color="#ffffff" />
      <DrawArrow d="M820,560 Q780,700 600,1000" from={S('thin') + 0.3} dur={0.5} to={S('melt')} />
      <StarBurst at={wordT(tl, 'melts') + 0.3} x={0.5} y={0.6} r={300} />
      <BigText text="POWER OFF" from={wordT(tl, 'melts') + 0.9} to={S('annoy')} y={0.3} size={110} color="#E3262B" />
      <Pill text="MCB" from={wordT(tl, 'mcb') - 0.05} to={S('bimetal')} y={0.3} />
      <Pill text="TWO METALS" from={wordT(tl, 'metals') - 0.1} to={S('magnet')} y={0.3} />
      <Pill text="MAGNET" from={wordT(tl, 'magnet') - 0.05} to={S('flip')} y={0.3} />
      <Pill text="RESET" from={wordT(tl, 'flip') - 0.05} to={S('verdict')} y={0.3} color="#7bd36b" />
      <KineticTitle text="NEXT: WHY CAN BIRDS SIT ON POWER LINES?" from={S('next') + 0.1} y={0.3} size={84} accent={['birds']} mode="rise" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('relax') + 0.15, name: 'pop', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('heat') + 0.3 + k * 0.2, name: 'tick', vol: 0.2});
  out.push({at: wordT(tl, 'double') - 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'four'), name: 'stamp', vol: 0.55});
  out.push({at: wordT(tl, 'glow'), name: 'riser', vol: 0.4}, {at: wordT(tl, 'glow') + 0.3, name: 'impact', vol: 0.6});
  out.push({at: wordT(tl, 'fuse') - 0.05, name: 'pop', vol: 0.5}, {at: S('thin') + 0.1, name: 'pop', vol: 0.4});
  out.push({at: wordT(tl, 'melts') + 0.3, name: 'impact', vol: 0.55}, {at: wordT(tl, 'melts') + 0.9, name: 'stamp', vol: 0.5});
  out.push({at: S('annoy') + 0.2, name: 'blip', vol: 0.3});
  out.push({at: wordT(tl, 'mcb') - 0.05, name: 'pop', vol: 0.5}, {at: wordT(tl, 'metals') - 0.1, name: 'pop', vol: 0.4});
  out.push({at: wordT(tl, 'magnet') - 0.05, name: 'pop', vol: 0.4}, {at: S('magnet') + 0.35, name: 'thud', vol: 0.7});
  out.push({at: S('flip') + 0.3, name: 'thud', vol: 0.5}, {at: S('flip') + 0.5, name: 'ding', vol: 0.4});
  out.push({at: S('verdict') + 0.1, name: 'impact', vol: 0.5}, {at: S('next') + 0.1, name: 'pop', vol: 0.4});
  return out;
};

export const fuseswitch: EpisodeModule = {Visual, sfx};
