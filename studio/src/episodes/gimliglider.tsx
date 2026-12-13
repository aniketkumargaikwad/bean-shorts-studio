import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, Plane, SkyBG, Sign, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Pill} from '../engine/Overlays';
import {useCurrentFrame} from 'remotion';
import {useT} from '../engine/text';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const DAY = {top: '#4fa8f0', bottom: '#d6f0ff', ground: '#8ccf5a', hills: '#6fbf4a'};
const HIGH = {top: '#1f5fc4', bottom: '#a9d8ff', ground: '#8ccf5a', hills: '#6fbf4a'};
const DUSK = {top: '#ff8a5c', bottom: '#ffe0a8', ground: '#8ccf5a', hills: '#6fbf4a'};
const PILOT = {hair: 'pilot' as const, body: '#1f3a6b'};
const fr = (t: number) => Math.round(t * FPS);

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number}> = ({t, at, x, y, text, color = '#E3262B', rot = -12, size = 120}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const s = 2.4 - 1.4 * easeOut(p);
  const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.9} stroke={color} strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color={color} />
  </g>;
};

const Circled: React.FC<{from: number; to: number; text: string}> = ({from, to, text}) => {
  const t = useCurrentFrame() / FPS; const T = useT();
  if (t < from - 0.3 || t >= to) return null;
  return <div style={{position: 'absolute', left: 0, right: 0, top: '30%', transform: 'translateY(-50%)', textAlign: 'center', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fontSize: 120, color: '#fff', WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill'}}>
    <Annotate kind="circle" from={from}><span style={{padding: '0 40px'}}>{T(text)}</span></Annotate>
  </div>;
};

const Jet: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g>
    <Plane x={x} y={y} s={s} rot={rot} />
  </g>
);

const Glider: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = -6}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-380,-14 Q0,-50 380,-14 Q0,-2 -380,-14 Z" fill="#ffffff" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-120,10 Q0,-30 180,0 Q240,8 280,20 Q100,40 -120,32 Z" fill="#ffc83d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-120,14 L-190,-70 L-150,-70 L-90,14 Z" fill="#E3262B" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M20,-8 Q70,-40 120,-8 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} />
  </g>
);

const Card: React.FC<{x: number; y: number; text: string; color: string; at?: number; t: number}> = ({x, y, text, color, at = 0, t}) => {
  const p = pop(fr(t), at); if (p <= 0) return null;
  return <g transform={`translate(${x},${y}) scale(${p})`}>
    <rect x={-190} y={-190} width={380} height={380} rx={36} fill="white" stroke={INK} strokeWidth={SW + 3} />
    <rect x={-190} y={-190} width={380} height={110} rx={36} fill={color} stroke={INK} strokeWidth={SW + 3} />
    <Label x={0} y={-105} text={text === 'KG' ? 'KILOGRAMS' : 'POUNDS'} size={54} color="white" />
    <Label x={0} y={90} text={text} size={190} color={INK} />
  </g>;
};

const Runway: React.FC<{t: number; speed?: number}> = ({t, speed = 0}) => (
  <g>
    <path d="M300,1920 L470,1180 L610,1180 L840,1920 Z" fill="#5a5d66" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {Array.from({length: 6}, (_, i) => { const k = ((i / 6 + t * speed) % 1); const y = 1180 + k * k * 740; const w = 6 + k * 26; const h = 18 + k * 90; return <rect key={i} x={540 + (k - 0.5) * 0 - w / 2 + (k * 20)} y={y} width={w} height={h} fill="#fff" opacity={0.9} />; })}
  </g>
);

const Car: React.FC<{x: number; y: number; s?: number; color: string; t: number}> = ({x, y, s = 1, color, t}) => (
  <g transform={`translate(${x},${y - Math.abs(Math.sin(t * 14 + x)) * 4}) scale(${s})`}>
    <path d="M-120,0 L-120,-50 Q-100,-60 -60,-65 L-30,-110 L70,-110 L110,-62 Q135,-55 135,-30 L135,0 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-20,-100 L65,-100 L95,-65 L-45,-65 Z" fill="#a9dcff" stroke={INK} strokeWidth={4} />
    {[-70, 80].map((wx) => <g key={wx}><circle cx={wx} cy={0} r={32} fill="#222" stroke={INK} strokeWidth={5} /><circle cx={wx} cy={0} r={12} fill="#aaa" /></g>)}
    {[0, 1, 2].map((i) => <line key={i} x1={-140 - i * 40} y1={-60 + i * 22} x2={-220 - i * 40} y2={-60 + i * 22} stroke="white" strokeWidth={7} strokeLinecap="round" opacity={0.7} />)}
  </g>
);

const Dial: React.FC<{x: number; y: number; t: number}> = ({x, y, t}) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={270} fill="#2a2d36" stroke={INK} strokeWidth={SW + 3} />
    <circle r={230} fill="#fffdf3" stroke={INK} strokeWidth={6} />
    {Array.from({length: 9}, (_, i) => <line key={i} x1={0} y1={-205} x2={0} y2={-175} stroke={INK} strokeWidth={8} strokeLinecap="round" transform={`rotate(${-120 + i * 30})`} />)}
    <Label x={-150} y={140} text="E" size={80} color="#E3262B" />
    <Label x={150} y={140} text="F" size={80} color="#1fa84a" />
    <line x1={0} y1={0} x2={0} y2={-170} stroke="#E3262B" strokeWidth={14} strokeLinecap="round" transform={`rotate(${-80 + Math.sin(t * 20) * 4})`} />
    <circle r={20} fill={INK} />
    <g stroke="#E3262B" strokeWidth={34} strokeLinecap="round" opacity={0.9}><line x1={-150} y1={-150} x2={150} y2={150} /><line x1={150} y1={-150} x2={-150} y2={150} /></g>
  </g>
);

const Tank: React.FC<{x: number; y: number; fill: number; color: string; label: string}> = ({x, y, fill, color, label}) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-130} y={-620} width={260} height={620} rx={30} fill="white" stroke={INK} strokeWidth={SW + 3} />
    <rect x={-122} y={-612 + 604 * (1 - fill)} width={244} height={604 * fill} rx={24} fill={color} />
    <Label x={0} y={-660} text={label} size={56} />
  </g>
);

const Smoke: React.FC<{t: number; x: number; y: number}> = ({t, x, y}) => <g>{[0, 1, 2, 3, 4].map((i) => { const k = (t * 0.7 + i * 0.2) % 1; return <circle key={i} cx={x - k * 420} cy={y - k * 60 + i * 4} r={24 + k * 60} fill="#555" opacity={0.65 * (1 - k)} />; })}</g>;

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} clouds sun={false} />
    {Array.from({length: 7}, (_, i) => <line key={i} x1={80 + i * 150} y1={((t * 1800 + i * 330) % 1500) + 250} x2={80 + i * 150} y2={((t * 1800 + i * 330) % 1500) + 400} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={0.55} />)}
    <g transform={`translate(0,${t * 60})`}><Jet x={540} y={1000} s={0.95} rot={28} /></g>
    <Vignette /></Frame>, zoom: 0.08},
  wrong: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Jet x={540} y={1100 + Math.sin(t * 2) * 12} s={0.95} rot={-3} />
    <Stamp t={t} at={0.05} x={540} y={640} text="WRONG" size={170} />
    <Vignette /></Frame>, zoom: 0.06},
  cruise: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 2} {...HIGH} sun />
    <Jet x={500 + t * 20} y={1120 + Math.sin(t * 2) * 10} s={0.95} rot={-1} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  dead: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ff6b5b" c2="#4a0d18" rays t={t} />
    <g opacity={0.35 + 0.35 * Math.abs(Math.sin(t * 8))}><rect width={1080} height={1920} fill="#E3262B" opacity={0.25} /></g>
    <Bean x={300} y={2330} s={1.45} t={t} mood="scream" pose="armsUp" {...PILOT} seed={1} />
    <Bean x={790} y={2330} s={1.45} t={t} mood="shock" pose="facepalm" {...PILOT} seed={2} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  gauge: {C: ({t}) => <Frame><Defs /><PlainBG c1="#59606e" c2="#1b1e27" />
    <g transform={`scale(${pop(fr(t), 0.1)})`} style={{transformOrigin: '540px 1080px'}}><Dial x={540} y={1080} t={t} /></g>
    <Vignette /></Frame>, zoom: 0.07},
  units: {C: ({t, T}) => {
    const s0 = T - t; const kg = wordT(tl, 'kilograms', s0) - s0; const lb = wordT(tl, 'pounds', s0) - s0;
    return <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
      <Card x={300} y={1040} text="KG" color="#1fa84a" at={kg - 0.1} t={t} />
      <Card x={790} y={1040} text="LB" color="#E3262B" at={lb - 0.1} t={t} />
      <Label x={545} y={1075} text="≠" size={150} />
      <Vignette /></Frame>;
  }, zoom: 0.06},
  half: {C: ({t, d}) => {
    const k = easeOut(clamp(t / (d * 0.5)));
    return <Frame><Defs /><PlainBG c1="#e8f6ff" c2="#8cc4ef" />
      <Tank x={300} y={1500} fill={k} color="#ffc83d" label="NEEDED" />
      <Tank x={780} y={1500} fill={0.45 * k} color="#E3262B" label="LOADED" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  alarm: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...HIGH} sun={false} />
    <Smoke t={t} x={560} y={1060} />
    <Jet x={520} y={1100 + Math.sin(t * 2) * 10} s={0.95} rot={4} />
    <rect width={1080} height={1920} fill="#E3262B" opacity={0.12 + 0.12 * Math.abs(Math.sin(t * 9))} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  captain: {C: ({t}) => <Frame><Defs /><PlainBG c1="#bfe6ff" c2="#4fa8f0" rays t={t} />
    <Bean x={380} y={2450} s={1.7} t={t} mood="smug" pose="point" {...PILOT} />
    <g transform={`translate(${790 + Math.sin(t * 1.5) * 20},${900 + Math.sin(t * 2) * 15}) scale(${pop(fr(t), 0.3)})`}><Glider x={0} y={0} s={0.55} /></g>
    <Vignette /></Frame>, zoom: 0.06},
  glide: {C: ({t, d}) => {
    const k = clamp(t / d);
    return <Frame><Defs /><SkyBG t={t * 2} {...DAY} sun />
      <Jet x={320 + k * 330} y={1000 + k * 130} s={0.9} rot={5} />
      <Vignette /></Frame>;
  }, zoom: 0.06},
  base: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} sun hills="#a6a35a" ground="#b7b36a" />
    <Runway t={t} />
    <g transform="translate(180,1180)"><rect x={-110} y={-130} width={220} height={130} fill="#c9b189" stroke={INK} strokeWidth={SW} /><path d="M-130,-130 Q0,-230 130,-130 Z" fill="#8f8a7d" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /></g>
    <g transform={`translate(800,1000) scale(${pop(fr(t), 0.15)})`}><Sign x={0} y={0} text="GIMLI" w={420} /><rect x={-10} y={80} width={20} height={150} fill="#7a5233" stroke={INK} strokeWidth={5} /></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  weird: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Bean x={540} y={2650} s={2.1} t={t} mood="worried" pose="shrug" {...PILOT} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.14},
  track: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DUSK} sun hills="#a6a35a" ground="#b7b36a" />
    <Runway t={t} speed={0.8} />
    <Car x={300 + ((t * 700) % 1500) - 200} y={1500} s={1.1} color="#E3262B" t={t} />
    <Car x={560 + ((t * 520) % 1500) - 300} y={1650} s={1.3} color="#2f6fd6" t={t} />
    {[0, 1, 2, 3].map((i) => <Bean key={i} x={160 + i * 250} y={1960} s={0.6} t={t} mood={i % 2 ? 'happy' : 'worried'} pose={i % 2 ? 'wave' : 'idle'} hair={i % 2 ? 'bun' : 'cap'} body={['#e35d8f', '#3f8f4a', '#f2a93b', '#7a5bd6'][i]} seed={i} />)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  land: {C: ({t, d}) => {
    const k = clamp(t / d); const x = 260 + easeOut(k) * 330;
    const sh = (Math.sin(t * 70) * 5) * (1 - k);
    return <Frame><Defs /><SkyBG t={t} {...DUSK} sun hills="#a6a35a" ground="#b7b36a" />
      <g transform={`translate(${sh},${sh})`}>
        <Runway t={t} />
        {t > 0.4 && [0, 1, 2, 3, 4, 5].map((i) => { const q = (t * 3 + i * 0.17) % 1; return <path key={i} d="M0,0 l24,-30 l-4,28 l34,-4 l-34,20 z" fill="#ffd23d" stroke={INK} strokeWidth={3} transform={`translate(${x + 400 + q * 120},${1690 - q * 140 + i * 10})`} opacity={1 - q} />; })}
        <Jet x={x} y={1560 + k * 40} s={0.85} rot={5 - k * 3} />
      </g>
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.08},
  safe: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1b0" c2="#f5a63c" rays t={t} />
    {[0, 1, 2, 3].map((i) => <Bean key={i} x={170 + i * 250} y={2050} s={0.95} t={t} mood="happy" pose="armsUp" hair={['short', 'bun', 'cap', 'bob'][i]} body={['#2f6fd6', '#e35d8f', '#3f8f4a', '#f2a93b'][i]} seed={i * 2} />)}
    <Vignette /></Frame>, tr: 'leak', zoom: 0.07},
  mix: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffffff" c2="#ffd98a" />
    <Card x={300} y={1100} text="LB" color="#E3262B" at={0.05} t={t} />
    <Card x={790} y={1100} text="KG" color="#1fa84a" at={0.2} t={t} />
    <Label x={545} y={1135} text="≠" size={150} />
    <Stamp t={t} at={0.5} x={540} y={1560} text="MIX-UP" size={140} />
    <Vignette /></Frame>, zoom: 0.06},
  pounds: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff4d6" c2="#f2c27a" />
    <Card x={540} y={1060} text="LB" color="#E3262B" at={0.05} t={t} />
    <g stroke="#E3262B" strokeWidth={34} strokeLinecap="round" opacity={clamp((t - 0.8) / 0.2)}><line x1={380} y1={900} x2={700} y2={1220} /><line x1={700} y1={900} x2={380} y2={1220} /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  end: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Jet x={540} y={1100 + Math.sin(t * 2) * 12} s={0.95} rot={-3} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="A jet with no fuel falls like a rock?" to={S('cruise')} color="#1d1d22" />
      <Counter toVal={41000} suffix=" FT" from={S('cruise') + 0.1} to={S('dead')} dur={1.8} y={0.3} size={130} />
      <BigText text="69" sub="PEOPLE ON BOARD" from={S('dead') + 0.15} to={S('gauge')} y={0.3} size={170} />
      <Pill text="BROKEN FUEL GAUGE" from={S('gauge') + 0.1} to={S('units')} y={0.3} color="#ffffff" />
      <Pill text="MEASURED BY HAND" from={wordT(tl, 'hand', S('gauge')) - 0.1} to={S('units')} y={0.37} color="#ffffff" size={44} />
      <BigText text="LESS THAN HALF" from={S('half') + 0.2} to={S('alarm')} y={0.3} size={88} />
      <Pill text="HALFWAY TO EDMONTON" from={S('alarm') + 0.1} to={S('captain')} y={0.3} color="#ffffff" />
      <Pill text="CAPTAIN BOB PEARSON" from={S('captain') + 0.1} to={S('glide')} y={0.3} />
      <DrawArrow d="M120,780 C420,700 700,820 960,1120" from={S('glide') + 0.2} dur={1.1} to={S('base')} />
      <KineticTitle text="HE GLIDED" from={wordT(tl, 'glided', S('glide'))} to={S('base')} y={0.3} size={130} accent={['glided']} />
      <Pill text="OLD AIR BASE" from={S('base') + 0.1} to={S('weird')} y={0.3} color="#ffffff" />
      <KineticTitle text="WHAT?!" from={S('weird') + 0.15} to={S('track')} y={0.3} size={190} mode="pop" accent={['what']} />
      <Pill text="NOW A RACE TRACK" from={S('track') + 0.1} to={S('land')} y={0.3} />
      <StarBurst at={S('track') + 0.1} y={0.3} r={380} />
      <Pill text="NOSE WHEEL COLLAPSED" from={S('land') + 0.5} to={S('safe')} y={0.3} color="#ffffff" size={46} />
      <BigText text="ALL 69 SAFE" from={S('safe') + 0.2} to={S('mix')} y={0.3} size={140} />
      <KineticTitle text="ONE UNIT MIX UP" from={S('mix') + 0.1} to={S('pounds')} y={0.3} size={110} accent={['unit']} />
      <Circled from={S('pounds') + 0.3} to={S('end')} text="POUNDS" />
      <KineticTitle text="IT GLIDES" from={S('end') + 0.2} y={0.3} size={170} accent={['glides']} />
      <StarBurst at={S('end') + 0.9} y={0.3} r={380} />
      <Burst at={wordT(tl, 'wrong')} y={0.45} r={300} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: S('wrong') + 0.05, name: 'stamp', vol: 0.7}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  for (let k = 0; k < 10; k++) out.push({at: S('cruise') + 0.1 + k * 0.17, name: 'tick', vol: 0.25});
  out.push({at: S('dead') + 0.15, name: 'impact', vol: 0.6});
  out.push({at: S('gauge') + 0.1, name: 'pop', vol: 0.5}, {at: S('gauge') + 0.9, name: 'blip', vol: 0.4});
  out.push({at: wordT(tl, 'kilograms', S('units')) - 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'pounds', S('units')) - 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('half') + 0.2, name: 'impact', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('alarm') + 0.1 + k * 0.22, name: 'blip', vol: 0.3});
  out.push({at: S('captain') + 0.3, name: 'pop', vol: 0.5}, {at: S('glide') + 0.2, name: 'riser', vol: 0.3});
  out.push({at: wordT(tl, 'glided', S('glide')), name: 'pop', vol: 0.5}, {at: S('base') + 0.15, name: 'pop', vol: 0.5});
  out.push({at: S('weird'), name: 'riser', vol: 0.4}, {at: S('weird') + 0.15, name: 'impact', vol: 0.5});
  out.push({at: S('track') + 0.1, name: 'pop', vol: 0.5}, {at: S('land') + 0.4, name: 'thud', vol: 0.7});
  for (let k = 0; k < 6; k++) out.push({at: S('land') + 0.5 + k * 0.2, name: 'tick', vol: 0.3});
  out.push({at: S('safe') + 0.2, name: 'ding', vol: 0.5}, {at: S('mix') + 0.5, name: 'stamp', vol: 0.7});
  out.push({at: S('pounds') + 0.8, name: 'stamp', vol: 0.5});
  out.push({at: S('end') + 0.2, name: 'impact', vol: 0.6}, {at: S('end') + 0.9, name: 'ding', vol: 0.4});
  return out;
};

export const gimliglider: EpisodeModule = {Visual, sfx};
