import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Clock, Defs, Frame, INK, Label, PlainBG, RoomBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const CHEF = {hair: 'chef' as const, body: '#f4f4f4'};
const STEEL = '#c9d1d9';

/** rising steam puffs from a point */
const Puffs: React.FC<{t: number; x: number; y: number; n?: number; spread?: number; rise?: number; fast?: number; color?: string}> = ({t, x, y, n = 5, spread = 60, rise = 260, fast = 1, color = '#ffffff'}) => (
  <g>{Array.from({length: n}, (_, i) => {
    const k = (t * 0.9 * fast + i / n) % 1;
    return <circle key={i} cx={x + Math.sin(i * 2.3 + t * 3) * spread * k} cy={y - k * rise} r={24 + k * 46} fill={color} opacity={0.85 * (1 - k)} stroke={INK} strokeWidth={3} strokeOpacity={0.25 * (1 - k)} />;
  })}</g>
);

/** pressure cooker, origin at the centre of the body */
const Cooker: React.FC<{x: number; y: number; s?: number; t: number; shake?: number; glow?: number; lift?: number; valve?: boolean}> = ({x, y, s = 1, t, shake = 0, glow = 0, lift = 0, valve}) => {
  const sx = Math.sin(t * 70) * shake * 6, sy = Math.cos(t * 83) * shake * 4;
  return (
    <g transform={`translate(${x + sx},${y + sy}) scale(${s})`}>
      {/* handles */}
      <rect x={-290} y={-60} width={95} height={36} rx={16} fill="#2b2b30" stroke={INK} strokeWidth={SW} />
      <rect x={195} y={-60} width={95} height={36} rx={16} fill="#2b2b30" stroke={INK} strokeWidth={SW} />
      {/* body */}
      <rect x={-200} y={-50} width={400} height={260} rx={36} fill={STEEL} stroke={INK} strokeWidth={SW} />
      <rect x={-170} y={-30} width={46} height={220} rx={23} fill="white" opacity={0.45} />
      {glow > 0 && <rect x={-200} y={-50} width={400} height={260} rx={36} fill="#ff3b2f" opacity={glow * 0.55} />}
      {/* lid */}
      <path d="M-215,-50 L-215,-80 Q-215,-150 0,-150 Q215,-150 215,-80 L215,-50 Z" fill="#aab4be" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={-215} y={-64} width={430} height={22} rx={10} fill="#8e99a5" stroke={INK} strokeWidth={5} />
      {/* vent pipe and weight valve */}
      <rect x={-22} y={-205} width={44} height={70} fill="#8e99a5" stroke={INK} strokeWidth={6} />
      <g transform={`translate(0,${-lift})`}>
        <rect x={-48} y={-262} width={96} height={64} rx={14} fill="#2b2b30" stroke={INK} strokeWidth={SW} />
        <rect x={-30} y={-248} width={14} height={34} rx={7} fill="white" opacity={0.3} />
      </g>
      {/* safety valve knob */}
      {valve && <g><circle cx={130} cy={-135} r={26} fill="#E3262B" stroke={INK} strokeWidth={SW} /><rect x={118} y={-175} width={24} height={30} fill="#E3262B" stroke={INK} strokeWidth={5} /></g>}
    </g>
  );
};

/** cutaway cooker: water, bubbles and trapped steam */
const Cutaway: React.FC<{t: number; x: number; y: number; s?: number; heat?: number; arrows?: boolean}> = ({t, x, y, s = 1, heat = 0, arrows}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-200} y={-150} width={400} height={360} rx={36} fill="#eaf4ff" stroke={INK} strokeWidth={SW + 3} />
    <rect x={-190} y={30} width={380} height={170} rx={28} fill="#59b6f0" opacity={0.9} />
    {Array.from({length: 7}, (_, i) => { const k = (t * 0.7 + i / 7) % 1; return <circle key={i} cx={-150 + i * 50 + Math.sin(t * 4 + i) * 8} cy={190 - k * 150} r={9 + (i % 3) * 4} fill="white" opacity={0.8} stroke={INK} strokeWidth={3} />; })}
    {Array.from({length: 9}, (_, i) => {
      const a = t * (2.2 + heat * 2.5) + i * 1.7, px = Math.sin(a * 1.3 + i) * 150, py = -90 + Math.abs(Math.sin(a + i * 0.6)) * 100;
      return <circle key={i} cx={px} cy={py} r={14} fill="#ffe9a8" stroke={INK} strokeWidth={4} />;
    })}
    {arrows && [-110, 0, 110].map((ax, i) => <g key={i} transform={`translate(${ax},-125) scale(${1 + Math.sin(t * 8 + i) * 0.12})`}><path d="M0,0 L-24,26 L-8,26 L-8,52 L8,52 L8,26 L24,26 Z" fill="#E3262B" stroke={INK} strokeWidth={4} /></g>)}
    <path d="M-215,-150 Q-215,-215 0,-215 Q215,-215 215,-150 L215,-120 L-215,-120 Z" fill="#aab4be" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
  </g>
);

const Flame: React.FC<{t: number; x: number; y: number; s?: number}> = ({t, x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[-90, -30, 30, 90].map((fx, i) => { const h = 70 + Math.sin(t * 14 + i * 2) * 18; return <path key={i} d={`M${fx - 22},0 Q${fx - 26},${-h * 0.5} ${fx},${-h} Q${fx + 26},${-h * 0.5} ${fx + 22},0 Z`} fill={i % 2 ? '#ff9a2e' : '#ffd23d'} stroke={INK} strokeWidth={4} />; })}
  </g>
);

const Stove: React.FC<{y: number}> = ({y}) => (
  <g><rect x={120} y={y} width={840} height={60} rx={14} fill="#3a3d46" stroke={INK} strokeWidth={SW} /><rect x={120} y={y + 60} width={840} height={400} fill="#4a4f5a" stroke={INK} strokeWidth={SW} /></g>
);

const Gauge: React.FC<{x: number; y: number; s?: number; v: number}> = ({x, y, s = 1, v}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={190} fill="white" stroke={INK} strokeWidth={SW + 3} />
    <path d="M-150,60 A170,170 0 0 1 -30,-165" fill="none" stroke="#3fae5a" strokeWidth={26} />
    <path d="M-30,-165 A170,170 0 0 1 100,-140" fill="none" stroke="#ffc83d" strokeWidth={26} />
    <path d="M100,-140 A170,170 0 0 1 150,60" fill="none" stroke="#E3262B" strokeWidth={26} />
    {Array.from({length: 9}, (_, i) => <line key={i} x1={0} y1={-130} x2={0} y2={-108} stroke={INK} strokeWidth={6} transform={`rotate(${-120 + i * 30})`} />)}
    <line x1={0} y1={0} x2={0} y2={-135} stroke="#E3262B" strokeWidth={14} strokeLinecap="round" transform={`rotate(${-120 + v * 200})`} />
    <circle r={20} fill={INK} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><RoomBG />
    <Puffs t={t} x={540} y={730} n={6} rise={330} fast={2} spread={110} />
    <Cooker x={540} y={1010} s={1.55} t={t} shake={1} lift={26 + Math.abs(Math.sin(t * 20)) * 14} />
    <Bean x={170} y={1700} s={1.0} t={t} mood="scream" pose="armsUp" {...CHEF} />
    <Vignette /></Frame>, zoom: 0.08},
  jump: {C: ({t}) => <Frame><Defs /><RoomBG />
    <Stove y={1250} />
    <Flame t={t} x={540} y={1250} s={1.2} />
    <Cooker x={540} y={990} s={1.35} t={t} lift={0} />
    <Bean x={200} y={1100} s={0.9} t={t} mood="smug" pose="hold" {...CHEF} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  seal: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d9ecff" c2="#8ec5f2" />
    <Cutaway t={t} x={540} y={1030} s={1.55} arrows />
    <Vignette /></Frame>, zoom: 0.06},
  climb: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Gauge x={540} y={1040} s={1.6} v={0.15 + easeOut(clamp(t / (d * 0.85))) * 0.65} />
    <Vignette /></Frame>, zoom: 0.07},
  dal: {C: ({t}) => <Frame><Defs /><RoomBG />
    <g transform="translate(540,1060)"><ellipse cx={0} cy={110} rx={260} ry={46} fill="#8a4b2a" opacity={0.0} /><path d="M-250,0 Q-250,190 0,190 Q250,190 250,0 Z" fill="#e8e3da" stroke={INK} strokeWidth={SW} /><ellipse cx={0} cy={0} rx={250} ry={55} fill="#f2b632" stroke={INK} strokeWidth={SW} />{[-120, -30, 70, 140].map((px, i) => <circle key={i} cx={px} cy={Math.sin(t * 5 + i) * 6} r={14} fill="#c98a1c" stroke={INK} strokeWidth={3} />)}</g>
    <Puffs t={t} x={540} y={1000} n={5} rise={300} spread={70} />
    <Clock x={900} y={780} s={0.8} h={12} m={Math.min(t * 40, 59)} />
    <Bean x={200} y={1650} s={1.1} t={t} mood="happy" pose="hold" {...CHEF} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  wants: {C: ({t}) => <Frame><Defs /><RoomBG />
    <Cooker x={540} y={1010} s={1.55} t={t} shake={0.7} glow={0.5 + Math.sin(t * 9) * 0.3} />
    <Bean x={190} y={1650} s={1.1} t={t} mood="worried" pose="shrug" {...CHEF} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  papin: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#d9c7a3" c2="#8f7348" />
    <g transform="translate(540,1040)"><path d="M-220,-120 L-220,190 Q0,230 220,190 L220,-120 Z" fill="#555b63" stroke={INK} strokeWidth={SW} /><ellipse cx={0} cy={-120} rx={220} ry={50} fill="#3a3f46" stroke={INK} strokeWidth={SW} />{[-150, -50, 50, 150].map((rx, i) => <circle key={i} cx={rx} cy={10 + (i % 2) * 90} r={10} fill="#2b2b30" />)}</g>
    <Bean x={850} y={1620} s={1.1} t={t} mood={t < d * 0.5 ? 'smug' : 'shock'} pose={t < d * 0.5 ? 'point' : 'armsUp'} hair="bob" hairColor="#e9e3d6" body="#7a3d5a" flip />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  valve: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e6f1ff" c2="#9bc8ef" />
    <Cooker x={540} y={1050} s={1.5} t={t} />
    <g transform={`translate(${540 + 130 * 1.5},${1050 - 135 * 1.5}) scale(${pop(fr(t), 0.3) * 1.5})`}><circle r={26} fill="#E3262B" stroke={INK} strokeWidth={SW} /><rect x={-12} y={-40} width={24} height={30} fill="#E3262B" stroke={INK} strokeWidth={5} /></g>
    <Bean x={190} y={1650} s={1.1} t={t} mood="smug" pose="point" hair="bob" hairColor="#e9e3d6" body="#7a3d5a" />
    <Vignette /></Frame>, zoom: 0.06},
  safety: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <Cooker x={540} y={1050} s={1.5} t={t} valve shake={0.3} />
    <Puffs t={t} x={540 + 195} y={1050 - 205} n={4} rise={240} spread={80} fast={2} />
    <Vignette /></Frame>, zoom: 0.08},
  weight: {C: ({t}) => <Frame><Defs /><RoomBG />
    <Cooker x={540} y={1050} s={1.7} t={t} lift={Math.abs(Math.sin(t * 7)) * 30} />
    <Puffs t={t} x={540} y={1050 - 270 * 1.7} n={7} rise={300} spread={130} fast={2.4} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  whistle: {C: ({t}) => <Frame><Defs /><RoomBG />
    <Cooker x={640} y={1010} s={1.35} t={t} shake={0.5} lift={14 + Math.abs(Math.sin(t * 20)) * 10} />
    <Puffs t={t} x={640} y={1010 - 270 * 1.35} n={5} rise={280} spread={100} fast={2.2} />
    {[0, 1, 2].map((i) => { const k = (t * 2 + i / 3) % 1; return <path key={i} d={`M${560 - k * 120},${690 - k * 60} q-30,-30 0,-60 M${520 - k * 120},${710 - k * 60} q-48,-40 0,-90`} stroke="#ffc83d" strokeWidth={10} fill="none" strokeLinecap="round" opacity={1 - k} />; })}
    <Bean x={180} y={1650} s={1.1} t={t} mood="shock" pose="armsUp" {...CHEF} />
    <Vignette /></Frame>, zoom: 0.07},
  scream: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Cooker x={540} y={1050} s={1.35} t={t} valve />
    <Bean x={160} y={1660} s={1.1} t={t} mood="smug" pose="idle" {...CHEF} blush />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d9ecff" c2="#5e8fd6" rays t={t} />
    <g transform={`translate(540,1020) rotate(${t * 40})`}><circle r={250} fill="#2b2b30" stroke={INK} strokeWidth={SW} /><circle r={150} fill="#9aa3ad" stroke={INK} strokeWidth={SW} />{Array.from({length: 6}, (_, i) => <line key={i} x1={0} y1={0} x2={0} y2={-150} stroke={INK} strokeWidth={8} transform={`rotate(${i * 60})`} />)}<circle r={26} fill={INK} /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const tw = wordT(tl, 'twenty', S('climb'));
  const tx = wordT(tl, 'exploding', S('papin'));
  const tv = wordT(tl, 'valve', S('safety'));
  const tws = wordT(tl, 'whistle', S('weight'));
  const tsc = wordT(tl, 'scream', S('scream'));
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Why doesn't your pressure cooker explode?" to={S('jump')} color="#E3262B" />
      <Pill text="10 MIN EARLIER" from={S('jump') + 0.05} to={S('seal')} x={0.64} y={0.3} />
      <Pill text="SEALED LID" from={S('seal') + 0.1} to={S('climb')} y={0.3} />
      <Pill text="STEAM TRAPPED" from={S('seal') + 0.9} to={S('climb')} y={0.37} color="#ffffff" size={48} />
      <BigText text="120°C" from={tw - 0.1} to={S('dal')} y={0.3} size={190} />
      <Pill text="DAL IN MINUTES" from={S('dal') + 0.1} to={S('wants')} y={0.3} />
      <Icon kind="warn" from={S('wants') + 0.2} to={S('papin')} x={0.78} y={0.27} size={200} />
      <Pill text="DENIS PAPIN" from={S('papin') + 0.05} to={S('valve')} y={0.27} />
      <BigText text="1679" from={S('papin') + 0.2} to={tx} y={0.35} size={150} />
      <BigText text="BOOM" from={tx} to={S('valve')} y={0.35} size={170} color="#E3262B" />
      <Burst at={tx} y={0.55} r={380} />
      <DrawArrow d="M330,560 Q620,470 740,790" from={S('valve') + 0.5} dur={0.5} to={S('safety')} />
      <KineticTitle text="SAFETY VALVE" from={S('safety') + 0.1} to={S('weight')} y={0.3} size={120} accent={['valve']} />
      <StarBurst at={tv} y={0.45} />
      <Pill text="WHISTLE" from={tws} to={S('scream')} y={0.28} />
      <KineticTitle text="NOT A WARNING" from={tsc} to={S('next')} y={0.3} size={110} accent={['warning']} />
      <Icon kind="check" from={tsc + 0.9} to={S('next')} y={0.4} size={200} />
      <KineticTitle text="NEXT: WHY DON'T TYRES BURST?" from={S('next') + 0.05} y={0.3} size={100} accent={['tyres']} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('jump') + 0.05, name: 'pop', vol: 0.45}, {at: S('seal') + 0.1, name: 'pop', vol: 0.45}, {at: S('seal') + 0.9, name: 'blip', vol: 0.3});
  out.push({at: S('climb') - 0.3, name: 'riser', vol: 0.3});
  for (let k = 0; k < 8; k++) out.push({at: S('climb') + 0.1 + k * 0.17, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'twenty', S('climb')) - 0.1, name: 'stamp', vol: 0.55});
  out.push({at: S('dal') + 0.1, name: 'ding', vol: 0.4}, {at: S('wants') + 0.2, name: 'pop', vol: 0.5});
  out.push({at: S('papin') + 0.05, name: 'pop', vol: 0.4}, {at: wordT(tl, 'exploding', S('papin')), name: 'impact', vol: 0.7});
  out.push({at: S('valve') + 0.3, name: 'pop', vol: 0.55}, {at: wordT(tl, 'valve', S('safety')), name: 'ding', vol: 0.5});
  out.push({at: S('weight') + 0.1, name: 'blip', vol: 0.4}, {at: wordT(tl, 'whistle', S('weight')), name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'scream', S('scream')), name: 'impact', vol: 0.5}, {at: wordT(tl, 'scream', S('scream')) + 0.9, name: 'ding', vol: 0.4});
  out.push({at: S('next') + 0.05, name: 'pop', vol: 0.45});
  return out;
};

export const pressurecooker: EpisodeModule = {Visual, sfx};
