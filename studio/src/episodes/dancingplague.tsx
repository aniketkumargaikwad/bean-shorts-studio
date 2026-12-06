import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FPS, Sfx, Timeline, clamp, pop, shotOf} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, Note, Paper, PlainBG, SkyBG, StreetBG, SW, Vignette, Mood} from '../engine/Toon';
import {Banner, BigText, Counter, Pill} from '../engine/Overlays';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const LADY = {hair: 'bun' as const, body: '#c0392b', hairColor: '#6b3a1a'};
const COLORS = ['#c0392b', '#2980b9', '#27ae60', '#8e44ad', '#e67e22', '#16a085', '#d35400', '#7f8c8d'];
const HAIRS = ['bun', 'short', 'bob', 'spiky', 'short', 'bun', 'bald', 'bob'] as const;

const Crowd: React.FC<{t: number; n: number; y0?: number; s?: number; mood?: Mood; tired?: number}> = ({t, n, y0 = 1350, s = 0.5, mood = 'worried', tired = 0}) => (
  <g>{Array.from({length: n}, (_, i) => {
    const row = Math.floor(i / 6), col = i % 6;
    const x = 110 + col * 172 + (row % 2) * 80, y = y0 + row * 120;
    const down = i < tired;
    const b = <Bean key={i} x={x} y={y} s={s * (0.8 + row * 0.1)} t={t} seed={i * 1.3} mood={down ? 'sleep' : mood} pose={down ? 'idle' : 'dance'} body={COLORS[i % 8]} hair={HAIRS[i % 8]} hairColor={i % 3 ? '#5a3a1a' : INK} />;
    return down ? <g key={i} transform={`rotate(-80,${x},${y})`}>{b}</g> : b;
  })}</g>
);

const Doctor: React.FC<{x: number; y: number; s?: number; t: number; pose?: 'idle' | 'point' | 'shrug'; mood?: Mood; seed?: number}> = ({x, y, s = 1, t, pose = 'idle', mood = 'smug', seed = 0}) => (
  <g>
    <Bean x={x} y={y} s={s} t={t} mood={mood} pose={pose} hair="bald" body="#2c2c34" seed={seed} />
    <g transform={`translate(${x},${y - 440 * s - 150 * s}) scale(${s})`}><rect x={-90} y={-40} width={180} height={70} fill="#2c2c34" stroke={INK} strokeWidth={SW} /><rect x={-130} y={20} width={260} height={22} rx={10} fill="#2c2c34" stroke={INK} strokeWidth={SW} /></g>
  </g>
);

const Stage: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect x={120} y={1050} width={840} height={60} fill="#8a5a2b" stroke={INK} strokeWidth={SW} />
    {[160, 920].map((x) => <rect key={x} x={x - 14} y={1110} width={28} height={200} fill="#6b4420" stroke={INK} strokeWidth={5} />)}
    {[300, 540, 780].map((x, i) => <g key={x}><Bean x={x} y={1050} s={0.5} t={t} mood="happy" pose="hold" hair={(['cap', 'short', 'bob'] as const)[i]} body={['#3d5a80', '#9c6644', '#6d597a'][i]} seed={i} />
      <Note x={x + 60} y={720} t={t + i * 0.7} s={0.9} /></g>)}
    <g transform="translate(540,1000)"><ellipse rx={50} ry={20} fill="#c9a26b" stroke={INK} strokeWidth={5} /></g>
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old />
    <Bean x={540} y={1700} s={1.3} t={t} mood={t < 1.2 ? 'neutral' : 'happy'} pose={t < 1.2 ? 'walk' : 'dance'} {...LADY} />
    <Vignette /></Frame>, zoom: 0.08},
  stop: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old />
    <Bean x={540} y={2150} s={2.3} t={t * 1.3} mood="shock" pose="dance" {...LADY} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  days: {C: ({t, d}) => {
    const k = (t / d) * 3; const night = Math.sin(k * Math.PI * 2) < 0;
    return <Frame><Defs /><StreetBG t={t} old night={night} />
      <g transform={`rotate(${k * 360},540,1400)`}><circle cx={540} cy={500} r={70} fill={night ? '#fff6c8' : '#ffd23d'} /></g>
      <Bean x={540} y={1700} s={1.2} t={t} mood="worried" pose="dance" {...LADY} />
      <Vignette /></Frame>;
  }, zoom: 0.06},
  week: {C: ({t, d}) => <Frame><Defs /><StreetBG t={t} old />
    <Crowd t={t} n={Math.min(9, 2 + Math.floor((t / d) * 9))} y0={1420} s={0.62} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  month: {C: ({t, d}) => <Frame><Defs /><StreetBG t={t} old groundY={1150} />
    <Crowd t={t} n={Math.min(30, 10 + Math.floor((t / d) * 26))} y0={1220} s={0.42} />
    <Vignette /></Frame>, zoom: 0.08},
  pain: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1150} />
    <Crowd t={t} n={24} y0={1220} s={0.42} mood="sick" tired={7} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${200 + i * 220},${1700 + (i % 2) * 60} q14,24 0,34 q-14,-10 0,-34`} fill="#c62828" stroke={INK} strokeWidth={3} />)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  doctors: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f1e2c0" c2="#b98c52" />
    <Doctor x={330} y={1650} s={1.05} t={t} />
    <Doctor x={760} y={1650} s={1.05} t={t} seed={2} mood="neutral" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  cure: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c9" c2="#d9a24e" rays t={t} />
    <Doctor x={260} y={1800} s={1} t={t} pose="point" />
    <g transform={`scale(${pop(fr(t), 0.4)})`} style={{transformOrigin: '660px 950px'}}><Paper x={660} y={950} s={1.05} title="DIAGNOSIS" sub="hot blood" lines={3} stamp={t > 1.2 ? 'MORE DANCING' : undefined} stampColor="#1f7a3a" /></g>
    <Vignette /></Frame>, zoom: 0.06},
  stage: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1300} />
    <Stage t={t} />
    <Crowd t={t} n={12} y0={1560} s={0.45} mood="worried" />
    <Vignette /></Frame>, zoom: 0.07},
  worse: {C: ({t}) => <Frame><Defs /><StreetBG t={t} old groundY={1150} />
    <Crowd t={t * 1.6} n={30} y0={1220} s={0.42} mood="scream" />
    <rect width={1080} height={1920} fill="#E3262B" opacity={0.12 + 0.1 * Math.sin(t * 10)} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  shrine: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t} top="#8fc9f2" bottom="#e7f5ff" ground="#7fbf5a" hills="#5f9f4a" horizon={1150} />
    <g transform="translate(780,1020)"><rect x={-90} y={-160} width={180} height={160} fill="#f2e6cf" stroke={INK} strokeWidth={SW} /><path d="M-120,-160 L0,-260 L120,-160 Z" fill="#9c4a3a" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><rect x={-14} y={-330} width={28} height={80} fill="#d9a43a" /><rect x={-40} y={-305} width={80} height={24} fill="#d9a43a" /><rect x={-30} y={-80} width={60} height={80} fill="#6b4420" /></g>
    {[0, 1, 2, 3].map((i) => <Bean key={i} x={160 + i * 130 + clamp(t / d) * 200} y={1560 + (i % 2) * 70} s={0.55} t={t} mood="sleep" pose={t / d > 0.6 ? 'walk' : 'dance'} body={COLORS[i]} hair={HAIRS[i]} seed={i} />)}
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  mystery: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    {[[300, 800, 1.0], [760, 650, 1.4], [540, 1150, 2.0]].map(([x, y, s], i) => <g key={i} transform={`translate(${x},${y + Math.sin(t * 2 + i) * 20}) scale(${s * pop(fr(t), 0.1 + i * 0.25)})`}><Label x={0} y={60} text="?" size={220} color="#ffc83d" /></g>)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  guess: {C: ({t, T}) => {
    const s0 = T - t; const pan = wordT(tl, 'panic', s0) - s0;
    return <Frame><Defs /><PlainBG c1="#f3e3c3" c2="#b88a4f" />
      {t < pan ? <g>
        {Array.from({length: 14}, (_, i) => <g key={i} transform={`translate(${90 + i * 70},1250)`}><line x1={0} y1={0} x2={(i % 3) * 8 - 8} y2={-90} stroke="#8a6a3e" strokeWidth={6} /></g>)}
        <Bean x={320} y={1700} s={0.9} t={t} mood="sick" body="#8a7f6a" hair="short" />
        <Bean x={760} y={1700} s={0.9} t={t} mood="sad" body="#7a6f5a" hair="bob" seed={2} />
        <Label x={540} y={900} text="FAMINE + DISEASE" size={70} color="#5a3a1a" />
      </g> : <g>
        {[[220, 1500], [540, 1300], [860, 1500]].map(([x, y], i) => <Bean key={i} x={x} y={y + 300} s={0.75} t={t} mood={i === 0 ? 'scream' : 'shock'} pose="dance" body={COLORS[i]} hair={HAIRS[i]} seed={i} />)}
        {[[220, 1160, 540, 960], [540, 960, 860, 1160]].map(([a, b, c, d2], i) => { const p = clamp((t - pan - i * 0.3) / 0.5); return <path key={i} d={`M${a},${b} L${a + (c - a) * p},${b + (d2 - b) * p}`} stroke="#ffc83d" strokeWidth={14} strokeDasharray="26 16" />; })}
        <Label x={540} y={760} text="MASS PANIC" size={90} color="#c0392b" />
      </g>}
      <Vignette /></Frame>;
  }, zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffd6f0" c2="#7b3fa0" rays t={t} />
    <g transform={`translate(540,1100) scale(${pop(fr(t), 0.05)})`}>
      <rect x={-300} y={-560} width={600} height={1120} rx={70} fill="#111" stroke="white" strokeWidth={10} />
      <rect x={-270} y={-500} width={540} height={1000} rx={30} fill="#8a6a50" />
      <rect x={-270} y={-500} width={540} height={620} rx={30} fill="#9fd6ff" />
      {[-180, -60, 60, 180].map((x, i) => <rect key={x} x={x - 55} y={-330 + (i % 2) * 60} width={110} height={460 - (i % 2) * 60} fill={['#e8d7c3', '#d9b98a', '#c9a374', '#e3c99e'][i]} stroke={INK} strokeWidth={5} />)}
      <Label x={0} y={-400} text="#1518" size={70} color="white" />
    </g>
    <g transform={`translate(540,1100) scale(${pop(fr(t), 0.05)})`}><g transform="translate(0,350)"><Bean x={0} y={0} s={0.8} t={t} mood="happy" pose="dance" {...LADY} /></g></g>
    {[0, 1, 2, 3, 4].map((i) => { const k = (t * 0.7 + i * 0.2) % 1; return <path key={i} transform={`translate(${780 + Math.sin(i * 3) * 40},${1500 - k * 700}) scale(${1 - k * 0.4})`} opacity={1 - k} d="M0,20 C-40,-20 -20,-50 0,-25 C20,-50 40,-20 0,20 Z" fill="#ff3b6b" />; })}
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Hundreds of people couldn't stop dancing" to={S('days')} color="#5b2a86" />
      <BigText text="1518" from={0.05} to={S('stop')} y={0.27} size={170} />
      <Counter toVal={4} suffix=" DAYS" from={S('days') + 0.2} to={S('week')} dur={1.8} y={0.3} size={120} />
      <Pill text="DOZENS" from={wordT(tl, 'dozens') - 0.05} to={S('month')} y={0.3} />
      <Counter toVal={400} suffix=" DANCERS" from={S('month') + 0.1} to={S('pain')} dur={2.6} y={0.3} size={110} />
      <Pill text="STRASBOURG" from={wordT(tl, 'strasbourg') - 0.1} to={S('pain')} y={0.37} color="#ffffff" />
      <Pill text="THE CURE?" from={S('cure') + 0.1} to={S('stage')} y={0.3} color="#ffffff" />
      <BigText text="WORSE" from={S('worse') + 0.05} to={S('shrine')} y={0.3} size={170} color="#ff4d4d" />
      <Pill text="SHRINE OF ST. VITUS" from={S('shrine') + 0.3} to={S('mystery')} y={0.3} color="#ffffff" />
      <BigText text="WENT VIRAL" from={wordT(tl, 'viral') - 0.1} y={0.18} size={120} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('stop'), name: 'stamp', vol: 0.5});
  for (let k = 0; k < 4; k++) out.push({at: S('days') + 0.2 + k * 0.45, name: 'tick', vol: 0.35});
  out.push({at: wordT(tl, 'dozens') - 0.05, name: 'pop', vol: 0.45});
  for (let k = 0; k < 14; k++) out.push({at: S('month') + 0.1 + k * 0.18, name: 'tick', vol: 0.25});
  out.push({at: S('pain') + 0.1, name: 'thud', vol: 0.45}, {at: S('cure') + 0.4, name: 'pop', vol: 0.45}, {at: S('cure') + 1.2, name: 'stamp', vol: 0.65});
  out.push({at: S('worse'), name: 'impact', vol: 0.55}, {at: S('mystery') - 0.5, name: 'riser', vol: 0.35});
  for (let i = 0; i < 3; i++) out.push({at: S('mystery') + 0.1 + i * 0.25, name: 'pop', vol: 0.4});
  out.push({at: wordT(tl, 'panic'), name: 'stamp', vol: 0.5}, {at: S('end') + 0.05, name: 'pop', vol: 0.5}, {at: wordT(tl, 'viral') - 0.1, name: 'ding', vol: 0.45});
  return out;
};

export const dancingplague: EpisodeModule = {Visual, sfx, music: {file: 'music/curious_100bpm.wav', vol: 0.15}};
