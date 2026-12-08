import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, StreetBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const MOL = '#5a2e12';
const MOL2 = '#7d4520';
const MOLHI = '#a8672f';
const fr = (t: number) => Math.round(t * FPS);
const COAT = {hair: 'cap' as const, hairColor: '#4a3a2a', body: '#8a5a3a'};

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number}> = ({t, at, x, y, text, color = '#E3262B', rot = -12, size = 120}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const s = 2.4 - 1.4 * easeOut(p);
  const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.88} stroke={color} strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color={color} />
  </g>;
};

/** Steel storage tank. (x, y) = centre of the base. */
const Tank: React.FC<{x: number; y: number; s?: number; t: number; leak?: boolean; cracks?: boolean}> = ({x, y, s = 1, t, leak, cracks}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-210} y={-720} width={420} height={720} rx={18} fill="#8f959f" stroke={INK} strokeWidth={SW} />
    <rect x={-210} y={-720} width={90} height={720} fill="#fff" opacity={0.18} />
    <rect x={120} y={-720} width={90} height={720} fill="#000" opacity={0.14} />
    <ellipse cx={0} cy={-720} rx={210} ry={44} fill="#a9afb8" stroke={INK} strokeWidth={SW} />
    {[-540, -360, -180].map((by) => <g key={by}><rect x={-210} y={by - 14} width={420} height={28} fill="#6c727c" stroke={INK} strokeWidth={5} />
      {Array.from({length: 8}, (_, i) => <circle key={i} cx={-185 + i * 53} cy={by} r={6} fill="#4a4f58" />)}</g>)}
    <rect x={-120} y={-640} width={240} height={90} rx={10} fill="#e9e2c8" stroke={INK} strokeWidth={5} />
    <Label x={0} y={-575} text="MOLASSES" size={50} color={MOL} />
    {cracks && <path d="M60,-300 L90,-260 L50,-220 L100,-170 L70,-120 L110,-70" stroke={INK} strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
    {leak && <g>
      <rect x={58} y={-250} width={26} height={250} rx={13} fill={MOL} />
      <rect x={110} y={-170 + ((t * 120) % 60)} width={12} height={90} rx={6} fill={MOL} />
      <ellipse cx={80} cy={0} rx={170} ry={30} fill={MOL} stroke={INK} strokeWidth={6} />
    </g>}
  </g>
);

/** Molasses ground-level sludge with a wavy top, from y down to the bottom of the frame. */
const Sludge: React.FC<{t: number; y: number; x0?: number; x1?: number}> = ({t, y, x0 = 0, x1 = 1080}) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += 40) pts.push(`${x},${y + Math.sin(x * 0.02 + t * 2.2) * 12}`);
  return <g>
    <polygon points={`${x0},1920 ${pts.join(' ')} ${x1},1920`} fill={MOL} stroke={INK} strokeWidth={6} />
    <polyline points={pts.map((p) => { const [a, b] = p.split(',').map(Number); return `${a},${b + 22}`; }).join(' ')} fill="none" stroke={MOLHI} strokeWidth={8} opacity={0.55} strokeLinecap="round" />
  </g>;
};

/** Wall of molasses, curling to the left. (x, y) = front foot of the wave. */
const Wave: React.FC<{x: number; y: number; w: number; h: number; t?: number}> = ({x, y, w, h, t = 0}) => {
  const wob = Math.sin(t * 5) * 10;
  return <g>
    <path d={`M${x},${y} C${x - 50},${y - h * 0.5} ${x - 40},${y - h * 0.9 + wob} ${x + w * 0.14},${y - h} C${x + w * 0.4},${y - h * 1.04} ${x + w * 0.7},${y - h * 0.6} ${x + w},${y - h * 0.35} L${x + w},${y} Z`} fill={MOL} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d={`M${x + 20},${y - h * 0.4} C${x + 10},${y - h * 0.75} ${x + w * 0.05},${y - h * 0.9} ${x + w * 0.2},${y - h * 0.94}`} fill="none" stroke={MOLHI} strokeWidth={14} strokeLinecap="round" opacity={0.6} />
    {[0.12, 0.28, 0.45].map((k, i) => <circle key={i} cx={x + w * k} cy={y - h * (0.3 + 0.15 * i)} r={14 + i * 4} fill={MOL2} opacity={0.7} />)}
  </g>;
};

const Snow: React.FC<{t: number; n?: number}> = ({t, n = 16}) => <g stroke="white" strokeWidth={5} strokeLinecap="round" opacity={0.85}>
  {Array.from({length: n}, (_, i) => {
    const x = (i * 163) % 1080, y = ((i * 211 + t * 160) % 1500) + 300;
    return <g key={i} transform={`translate(${x},${y})`}><line x1={-12} y1={0} x2={12} y2={0} /><line x1={0} y1={-12} x2={0} y2={12} /><line x1={-8} y1={-8} x2={8} y2={8} /><line x1={8} y1={-8} x2={-8} y2={8} /></g>;
  })}
</g>;

const Jar: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-110} y={-200} width={220} height={200} rx={26} fill={MOL2} stroke={INK} strokeWidth={SW} />
    <rect x={-120} y={-236} width={240} height={46} rx={12} fill="#b9bec7" stroke={INK} strokeWidth={SW} />
    <rect x={-80} y={-150} width={160} height={90} rx={10} fill="#e9e2c8" stroke={INK} strokeWidth={5} />
    <Label x={0} y={-88} text="MOLASSES" size={25} color={MOL} />
    <path d="M-110,-200 L-110,-170 L110,-170 L110,-200" fill="none" />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1500} />
    <Tank x={730} y={1500} s={0.95} t={t} leak />
    <Sludge t={t} y={1560 - clamp(t / 3) * 20} x0={560 - clamp(t / 3) * 360} />
    <Bean x={190} y={1580} s={1.0} t={t} mood="shock" pose="armsUp" {...COAT} />
    <Vignette /></Frame>, zoom: 0.08},
  sweet: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9b8" c2="#e8a65a" rays t={t} />
    <Bean x={620} y={1560} s={1.2} t={t} mood="smug" pose="idle" {...COAT} />
    <Jar x={230} y={1660} s={1.3} />
    <Stamp t={t} at={0.9} x={620} y={640} text="NOT SWEET" size={100} />
    <Vignette /></Frame>, zoom: 0.07},
  tank: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1560} />
    <Tank x={470} y={1560} s={1.1} t={t} />
    <Bean x={900} y={1600} s={0.7} t={t} mood="worried" pose="shrug" {...COAT} look={-1} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  weak: {C: ({t}) => <Frame><Defs /><PlainBG c1="#dfe6ee" c2="#8d99aa" />
    <Tank x={470} y={1680} s={1.45} t={t} leak cracks />
    <Stamp t={t} at={0.4} x={800} y={1500} text="LEAKING" size={78} rot={-8} />
    <Bean x={930} y={1360} s={0.75} t={t} mood="worried" pose="point" {...COAT} look={-1} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  burst: {C: ({t}) => {
    const sep = easeOut(clamp(t / 0.5)); const shake = t < 1.4 ? Math.sin(t * 90) * 10 * (1 - clamp(t / 1.4)) : 0;
    return <Frame><Defs /><StreetBG t={t} old groundY={1560} />
      <g transform={`translate(${shake},${-shake})`}>
        <g transform={`translate(${-sep * 260},0) rotate(${-sep * 22},300,1560)`}><Tank x={470} y={1560} s={1.1} t={t} cracks /></g>
        <g transform={`translate(${sep * 260},0) rotate(${sep * 22},640,1560)`} opacity={sep > 0.05 ? 1 : 0}><Tank x={470} y={1560} s={1.1} t={t} cracks /></g>
        <Wave x={760 - sep * 520} y={1640} w={1100} h={300 + sep * 900} t={t} />
      </g>
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  wave: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1500} />
    <Wave x={900 - clamp(t / 3) * 520} y={1660} w={900} h={1000} t={t} />
    {[0, 1, 2].map((i) => <Bean key={i} x={260 + i * 120 - clamp(t / 3) * 30} y={1560 + (i % 2) * 70} s={0.62} t={t} mood="scream" pose="run" flip seed={i} {...COAT} />)}
    <Vignette /></Frame>, zoom: 0.07},
  run: {C: ({t}) => <Frame><Defs /><StreetBG t={t * 3} old groundY={1500} />
    {Array.from({length: 8}, (_, i) => <line key={i} x1={((i * 173 - t * 2600) % 1300 + 1300) % 1300 - 100} y1={1100 + i * 60} x2={((i * 173 - t * 2600) % 1300 + 1300) % 1300 + 160} y2={1100 + i * 60} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={0.55} />)}
    <Wave x={680 - t * 60} y={1700} w={900} h={900} t={t} />
    <Bean x={330} y={1620} s={1.05} t={t} mood="scream" pose="run" flip {...COAT} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  train: {C: ({t, d}) => {
    const fall = easeOut(clamp(t / (d * 0.8)));
    return <Frame><Defs /><StreetBG t={t} old groundY={1500} />
      <rect x={0} y={880} width={1080} height={26} fill="#4a4f58" stroke={INK} strokeWidth={6} />
      {[100, 540, 980].map((px) => <rect key={px} x={px - 22} y={906} width={44} height={600} fill="#5d636d" stroke={INK} strokeWidth={6} />)}
      <g transform={`translate(${540 + fall * 70},${860 + fall * 360}) rotate(${fall * 38})`}><Train x={0} y={0} s={0.62} /></g>
      <Wave x={600 - clamp(t / d) * 200} y={1700} w={900} h={380} t={t} />
      <Vignette /></Frame>;
  }, zoom: 0.06},
  weird: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Bean x={540} y={1640} s={1.3} t={t} mood="worried" pose="shrug" {...COAT} look={Math.sin(t * 2)} />
    <g transform={`translate(870,1100) rotate(${Math.sin(t * 4) * 8}) scale(${pop(fr(t), 0.4)})`}><Label x={0} y={0} text="?" size={380} color="#ffc83d" /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  thick: {C: ({t}) => {
    const drip = clamp(t / 2.4);
    return <Frame><Defs /><PlainBG c1="#fff1d0" c2="#e5a35a" />
      <Snow t={t} n={10} />
      <path d={`M470,960 L470,${1180 + drip * 160}`} stroke={MOL} strokeWidth={34 - drip * 10} strokeLinecap="round" />
      <circle cx={470} cy={1180 + drip * 160} r={22 - drip * 5} fill={MOL} />
      <g transform={`translate(470,${900 + Math.sin(t * 2) * 6}) rotate(-8)`}><ellipse cx={0} cy={60} rx={110} ry={50} fill="#b9bec7" stroke={INK} strokeWidth={SW} /><ellipse cx={0} cy={50} rx={92} ry={36} fill={MOL2} /><rect x={-14} y={-380} width={28} height={420} rx={12} fill="#b9bec7" stroke={INK} strokeWidth={SW} /></g>
      <rect x={250} y={1500} width={440} height={250} rx={40} fill="#b9bec7" stroke={INK} strokeWidth={SW} />
      <ellipse cx={470} cy={1500} rx={220} ry={46} fill={MOL} stroke={INK} strokeWidth={SW} />
      <Bean x={880} y={1620} s={0.8} t={t} mood="worried" pose="hold" {...COAT} look={-1} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.06},
  cool: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1460} />
    <Snow t={t} n={12} />
    {[[300, 1620], [620, 1660], [880, 1600]].map(([x, y], i) => <Bean key={i} x={x} y={y} s={0.75} t={t} mood="scream" pose="armsUp" seed={i} {...COAT} />)}
    <Sludge t={t * 0.4} y={1500 - clamp(t / 2) * 60} />
    <Vignette /></Frame>, zoom: 0.06},
  visc: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9b8" c2="#e8a65a" rays t={t} />
    <g transform={`translate(270,1500)`}><path d={`M-160,0 Q-120,${-130 * Math.abs(Math.sin(t * 6))} -60,0 Q0,${-90 * Math.abs(Math.sin(t * 6 + 1))} 60,0 Q120,-40 160,0 Z`} fill="#4da6e8" stroke={INK} strokeWidth={SW} /><Label x={0} y={110} text="WATER" size={54} color={INK} /></g>
    <g transform={`translate(800,1500)`}><path d={`M-170,0 Q-150,${-120 - Math.sin(t * 1.2) * 15} 0,${-130} Q150,${-120} 170,0 Z`} fill={MOL} stroke={INK} strokeWidth={SW} /><Label x={0} y={110} text="MOLASSES" size={54} color={INK} /></g>
    <Bean x={540} y={1130} s={0.8} t={t} mood="smug" pose="point" {...COAT} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  stuck: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1400} />
    {[[240, 1560, 0.95], [560, 1620, 0.85], [850, 1540, 1]].map(([x, y, s], i) => <Bean key={i} x={x} y={y + Math.sin(t * 5 + i) * 8} s={s} t={t} mood="scream" pose="armsUp" seed={i} {...COAT} />)}
    <Sludge t={t} y={1360} />
    <Vignette /></Frame>, zoom: 0.07},
  rescue: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1420} />
    {[[260, '#c9402e'], [560, '#2f6fd6'], [850, '#c9402e']].map(([x, c], i) => <Bean key={i} x={x as number - t * 14} y={1500 + t * 20} s={0.85} t={t * 0.4} mood="worried" pose="walk" seed={i} hair="helmet" body={c as string} />)}
    <Sludge t={t * 0.6} y={1340} />
    <Vignette /></Frame>, zoom: 0.06},
  toll: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3a3a4a" c2="#101018" />
    {Array.from({length: 21}, (_, i) => {
      const at = 0.15 + i * 0.07; const x = 140 + (i % 7) * 133, y = 1010 + Math.floor(i / 7) * 250;
      return t > at && <g key={i} transform={`translate(${x},${y}) scale(${pop(fr(t), at)})`}><Bean x={0} y={0} s={0.3} t={t} mood="sad" pose="idle" body="#7c8594" seed={i} /></g>;
    })}
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  harbour: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#9fb7cc" bottom="#e8dcc6" ground={MOL} horizon={1000} hills="#8a6a4a" sun={false} />
    {[0, 1, 2].map((i) => <ellipse key={i} cx={200 + i * 340 + Math.sin(t * 1.5 + i) * 20} cy={1150 + i * 90} rx={150} ry={16} fill={MOLHI} opacity={0.5} />)}
    <rect x={0} y={1280} width={620} height={36} fill="#9a7a52" stroke={INK} strokeWidth={6} />
    {[40, 300, 560].map((px) => <rect key={px} x={px} y={1316} width={30} height={300} fill="#6e5538" stroke={INK} strokeWidth={5} />)}
    <Bean x={300} y={1280} s={0.95} t={t} mood="sad" pose="idle" {...COAT} />
    <Vignette /></Frame>, zoom: 0.05},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <g transform={`translate(540,640) scale(${pop(fr(t), 0.4)})`}><rect x={-410} y={-150} width={820} height={300} rx={24} fill="#1d1d22" stroke="white" strokeWidth={10} /><Label x={0} y={-20} text="SWEET IDEA" size={84} color="#ffc83d" /><Label x={0} y={100} text="DEADLY ENDING" size={84} color="#ff5a4f" /></g>
    <Jar x={540} y={1700} s={1.9} />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="A wave of molasses flooded Boston" to={S('tank')} color="#5a2e12" />
      <BigText text="1919" from={0.05} to={S('sweet')} y={0.3} size={170} />
      <BigText text="2 MILLION" sub="GALLONS" from={wordT(tl, 'two') - 0.05} to={S('weak')} y={0.3} size={130} />
      <Burst at={wordT(tl, 'burst')} y={0.6} r={320} />
      <BigText text="7 M" from={wordT(tl, 'seven')} to={wordT(tl, 'fifty')} y={0.3} size={170} />
      <DrawArrow d="M1000,1620 L1000,760" from={wordT(tl, 'seven')} dur={0.5} to={S('run')} width={16} />
      <BigText text="56 KM/H" from={wordT(tl, 'fifty')} to={S('run')} y={0.3} size={150} />
      <StarBurst at={wordT(tl, 'crushed')} x={0.3} y={0.6} r={300} />
      <KineticTitle text="WHY SO DEADLY?" from={S('weird') + 0.2} to={S('thick')} y={0.3} size={110} accent={['deadly']} />
      <Pill text="THICK" from={S('thick') + 0.1} to={wordT(tl, 'cold')} y={0.3} />
      <Pill text="COLD = THICKER" from={wordT(tl, 'cold')} to={S('cool')} y={0.3} size={52} />
      <Pill text="COOLS DOWN" from={S('cool') + 0.1} to={wordT(tl, 'glue') - 0.2} y={0.3} />
      <Pill text="SETS LIKE GLUE" from={wordT(tl, 'glue') - 0.2} to={S('visc')} y={0.3} size={52} />
      <KineticTitle text="VISCOSITY" from={S('visc') + 0.05} to={S('stuck')} y={0.3} size={150} accent={['viscosity']} />
      <StarBurst at={S('visc') + 0.1} y={0.3} r={380} />
      <Counter toVal={21} suffix=" DIED" from={S('toll') + 0.05} to={wordT(tl, 'hundred') - 0.05} dur={0.9} y={0.3} size={150} />
      <BigText text="150" sub="HURT" from={wordT(tl, 'hundred') - 0.05} to={S('harbour')} y={0.3} size={170} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('sweet') + 0.9, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'two'), name: 'pop', vol: 0.5});
  out.push({at: S('weak') + 0.4, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'burst') - 0.05, name: 'impact', vol: 0.8}, {at: wordT(tl, 'burst'), name: 'thud', vol: 0.7});
  out.push({at: wordT(tl, 'seven'), name: 'pop', vol: 0.5}, {at: wordT(tl, 'fifty'), name: 'stamp', vol: 0.5});
  out.push({at: wordT(tl, 'crushed'), name: 'thud', vol: 0.6});
  out.push({at: S('weird') + 0.2, name: 'riser', vol: 0.35}, {at: S('weird') + 0.4, name: 'pop', vol: 0.4});
  out.push({at: S('thick') + 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'cold'), name: 'blip', vol: 0.4});
  out.push({at: S('cool') + 0.1, name: 'pop', vol: 0.4}, {at: wordT(tl, 'glue') - 0.2, name: 'stamp', vol: 0.45});
  out.push({at: S('visc') + 0.05, name: 'impact', vol: 0.6}, {at: S('visc') + 0.1, name: 'ding', vol: 0.4});
  for (let i = 0; i < 21; i++) out.push({at: S('toll') + 0.15 + i * 0.07, name: 'tick', vol: 0.25});
  out.push({at: wordT(tl, 'hundred') - 0.05, name: 'pop', vol: 0.5});
  out.push({at: S('end') - 1.0, name: 'riser', vol: 0.4}, {at: S('end') + 0.4, name: 'impact', vol: 0.7}, {at: S('end') + 0.45, name: 'ding', vol: 0.4});
  return out;
};

export const molassesflood: EpisodeModule = {Visual, sfx};
