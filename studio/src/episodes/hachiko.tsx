import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Calendar, Clock, Defs, Frame, INK, Label, Paper, PlainBG, RoomBG, SkyBG, StreetBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const PROF = {hair: 'short' as const, hairColor: '#777', body: '#5a4632', tie: '#a33'};

/** Akita dog, origin = ground under the paws. */
const Dog: React.FC<{x: number; y: number; s?: number; t: number; sit?: boolean; flip?: boolean; sad?: boolean; sleep?: boolean; color?: string; belly?: string}> = ({x, y, s = 1, t, sit = true, flip, sad, sleep, color = '#e6bf83', belly = '#fff4de'}) => {
  const wag = Math.sin(t * (sad ? 2 : 14)) * (sad ? 3 : 10);
  const blink = !sleep && Math.sin(t * 2.3) > 0.96;
  const ey = sad ? -2 : 0;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      {/* tail */}
      <g transform={`rotate(${wag},95,-150)`}><path d="M80,-130 C170,-150 190,-250 120,-270 C90,-280 70,-250 95,-235 C120,-225 130,-200 80,-170 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" /></g>
      {sit ? <>
        <path d="M-95,0 C-110,-120 -80,-260 0,-260 C80,-260 110,-120 95,0 Z" fill={color} stroke={INK} strokeWidth={SW} />
        <path d="M-45,0 C-55,-90 -40,-200 0,-200 C40,-200 55,-90 45,0 Z" fill={belly} />
        <rect x={-70} y={-70} width={44} height={70} rx={20} fill={color} stroke={INK} strokeWidth={SW} />
        <rect x={26} y={-70} width={44} height={70} rx={20} fill={color} stroke={INK} strokeWidth={SW} />
      </> : <>
        <ellipse cx={0} cy={-150} rx={150} ry={85} fill={color} stroke={INK} strokeWidth={SW} />
        <ellipse cx={-20} cy={-120} rx={90} ry={40} fill={belly} />
        {[-100, -55, 70, 115].map((lx) => <rect key={lx} x={lx - 18} y={-100} width={36} height={100} rx={16} fill={color} stroke={INK} strokeWidth={SW} />)}
      </>}
      {/* head */}
      <g transform={sit ? 'translate(0,-300)' : 'translate(140,-230)'}>
        <path d="M-75,-60 L-60,-135 L-15,-80 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M75,-60 L60,-135 L15,-80 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <ellipse cx={0} cy={0} rx={92} ry={80} fill={color} stroke={INK} strokeWidth={SW} />
        <ellipse cx={0} cy={28} rx={52} ry={38} fill={belly} stroke={INK} strokeWidth={5} />
        <ellipse cx={0} cy={12} rx={17} ry={12} fill={INK} />
        {sleep || blink ? <><path d="M-52,-8 q16,12 32,0" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" /><path d="M20,-8 q16,12 32,0" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" /></>
          : <><circle cx={-36} cy={-8 + ey} r={11} fill={INK} /><circle cx={36} cy={-8 + ey} r={11} fill={INK} /><circle cx={-32} cy={-12 + ey} r={4} fill="#fff" /><circle cx={40} cy={-12 + ey} r={4} fill="#fff" /></>}
        {sad && <><path d="M-58,-30 L-20,-40" stroke={INK} strokeWidth={6} strokeLinecap="round" /><path d="M58,-30 L20,-40" stroke={INK} strokeWidth={6} strokeLinecap="round" /></>}
        {!sad && !sleep && <path d="M-18,44 q18,18 36,0" fill="#e0556b" stroke={INK} strokeWidth={5} />}
      </g>
    </g>
  );
};

const Rain: React.FC<{t: number; snow?: boolean}> = ({t, snow}) => (
  <g>{Array.from({length: 40}, (_, i) => {
    const x = (i * 97) % 1080, k = (t * (snow ? 0.35 : 1.4) + (i * 0.173)) % 1, y = k * 1950 - 30;
    return snow ? <circle key={i} cx={x + Math.sin(t * 2 + i) * 20} cy={y} r={7 + (i % 3) * 3} fill="white" opacity={0.9} />
      : <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 50} stroke="#cfe6ff" strokeWidth={5} strokeLinecap="round" opacity={0.7} />;
  })}</g>
);

const Gate: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-300} y={-420} width={600} height={90} rx={12} fill="#2b3f5c" stroke={INK} strokeWidth={SW} />
    <Label x={0} y={-355} text="SHIBUYA" size={64} color="white" />
    <rect x={-290} y={-330} width={30} height={330} fill="#c9a374" stroke={INK} strokeWidth={SW} />
    <rect x={260} y={-330} width={30} height={330} fill="#c9a374" stroke={INK} strokeWidth={SW} />
  </g>
);

const BRONZE = {color: '#b58a45', belly: '#d7b06a'};
const Pedestal: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}><rect x={-170} y={-10} width={340} height={130} rx={10} fill="#9a9a9a" stroke={INK} strokeWidth={SW} /></g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1330} />
    <Train x={150} y={1250} s={0.62} color="#8fb5a0" stripe="#c0392b" />
    <Dog x={540} y={1800} s={2.1} t={t} sad />
    <Vignette /></Frame>, zoom: 0.08},
  name: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <Dog x={540} y={1760} s={2.4} t={t} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  adopt: {C: ({t}) => <Frame><Defs /><RoomBG wall="#efd5a6" floor="#a8744a" frame={false} />
    <Bean x={330} y={1700} s={1.4} t={t} mood="happy" pose="wave" {...PROF} />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.3)) * 300})`}><Dog x={760} y={1600} s={1.5} t={t} sit /></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  walk: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1330} />
    <g transform={`translate(${-60 + t * 40},0)`}>
      <Bean x={330} y={1640} s={1.45} t={t} mood="happy" pose="walk" {...PROF} />
      <Dog x={640} y={1650 - Math.abs(Math.sin(t * 8)) * 12} s={1.2} t={t} sit={false} />
    </g>
    <Vignette /></Frame>, zoom: 0.06},
  evening: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#ff8a5c" bottom="#ffd39a" ground="#9c8a74" hills="#a8693a" sun horizon={1250} />
    <Train x={380 + (1 - clamp(t / 0.6)) * 900} y={1250} s={0.6} color="#8fb5a0" stripe="#c0392b" />
    <Dog x={300} y={1800} s={1.7} t={t} />
    <Bean x={800} y={1760} s={1.3} t={t} mood="happy" pose="wave" {...PROF} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  died: {C: ({t}) => <Frame><Defs /><PlainBG c1="#4a4f6a" c2="#14161f" />
    <g transform={`translate(540,1030) scale(${pop(fr(t), 0.15)})`}><Calendar x={0} y={0} s={1.2} top="MAY" big="21" /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  didnt: {C: ({t}) => <Frame><Defs /><StreetBG t={t} night old groundY={1330} />
    <Dog x={540} y={1790} s={2.1} t={t} sad />
    <g transform={`translate(860,900) scale(${pop(fr(t), 0.8)})`}><Label x={0} y={0} text="?" size={260} color="#ffc83d" /></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  wait: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t * 3} top="#9ad0f5" bottom="#ffe9c4" ground="#9c8a74" hills="#b88f60" horizon={1250} />
    <g transform="translate(540,790)"><Clock x={0} y={0} s={0.8} h={6 + t * 9} m={t * 160} /></g>
    <Dog x={540} y={1790} s={2.0} t={t} sad />
    <Vignette /></Frame>, zoom: 0.06},
  rain: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#5b6f8f" c2="#1d2638" />
    <Rain t={t} snow={t > d * 0.5} />
    <Dog x={540} y={1790} s={2.2} t={t} sad />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  news: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" rays t={t} />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.1)) * 500})`}><Paper x={400} y={1050} s={1.2} title="TOKYO NEWS" sub="1932" lines={3} stamp="FAMOUS" stampColor="#E3262B" rot={-4} /></g>
    <Dog x={880} y={1800} s={1.4} t={t} />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${200 + i * 70},${1500 - ((t * 120 + i * 90) % 400)})`} opacity={0.9}><path d="M0,0 C-30,-30 -50,10 0,40 C50,10 30,-30 0,0 Z" fill="#e0556b" stroke={INK} strokeWidth={5} /></g>)}
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  statue: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1330} />
    <g transform={`translate(0,${(1 - pop(fr(t), 0.2)) * 400})`}><Pedestal x={330} y={1670} s={1.2} /><Dog x={330} y={1670} s={1.5} t={0} sad {...BRONZE} /></g>
    <Dog x={810} y={1790} s={1.7} t={t} flip />
    <Vignette /></Frame>, zoom: 0.06},
  dead: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3a4a78" c2="#0e1224" rays t={t} />
    <Dog x={540} y={1760} s={2.2} t={t} sleep sad />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  nearly: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    {Array.from({length: 10}, (_, i) => { const p = pop(fr(t), 0.1 + i * 0.12); return <g key={i} transform={`translate(${190 + (i % 5) * 175},${1180 + ((i / 5) | 0) * 190}) scale(${p})`}><Calendar x={0} y={0} s={0.3} top="YEAR" big={String(i + 1)} /></g>; })}
    <Dog x={540} y={1800} s={1.6} t={t} sad />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  today: {C: ({t}) => <Frame><Defs /><StreetBG t={t} groundY={1330} />
    <Pedestal x={540} y={1600} s={1.4} /><Dog x={540} y={1600} s={1.9} t={0} sad {...BRONZE} />
    {[[115, '#2f6fd6'], [225, '#d6532f'], [855, '#3f8f4a'], [965, '#8a4bc9']].map(([x, c], i) => <Bean key={i} x={x as number} y={1800} s={0.9} t={t} mood="happy" pose={i % 2 ? 'wave' : 'idle'} hair={i % 2 ? 'bob' : 'short'} body={c as string} seed={i} />)}
    <Vignette /></Frame>, zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <Dog x={540} y={1750} s={2.3} t={t} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="A dog waited 10 years" to={S('name')} color="#1d1d22" />
      <Pill text="HACHIKO" from={S('name') + 0.1} to={S('adopt')} y={0.3} />
      <BigText text="1924" from={S('adopt') + 0.1} to={S('walk')} y={0.3} size={160} />
      <Pill text="PROFESSOR UENO" from={wordT(tl, 'professor', S('adopt')) - 0.05} to={S('walk')} y={0.37} size={48} />
      <Pill text="SHIBUYA STATION" from={S('walk') + 0.1} to={S('evening')} y={0.3} color="#ffffff" />
      <BigText text="1925" sub="THE PROFESSOR DIES" from={S('died') + 0.15} to={S('didnt')} y={0.3} size={160} />
      <Burst at={S('died') + 0.15} y={0.3} r={260} />
      <KineticTitle text="NEARLY 10 YEARS" from={S('wait') + 0.2} to={S('rain')} y={0.3} size={100} accent={['10', 'years']} />
      <BigText text="1934" from={S('statue') + 0.1} to={S('dead')} y={0.28} size={150} />
      <Pill text="BRONZE STATUE" from={wordT(tl, 'bronze', S('statue')) - 0.05} to={S('dead')} y={0.36} size={50} />
      <DrawArrow d="M330,760 C330,830 330,890 330,960" from={wordT(tl, 'bronze', S('statue'))} dur={0.5} to={S('dead')} />
      <StarBurst at={S('statue') + 0.5} x={0.3} y={0.6} r={300} />
      <BigText text="1935" from={S('dead') + 0.1} to={S('nearly')} y={0.3} size={160} />
      <Pill text="SHIBUYA, TOKYO" from={S('today') + 0.1} to={S('end')} y={0.3} color="#ffffff" />
      <KineticTitle text="LOYALTY" from={wordT(tl, 'loyalty', S('end'))} y={0.3} size={120} accent={['loyalty']} />
      <StarBurst at={wordT(tl, 'loyalty', S('end'))} y={0.3} r={380} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('name') + 0.1, name: 'pop', vol: 0.5}, {at: S('adopt') + 0.1, name: 'pop', vol: 0.45}, {at: S('adopt') + 0.3, name: 'pop', vol: 0.4});
  out.push({at: S('walk') + 0.1, name: 'pop', vol: 0.4}, {at: S('evening') + 0.05, name: 'thud', vol: 0.4});
  out.push({at: S('died') + 0.15, name: 'impact', vol: 0.65}, {at: S('didnt') + 0.8, name: 'pop', vol: 0.4});
  for (let k = 0; k < 8; k++) out.push({at: S('wait') + 0.1 + k * 0.2, name: 'tick', vol: 0.3});
  out.push({at: S('wait') + 0.2, name: 'riser', vol: 0.3});
  out.push({at: S('news') + 0.1, name: 'pop', vol: 0.5}, {at: S('news') + 0.6, name: 'stamp', vol: 0.5});
  out.push({at: S('statue') + 0.2, name: 'thud', vol: 0.6}, {at: S('statue') + 0.5, name: 'ding', vol: 0.4});
  out.push({at: S('dead') + 0.1, name: 'impact', vol: 0.5});
  for (let i = 0; i < 10; i++) out.push({at: S('nearly') + 0.1 + i * 0.12, name: 'blip', vol: 0.2});
  out.push({at: S('today') + 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'loyalty', S('end')) - 0.6, name: 'riser', vol: 0.4}, {at: wordT(tl, 'loyalty', S('end')), name: 'impact', vol: 0.7}, {at: wordT(tl, 'loyalty', S('end')) + 0.05, name: 'ding', vol: 0.4});
  return out;
};

export const hachiko: EpisodeModule = {Visual, sfx};
