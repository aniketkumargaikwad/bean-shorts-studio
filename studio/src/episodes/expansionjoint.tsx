import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const HOT = {top: '#ff9f4a', bottom: '#ffe8b8', ground: '#4aa3d8', hills: '#e0a868'};
const DAY = {top: '#6ec3f5', bottom: '#d6f0ff', ground: '#4aa3d8', hills: '#9bc85a'};
const fr = (t: number) => Math.round(t * FPS);
const HARD = '#f08a3c';

/** Side view of a bridge: deck at height y, a gap in the middle, three pillars. */
const Bridge: React.FC<{y: number; gap: number; arrows?: boolean; t?: number}> = ({y, gap, arrows, t = 0}) => {
  const lw = 540 - gap / 2 + 40, rx = 540 + gap / 2;
  const posts = (x0: number, x1: number) => Array.from({length: Math.floor((x1 - x0) / 90) + 1}, (_, i) => x0 + i * 90).filter((x) => x <= x1);
  const pulse = Math.sin(t * 8) * 10;
  return (
    <g>
      {[160, 540, 920].map((px) => <g key={px}><rect x={px - 50} y={y + 50} width={100} height={1720 - y - 50} fill="#b4bac4" stroke={INK} strokeWidth={SW} /><rect x={px - 70} y={y + 50} width={140} height={34} fill="#9aa1ad" stroke={INK} strokeWidth={SW} /></g>)}
      <rect x={-40} y={y} width={lw} height={60} fill="#6a7180" stroke={INK} strokeWidth={SW} />
      <rect x={rx} y={y} width={1160 - rx} height={60} fill="#6a7180" stroke={INK} strokeWidth={SW} />
      {posts(20, 480).map((x) => <line key={'a' + x} x1={x} y1={y} x2={x} y2={y - 70} stroke={INK} strokeWidth={8} />)}
      {posts(600, 1060).map((x) => <line key={'b' + x} x1={x} y1={y} x2={x} y2={y - 70} stroke={INK} strokeWidth={8} />)}
      <line x1={0} y1={y - 70} x2={540 - gap / 2} y2={y - 70} stroke={INK} strokeWidth={10} />
      <line x1={rx} y1={y - 70} x2={1080} y2={y - 70} stroke={INK} strokeWidth={10} />
      {arrows && <g>
        <path d={`M${420 + pulse},${y - 150} l90,0 l-26,-34 m26,34 l-26,34`} fill="none" stroke="#E3262B" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${660 - pulse},${y - 150} l-90,0 l26,-34 m-26,34 l26,34`} fill="none" stroke="#E3262B" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
      </g>}
    </g>
  );
};

const Sun: React.FC<{x: number; y: number; r: number; t: number}> = ({x, y, r, t}) => (
  <g>
    {Array.from({length: 12}, (_, i) => <line key={i} x1={x + Math.cos(i * Math.PI / 6 + t) * (r + 20)} y1={y + Math.sin(i * Math.PI / 6 + t) * (r + 20)} x2={x + Math.cos(i * Math.PI / 6 + t) * (r + 70)} y2={y + Math.sin(i * Math.PI / 6 + t) * (r + 70)} stroke="#ffb400" strokeWidth={16} strokeLinecap="round" />)}
    <circle cx={x} cy={y} r={r} fill="#ffd23d" stroke={INK} strokeWidth={SW} />
    <path d={`M${x - r * 0.4},${y - 8} q${r * 0.15},${r * 0.2} ${r * 0.3},0 M${x + r * 0.1},${y - 8} q${r * 0.15},${r * 0.2} ${r * 0.3},0`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
  </g>
);

const Cloudy: React.FC = () => null;

const Stars: React.FC<{t: number}> = ({t}) => <g fill="#fff">{Array.from({length: 26}, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={80 + ((i * 331) % 900)} r={3 + (i % 3)} opacity={0.5 + 0.5 * Math.sin(t * 2 + i)} />)}</g>;

/** Close-up of a road gap: two slabs, void, rubber seal option. */
const Slabs: React.FC<{y: number; gap: number; seal?: boolean}> = ({y, gap, seal}) => (
  <g>
    <rect x={-40} y={y} width={540 - gap / 2 + 40} height={170} fill="#7b8291" stroke={INK} strokeWidth={SW} />
    <rect x={540 + gap / 2} y={y} width={1160 - (540 + gap / 2)} height={170} fill="#7b8291" stroke={INK} strokeWidth={SW} />
    <rect x={-40} y={y - 16} width={540 - gap / 2 + 40} height={26} fill="#2f3138" stroke={INK} strokeWidth={5} />
    <rect x={540 + gap / 2} y={y - 16} width={1160 - (540 + gap / 2)} height={26} fill="#2f3138" stroke={INK} strokeWidth={5} />
    <rect x={540 - gap / 2} y={y + 10} width={gap} height={160} fill="#3aa0dc" opacity={0.0} />
    {seal && <path d={`M${540 - gap / 2},${y + 20} l${gap / 4},40 l${gap / 4},-40 l${gap / 4},40 l${gap / 4},-40 l0,120 l${-gap / 4},-40 l${-gap / 4},40 l${-gap / 4},-40 l${-gap / 4},40 Z`} fill="#ffc83d" stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
  </g>
);

const Car: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y - Math.abs(Math.sin(t * 14)) * 4}) scale(${s})`}>
    <path d="M-120,0 L-120,-60 L-70,-70 L-40,-120 L70,-120 L100,-70 L130,-60 L130,0 Z" fill="#E3262B" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-30,-110 L65,-110 L88,-72 L-50,-72 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    {[-70, 75].map((wx) => <circle key={wx} cx={wx} cy={0} r={28} fill="#2a2a2a" stroke={INK} strokeWidth={5} />)}
  </g>
);

const Combs: React.FC<{g: number}> = ({g}) => {
  const rows = 10, h = 80, top = 880;
  return (
    <g>
      <rect x={-40} y={top - 20} width={540 + g} height={rows * h + 40} fill="#5f6572" stroke={INK} strokeWidth={SW} opacity={0} />
      <rect x={-40} y={top} width={260 + g} height={rows * h} fill="#9aa3b2" stroke={INK} strokeWidth={SW} />
      <rect x={860 + g} y={top} width={300} height={rows * h} fill="#9aa3b2" stroke={INK} strokeWidth={SW} />
      {Array.from({length: rows / 2}, (_, i) => <rect key={'l' + i} x={220 + g} y={top + i * 2 * h + 6} width={340} height={h - 12} fill="#c4ccd9" stroke={INK} strokeWidth={6} />)}
      {Array.from({length: rows / 2}, (_, i) => <rect key={'r' + i} x={520 + g} y={top + (i * 2 + 1) * h + 6} width={340} height={h - 12} fill="#e3b04a" stroke={INK} strokeWidth={6} />)}
    </g>
  );
};

const kink = (x: number, k: number) => k * Math.exp(-(((x - 540) / 190) ** 2));

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...HOT} sun={false} horizon={1500} hills="#e0a868" />
    <Sun x={870} y={390} r={90} t={t} />
    <Bridge y={1350} gap={40 - clamp(t / 2) * 26} arrows t={t} />
    <Bean x={230} y={1350} s={0.85} t={t} mood="shock" pose="armsUp" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.08},
  why: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...HOT} sun={false} horizon={1500} hills="#e0a868" />
    <g transform={`translate(${Math.sin(t * 50) * 4},0)`}><Bridge y={1050} gap={14} arrows t={t} /></g>
    <Bean x={850} y={1900} s={0.85} t={t} mood="worried" pose="shrug" hair="spiky" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  gap: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Slabs y={1050} gap={110} />
    <rect x={485} y={1070} width={110} height={160} fill="#2b2f3a" />
    <Car x={-200 + clamp(t / 1.6) * 1500} y={1034} s={1.1} t={t} />
    <Bean x={220} y={1760} s={1.1} t={t} mood="smug" pose="point" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.07},
  heat: {C: ({t, d}) => {
    const k = easeOut(clamp(t / (d * 0.8))); const col = `rgb(${Math.round(130 + 120 * k)},${Math.round(150 - 70 * k)},${Math.round(185 - 130 * k)})`;
    return <Frame><Defs /><SkyBG t={t} {...HOT} sun={false} horizon={1500} hills="#e0a868" />
      <Sun x={850} y={330} r={100} t={t} />
      <rect x={90} y={1020} width={760} height={120} fill="none" stroke="#fff" strokeWidth={8} strokeDasharray="26 18" />
      <rect x={90} y={1020} width={760 + 150 * k} height={120} rx={10} fill={col} stroke={INK} strokeWidth={SW} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${200 + i * 160},${960 - ((t * 60 + i * 40) % 60)} q20,-24 0,-48 t0,-48`} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.7 * k} />)}
      <Bean x={820} y={1900} s={0.85} t={t} mood={k > 0.5 ? 'sick' : 'worried'} pose="idle" hair="short" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'fade', zoom: 0.06},
  add: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <rect x={30} y={900} width={90} height={300} fill="#b4bac4" stroke={INK} strokeWidth={SW} />
    <rect x={960} y={900} width={90} height={300} fill="#b4bac4" stroke={INK} strokeWidth={SW} />
    <rect x={120} y={1000} width={840} height={100} fill="#8b93a1" stroke={INK} strokeWidth={SW} />
    {Array.from({length: 24}, (_, i) => t > 0.15 + i * 0.045 && <g key={i} transform={`translate(${135 + i * 34},1050) scale(${pop(fr(t), 0.15 + i * 0.045)})`}><rect x={-12} y={-34} width={24} height={68} rx={4} fill="#ffc83d" stroke={INK} strokeWidth={4} /></g>)}
    {t > 1.3 && [0, 1].map((i) => <path key={i} d={i ? 'M880,1230 l-80,0 l24,-30 m-24,30 l24,30' : 'M200,1230 l80,0 l-24,-30 m24,30 l-24,30'} fill="none" stroke="#E3262B" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />)}
    <Bean x={540} y={1900} s={0.85} t={t} mood="scream" pose="armsUp" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.06},
  buckle: {C: ({t, d}) => {
    const k = easeOut(clamp(t / (d * 0.5))); const b = 360 * k;
    return <Frame><Defs /><SkyBG t={t} {...HOT} sun={false} horizon={1500} hills="#e0a868" />
      <g transform={`translate(${Math.sin(t * 60) * 5 * k},0)`}>
        <rect x={-30} y={900} width={130} height={850} fill="#b4bac4" stroke={INK} strokeWidth={SW} />
        <rect x={980} y={900} width={130} height={850} fill="#b4bac4" stroke={INK} strokeWidth={SW} />
        <path d={`M80,1120 Q540,${1120 - b * 1.5} 1000,1120`} fill="none" stroke={INK} strokeWidth={84} strokeLinecap="round" />
        <path d={`M80,1120 Q540,${1120 - b * 1.5} 1000,1120`} fill="none" stroke="#6a7180" strokeWidth={68} strokeLinecap="round" />
        {k > 0.5 && <path d={`M520,${1120 - b * 0.74 - 30} l30,30 l-30,24 l36,36`} fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
        {k > 0.7 && <path d={`M330,${1120 - b * 0.55} l-22,36 l28,16`} fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
      </g>
      <Bean x={540} y={1900} s={0.85} t={t} mood="scream" pose="armsUp" hair="short" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.07},
  engineers: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1500} />
    <Bridge y={1100} gap={14 + easeOut(clamp((t - 0.3) / 0.6)) * 90} />
    <Bean x={300} y={1800} s={1.25} t={t} mood="smug" pose="point" hair="helmet" body={HARD} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  term: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Slabs y={1020} gap={150} seal />
    <Bean x={900} y={1860} s={0.8} t={t} mood="happy" pose="wave" hair="helmet" body={HARD} />
    <Vignette /></Frame>, zoom: 0.08},
  comb: {C: ({t}) => {
    const g = Math.sin(t * 3) * 60;
    return <Frame><Defs /><PlainBG c1="#e6ecf5" c2="#9fb0c8" />
      <Combs g={g} />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.05},
  rail: {C: ({t, d}) => {
    const gx = 540, tx = -500 + clamp(t / d) * 1900;
    return <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1250} ground="#a59678" hills="#9bc85a" />
      <line x1={0} y1={1195} x2={1080} y2={1195} stroke={INK} strokeWidth={12} />
      <Train x={tx} y={1155} s={0.5} color="#f2f4f7" stripe="#2f6fd6" />
      <circle cx={540} cy={1560} r={330} fill="#c9b78f" stroke={INK} strokeWidth={14} />
      <clipPath id="mag"><circle cx={540} cy={1560} r={316} /></clipPath>
      <g clipPath="url(#mag)">
        {Array.from({length: 5}, (_, i) => <rect key={i} x={260 + i * 150} y={1500} width={100} height={300} fill="#7a5233" stroke={INK} strokeWidth={5} />)}
        <rect x={150} y={1480} width={360 - 0} height={70} fill="#aab2bd" stroke={INK} strokeWidth={SW} />
        <rect x={570} y={1480} width={360} height={70} fill="#aab2bd" stroke={INK} strokeWidth={SW} />
        <rect x={430} y={1500} width={220} height={30} fill="#7b8291" stroke={INK} strokeWidth={5} />
        <circle cx={470} cy={1515} r={9} fill={INK} /><circle cx={610} cy={1515} r={9} fill={INK} />
      </g>
      <Bean x={965} y={1880} s={0.5} t={t} mood="happy" pose="wave" hair="short" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, zoom: 0.05},
  sun: {C: ({t, d}) => {
    const k = easeOut(clamp(t / (d * 0.6))) * 230;
    const xs = Array.from({length: 23}, (_, i) => -20 + i * 50);
    const rail = (off: number) => xs.map((x, i) => `${i ? 'L' : 'M'}${x},${1080 + off - kink(x, k)}`).join(' ');
    return <Frame><Defs /><PlainBG c1="#e9d6a8" c2="#b9a173" />
      <Sun x={920} y={300} r={90} t={t} />
      {xs.map((x) => <rect key={x} x={x - 12} y={1080 - kink(x, k) - 20} width={26} height={150} fill="#7a5233" stroke={INK} strokeWidth={5} />)}
      <path d={rail(0)} fill="none" stroke={INK} strokeWidth={26} strokeLinejoin="round" /><path d={rail(0)} fill="none" stroke="#c9ced6" strokeWidth={14} strokeLinejoin="round" />
      <path d={rail(110)} fill="none" stroke={INK} strokeWidth={26} strokeLinejoin="round" /><path d={rail(110)} fill="none" stroke="#c9ced6" strokeWidth={14} strokeLinejoin="round" />
      <Bean x={540} y={1900} s={0.85} t={t} mood="shock" pose="armsUp" hair="short" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.07},
  night: {C: ({t}) => <Frame><Defs />
    <rect width={1080} height={1920} fill="#14204a" /><Stars t={t} />
    <circle cx={820} cy={330} r={90} fill="#fff6c8" /><circle cx={860} cy={310} r={80} fill="#14204a" />
    <rect y={1500} width={1080} height={420} fill="#1d3a6b" />
    <Bridge y={1350} gap={20 + (Math.sin(t * 3) * 0.5 + 0.5) * 40} />
    <Bean x={230} y={1350} s={0.85} t={t} mood="sleep" pose="idle" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} horizon={1500} />
    <Bridge y={1000} gap={50} />
    <Bean x={540} y={1900} s={0.85} t={t} mood="smug" pose="idle" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.08},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#2a3a6b" c2="#0b1020" />
    <Stars t={t} />
    {Array.from({length: 22}, (_, i) => <circle key={i} cx={(i * 211 + t * 30) % 1080} cy={((i * 173 + t * 160) % 1500) + 300} r={6 + (i % 3) * 2} fill="#fff" opacity={0.8} />)}
    {[130, 950].map((x) => <g key={x}><rect x={x - 22} y={1000} width={44} height={720} fill="#7a5233" stroke={INK} strokeWidth={SW} /><rect x={x - 90} y={1010} width={180} height={26} fill="#7a5233" stroke={INK} strokeWidth={SW} /></g>)}
    <path d={`M130,1030 Q540,${1030 + 330 - clamp(t / 2) * 150} 950,1030`} fill="none" stroke="#e6ecf5" strokeWidth={10} />
    <Bean x={540} y={1900} s={0.85} t={t} mood="worried" pose="idle" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const sun0 = S('sun');
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Why don't bridges tear themselves apart?" to={S('gap')} color="#1d1d22" />
      <BigText text="+50 CM" from={0.1} to={S('gap')} y={0.3} size={160} />
      <Pill text="GAP" from={wordT(tl, 'gap', S('gap')) - 0.1} to={S('heat')} y={0.3} />
      <Pill text="COLD" from={S('heat') + 0.05} to={wordT(tl, 'summer', S('heat'))} y={0.3} color="#8fd0ff" />
      <Pill text="HOT" from={wordT(tl, 'summer', S('heat'))} to={S('add')} y={0.3} color="#ff9a6b" />
      <Pill text="1 KM" from={S('add') + 0.1} to={S('buckle')} y={0.3} />
      <StarBurst at={wordT(tl, 'cracks', S('buckle'))} x={0.5} y={0.38} />
      <Pill text="LEAVE A GAP" from={S('engineers') + 0.1} to={S('term')} y={0.3} />
      <KineticTitle text="EXPANSION JOINT" from={wordT(tl, 'expansion', S('term'))} to={S('comb')} y={0.3} size={120} accent={['expansion', 'joint', 'एक्सपेंशन', 'जॉइंट']} />
      <DrawArrow d="M120,780 L960,780" from={wordT(tl, 'interlock', S('comb'))} dur={0.7} to={S('rail')} />
      <Pill text="RAIL GAP" from={wordT(tl, 'gap', S('rail')) - 0.1} to={S('sun')} y={0.3} />
      <Pill text="SUN KINK" from={wordT(tl, 'bend', sun0) - 0.1} to={S('night')} y={0.3} color="#ff9a6b" />
      <StarBurst at={wordT(tl, 'breathes', S('night'))} x={0.5} y={0.62} />
      <Icon kind="check" from={S('end') + 0.2} to={S('next')} y={0.3} size={240} />
      <Pill text="NEXT: POWER LINES" from={S('next') + 0.1} y={0.3} size={52} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}, {at: 0.12, name: 'stamp', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('why') + 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'gap', S('gap')) - 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('heat') + 0.1, name: 'riser', vol: 0.3}, {at: wordT(tl, 'summer', S('heat')), name: 'pop', vol: 0.5});
  for (let i = 0; i < 12; i++) out.push({at: S('add') + 0.15 + i * 0.09, name: 'tick', vol: 0.25});
  out.push({at: S('add') + 1.3, name: 'thud', vol: 0.5});
  out.push({at: S('buckle') + 0.3, name: 'riser', vol: 0.35}, {at: wordT(tl, 'cracks', S('buckle')), name: 'impact', vol: 0.6});
  out.push({at: S('engineers') + 0.1, name: 'pop', vol: 0.5}, {at: S('engineers') + 0.4, name: 'ding', vol: 0.35});
  out.push({at: wordT(tl, 'expansion', S('term')), name: 'stamp', vol: 0.6});
  for (let i = 0; i < 6; i++) out.push({at: wordT(tl, 'interlock', S('comb')) + i * 0.25, name: 'tick', vol: 0.3});
  for (let i = 0; i < 4; i++) out.push({at: S('rail') + 1.0 + i * 0.55, name: 'thud', vol: 0.3});
  out.push({at: wordT(tl, 'gap', S('rail')) - 0.1, name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'bend', S('sun')) - 0.1, name: 'impact', vol: 0.55});
  out.push({at: wordT(tl, 'breathes', S('night')), name: 'ding', vol: 0.35});
  out.push({at: S('end') + 0.2, name: 'ding', vol: 0.45}, {at: S('next') + 0.1, name: 'pop', vol: 0.45});
  return out;
};

export const expansionjoint: EpisodeModule = {Visual, sfx};
