import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, easeIn, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const STORM = ['#3a3f66', '#1a1c33'] as const;
const BLUE = '#2f6fd6';

const Cloud: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x + Math.sin(t) * 12},${y}) scale(${s})`}>
    {[[-200, 0, 130], [-60, -60, 160], [100, -30, 150], [220, 20, 115], [20, 40, 150]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#4a4f78" stroke={INK} strokeWidth={SW} />)}
    {[[-200, 0, 126], [-60, -60, 156], [100, -30, 146], [220, 20, 111], [20, 40, 146]].map(([cx, cy, r], i) => <circle key={'f' + i} cx={cx} cy={cy} r={r} fill="#5c6191" />)}
  </g>
);

const zig = (x0: number, y0: number, x1: number, y1: number, n = 8, seed = 1) => {
  let d = `M${x0},${y0}`;
  for (let i = 1; i < n; i++) { const k = i / n; d += ` L${x0 + (x1 - x0) * k + Math.sin(i * 7.3 + seed) * 55},${y0 + (y1 - y0) * k}`; }
  return d + ` L${x1},${y1}`;
};

const Bolt: React.FC<{d: string; t: number; on?: boolean; w?: number}> = ({d, t, on = true, w = 26}) => {
  if (!on) return null;
  const f = 0.75 + 0.25 * Math.sin(t * 50);
  return <g opacity={f}><path d={d} fill="none" stroke="#ffd23d" strokeWidth={w + 24} strokeLinejoin="round" opacity={0.35} /><path d={d} fill="none" stroke="#fffbe0" strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" /></g>;
};

const Ground: React.FC<{y?: number}> = ({y = 1500}) => (
  <g><rect x={0} y={y} width={1080} height={1920 - y} fill="#4f8a3f" stroke={INK} strokeWidth={SW} /><rect x={0} y={y + 40} width={1080} height={1920 - y} fill="#6b4a2c" opacity={0.0} /></g>
);

/** House, base-centre at (x,y). width 460, wall 300 high, roof peak at -470. */
const House: React.FC<{x: number; y: number; s?: number; rod?: boolean; burnt?: boolean; cut?: boolean; t?: number}> = ({x, y, s = 1, rod, burnt, cut, t = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-230} y={-300} width={460} height={300} fill={burnt ? '#b7a08a' : '#f0d7b0'} stroke={INK} strokeWidth={SW} />
    {!cut && <rect x={-45} y={-170} width={90} height={170} rx={8} fill="#7a5233" stroke={INK} strokeWidth={6} />}
    <rect x={-190} y={-250} width={100} height={100} fill="#a9dcff" stroke={INK} strokeWidth={6} />
    <rect x={90} y={-250} width={100} height={100} fill={burnt ? '#ffcf5a' : '#a9dcff'} stroke={INK} strokeWidth={6} />
    <rect x={120} y={-470} width={60} height={110} fill="#b5523b" stroke={INK} strokeWidth={SW} />
    <path d="M-280,-300 L0,-490 L280,-300 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {rod && <g><line x1={0} y1={-490} x2={0} y2={-640} stroke="#c9ced6" strokeWidth={12} strokeLinecap="round" /><circle cx={0} cy={-650} r={14} fill="#e8edf5" stroke={INK} strokeWidth={5} /><line x1={0} y1={-490} x2={0} y2={-500} stroke={INK} strokeWidth={5} /></g>}
  </g>
);

const Steam: React.FC<{x: number; y: number; t: number; from: number}> = ({x, y, t, from}) => {
  if (t < from) return null;
  return <g>{[0, 1, 2].map((i) => { const k = ((t - from) * 1.4 + i * 0.33) % 1; return <circle key={i} cx={x + Math.sin(k * 6 + i) * 20} cy={y - k * 160} r={24 + k * 40} fill="white" opacity={0.85 * (1 - k)} />; })}</g>;
};

const Tv: React.FC<{x: number; y: number; s?: number; dead?: boolean; t: number}> = ({x, y, s = 1, dead, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-150} y={-200} width={300} height={200} rx={16} fill="#2a2d3a" stroke={INK} strokeWidth={SW} />
    <rect x={-128} y={-180} width={256} height={150} rx={8} fill={dead ? '#111' : '#7fd0ff'} />
    {dead && <Label x={0} y={-90} text="X X" size={70} color="#888" />}
    {dead && [0, 1, 2].map((i) => { const k = (t * 0.9 + i * 0.33) % 1; return <circle key={i} cx={-40 + i * 40} cy={-210 - k * 130} r={16 + k * 28} fill="#777" opacity={0.7 * (1 - k)} />; })}
    <rect x={-60} y={0} width={120} height={20} fill="#2a2d3a" stroke={INK} strokeWidth={5} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG c1={STORM[0]} c2={STORM[1]} />
    <Cloud x={540} y={480} s={1.4} t={t} />
    <Bolt d={zig(520, 640, 560, 1180, 9, 2)} t={t} />
    <Ground y={1500} />
    <House x={560} y={1500} s={1.15} t={t} />
    <Bean x={170} y={1790} s={1.1} t={t} mood="worried" pose="idle" body={BLUE} />
    <Vignette /></Frame>, zoom: 0.07},
  ground: {C: ({t}) => {
    const stop = 1100 + Math.sin(t * 3) * 10;
    return <Frame><Defs /><PlainBG c1={STORM[0]} c2={STORM[1]} />
      <Cloud x={540} y={500} s={1.4} t={t} />
      <Bolt d={zig(540, 640, 540, stop, 6, 4)} t={t} />
      <Ground y={1500} />
      <g transform={`translate(540,1350)`} opacity={clamp((t - 0.3) / 0.3)}><Label x={0} y={0} text="?" size={260} color="#ffc83d" /></g>
      <Bean x={800} y={1790} s={1.25} t={t} mood="worried" pose="point" body={BLUE} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.08},
  one: {C: ({t}) => <Frame><Defs /><PlainBG c1={STORM[0]} c2={STORM[1]} />
    <Cloud x={540} y={420} s={1.2} t={t} />
    <Bolt d={zig(560, 560, 540, 1000, 7, 6)} t={t} on={t > 0.3} />
    <Ground y={1500} />
    <House x={540} y={1500} s={1.15} t={t} />
    {t > 0.4 && <g transform={`translate(540,990) scale(${pop(fr(t), 0.4)})`}><path d="M0,-70 L30,-20 L80,-30 L40,10 L70,60 L10,40 L-30,80 L-30,20 L-80,10 L-30,-20 Z" fill="#ffd23d" stroke={INK} strokeWidth={5} /></g>}
    <Bean x={170} y={1800} s={1.0} t={t} mood={t > 0.4 ? 'shock' : 'worried'} pose={t > 0.4 ? 'armsUp' : 'idle'} body={BLUE} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  two: {C: ({t}) => {
    const k = clamp((t - 0.3) / 1.3);
    const path = 'M540,560 L540,900 L300,900 L300,1330 L780,1330 L780,1500';
    return <Frame><Defs /><PlainBG c1="#2b2f4d" c2="#14152a" />
      {/* cutaway house */}
      <rect x={160} y={720} width={760} height={880} fill="#f0d7b0" stroke={INK} strokeWidth={SW} />
      <path d="M110,720 L540,470 L970,720 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={160} y={1480} width={760} height={30} fill="#7a5233" />
      <path d="M200,1000 L200,1500" stroke="#6d93c9" strokeWidth={22} /><path d="M880,1000 L880,1500" stroke="#6d93c9" strokeWidth={22} />
      <path d={path} fill="none" stroke="#6b4a2c" strokeWidth={14} />
      <path d={path} fill="none" stroke="#ffd23d" strokeWidth={16} pathLength={1} strokeDasharray={`${k} 1`} />
      {[[300, 1000], [780, 1100]].map(([bx, by], i) => <g key={i} transform={`translate(${bx},${by})`}><circle r={44} fill={k > 0.4 + i * 0.3 ? '#fff6a8' : '#d9d9d9'} stroke={INK} strokeWidth={6} /></g>)}
      <Label x={290} y={1450} text="WIRES" size={44} color="#6b4a2c" />
      <Label x={700} y={1250} text="PIPES" size={44} color="#3a5f94" />
      <Bean x={540} y={1900} s={0.5} t={t} mood="scream" pose="armsUp" body={BLUE} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  three: {C: ({t, T}) => {
    const s0 = T - t; const st = wordT(tl, 'steam', s0) - s0;
    const burst = clamp((t - st) / 0.35);
    return <Frame><Defs /><PlainBG c1="#ffd9a0" c2="#c9803c" />
      {/* brick wall that bursts */}
      <rect x={200} y={760} width={680} height={560} fill="#5a3a24" stroke={INK} strokeWidth={SW} />
      <g transform={`translate(540,1000)`}>
        {Array.from({length: 24}, (_, i) => { const r = (i / 6) | 0, c = i % 6; const dx = (c - 2.5) * burst * 40, dy = (r - 1.5) * burst * 30 + easeIn(burst) * 120 * (r % 2 ? 1 : 0.5);
          return <rect key={i} x={-300 + c * 100 + (r % 2) * 20 + dx} y={-200 + r * 70 + dy} width={96} height={64} fill="#c4623d" stroke={INK} strokeWidth={5} transform={`rotate(${burst * (i % 3 - 1) * 18},${-250 + c * 100 + dx},${-170 + r * 70 + dy})`} />; })}
      </g>
      <Steam x={460} y={1000} t={t} from={st} /><Steam x={640} y={1050} t={t} from={st + 0.15} />
      <Tv x={300} y={1720} s={0.75} dead={t > st + 0.9} t={t} />
      <Bean x={800} y={1880} s={0.8} t={t} mood={t > st ? 'scream' : 'shock'} pose="armsUp" body={BLUE} />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.06},
  twist: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a62" c2="#120c24" rays t={t} />
    <Bean x={540} y={2120} s={2.2} t={t} mood="smug" pose="point" body={BLUE} />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.12},
  rod: {C: ({t}) => {
    const hit = 0.6;
    return <Frame><Defs /><PlainBG c1={STORM[0]} c2={STORM[1]} />
      <Cloud x={540} y={380} s={1.1} t={t} />
      <Bolt d={zig(540, 520, 560, 880, 6, 3)} t={t} on={t > hit} />
      <rect x={0} y={1500} width={1080} height={420} fill="#4f8a3f" stroke={INK} strokeWidth={SW} />
      <rect x={0} y={1560} width={1080} height={360} fill="#6b4a2c" />
      <House x={560} y={1500} s={0.95} rod t={t} />
      {/* copper cable down the outside wall into the earth */}
      <path d="M560,1034 L300,1215 L300,1700" fill="none" stroke="#e08a3c" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M560,1034 L300,1215 L300,1700" fill="none" stroke="#ffd23d" strokeWidth={10} pathLength={1} strokeDasharray={`${clamp((t - hit) / 0.8)} 1`} />
      <rect x={240} y={1700} width={120} height={50} rx={8} fill="#e08a3c" stroke={INK} strokeWidth={5} />
      <Bean x={940} y={1500} s={0.6} t={t} mood="happy" pose="wave" body={BLUE} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  safe: {C: ({t}) => <Frame><Defs /><PlainBG c1="#2b2f4d" c2="#14152a" />
    <rect x={160} y={720} width={760} height={880} fill="#f0d7b0" stroke={INK} strokeWidth={SW} />
    <path d="M110,720 L540,470 L970,720 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <line x1={540} y1={475} x2={540} y2={330} stroke="#c9ced6" strokeWidth={14} strokeLinecap="round" />
    <Bolt d={zig(540, 60, 540, 320, 5, 9)} t={t} />
    <path d="M540,475 L110,720 L45,740 L45,1560" fill="none" stroke="#e08a3c" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M540,475 L110,720 L45,740 L45,1560" fill="none" stroke="#ffd23d" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" opacity={0.5 + 0.5 * Math.sin(t * 20)} />
    <rect x={0} y={1500} width={1080} height={420} fill="#6b4a2c" />
    <Bean x={540} y={1500} s={0.9} t={t} mood="smug" pose="idle" body={BLUE} />
    <Vignette /></Frame>, zoom: 0.07},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <rect x={0} y={1500} width={1080} height={420} fill="#4f8a3f" stroke={INK} strokeWidth={SW} />
    <House x={560} y={1500} s={1.0} rod t={t} />
    <path d="M560,1010 L280,1200 L280,1640" fill="none" stroke="#e08a3c" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
    <Bean x={160} y={1800} s={1.1} t={t} mood="happy" pose="wave" body={BLUE} />
    <Vignette /></Frame>, zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#0b1030" c2="#1d2a5a" rays t={t} />
    <g transform="translate(540,960)"><circle r={200} fill="#e8e8d8" stroke={INK} strokeWidth={SW} opacity={1 - clamp((t - 0.6) / 0.8) * 0.8} />{[[-60, -50, 38], [70, 30, 52], [-30, 90, 28]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#c8c8b4" />)}</g>
    <Bean x={540} y={1900} s={1.1} t={t} mood="worried" pose="idle" body={BLUE} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <BigText text="5x HOTTER" sub="THAN THE SUN'S SURFACE" from={0.05} to={S('ground')} y={0.27} size={160} />
      <Burst at={wordT(tl, 'five')} y={0.5} r={300} />
      <Banner text="What if lightning never touched the ground?" to={S('one')} color="#1d1d22" />
      <BigText text="1" sub="IT HITS YOUR ROOF" from={S('one') + 0.1} to={S('two')} y={0.28} size={170} />
      <BigText text="2" sub="WIRES + PIPES" from={S('two') + 0.1} to={S('three')} y={0.28} size={170} />
      <BigText text="3" sub="BRICKS BURST" from={S('three') + 0.1} to={wordT(tl, 'steam')} y={0.28} size={170} />
      <StarBurst at={wordT(tl, 'steam')} y={0.55} />
      <KineticTitle text="IT ALWAYS REACHES GROUND" from={S('twist') + 0.2} to={S('rod')} y={0.3} size={96} accent={['GROUND']} />
      <Pill text="LIGHTNING ROD" from={S('rod') + 0.1} to={S('safe')} y={0.3} />
      <DrawArrow d="M900,1000 Q820,880 620,890" from={S('rod') + 0.8} dur={0.6} to={S('safe')} />
      <Pill text="SAFE PATH TO EARTH" from={wordT(tl, 'metal') - 0.1} to={S('end')} y={0.3} size={48} color="#ffffff" />
      <KineticTitle text="ROD = SAFE PATH" from={S('end') + 0.1} to={S('next')} y={0.3} size={100} accent={['SAFE']} />
      <BigText text="NEXT" sub="THE MOON VANISHES?" from={S('next') + 0.05} y={0.3} size={150} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}, {at: wordT(tl, 'five'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('ground') + 0.3, name: 'riser', vol: 0.3});
  for (const id of ['one', 'two', 'three']) out.push({at: S(id) + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('one') + 0.4, name: 'impact', vol: 0.7});
  for (let k = 0; k < 6; k++) out.push({at: S('two') + 0.3 + k * 0.2, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'steam'), name: 'thud', vol: 0.6}, {at: wordT(tl, 'steam') + 0.9, name: 'blip', vol: 0.3});
  out.push({at: S('twist') + 0.2, name: 'ding', vol: 0.4}, {at: S('rod') + 0.1, name: 'pop', vol: 0.45}, {at: S('rod') + 0.6, name: 'impact', vol: 0.6});
  out.push({at: wordT(tl, 'metal') - 0.1, name: 'pop', vol: 0.4});
  out.push({at: S('end') + 0.1, name: 'stamp', vol: 0.5}, {at: S('end') + 0.15, name: 'ding', vol: 0.4}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatiflightning: EpisodeModule = {Visual, sfx};
