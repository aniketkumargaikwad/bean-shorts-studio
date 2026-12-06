import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Emu, Frame, INK, Label, PlainBG, SkyBG, Sign, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Pill} from '../engine/Overlays';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const OUTBACK = {top: '#f7b267', bottom: '#ffe3b3', ground: '#d8a65a', hills: '#c4874a'};
const WHEAT = {top: '#6ec3f5', bottom: '#d6f0ff', ground: '#e7c75b', hills: '#9bc85a'};
const SOLDIER = {hair: 'army' as const, body: '#6b7a3a'};
const fr = (t: number) => Math.round(t * FPS);

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number}> = ({t, at, x, y, text, color = '#E3262B', rot = -12, size = 120}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const s = 2.4 - 1.4 * easeOut(p);
  const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.85} stroke={color} strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color={color} />
  </g>;
};

const LewisGun: React.FC<{x: number; y: number; s?: number; t: number; firing?: boolean; smoke?: boolean}> = ({x, y, s = 1, t, firing, smoke}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <g stroke={INK} strokeWidth={10} strokeLinecap="round"><line x1={0} y1={-40} x2={-90} y2={120} /><line x1={0} y1={-40} x2={90} y2={120} /><line x1={0} y1={-40} x2={10} y2={130} /></g>
    <g transform={`translate(${firing ? Math.sin(t * 60) * 4 : 0},0)`}>
      <rect x={-150} y={-80} width={330} height={56} rx={14} fill="#3d3f35" stroke={INK} strokeWidth={SW} />
      <rect x={170} y={-66} width={140} height={28} rx={8} fill="#2c2d26" stroke={INK} strokeWidth={6} />
      <ellipse cx={-10} cy={-112} rx={95} ry={26} fill="#4b4d42" stroke={INK} strokeWidth={SW} />
      <path d="M-150,-60 L-250,-20 L-240,10 L-150,-30 Z" fill="#7a5233" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </g>
    {firing && Math.sin(t * 60) > 0 && <path d="M310,-52 l60,-30 l-10,30 l60,0 l-60,20 l20,30 l-70,-30 z" fill="#ffd23d" stroke={INK} strokeWidth={4} />}
    {smoke && [0, 1, 2].map((i) => { const k = (t * 0.8 + i * 0.33) % 1; return <circle key={i} cx={320 + k * 60} cy={-60 - k * 220} r={30 + k * 50} fill="#888" opacity={0.6 * (1 - k)} />; })}
  </g>
);

const Truck: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => {
  const b = Math.abs(Math.sin(t * 12)) * 14;
  return <g transform={`translate(${x},${y - b}) scale(${s})`}>
    <rect x={-300} y={-200} width={360} height={130} fill="#6b7a3a" stroke={INK} strokeWidth={SW} />
    <path d="M60,-200 L170,-200 L230,-120 L230,-70 L60,-70 Z" fill="#7d8c46" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M90,-185 L160,-185 L200,-130 L90,-130 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    {[-210, 140].map((wx) => <g key={wx}><circle cx={wx} cy={-60} r={55} fill="#2a2a2a" stroke={INK} strokeWidth={SW} /><circle cx={wx} cy={-60} r={20} fill="#999" /></g>)}
    <g transform="translate(-160,-230) scale(0.6)"><LewisGun x={0} y={0} t={t} firing /></g>
  </g>;
};

const Dust: React.FC<{t: number; x: number; y: number}> = ({t, x, y}) => <g>{[0, 1, 2, 3].map((i) => { const k = (t * 2 + i * 0.25) % 1; return <circle key={i} cx={x - k * 160} cy={y - k * 40} r={20 + k * 40} fill="#e8c88f" opacity={0.7 * (1 - k)} />; })}</g>;

const Wheat: React.FC<{t: number; y: number; n?: number; eaten?: number}> = ({t, y, n = 26, eaten = 0}) => (
  <g>{Array.from({length: n}, (_, i) => {
    if (i / n < eaten) return null;
    const x = (i * 1080) / n + 20, sw = Math.sin(t * 2 + i) * 6;
    return <g key={i} transform={`translate(${x},${y}) rotate(${sw})`}><line x1={0} y1={0} x2={0} y2={-120} stroke="#b8902e" strokeWidth={6} />{[0, 1, 2, 3].map((k) => <g key={k}><ellipse cx={-7} cy={-128 - k * 16} rx={7} ry={11} fill="#f0cc55" stroke={INK} strokeWidth={3} transform={`rotate(-25,-7,${-128 - k * 16})`} /><ellipse cx={7} cy={-128 - k * 16} rx={7} ry={11} fill="#f0cc55" stroke={INK} strokeWidth={3} transform={`rotate(25,7,${-128 - k * 16})`} /></g>)}<line x1={0} y1={-185} x2={0} y2={-215} stroke="#b8902e" strokeWidth={3} /></g>;
  })}</g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
    <Bean x={290} y={1680} s={1.45} t={t} mood="angry" pose="point" {...SOLDIER} />
    <Emu x={790} y={1680} s={1.65} t={t} flip />
    <Vignette /></Frame>, zoom: 0.1},
  lost: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
    <Bean x={290} y={1680} s={1.45} t={t} mood="sad" pose="facepalm" {...SOLDIER} />
    <Emu x={790} y={1680} s={1.65} t={t} flip peck />
    <Stamp t={t} at={0.05} x={540} y={760} text="LOST" size={150} />
    <Vignette /></Frame>, zoom: 0.04},
  farm: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...WHEAT} />
    <g transform="translate(820,1150)"><rect x={-110} y={-150} width={220} height={150} fill="#f5e1c0" stroke={INK} strokeWidth={SW} /><path d="M-140,-150 L0,-260 L140,-150 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><rect x={-25} y={-80} width={50} height={80} fill="#7a5233" stroke={INK} strokeWidth={5} /></g>
    <Wheat t={t} y={1420} />
    <Bean x={380} y={1560} s={1.1} t={t} mood="happy" pose="wave" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Wheat t={t + 1} y={1640} n={20} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07, oy: -30},
  emus: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...WHEAT} />
    <Wheat t={t} y={1300} n={22} />
    {Array.from({length: 14}, (_, i) => {
      const row = i % 3, sc = 0.35 + row * 0.18; const x = 1250 - clamp(t / 1.6) * (500 + (i * 53) % 380) - (i * 97) % 300;
      return <Emu key={i} x={x} y={1180 + row * 110} s={sc} t={t} run={t < 1.7} seed={i} flip />;
    })}
    <Vignette /></Frame>, zoom: 0.05},
  eat: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t} {...WHEAT} />
    <Wheat t={t} y={1350} eaten={clamp(t / d) * 0.6} />
    {[0, 1, 2, 3].map((i) => <Emu key={i} x={150 + i * 260} y={1400} s={0.6} t={t} peck seed={i * 2} />)}
    <Bean x={540} y={1800} s={1.2} t={t} mood="shock" pose="armsUp" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  help: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffd98a" c2="#e08a3c" rays t={t} />
    <Bean x={540} y={1650} s={1.5} t={t} mood="scream" pose="armsUp" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <g transform={`translate(540,560) scale(${pop(fr(t), 0.1)})`}><Sign x={0} y={0} text="HELP!!" bg="#E3262B" fg="white" /></g>
    <Vignette /></Frame>, zoom: 0.1},
  guns: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
    <Bean x={300} y={1560} s={1.1} t={t} mood="angry" pose="salute" {...SOLDIER} />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.2)) * 400})`}><LewisGun x={720} y={1420} s={1.2} t={t} /></g>
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  team: {C: ({t, T}) => {
    const s0 = T - t; const lewis = wordT(tl, 'lewis', s0) - s0; const ten = wordT(tl, 'ten', s0) - s0;
    return <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
      <Bean x={220} y={1450} s={0.85} t={t} mood="neutral" pose="salute" {...SOLDIER} seed={1} />
      <Bean x={860} y={1450} s={0.85} t={t} mood="neutral" pose="salute" {...SOLDIER} seed={2} />
      <Bean x={540} y={1520} s={1.05} t={t} mood="smug" pose="idle" hair="army" body="#55632c" tie="#a33" />
      {t > lewis && <g transform={`scale(${pop(fr(t), lewis)})`} style={{transformOrigin: '540px 1700px'}}><LewisGun x={260} y={1700} s={0.6} t={t} /><LewisGun x={820} y={1700} s={0.6} t={t} /></g>}
      {t > ten && <g transform={`translate(540,1100) scale(${pop(fr(t), ten)})`}><rect x={-170} y={-90} width={340} height={180} rx={14} fill="#8a6a3e" stroke={INK} strokeWidth={SW} /><Label x={0} y={25} text="AMMO" size={70} color="#ffe9b0" /></g>}
      <Vignette /></Frame>;
  }, zoom: 0.06},
  easy: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Bean x={540} y={2050} s={2.2} t={t} mood="smug" pose="idle" hair="army" body="#55632c" tie="#a33" />
    <Vignette /></Frame>, zoom: 0.12},
  weird: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Emu x={420} y={2350} s={3.4} t={t} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.15},
  split: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
    {Array.from({length: 8}, (_, i) => <line key={'l' + i} x1={((i * 173 - t * 2600) % 1300 + 1300) % 1300 - 100} y1={1250 + i * 70} x2={((i * 173 - t * 2600) % 1300 + 1300) % 1300 + 160} y2={1250 + i * 70} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={0.6} />)}
    {[[200, 1380, 0.55], [430, 1460, 0.65], [700, 1350, 0.5], [880, 1520, 0.75], [330, 1640, 0.85]].map(([x, y, s], i) => <g key={i}><Dust t={t} x={x - 80} y={y} /><Emu x={x + Math.sin(t * 3 + i) * 30} y={y} s={s} t={t} run seed={i * 1.7} /></g>)}
    <Vignette /></Frame>, zoom: 0.06},
  jam: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
    <LewisGun x={560} y={1250} s={1.5} t={t} firing={t < 0.6} smoke={t > 0.6} />
    <Bean x={230} y={1700} s={1} t={t} mood={t < 0.6 ? 'angry' : 'shock'} pose={t < 0.6 ? 'hold' : 'armsUp'} {...SOLDIER} />
    <Stamp t={t} at={0.75} x={560} y={700} text="JAMMED" size={120} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  truck: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 4} {...OUTBACK} sun={false} />
    {Array.from({length: 12}, (_, i) => { const x = ((i * 110 - t * 900) % 1320 + 1320) % 1320 - 120; return <ellipse key={i} cx={x} cy={1500 + (i % 3) * 60} rx={30} ry={10} fill="#b5843f" />; })}
    <Dust t={t} x={260} y={1460} />
    <Truck x={350 - t * 40} y={1520} s={0.95} t={t} />
    {[0, 1, 2].map((i) => <Emu key={i} x={760 + i * 120 + t * 60} y={1500 + i * 30} s={0.5} t={t} run seed={i} />)}
    <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
  bullets: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#ffe2a8" c2="#d98b3a" />
    {Array.from({length: Math.floor(clamp(t / (d * 0.8)) * 60)}, (_, i) => {
      const x = 270 + (i % 12) * 48 + ((i / 12) | 0) * 12, y = 1600 - ((i / 12) | 0) * 46;
      return <g key={i} transform={`translate(${x},${y}) rotate(${(i * 37) % 30 - 15})`}><rect x={-10} y={-34} width={20} height={44} rx={4} fill="#d9a43a" stroke={INK} strokeWidth={4} /><path d="M-10,-34 Q0,-62 10,-34 Z" fill="#b87333" stroke={INK} strokeWidth={4} /></g>;
    })}
    <Vignette /></Frame>, zoom: 0.08},
  ratio: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    {Array.from({length: 10}, (_, i) => t > 0.15 + i * 0.06 && <g key={i} transform={`translate(${170 + (i % 5) * 70},${850 + ((i / 5) | 0) * 110}) scale(${pop(fr(t), 0.15 + i * 0.06)})`}><rect x={-14} y={-46} width={28} height={60} rx={5} fill="#d9a43a" stroke={INK} strokeWidth={5} /><path d="M-14,-46 Q0,-84 14,-46 Z" fill="#b87333" stroke={INK} strokeWidth={5} /></g>)}
    <Label x={600} y={930} text="=" size={180} />
    {t > 0.9 && <g transform={`scale(${pop(fr(t), 0.9)})`} style={{transformOrigin: '860px 1050px'}}><Emu x={860} y={1060} s={0.55} t={t} flip /></g>}
    <Label x={300} y={1180} text="10 BULLETS" size={64} />
    <Label x={860} y={1180} text="1 EMU" size={64} />
    <Vignette /></Frame>, zoom: 0.06},
  tanks: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...OUTBACK} sun={false} />
    <Emu x={620} y={1500} s={1.5} t={t} flip />
    <path d={`M${640 - 60},${1500 - 1.5 * 520} q60,-70 120,0 z`} fill="#6b7a3a" stroke={INK} strokeWidth={SW} />
    {[0, 1, 2].map((i) => { const k = (t * 1.6 + i * 0.33) % 1; return <g key={i}><circle cx={100 + k * 380} cy={1050 + i * 60} r={10} fill="#d9a43a" stroke={INK} strokeWidth={3} />{k > 0.9 && <Burst at={0} />}<path d={`M${480},${1050 + i * 60} l40,-30 M480,${1050 + i * 60} l45,10`} stroke="#ffd23d" strokeWidth={8} opacity={k > 0.85 ? 1 : 0} /></g>; })}
    <Bean x={210} y={1750} s={0.95} t={t} mood="worried" pose="shrug" hair="army" body="#55632c" tie="#a33" />
    <Vignette /></Frame>, zoom: 0.08},
  home: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#ff8a5c" bottom="#ffd39a" ground="#c98f4a" hills="#a8693a" sun />
    {[0, 1, 2].map((i) => <Bean key={i} x={760 - t * 140 + i * 200} y={1500 + i * 20} s={0.7} t={t} mood="sad" pose="walk" {...SOLDIER} flip seed={i} />)}
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  keep: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...WHEAT} />
    <Wheat t={t} y={1380} />
    {[0, 1, 2].map((i) => <Emu key={i} x={220 + i * 320} y={1450} s={0.75} t={t} peck seed={i * 3} />)}
    <Vignette /></Frame>, zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <g transform={`translate(540,640) scale(${pop(fr(t), 0.4)})`}><rect x={-380} y={-130} width={760} height={260} rx={24} fill="#1d1d22" stroke="white" strokeWidth={10} /><Label x={-190} y={-50} text="EMUS" size={60} color="#ffc83d" /><Label x={190} y={-50} text="ARMY" size={60} color="#ffc83d" /><Label x={-190} y={90} text="1" size={150} color="white" /><Label x={190} y={90} text="0" size={150} color="white" /></g>
    <Emu x={540} y={1650} s={1.6} t={t} run={false} />
    <Vignette /></Frame>, zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Australia went to war with birds" to={S('farm')} color="#1d1d22" />
      <BigText text="1932" from={0.05} to={S('lost')} y={0.27} size={170} />
      <Burst at={wordT(tl, 'war')} y={0.6} r={300} />
      <Pill text="WESTERN AUSTRALIA" from={wordT(tl, 'western') - 0.1} to={S('emus')} y={0.32} color="#ffffff" />
      <Counter toVal={20000} suffix=" EMUS" from={S('emus') + 0.1} to={S('eat')} dur={1.4} y={0.32} size={110} />
      <Pill text="MAJOR MEREDITH" from={S('team') + 0.05} to={wordT(tl, 'two', S('team'))} y={0.3} />
      <Pill text="2 SOLDIERS" from={wordT(tl, 'two', S('team'))} to={wordT(tl, 'lewis', S('team'))} y={0.3} />
      <Pill text="2 LEWIS GUNS" from={wordT(tl, 'lewis', S('team')) - 0.1} to={wordT(tl, 'ten', S('team'))} y={0.3} />
      <BigText text="10,000" sub="BULLETS" from={wordT(tl, 'ten', S('team'))} to={S('easy')} y={0.3} size={150} />
      <BigText text="50 KM/H" from={wordT(tl, 'fifty')} to={S('jam')} y={0.3} size={150} />
      <Counter toVal={9860} suffix=" BULLETS" from={S('bullets') + 0.1} to={S('ratio')} dur={2.2} y={0.3} size={110} />
      <Pill text="INVULNERABILITY OF TANKS" from={wordT(tl, 'invulnerability') - 0.1} to={S('home')} y={0.3} size={46} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}, {at: wordT(tl, 'war'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('lost') + 0.05, name: 'stamp', vol: 0.7});
  out.push({at: S('emus') + 0.1, name: 'riser', vol: 0.3});
  for (let k = 0; k < 10; k++) out.push({at: S('emus') + 0.1 + k * 0.13, name: 'tick', vol: 0.25});
  for (let k = 0; k < 6; k++) out.push({at: S('eat') + 0.1 + k * 0.22, name: 'blip', vol: 0.2});
  out.push({at: S('help') + 0.1, name: 'pop', vol: 0.55}, {at: S('guns') + 0.25, name: 'thud', vol: 0.6});
  out.push({at: S('team') + 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'two', S('team')), name: 'pop', vol: 0.45}, {at: wordT(tl, 'lewis', S('team')), name: 'thud', vol: 0.5}, {at: wordT(tl, 'ten', S('team')), name: 'impact', vol: 0.5});
  out.push({at: S('easy') + 0.05, name: 'ding', vol: 0.35}, {at: S('weird'), name: 'riser', vol: 0.4});
  out.push({at: wordT(tl, 'fifty'), name: 'stamp', vol: 0.5});
  for (let k = 0; k < 6; k++) out.push({at: S('jam') + k * 0.1, name: 'tick', vol: 0.5});
  out.push({at: S('jam') + 0.75, name: 'stamp', vol: 0.7});
  for (let k = 0; k < 8; k++) out.push({at: S('truck') + 0.3 + k * 0.35, name: 'tick', vol: 0.35});
  for (let k = 0; k < 14; k++) out.push({at: S('bullets') + 0.1 + k * 0.16, name: 'tick', vol: 0.3});
  for (let i = 0; i < 10; i++) out.push({at: S('ratio') + 0.15 + i * 0.06, name: 'blip', vol: 0.2});
  out.push({at: S('ratio') + 0.9, name: 'pop', vol: 0.5}, {at: wordT(tl, 'invulnerability') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('end') - 1.2, name: 'riser', vol: 0.4}, {at: S('end') + 0.4, name: 'impact', vol: 0.7}, {at: S('end') + 0.45, name: 'ding', vol: 0.4});
  return out;
};

export const emuwar: EpisodeModule = {Visual, sfx};
