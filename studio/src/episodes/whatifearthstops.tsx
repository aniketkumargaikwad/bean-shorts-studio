import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Sfx, Timeline, clamp, easeIn, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const DAY = {top: '#5db7f2', bottom: '#d6f1ff', ground: '#8ccf5a', hills: '#6fbf4a'};
const STORM = {top: '#6b7a99', bottom: '#c9d3e6', ground: '#7fb05a', hills: '#5e8f48'};
const SHIRT = '#e8573d';

/** Little globe with drifting continents. */
const Globe: React.FC<{x: number; y: number; r: number; t: number; id: string; spin?: number}> = ({x, y, r, t, id, spin = 1}) => {
  const off = ((t * 90 * spin) % 700);
  const blobs = [[-300, -80, 160, 110], [-60, 90, 120, 90], [180, -120, 190, 100], [400, 60, 140, 120]];
  return <g>
    <clipPath id={id}><circle cx={x} cy={y} r={r} /></clipPath>
    <circle cx={x} cy={y} r={r} fill="#3b9bea" />
    <g clipPath={`url(#${id})`}>
      {[-1, 0, 1].map((k) => <g key={k} transform={`translate(${x - 350 + off + k * 700},${y})`}>
        {blobs.map(([bx, by, rx, ry], i) => <ellipse key={i} cx={bx * (r / 330)} cy={by * (r / 330)} rx={rx * (r / 330)} ry={ry * (r / 330)} fill="#5fbf4f" stroke="#2f7d35" strokeWidth={5} />)}
      </g>)}
      <line x1={x - r} y1={y} x2={x + r} y2={y} stroke="#ffc83d" strokeWidth={8} strokeDasharray="22 14" />
      <ellipse cx={x - r * 0.35} cy={y - r * 0.4} rx={r * 0.35} ry={r * 0.2} fill="white" opacity={0.25} />
    </g>
    <circle cx={x} cy={y} r={r} fill="none" stroke={INK} strokeWidth={SW + 3} />
  </g>;
};

const House: React.FC<{x: number; y: number; s?: number; bolt?: boolean}> = ({x, y, s = 1, bolt}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-100} y={-140} width={200} height={140} fill="#f5e1c0" stroke={INK} strokeWidth={SW} />
    <path d="M-125,-140 L0,-240 L125,-140 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-25} y={-80} width={50} height={80} fill="#7a5233" stroke={INK} strokeWidth={5} />
    {bolt && <g><rect x={-120} y={-12} width={240} height={26} rx={6} fill="#777" stroke={INK} strokeWidth={5} />{[-90, -30, 30, 90].map((b) => <circle key={b} cx={b} cy={1} r={8} fill="#ccc" stroke={INK} strokeWidth={3} />)}</g>}
  </g>
);

const Tree: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}><rect x={-14} y={-130} width={28} height={130} fill="#7a5233" stroke={INK} strokeWidth={5} /><circle cx={0} cy={-170} r={78} fill="#3f9a45" stroke={INK} strokeWidth={SW} /></g>
);

/** Scenery that scrolls left at `v` px/s (the ground racing east under Bean). */
const Scroll: React.FC<{t: number; v: number; y?: number}> = ({t, v, y = 1380}) => {
  const W = 1500;
  const items = [[150, 'h'], [620, 't'], [1000, 't'], [1330, 'h']] as const;
  return <g>{items.map(([ix, k], i) => {
    const x = ((ix - t * v) % W + W) % W - 200;
    return k === 'h' ? <House key={i} x={x} y={y} s={0.8} /> : <Tree key={i} x={x} y={y} s={0.9} />;
  })}</g>;
};

const Lines: React.FC<{t: number; v: number; y0: number; n?: number; op?: number}> = ({t, v, y0, n = 8, op = 0.7}) => (
  <g>{Array.from({length: n}, (_, i) => {
    const x = ((i * 211 + t * v) % 1500) - 200;
    return <line key={i} x1={x} y1={y0 + i * 62} x2={x + 220} y2={y0 + i * 62} stroke="white" strokeWidth={8} strokeLinecap="round" opacity={op} />;
  })}</g>
);

const Stamp: React.FC<{t: number; at: number; x: number; y: number; text: string; size?: number}> = ({t, at, x, y, text, size = 140}) => {
  if (t < at) return null;
  const p = clamp((t - at) / 0.15); const s = 2.4 - 1.4 * easeOut(p); const w = text.length * size * 0.68 + 80;
  return <g transform={`translate(${x},${y}) rotate(-8) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <rect x={-w / 2} y={-size * 0.75} width={w} height={size * 1.4} rx={20} fill="white" fillOpacity={0.9} stroke="#E3262B" strokeWidth={14} />
    <Label x={0} y={size * 0.38} text={text} size={size} color="#E3262B" />
  </g>;
};

const Phone: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${r})`}><rect x={-30} y={-55} width={60} height={110} rx={12} fill="#2d3340" stroke={INK} strokeWidth={5} /><rect x={-22} y={-44} width={44} height={80} rx={6} fill="#7fd0ff" /></g>
);
const Chair: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${r})`} stroke={INK} strokeWidth={6} strokeLinecap="round" fill="#b9824e"><rect x={-45} y={-5} width={90} height={22} rx={5} /><rect x={-45} y={-80} width={18} height={80} /><line x1={-35} y1={17} x2={-35} y2={70} /><line x1={35} y1={17} x2={35} y2={70} /></g>
);
const Shoe: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${r})`}><path d="M-45,20 L-45,-20 L0,-20 L10,0 L50,10 L50,20 Z" fill="#fff" stroke={INK} strokeWidth={6} strokeLinejoin="round" /></g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} {...DAY} sun={false} />
    <Globe x={540} y={740} r={290} t={t} id="g1" />
    <Bean x={540} y={1760} s={1.5} t={t} mood="smug" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, zoom: 0.06},
  relax: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 6} {...DAY} sun={false} />
    <Scroll t={t} v={420} y={1330} />
    <Lines t={t} v={-1400} y0={1450} n={5} op={0.45} />
    <Bean x={540} y={1700} s={1.4} t={t} mood="smug" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  speed: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 14} {...DAY} sun={false} />
    <Scroll t={t} v={900} y={1330} />
    <Lines t={t} v={-2400} y0={1450} n={5} op={0.7} />
    <Bean x={540} y={1700} s={1.4} t={t} mood="happy" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, zoom: 0.05},
  brakes: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 0} {...DAY} sun={false} />
    <Scroll t={0} v={0} y={1330} />
    <Bean x={540 - t * 20} y={1700} s={1.4} t={t} mood="shock" pose="armsUp" body={SHIRT} hair="spiky" />
    <Stamp t={t} at={0.08} x={540} y={640} text="STOP!" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  stops: {C: ({t}) => {
    const p = easeIn(clamp(t / 1.2)); const bx = 540 + p * 700;
    return <Frame><Defs /><SkyBG t={0} {...DAY} sun={false} />
      <Scroll t={0} v={0} y={1330} />
      <Lines t={t} v={3000} y0={1000} n={8} op={0.55 * p} />
      <g transform={`rotate(${p * 70},${bx},1450)`}><Bean x={bx} y={1700 - p * 120} s={1.4} t={t} mood="scream" pose="armsUp" body={SHIRT} hair="spiky" /></g>
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  fly: {C: ({t}) => {
    const mv = (x0: number, y0: number, sp: number, k: number) => ({x: x0 + clamp(t * sp, 0, 1700), y: y0 - Math.sin(t * 2 + k) * 30 - t * 20});
    const a = mv(-250, 1250, 800, 0), b = mv(-500, 1100, 750, 1), c = mv(-750, 1380, 900, 2), d = mv(-1000, 1000, 800, 3);
    return <Frame><Defs /><SkyBG t={0} {...DAY} sun={false} />
      <House x={820} y={1500} s={1} bolt />
      <Lines t={t} v={3000} y0={880} n={10} op={0.6} />
      <Phone x={a.x} y={a.y} r={t * 300} /><Chair x={b.x} y={b.y} r={t * -200} /><Shoe x={c.x} y={c.y} r={t * 250} /><Phone x={d.x} y={d.y} r={t * -350} />
      <Bean x={330} y={1760} s={1.2} t={t} mood="worried" pose="shrug" body={SHIRT} hair="spiky" />
      <Vignette /></Frame>;
  }, zoom: 0.05},
  air: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 4} {...DAY} sun={false} />
    <Scroll t={0} v={0} y={1330} />
    {Array.from({length: 18}, (_, i) => <circle key={i} cx={((i * 163 + t * 1800) % 1300) - 100} cy={900 + (i * 97) % 600} r={9} fill="white" opacity={0.8} />)}
    <Bean x={470} y={1700} s={1.4} t={t} mood="worried" pose="idle" body={SHIRT} hair="spiky" look={1} />
    <Vignette /></Frame>, zoom: 0.05},
  wind: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 30} {...STORM} sun={false} clouds />
    <Scroll t={0} v={0} y={1330} />
    <Lines t={t} v={5200} y0={820} n={14} op={0.85} />
    <g transform={`rotate(${-18 + Math.sin(t * 25) * 3},500,1650)`}><Bean x={500} y={1700} s={1.4} t={t} mood="scream" pose="armsUp" body={SHIRT} hair="spiky" /></g>
    <Vignette /></Frame>, tr: 'cut', zoom: 0.07},
  sea: {C: ({t}) => {
    const wx = -1200 + clamp(t / 1.6) * 1700;
    const path = `M${wx - 1200},1920 L${wx - 1200},1250 ` + Array.from({length: 13}, (_, i) => `Q${wx - 1200 + i * 100 + 50},${1250 - 70 - Math.sin(t * 6 + i) * 20} ${wx - 1200 + (i + 1) * 100},1250`).join(' ') + ` L${wx},1080 Q${wx + 70},1080 ${wx + 60},1180 L${wx + 40},1920 Z`;
    return <Frame><Defs /><SkyBG t={t} {...STORM} sun={false} />
      <House x={300} y={1420} s={0.9} /><House x={820} y={1420} s={0.9} />
      <Bean x={540} y={1480} s={0.9} t={t} mood="scream" pose="armsUp" body={SHIRT} hair="spiky" />
      <path d={path} fill="#2a86d8" stroke={INK} strokeWidth={SW} strokeLinejoin="round" opacity={0.95} />
      <Vignette /></Frame>;
  }, zoom: 0.05},
  good: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Bean x={540} y={2200} s={2.2} t={t} mood="smug" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  heavy: {C: ({t}) => <Frame><Defs /><PlainBG c1="#1a2a55" c2="#0b1230" rays t={t} />
    <Globe x={540} y={1050} r={300} t={t} id="g2" spin={0.15} />
    <Bean x={300} y={1850} s={1.0} t={t} mood="smug" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  twist: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 14} {...DAY} sun={false} />
    <Scroll t={t} v={900} y={1330} />
    <Lines t={t} v={-2400} y0={1450} n={5} op={0.7} />
    <Bean x={540} y={1700} s={1.4} t={t} mood="smug" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  calm: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 14} {...DAY} sun={false} />
    <Scroll t={t} v={900} y={1330} />
    <Bean x={540} y={1700} s={1.4} t={t} mood="happy" pose="wave" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, zoom: 0.04},
  all: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 14} {...DAY} sun={false} />
    <Scroll t={t} v={900} y={1330} />
    {Array.from({length: 10}, (_, i) => <circle key={i} cx={(((i * 163 - t * 900) % 1300) + 1300) % 1300 - 100} cy={1000 + (i * 97) % 400} r={8} fill="white" opacity={0.8} />)}
    <path d={`M0,1520 ${Array.from({length: 11}, (_, i) => `Q${i * 100 + 50},${1490 + Math.sin(t * 3 + i) * 14} ${(i + 1) * 100},1520`).join(' ')} L1080,1920 L0,1920 Z`} fill="#2a86d8" opacity={0.9} />
    <Bean x={540} y={1700} s={1.3} t={t} mood="sleep" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, zoom: 0.05},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <g transform={`rotate(${-35 + Math.sin(t * 8) * 4},270,1300)`}><Bean x={270} y={1450} s={0.95} t={t} mood="scream" pose="armsUp" body={SHIRT} hair="spiky" /></g>
    <Bean x={800} y={1450} s={0.95} t={t} mood="happy" pose="idle" body={SHIRT} hair="spiky" />
    <Label x={270} y={1620} text="STOP" size={80} color="#E3262B" /><Label x={800} y={1620} text="NORMAL" size={80} color="#2f8f4a" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.05},
  dont: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Bean x={540} y={1900} s={1.8} t={t} mood="smug" pose="idle" body={SHIRT} hair="spiky" />
    <Vignette /></Frame>, zoom: 0.08},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#23305e" c2="#080c1c" rays t={t} />
    {Array.from({length: 24}, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={160 + (i * 331) % 1000} r={3 + (i % 3)} fill="white" opacity={0.5 + 0.4 * Math.sin(t * 3 + i)} />)}
    <g transform={`translate(540,840) scale(${0.78 + 0.03 * Math.sin(t * 2)})`}>
      <circle r={250} fill="#e6e1d0" stroke={INK} strokeWidth={SW + 3} />
      {[[-90, -80, 55], [80, 20, 40], [-40, 100, 35], [110, -110, 28]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#c4bfae" stroke="#9c9786" strokeWidth={5} />)}
    </g>
    <Bean x={540} y={1800} s={1.1} t={t} mood="worried" pose="point" body={SHIRT} hair="spiky" look={0} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="What if Earth stopped spinning for 1 second?" to={S('relax')} color="#1d1d22" />
      <Pill text="EQUATOR" from={S('relax') + 0.4} to={S('speed')} y={0.3} color="#ffffff" />
      <BigText text="1,670 KM/H" from={wordT(tl, 'seventy', S('speed')) - 0.3} to={S('brakes')} y={0.3} size={140} />
      <DrawArrow d="M180,800 L880,800" from={S('speed') + 0.2} dur={0.7} to={S('brakes')} />
      <Burst at={S('brakes')} y={0.4} r={300} />
      <Pill text="NOT BOLTED DOWN" from={S('fly') + 0.1} to={S('air')} y={0.3} size={50} />
      <Pill text="THE AIR" from={S('air') + 0.1} to={S('wind')} y={0.3} color="#ffffff" />
      <Pill text="SUPERSONIC WIND" from={wordT(tl, 'supersonic', S('wind')) - 0.1} to={S('sea')} y={0.3} size={52} />
      <Icon kind="warn" from={S('sea') + 0.1} to={S('good')} y={0.3} size={230} />
      <Icon kind="check" from={S('good') + 0.1} to={S('heavy')} y={0.3} size={230} label="CAN'T HAPPEN" />
      <BigText text="2 MS" sub="SLOWER PER CENTURY" from={wordT(tl, 'milliseconds', S('heavy')) - 0.3} to={S('twist')} y={0.3} size={150} />
      <KineticTitle text="YOU'RE ALREADY MOVING" from={S('twist') + 0.25} to={S('calm')} y={0.3} size={100} accent={['already']} />
      <StarBurst at={S('twist')} y={0.3} r={380} />
      <Pill text="GROUND + AIR + YOU" from={S('all') + 0.2} to={S('end')} y={0.3} size={50} />
      <KineticTitle text="WHAT IF THE MOON VANISHED?" from={S('next') + 0.1} y={0.3} size={92} accent={['moon']} mode="pop" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('speed') + 0.1, name: 'riser', vol: 0.3}, {at: wordT(tl, 'seventy', S('speed')), name: 'stamp', vol: 0.5});
  out.push({at: S('brakes') + 0.08, name: 'stamp', vol: 0.7}, {at: S('brakes') + 0.08, name: 'impact', vol: 0.5});
  out.push({at: S('fly') + 0.1, name: 'pop', vol: 0.45}, {at: S('air') + 0.1, name: 'pop', vol: 0.4});
  out.push({at: wordT(tl, 'supersonic', S('wind')), name: 'riser', vol: 0.4});
  out.push({at: S('sea') + 0.1, name: 'pop', vol: 0.45}, {at: S('sea') + 1.6, name: 'thud', vol: 0.6});
  out.push({at: S('good') + 0.1, name: 'ding', vol: 0.45}, {at: wordT(tl, 'milliseconds', S('heavy')), name: 'pop', vol: 0.45});
  out.push({at: S('twist') + 0.05, name: 'impact', vol: 0.5}, {at: S('twist') + 0.3, name: 'pop', vol: 0.4});
  out.push({at: S('all') + 0.2, name: 'pop', vol: 0.4}, {at: S('dont'), name: 'ding', vol: 0.4});
  out.push({at: S('next') + 0.1, name: 'pop', vol: 0.45});
  return out;
};

export const whatifearthstops: EpisodeModule = {Visual, sfx};
