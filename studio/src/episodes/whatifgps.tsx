import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Clock, Defs, Frame, INK, Label, PlainBG, Plane, SkyBG, SW, Vignette} from '../engine/Toon';
import {BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const BODY = '#2f6fd6';
const NIGHT = {c1: '#2a4a78', c2: '#0b1530'};

const Stars: React.FC<{t: number}> = ({t}) => <g>{Array.from({length: 40}, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={(i * 331) % 1500} r={3 + (i % 3)} fill="white" opacity={0.4 + 0.4 * Math.abs(Math.sin(t * 2 + i))} />)}</g>;

const Sat: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    {[-1, 1].map((k) => <g key={k} transform={`scale(${k},1)`}>
      <rect x={90} y={-60} width={230} height={120} fill="#2f6fd6" stroke={INK} strokeWidth={SW} />
      {[0, 1, 2].map((i) => <line key={i} x1={147 + i * 57} y1={-60} x2={147 + i * 57} y2={60} stroke="#9fd8ff" strokeWidth={5} />)}
      <line x1={90} y1={0} x2={320} y2={0} stroke="#9fd8ff" strokeWidth={5} />
    </g>)}
    <rect x={-90} y={-90} width={180} height={180} rx={20} fill="#d8dde6" stroke={INK} strokeWidth={SW} />
    <rect x={-60} y={-60} width={120} height={120} rx={12} fill="#ffc83d" stroke={INK} strokeWidth={5} />
  </g>
);

const Phone: React.FC<{x: number; y: number; s?: number; pin?: boolean; lost?: boolean; t?: number}> = ({x, y, s = 1, pin = true, lost, t = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-170} y={-300} width={340} height={600} rx={44} fill="#22262e" stroke={INK} strokeWidth={SW} />
    <rect x={-146} y={-262} width={292} height={524} rx={22} fill="#cfe9c0" />
    <path d="M-146,-80 L146,-180 M-60,-262 L-30,262 M-146,100 L146,60 M60,-262 L90,262" stroke="white" strokeWidth={18} fill="none" />
    <path d="M-146,-80 L146,-180 M-60,-262 L-30,262" stroke="#f0c75e" strokeWidth={6} fill="none" />
    {pin && !lost && <g transform="translate(20,-20)"><path d="M0,0 C-50,-70 -50,-110 0,-110 C50,-110 50,-70 0,0 Z" fill="#E3262B" stroke={INK} strokeWidth={5} /><circle cx={0} cy={-80} r={14} fill="white" /></g>}
    {lost && <Label x={Math.sin(t * 3) * 20} y={-10} text="?" size={240} color="#E3262B" />}
  </g>
);

const Bank: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-220,-300 L0,-440 L220,-300 Z" fill="#e8d9b0" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {[-150, -50, 50, 150].map((cx) => <rect key={cx} x={cx - 24} y={-290} width={48} height={270} fill="#f7efd6" stroke={INK} strokeWidth={5} />)}
    <rect x={-250} y={-20} width={500} height={40} rx={8} fill="#d8c898" stroke={INK} strokeWidth={SW} />
    <circle cx={0} cy={-345} r={32} fill="#ffc83d" stroke={INK} strokeWidth={5} /><Label x={0} y={-330} text="$" size={44} />
  </g>
);

const Tower: React.FC<{x: number; y: number; s?: number; t: number; waves?: number}> = ({x, y, s = 1, t, waves = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-70,0 L-14,-520 L14,-520 L70,0 Z" fill="none" stroke={INK} strokeWidth={14} strokeLinejoin="round" />
    <path d="M-52,-130 L52,-130 M-38,-260 L38,-260 M-26,-390 L26,-390 M-52,-130 L26,-260 L-38,-260 L14,-390 M52,-130 L-26,-260" stroke={INK} strokeWidth={8} fill="none" />
    <circle cx={0} cy={-540} r={24} fill="#E3262B" stroke={INK} strokeWidth={5} />
    {waves > 0 && [0, 1, 2].map((i) => { const k = (t * 0.9 + i * 0.33) % 1; return <circle key={i} cx={0} cy={-540} r={50 + k * 260} fill="none" stroke="#ffc83d" strokeWidth={8} opacity={waves * (1 - k)} />; })}
  </g>
);

const Pylon: React.FC<{x: number; y: number; s?: number; spark?: number}> = ({x, y, s = 1, spark = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-90,0 L-20,-560 L20,-560 L90,0 M-70,-160 L70,-160 M-50,-330 L50,-330 M-90,0 L20,-330 L-50,-330 L70,-160 L-70,-160 L50,-330" fill="none" stroke={INK} strokeWidth={12} strokeLinejoin="round" />
    <path d="M-200,-540 L200,-540 M-160,-440 L160,-440" stroke={INK} strokeWidth={14} strokeLinecap="round" />
    {spark > 0 && <path d="M-40,-540 l30,-40 l-10,40 l40,-10 l-20,50 z" fill="#ffd23d" stroke={INK} strokeWidth={4} opacity={spark} />}
  </g>
);

const Radio: React.FC<{x: number; y: number; s?: number; t: number; on?: boolean}> = ({x, y, s = 1, t, on = true}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-250} y={-260} width={500} height={260} rx={36} fill="#e8553d" stroke={INK} strokeWidth={SW} />
    <circle cx={-130} cy={-130} r={78} fill="#2a2a2a" stroke={INK} strokeWidth={SW} />
    <circle cx={-130} cy={-130} r={26} fill="#999" />
    <rect x={0} y={-210} width={210} height={90} rx={12} fill={on ? '#9fe870' : '#2b2f36'} stroke={INK} strokeWidth={6} />
    <Label x={105} y={-143} text={on ? 'DAB' : '--'} size={56} color={on ? INK : '#555'} />
    <line x1={150} y1={-260} x2={230} y2={-440} stroke={INK} strokeWidth={10} strokeLinecap="round" />
    {on && [0, 1, 2].map((i) => { const k = (t * 0.9 + i * 0.33) % 1; return <path key={i} d={`M${230 + 20 + k * 80},${-440 - k * 40} q40,-40 0,-80`} fill="none" stroke="#ffc83d" strokeWidth={8} opacity={1 - k} />; })}
  </g>
);

const Chart: React.FC<{x: number; y: number; s?: number; t: number; scramble?: number}> = ({x, y, s = 1, t, scramble = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-250} y={-300} width={500} height={320} rx={20} fill="#10243d" stroke={INK} strokeWidth={SW} />
    <path d="M-210,-60 L-130,-130 L-60,-90 L20,-200 L100,-150 L200,-250" fill="none" stroke="#6bd36b" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
    <Label x={0} y={-255} text={scramble ? '??:??:??' : '09:30:00'} size={54} color={scramble ? '#ff6b6b' : '#ffc83d'} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f2a54a" />
    <rect x={0} y={0} width={540} height={1920} fill="#bfe6ff" opacity={0.7} />
    <Phone x={270} y={1200} s={1.0} />
    <Bank x={810} y={1420} s={0.9} />
    <rect x={534} y={0} width={12} height={1920} fill={INK} />
    <Label x={270} y={1580} text="MAPS" size={90} color={INK} />
    <Label x={810} y={1580} text="BANKS" size={90} color={INK} />
    <Bean x={540} y={1850} s={0.9} t={t} mood="shock" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, zoom: 0.06},
  same: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} /><Stars t={t} />
    <Sat x={540} y={760 + Math.sin(t * 2) * 14} s={1.2} rot={-10} />
    <Bean x={540} y={1760} s={1.3} t={t} mood="worried" pose="point" body={BODY} look={0} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  clocks: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} /><Stars t={t} />
    <Sat x={540} y={760} s={0.9} rot={0} />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.4)) * 200})`}><Clock x={540} y={1060} s={1.0} h={10} m={10} sec={t * 6 * 2} /></g>
    <Vignette /></Frame>, zoom: 0.06},
  one: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Phone x={420} y={1180} s={1.2} lost={t > 0.8} t={t} />
    <Bean x={880} y={1780} s={1.2} t={t} mood={t > 0.8 ? 'sad' : 'neutral'} pose={t > 0.8 ? 'shrug' : 'idle'} body={BODY} flip />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  two: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#6ec3f5" bottom="#d6f0ff" ground="#8ccf5a" hills="#6fbf4a" horizon={1500} />
    <Tower x={540} y={1640} s={1.25} t={t} />
    <Bean x={200} y={1790} s={0.9} t={t} mood="neutral" pose="idle" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  drift: {C: ({t}) => {
    const dr = clamp((t - 0.4) / 1.8);
    return <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
      <Clock x={300} y={1130} s={1.15} h={3} m={0} sec={t * 6} />
      <Clock x={780} y={1130} s={1.15} h={3} m={0} sec={t * 6 + dr * 60} />
      <Label x={300} y={900} text="SATELLITE" size={54} />
      <Label x={780} y={900} text="BACKUP" size={54} />
      <Bean x={540} y={1860} s={0.85} t={t} mood={dr > 0.4 ? 'worried' : 'neutral'} pose="shrug" body={BODY} />
      <Vignette /></Frame>;
  }, zoom: 0.05},
  three: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d7e6ff" c2="#8fb4e8" />
    <Chart x={290} y={1000} s={0.95} t={t} scramble={t > 0.9 ? 1 : 0} />
    <Pylon x={800} y={1450} s={0.95} spark={Math.abs(Math.sin(t * 9)) * (t > 1.4 ? 1 : 0)} />
    <Bean x={470} y={1850} s={1.0} t={t} mood="scream" pose="armsUp" body={BODY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  planes: {C: ({t}) => <Frame><Defs /><SkyBG t={t} />
    <path d={`M-100,1000 C300,700 700,1200 1180,800`} fill="none" stroke="white" strokeWidth={10} strokeDasharray="6 26" strokeLinecap="round" />
    <Plane x={300 + t * 90} y={840 - t * 20} s={0.7} rot={-8} />
    <Bean x={540} y={1800} s={1.3} t={t} mood="smug" pose="idle" body={BODY} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  relax: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <Clock x={540} y={800} s={1.0} h={12} m={0} sec={clamp(t / 3) * 60} />
    <Bean x={540} y={1850} s={1.25} t={t} mood="smug" pose="idle" body={BODY} />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.08},
  radio: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Radio x={540} y={1250} s={1.2} t={t} />
    <Bean x={880} y={1800} s={1.0} t={t} mood="happy" pose="idle" body={BODY} flip />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  silent: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d9dde6" c2="#7f8796" />
    <Radio x={540} y={1250} s={1.2} t={t} on={false} />
    <Bean x={880} y={1800} s={1.0} t={t} mood="sad" pose="shrug" body={BODY} flip />
    <Vignette /></Frame>, zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.2)) * 300})`}><Clock x={440} y={1000} s={1.5} h={10} m={10} sec={t * 6 * 4} /></g>
    <Phone x={170} y={1500} s={0.35} />
    <Bean x={900} y={1800} s={1.1} t={t} mood="happy" pose="point" body={BODY} flip />
    <Vignette /></Frame>, zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG {...NIGHT} /><Stars t={t} />
    <circle cx={540} cy={1020} r={240} fill="#e8e6dc" stroke={INK} strokeWidth={SW} opacity={clamp(1 - (t - 1.2) / 0.8)} />
    <circle cx={460} cy={950} r={40} fill="#c7c4b6" /><circle cx={620} cy={1100} r={56} fill="#c7c4b6" /><circle cx={590} cy={890} r={28} fill="#c7c4b6" />
    <Bean x={540} y={1760} s={1.3} t={t} mood="shock" pose="point" body={BODY} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <BigText text="GPS OFF?" sub="EVERY SATELLITE" from={0.05} to={S('same')} y={0.27} size={150} />
      <Burst at={wordT(tl, 'gps')} y={0.5} r={300} />
      <KineticTitle text="SAME SATELLITES" from={S('same') + 0.1} to={S('clocks')} y={0.3} size={96} accent={['SATELLITES']} />
      <Pill text="ATOMIC CLOCKS" from={S('clocks') + 0.2} to={S('one')} y={0.3} />
      <StarBurst at={wordT(tl, 'atomic')} y={0.45} />
      <BigText text="1" sub="MAP APP LOST" from={S('one') + 0.1} to={S('two')} y={0.28} size={170} />
      <BigText text="2" sub="PHONE TOWERS" from={S('two') + 0.1} to={S('drift')} y={0.28} size={170} />
      <Pill text="BACKUP CLOCKS DRIFT" from={S('drift') + 0.1} to={S('three')} y={0.3} size={46} color="#ffffff" />
      <BigText text="3" sub="TRADES + POWER GRID" from={S('three') + 0.1} to={S('planes')} y={0.28} size={150} />
      <Pill text="INERTIAL NAVIGATION" from={S('planes') + 0.2} to={S('relax')} y={0.3} size={46} />
      <Pill text="1 MINUTE IS SURVIVABLE" from={S('relax') + 0.15} to={S('radio')} y={0.3} size={44} color="#ffffff" />
      <BigText text="2016" from={S('radio') + 0.1} to={S('silent')} y={0.27} size={170} />
      <Pill text="13 MILLIONTHS OF A SECOND" from={wordT(tl, 'thirteen') - 0.1} to={S('silent')} y={0.36} size={40} />
      <KineticTitle text="RADIO WENT SILENT" from={S('silent') + 0.1} to={S('end')} y={0.3} size={92} accent={['SILENT']} />
      <KineticTitle text="GPS = TIME" from={S('end') + 0.1} to={S('next')} y={0.3} size={110} accent={['TIME']} />
      <DrawArrow d="M840,1450 C760,1300 650,1150 560,1060" from={S('end') + 0.6} dur={0.5} to={S('next')} />
      <BigText text="NEXT" sub="WHAT IF THE MOON VANISHED?" from={S('next') + 0.05} y={0.3} size={140} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: wordT(tl, 'gps'), name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('same') + 0.1, name: 'pop', vol: 0.45}, {at: S('clocks') + 0.4, name: 'ding', vol: 0.4});
  for (const id of ['one', 'two', 'three']) out.push({at: S(id) + 0.1, name: 'pop', vol: 0.5});
  for (let k = 0; k < 6; k++) out.push({at: S('drift') + 0.4 + k * 0.3, name: 'tick', vol: 0.3});
  out.push({at: S('three') + 0.9, name: 'blip', vol: 0.4}, {at: S('three') + 1.4, name: 'thud', vol: 0.4});
  out.push({at: S('planes') + 0.2, name: 'pop', vol: 0.4}, {at: S('relax') + 0.2, name: 'ding', vol: 0.4});
  out.push({at: S('radio') + 0.1, name: 'stamp', vol: 0.5}, {at: wordT(tl, 'thirteen'), name: 'pop', vol: 0.4});
  out.push({at: S('silent') + 0.1, name: 'thud', vol: 0.6});
  out.push({at: S('end') + 0.1, name: 'stamp', vol: 0.5}, {at: S('end') + 0.15, name: 'ding', vol: 0.4}, {at: S('next') + 0.05, name: 'pop', vol: 0.4});
  return out;
};

export const whatifgps: EpisodeModule = {Visual, sfx};
