import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, Plane, SkyBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Burst, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import {useT} from '../engine/text';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const STORM = {c1: '#56668f', c2: '#1a2036'};
const fr = (t: number) => Math.round(t * FPS);
const COPPER = '#d9782e';

const Cloud: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x + Math.sin(t) * 12},${y}) scale(${s})`} fill="#3a3f55" stroke={INK} strokeWidth={6}>
    <ellipse cx={0} cy={0} rx={300} ry={90} /><ellipse cx={-150} cy={-40} rx={150} ry={90} /><ellipse cx={90} cy={-70} rx={190} ry={110} /><ellipse cx={200} cy={-10} rx={130} ry={70} />
  </g>
);

const WIRES = 'M-150,-20 L-150,-240 L150,-240 L150,-20';

const House: React.FC<{x: number; y: number; s?: number; spike?: boolean; cut?: boolean; glow?: number; lit?: boolean}> = ({x, y, s = 1, spike, cut, glow = 0, lit}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-190} y={-270} width={380} height={270} fill="#f3e0c0" stroke={INK} strokeWidth={SW} />
    <path d="M-245,-270 L0,-440 L245,-270 Z" fill="#b5523b" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {!cut && <rect x={-135} y={-200} width={95} height={85} rx={8} fill={lit ? '#ffe27a' : '#9fd3ff'} stroke={INK} strokeWidth={6} />}
    {!cut && <rect x={45} y={-150} width={85} height={150} fill="#7a5233" stroke={INK} strokeWidth={6} />}
    {cut && <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-60,-20 L-60,-250" stroke="#5aa0e0" strokeWidth={22} /><path d="M-60,-20 L-60,-250" stroke={INK} strokeWidth={4} opacity={0.4} />
      <path d={WIRES} stroke="#e8c23c" strokeWidth={10} />
      {glow > 0 && <path d={WIRES} stroke="#ff4b3a" strokeWidth={26} opacity={0.55 * glow} />}
      {glow > 0 && <path d="M-60,-20 L-60,-250" stroke="#ff4b3a" strokeWidth={36} opacity={0.45 * glow} />}
    </g>}
    {spike && <g><line x1={0} y1={-430} x2={0} y2={-580} stroke={INK} strokeWidth={22} strokeLinecap="round" /><line x1={0} y1={-430} x2={0} y2={-580} stroke="#b9c0cc" strokeWidth={12} strokeLinecap="round" /><circle cx={0} cy={-588} r={16} fill="#d7dce5" stroke={INK} strokeWidth={5} /></g>}
  </g>
);

const jag = (x1: number, y1: number, x2: number, y2: number, seed: number, n = 9) =>
  Array.from({length: n + 1}, (_, i) => {
    const u = i / n, amp = i === 0 || i === n ? 0 : 38;
    return [x1 + (x2 - x1) * u + Math.sin(seed * 7.1 + i * 12.9) * amp, y1 + (y2 - y1) * u] as [number, number];
  });

const Bolt: React.FC<{x1: number; y1: number; x2: number; y2: number; at: number; t: number; seed?: number; hold?: number}> = ({x1, y1, x2, y2, at, t, seed = 1, hold = 0.5}) => {
  if (t < at || t > at + hold) return null;
  const pts = jag(x1, y1, x2, y2, seed); const p = clamp((t - at) / 0.14);
  const k = Math.max(2, Math.ceil(p * pts.length));
  const d = pts.slice(0, k).map(([a, b]) => `${a},${b}`).join(' ');
  const fl = Math.sin(t * 80) > -0.4 ? 1 : 0.6;
  return <g opacity={fl} strokeLinejoin="round" strokeLinecap="round" fill="none"><polyline points={d} stroke="#ffd23d" strokeWidth={30} opacity={0.5} /><polyline points={d} stroke="#fffbe0" strokeWidth={11} /></g>;
};

const CAB: [number, number][] = [[0, -575], [0, -440], [215, -290], [215, 0]];
const along = (pts: [number, number][], u: number): [number, number] => {
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); const tot = L.reduce((a, b) => a + b, 0);
  let d = u * tot;
  for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const k = d / L[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= L[i]; }
  return pts[pts.length - 1];
};

const Cable: React.FC<{x: number; y: number; s: number; p?: number; t: number; dotsFrom?: number; pts?: [number, number][]; thick?: number}> = ({x, y, s, p = 1, t, dotsFrom, pts = CAB, thick = 16}) => {
  const d = pts.map(([a, b]) => `${a},${b}`).join(' ');
  return <g transform={`translate(${x},${y}) scale(${s})`}>
    <polyline points={d} fill="none" stroke={INK} strokeWidth={thick + 8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    <polyline points={d} fill="none" stroke={COPPER} strokeWidth={thick} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    {dotsFrom !== undefined && t > dotsFrom && [0, 1, 2, 3, 4].map((i) => { const [a, b] = along(pts, ((t - dotsFrom) * 0.9 + i / 5) % 1); return <circle key={i} cx={a} cy={b} r={thick * 0.75} fill="#ffd23d" stroke={INK} strokeWidth={4} />; })}
  </g>;
};

const GroundStrip: React.FC<{y: number; color?: string}> = ({y, color = '#3f6b3a'}) => <g><rect y={y} width={1080} height={1920 - y} fill={color} /><rect y={y} width={1080} height={14} fill="#00000022" /></g>;

const Soil: React.FC<{y: number}> = ({y}) => <g>
  <rect y={y} width={1080} height={1920 - y} fill="#7a5233" />
  <rect y={y} width={1080} height={26} fill="#4f8a3f" />
  {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={120 + i * 180} cy={y + 150 + (i % 3) * 170} rx={50} ry={16} fill="#5e3f26" />)}
</g>;

const RODX = 215;
const BURY: [number, number][] = [...CAB, [RODX, 560]];

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <Cloud x={540} y={430} s={1.5} t={t} />
    <Bolt x1={900} y1={520} x2={930} y2={1520} at={0.5} t={t} seed={3} hold={0.35} />
    <GroundStrip y={1520} />
    <House x={620} y={1520} s={1.3} spike />
    <Bean x={140} y={1790} s={1.0} t={t} mood="worried" pose="idle" look={0.5} hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, zoom: 0.08},
  tall: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <Cloud x={540} y={430} s={1.5} t={t} />
    <GroundStrip y={1520} />
    <House x={620} y={1520} s={1.3} />
    <Bolt x1={620} y1={500} x2={620} y2={1050} at={0.6} t={t} seed={5} hold={0.8} />
    {t > 0.7 && <Burst at={0} x={0.57} y={0.55} r={220} />}
    <Bean x={140} y={1790} s={1.0} t={t} mood="shock" pose="armsUp" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.07},
  want: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <Cloud x={700} y={430} s={1.4} t={t} />
    <GroundStrip y={1520} />
    <House x={420} y={1520} s={0.95} />
    <Bolt x1={800} y1={500} x2={830} y2={1530} at={0.4} t={t} seed={2} hold={1.4} />
    <g transform={`translate(830,1530) scale(${pop(fr(t), 0.55)})`}><ellipse rx={150} ry={26} fill="#ffd23d" opacity={0.6} /></g>
    <Bean x={130} y={1800} s={1.0} t={t} mood="smug" pose="point" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, zoom: 0.07},
  paths: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <GroundStrip y={1560} />
    <House x={540} y={1560} s={1.6} cut glow={t > 0.3 ? 0.6 + 0.4 * Math.sin(t * 25) : 0} />
    <Bolt x1={540} y1={380} x2={540} y2={1000} at={0.3} t={t} seed={4} hold={0.5} />
    <Bean x={150} y={1820} s={1.1} t={t} mood="scream" pose="armsUp" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  walls: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <GroundStrip y={1560} />
    <House x={540} y={1560} s={1.6} cut glow={0.6 + 0.4 * Math.sin(t * 25)} />
    {[0, 1, 2, 3, 4, 5].map((i) => { const k = (t * 2.2 + i * 0.17) % 1; return <circle key={i} cx={300 + i * 95} cy={1480 - k * 380} r={10 + (1 - k) * 8} fill="#ffd23d" opacity={1 - k} />; })}
    <Bean x={930} y={1820} s={1.1} t={t} mood="worried" pose="facepalm" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" flip />
    <Vignette /></Frame>, zoom: 0.08},
  spike: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <Cloud x={700} y={400} s={1.4} t={t} />
    <GroundStrip y={1520} />
    <House x={690} y={1520} s={1.3} spike />
    <Bolt x1={690} y1={460} x2={690} y2={1520 - 590 * 1.3} at={0.6} t={t} seed={6} hold={0.9} />
    {t > 0.7 && <Burst at={0} x={0.64} y={0.4} r={200} />}
    <Bean x={130} y={1790} s={1.0} t={t} mood="smug" pose="point" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  cable: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <GroundStrip y={1520} />
    <House x={600} y={1520} s={1.3} spike />
    <Cable x={600} y={1520} s={1.3} p={easeOut(clamp(t / 0.9))} t={t} dotsFrom={1.0} />
    <Bean x={130} y={1790} s={1.0} t={t} mood="happy" pose="point" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, zoom: 0.06},
  resist: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <GroundStrip y={1520} />
    <House x={600} y={1520} s={1.3} spike />
    <Cable x={600} y={1520} s={1.3} t={t} dotsFrom={0} thick={22} />
    <Bean x={130} y={1790} s={1.0} t={t} mood="smug" pose="idle" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, zoom: 0.07},
  reopen: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3b4a78" c2="#141a2e" rays t={t} />
    <Bean x={540} y={1850} s={2.1} t={t} mood="worried" pose="shrug" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" look={0.4} />
    <Label x={880} y={1150} text="?" size={260} color="#ffc83d" rot={12} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  ground: {C: ({t}) => <Frame><Defs /><PlainBG c1="#4a5a86" c2="#232a45" />
    <Soil y={1060} />
    <House x={400} y={1060} s={0.65} spike />
    <Cable x={400} y={1060} s={0.65} t={t} pts={BURY} dotsFrom={0.2} />
    <g transform={`translate(400,1060) scale(0.65)`}><rect x={RODX - 16} y={540} width={32} height={420 * easeOut(clamp(t / 0.7))} rx={8} fill="#c5cbd6" stroke={INK} strokeWidth={SW} /></g>
    <Bean x={880} y={1040} s={0.95} t={t} mood="happy" pose="point" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" flip />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.05},
  spread: {C: ({t}) => <Frame><Defs /><PlainBG c1="#4a5a86" c2="#232a45" />
    <Soil y={1060} />
    <House x={400} y={1060} s={0.65} spike lit />
    <Cable x={400} y={1060} s={0.65} t={t} pts={BURY} dotsFrom={0} />
    <g transform={`translate(400,1060) scale(0.65)`}><rect x={RODX - 16} y={540} width={32} height={420} rx={8} fill="#c5cbd6" stroke={INK} strokeWidth={SW} /></g>
    {[0, 1, 2].map((i) => { const k = (t * 0.8 + i / 3) % 1; return <ellipse key={i} cx={540} cy={1630} rx={40 + k * 420} ry={20 + k * 180} fill="none" stroke="#ffd23d" strokeWidth={10} opacity={1 - k} />; })}
    <Bean x={880} y={1040} s={0.95} t={t} mood="happy" pose="wave" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" flip />
    <Vignette /></Frame>, zoom: 0.06},
  answer: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#56b4f0" bottom="#c9ecff" horizon={1520} ground="#6fbf4a" hills="#8ccf5a" />
    <House x={650} y={1560} s={1.25} spike />
    <Cable x={650} y={1560} s={1.25} t={t} dotsFrom={0} />
    <Bean x={230} y={1800} s={1.5} t={t} mood="smug" pose="idle" hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG {...STORM} />
    <Cloud x={540} y={430} s={1.4} t={t} />
    <Bolt x1={620} y1={520} x2={640} y2={1000} at={0.5} t={t} seed={8} hold={0.5} />
    <Plane x={540 + Math.sin(t * 2) * 30} y={1080} s={0.85} rot={-6} />
    <Bean x={200} y={1800} s={1.1} t={t} mood="worried" pose="idle" look={0.6} hair="cap" hairColor="#8a5a2b" body="#3f8f4a" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const W = (w: string, after = 0) => wordT(tl, w, after);
  const T = useT();
  const f = useCurrentFrame();
  const noAt = W('no', S('answer'));
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Does the spike attract lightning?" to={S('tall')} color="#1d1d22" />
      <BigText text="30,000 AMPS" from={W('thirty') - 0.05} to={S('want')} y={0.3} size={120} />
      <Pill text="IT WANTS THE GROUND" from={S('want') + 1.0} to={S('paths')} y={0.3} size={50} color="#ffffff" />
      <Pill text="ANY PATH" from={S('paths') + 0.4} to={S('spike')} y={0.3} color="#ff9b8a" />
      <Pill text="AIR TERMINAL" from={W('terminal', S('spike')) - 0.3} to={S('cable')} x={0.3} y={0.3} size={46} />
      <Pill text="COPPER CABLE" from={W('copper', S('cable')) - 0.05} to={S('resist')} y={0.3} size={50} />
      <KineticTitle text="EASY ROAD" from={S('resist') + 0.1} to={S('reopen')} y={0.3} size={120} accent={['road', 'रास्ता']} />
      <KineticTitle text="NOT THE WHOLE TRICK" from={S('reopen') + 0.05} to={S('ground')} y={0.3} size={100} accent={['trick', 'ट्रिक']} />
      <Pill text="GROUND ROD" from={W('ground', S('ground')) - 0.2} to={S('spread')} y={0.27} size={52} />
      <div style={{position: 'absolute', left: '50%', top: '27%', transform: 'translate(-50%,-50%)', fontFamily: FONT, fontWeight: 900, fontSize: 210, color: '#fff', WebkitTextStroke: '10px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap', opacity: f / FPS >= noAt - 0.05 && f / FPS < S('next') ? 1 : 0}}>
        <Annotate kind="circle" from={noAt + 0.1} dur={0.6} color="#E3262B"><span>{T('NO')}</span></Annotate>
      </div>
      <StarBurst at={noAt + 0.05} y={0.27} r={380} />
      <Pill text="SAFE ROAD DOWN" from={W('safe', S('answer')) - 0.1} to={S('next')} y={0.39} size={50} />
      <DrawArrow d="M 930 760 C 990 940 990 1200 930 1420" from={W('safe', S('answer'))} dur={0.7} to={S('next')} />
      <KineticTitle text="WHY NOT PLANES?" from={S('next') + 0.1} y={0.3} size={110} accent={['planes', 'प्लेन']} />
    </AbsoluteFill>
  );
};


const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const W = (w: string, after = 0) => wordT(tl, w, after);
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}, {at: S('hook') + 0.5, name: 'thud', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('tall') + 0.6, name: 'impact', vol: 0.6}, {at: W('thirty') - 0.05, name: 'pop', vol: 0.5});
  out.push({at: S('want') + 0.4, name: 'thud', vol: 0.5}, {at: S('want') + 1.0, name: 'pop', vol: 0.45});
  out.push({at: S('paths') + 0.3, name: 'impact', vol: 0.55}, {at: S('paths') + 0.4, name: 'pop', vol: 0.45});
  out.push({at: S('spike') + 0.6, name: 'impact', vol: 0.6}, {at: W('terminal', S('spike')) - 0.3, name: 'pop', vol: 0.5});
  for (let k = 0; k < 6; k++) out.push({at: S('cable') + 0.1 + k * 0.15, name: 'tick', vol: 0.3});
  out.push({at: W('copper', S('cable')) - 0.05, name: 'pop', vol: 0.5}, {at: S('resist') + 0.1, name: 'blip', vol: 0.45});
  out.push({at: S('reopen') + 0.05, name: 'riser', vol: 0.35}, {at: S('reopen') + 0.3, name: 'blip', vol: 0.4});
  out.push({at: S('ground') + 0.1, name: 'thud', vol: 0.5}, {at: W('ground', S('ground')) - 0.2, name: 'pop', vol: 0.5});
  for (let k = 0; k < 4; k++) out.push({at: S('spread') + 0.2 + k * 0.4, name: 'blip', vol: 0.25});
  out.push({at: W('no', S('answer')), name: 'stamp', vol: 0.65}, {at: W('safe', S('answer')) - 0.1, name: 'pop', vol: 0.5}, {at: S('answer') + 0.05, name: 'ding', vol: 0.35});
  out.push({at: S('next') + 0.5, name: 'impact', vol: 0.45}, {at: S('next') + 0.1, name: 'pop', vol: 0.45});
  return out;
};

export const lightningrod: EpisodeModule = {Visual, sfx};
