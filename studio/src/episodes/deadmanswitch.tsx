import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, shotOf} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const DAY = {top: '#6ec3f5', bottom: '#e3f4ff', ground: '#8ccf5a', hills: '#7fb86a'};
const PILOT = {hair: 'cap' as const, hairColor: '#2b3f5c', body: '#e08a3c'};

const Rails: React.FC<{y: number; t: number; speed?: number}> = ({y, t, speed = 900}) => (
  <g>
    <rect x={0} y={y} width={1080} height={260} fill="#9a7b55" />
    <rect x={0} y={y} width={1080} height={14} fill="#555" stroke={INK} strokeWidth={4} />
    {Array.from({length: 14}, (_, i) => <rect key={i} x={(((i * 110 - t * speed) % 1540) + 1540) % 1540 - 160} y={y + 30} width={36} height={120} fill="#6b4a2b" />)}
  </g>
);

const Cab: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="#cfd6df" />
    <rect x={80} y={300} width={920} height={620} rx={30} fill="#9fd8ff" stroke={INK} strokeWidth={SW} />
    <rect x={0} y={1280} width={1080} height={640} fill="#4a5568" />
    <rect x={60} y={1200} width={960} height={110} rx={20} fill="#2d3748" stroke={INK} strokeWidth={SW} />
  </g>
);

const Light: React.FC<{x: number; y: number; on: boolean; r?: number}> = ({x, y, on, r = 60}) => (
  <g><circle cx={x} cy={y} r={r} fill={on ? '#ff3b30' : '#5a1f1f'} stroke={INK} strokeWidth={SW} />
    {on && <circle cx={x} cy={y} r={r * 1.6} fill="#ff3b30" opacity={0.3} />}</g>
);

const Btn: React.FC<{x: number; y: number; down?: boolean}> = ({x, y, down}) => (
  <g transform={`translate(${x},${y + (down ? 12 : 0)})`}><ellipse cx={0} cy={20} rx={95} ry={30} fill="#222" /><ellipse cx={0} cy={0} rx={90} ry={32} fill={down ? '#2aa84a' : '#2fd35c'} stroke={INK} strokeWidth={SW} /></g>
);

const shots = (_tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs />
    <rect width={1080} height={960} fill="#bfe6ff" /><rect y={960} width={1080} height={960} fill="#e3d6ff" />
    <Train x={700} y={900} s={0.45} />
    <Bean x={240} y={900} s={0.8} t={t} mood="happy" pose="wave" {...PILOT} />
    <Label x={540} y={1000} text="AWAKE = RUNS" size={64} color="#1f6f2f" />
    <Train x={700} y={1700} s={0.45} />
    <Bean x={240} y={1700} s={0.8} t={t} mood="sleep" pose="sit" {...PILOT} />
    <Label x={540} y={1790} text="FAINTED = STOPS" size={64} color="#c0261f" />
    <line x1={0} y1={960} x2={1080} y2={960} stroke={INK} strokeWidth={10} />
    <Vignette /></Frame>, zoom: 0.04},
  same: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1380} t={t} speed={300} />
    <Train x={560 + t * 40} y={1400} s={0.95} />
    <Vignette /></Frame>, zoom: 0.05},
  cab: {C: ({t}) => <Frame><Defs /><Cab />
    <Bean x={540} y={1700} s={1.7} t={t} mood="neutral" pose="sit" {...PILOT} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  sleepy: {C: ({t}) => <Frame><Defs /><Cab />
    <g transform={`rotate(${Math.min(25, t * 14)},540,1700)`}><Bean x={540} y={1700} s={1.7} t={t} mood="sleep" pose="sit" {...PILOT} /></g>
    <Vignette /></Frame>, zoom: 0.07},
  rolling: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1380} t={t} />
    <Train x={540} y={1400} s={0.95} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  device: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e8eef7" c2="#9fb3cc" />
    <rect x={190} y={1000} width={700} height={520} rx={40} fill="#2d3748" stroke={INK} strokeWidth={SW} />
    <Light x={540} y={1180} on={false} r={90} />
    <Btn x={540} y={1400} />
    <Vignette /></Frame>, zoom: 0.07},
  flash: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e8eef7" c2="#9fb3cc" />
    <rect x={190} y={1000} width={700} height={520} rx={40} fill="#2d3748" stroke={INK} strokeWidth={SW} />
    <Light x={540} y={1180} on={Math.sin(t * 14) > 0} r={90} />
    <Btn x={540} y={1400} />
    <Label x={540} y={1620} text="BZZZT!" size={90} color="#c0261f" />
    <Vignette /></Frame>, zoom: 0.07},
  press: {C: ({t}) => <Frame><Defs /><Cab />
    <Bean x={400} y={1700} s={1.5} t={t} mood="happy" pose="point" {...PILOT} />
    <Btn x={780} y={1560} down={t > 0.5} />
    <Light x={780} y={1380} on={t < 0.5} r={50} />
    <Vignette /></Frame>, zoom: 0.06},
  term: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <Btn x={540} y={1300} down={Math.sin(t * 5) > 0} />
    <Light x={540} y={1050} on={Math.sin(t * 5) < 0} r={80} />
    <Vignette /></Frame>, zoom: 0.08},
  louder: {C: ({t}) => <Frame><Defs /><Cab />
    <g transform={`rotate(${Math.min(25, t * 10)},540,1700)`}><Bean x={540} y={1700} s={1.7} t={t} mood="sleep" pose="sit" {...PILOT} /></g>
    <Light x={200} y={1000} on={Math.sin(t * 18) > 0} r={80} />
    {[0, 1, 2].map((i) => <circle key={i} cx={200} cy={1000} r={120 + ((t * 2 + i * 0.33) % 1) * 300} fill="none" stroke="#ff3b30" strokeWidth={8} opacity={1 - ((t * 2 + i * 0.33) % 1)} />)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  brakes: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1380} t={t} speed={Math.max(0, 900 * (1 - t / 1.8))} />
    <Train x={540 + Math.min(40, t * 30)} y={1400} s={0.95} />
    {t > 0.2 && [0, 1, 2, 3].map((i) => <circle key={i} cx={180 + i * 120 + Math.sin(t * 30 + i) * 6} cy={1370} r={14} fill="#ffd23d" opacity={0.8} />)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  check: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e8eef7" c2="#9fb3cc" />
    <Light x={540} y={1150} on={Math.sin(t * 4) > 0} r={90} />
    <Bean x={540} y={1750} s={1.4} t={t} mood="happy" pose="idle" {...PILOT} />
    <Vignette /></Frame>, zoom: 0.07},
  safe: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Rails y={1380} t={t} speed={500} />
    <Train x={540} y={1400} s={0.95} />
    <Bean x={300} y={1280} s={0.6} t={t} mood="smug" pose="wave" {...PILOT} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Bean x={540} y={1650} s={1.6} t={t} mood="worried" pose="shrug" {...PILOT} />
    <Vignette /></Frame>, zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const term = wordT(tl, 'switch', S('term'));
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="WHY DOES A TRAIN STOP IF THE DRIVER FAINTS?" to={S('same')} color="#1d1d22" />
      <Burst at={wordT(tl, 'faints')} y={0.2} r={300} />
      <Pill text="LOCO PILOT" from={S('cab') + 0.1} to={S('sleepy')} y={0.3} />
      <BigText text="HUNDREDS OF TONS" from={S('rolling') + 0.3} to={S('device')} y={0.3} size={80} />
      <Pill text="VIGILANCE DEVICE" from={S('device') + 0.1} to={S('flash')} y={0.3} size={50} />
      <DrawArrow d="M540,640 C560,760 540,860 540,960" from={S('flash') + 0.3} dur={0.5} to={S('press')} />
      <Pill text="I'M AWAKE!" from={S('press') + 0.4} to={S('term')} y={0.3} />
      <KineticTitle text="DEAD MAN'S SWITCH" from={S('term') + 0.05} to={S('louder')} y={0.3} size={110} accent={['SWITCH']} />
      <StarBurst at={term} y={0.45} />
      <BigText text="BRAKES ON!" from={S('brakes') + 0.05} to={S('check')} y={0.3} size={130} color="#ff5a4d" />
      <Pill text="NEXT: ALL BRAKES FAIL?" from={S('next') + 0.1} y={0.3} size={48} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: wordT(tl, 'faints'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  for (let k = 0; k < 6; k++) out.push({at: S('flash') + k * 0.22, name: 'blip', vol: 0.35});
  out.push({at: S('press') + 0.5, name: 'pop', vol: 0.5}, {at: S('term') + 0.1, name: 'ding', vol: 0.4});
  for (let k = 0; k < 8; k++) out.push({at: S('louder') + k * 0.2, name: 'tick', vol: 0.4});
  out.push({at: S('brakes'), name: 'impact', vol: 0.7}, {at: S('brakes') + 0.1, name: 'stamp', vol: 0.5});
  out.push({at: S('next') + 0.1, name: 'riser', vol: 0.3});
  return out;
};

export const deadmanswitch: EpisodeModule = {Visual, sfx};
