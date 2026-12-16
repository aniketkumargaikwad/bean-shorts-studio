import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeIn, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, StreetBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const IRON = '#7b8590';
const HELMET = {hair: 'helmet' as const, body: '#f28c28'};

/* ---------- props ---------- */
const Disc: React.FC<{r: number}> = ({r}) => (
  <g>
    <circle r={r} fill={IRON} stroke={INK} strokeWidth={SW + 3} />
    <circle r={r * 0.86} fill="none" stroke="#5a636c" strokeWidth={8} />
    <circle r={r * 0.5} fill="none" stroke="#5a636c" strokeWidth={8} />
    {Array.from({length: 8}, (_, i) => <line key={i} x1={r * 0.5} y1={0} x2={r * 0.86} y2={0} stroke="#5a636c" strokeWidth={8} transform={`rotate(${i * 45})`} />)}
    <ellipse cx={-r * 0.3} cy={-r * 0.4} rx={r * 0.3} ry={r * 0.12} fill="white" opacity={0.18} />
  </g>
);

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; color: string; size?: number}> = ({t, at, x, y, text, color, size = 110}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const s = 2.4 - 1.4 * easeOut(p);
  const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(-10) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.9} stroke={color} strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color={color} />
  </g>;
};

/** Top view of a hole with its cover. The cover can be turned on its edge (rot, k = squash 1..0.12). */
const TopView: React.FC<{round?: boolean; rot?: number; k?: number; fall?: number; ghost?: number; shake?: number; showLid?: boolean}> = ({round, rot = 0, k = 1, fall = 0, ghost = 1, shake = 0, showLid = true}) => {
  const H = 340, L = 400;
  return (
    <g transform="translate(540,1040) scale(1.45)">
      {round ? <circle r={H / 2 + 34} fill="#555a63" stroke={INK} strokeWidth={SW} /> : <rect x={-H / 2 - 34} y={-H / 2 - 34} width={H + 68} height={H + 68} rx={10} fill="#555a63" stroke={INK} strokeWidth={SW} />}
      {round ? <circle r={H / 2} fill="#14141a" stroke={INK} strokeWidth={SW} /> : <rect x={-H / 2} y={-H / 2} width={H} height={H} fill="#14141a" stroke={INK} strokeWidth={SW} />}
      {showLid && <g opacity={ghost * (1 - fall)} transform={`translate(${shake},${fall * 120}) rotate(${rot}) scale(${1 - 0.75 * fall},${k * (1 - 0.75 * fall)})`}>
        {round ? <Disc r={L / 2} /> : <g>
          <rect x={-L / 2} y={-L / 2} width={L} height={L} rx={8} fill={IRON} stroke={INK} strokeWidth={SW + 3} />
          <rect x={-L / 2 + 30} y={-L / 2 + 30} width={L - 60} height={L - 60} fill="none" stroke="#5a636c" strokeWidth={8} />
          {[-60, 0, 60].map((v) => <line key={v} x1={-L / 2 + 30} y1={v} x2={L / 2 - 30} y2={v} stroke="#5a636c" strokeWidth={8} />)}
        </g>}
      </g>}
    </g>
  );
};

/** Side section of a shaft with a worker at the bottom and a cover at the top. */
const Section: React.FC<{t: number; lidY: number; lidRot?: number; mood: 'worried' | 'shock' | 'smug' | 'neutral'}> = ({t, lidY, lidRot = 0, mood}) => (
  <g>
    <StreetBG t={t} groundY={700} />
    <rect x={0} y={700} width={1080} height={1220} fill="#8a5a3a" />
    {Array.from({length: 14}, (_, i) => <ellipse key={i} cx={(i * 197) % 1080} cy={760 + ((i * 331) % 1100)} rx={26} ry={12} fill="#6e4528" />)}
    <rect x={0} y={700} width={1080} height={26} fill="#555a63" stroke={INK} strokeWidth={5} />
    <rect x={360} y={690} width={360} height={1240} fill="#14141a" stroke={INK} strokeWidth={SW} />
    <g transform={`translate(540,${lidY}) rotate(${lidRot})`}><rect x={-220} y={-20} width={440} height={40} rx={8} fill={IRON} stroke={INK} strokeWidth={SW + 2} /></g>
    <Bean x={540} y={1880} s={0.85} t={t} mood={mood} pose={mood === 'shock' ? 'armsUp' : mood === 'smug' ? 'idle' : 'hold'} {...HELMET} />
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" />
    <g transform={`translate(540,900) scale(${0.96 + 0.04 * pop(fr(t), 0.05)})`}><Disc r={380} /></g>
    <Bean x={830} y={1890} s={0.8} t={t} mood="worried" pose="point" {...HELMET} />
    <Vignette /></Frame>, zoom: 0.08},
  danger: {C: ({t}) => <Frame><Defs /><Section t={t} lidY={660} mood="worried" /><Vignette /></Frame>, zoom: 0.05},
  square: {C: ({t}) => <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" /><TopView /><Vignette /></Frame>, zoom: 0.05},
  diag: {C: ({t, T}) => {
    const s0 = T - t; const dg = wordT(tl, 'diagonal', s0) - s0;
    const p = clamp((t - dg) / 0.5);
    return <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" />
      <TopView ghost={0.25} />
      <g transform="translate(540,1040) scale(1.45)">
        <line x1={-170} y1={-170} x2={-170 + 340 * p} y2={-170 + 340 * p} stroke="#ffc83d" strokeWidth={12} strokeLinecap="round" strokeDasharray="30 18" />
        <line x1={-170} y1={140} x2={170} y2={140} stroke="#ff5a5a" strokeWidth={12} strokeLinecap="round" />
        <Label x={60} y={-40} text="DIAGONAL" size={44} color="#ffc83d" rot={45} />
        <Label x={0} y={105} text="SIDE" size={44} color="#ff8a8a" />
      </g>
      <Vignette /></Frame>;
  }, zoom: 0.04},
  tilt: {C: ({t}) => {
    const p1 = easeOut(clamp((t - 0.3) / 0.7)); const p2 = easeIn(clamp((t - 1.5) / 0.9));
    return <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" />
      <TopView rot={45 * p1} k={1 - 0.88 * p1} fall={p2} />
      <Vignette /></Frame>;
  }, zoom: 0.04},
  others: {C: ({t}) => <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" />
    {[{x: 200, w: 200, h: 200, rx: 12, n: 'SQUARE'}, {x: 540, w: 250, h: 150, rx: 75, n: 'OVAL'}, {x: 880, w: 130, h: 240, rx: 12, n: 'RECTANGLE'}].map((o, i) => (
      <g key={i} transform={`translate(${o.x},950) scale(${pop(fr(t), 0.1 + i * 0.35)})`}>
        <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} rx={o.rx} fill={IRON} stroke={INK} strokeWidth={SW + 3} />
        <Label x={0} y={o.h / 2 + 70} text={o.n} size={o.n === 'RECTANGLE' ? 40 : 50} color="white" />
        {t > 0.4 + i * 0.35 && <path d={`M0,${-o.h / 2 - 40} v-60 M-30,${-o.h / 2 - 70} l30,40 l30,-40`} stroke="#ff5a5a" strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(0,${-120 + 120 + Math.sin(t * 8) * 8})`} />}
      </g>))}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  worker: {C: ({t}) => <Frame><Defs /><Section t={t} lidY={660 + Math.sin(t * 9) * 3} lidRot={Math.sin(t * 9) * 3} mood="worried" /><Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  hit: {C: ({t, d}) => {
    const p = easeIn(clamp(t / (d * 0.75)));
    return <Frame><Defs /><Section t={t} lidY={660 + p * 600} lidRot={p * 20} mood="shock" /><Vignette /></Frame>;
  }, zoom: 0.06},
  circle: {C: ({t}) => <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" /><TopView round /><Vignette /></Frame>, tr: 'leak', zoom: 0.05},
  width: {C: ({t}) => {
    const a = t * 1.4; const ca = Math.cos(a), sa = Math.sin(a), R = 300;
    return <Frame><Defs /><PlainBG c1="#b9c1c9" c2="#5b636c" />
      <g transform="translate(540,1000)">
        <circle r={R} fill={IRON} stroke={INK} strokeWidth={SW + 3} />
        <line x1={-ca * R} y1={-sa * R} x2={ca * R} y2={sa * R} stroke="#ffc83d" strokeWidth={14} strokeLinecap="round" />
        {[-1, 1].map((sg) => <g key={sg}><circle cx={sg * ca * R} cy={sg * sa * R} r={18} fill="#ffc83d" stroke={INK} strokeWidth={5} />
          <line x1={sg * ca * R - sa * 420} y1={sg * sa * R + ca * 420} x2={sg * ca * R + sa * 420} y2={sg * sa * R - ca * 420} stroke="#ff5a5a" strokeWidth={8} strokeLinecap="round" /></g>)}
      </g>
      <Vignette /></Frame>;
  }, zoom: 0.03},
  cant: {C: ({t}) => {
    const p1 = easeOut(clamp((t - 0.3) / 0.7)); const sh = t > 1.1 ? Math.sin(t * 50) * 6 * clamp(1.8 - t, 0, 1) : 0;
    return <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" />
      <TopView round rot={45 * p1} k={1 - 0.88 * p1} shake={sh} />
      <Stamp t={t} at={1.2} x={540} y={770} text="STUCK" color="#E3262B" size={100} />
      <Vignette /></Frame>;
  }, zoom: 0.04},
  term: {C: ({t}) => <Frame><Defs /><PlainBG c1="#b9c1c9" c2="#5b636c" />
    <g transform="translate(540,1050)">
      <circle r={300} fill={IRON} stroke={INK} strokeWidth={SW + 3} />
      {[0, 60, 120].map((a, i) => t > 0.2 + i * 0.25 && <line key={a} x1={-300} y1={0} x2={300} y2={0} stroke={['#ffc83d', '#7fd36b', '#7fc8ff'][i]} strokeWidth={14} strokeLinecap="round" transform={`rotate(${a})`} />)}
      <circle r={16} fill={INK} />
    </g>
    <Vignette /></Frame>, zoom: 0.04},
  roll: {C: ({t}) => {
    const x = 560 + t * 130;
    return <Frame><Defs /><StreetBG t={t} groundY={1650} />
      <g transform={`translate(${x},1460)`}><g transform={`rotate(${t * 80})`}><Disc r={190} /></g></g>
      <Bean x={x - 330} y={1650} s={0.9} t={t} mood="happy" pose="walk" {...HELMET} />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  safe: {C: ({t}) => <Frame><Defs /><Section t={t} lidY={660} mood="smug" />
    <Label x={540} y={610} text="ROUND" size={56} color="white" />
    <Vignette /></Frame>, zoom: 0.06},
  again: {C: ({t}) => <Frame><Defs /><PlainBG c1="#9aa3ad" c2="#4c535c" />
    <g transform="translate(540,900)"><g transform={`rotate(${t * 20})`}><Disc r={380} /></g></g>
    <Bean x={830} y={1890} s={0.8} t={t} mood="smug" pose="idle" {...HELMET} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  next: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#6ec3f5" bottom="#d6f0ff" ground="#8a8f99" hills="#9bc8e0" />
    <rect x={0} y={1180} width={1080} height={70} fill="#555a63" stroke={INK} strokeWidth={SW} />
    <rect x={500} y={1160} width={80} height={110} fill="#14141a" />
    {Array.from({length: 4}, (_, i) => <path key={i} d={`M500,${1175 + i * 25} h${i % 2 ? 40 : 60}`} stroke="#ffc83d" strokeWidth={8} />)}
    <rect x={0} y={1250} width={1080} height={26} fill="#3b3f46" />
    {[140, 940].map((px) => <rect key={px} x={px - 25} y={1276} width={50} height={500} fill="#6e747d" stroke={INK} strokeWidth={SW} />)}
    <Bean x={330} y={1180} s={0.8} t={t} mood="worried" pose="point" hair="short" />
    <Vignette /></Frame>, zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Why are manhole covers round?" to={S('danger')} color="#E3262B" />
      <BigText text="100 KG" sub="MANHOLE COVER" from={0.1} to={S('danger')} y={0.32} size={170} />
      <Icon kind="warn" from={S('danger') + 0.2} to={S('square')} y={0.3} size={220} />
      <Pill text="SQUARE COVER" from={S('square') + 0.1} to={S('diag')} y={0.3} />
      <DrawArrow d="M950,900 Q850,1100 650,1135" from={wordT(tl, 'diagonal', S('diag')) + 0.4} dur={0.5} to={S('tilt')} />
      <Pill text="ON ITS EDGE" from={S('tilt') + 0.1} to={S('others')} y={0.3} />
      <Pill text="ALL CAN FALL IN" from={S('others') + 0.1} to={S('worker')} y={0.3} color="#ff8a8a" />
      <BigText text="100 KG" from={S('hit') + 0.1} to={S('circle')} y={0.3} size={150} color="#ff5a5a" />
      <KineticTitle text="WIDER AT EVERY ANGLE" from={S('cant') + 0.05} to={S('term')} y={0.28} size={88} accent={['wider']} />
      <Pill text="SAME WIDTH" from={S('width') + 0.2} to={S('cant')} y={0.3} />
      <Pill text="CONSTANT WIDTH" from={wordT(tl, 'constant', S('term')) - 0.1} to={S('roll')} y={0.3} />
      <Pill text="ROLLS" from={wordT(tl, 'rolls', S('roll')) - 0.1} to={S('safe')} y={0.3} />
      <Icon kind="check" from={S('safe') + 0.2} to={S('again')} y={0.2} size={200} />
      <StarBurst at={S('safe') + 0.2} y={0.2} r={300} />
      <Pill text="NEXT: BRIDGE GAPS" from={S('next') + 0.1} y={0.3} color="#ffffff" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: 0.12, name: 'pop', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('danger') + 0.2, name: 'pop', vol: 0.45}, {at: S('square') + 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'diagonal', S('diag')), name: 'blip', vol: 0.4});
  out.push({at: S('tilt') + 0.3, name: 'whoosh', vol: 0.4}, {at: S('tilt') + 1.9, name: 'thud', vol: 0.6});
  for (let i = 0; i < 3; i++) out.push({at: S('others') + 0.1 + i * 0.35, name: 'pop', vol: 0.4});
  out.push({at: S('worker') + 0.1, name: 'riser', vol: 0.3});
  out.push({at: S('hit') + 0.1, name: 'whoosh', vol: 0.4}, {at: S('hit') + 0.75 * (shotOf(tl, 'hit').e - S('hit')), name: 'thud', vol: 0.7});
  out.push({at: S('circle') + 0.1, name: 'ding', vol: 0.35});
  for (let k = 0; k < 8; k++) out.push({at: S('width') + 0.2 + k * 0.3, name: 'tick', vol: 0.2});
  out.push({at: S('cant') + 1.2, name: 'stamp', vol: 0.7});
  for (let i = 0; i < 3; i++) out.push({at: S('term') + 0.2 + i * 0.25, name: 'blip', vol: 0.3});
  out.push({at: wordT(tl, 'constant', S('term')) - 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'rolls', S('roll')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('safe') - 0.6, name: 'riser', vol: 0.35}, {at: S('safe') + 0.2, name: 'impact', vol: 0.6}, {at: S('safe') + 0.25, name: 'ding', vol: 0.4});
  out.push({at: S('next') + 0.1, name: 'pop', vol: 0.4});
  return out;
};

export const manholeround: EpisodeModule = {Visual, sfx};
