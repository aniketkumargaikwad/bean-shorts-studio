import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const BODY = '#2f6fd6';
const NIGHT = {c1: '#2a4a78', c2: '#0b1530'};

type Lamp = 'red' | 'green' | 'off';
const Signal: React.FC<{x: number; y: number; s?: number; state: Lamp; t?: number}> = ({x, y, s = 1, state, t = 0}) => {
  const lamps: [number, string, Lamp][] = [[-500, '#43d36b', 'green'], [-410, '#ffc83d', 'off'], [-320, '#ff3b30', 'red']];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-16} y={-300} width={32} height={300} fill="#555b66" stroke={INK} strokeWidth={SW} />
      <rect x={-80} y={-570} width={160} height={300} rx={30} fill="#2b2f38" stroke={INK} strokeWidth={SW} />
      {lamps.map(([cy, col, k]) => {
        const lit = state === k && !(k === 'off');
        return <g key={cy}>
          {lit && <circle cx={0} cy={cy + 20} r={85 + Math.sin(t * 8) * 6} fill={col} opacity={0.35} />}
          <circle cx={0} cy={cy + 20} r={44} fill={lit ? col : '#454a55'} stroke={INK} strokeWidth={5} />
        </g>;
      })}
      <rect x={-60} y={-12} width={120} height={20} rx={8} fill="#3a3f49" stroke={INK} strokeWidth={5} />
    </g>
  );
};

const Track: React.FC<{y: number}> = ({y}) => (
  <g>
    <rect x={0} y={y - 10} width={1080} height={110} fill="#a79a86" />
    {Array.from({length: 17}, (_, i) => <rect key={i} x={i * 70 - 10} y={y + 10} width={34} height={80} fill="#6b4f35" stroke={INK} strokeWidth={3} />)}
    <rect x={0} y={y + 22} width={1080} height={12} fill="#c8ccd4" stroke={INK} strokeWidth={4} />
    <rect x={0} y={y + 68} width={1080} height={12} fill="#c8ccd4" stroke={INK} strokeWidth={4} />
  </g>
);

const Shield: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0,-150 C70,-120 120,-120 140,-120 C140,0 100,100 0,150 C-100,100 -140,0 -140,-120 C-120,-120 -70,-120 0,-150 Z" fill="#ffc83d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-55,0 L-15,50 L65,-50" fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const Lock: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-60,-40 L-60,-110 A60,60 0 0 1 60,-110 L60,-40" fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" />
    <rect x={-100} y={-50} width={200} height={150} rx={22} fill="#ffc83d" stroke={INK} strokeWidth={SW} />
    <circle cx={0} cy={15} r={20} fill={INK} /><rect x={-8} y={20} width={16} height={46} fill={INK} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} horizon={1000} />
    <Track y={1150} />
    <Train x={430 - t * 20} y={1190} s={0.55} />
    <Signal x={900} y={1150} s={1.0} state={t < 1.0 ? 'green' : 'red'} t={t} />
    <Bean x={200} y={1880} s={0.8} t={t} mood="shock" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, zoom: 0.06},
  red: {C: ({t}) => <Frame><Defs /><SkyBG t={t} horizon={1000} />
    <Track y={1150} />
    {[160, 540, 920].map((x, i) => <Signal key={x} x={x} y={1150} s={0.8} state="red" t={t + i} />)}
    <Bean x={540} y={1880} s={0.8} t={t} mood="sad" pose="shrug" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  brake: {C: ({t}) => {
    const x = 380 + clamp(t / 1.8) * 120;
    return <Frame><Defs /><SkyBG t={t} horizon={1000} />
      <Track y={1150} />
      <Train x={x} y={1190} s={0.72} />
      {t < 1.8 && [0, 1, 2].map((i) => <path key={i} d={`M${x - 520 - i * 30},${1170 - i * 14} l-120,0`} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={0.7} />)}
      <Signal x={960} y={1150} s={0.7} state="red" t={t} />
      <Bean x={240} y={1880} s={0.8} t={t} mood="worried" pose="point" body={BODY} />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.06},
  lock: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d7e6ff" c2="#8fb4e8" />
    <g stroke={INK} strokeWidth={SW + 4} strokeLinecap="round"><line x1={120} y1={800} x2={960} y2={1300} stroke="#6b4f35" strokeWidth={40} /><line x1={960} y1={800} x2={120} y2={1300} stroke="#6b4f35" strokeWidth={40} /></g>
    <g stroke="#c8ccd4" strokeWidth={10} strokeLinecap="round"><line x1={120} y1={800} x2={960} y2={1300} /><line x1={960} y1={800} x2={120} y2={1300} /></g>
    <rect x={120} y={760} width={150} height={80} rx={14} fill="#f2f4f7" stroke={INK} strokeWidth={SW} />
    <rect x={810} y={760} width={150} height={80} rx={14} fill="#E3262B" stroke={INK} strokeWidth={SW} />
    <g transform={`translate(540,1050) scale(${pop(fr(t), 0.3)})`}><Lock x={0} y={0} s={1.2} /></g>
    <Bean x={540} y={1880} s={0.8} t={t} mood="smug" pose="idle" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  dead: {C: ({t}) => <Frame><Defs /><SkyBG t={t} horizon={1000} />
    <Track y={1150} />
    <Train x={300} y={1190} s={0.5} />
    <Signal x={880} y={1150} s={1.0} state="off" />
    <g opacity={clamp((t - 0.8) / 0.3)}><circle cx={880} cy={1150 - 280} r={80} fill="#ff3b30" opacity={0.4} /></g>
    <Bean x={620} y={1880} s={0.8} t={t} mood={t > 1.2 ? 'smug' : 'neutral'} pose="idle" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  twist: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Signal x={300} y={1520} s={1.1} state="red" t={t} />
    <Bean x={780} y={1880} s={0.8} t={t} mood="smug" pose="point" body={BODY} flip />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.07},
  kavach: {C: ({t}) => <Frame><Defs /><SkyBG t={t} horizon={1000} />
    <Track y={1150} />
    <Train x={400 + clamp((t - 0.6) / 1.4) * 80} y={1190} s={0.65} />
    <g transform={`translate(400,1000) scale(${pop(fr(t), 0.3)})`}><Shield x={0} y={0} s={0.75} /></g>
    <Signal x={960} y={1150} s={0.75} state="red" t={t} />
    <Bean x={160} y={1880} s={0.8} t={t} mood="worried" pose="facepalm" body={BODY} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  test: {C: ({t}) => {
    const k = clamp(t / 2.0);
    return <Frame><Defs /><SkyBG t={t} horizon={1000} />
      <Track y={1150} />
      <Train x={100 + k * 150} y={1190} s={0.34} />
      <g transform="translate(1150,0) scale(-1,1)"><Train x={k * 324} y={1190} s={0.34} color="#ffe2a8" stripe="#2f6fd6" /></g>
      <Bean x={540} y={1880} s={0.8} t={t} mood="happy" pose="armsUp" body={BODY} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Train x={500} y={1250} s={0.62} />
    <Signal x={940} y={1250} s={0.8} state="red" t={t} />
    <Bean x={200} y={1880} s={0.8} t={t} mood="smug" pose="idle" body={BODY} />
    <Vignette /></Frame>, zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} />
    <g transform="translate(0,60)"><g stroke={INK} strokeWidth={SW} fill="#7f8796"><path d="M540,720 L440,1250 L640,1250 Z" /><rect x={500} y={690} width={80} height={40} /></g>
    <path d="M440,1250 L640,1250 M480,1050 L600,1050 M505,900 L575,900" stroke={INK} strokeWidth={10} /></g>
    <Bean x={540} y={1880} s={0.8} t={t} mood="shock" pose="point" body={BODY} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="What if every signal failed?" to={S('red')} color="#E3262B" />
      <BigText text="5" sub="SECONDS" from={0.05} to={S('red')} y={0.3} size={190} />
      <Burst at={wordT(tl, 'railway')} y={0.5} r={300} />
      <BigText text="4" sub="ALL LIGHTS RED" from={S('red') + 0.1} to={S('brake')} y={0.28} size={170} />
      <BigText text="3" sub="DRIVERS BRAKE" from={S('brake') + 0.1} to={S('lock')} y={0.28} size={170} />
      <BigText text="2" sub="INTERLOCKING" from={S('lock') + 0.1} to={S('dead')} y={0.28} size={170} />
      <BigText text="1" sub="DARK = RED" from={S('dead') + 0.1} to={S('twist')} y={0.28} size={170} />
      <KineticTitle text="FAIL = STOP" from={S('twist') + 0.15} to={S('kavach')} y={0.3} size={120} accent={['STOP']} />
      <StarBurst at={S('twist') + 0.9} y={0.45} />
      <Pill text="KAVACH" from={wordT(tl, 'kavach') - 0.1} to={S('test')} y={0.3} size={64} />
      <DrawArrow d="M560,820 C600,900 520,980 440,1020" from={S('kavach') + 1.2} dur={0.5} to={S('test')} />
      <BigText text="380 M" sub="APART" from={wordT(tl, 'eighty') - 0.6} to={S('end')} y={0.3} size={150} />
      <KineticTitle text="TRAINS STOP" from={S('end') + 0.1} to={S('next')} y={0.3} size={110} accent={['STOP']} />
      <BigText text="NEXT" sub="WHAT IF PHONE TOWERS WENT DARK?" from={S('next') + 0.05} y={0.3} size={140} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: S('hook') + 1.0, name: 'blip', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  for (const id of ['red', 'brake', 'lock', 'dead']) out.push({at: S(id) + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('brake') + 0.2, name: 'riser', vol: 0.3}, {at: S('lock') + 0.35, name: 'thud', vol: 0.5}, {at: S('dead') + 0.85, name: 'blip', vol: 0.4});
  out.push({at: S('twist') + 0.15, name: 'stamp', vol: 0.5}, {at: S('twist') + 0.9, name: 'ding', vol: 0.4});
  out.push({at: wordT(tl, 'kavach'), name: 'pop', vol: 0.5}, {at: S('kavach') + 1.2, name: 'whoosh', vol: 0.3});
  out.push({at: wordT(tl, 'eighty') - 0.6, name: 'impact', vol: 0.5});
  out.push({at: S('end') + 0.1, name: 'stamp', vol: 0.5}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatifrailsignals: EpisodeModule = {Visual, sfx};
