import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, INK, Label, PlainBG, SW, Vignette} from '../engine/Toon';
import {BigText, Burst, Counter, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const ROCK = '#9a7b5a';
const DECK = 900;
// arch: quadratic bezier from (200,1300) via (540,700) to (880,1300); x is linear in t
const archY = (x: number) => { const k = (x - 200) / 680; return 1300 - 1200 * k * (1 - k); };
const ARCH = 'M200,1300 Q540,700 880,1300';

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; color?: string; w?: number}> = ({x1, y1, x2, y2, color = '#E3262B', w = 16}) => {
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  return <g><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={w + 8} strokeLinecap="round" />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeLinecap="round" />
    <path d="M0,0 L-44,-28 L-44,28 Z" fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" transform={`translate(${x2},${y2}) rotate(${a})`} /></g>;
};

const Eiffel: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-150,0 Q-80,-450 -22,-775 L-8,-805 L8,-805 L22,-775 Q80,-450 150,0 L100,0 Q60,-130 0,-150 Q-60,-130 -100,0 Z" fill="#6b4a3a" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-70} y={-430} width={140} height={14} fill={INK} /><rect x={-48} y={-600} width={96} height={12} fill={INK} />
  </g>
);

const Gorge: React.FC<{t: number; arch?: number; columns?: boolean; glow?: boolean; sky?: string}> = ({t, arch = 0, columns = false, glow = false, sky}) => (
  <g>
    <PlainBG c1={sky ?? '#7fcbff'} c2="#eaf7ff" />
    <polygon points="0,1400 300,1100 560,1450 800,1150 1080,1400 1080,1800 0,1800" fill="#b9c4cf" opacity={0.7} />
    <polygon points={`0,${DECK} 215,${DECK} 200,1320 250,1760 0,1760`} fill={glow ? '#ffd23d' : ROCK} stroke={INK} strokeWidth={SW} />
    <polygon points={`1080,${DECK} 865,${DECK} 880,1320 830,1760 1080,1760`} fill={glow ? '#ffd23d' : ROCK} stroke={INK} strokeWidth={SW} />
    <rect x={0} y={1740} width={1080} height={200} fill="#3b86c9" />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${60 + i * 270 + Math.sin(t * 2 + i) * 20},1800 q40,-24 80,0 q40,24 80,0`} stroke="white" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.7} />)}
    {columns && [320, 430, 540, 650, 760].map((x) => <rect key={x} x={x - 12} y={DECK} width={24} height={archY(x) - DECK} fill="#c9ccd2" stroke={INK} strokeWidth={5} />)}
    {arch > 0 && <path d={ARCH} fill="none" stroke={INK} strokeWidth={50} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arch} />}
    {arch > 0 && <path d={ARCH} fill="none" stroke="#e8573c" strokeWidth={34} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arch} />}
    <rect x={0} y={DECK - 24} width={1080} height={34} fill="#555a63" stroke={INK} strokeWidth={SW} />
    <rect x={0} y={DECK - 30} width={1080} height={8} fill="#cfd3da" />
  </g>
);

const MiniTrain: React.FC<{x: number; s?: number}> = ({x, s = 0.32}) => (
  <g transform={`translate(${x},${DECK - 24}) scale(${s})`}>
    <path d="M-600,-300 L420,-300 Q600,-300 640,-120 L660,0 L-600,0 Z" fill="#f2f4f7" stroke={INK} strokeWidth={SW * 2} strokeLinejoin="round" />
    <rect x={-600} y={-110} width={1250} height={34} fill="#E3262B" />
    {Array.from({length: 5}, (_, i) => <rect key={i} x={-560 + i * 190} y={-250} width={130} height={110} rx={12} fill="#2b3f5c" />)}
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame2><Gorge t={t} arch={1} columns />
    <MiniTrain x={300 + t * 60} />
    <Bean x={90} y={DECK - 10} s={0.42} t={t} mood="shock" pose="armsUp" />
    <Vignette /></Frame2>, zoom: 0.06},
  name: {C: ({t}) => <Frame2><Gorge t={t} />
    <Eiffel x={540} y={1750} s={0.97} />
    <line x1={0} y1={DECK - 30} x2={1080} y2={DECK - 30} stroke="#ffd23d" strokeWidth={8} strokeDasharray="30 18" />
    <g transform={`translate(540,1900) `}><Label x={0} y={-30} text="EIFFEL TOWER" size={64} color="white" /></g>
    <Bean x={110} y={DECK - 10} s={0.7} t={t} mood="smug" pose="point" />
    <Vignette /></Frame2>, tr: 'whip', zoom: 0.05},
  gorge: {C: ({t}) => <Frame2><Gorge t={t} />
    {[0, 1, 2].map((i) => <rect key={i} x={380 + i * 150} y={DECK} width={34} height={clamp(t / 0.8 - i * 0.2) * 840} fill="#c9ccd2" stroke={INK} strokeWidth={5} />)}
    <Bean x={110} y={DECK - 10} s={0.7} t={t} mood="worried" pose="shrug" />
    <Vignette /></Frame2>, zoom: 0.06},
  arch: {C: ({t}) => <Frame2><Gorge t={t} arch={easeOut(clamp(t / 1.2))} columns={t > 1.2} />
    <Bean x={110} y={DECK - 10} s={0.7} t={t} mood="happy" pose="wave" />
    <Vignette /></Frame2>, tr: 'cut', zoom: 0.07},
  detail: {C: ({t}) => <Frame2><Gorge t={t} arch={1} columns />
    <Bean x={950} y={DECK - 10} s={0.7} t={t} mood="smug" pose="point" flip />
    <Vignette /></Frame2>, zoom: 0.1, oy: -40},
  weight: {C: ({t}) => <Frame2><Gorge t={t} arch={1} columns />
    <MiniTrain x={540} s={0.4} />
    {t > 0.3 && <g opacity={clamp((t - 0.3) / 0.2)}><Arrow x1={540} y1={DECK - 160} x2={540} y2={DECK + 10} /></g>}
    {t > 1.2 && <g transform={`translate(540,1250) scale(${pop(fr(t), 1.2)})`}><circle r={70} fill="white" stroke="#E3262B" strokeWidth={14} /><path d="M-40,-40 L40,40 M40,-40 L-40,40" stroke="#E3262B" strokeWidth={18} strokeLinecap="round" /></g>}
    <Vignette /></Frame2>, tr: 'cut', zoom: 0.06},
  squeeze: {C: ({t}) => <Frame2><Gorge t={t} arch={1} columns glow={t > 1.4} />
    <MiniTrain x={540} s={0.4} />
    {t > 0.2 && <g opacity={clamp((t - 0.2) / 0.3)}>
      <Arrow x1={400} y1={1010} x2={290} y2={1215} color="#ffd23d" /><Arrow x1={680} y1={1010} x2={790} y2={1215} color="#ffd23d" />
      <Arrow x1={270} y1={1250} x2={215} y2={1330} color="#ffd23d" /><Arrow x1={810} y1={1250} x2={865} y2={1330} color="#ffd23d" />
    </g>}
    <Vignette /></Frame2>, zoom: 0.07},
  compress: {C: ({t}) => {
    const sq = 1 - 0.18 * Math.min(1, t / 0.8) + Math.sin(t * 20) * 0.01;
    return <Frame2><PlainBG c1="#ffe9a8" c2="#f4b560" rays t={t} />
      <g transform="translate(540,900)">
        <rect x={-200 * sq - 10} y={-130} width={400 * sq + 20} height={260} fill="#6f7c8a" stroke={INK} strokeWidth={SW} rx={14} />
        <Arrow x1={-480} y1={0} x2={-200 * sq - 20} y2={0} /><Arrow x1={480} y1={0} x2={200 * sq + 20} y2={0} />
      </g>
      <Bean x={540} y={1860} s={0.55} t={t} mood="smug" pose="armsUp" />
      <Vignette /></Frame2>;
  }, tr: 'cut', zoom: 0.06},
  boxes: {C: ({t}) => <Frame2><PlainBG c1="#d6ecff" c2="#fff" />
    <g transform="translate(540,900)">
      <rect x={-330} y={-250} width={660} height={500} fill="#6f7c8a" stroke={INK} strokeWidth={SW + 3} rx={24} />
      <rect x={-290} y={-210} width={580} height={420} fill="#b9b3a6" stroke={INK} strokeWidth={6} rx={14} />
      {Array.from({length: 18}, (_, i) => <circle key={i} cx={-250 + (i * 83) % 500} cy={-150 + ((i * 59) % 300)} r={10 + (i % 3) * 5} fill="#8e887b" />)}
    </g>
    <Bean x={540} y={1860} s={0.55} t={t} mood="happy" pose="idle" />
    <Vignette /></Frame2>, tr: 'cut', zoom: 0.06},
  mount: {C: ({t}) => <Frame2><Gorge t={t} arch={1} columns glow={Math.sin(t * 6) > -0.3} />
    <MiniTrain x={540} s={0.4} />
    <Bean x={110} y={DECK - 10} s={0.7} t={t} mood="happy" pose="armsUp" />
    <Vignette /></Frame2>, tr: 'cut', zoom: 0.06},
  train: {C: ({t}) => <Frame2><Gorge t={t} arch={1} columns sky="#ffb06b" />
    <MiniTrain x={-250 + t * 330} s={0.45} />
    <Vignette /></Frame2>, tr: 'leak', zoom: 0.05},
  check: {C: ({t}) => <Frame2><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <path d="M150,1250 Q540,500 930,1250" fill="none" stroke={INK} strokeWidth={70} strokeLinecap="round" />
    <path d="M150,1250 Q540,500 930,1250" fill="none" stroke="#e8573c" strokeWidth={48} strokeLinecap="round" />
    <Bean x={540} y={1720} s={1.2} t={t} mood="smug" pose="point" />
    <Vignette /></Frame2>, zoom: 0.08},
});

const Frame2: React.FC<{children: React.ReactNode}> = ({children}) => <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}><Defs />{children}</svg>;

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <KineticTitle text="Why doesn't it fall?" from={0.15} to={S('name')} y={0.3} size={104} accent={['fall']} />
      <Counter toVal={359} suffix=" M" from={S('name') + 0.1} to={S('gorge')} dur={1.4} y={0.3} size={140} />
      <Pill text="NO PILLARS" from={S('gorge') + 0.1} to={S('arch')} y={0.3} />
      <Icon kind="cross" from={S('gorge') + 1.0} to={S('arch')} y={0.38} size={200} />
      <Pill text="ARCH" from={S('arch') + 1.2} to={S('detail')} y={0.3} />
      <KineticTitle text="THE HIDDEN DETAIL" from={S('detail') + 0.05} to={S('weight')} x={0.4} y={0.3} size={92} accent={['hidden']} mode="pop" maxWidth={760} />
      <DrawArrow d="M540,640 Q600,780 540,990" from={S('detail') + 0.6} dur={0.6} to={S('weight')} />
      <Pill text="COMPRESSION" from={wordT(tl, 'compression') - 0.1} to={S('boxes')} y={0.3} />
      <Pill text="STEEL + CONCRETE" from={S('boxes') + 0.05} to={wordT(tl, 'four', S('boxes')) - 0.1} y={0.3} size={50} />
      <BigText text="467 M" sub="ARCH SPAN" from={wordT(tl, 'four', S('boxes')) - 0.1} to={S('mount')} y={0.3} size={150} />
      <Pill text="MOUNTAINS" from={wordT(tl, 'mountains', S('mount')) - 0.1} to={S('train')} y={0.3} />
      <BigText text="2025" from={wordT(tl, 'twenty', S('train')) - 0.05} to={S('check')} y={0.3} size={170} />
      <StarBurst at={wordT(tl, 'twenty', S('train'))} x={0.5} y={0.3} />
      <Pill text="CHECK THE CURVE" from={S('check') + 0.1} y={0.3} size={52} />
      <Burst at={S('arch') + 1.2} y={0.55} r={280} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: 0.2, name: 'pop', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  for (let k = 0; k < 8; k++) out.push({at: S('name') + 0.1 + k * 0.16, name: 'tick', vol: 0.25});
  out.push({at: S('gorge') + 0.1, name: 'pop', vol: 0.45}, {at: S('gorge') + 1.0, name: 'stamp', vol: 0.5});
  out.push({at: S('arch') + 0.1, name: 'riser', vol: 0.3}, {at: S('arch') + 1.2, name: 'thud', vol: 0.6});
  out.push({at: S('detail') + 0.05, name: 'ding', vol: 0.4});
  out.push({at: S('weight') + 0.3, name: 'pop', vol: 0.4}, {at: S('weight') + 1.2, name: 'stamp', vol: 0.5});
  out.push({at: S('squeeze') + 0.2, name: 'blip', vol: 0.35}, {at: S('squeeze') + 1.4, name: 'ding', vol: 0.35});
  out.push({at: wordT(tl, 'compression') - 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('boxes') + 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'four', S('boxes')) - 0.1, name: 'impact', vol: 0.5});
  out.push({at: wordT(tl, 'mountains', S('mount')) - 0.1, name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'twenty', S('train')), name: 'ding', vol: 0.5});
  out.push({at: S('check') + 0.1, name: 'pop', vol: 0.4});
  return out;
};

export const chenab: EpisodeModule = {Visual, sfx};
