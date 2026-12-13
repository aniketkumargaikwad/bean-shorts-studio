import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeIn, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, Plane, SkyBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Counter, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const DAY = {top: '#6ec3f5', bottom: '#e6f5ff', ground: '#3f93c9', hills: '#7fb36a', horizon: 1300};
const STEEL = '#5d6f86';
const STEEL_L = '#8ea2bb';
const DECK_Y = 1250;

const chordY = (x: number) => {
  const m = x > 540 ? 1080 - x : x;
  if (m <= 200) return 1130 - 390 * (m / 200);
  if (m <= 440) { const u = (m - 200) / 240; return 740 + 210 * (1 - (1 - u) * (1 - u)); }
  return 950;
};

/** Howrah Bridge: cantilever truss, two towers, suspended middle span. `build` 0..1 reveals left to right. */
const Bridge: React.FC<{build?: number; id?: string; glow?: boolean}> = ({build = 1, id = 'b', glow}) => {
  const xs: number[] = []; for (let x = 0; x <= 1080; x += 40) xs.push(x);
  const top = Array.from({length: 55}, (_, i) => `${i * 20},${chordY(i * 20)}`).join(' ');
  return (
    <g>
      <defs><clipPath id={`clip${id}`}><rect x={0} y={600} width={Math.max(1, build * 1080)} height={900} /></clipPath></defs>
      <rect x={0} y={DECK_Y} width={150} height={700} fill="#b08a5a" stroke={INK} strokeWidth={SW} />
      <rect x={930} y={DECK_Y} width={150} height={700} fill="#b08a5a" stroke={INK} strokeWidth={SW} />
      <g clipPath={`url(#clip${id})`}>
        {xs.map((x, i) => {
          const y0 = chordY(x), y1 = i + 1 < xs.length ? chordY(xs[i + 1]) : y0;
          return <g key={x} stroke={STEEL_L} strokeWidth={8}><line x1={x} y1={y0} x2={x} y2={DECK_Y} />{i + 1 < xs.length && <line x1={x} y1={i % 2 ? y0 : DECK_Y} x2={xs[i + 1]} y2={i % 2 ? DECK_Y : y1} />}</g>;
        })}
        <polyline points={top} fill="none" stroke={INK} strokeWidth={30} strokeLinejoin="round" />
        <polyline points={top} fill="none" stroke={glow ? '#ffd23d' : STEEL} strokeWidth={20} strokeLinejoin="round" />
        {[200, 880].map((x) => <g key={x}><rect x={x - 22} y={chordY(x) - 14} width={44} height={DECK_Y - chordY(x) + 190} fill={STEEL} stroke={INK} strokeWidth={SW} /><rect x={x - 7} y={chordY(x)} width={14} height={DECK_Y - chordY(x) + 170} fill={STEEL_L} /></g>)}
        <rect x={0} y={DECK_Y - 4} width={1080} height={34} fill="#3b4656" stroke={INK} strokeWidth={SW} />
        {Array.from({length: 27}, (_, i) => <circle key={i} cx={20 + i * 40} cy={DECK_Y + 13} r={5} fill="#cfd8e3" />)}
      </g>
    </g>
  );
};

const Car: React.FC<{x: number; y: number; s?: number; color?: string; flip?: boolean}> = ({x, y, s = 1, color = '#E3262B', flip}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <rect x={-60} y={-50} width={120} height={36} rx={10} fill={color} stroke={INK} strokeWidth={5} />
    <path d="M-34,-50 L-20,-80 L24,-80 L40,-50 Z" fill="#a9dcff" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    {[-34, 34].map((wx) => <circle key={wx} cx={wx} cy={-12} r={15} fill="#2a2a2a" stroke={INK} strokeWidth={4} />)}
  </g>
);
const CAR_COLORS = ['#E3262B', '#ffc83d', '#3f8fd6', '#f2f4f7', '#3f8f4a', '#ff8a3d'];

const Ship: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-260,-70 L260,-70 L200,10 L-200,10 Z" fill="#2f4b7a" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-80} y={-150} width={170} height={80} fill="#f2f4f7" stroke={INK} strokeWidth={SW} />
    <rect x={-20} y={-220} width={50} height={70} fill="#E3262B" stroke={INK} strokeWidth={SW} />
    {[-50, 0, 50].map((px) => <circle key={px} cx={px + 5} cy={-110} r={12} fill="#a9dcff" stroke={INK} strokeWidth={4} />)}
  </g>
);

const Plate: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <rect x={x} y={y} width={w} height={h} rx={10} fill={STEEL} stroke={INK} strokeWidth={SW} />
);

/** big rivet through two plates. heat 0..1 = how red. squeeze 0..1 plates pulled tight. */
const RivetBig: React.FC<{cx: number; cy: number; heat: number; flat: number; gap: number}> = ({cx, cy, heat, flat, gap}) => {
  const col = `rgb(${Math.round(120 + 135 * heat)},${Math.round(125 - 70 * heat)},${Math.round(130 - 100 * heat)})`;
  return (
    <g>
      <Plate x={cx - 380} y={cy - 150 - gap} w={760} h={110} />
      <Plate x={cx - 380} y={cy + 40 + gap} w={760} h={110} />
      <rect x={cx - 55} y={cy - 280} width={110} height={560} rx={12} fill={col} stroke={INK} strokeWidth={SW} />
      <path d={`M${cx - 120},${cy + 280} Q${cx},${cy + 400} ${cx + 120},${cy + 280} Z`} fill={col} stroke={INK} strokeWidth={SW} />
      <path d={`M${cx - 55 - 60 * flat},${cy - 280} Q${cx},${cy - 280 - 120 * flat} ${cx + 55 + 60 * flat},${cy - 280} Z`} fill={col} stroke={INK} strokeWidth={SW} opacity={flat > 0 ? 1 : 0} />
      {heat > 0.5 && <ellipse cx={cx} cy={cy} rx={150} ry={330} fill="#ff8a3d" opacity={0.18 * heat} />}
    </g>
  );
};

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="h" glow={t > 0.1 && t < 0.35} />
    {[0, 1, 2].map((i) => <Car key={i} x={((i * 400 + t * 120) % 1300) - 100} y={DECK_Y - 4} s={0.8} color={CAR_COLORS[i]} />)}
    <Vignette /></Frame>, zoom: 0.07},
  nobolt: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <g transform={`translate(540,1000) scale(${pop(fr(t), 0.05)})`}>
      <g transform="rotate(-20)">
        <rect x={-60} y={-260} width={120} height={400} rx={14} fill={STEEL_L} stroke={INK} strokeWidth={SW} />
        <rect x={-130} y={-340} width={260} height={110} rx={20} fill={STEEL} stroke={INK} strokeWidth={SW} />
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-60} y1={-170 + i * 50} x2={60} y2={-150 + i * 50} stroke={INK} strokeWidth={6} />)}
      </g>
      {t > 0.35 && <g transform={`scale(${pop(fr(t), 0.35)})`}><path d="M-230,-320 L230,260 M230,-320 L-230,260" stroke="#E3262B" strokeWidth={50} strokeLinecap="round" /></g>}
    </g>
    <Label x={540} y={1560} text="BOLT" size={120} color="#1d1d22" />
    <Vignette /></Frame>, zoom: 0.06},
  name: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="n" />
    {[0, 1, 2, 3].map((i) => <Car key={i} x={((i * 330 + t * 160) % 1400) - 120} y={DECK_Y - 4} s={0.8} color={CAR_COLORS[i + 1]} />)}
    <Vignette /></Frame>, zoom: 0.08},
  float: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <g>{Array.from({length: 7}, (_, i) => <rect key={i} x={i * 160 - 20} y={1360 + Math.sin(t * 2 + i) * 6} width={140} height={60} rx={14} fill="#b5523b" stroke={INK} strokeWidth={SW} />)}
      <rect x={0} y={1340} width={1080} height={30} fill="#8a6a3e" stroke={INK} strokeWidth={SW} /></g>
    {[0, 1].map((i) => <Car key={i} x={((i * 500 + t * 130) % 1300) - 100} y={1342} s={0.8} color={CAR_COLORS[i]} />)}
    <Bean x={900} y={1820} s={1.1} t={t} mood="neutral" pose="idle" hair="short" />
    <Vignette /></Frame>, zoom: 0.06},
  jam: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Ship x={280 + Math.min(t, 1.5) * 60} y={1560} s={0.9} />
    <rect x={0} y={1340} width={400} height={30} fill="#8a6a3e" stroke={INK} strokeWidth={SW} /><rect x={680} y={1340} width={400} height={30} fill="#8a6a3e" stroke={INK} strokeWidth={SW} />
    {[0, 1, 2, 3].map((i) => <Car key={i} x={70 + i * 95} y={1340} s={0.7} color={CAR_COLORS[i]} />)}
    <Bean x={880} y={1820} s={1.2} t={t} mood="angry" pose="armsUp" hair="cap" body="#E3262B" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  need: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <rect x={0} y={1250} width={260} height={700} fill="#b08a5a" stroke={INK} strokeWidth={SW} /><rect x={820} y={1250} width={260} height={700} fill="#b08a5a" stroke={INK} strokeWidth={SW} />
    <Bean x={230} y={1250} s={1.1} t={t} mood="worried" pose="shrug" hair="helmet" body="#f2a12b" />
    <Bean x={850} y={1250} s={1.1} t={t} mood="worried" pose="shrug" hair="helmet" body="#f2a12b" flip seed={2} />
    <g transform={`translate(540,1500) scale(${pop(fr(t), 0.3)})`}><path d="M-140,-30 L140,30 M140,-30 L-140,30" stroke="#E3262B" strokeWidth={26} strokeLinecap="round" /><rect x={-40} y={-100} width={80} height={200} rx={8} fill="#8a8f99" stroke={INK} strokeWidth={SW} opacity={0.55} transform="translate(0,-110)" /></g>
    <Vignette /></Frame>, zoom: 0.06},
  cant: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="c" build={easeOut(clamp(t / (d * 0.8)))} />
    <Vignette /></Frame>, zoom: 0.07},
  cantname: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="cn" glow={t > 0.2 && t < 1.2} />
    {[0, 1, 2].map((i) => <Car key={i} x={((i * 420 + t * 150) % 1400) - 120} y={DECK_Y - 4} s={0.8} color={CAR_COLORS[i + 2]} />)}
    <Vignette /></Frame>, zoom: 0.07},
  join: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e6f0fa" c2="#9db4cf" />
    {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${200 + i * 230},${1200 - ((i * 37) % 3) * 40}) scale(${pop(fr(t), 0.1 + i * 0.12)})`}><rect x={-100} y={-40} width={200} height={80} rx={8} fill={STEEL} stroke={INK} strokeWidth={SW} /></g>)}
    <Bean x={540} y={1760} s={1.4} t={t} mood="worried" pose="shrug" hair="helmet" body="#f2a12b" />
    <Vignette /></Frame>, zoom: 0.07},
  rivet: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <RivetBig cx={540} cy={1180} heat={0} flat={0} gap={0} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  heat: {C: ({t, d}) => {
    const heat = easeOut(clamp(t / 0.8)); const hit = t > d * 0.55;
    const hy = hit ? 760 + Math.sin(clamp((t - d * 0.55) / 0.3) * Math.PI * 3) * 30 : 400;
    return <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" />
      <RivetBig cx={540} cy={1180} heat={heat} flat={hit ? 1 : 0} gap={0} />
      <g transform={`translate(${760},${hy}) rotate(-35)`}><rect x={-20} y={-20} width={40} height={300} fill="#7a5233" stroke={INK} strokeWidth={SW} /><rect x={-90} y={-90} width={180} height={90} rx={12} fill="#555" stroke={INK} strokeWidth={SW} /></g>
      <Vignette /></Frame>;
  }, zoom: 0.06},
  cool: {C: ({t}) => {
    const p = easeOut(clamp(t / 1.0));
    return <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" />
      <RivetBig cx={540} cy={1180} heat={1 - p} flat={1} gap={40 * (1 - p)} />
      <g stroke="#1d1d22" strokeWidth={14} strokeLinecap="round" fill="none"><path d={`M300,${950 - 60 * (1 - p)} l0,70 l-30,-30 M300,${950 - 60 * (1 - p)} l0,70 l30,-30`} /><path d={`M780,${950 - 60 * (1 - p)} l0,70 l-30,-30 M780,${950 - 60 * (1 - p)} l0,70 l30,-30`} /><path d={`M300,${1410 + 60 * (1 - p)} l0,-70 l-30,30 M300,${1410 + 60 * (1 - p)} l0,-70 l30,30`} /><path d={`M780,${1410 + 60 * (1 - p)} l0,-70 l-30,30 M780,${1410 + 60 * (1 - p)} l0,-70 l30,30`} /></g>
      <Vignette /></Frame>;
  }, zoom: 0.06},
  tata: {C: ({t}) => <Frame><Defs /><PlainBG c1="#c9d6e3" c2="#6b7a90" />
    {Array.from({length: 12}, (_, i) => t > 0.1 + i * 0.1 && <g key={i} transform={`translate(${270 + (i % 3) * 270},${1500 - ((i / 3) | 0) * 100}) scale(${pop(fr(t), 0.1 + i * 0.1)})`}><rect x={-120} y={-40} width={240} height={80} rx={6} fill={STEEL} stroke={INK} strokeWidth={SW} /><rect x={-120} y={-8} width={240} height={16} fill={STEEL_L} /></g>)}
    <Bean x={160} y={1640} s={1.1} t={t} mood="happy" pose="wave" hair="helmet" body="#f2a12b" />
    <Vignette /></Frame>, zoom: 0.06},
  war: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#2b2f55" bottom="#8a6a7a" ground="#2c4a66" hills="#3b4a4a" horizon={1300} sun={false} />
    <Bridge id="w" />
    {[0, 1].map((i) => <Plane key={i} x={((t * 300 + i * 500) % 1500) - 200} y={640 + i * 110} s={0.45} rot={0} />)}
    {[0, 1, 2].map((i) => { const k = clamp((t - 0.3 - i * 0.3) / 0.8); const y = 700 + easeIn(k) * 650; return k > 0 && k < 1 ? <g key={i} transform={`translate(${200 + i * 300},${y})`}><ellipse rx={18} ry={30} fill="#333" stroke={INK} strokeWidth={4} /></g> : null; })}
    {[0, 1, 2].map((i) => { const k = clamp((t - 1.1 - i * 0.3) / 0.5); return k > 0 && k < 1 ? <circle key={i} cx={200 + i * 300} cy={1420} r={30 + k * 90} fill="#cfe9ff" opacity={0.7 * (1 - k)} /> : null; })}
    <Vignette /></Frame>, tr: 'leak', zoom: 0.06},
  open: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="o" />
    {Array.from({length: 14}, (_, i) => <path key={i} d={`M${i * 80},${DECK_Y - 20} l40,60 l40,-60 z`} fill={['#ff9933', '#ffffff', '#138808'][i % 3]} stroke={INK} strokeWidth={3} />)}
    <Bean x={540} y={1840} s={1.3} t={t} mood="happy" pose="wave" hair="short" body="#f2a12b" />
    <Vignette /></Frame>, zoom: 0.07},
  traffic: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="t" />
    {Array.from({length: 9}, (_, i) => <Car key={i} x={((i * 170 + t * 260) % 1500) - 150} y={DECK_Y - 4} s={0.62} color={CAR_COLORS[i % 6]} />)}
    {Array.from({length: 9}, (_, i) => <Car key={'f' + i} x={1230 - (((i * 170 + t * 260) % 1500))} y={DECK_Y - 4} s={0.62} color={CAR_COLORS[(i + 3) % 6]} flip />)}
    <Vignette /></Frame>, zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} />
    <Bridge id="e" glow={t > 0.2} />
    {[0, 1, 2].map((i) => <Car key={i} x={((i * 400 + t * 120) % 1300) - 100} y={DECK_Y - 4} s={0.8} color={CAR_COLORS[i]} />)}
    <Vignette /></Frame>, zoom: 0.07},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Kolkata's bridge: zero bolts" to={S('name') + 0.6} color="#1d1d22" />
      <BigText text="26,000 TONNES" from={0.05} to={S('nobolt')} y={0.27} size={120} />
      <BigText text="0 BOLTS" from={S('nobolt') + 0.05} to={S('name')} y={0.27} size={170} color="#ff5a4d" />
      <Pill text="HOWRAH BRIDGE" from={S('name') + 0.05} to={S('float')} y={0.3} />
      <Pill text="FLOATING BRIDGE" from={S('float') + 0.1} to={S('jam')} y={0.3} />
      <BigText text="STUCK!" from={S('jam') + 0.4} to={S('need')} y={0.3} size={150} color="#ff5a4d" />
      <Pill text="NO PIER IN RIVER" from={wordT(tl, 'pier') - 0.1} to={S('cant')} y={0.3} color="#ffffff" />
      <DrawArrow d="M540,760 C560,900 520,1050 540,1210" from={S('cant') + 1.4} dur={0.6} to={S('cantname')} />
      <Pill text="CANTILEVER BRIDGE" from={S('cantname') + 0.05} to={S('join')} y={0.3} size={50} />
      <StarBurst at={S('cantname') + 0.05} y={0.3} r={380} />
      <KineticTitle text="RIVETS NOT BOLTS" accent={['RIVETS']} from={S('rivet') + 0.05} to={S('heat')} y={0.3} size={110} />
      <Pill text="RIVET" from={S('heat') + 0.05} to={S('cool')} y={0.3} />
      <BigText text="SQUEEZE!" from={S('cool') + 0.1} to={S('tata')} y={0.3} size={150} />
      <Counter toVal={23000} suffix=" TONNES" from={S('tata') + 0.1} to={S('war')} dur={1.4} y={0.3} size={105} />
      <BigText text="WW2" from={S('war') + 0.1} to={wordT(tl, 'through', S('war')) - 0.1} y={0.2} size={150} />
      <Icon kind="check" from={wordT(tl, 'through', S('war'))} to={S('open')} x={0.5} y={0.4} size={230} />
      <BigText text="1943" from={S('open') + 0.1} to={S('traffic')} y={0.3} size={170} />
      <Counter toVal={100000} suffix=" A DAY" from={wordT(tl, 'hundred', S('traffic')) - 0.1} to={S('end')} dur={1.4} y={0.3} size={105} />
      <BigText text="0 BOLTS" from={S('end') + 0.9} y={0.27} size={170} color="#ff5a4d" />
      <StarBurst at={S('end') + 0.9} y={0.27} r={380} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}, {at: S('nobolt') + 0.05, name: 'stamp', vol: 0.65}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('name') + 0.05, name: 'pop', vol: 0.5}, {at: S('float') + 0.1, name: 'pop', vol: 0.45}, {at: S('jam') + 0.4, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'pier') - 0.1, name: 'pop', vol: 0.5}, {at: S('cant') + 1.4, name: 'whoosh', vol: 0.35});
  for (let k = 0; k < 8; k++) out.push({at: S('cant') + 0.2 + k * 0.2, name: 'tick', vol: 0.2});
  out.push({at: S('cantname') + 0.05, name: 'impact', vol: 0.55}, {at: S('rivet') + 0.05, name: 'pop', vol: 0.5}, {at: S('heat') + 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('heat') + (shotOf(tl, 'heat').e - S('heat')) * 0.55, name: 'thud', vol: 0.7}, {at: S('cool') + 0.1, name: 'stamp', vol: 0.55});
  for (let k = 0; k < 8; k++) out.push({at: S('tata') + 0.1 + k * 0.17, name: 'tick', vol: 0.3});
  out.push({at: S('war') + 0.1, name: 'riser', vol: 0.35}, {at: S('war') + 1.1, name: 'thud', vol: 0.4}, {at: wordT(tl, 'through', S('war')), name: 'ding', vol: 0.5});
  out.push({at: S('open') + 0.1, name: 'impact', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: wordT(tl, 'hundred', S('traffic')) + k * 0.16, name: 'tick', vol: 0.3});
  out.push({at: S('end') + 0.6, name: 'riser', vol: 0.35}, {at: S('end') + 0.9, name: 'impact', vol: 0.7}, {at: S('end') + 0.95, name: 'ding', vol: 0.4});
  return out;
};

export const howrahbridge: EpisodeModule = {Visual, sfx};
