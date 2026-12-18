import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, easeIn, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const DAY = {top: '#6ec3f5', bottom: '#d6f0ff', ground: '#9aa0a8', hills: '#8ccf5a'};

const Car: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-230,-70 L-200,-150 Q-180,-190 -120,-190 L60,-190 Q120,-190 150,-140 L220,-100 L240,-70 L240,0 L-240,0 Z" fill="#e8553d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-150,-170 L50,-170 L100,-120 L-170,-120 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
    {[-140, 140].map((wx) => <g key={wx} transform={`translate(${wx},0)`}><circle r={52} fill="#2a2a2a" stroke={INK} strokeWidth={SW} /><circle r={20} fill="#999" /><line x1={0} y1={-40} x2={0} y2={40} stroke="#999" strokeWidth={5} transform={`rotate(${t * 500})`} /></g>)}
  </g>
);

const Bike: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[-130, 130].map((wx) => <g key={wx} transform={`translate(${wx},0)`}><circle r={90} fill="none" stroke={INK} strokeWidth={14} /><g transform={`rotate(${t * 300})`}><line x1={-90} y1={0} x2={90} y2={0} stroke="#888" strokeWidth={5} /><line x1={0} y1={-90} x2={0} y2={90} stroke="#888" strokeWidth={5} /></g></g>)}
    <path d="M-130,0 L-30,-130 L90,-130 L130,0 M-30,-130 L20,0 L-130,0 M90,-130 L80,-190" fill="none" stroke="#2f6fd6" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
    <rect x={40} y={-210} width={90} height={16} rx={8} fill={INK} />
    <rect x={-70} y={-160} width={80} height={24} rx={10} fill={INK} />
  </g>
);

const Road: React.FC<{t: number; y?: number; speed?: number}> = ({t, y = 1500, speed = 900}) => (
  <g>
    <rect x={0} y={y - 120} width={1080} height={1920 - y + 120} fill="#4a4e57" />
    <rect x={0} y={y - 124} width={1080} height={14} fill="#e8e8e8" />
    {Array.from({length: 8}, (_, i) => { const x = (((i * 220 - t * speed) % 1760) + 1760) % 1760 - 220; return <rect key={i} x={x} y={y + 100} width={120} height={16} rx={6} fill="#ffd23d" />; })}
  </g>
);

const Rails: React.FC<{t: number; y?: number; speed?: number}> = ({t, y = 1250, speed = 1400}) => (
  <g>
    <rect x={0} y={y} width={1080} height={1920 - y} fill="#7a6a58" />
    <rect x={0} y={y} width={1080} height={16} fill="#444" />
    {Array.from({length: 12}, (_, i) => { const x = (((i * 130 - t * speed) % 1560) + 1560) % 1560 - 200; return <rect key={i} x={x} y={y + 30} width={60} height={130} fill="#5b4632" />; })}
    <rect x={0} y={y - 6} width={1080} height={12} fill="#cfd6e0" stroke={INK} strokeWidth={3} />
  </g>
);

const Lines: React.FC<{t: number; y: number}> = ({t, y}) => <g>{[0, 1, 2, 3].map((i) => <line key={i} x1={1000 - ((t * 2 + i * 0.25) % 1) * 400} y1={y + i * 55} x2={1100 - ((t * 2 + i * 0.25) % 1) * 400} y2={y + i * 55} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={0.7} />)}</g>;

const Disc: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={230} fill="#b8bec7" stroke={INK} strokeWidth={SW} />
    <g transform={`rotate(${t * 240})`}>{Array.from({length: 8}, (_, i) => <circle key={i} cx={0} cy={-150} r={26} fill="#4a4e57" transform={`rotate(${i * 45})`} />)}</g>
    <circle r={50} fill="#8e96a3" stroke={INK} strokeWidth={6} />
    <rect x={150} y={-120} width={120} height={240} rx={26} fill="#E3262B" stroke={INK} strokeWidth={SW} />
  </g>
);

/** wheel + brake shoe + pressure pipe. on=0 shoe held off, on=1 shoe slammed on */
const AirBrake: React.FC<{t: number; burst: number}> = ({t, burst}) => {
  const gap = 90 * (1 - easeOut(burst));
  return <g>
    <rect x={0} y={1420} width={1080} height={500} fill="#5b4a3a" />
    <circle cx={540} cy={1180} r={250} fill="#4a4e57" stroke={INK} strokeWidth={SW} />
    <circle cx={540} cy={1180} r={90} fill="#8e96a3" stroke={INK} strokeWidth={6} />
    <rect x={900} y={1150} width={150} height={60} fill="#cfd6e0" stroke={INK} strokeWidth={6} />
    <rect x={790 + gap * 0.8} y={1080} width={90} height={200} rx={22} fill="#E3262B" stroke={INK} strokeWidth={SW} />
    <path d="M1050,1180 L1050,860 L160,860" fill="none" stroke="#6ec3f5" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M1050,1180 L1050,860 L160,860" fill="none" stroke="#e6f6ff" strokeWidth={10} strokeLinecap="round" strokeDasharray="30 40" strokeDashoffset={-t * (burst < 0.05 ? 0 : 0)} />
    {burst > 0.02 && burst < 0.9 && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={450 + (i - 2) * 40 + ((t * 5 + i * 0.3) % 1) * 30} cy={830 - ((t * 3 + i * 0.2) % 1) * 160} r={16 + i * 3} fill="white" opacity={0.7} />)}
    {burst > 0.02 && <path d="M420,830 l-30,-50 l40,10 l20,-60 l30,70 l50,-20 l-30,70 z" fill="#ffd23d" stroke={INK} strokeWidth={5} />}
    <g transform="translate(150,700) scale(0.75)"><circle r={110} fill="white" stroke={INK} strokeWidth={SW} /><path d="M-80,40 A90,90 0 1 1 80,40" fill="none" stroke="#ddd" strokeWidth={14} /><line x1={0} y1={0} x2={0} y2={-80} stroke="#E3262B" strokeWidth={10} strokeLinecap="round" transform={`rotate(${70 - easeOut(burst) * 140})`} /><circle r={12} fill={INK} /></g>
  </g>;
};

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1000} />
    <Rails t={t} y={1010} speed={500} />
    <Train x={560} y={1010} s={0.62} />
    <Road t={t} y={1500} speed={500} />
    <Car x={700} y={1640} s={0.8} t={t} />
    <Bean x={230} y={1780} s={1.1} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.07},
  off: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe2a8" c2="#d98b3a" />
    <Disc x={540} y={1100} s={1.5} t={t * (t < 0.5 ? 1 : 1)} />
    {t > 0.35 && <g transform={`translate(540,1100) scale(${pop(fr(t), 0.35)})`}><line x1={-200} y1={-200} x2={200} y2={200} stroke="#E3262B" strokeWidth={44} strokeLinecap="round" /><line x1={200} y1={-200} x2={-200} y2={200} stroke="#E3262B" strokeWidth={44} strokeLinecap="round" /></g>}
    <Bean x={200} y={1800} s={1.0} t={t} mood="shock" pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  bike: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1000} />
    <Road t={t} y={1450} speed={700} />
    <Bike x={540} y={1470} s={1.35} t={t} />
    <Bean x={470} y={1330} s={0.7} t={t} mood={t > 0.7 ? 'scream' : 'worried'} pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  car: {C: ({t}) => {
    const x = 120 + easeOut(clamp(t / 2.6)) * 560;
    return <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={950} />
      <Road t={t} y={1450} speed={0} />
      <rect x={760} y={1560} width={14} height={200} fill="#fff" />
      <Label x={767} y={1830} text="STOP" size={60} color="white" />
      <Car x={x} y={1630} s={0.95} t={t * (1 - clamp(t / 2.6))} />
      <Bean x={900} y={1330} s={0.8} t={t} mood="happy" pose="idle" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  drag: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={950} />
    <Road t={t} y={1450} speed={1300} />
    <Car x={500} y={1630} s={1.0} t={t} />
    <Lines t={t} y={1250} />
    <Lines t={t + 0.4} y={1480} />
    <Bean x={180} y={1280} s={0.8} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  sail: {C: ({t}) => {
    const x = -200 + easeIn(clamp(t / 1.6)) * 1500;
    return <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={950} />
      <Road t={t} y={1450} speed={0} />
      <rect x={380} y={1360} width={320} height={460} fill="#e6e6e6" opacity={0.25} />
      <Car x={x} y={1630} s={0.95} t={t} />
      <Lines t={t} y={1320} />
      <Bean x={160} y={1250} s={0.8} t={t} mood="scream" pose="armsUp" body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.05},
  train: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1000} />
    <Rails t={t} y={1300} speed={2400} />
    <Train x={540 + Math.sin(t * 40) * 3} y={1300} s={0.78} />
    <Lines t={t} y={820} />
    <Bean x={910} y={1860} s={0.72} t={t} mood={t > 1 ? 'scream' : 'shock'} pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  need: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1100} />
    <Rails t={t} y={1350} speed={300} />
    <Train x={260 + clamp(t / 2.5) * 220} y={1350} s={0.5} />
    <path d="M100,1500 L800,1500" stroke="white" strokeWidth={10} />
    <rect x={92} y={1480} width={10} height={40} fill="white" /><rect x={798} y={1480} width={10} height={40} fill="white" />
    <Label x={450} y={1600} text="3 KM" size={90} color="white" />
    <Bean x={930} y={1870} s={0.72} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  nobrake: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1000} />
    <Rails t={t} y={1300} speed={2600} />
    <Train x={540 + Math.sin(t * 40) * 3} y={1300} s={0.78} />
    <Lines t={t} y={820} />
    <Bean x={910} y={1860} s={0.72} t={t} mood="scream" pose="armsUp" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  cover: {C:({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1100} />
    <Rails t={t} y={1350} speed={2200} />
    <g>{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={80 + i * 220} y={1560} width={10} height={70} fill="#ffd23d" /><Label x={85 + i * 220} y={1700} text={`${i * 100}`} size={48} color="white" /></g>)}</g>
    <Train x={300 + clamp(t / 2.5) * 640} y={1350} s={0.55} />
    <Bean x={150} y={1190} s={0.7} t={t} mood="shock" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  relax: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <Bean x={540} y={1990} s={2.0} t={t} mood="smug" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.12},
  air: {C: ({t, T}) => {
    const s0 = T - t; const slam = wordT(tl, 'slam', s0) - s0;
    return <Frame><Defs /><PlainBG c1="#e6f6ff" c2="#9fd8ff" />
      <AirBrake t={t} burst={clamp((t - slam + 0.1) / 0.35)} />
      <Bean x={200} y={1830} s={0.9} t={t} mood={t > slam ? 'shock' : 'happy'} pose={t > slam ? 'armsUp' : 'point'} body="#2f6fd6" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  fail: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} horizon={1000} />
    <Rails t={0} y={1300} speed={0} />
    <Train x={540} y={1300} s={0.78} />
    <Bean x={900} y={1800} s={1.0} t={t} mood="happy" pose="wave" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.07},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Bean x={540} y={1850} s={2.0} t={t} mood="smug" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, zoom: 0.1},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#10243d" c2="#2a4a78" rays t={t} />
    <circle cx={740} cy={1000} r={210} fill="#f2efe0" stroke={INK} strokeWidth={SW} />
    {[[670, 930, 42], [810, 1060, 55], [690, 1100, 28]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#d4d0bd" />)}
    <Bean x={540} y={1760} s={1.3} t={t} mood="worried" pose="idle" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <BigText text="NO BRAKES" sub="5 SECONDS" from={0.05} to={S('off')} y={0.27} size={150} />
      <Burst at={wordT(tl, 'brakes')} y={0.5} r={300} />
      <KineticTitle text="BRAKES OFF" from={S('off') + 0.1} to={S('bike')} y={0.3} size={110} accent={['OFF']} />
      <BigText text="1" sub="BIKE ROLLS ON" from={S('bike') + 0.1} to={S('car')} y={0.28} size={170} />
      <BigText text="2" sub="80 M WITH BRAKES" from={S('car') + 0.1} to={S('drag')} y={0.28} size={150} />
      <Pill text="ONLY AIR + TYRE DRAG" from={S('drag') + 0.1} to={S('sail')} y={0.3} size={46} color="#ffffff" />
      <Pill text="NO STOPPING" from={S('sail') + 0.1} to={S('train')} y={0.3} color="#ffffff" />
      <BigText text="3" sub="300 KM/H" from={S('train') + 0.1} to={S('need')} y={0.28} size={150} />
      <Pill text="3 KM TO STOP" from={S('need') + 0.1} to={S('nobrake')} y={0.3} />
      <StarBurst at={S('need') + 0.1} y={0.6} />
      <Pill text="NO BRAKES = ROLLS ON" from={S('nobrake') + 0.1} to={S('cover')} y={0.3} size={46} />
      <Counter toVal={400} suffix=" M IN 5 S" from={S('cover') + 0.1} to={S('relax')} dur={1.6} y={0.3} size={110} />
      <DrawArrow d="M120,1450 L960,1450" from={S('cover') + 0.2} dur={1.2} to={S('relax')} />
      <KineticTitle text="BUILT BACKWARDS" from={S('relax') + 0.1} to={S('air')} y={0.3} size={100} accent={['BACKWARDS']} />
      <Pill text="PRESSURE = BRAKES OFF" from={S('air') + 0.1} to={wordT(tl, 'slam', S('air'))} y={0.3} size={46} color="#ffffff" />
      <Pill text="PRESSURE LOST = BRAKES ON" from={wordT(tl, 'slam', S('air')) - 0.5} to={S('fail')} y={0.3} size={44} />
      <StarBurst at={wordT(tl, 'slam', S('air'))} y={0.6} />
      <BigText text="FAIL-SAFE" from={S('fail') + 0.1} to={S('end')} y={0.3} size={140} />
      <Pill text="BROKEN TRAIN BRAKES ITSELF" from={S('end') + 0.1} to={S('next')} y={0.3} size={46} color="#ffffff" />
      <BigText text="NEXT" sub="MOON VANISHES?" from={S('next') + 0.05} y={0.3} size={150} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: wordT(tl, 'brakes'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('off') + 0.35, name: 'stamp', vol: 0.6});
  for (const id of ['bike', 'car', 'train']) out.push({at: S(id) + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('sail') + 0.2, name: 'riser', vol: 0.3}, {at: S('train') + 0.2, name: 'riser', vol: 0.3});
  out.push({at: S('need') + 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 10; k++) out.push({at: S('cover') + 0.1 + k * 0.15, name: 'tick', vol: 0.25});
  out.push({at: S('relax') + 0.2, name: 'ding', vol: 0.4});
  out.push({at: wordT(tl, 'slam', S('air')), name: 'thud', vol: 0.7}, {at: wordT(tl, 'slam', S('air')), name: 'impact', vol: 0.4});
  out.push({at: S('fail') + 0.2, name: 'stamp', vol: 0.6}, {at: S('fail') + 0.25, name: 'ding', vol: 0.4});
  out.push({at: S('end') + 0.2, name: 'ding', vol: 0.35}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatifbrakesfail: EpisodeModule = {Visual, sfx};
