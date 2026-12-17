import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, easeIn, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, PlainBG, SkyBG, SW, Vignette} from '../engine/Toon';
import {BigText, Burst, Pill} from '../engine/Overlays';
import {KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const SKY = {top: '#7cc4ff', bottom: '#e4f4ff', ground: '#8ccf5a', hills: '#7fb7d8'};

const Car: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-230,-70 L-200,-150 Q-180,-190 -120,-190 L60,-190 Q120,-190 150,-140 L220,-100 L240,-70 L240,0 L-240,0 Z" fill="#e8553d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-150,-170 L50,-170 L100,-120 L-170,-120 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    {[-140, 140].map((wx) => <g key={wx} transform={`translate(${wx},0)`}><circle r={52} fill="#2a2a2a" stroke={INK} strokeWidth={SW} /><circle r={20} fill="#999" /><line x1={0} y1={-40} x2={0} y2={40} stroke="#999" strokeWidth={5} transform={`rotate(${t * 40})`} /></g>)}
  </g>
);

const House: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-200} y={-360} width={400} height={360} fill="#f1c27d" stroke={INK} strokeWidth={SW} />
    <path d="M-240,-360 L0,-560 L240,-360 Z" fill="#c0503a" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-60} y={-200} width={120} height={200} fill="#7a5233" stroke={INK} strokeWidth={6} />
    <rect x={-170} y={-300} width={80} height={80} fill="#a9dcff" stroke={INK} strokeWidth={6} />
    <rect x={90} y={-300} width={80} height={80} fill="#a9dcff" stroke={INK} strokeWidth={6} />
  </g>
);

const Fence: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x},${y})`}>
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 60} y={-220} width={40} height={220} fill="#c98f4a" stroke={INK} strokeWidth={5} />)}
    <rect x={-10} y={-170} width={330} height={26} fill="#a9743a" stroke={INK} strokeWidth={5} />
  </g>
);

const Skid: React.FC<{x: number; y: number; k: number}> = ({x, y, k}) => (
  <g>
    <rect x={x - k * 420} y={y} width={k * 420} height={14} fill="#222" opacity={0.6} />
    <rect x={x - k * 420} y={y + 40} width={k * 420} height={14} fill="#222" opacity={0.6} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...SKY} horizon={1300} />
    <rect x={0} y={1300} width={1080} height={620} fill="#8ccf5a" />
    <Bean x={540} y={1720 - Math.abs(Math.sin(t * 2.5)) * 160} s={1.5} t={t} mood="worried" pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  wrong: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...SKY} horizon={1300} />
    <rect x={0} y={1300} width={1080} height={620} fill="#8ccf5a" />
    <Bean x={540} y={1760} s={1.6} t={t} mood={t > 1.0 ? 'smug' : 'shock'} pose={t > 1.0 ? 'idle' : 'armsUp'} body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  jump: {C: ({t}) => {
    const k = Math.sin(clamp((t - 0.5) / 1.8) * Math.PI);
    return <Frame><Defs /><SkyBG t={t} {...SKY} horizon={1500} />
      <rect x={0} y={1500} width={1080} height={420} fill="#8ccf5a" />
      <Fence x={600} y={1500} />
      <Bean x={300 + clamp((t - 0.5) / 1.8) * 420} y={1700 - k * 420} s={1.1} t={t} mood={t > 0.5 ? 'happy' : 'neutral'} pose={t > 0.5 ? 'armsUp' : 'idle'} body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.05},
  build: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...SKY} horizon={1500} />
    <rect x={0} y={1500} width={1080} height={420} fill="#8ccf5a" />
    <House x={540} y={1500} s={1.25} />
    {[-1, 0, 1].map((i) => <g key={i} opacity={0.9}><path d={`M${540 + i * 170},${620 - (t * 60) % 40} l0,${120 - 50 * clamp((t - 0.6) / 0.6)} l-26,-40 m26,40 l26,-40`} fill="none" stroke="#e8553d" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" /></g>)}
    <Bean x={900} y={1800} s={0.9} t={t} mood={t > 0.8 ? 'smug' : 'worried'} pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  cars: {C: ({t}) => {
    const k = easeOut(clamp((t - 0.5) / 1.6));
    return <Frame><Defs /><SkyBG t={t} {...SKY} horizon={1250} />
      <rect x={0} y={1250} width={1080} height={670} fill="#5b5f6b" />
      <rect x={0} y={1560} width={1080} height={12} fill="#f5d142" />
      <Skid x={300 + k * 480} y={1692} k={k} />
      <Car x={300 + k * 480} y={1720} s={0.8} t={t * (1 - k)} />
      <Bean x={880} y={1500} s={0.7} t={t} mood={t > 1.0 ? 'scream' : 'shock'} pose="armsUp" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.05},
  air: {C: ({t}) => <Frame><Defs /><PlainBG c1="#5aa9ee" c2="#10243d" />
    <path d="M-100,1500 Q540,1250 1180,1500 L1180,1920 L-100,1920 Z" fill="#3f9b5a" stroke={INK} strokeWidth={SW} />
    {Array.from({length: 26}, (_, i) => <circle key={i} cx={80 + (i * 197) % 960 + Math.sin(t * 2 + i) * 14} cy={1050 + ((i * 131) % 380) + Math.cos(t * 2 + i) * 10} r={16} fill="#e4f4ff" stroke={INK} strokeWidth={4} opacity={0.9} />)}
    <Bean x={540} y={1700} s={1.1} t={t} mood="neutral" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  relax: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <Bean x={540} y={1850} s={2.0} t={t} mood="smug" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.12},
  why: {C: ({t}) => <Frame><Defs /><PlainBG c1="#1c3d6e" c2="#0b1a30" rays t={t} />
    <g transform={`translate(540,930)`}>
      <circle r={300} fill="#3f8fd6" stroke={INK} strokeWidth={SW} />
      <path d="M-180,-120 Q-80,-220 40,-150 Q120,-60 20,10 Q-90,60 -180,-120 Z" fill="#5ac06b" />
      <path d="M100,60 Q200,40 220,140 Q160,200 100,150 Z" fill="#5ac06b" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${Math.cos(i * 1.047) * 420},${Math.sin(i * 1.047) * 420} L${Math.cos(i * 1.047) * (340 + Math.sin(t * 5) * 14)},${Math.sin(i * 1.047) * (340 + Math.sin(t * 5) * 14)}`} stroke="#ffc83d" strokeWidth={14} strokeLinecap="round" />)}
    </g>
    <Bean x={540} y={1850} s={0.8} t={t} mood="happy" pose="point" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Bean x={540} y={1720 - Math.abs(Math.sin(t * 2.5)) * 200} s={1.5} t={t} mood="happy" pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#10243d" c2="#2a4a78" rays t={t} />
    <g transform={`translate(540,890) scale(${pop(fr(t), 0.3)})`}><circle r={170} fill="#f3efe0" stroke={INK} strokeWidth={SW} /><circle cx={-50} cy={-40} r={30} fill="#d8d2bd" /><circle cx={60} cy={45} r={40} fill="#d8d2bd" /></g>
    <Bean x={540} y={1860} s={1.3} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <BigText text="GRAVITY ÷ 2" sub="5 SECONDS" from={0.05} to={S('wrong')} y={0.27} size={140} />
      <Burst at={wordT(tl, 'gravity')} y={0.5} r={300} />
      <KineticTitle text="NOT FLOATING AWAY" from={S('wrong') + 0.1} to={S('jump')} y={0.3} size={92} accent={['FLOATING']} />
      <BigText text="1" sub="JUMP 2× HIGHER" from={S('jump') + 0.1} to={S('build')} y={0.28} size={160} />
      <StarBurst at={wordT(tl, 'jump')} y={0.5} />
      <BigText text="2" sub="HALF THE LOAD" from={S('build') + 0.1} to={S('cars')} y={0.28} size={160} />
      <Pill text="STILL STANDING" from={S('build') + 1.6} to={S('cars')} y={0.38} color="#ffffff" />
      <BigText text="3" sub="HALF THE GRIP" from={S('cars') + 0.1} to={S('air')} y={0.28} size={160} />
      <Pill text="BRAKING 2× LONGER" from={wordT(tl, 'doubles') - 0.1} to={S('air')} y={0.38} size={46} color="#ffffff" />
      <Pill text="AIR STAYS" from={S('air') + 0.2} to={S('relax')} y={0.3} color="#ffffff" />
      <Pill text="IT CAN'T HAPPEN" from={S('relax') + 0.1} to={S('why')} y={0.3} />
      <Pill text="MASS + SIZE" from={wordT(tl, 'mass') - 0.1} to={S('end')} y={0.3} />
      <StarBurst at={wordT(tl, 'mass')} y={0.55} />
      <KineticTitle text="GRAVITY = CONSTANT" from={S('end') + 0.1} to={S('next')} y={0.3} size={92} accent={['GRAVITY']} />
      <BigText text="NEXT" sub="MOON VANISHES?" from={S('next') + 0.05} y={0.3} size={150} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: wordT(tl, 'gravity'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  for (const id of ['jump', 'build', 'cars']) out.push({at: S(id) + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('jump') + 0.7, name: 'blip', vol: 0.3}, {at: S('build') + 1.6, name: 'ding', vol: 0.4}, {at: S('cars') + 0.5, name: 'riser', vol: 0.3}, {at: S('cars') + 2.0, name: 'thud', vol: 0.4});
  out.push({at: S('relax') + 0.2, name: 'ding', vol: 0.4}, {at: wordT(tl, 'mass'), name: 'pop', vol: 0.45});
  out.push({at: S('end') + 0.1, name: 'stamp', vol: 0.5}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatifgravityhalf: EpisodeModule = {Visual, sfx};
