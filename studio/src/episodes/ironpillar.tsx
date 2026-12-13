import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, INK, Label, PlainBG, SkyBG, Sign, SW, Vignette, Frame} from '../engine/Toon';
import {Banner, BigText, Pill} from '../engine/Overlays';
import {KineticTitle, StarBurst, DrawArrow} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const DELHI = {top: '#f4a259', bottom: '#ffe6bd', ground: '#c9a66b', hills: '#b98c55'};
const RAIN = {top: '#6f8aa6', bottom: '#c3d2de', ground: '#8f9a7a', hills: '#6f8062'};
const fr = (t: number) => Math.round(t * FPS);
const SM = {hair: 'bald' as const, body: '#b5523b'};
const HERO = {hair: 'short' as const, body: '#2f6fd6'};

/** Iron pillar: base at (x,y) on the ground, height h px. rust 0..1 tints the shaft orange-brown. */
const Pillar: React.FC<{x: number; y: number; h?: number; rust?: number; glow?: number; buried?: number}> = ({x, y, h = 1000, rust = 0, glow = 0, buried = 0}) => {
  const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * rust)).join(',')})`;
  const c1 = mix([86, 90, 100], [168, 82, 40]), c2 = mix([58, 62, 72], [120, 54, 28]);
  const w0 = 120, w1 = 82;
  return <g>
    {glow > 0 && <ellipse cx={x} cy={y - h * 0.5} rx={w0 + 90} ry={h * 0.55} fill="#ffe27a" opacity={0.35 * glow} />}
    <rect x={x - 220} y={y - 6} width={440} height={30} rx={8} fill="#8a8578" stroke={INK} strokeWidth={SW} />
    <path d={`M${x - w0},${y} L${x - w1},${y - h} L${x + w1},${y - h} L${x + w0},${y} Z`} fill={c1} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d={`M${x + 20},${y} L${x + 15},${y - h} L${x + w1},${y - h} L${x + w0},${y} Z`} fill={c2} opacity={0.6} />
    {[0.25, 0.5].map((k) => <rect key={k} x={x - (w0 - (w0 - w1) * k) - 6} y={y - h * k} width={(w0 - (w0 - w1) * k) * 2 + 12} height={16} rx={6} fill={c2} stroke={INK} strokeWidth={5} />)}
    <rect x={x - 100} y={y - h - 40} width={200} height={44} rx={10} fill={c2} stroke={INK} strokeWidth={SW} />
    <path d={`M${x - 120},${y - h - 40} Q${x},${y - h - 150} ${x + 120},${y - h - 40} Z`} fill={c1} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <circle cx={x} cy={y - h - 120} r={26} fill={c1} stroke={INK} strokeWidth={6} />
    {buried > 0 && <g><rect x={x - 340} y={y + 20} width={680} height={400} fill="#6b4a2c" stroke={INK} strokeWidth={SW} /><path d={`M${x - w0 + 20},${y + 20} L${x - 90},${y + 330} L${x + 90},${y + 330} L${x + w0 - 20},${y + 20} Z`} fill="#b5532a" stroke={INK} strokeWidth={SW} />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={x - 70 + (i * 53) % 150} cy={y + 80 + i * 40} r={10 + (i % 3) * 4} fill="#d9803a" opacity={0.9} />)}</g>}
  </g>;
};

const Nail: React.FC<{x: number; y: number; s?: number; rust: number; rot?: number}> = ({x, y, s = 1, rust, rot = 0}) => {
  const col = `rgb(${Math.round(150 + 40 * rust)},${Math.round(155 - 85 * rust)},${Math.round(165 - 125 * rust)})`;
  return <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
    <rect x={-60} y={-18} width={120} height={36} rx={10} fill={col} stroke={INK} strokeWidth={SW} />
    <path d="M60,-14 L260,-4 L260,4 L60,14 Z" fill={col} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {rust > 0.3 && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={-20 + i * 55} cy={(i % 2) * 6 - 3} r={9} fill="#8a3b18" opacity={rust} />)}
  </g>;
};

const Rain: React.FC<{t: number}> = ({t}) => <g stroke="#dff0ff" strokeWidth={6} strokeLinecap="round" opacity={0.8}>{Array.from({length: 26}, (_, i) => {
  const k = (t * 1.6 + i * 0.137) % 1; const x = (i * 97) % 1100;
  return <line key={i} x1={x} y1={k * 1900 - 100} x2={x - 24} y2={k * 1900 - 30} />;
})}</g>;

const Anvil: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-150,-90 L170,-90 L110,-20 L80,0 L80,60 L130,100 L-130,100 L-80,60 L-80,0 L-120,-30 Z" fill="#4a4d57" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
  </g>
);

const Hammer: React.FC<{x: number; y: number; ang: number}> = ({x, y, ang}) => (
  <g transform={`translate(${x},${y}) rotate(${ang})`}>
    <rect x={-12} y={-220} width={24} height={230} rx={8} fill="#7a5233" stroke={INK} strokeWidth={6} />
    <rect x={-70} y={-270} width={140} height={80} rx={12} fill="#6c717c" stroke={INK} strokeWidth={SW} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DELHI} sun={false} />
    <Pillar x={640} y={1500} h={1000} />
    <Bean x={260} y={1700} s={1.3} t={t} mood="shock" pose="armsUp" {...HERO} look={0.6} />
    <Vignette /></Frame>, zoom: 0.08},
  age: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DELHI} sun={false} />
    <Pillar x={540} y={1550} h={1050} glow={clamp(t / 0.4)} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  weather: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...RAIN} sun={false} />
    <Pillar x={540} y={1550} h={1050} />
    <Rain t={t} />
    <Vignette /></Frame>, zoom: 0.06},
  nail: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#ffe9c4" c2="#e8a65c" />
    <Nail x={170} y={900} s={1.6} rust={clamp(t / (d * 0.8))} rot={-6} />
    <Bean x={800} y={1760} s={1.4} t={t} mood={t < d * 0.5 ? 'smug' : 'worried'} pose="point" {...HERO} flip />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  magic: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Pillar x={540} y={1550} h={1000} glow={0.8} />
    <Label x={250} y={1000} text="?" size={260} color="#ffc83d" />
    <Label x={840} y={1150} text="?" size={260} color="#ffc83d" />
    <Bean x={200} y={1800} s={1.1} t={t} mood="worried" pose="shrug" {...HERO} />
    <Vignette /></Frame>, zoom: 0.07},
  recipe: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <g transform={`translate(540,1100) scale(${pop(fr(t), 0.1)})`}>
      <rect x={-330} y={-330} width={660} height={660} rx={30} fill="#fffaf0" stroke={INK} strokeWidth={SW} transform="rotate(-3)" />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-250} x2={i === 4 ? 40 : 250} y1={-130 + i * 90} y2={-130 + i * 90} stroke="#c9b48a" strokeWidth={10} strokeLinecap="round" />)}
      <Label x={0} y={-210} text="RECIPE" size={110} color="#b5523b" />
    </g>
    <Bean x={540} y={1760} s={1.4} t={t} mood="smug" pose="point" {...HERO} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  smiths: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ff9f5a" c2="#5a2a1a" rays t={t} />
    <Anvil x={540} y={1500} s={1.5} />
    <ellipse cx={540} cy={1340} rx={180} ry={70} fill="#ff7a2b" stroke={INK} strokeWidth={SW} />
    <ellipse cx={540} cy={1330} rx={120} ry={38} fill="#ffd23d" />
    <Bean x={240} y={1760} s={1.3} t={t} mood="happy" pose="hold" {...SM} />
    <Vignette /></Frame>, zoom: 0.07},
  modern: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d7dde6" c2="#8a96a6" />
    <rect x={160} y={1250} width={760} height={420} rx={20} fill="#5b6370" stroke={INK} strokeWidth={SW} />
    <rect x={260} y={1000} width={110} height={260} fill="#707987" stroke={INK} strokeWidth={SW} /><rect x={560} y={1100} width={110} height={160} fill="#707987" stroke={INK} strokeWidth={SW} />
    {[0, 1, 2].map((i) => { const k = (t * 0.7 + i * 0.33) % 1; return <circle key={i} cx={315 + k * 40} cy={980 - k * 300} r={30 + k * 50} fill="#e8edf3" opacity={0.7 * (1 - k)} />; })}
    <Bean x={870} y={1800} s={1.1} t={t} mood="worried" pose="shrug" {...HERO} flip />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  twist: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Bean x={540} y={1850} s={2.2} t={t} mood="smug" pose="idle" {...HERO} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.14},
  skin: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...RAIN} sun={false} />
    <Pillar x={540} y={1650} h={1100} />
    <Rain t={t} />
    <rect x={400} y={600} width={280} height={1050} rx={12} fill="none" stroke="#ffe27a" strokeWidth={14} opacity={0.5 + 0.5 * Math.sin(t * 6)} />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.06},
  hair: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <g transform={`translate(540,930) scale(${pop(fr(t), 0.1)})`}>
      <path d="M-380,-60 Q-100,-160 160,-30 T400,20" fill="none" stroke="#3a2a1a" strokeWidth={10} strokeLinecap="round" />
      <rect x={-300} y={140} width={600} height={90} rx={10} fill="#5a5e6a" stroke={INK} strokeWidth={SW} />
      <rect x={-300} y={140} width={600} height={14} fill="#ffe27a" />
      <Label x={0} y={330} text="SKIN" size={70} color={INK} />
      <Label x={-190} y={-130} text="HAIR" size={60} color="#3a2a1a" />
    </g>
    <Bean x={850} y={1800} s={1.1} t={t} mood="happy" pose="wave" {...HERO} flip />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  forge: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ff9f5a" c2="#5a2a1a" rays t={t} />
    <Anvil x={540} y={1550} s={1.5} />
    <ellipse cx={540} cy={1420} rx={190} ry={60} fill="#ff7a2b" stroke={INK} strokeWidth={SW} />
    <Hammer x={760} y={1600 - Math.abs(Math.sin(t * 7)) * 20} ang={-40 + Math.sin(t * 7) * 30} />
    <Bean x={240} y={1760} s={1.2} t={t} mood="angry" pose="hold" {...SM} />
    <Vignette /></Frame>, zoom: 0.07},
  warn: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DELHI} sun={false} />
    <g transform="translate(540,0)"><Pillar x={0} y={1200} h={820} buried={1} /></g>
    <Sign x={880} y={1560} text="RUSTS" bg="#E3262B" fg="white" w={300} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  only: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DELHI} sun={false} />
    <g transform="translate(540,0)"><Pillar x={0} y={1200} h={820} buried={1} glow={0.8} /></g>
    <Bean x={170} y={1250} s={0.9} t={t} mood="smug" pose="point" {...HERO} />
    <Vignette /></Frame>, zoom: 0.05},
  dry: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DELHI} /><g>
    <circle cx={850} cy={620} r={110} fill="#ffd23d" stroke={INK} strokeWidth={SW} />
    </g>
    <Pillar x={380} y={1600} h={1000} />
    <Bean x={800} y={1760} s={1.2} t={t} mood="happy" pose="idle" {...HERO} flip />
    <Vignette /></Frame>, zoom: 0.06},
  nomagic: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <g transform={`translate(540,1000) scale(${pop(fr(t), 0.1)})`}>
      <rect x={-330} y={-250} width={660} height={500} rx={30} fill="#fffaf0" stroke={INK} strokeWidth={SW} />
      <Label x={0} y={-90} text="RECIPE" size={130} color="#b5523b" />    </g>
    <Bean x={540} y={1800} s={1.4} t={t} mood="smug" pose="idle" {...SM} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  end: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DELHI} sun={false} />
    <Pillar x={640} y={1500} h={1000} glow={0.5} />
    <Bean x={260} y={1700} s={1.3} t={t} mood="smug" pose="point" {...HERO} look={0.6} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Delhi's iron that won't rust" to={S('age')} color="#1d1d22" />
      <BigText text="1,600 YEARS" from={S('age') + 0.05} to={S('weather')} y={0.3} size={130} />
      <Pill text="RAIN + HEAT" from={S('weather') + 0.1} to={S('nail')} y={0.3} />
      <Pill text="RUSTY NAIL" from={S('nail') + 0.1} to={S('magic')} y={0.3} />
      <KineticTitle text="MAGIC? ALIENS?" from={S('magic') + 0.1} to={S('recipe')} y={0.3} size={110} accent={['magic']} />
      <Pill text="WROUGHT IRON" from={S('smiths') + 0.1} to={wordT(tl, 'phosphorus', S('smiths'))} y={0.3} />
      <Pill text="PHOSPHORUS: LOTS" from={wordT(tl, 'phosphorus', S('smiths')) - 0.1} to={wordT(tl, 'sulfur', S('smiths'))} y={0.3} size={48} />
      <Pill text="SULFUR: ALMOST NONE" from={wordT(tl, 'sulfur', S('smiths')) - 0.1} to={S('modern')} y={0.3} size={44} />
      <Pill text="FACTORIES REMOVE IT" from={S('modern') + 0.1} to={S('twist')} y={0.3} size={46} />
      <Pill text="MISAWITE" from={wordT(tl, 'misawite') - 0.1} to={S('hair')} y={0.3} />
      <DrawArrow d="M900,800 Q800,900 690,1000" from={S('skin') + 0.4} dur={0.5} to={S('hair')} />
      <BigText text="THINNER THAN A HAIR" from={S('hair') + 0.05} to={S('forge')} y={0.28} size={80} />
      <StarBurst at={wordT(tl, 'hair', S('hair'))} y={0.5} r={300} />
      <Pill text="FORGE WELDING" from={S('forge') + 0.1} to={wordT(tl, 'tonnes', S('forge'))} y={0.3} />
      <BigText text="6 TONNES" from={wordT(tl, 'tonnes', S('forge')) - 0.3} to={S('warn')} y={0.3} size={140} />
      <Pill text="BURIED PART = RUST" from={S('warn') + 0.1} to={S('only')} y={0.3} size={48} />
      <Pill text="AIR-EXPOSED = SAFE" from={S('only') + 0.1} to={S('dry')} y={0.3} size={48} />
      <Pill text="DRY CLIMATE HELPS" from={S('dry') + 0.1} to={S('nomagic')} y={0.3} size={48} />
      <KineticTitle text="NOT MAGIC" from={S('nomagic') + 0.1} to={S('end')} y={0.3} size={120} accent={['magic']} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('age') + 0.1, name: 'pop', vol: 0.5}, {at: S('nail') + 0.1, name: 'pop', vol: 0.4});
  for (let k = 0; k < 6; k++) out.push({at: S('nail') + 0.3 + k * 0.25, name: 'tick', vol: 0.25});
  out.push({at: S('magic') + 0.1, name: 'riser', vol: 0.35}, {at: S('recipe') + 0.1, name: 'ding', vol: 0.45});
  out.push({at: wordT(tl, 'phosphorus', S('smiths')), name: 'pop', vol: 0.45}, {at: wordT(tl, 'sulfur', S('smiths')), name: 'pop', vol: 0.45});
  out.push({at: S('twist'), name: 'riser', vol: 0.35}, {at: wordT(tl, 'misawite'), name: 'ding', vol: 0.4}, {at: wordT(tl, 'hair', S('hair')), name: 'pop', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('forge') + 0.1 + k * 0.9 / 1.1 * 0.8, name: 'thud', vol: 0.4});
  out.push({at: wordT(tl, 'tonnes', S('forge')), name: 'impact', vol: 0.5}, {at: S('warn') + 0.2, name: 'stamp', vol: 0.6});
  out.push({at: S('only') + 0.1, name: 'ding', vol: 0.4}, {at: S('nomagic') + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('end') - 0.9, name: 'riser', vol: 0.35}, {at: S('end') + 0.1, name: 'impact', vol: 0.6});
  return out;
};

export const ironpillar: EpisodeModule = {Visual, sfx};
