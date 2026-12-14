import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, shotOf} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SW, Train, Vignette} from '../engine/Toon';
import {BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const BODY = '#2f6fd6';
const NIGHT = {c1: '#2a3350', c2: '#0a0f1f'};
const DAY = {c1: '#fff1c2', c2: '#f0b45e'};
const CARC = ['#E3262B', '#ffc83d', '#3fbf5a', '#ffffff', '#8a5ad6', '#ff8a3d'];

const Fan: React.FC<{x: number; y: number; s?: number; t: number; on: boolean}> = ({x, y, s = 1, t, on}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <line x1={0} y1={-300} x2={0} y2={-60} stroke={INK} strokeWidth={14} />
    <g transform={`rotate(${on ? t * 900 : 25})`}>
      {[0, 120, 240].map((a) => <ellipse key={a} cx={0} cy={-130} rx={46} ry={120} fill="#d8dde6" stroke={INK} strokeWidth={SW} transform={`rotate(${a})`} />)}
    </g>
    <circle r={34} fill="#8a8f99" stroke={INK} strokeWidth={SW} />
  </g>
);

const Bulb: React.FC<{x: number; y: number; s?: number; on: boolean}> = ({x, y, s = 1, on}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <line x1={0} y1={-300} x2={0} y2={-120} stroke={INK} strokeWidth={10} />
    {on && <circle r={190} fill="#fff3a8" opacity={0.55} />}
    <circle r={90} fill={on ? '#ffe45e' : '#6d7280'} stroke={INK} strokeWidth={SW} />
    <rect x={-34} y={-130} width={68} height={46} rx={8} fill="#8a8f99" stroke={INK} strokeWidth={6} />
  </g>
);

const Signal: React.FC<{x: number; y: number; s?: number; on: boolean}> = ({x, y, s = 1, on}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-18} y={-120} width={36} height={420} fill="#4a4f5a" stroke={INK} strokeWidth={SW} />
    <rect x={-80} y={-420} width={160} height={320} rx={30} fill="#22262e" stroke={INK} strokeWidth={SW} />
    {['#E3262B', '#ffc83d', '#3fbf5a'].map((c, i) => <circle key={i} cx={0} cy={-350 + i * 100} r={38} fill={on ? c : '#3a3e48'} />)}
  </g>
);

const Car: React.FC<{x: number; y: number; s?: number; c: string}> = ({x, y, s = 1, c}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-150} y={-100} width={300} height={80} rx={24} fill={c} stroke={INK} strokeWidth={SW} />
    <path d="M-90,-100 L-60,-170 L70,-170 L110,-100 Z" fill={c} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-62,-104 L-44,-156 L-2,-156 L-2,-104 Z M12,-104 L12,-156 L62,-156 L88,-104 Z" fill="#a9dcff" />
    {[-90, 90].map((cx) => <circle key={cx} cx={cx} cy={-20} r={34} fill="#2a2a2a" stroke={INK} strokeWidth={SW} />)}
  </g>
);

const Pylon: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-90,0 L-20,-560 L20,-560 L90,0 M-70,-160 L70,-160 M-50,-330 L50,-330 M-90,0 L20,-330 L-50,-330 L70,-160 L-70,-160 L50,-330" fill="none" stroke={INK} strokeWidth={12} strokeLinejoin="round" />
    <path d="M-200,-540 L200,-540 M-160,-440 L160,-440" stroke={INK} strokeWidth={14} strokeLinecap="round" />
  </g>
);

/** Frequency gauge: needle straight up at 50 Hz (v = 0.5), sinks left as v falls. */
const Gauge: React.FC<{x: number; y: number; s?: number; v: number}> = ({x, y, s = 1, v}) => {
  const ang = -90 + (v - 0.5) * 220;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-300,0 A300,300 0 0 1 300,0 Z" fill="#fff" stroke={INK} strokeWidth={SW} />
      <path d="M-300,0 A300,300 0 0 1 -190,-232" fill="none" stroke="#E3262B" strokeWidth={28} />
      <path d="M-70,-292 A300,300 0 0 1 70,-292" fill="none" stroke="#3fbf5a" strokeWidth={28} />
      <g transform={`rotate(${ang})`}><line x1={0} y1={0} x2={250} y2={0} stroke={INK} strokeWidth={14} strokeLinecap="round" /></g>
      <circle r={26} fill={INK} />
      <Label x={0} y={110} text="50 Hz" size={90} />
    </g>
  );
};

const Dom: React.FC<{x: number; y: number; k: number; i: number}> = ({x, y, k, i}) => (
  <g transform={`translate(${x},${y}) rotate(${k * 78},40,0)`}>
    <rect x={-20} y={-170} width={40} height={170} rx={6} fill={i % 2 ? '#ffc83d' : '#fff'} stroke={INK} strokeWidth={SW} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f2a54a" />
    <Bulb x={290} y={800} s={1.3} on />
    <Fan x={790} y={780} s={1.2} t={t} on />
    <Bean x={540} y={1800} s={1.35} t={t} mood="worried" pose="idle" body={BODY} />
    <Vignette /></Frame>, zoom: 0.07},
  fan: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f2a54a" />
    <Fan x={540} y={760} s={2} t={t} on={t < 0.5} />
    <Bean x={540} y={1800} s={1.35} t={t} mood={t < 0.5 ? 'neutral' : 'shock'} pose={t < 0.5 ? 'idle' : 'armsUp'} body={BODY} />
    <Vignette /></Frame>, zoom: 0.06},
  lights: {C: ({t}) => <Frame><Defs /><PlainBG {...(t < 0.5 ? DAY : NIGHT)} />
    <Bulb x={540} y={700} s={2} on={t < 0.5} />
    <Bean x={540} y={1800} s={1.35} t={t} mood="scream" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  signals: {C: ({t}) => <Frame><Defs /><PlainBG c1="#26304d" c2="#0d1226" />
    <rect x={0} y={1500} width={1080} height={420} fill="#2d3038" />
    <Signal x={540} y={1450} s={1.35} on={t < 0.4} />
    <Car x={190} y={1760} s={0.7} c="#E3262B" /><Car x={880} y={1780} s={0.7} c="#ffc83d" />
    <Vignette /></Frame>, zoom: 0.06},
  jam: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3a4568" c2="#10162b" />
    <rect x={0} y={1380} width={1080} height={540} fill="#2d3038" />
    {CARC.map((c, i) => <Car key={i} x={170 + (i % 3) * 370} y={1540 + ((i / 3) | 0) * 250 + Math.sin(t * 40 + i) * 2} s={0.62} c={c} />)}
    <Bean x={540} y={1180} s={0.9} t={t} mood="angry" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, zoom: 0.07},
  trains: {C: ({t}) => <Frame><Defs /><PlainBG c1="#4a5a80" c2="#161c33" />
    <rect x={0} y={1100} width={1080} height={30} fill="#7a5233" />
    <g transform={`translate(${clamp(1 - t / 0.9) * 1000},0)`}><Train x={540} y={1100} s={1.0} /></g>
    <Pylon x={120} y={1100} s={0.7} />
    <Bean x={800} y={1850} s={1.0} t={t} mood="worried" pose="shrug" body={BODY} flip />
    <Vignette /></Frame>, zoom: 0.05},
  real: {C: ({t}) => <Frame><Defs /><PlainBG {...DAY} />
    <Bean x={540} y={1850} s={1.5} t={t} mood="smug" pose="point" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  mil: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} />
    {Array.from({length: 40}, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={900 + ((i * 331) % 900)} r={10 + (i % 3) * 4} fill="#ffe45e" opacity={clamp(1 - (t - 0.2 - (i % 10) * 0.12) * 2) * 0.9} />)}
    <Bean x={540} y={1800} s={1.2} t={t} mood="shock" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, zoom: 0.06},
  half: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} />
    <Bean x={300} y={1750} s={0.9} t={t} mood="sad" pose="shrug" body={BODY} />
    <Bean x={800} y={1750} s={0.9} t={t} mood="sad" pose="shrug" body="#d6602f" flip />
    <Vignette /></Frame>, zoom: 0.06},
  hz: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d7e6ff" c2="#8fb4e8" />
    <Gauge x={540} y={1100} s={1.3} v={0.5 + Math.sin(t * 14) * 0.012} />
    <Bean x={880} y={1850} s={0.8} t={t} mood="neutral" pose="point" body={BODY} flip />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  demand: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#d7e6ff" c2="#8fb4e8" />
    <Gauge x={540} y={1100} s={1.3} v={0.5 - clamp(t / (d * 0.9)) * 0.38} />
    <Bean x={200} y={1850} s={0.8} t={t} mood={t > 1 ? 'worried' : 'neutral'} pose="shrug" body={BODY} />
    <Vignette /></Frame>, zoom: 0.05},
  trip: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d9dde6" c2="#7f8796" />
    <Pylon x={540} y={1500} s={1.2} />
    <path d="M500,870 l30,-40 l-10,40 l40,-10 l-20,50 z" fill="#ffd23d" stroke={INK} strokeWidth={4} opacity={Math.abs(Math.sin(t * 9))} />
    <Bean x={880} y={1780} s={1.0} t={t} mood="scream" pose="armsUp" body={BODY} flip />
    <Vignette /></Frame>, zoom: 0.06},
  domino: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    {Array.from({length: 8}, (_, i) => <Dom key={i} x={90 + i * 130} y={1000} i={i} k={clamp((t - 0.2 - i * 0.18) / 0.3)} />)}
    <Bean x={540} y={1800} s={1.1} t={t} mood="shock" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, zoom: 0.06},
  balance: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d7e6ff" c2="#8fb4e8" />
    <Gauge x={540} y={1100} s={1.3} v={0.5 + Math.sin(t * 3) * 0.02} />
    <Bean x={880} y={1850} s={0.8} t={t} mood="smug" pose="idle" body={BODY} hair="cap" hairColor="#f0a020" />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.07},
  answer: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} />
    <Pylon x={150} y={1550} s={0.8} /><Pylon x={930} y={1550} s={0.8} />
    <Bean x={540} y={1800} s={1.2} t={t} mood="worried" pose="shrug" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} />
    {Array.from({length: 6}, (_, i) => <line key={i} x1={0} y1={1000 + i * 70} x2={1080} y2={1000 + i * 70} stroke="#6bd3ff" strokeWidth={10} opacity={t > 0.8 && i === 3 ? 0.2 : 0.8} strokeDasharray={t > 0.8 && i === 3 ? '60 40' : undefined} />)}
    <Bean x={540} y={1790} s={1.3} t={t} mood="shock" pose="point" body={BODY} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <BigText text="GRID OFF?" sub="ALL OF INDIA" from={0.05} to={S('fan')} y={0.27} size={150} />
      <Burst at={wordT(tl, 'grid')} y={0.5} r={300} />
      <KineticTitle text="NO POWER" from={S('lights') + 0.15} to={S('signals')} y={0.3} size={110} accent={['POWER']} />
      <Pill text="TRAFFIC SIGNALS OFF" from={S('signals') + 0.1} to={S('jam')} y={0.3} size={48} color="#ffffff" />
      <Pill text="TRAINS STALLED" from={S('trains') + 0.1} to={S('real')} y={0.3} />
      <BigText text="JULY 2012" from={S('real') + 0.1} to={S('mil')} y={0.28} size={140} />
      <BigText text="620 MILLION" sub="LOST POWER" from={S('mil') + 0.1} to={S('half')} y={0.28} size={120} />
      <StarBurst at={wordT(tl, 'million')} y={0.35} />
      <KineticTitle text="HALF OF INDIA" from={S('half') + 0.1} to={S('hz')} y={0.3} size={100} accent={['HALF']} />
      <Pill text="MUST HOLD 50 Hz" from={S('hz') + 0.1} to={S('demand')} y={0.3} />
      <Pill text="DEMAND > SUPPLY" from={S('demand') + 0.1} to={S('trip')} y={0.3} color="#ffffff" />
      <DrawArrow d="M820,650 C760,800 700,900 640,1000" from={wordT(tl, 'drops')} dur={0.5} to={S('trip')} />
      <Pill text="PROTECTION TRIPS" from={S('trip') + 0.1} to={S('domino')} y={0.3} size={50} />
      <KineticTitle text="DOMINOES" from={S('domino') + 0.1} to={S('balance')} y={0.3} size={120} accent={['DOMINOES']} />
      <Pill text="BALANCED EVERY SECOND" from={S('balance') + 0.2} to={S('answer')} y={0.3} size={46} />
      <BigText text="HALF DARK" from={S('answer') + 0.1} to={S('next')} y={0.28} size={140} />
      <BigText text="NEXT" sub="WHAT IF THE INTERNET CABLES WERE CUT?" from={S('next') + 0.05} y={0.3} size={140} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: wordT(tl, 'grid'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('fan') + 0.5, name: 'thud', vol: 0.5}, {at: S('lights') + 0.5, name: 'thud', vol: 0.5}, {at: S('signals') + 0.4, name: 'thud', vol: 0.5});
  out.push({at: S('jam') + 0.3, name: 'blip', vol: 0.4}, {at: S('trains') + 0.9, name: 'thud', vol: 0.5});
  out.push({at: S('real') + 0.1, name: 'ding', vol: 0.4}, {at: S('mil') + 0.1, name: 'impact', vol: 0.55}, {at: wordT(tl, 'million'), name: 'pop', vol: 0.45});
  out.push({at: S('hz') + 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 8; k++) out.push({at: S('demand') + 0.3 + k * 0.2, name: 'tick', vol: 0.3});
  out.push({at: S('trip') + 0.2, name: 'blip', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('domino') + 0.2 + k * 0.18, name: 'tick', vol: 0.4});
  out.push({at: S('balance') + 0.2, name: 'ding', vol: 0.4}, {at: S('answer') + 0.1, name: 'thud', vol: 0.6}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatifindiagrid: EpisodeModule = {Visual, sfx};
