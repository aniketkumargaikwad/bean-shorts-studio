import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Burst, Icon, Pill, BigText} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const YEL = '#ffc83d';
const STEEL = '#8c96a3';
const BEANBODY = {body: '#e8742c', hair: 'cap' as const, hairColor: '#1d1d22'};

/* ---- front section of a wheelset: wheels are cones, flange on the inboard side ---- */
const X0 = -360, X1 = -230, R0 = 120, R1 = 175, RF = 205, RAIL = -295, RAILW = 80, RAILTOP = 148;
const wheelPath = (m: number, sh: number) => {
  const a = (x: number) => m * x + sh;
  return `M${a(X0)},${-R0} L${a(X1)},${-R1} L${a(X1)},${-RF} L${a(X1 + 30)},${-RF} L${a(X1 + 30)},${RF} L${a(X1)},${RF} L${a(X1)},${R1} L${a(X0)},${R0} Z`;
};
const radiusAt = (m: number, sh: number) => {
  const outer = m * X0 + sh; // outer edge x
  const frac = clamp(Math.abs(m * RAIL - outer) / (X1 - X0));
  return R0 + (R1 - R0) * frac;
};
const Section: React.FC<{x?: number; y?: number; s?: number; sh: number; glowWheels?: boolean; glowFlange?: boolean; radii?: boolean; spark?: number}> = ({sh, glowWheels, glowFlange, radii, spark}) => {
  const x = 540, y = 900, s = 1.05;
  const rL = radiusAt(1, sh), rR = radiusAt(-1, sh);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* ground + rails */}
      <rect x={-540} y={RAILTOP + 36} width={1080} height={400} fill="#6b5a46" stroke={INK} strokeWidth={SW} />
      {[RAIL, -RAIL].map((rx) => (
        <g key={rx}>
          <rect x={rx - 18} y={RAILTOP + 36} width={36} height={60} fill="#555d68" stroke={INK} strokeWidth={5} />
          <rect x={rx - RAILW / 2} y={RAILTOP} width={RAILW} height={40} rx={8} fill={STEEL} stroke={INK} strokeWidth={6} />
        </g>
      ))}
      {/* axle */}
      <rect x={-430 + sh} y={-26} width={860} height={52} rx={12} fill="#6c7480" stroke={INK} strokeWidth={SW} />
      {[1, -1].map((m) => (
        <g key={m}>
          <path d={wheelPath(m, sh)} fill="#aab3bf" stroke={glowWheels ? YEL : INK} strokeWidth={glowWheels ? 12 : SW} strokeLinejoin="round" />
          <path d={`M${m * X0 + sh},${-R0} L${m * X1 + sh},${-R1} L${m * X1 + sh},${R1} L${m * X0 + sh},${R0} Z`} fill="#c9d0d9" opacity={0.55} />
          {glowFlange && <path d={`M${m * X1 + sh},${-RF} L${m * (X1 + 30) + sh},${-RF} L${m * (X1 + 30) + sh},${RF} L${m * X1 + sh},${RF} Z`} fill={YEL} opacity={0.85} stroke={INK} strokeWidth={5} />}
        </g>
      ))}
      {radii && [[RAIL, rL], [-RAIL, rR]].map(([cx, r], i) => (
        <g key={i}>
          <line x1={cx + (i ? 0 : 0)} y1={0} x2={cx} y2={r} stroke={YEL} strokeWidth={10} strokeDasharray="14 10" />
          <circle cx={cx} cy={r} r={14} fill={YEL} stroke={INK} strokeWidth={5} />
        </g>
      ))}
      {spark !== undefined && <g transform={`translate(${RAIL + RAILW / 2 + 4},${-RF + 30})`}>{[0, 1, 2, 3].map((i) => {
        const k = (spark * 3 + i * 0.25) % 1;
        return <path key={i} d="M0,0 l26,-14 l-8,16 l22,2 l-26,14 z" fill="#ffd23d" stroke={INK} strokeWidth={3} opacity={1 - k} transform={`translate(${-k * 60},${k * 40 + i * 20}) rotate(${i * 90})`} />;
      })}</g>}
    </g>
  );
};

/* ---- top view of a curve with a wheelset ---- */
const bez = (p: number[][], u: number) => {
  const m = 1 - u;
  return [0, 1].map((k) => m * m * m * p[0][k] + 3 * m * m * u * p[1][k] + 3 * m * u * u * p[2][k] + u * u * u * p[3][k]);
};
const bezD = (p: number[][], u: number) => {
  const m = 1 - u;
  return [0, 1].map((k) => 3 * m * m * (p[1][k] - p[0][k]) + 6 * m * u * (p[2][k] - p[1][k]) + 3 * u * u * (p[3][k] - p[2][k]));
};
const OUT = [[230, 1750], [230, 1250], [330, 1020], [900, 900]];
const INN = [[430, 1750], [430, 1380], [480, 1220], [900, 1090]];
const TopView: React.FC<{u: number; label?: boolean}> = ({u, label}) => {
  const pa = bez(OUT, u), pb = bez(INN, u);
  const da = bezD(OUT, u), db = bezD(INN, u);
  const ang = (v: number[]) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  const path = (p: number[][]) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;
  return (
    <g>
      {Array.from({length: 16}, (_, i) => { const uu = i / 15; const a = bez(OUT, uu), b = bez(INN, uu); const dx = b[0] - a[0], dy = b[1] - a[1]; return <line key={i} x1={a[0] - dx * 0.18} y1={a[1] - dy * 0.18} x2={b[0] + dx * 0.18} y2={b[1] + dy * 0.18} stroke="#6b4a2b" strokeWidth={18} strokeLinecap="round" />; })}
      <path d={path(OUT)} fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" />
      <path d={path(INN)} fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" />
      <path d={path(OUT)} fill="none" stroke={STEEL} strokeWidth={12} strokeLinecap="round" />
      <path d={path(INN)} fill="none" stroke={STEEL} strokeWidth={12} strokeLinecap="round" />
      <line x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} stroke="#4a525c" strokeWidth={20} strokeLinecap="round" />
      <g transform={`translate(${pa[0]},${pa[1]}) rotate(${ang(da)})`}><rect x={-110} y={-28} width={220} height={56} rx={14} fill="#e4e9ef" stroke={INK} strokeWidth={SW} /></g>
      <g transform={`translate(${pb[0]},${pb[1]}) rotate(${ang(db)})`}><rect x={-66} y={-28} width={132} height={56} rx={14} fill="#e4e9ef" stroke={INK} strokeWidth={SW} /></g>
      {label && <>
        <Label x={pa[0] - 150} y={pa[1] - 70} text="OUTER" size={54} color="#fff" />
        <Label x={pb[0] + 110} y={pb[1] + 90} text="INNER" size={54} color="#fff" />
      </>}
    </g>
  );
};

const Gate: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const t = useCurrentFrame() / FPS;
  return t >= from && t < to ? <>{children}</> : null;
};

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><SkyBG t={t} />
    <rect x={0} y={1290} width={1080} height={60} fill="#555d68" stroke={INK} strokeWidth={SW} />
    <Train x={560 + t * 20} y={1280} s={0.82} />
    <Bean x={300} y={1830} s={1.3} t={t} mood="worried" pose="point" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.08},
  flange: {C: ({t}) => <Frame><Defs /><PlainBG c1="#dfeaf5" c2="#8fa8c2" />
    <Section x={540} y={1050} sh={Math.sin(t * 5) * 8 - 6} glowFlange />
    <Bean x={880} y={1830} s={0.85} flip t={t} mood="smug" pose="shrug" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.05},
  cone: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <Section x={540} y={1050} sh={0} glowWheels />
    <Bean x={880} y={1830} s={0.85} flip t={t} mood="shock" pose="armsUp" {...BEANBODY} />
    <Vignette /></Frame>, tr: 'leak', zoom: 0.06},
  taper: {C: ({t}) => <Frame><Defs /><PlainBG c1="#dfeaf5" c2="#8fa8c2" />
    <Section x={540} y={1050} sh={0} glowWheels />
    <g transform="translate(250,700)"><line x1={0} y1={0} x2={150} y2={-20} stroke={YEL} strokeWidth={8} strokeDasharray="12 8" opacity={clamp(t / 0.4)} /></g>
    <Bean x={880} y={1830} s={0.85} t={t} mood="neutral" pose="point" {...BEANBODY} flip />
    <Vignette /></Frame>, zoom: 0.07},
  drift: {C: ({t}) => <Frame><Defs /><PlainBG c1="#dfeaf5" c2="#8fa8c2" />
    <Section x={540} y={1050} sh={-18 * easeOut(clamp(t / 0.9))} radii />
    <Bean x={880} y={1830} s={0.85} flip t={t} mood="worried" pose="idle" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.05},
  back: {C: ({t}) => <Frame><Defs /><PlainBG c1="#e4f7e1" c2="#8fcf8a" />
    <Section x={540} y={1050} sh={-18 * (1 - easeOut(clamp(t / 1.5)))} radii />
    <Bean x={880} y={1830} s={0.85} flip t={t} mood="happy" pose="wave" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.05},
  curve: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t} ground="#8ccf5a" horizon={620} hills="#6fbf4a" />
    <rect x={0} y={620} width={1080} height={1300} fill="#8ccf5a" />
    <TopView u={0.25 + 0.4 * clamp(t / d)} label />
    <Vignette /></Frame>, zoom: 0.04},
  nodiff: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1c2" c2="#f0b45e" />
    <Section x={540} y={1100} sh={0} />
    <Bean x={880} y={1830} s={0.85} flip t={t} mood="smug" pose="shrug" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.05},
  steer: {C: ({t, d}) => <Frame><Defs /><SkyBG t={t} ground="#8ccf5a" horizon={620} hills="#6fbf4a" />
    <rect x={0} y={620} width={1080} height={1300} fill="#8ccf5a" />
    <TopView u={0.2 + 0.65 * clamp(t / d)} />
    <Bean x={930} y={1850} s={0.7} t={t} mood="happy" pose="wave" {...BEANBODY} flip />
    <Vignette /></Frame>, zoom: 0.04},
  backup: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe0d6" c2="#e8826a" />
    <Section x={540} y={1050} sh={-26} glowFlange spark={t} />
    <Bean x={880} y={1830} s={0.85} flip t={t} mood="worried" pose="idle" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.05},
  end: {C: ({t}) => <Frame><Defs /><SkyBG t={t} />
    <rect x={0} y={1290} width={1080} height={60} fill="#555d68" stroke={INK} strokeWidth={SW} />
    <Train x={560 + t * 20} y={1280} s={0.82} />
    <Bean x={300} y={1830} s={1.3} t={t} mood="smug" pose="idle" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.07},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9a8" c2="#f08a3c" rays t={t} />
    <Bean x={540} y={1750} s={1.5} t={t} mood="happy" pose="wave" {...BEANBODY} />
    <Vignette /></Frame>, zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const tLeft = wordT(tl, 'left', S('drift')), tFat = wordT(tl, 'fatter', S('back'));
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <KineticTitle text="WHY DON'T TRAINS SLIDE OFF?" from={0.05} to={S('flange')} y={0.3} size={92} accent={['SLIDE']} />
      <Pill text="FLANGE = BACKUP" from={S('flange') + 0.1} to={S('cone')} y={0.3} />
      <DrawArrow d="M330,640 Q240,650 262,720" from={S('flange') + 0.5} dur={0.5} to={S('cone')} />
      <Pill text="CONE" from={wordT(tl, 'cone', S('cone')) - 0.1} to={S('taper')} y={0.3} size={80} />
      <StarBurst at={wordT(tl, 'cone', S('cone'))} y={0.55} />
      <BigText text="1 : 20" from={wordT(tl, 'twenty') - 0.5} to={S('drift')} y={0.3} size={170} />
      <Pill text="FATTER = FARTHER" from={tLeft} to={S('back')} y={0.3} />
      <Pill text="BACK TO CENTER" from={S('back') + 0.05} to={S('curve')} y={0.3} color="#ffffff" />
      <Gate from={tFat} to={S('curve')}><div style={{position: 'absolute', left: 0, right: 0, top: '37%', display: 'flex', justifyContent: 'center'}}>
        <Annotate kind="highlight" from={tFat} dur={0.5}><span style={{fontFamily: FONT, fontWeight: 900, fontSize: 70, color: '#1d1d22', padding: '0 24px'}}>FATTER</span></Annotate>
      </div></Gate>
      <Pill text="OUTER WHEEL: BIGGER" from={wordT(tl, 'outer', S('curve')) - 0.1} to={S('nodiff')} y={0.3} size={50} />
      <Pill text="NO DIFFERENTIAL" from={wordT(tl, 'differential', S('nodiff')) - 0.1} to={S('steer')} y={0.3} size={52} />
      <Icon kind="cross" from={wordT(tl, 'differential', S('nodiff'))} to={S('steer')} y={0.2} size={160} />
      <Pill text="SELF-STEERING" from={S('steer') + 0.1} to={S('backup')} y={0.3} size={60} />
      <StarBurst at={S('steer') + 0.1} y={0.4} />
      <Pill text="BACKUP ONLY" from={S('backup') + 0.1} to={S('end')} y={0.3} color="#ffffff" />
      <Burst at={S('backup') + 0.3} y={0.46} r={200} />
      <KineticTitle text="GEOMETRY, NOT STEERING" from={S('end') + 0.1} to={S('next')} y={0.3} size={88} accent={['GEOMETRY']} />
      <KineticTitle text="NEXT: WHY DO TRACKS HAVE GAPS?" from={S('next') + 0.1} y={0.3} size={72} accent={['GAPS']} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('flange') + 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'cone', S('cone')), name: 'ding', vol: 0.45});
  out.push({at: wordT(tl, 'twenty') - 0.5, name: 'stamp', vol: 0.5}, {at: S('drift') + 0.1, name: 'blip', vol: 0.35});
  out.push({at: S('back') + 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'outer', S('curve')), name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'differential', S('nodiff')), name: 'stamp', vol: 0.55}, {at: S('steer') + 0.1, name: 'ding', vol: 0.45});
  for (let k = 0; k < 5; k++) out.push({at: S('backup') + 0.2 + k * 0.15, name: 'tick', vol: 0.3});
  out.push({at: S('backup') + 0.3, name: 'thud', vol: 0.5}, {at: S('end') + 0.1, name: 'impact', vol: 0.55}, {at: S('next') + 0.1, name: 'pop', vol: 0.4});
  return out;
};

export const wheelcone: EpisodeModule = {Visual, sfx};
