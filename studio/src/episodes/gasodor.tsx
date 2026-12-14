import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, RoomBG, SkyBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const BRICK = '#c4673f';

const School: React.FC<{x: number; y: number; s?: number; dark?: boolean; boom?: number}> = ({x, y, s = 1, dark, boom = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-380} y={-300} width={760} height={300} fill={dark ? '#7a4a38' : BRICK} stroke={INK} strokeWidth={SW} />
    <path d="M-410,-300 L0,-440 L410,-300 Z" fill={dark ? '#4a3a52' : '#8a3f2a'} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {[-270, -90, 90, 270].map((wx) => <rect key={wx} x={wx - 50} y={-240} width={100} height={110} fill={dark ? '#3a3560' : '#bfe6ff'} stroke={INK} strokeWidth={6} />)}
    <rect x={-45} y={-140} width={90} height={140} fill="#7a5233" stroke={INK} strokeWidth={6} />
    {boom > 0 && <g opacity={Math.min(1, boom * 3)} transform={`scale(${0.4 + boom * 0.9})`} style={{transformOrigin: '0px -250px'}}>
      <path d="M0,-520 L60,-380 L200,-460 L150,-300 L330,-280 L170,-200 L260,-60 L90,-120 L40,40 L-30,-110 L-190,-20 L-130,-170 L-330,-250 L-140,-300 L-200,-470 L-50,-390 Z" fill="#ff9a2e" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M0,-420 L40,-320 L130,-340 L90,-240 L10,-190 L-70,-250 L-110,-330 L-40,-330 Z" fill="#ffe14d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </g>}
  </g>
);

const Wisps: React.FC<{t: number; x0: number; x1: number; y: number; n?: number; color?: string; rise?: number}> = ({t, x0, x1, y, n = 9, color = '#9fd88a', rise = 160}) => (
  <g>{Array.from({length: n}, (_, i) => {
    const k = (t * 0.45 + i / n) % 1; const x = x0 + ((x1 - x0) * (i + 0.5)) / n + Math.sin(t * 2 + i) * 22;
    return <circle key={i} cx={x} cy={y - k * rise} r={34 + k * 36} fill={color} opacity={0.55 * (1 - k)} />;
  })}</g>
);

const Cylinder: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-120} y={-420} width={240} height={420} rx={70} fill="#d94a3d" stroke={INK} strokeWidth={SW} />
    <rect x={-50} y={-480} width={100} height={70} rx={14} fill="#888" stroke={INK} strokeWidth={6} />
    <rect x={-120} y={-250} width={240} height={90} fill="#f5f1e6" stroke={INK} strokeWidth={5} />
    <Label x={0} y={-182} text="LPG" size={72} />
  </g>
);

const Switch: React.FC<{x: number; y: number; s?: number; on?: boolean}> = ({x, y, s = 1, on}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-90} y={-130} width={180} height={260} rx={24} fill="#f4f0e4" stroke={INK} strokeWidth={SW} />
    <rect x={-32} y={-80} width={64} height={160} rx={14} fill="#cfc9b6" stroke={INK} strokeWidth={6} />
    <rect x={-32} y={on ? -80 : 0} width={64} height={80} rx={14} fill={on ? '#ffc83d' : '#9a9582'} stroke={INK} strokeWidth={6} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#5a4a78" bottom="#ffb070" ground="#8a7a5a" hills="#6a5a58" sun={false} />
    <School x={540} y={1250} s={1.15} dark boom={clamp(t / 0.35)} />
    <Vignette /></Frame>, zoom: 0.1},
  earlier: {C: ({t}) => <Frame><Defs /><SkyBG t={t} />
    <School x={540} y={1300} s={1.15} />
    <Bean x={250} y={1700} s={1.1} t={t} mood="happy" pose="wave" hair="bob" body="#e0883a" />
    <Bean x={830} y={1700} s={1.1} t={t} mood="happy" pose="idle" hair="short" body="#3f8f4a" seed={2} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  texas: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#f7b267" bottom="#ffe3b3" ground="#d8a65a" hills="#c4874a" />
    <School x={540} y={1420} s={1.2} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  heat: {C: ({t}) => <Frame><Defs /><RoomBG wall="#e8cfa0" floor="#9a6a3e" />
    <g transform="translate(540,1250)"><rect x={-260} y={-300} width={520} height={300} rx={26} fill="#6a6f78" stroke={INK} strokeWidth={SW} />
      {[-150, 0, 150].map((fx) => <path key={fx} d={`M${fx},-60 q-50,-70 0,-130 q20,50 60,20 q40,60 -60,110 z`} fill="#ff9a2e" stroke={INK} strokeWidth={5} transform={`scale(${1 + Math.sin(t * 9 + fx) * 0.06})`} />)}</g>
    <Bean x={200} y={1750} s={1.1} t={t} mood="happy" pose="idle" hair="short" body="#3f8f4a" />
    <Bean x={880} y={1750} s={1.1} t={t} mood="happy" pose="wave" hair="bob" body="#e0883a" seed={1} />
    <Vignette /></Frame>, zoom: 0.06},
  nosmell: {C: ({t}) => <Frame><Defs /><RoomBG wall="#dfe9d8" floor="#9a6a3e" />
    <Wisps t={t} x0={120} x1={960} y={1500} n={8} color="#bfe6a8" rise={420} />
    <Bean x={540} y={1850} s={1.6} t={t} mood="neutral" pose="shrug" hair="short" body="#2f6fd6" look={0} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  leak: {C: ({t}) => <Frame><Defs /><PlainBG c1="#4a4560" c2="#1e1a2e" />
    <rect x={90} y={1000} width={900} height={80} fill="#7a5a3a" stroke={INK} strokeWidth={SW} />
    <rect x={90} y={1080} width={900} height={420} fill="#2a2438" stroke={INK} strokeWidth={SW} />
    <rect x={160} y={1190} width={760} height={46} rx={20} fill="#8a8f98" stroke={INK} strokeWidth={SW} />
    <path d="M520,1190 l22,40 l-44,0 z" fill="#ffc83d" />
    <Wisps t={t} x0={140} x1={940} y={1480} n={12} rise={380} />
    <g transform="translate(540,900) scale(1)"><rect x={-300} y={-140} width={600} height={140} fill={BRICK} stroke={INK} strokeWidth={SW} />{[-200, 0, 200].map((wx) => <rect key={wx} x={wx - 45} y={-110} width={90} height={80} fill="#bfe6ff" stroke={INK} strokeWidth={6} />)}</g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  spark: {C: ({t}) => <Frame><Defs /><RoomBG wall="#cdbf9a" floor="#8a5e36" />
    <g transform="translate(540,1000) scale(2.6)"><rect x={-120} y={-60} width={240} height={60} rx={16} fill="#e0883a" stroke={INK} strokeWidth={4} /><rect x={-40} y={-100} width={80} height={44} rx={10} fill="#555" stroke={INK} strokeWidth={4} /></g>
    {Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2; const k = (t * 3 + i * 0.08) % 1; return <path key={i} d="M0,-26 L10,0 L0,26 L-10,0 Z" fill="#ffe14d" stroke={INK} strokeWidth={4} transform={`translate(${540 + Math.cos(a) * (150 + k * 260)},${900 + Math.sin(a) * (150 + k * 260)}) rotate(${i * 40})`} />; })}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  toll: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#6a7a9a" bottom="#c9d3e0" ground="#8a8f78" hills="#7a8a78" sun={false} clouds />
    <School x={540} y={1300} s={1.15} dark />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  law: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#e8b46a" />
    <g transform={`translate(540,1020) scale(${pop(fr(t), 0.1)}) rotate(-3)`}>
      <rect x={-300} y={-400} width={600} height={800} rx={16} fill="white" stroke={INK} strokeWidth={SW} />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-220} y={-320 + i * 70} width={i % 3 === 2 ? 260 : 440} height={22} rx={8} fill="#c9c9d0" />)}
      <g transform="translate(0,230) rotate(-10)"><rect x={-230} y={-70} width={460} height={140} rx={16} fill="white" fillOpacity={0.9} stroke="#E3262B" strokeWidth={12} /><Label x={0} y={26} text="SMELL" size={96} color="#E3262B" /></g>
    </g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  merc: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e8f5d8" c2="#8fc77a" />
    <g transform="translate(540,1350)"><path d="M-70,-420 L70,-420 L70,-250 L240,0 Q260,40 220,40 L-220,40 Q-260,40 -240,0 L-70,-250 Z" fill="#cfeaff" fillOpacity={0.85} stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><path d="M-170,-60 L170,-60 L220,20 L-220,20 Z" fill="#9be15d" stroke={INK} strokeWidth={5} /></g>
    <Wisps t={t} x0={400} x1={700} y={900} n={6} color="#7ac35a" rise={380} />
    <Bean x={200} y={1750} s={1.1} t={t} mood="sick" pose="idle" hair="spiky" body="#d94a3d" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  alarm: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffd2c9" c2="#e3262b" rays t={t} />
    <g transform={`translate(540,1100) rotate(${Math.sin(t * 30) * 5})`}><path d="M-200,100 Q-200,-200 0,-220 Q200,-200 200,100 Z" fill="#ffc83d" stroke={INK} strokeWidth={SW} /><rect x={-250} y={100} width={500} height={60} rx={14} fill="#555" stroke={INK} strokeWidth={SW} /></g>
    {[-1, 1].map((d) => <g key={d}>{[0, 1, 2].map((i) => <path key={i} d={`M${540 + d * (270 + i * 60)},${1030 - i * 30} l${d * 40},-26`} stroke={INK} strokeWidth={12} strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(t * 20 + i)} />)}</g>)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  lpg: {C: ({t}) => <Frame><Defs /><RoomBG wall="#f6e2b8" floor="#a8744a" />
    <Cylinder x={740} y={1560} s={1.5} />
    <Wisps t={t} x0={660} x1={820} y={980} n={4} color="#9fd88a" rise={240} />
    <Bean x={270} y={1750} s={1.3} t={t} mood="sick" pose="idle" hair="bun" body="#e0883a" blush />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  action: {C: ({t}) => <Frame><Defs /><RoomBG wall="#f3d9a8" floor="#b9824e" />
    <Switch x={850} y={1150} s={1.1} />
    <Bean x={330} y={1750} s={1.35} t={t} mood="worried" pose="point" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <Bean x={540} y={2050} s={2.2} t={t} mood="smug" pose="idle" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.1},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="A school. One switch." to={S('earlier')} color="#1d1d22" />
      <KineticTitle text="ONE SWITCH" from={0.1} to={S('earlier')} y={0.3} size={120} accent={['switch']} />
      <Burst at={wordT(tl, 'explodes')} y={0.55} r={320} color="#ffe14d" />
      <Pill text="MINUTES EARLIER" from={S('earlier') + 0.05} to={S('texas')} y={0.3} color="#ffffff" />
      <Pill text="NEW LONDON, TEXAS" from={S('texas') + 0.05} to={S('heat')} y={0.28} color="#ffffff" size={50} />
      <BigText text="1937" from={S('texas') + 0.2} to={S('heat')} y={0.36} size={150} />
      <Pill text="NATURAL GAS" from={S('heat') + 0.1} to={S('nosmell')} y={0.3} />
      <BigText text="NO SMELL" from={S('nosmell') + 0.1} to={S('leak')} y={0.3} size={130} />
      <Icon kind="cross" from={S('nosmell') + 0.4} to={S('leak')} y={0.4} size={200} />
      <Pill text="GAS LEAK" from={S('leak') + 0.1} to={S('spark')} y={0.3} color="#bfe6a8" />
      <StarBurst at={S('spark') + 0.05} y={0.5} r={300} />
      <BigText text="ALMOST 300" from={wordT(tl, 'three', S('toll'))} to={S('law')} y={0.3} size={120} />
      <Pill text="LAW: GAS MUST SMELL" from={S('law') + 0.1} to={S('merc')} y={0.28} size={46} />
      <Pill text="MERCAPTAN" from={wordT(tl, 'mercaptan', S('merc')) - 0.1} to={S('alarm')} y={0.3} />
      <KineticTitle text="ALARM!" from={S('alarm') + 0.1} to={S('lpg')} y={0.3} size={140} accent={['alarm']} mode="pop" />
      <Pill text="LPG CYLINDER" from={S('lpg') + 0.1} to={S('action')} y={0.3} color="#ffffff" />
      <Pill text="OPEN A WINDOW" from={S('action') + 0.1} to={wordT(tl, 'switch', S('action')) - 0.1} y={0.3} />
      <Pill text="NO SWITCH!" from={wordT(tl, 'switch', S('action')) - 0.1} to={S('end')} y={0.3} color="#ff8a80" />
      <KineticTitle text="YOUR NOSE = ALARM" from={wordT(tl, 'nose', S('end')) - 0.1} y={0.3} size={100} accent={['nose', 'alarm']} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'pop', vol: 0.5}, {at: wordT(tl, 'explodes'), name: 'impact', vol: 0.7}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('earlier') + 0.05, name: 'pop', vol: 0.4}, {at: S('texas') + 0.1, name: 'pop', vol: 0.4}, {at: S('heat') + 0.1, name: 'blip', vol: 0.3});
  out.push({at: S('nosmell') + 0.1, name: 'stamp', vol: 0.6}, {at: S('leak') + 0.1, name: 'pop', vol: 0.4});
  out.push({at: S('spark') - 0.4, name: 'riser', vol: 0.4});
  for (let k = 0; k < 6; k++) out.push({at: S('spark') + 0.05 + k * 0.1, name: 'tick', vol: 0.4});
  out.push({at: wordT(tl, 'three', S('toll')), name: 'thud', vol: 0.5});
  out.push({at: S('law') + 0.1, name: 'stamp', vol: 0.6}, {at: wordT(tl, 'mercaptan', S('merc')) - 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('alarm') + 0.1, name: 'impact', vol: 0.55});
  out.push({at: S('lpg') + 0.1, name: 'pop', vol: 0.4}, {at: S('action') + 0.1, name: 'blip', vol: 0.35}, {at: wordT(tl, 'switch', S('action')) - 0.1, name: 'stamp', vol: 0.55});
  out.push({at: S('end') - 0.5, name: 'riser', vol: 0.35}, {at: wordT(tl, 'nose', S('end')), name: 'impact', vol: 0.6}, {at: wordT(tl, 'nose', S('end')) + 0.05, name: 'ding', vol: 0.4});
  return out;
};

export const gasodor: EpisodeModule = {Visual, sfx};
