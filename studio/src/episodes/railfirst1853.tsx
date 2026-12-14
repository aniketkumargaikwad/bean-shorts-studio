import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Counter, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const SEPIA = {top: '#f3c98b', bottom: '#fff1d6', ground: '#c9a066', hills: '#a3b878', horizon: 1100};
const SEA = {top: '#8fd0f5', bottom: '#e6f6ff', ground: '#3f9bd6', hills: '#a3b878'};
const fr = (t: number) => Math.round(t * FPS);

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number}> = ({t, at, x, y, text, color = '#E3262B', rot = -10, size = 130}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const s = 2.4 - 1.4 * easeOut(p);
  const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.9} stroke={color} strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color={color} />
  </g>;
};

/* 1853 steam engine facing right, origin at the rail under the middle of the engine. */
const Engine: React.FC<{x: number; y: number; s?: number; t: number; smoke?: boolean}> = ({x, y, s = 1, t, smoke = true}) => {
  const wheel = (cx: number, r: number) => (
    <g transform={`translate(${cx},${-r - 4})`}>
      <circle r={r} fill="#2a2a2a" stroke={INK} strokeWidth={SW} />
      <circle r={r * 0.78} fill="#b02d28" stroke={INK} strokeWidth={4} />
      <g transform={`rotate(${t * 300})`} stroke={INK} strokeWidth={5}>{[0, 60, 120].map((a) => <line key={a} x1={-r * 0.78} y1={0} x2={r * 0.78} y2={0} transform={`rotate(${a})`} />)}</g>
      <circle r={9} fill="#d9a43a" stroke={INK} strokeWidth={3} />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {smoke && [0, 1, 2, 3, 4].map((i) => { const k = (t * 0.7 + i * 0.2) % 1; return <circle key={i} cx={130 - k * 220} cy={-310 - k * 330} r={26 + k * 60} fill="#f2f2f2" stroke={INK} strokeWidth={3} opacity={0.9 * (1 - k)} />; })}
      <path d="M170,-130 L270,-40 L170,-40 Z" fill="#555" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={-130} y={-240} width={300} height={130} rx={44} fill="#2f5d3a" stroke={INK} strokeWidth={SW} />
      <rect x={-20} y={-240} width={26} height={130} fill="#d9a43a" stroke={INK} strokeWidth={4} />
      <rect x={90} y={-240} width={26} height={130} fill="#d9a43a" stroke={INK} strokeWidth={4} />
      <path d="M100,-238 L110,-320 L160,-320 L170,-238 Z" fill="#1d1d22" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M92,-318 L178,-318 L168,-338 L102,-338 Z" fill="#1d1d22" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <circle cx={-40} cy={-246} r={38} fill="#d9a43a" stroke={INK} strokeWidth={SW} />
      <rect x={-270} y={-330} width={150} height={225} fill="#a8322d" stroke={INK} strokeWidth={SW} />
      <rect x={-290} y={-352} width={190} height={30} rx={8} fill="#5a2a22" stroke={INK} strokeWidth={SW} />
      <rect x={-240} y={-290} width={90} height={80} rx={10} fill="#ffe9a8" stroke={INK} strokeWidth={5} />
      <rect x={-240} y={-132} width={430} height={26} fill="#3a3a3a" stroke={INK} strokeWidth={4} />
      <circle cx={186} cy={-170} r={16} fill="#fff3b0" stroke={INK} strokeWidth={4} />
      {wheel(-170, 62)}{wheel(-50, 62)}{wheel(70, 62)}{wheel(180, 40)}
      <line x1={-170} y1={-66} x2={70} y2={-66} stroke="#d9a43a" strokeWidth={9} strokeLinecap="round" />
    </g>
  );
};

const Carriage: React.FC<{x: number; y: number; s?: number; t: number; seed?: number; faces?: boolean}> = ({x, y, s = 1, t, seed = 0, faces = true}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-140} y={-210} width={280} height={160} rx={14} fill="#8a4f2a" stroke={INK} strokeWidth={SW} />
    <rect x={-150} y={-230} width={300} height={26} rx={8} fill="#5a3320" stroke={INK} strokeWidth={SW} />
    <rect x={-140} y={-92} width={280} height={14} fill="#d9a43a" />
    {[-90, 0, 90].map((wx, i) => <g key={wx}>
      <rect x={wx - 36} y={-190} width={72} height={78} rx={10} fill="#a9dcff" stroke={INK} strokeWidth={5} />
      {faces && <g transform={`translate(${wx},${-148 + Math.sin(t * 4 + i + seed) * 3})`}>
        <circle r={24} fill="#ffe2c4" stroke={INK} strokeWidth={4} /><circle cx={-8} cy={-4} r={3.5} fill={INK} /><circle cx={8} cy={-4} r={3.5} fill={INK} /><path d="M-8,8 q8,7 16,0" stroke={INK} strokeWidth={3} fill="none" />
      </g>}
    </g>)}
    {[-90, 90].map((wx) => <g key={wx}><circle cx={wx} cy={-34} r={30} fill="#2a2a2a" stroke={INK} strokeWidth={5} /><circle cx={wx} cy={-34} r={10} fill="#999" /></g>)}
  </g>
);

const Rails: React.FC<{y: number; t: number; speed?: number}> = ({y, t, speed = 0}) => (
  <g>
    {Array.from({length: 14}, (_, i) => { const x = (((i * 100 - t * speed) % 1400) + 1400) % 1400 - 160; return <rect key={i} x={x} y={y + 6} width={46} height={26} fill="#6b4a2a" stroke={INK} strokeWidth={3} />; })}
    <rect x={0} y={y} width={1080} height={12} fill="#8a8f99" stroke={INK} strokeWidth={4} />
  </g>
);

const Consist: React.FC<{x: number; y: number; s: number; t: number; n: number}> = ({x, y, s, t, n}) => (
  <g>
    <Engine x={x} y={y} s={s} t={t} />
    {Array.from({length: n}, (_, i) => <Carriage key={i} x={x - (420 + i * 310) * s} y={y} s={s} t={t} seed={i * 2} />)}
  </g>
);

const BALE = (x: number, y: number, k: number) => (
  <g key={k} transform={`translate(${x},${y})`}>
    <rect x={-48} y={-84} width={96} height={84} rx={14} fill="#fffdf6" stroke={INK} strokeWidth={SW} />
    <path d="M-48,-56 H48 M-48,-28 H48" stroke="#b9b39c" strokeWidth={5} />
    {[-24, 6, 30].map((cx, j) => <circle key={j} cx={cx} cy={-92 - (j % 2) * 8} r={20} fill="white" stroke={INK} strokeWidth={4} />)}
  </g>
);

/* India outline + railway lines, drawn in a 1080x1920 frame. p = how much of each line is drawn (0..1). */
const OUTLINE = '430,520 500,500 570,540 600,600 680,640 760,690 860,700 960,740 1000,800 930,820 880,800 850,860 800,900 790,960 760,980 700,1100 660,1200 620,1330 560,1460 540,1500 480,1380 430,1260 400,1150 370,1050 330,980 270,960 230,900 300,850 350,780 330,700 380,620';
const B: [number, number] = [405, 1150];
const CITIES: [number, number][] = [[520, 730], [770, 890], [605, 1310], [560, 1020], [400, 930], [640, 1150]];
const MESH: [[number, number], [number, number]][] = [[[520, 730], [770, 890]], [[560, 1020], [770, 890]], [[560, 1020], [605, 1310]], [[400, 930], [520, 730]], [[640, 1150], [605, 1310]], [[640, 1150], [770, 890]], [[560, 1020], [640, 1150]], [[400, 930], [560, 1020]]];
const NetMap: React.FC<{p: number; mesh?: boolean; t: number}> = ({p, mesh, t}) => (
  <g transform="translate(190,430) scale(0.62)">
    <polygon points={OUTLINE} fill="#ffe9b0" stroke={INK} strokeWidth={10} strokeLinejoin="round" />
    {CITIES.map(([cx, cy], i) => <line key={i} x1={B[0]} y1={B[1]} x2={B[0] + (cx - B[0]) * p} y2={B[1] + (cy - B[1]) * p} stroke="#E3262B" strokeWidth={12} strokeLinecap="round" />)}
    {mesh && MESH.map(([a, b], i) => <line key={'m' + i} x1={a[0]} y1={a[1]} x2={a[0] + (b[0] - a[0]) * clamp((t - 0.15 * i) / 0.6)} y2={a[1] + (b[1] - a[1]) * clamp((t - 0.15 * i) / 0.6)} stroke="#E3262B" strokeWidth={10} strokeLinecap="round" />)}
    {(mesh ? [...CITIES, B] : [B]).map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={i === (mesh ? CITIES.length : 0) ? 26 : 16} fill={i === (mesh ? CITIES.length : 0) ? '#ffc83d' : 'white'} stroke={INK} strokeWidth={6} />)}
  </g>
);

const Hook: React.FC<{t: number; small?: boolean}> = ({t, small}) => (
  <Frame><Defs /><SkyBG t={t} {...SEPIA} />
    <Rails y={1240} t={t} />
    <Engine x={small ? 250 : 560} y={1235} s={small ? 0.5 : 1.0} t={t} />
    <Bean x={small ? 800 : 880} y={1860} s={0.72} t={t} mood="smug" pose="point" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" flip />
    <Vignette /></Frame>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Hook t={t} />, zoom: 0.1},
  wrong: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...SEPIA} />
    <Rails y={1240} t={t} />
    <Engine x={540} y={1235} s={0.7} t={t} />
    <Bean x={200} y={1860} s={0.72} t={t} mood="shock" pose="armsUp" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Stamp t={t} at={0.05} x={540} y={820} text="WRONG!" size={170} />
    <Vignette /></Frame>, zoom: 0.06},
  date: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <g transform={`translate(540,1030) scale(${1.55 * pop(fr(t), 0.1)})`}><g><rect x={-170} y={-200} width={340} height={380} rx={20} fill="white" stroke={INK} strokeWidth={SW} />
      <path d="M-170,-120 L-170,-180 Q-170,-200 -150,-200 L150,-200 Q170,-200 170,-180 L170,-120 Z" fill="#E3262B" stroke={INK} strokeWidth={SW} />
      <Label x={0} y={-140} text="APRIL" size={56} color="white" /><Label x={0} y={85} text="16" size={190} /></g></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
  route: {C: ({t, d}) => {
    const k = clamp(t / d);
    return <Frame><Defs /><SkyBG t={t} {...SEPIA} />
      <g transform="translate(170,1130)"><rect x={-110} y={-190} width={220} height={190} fill="#f5e1c0" stroke={INK} strokeWidth={SW} /><path d="M-135,-190 L0,-290 L135,-190 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><rect x={-34} y={-110} width={68} height={110} fill="#7a5233" stroke={INK} strokeWidth={5} /></g>
      <g transform="translate(910,1130)"><rect x={-110} y={-190} width={220} height={190} fill="#e9d7f0" stroke={INK} strokeWidth={SW} /><path d="M-135,-190 L0,-290 L135,-190 Z" fill="#4a6fa5" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><rect x={-34} y={-110} width={68} height={110} fill="#7a5233" stroke={INK} strokeWidth={5} /></g>
      <Label x={170} y={1175} text="BORI BUNDER" size={34} color={INK} /><Label x={910} y={1175} text="THANE" size={44} color={INK} />
      <Rails y={1240} t={t} speed={900} />
      <Consist x={-300 + k * 1500} y={1235} s={0.45} t={t} n={2} />
      <Vignette /></Frame>;
  }, tr: 'whip', zoom: 0.04},
  crowd: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...SEPIA} />
    <Rails y={1240} t={t} speed={500} />
    <Consist x={930 + Math.sin(t * 20) * 2} y={1235} s={0.52} t={t} n={3} />
    <Vignette /></Frame>, zoom: 0.07},
  short: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e8f1ff" c2="#9db7d8" />
    <rect x={160} y={1180} width={760} height={30} rx={10} fill="#8a6a3e" stroke={INK} strokeWidth={SW} />
    <rect x={220} y={1210} width={26} height={110} fill="#6b4a2a" /><rect x={834} y={1210} width={26} height={110} fill="#6b4a2a" />
    <Bean x={540} y={1330} s={0.95} t={t} mood="sad" pose="sit" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  weird: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b2a50" c2="#0e0a16" rays t={t} />
    <Bean x={540} y={1560} s={1.4} t={t} mood="shock" pose="armsUp" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <g transform={`translate(880,800) scale(${pop(fr(t), 0.15)})`}><Label x={0} y={0} text="?" size={260} color="#ffc83d" /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.12},
  steam: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...SEPIA} />
    <Rails y={1260} t={t} speed={300} />
    <Engine x={560} y={1255} s={1.35} t={t} />
    <Vignette /></Frame>, zoom: 0.08},
  cotton: {C: ({t, d}) => {
    const k = clamp(t / d);
    return <Frame><Defs /><SkyBG t={t} {...SEA} horizon={1180} />
      <g transform="translate(830,1250)"><path d="M-200,-60 L200,-60 L150,40 L-150,40 Z" fill="#5a3320" stroke={INK} strokeWidth={SW} strokeLinejoin="round" /><rect x={-10} y={-300} width={16} height={240} fill={INK} /><path d="M6,-300 L130,-120 L6,-120 Z" fill="white" stroke={INK} strokeWidth={5} /></g>
      <rect x={0} y={1230} width={1080} height={60} fill="#8a6a3e" stroke={INK} strokeWidth={5} />
      <g transform={`translate(${60 + k * 380},1230)`}><rect x={-20} y={-20} width={420} height={26} fill="#3a3a3a" stroke={INK} strokeWidth={5} />{[100, 200, 300].map((bx, i) => BALE(bx, -20, i))}</g>
      <Vignette /></Frame>;
  }, tr: 'fade', zoom: 0.05},
  start: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f0f4ff" c2="#aab8d8" />
    <rect x={0} y={1200} width={1080} height={12} fill="#8a8f99" stroke={INK} strokeWidth={4} />
    <rect x={0} y={1196} width={190} height={20} rx={8} fill="#E3262B" stroke={INK} strokeWidth={4} />
    <Engine x={120} y={1190} s={0.45} t={t} />
    <path d="M230,1206 H1040" stroke={INK} strokeWidth={6} strokeDasharray="4 22" strokeLinecap="round" />
    <Bean x={540} y={1880} s={0.72} t={t} mood="happy" pose="point" hair="short" body="#2f6fd6" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  y1870: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#d7ecff" c2="#8fb7e0" /><NetMap p={0.2 + 0.4 * clamp(t / (d * 0.8))} t={t} /><Vignette /></Frame>, tr: 'fade', zoom: 0.04},
  today: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d7ecff" c2="#8fb7e0" /><NetMap p={1} mesh t={t} /><Vignette /></Frame>, tr: 'leak', zoom: 0.05},
  born: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Rails y={1205} t={t} speed={700} />
    <Train x={500 + Math.sin(t * 20) * 2} y={1200} s={0.75} color="#f2f4f7" stripe="#E3262B" />
    <Vignette /></Frame>, zoom: 0.07},
  end: {C: ({t}) => <Hook t={t} small />, tr: 'cut', zoom: 0.1},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const thirty = wordT(tl, 'thirty', S('date'));
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="INDIA'S FIRST TRAIN" to={S('wrong')} color="#1d1d22" />
      <Pill text="ACROSS INDIA?" from={0.3} to={S('wrong')} y={0.3} color="#ffffff" />
      <DrawArrow d="M60,760 L1000,760" from={0.5} dur={0.9} to={S('wrong')} />
      <BigText text="1853" from={S('date') + 0.1} to={thirty} y={0.27} size={170} />
      <BigText text="34 KM" from={thirty} to={S('route')} y={0.27} size={170} />
      <Counter toVal={400} suffix=" PEOPLE" from={S('crowd') + 0.05} to={S('short')} dur={1.3} y={0.27} size={110} />
      <Pill text="14 CARRIAGES" from={wordT(tl, 'fourteen', S('crowd'))} to={S('short')} y={0.36} />
      <Pill text="1 COMMUTE" from={S('short') + 0.2} to={S('weird')} y={0.3} />
      <KineticTitle text="THE TWIST" from={S('weird') + 0.1} to={S('steam')} y={0.3} size={130} accent={['twist']} />
      <Pill text="STEAM" from={wordT(tl, 'steam', S('steam'))} to={S('cotton')} y={0.27} />
      <BigText text="3 ENGINES" from={wordT(tl, 'three', S('steam'))} to={S('cotton')} y={0.36} size={120} />
      <StarBurst at={wordT(tl, 'steam', S('steam'))} y={0.3} />
      <Pill text="COTTON" from={wordT(tl, 'cotton', S('cotton'))} to={S('start')} y={0.27} />
      <Pill text="BOMBAY PORT" from={wordT(tl, 'port', S('cotton')) - 0.1} to={S('start')} y={0.36} color="#ffffff" />
      <DrawArrow d="M120,780 Q480,640 900,790" from={wordT(tl, 'carry', S('cotton'))} dur={0.8} to={S('start')} />
      <BigText text="34 KM" sub="ONE SHORT LINE" from={S('start') + 0.2} to={S('y1870')} y={0.3} size={150} />
      <Pill text="1870" from={S('y1870') + 0.1} to={S('today')} y={0.22} />
      <BigText text="2,000+ KM" from={wordT(tl, 'two', S('y1870'))} to={S('today')} y={0.3} size={140} />
      <BigText text="68,000+ KM" from={S('today') + 0.1} to={S('born')} y={0.27} size={140} />
      <StarBurst at={wordT(tl, 'sixty', S('today'))} y={0.28} />
      <Pill text="INDIAN RAILWAYS" from={S('born') + 0.1} to={S('end')} y={0.3} />
      <Burst at={S('born') + 0.05} y={0.5} r={300} />
      <KineticTitle text="FROM 34 KM TO 68000 KM" from={S('end') + 0.2} y={0.3} size={90} accent={['34', '68000']} mode="rise" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('wrong') + 0.05, name: 'stamp', vol: 0.7});
  out.push({at: S('date') + 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'thirty', S('date')), name: 'impact', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('route') + 0.2 + k * 0.3, name: 'tick', vol: 0.25});
  for (let k = 0; k < 10; k++) out.push({at: S('crowd') + 0.1 + k * 0.12, name: 'tick', vol: 0.25});
  out.push({at: wordT(tl, 'fourteen', S('crowd')), name: 'pop', vol: 0.5}, {at: S('short') + 0.2, name: 'pop', vol: 0.45});
  out.push({at: S('weird'), name: 'riser', vol: 0.4}, {at: wordT(tl, 'steam', S('steam')), name: 'pop', vol: 0.55}, {at: wordT(tl, 'three', S('steam')), name: 'thud', vol: 0.5});
  out.push({at: wordT(tl, 'cotton', S('cotton')), name: 'pop', vol: 0.5}, {at: wordT(tl, 'port', S('cotton')), name: 'pop', vol: 0.45});
  out.push({at: S('start') + 0.2, name: 'impact', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('y1870') + 0.2 + k * 0.18, name: 'blip', vol: 0.22});
  out.push({at: wordT(tl, 'two', S('y1870')), name: 'pop', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('today') + 0.2 + k * 0.12, name: 'blip', vol: 0.22});
  out.push({at: wordT(tl, 'sixty', S('today')), name: 'impact', vol: 0.6});
  out.push({at: S('born') + 0.05, name: 'ding', vol: 0.45}, {at: S('end') + 0.2, name: 'pop', vol: 0.4});
  return out;
};

export const railfirst1853: EpisodeModule = {Visual, sfx};
