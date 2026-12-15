import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Frame, INK, Label, PlainBG, SW, Vignette} from '../engine/Toon';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import {useT} from '../engine/text';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const CABLE_Y = 1600;

/** Sea cross-section: sky above waterline `wy`, water, sandy seabed from `bed`. */
const Sea: React.FC<{t: number; wy?: number; bed?: number}> = ({t, wy = 470, bed = 1650}) => {
  const wave = Array.from({length: 23}, (_, i) => `L${i * 50},${wy + Math.sin(t * 2 + i * 0.9) * 12}`).join(' ');
  return (
    <g>
      <defs>
        <linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4cc3ee" /><stop offset="1" stopColor="#0b3a6b" /></linearGradient>
        <linearGradient id="skyG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8ed4ff" /><stop offset="1" stopColor="#e4f6ff" /></linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#seaG)" />
      <rect width={1080} height={wy + 10} fill="url(#skyG2)" />
      <circle cx={880} cy={wy - 250} r={80} fill="#fff3b0" opacity={0.9} />
      <path d={`M0,${wy} ${wave} L1080,${wy + 20} L1080,${wy + 60} L0,${wy + 60} Z`} fill="#4cc3ee" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${200 + i * 300},${wy + 30} L${120 + i * 300},${bed} L${280 + i * 300},${bed} Z`} fill="white" opacity={0.05} />)}
      <path d={`M0,${bed} C200,${bed - 40} 400,${bed + 20} 600,${bed - 20} C800,${bed - 50} 950,${bed} 1080,${bed - 30} L1080,1920 L0,1920 Z`} fill="#d9bf85" />
      <path d={`M0,${bed + 120} C300,${bed + 90} 700,${bed + 150} 1080,${bed + 100} L1080,1920 L0,1920 Z`} fill="#c4a56a" />
      {Array.from({length: 9}, (_, i) => { const k = (t * 0.25 + i * 0.113) % 1; return <circle key={i} cx={80 + i * 125 + Math.sin(t * 2 + i) * 14} cy={bed - k * (bed - wy)} r={8 + (i % 3) * 4} fill="white" opacity={0.35} />; })}
    </g>
  );
};

const Cable: React.FC<{t: number; y?: number; cut?: boolean; cutX?: number}> = ({t, y = CABLE_Y, cut, cutX = 740}) => {
  const segs: [number, number][] = cut ? [[-30, cutX - 55], [cutX + 55, 1110]] : [[-30, 1110]];
  return (
    <g>
      {segs.map(([a, b], i) => (
        <g key={i}>
          <line x1={a} y1={y} x2={b} y2={y} stroke={INK} strokeWidth={56} strokeLinecap="round" />
          <line x1={a} y1={y} x2={b} y2={y} stroke="#6b7280" strokeWidth={40} strokeLinecap="round" />
          <line x1={a} y1={y - 8} x2={b} y2={y - 8} stroke="#9aa3b2" strokeWidth={10} strokeLinecap="round" />
        </g>
      ))}
      {Array.from({length: 9}, (_, i) => {
        const x = ((t * 520 + i * 135) % 1215) - 70;
        if (cut && x > cutX - 60) return null;
        return <circle key={i} cx={x} cy={y} r={13} fill="#fff7b0" stroke="#ffd23d" strokeWidth={5} />;
      })}
      {cut && (
        <g>
          {[-1, 1].map((d) => [0, 1, 2].map((k) => <line key={d + '' + k} x1={cutX + d * 55} y1={y - 14 + k * 14} x2={cutX + d * (75 + k * 8)} y2={y - 26 + k * 24} stroke="#ff9d3d" strokeWidth={6} strokeLinecap="round" />))}
          <g stroke="#E3262B" strokeWidth={22} strokeLinecap="round"><line x1={cutX - 55} y1={y - 125} x2={cutX + 55} y2={y - 20} /><line x1={cutX + 55} y1={y - 125} x2={cutX - 55} y2={y - 20} /></g>
          {Math.sin(t * 30) > 0 && <path d={`M${cutX - 20},${y - 10} l20,-34 l8,22 l24,-26 l-12,48 z`} fill="#ffd23d" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
        </g>
      )}
    </g>
  );
};

const Phone: React.FC<{x: number; y: number; s?: number; rot?: number; children: React.ReactNode}> = ({x, y, s = 1, rot = 0, children}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-170} y={-290} width={340} height={580} rx={46} fill="#23262e" stroke={INK} strokeWidth={SW} />
    <rect x={-146} y={-250} width={292} height={500} rx={22} fill="#f4f7fb" />
    {children}
  </g>
);

const Spinner: React.FC<{x: number; y: number; r?: number; t: number}> = ({x, y, r = 60, t}) => (
  <g transform={`translate(${x},${y}) rotate(${t * 360})`}>
    <circle r={r} fill="none" stroke="#cfd6e2" strokeWidth={18} />
    <path d={`M0,${-r} A${r},${r} 0 0 1 ${r},0`} fill="none" stroke="#2f6fd6" strokeWidth={18} strokeLinecap="round" />
  </g>
);

const Grapnel: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <line x1={0} y1={-170} x2={0} y2={0} stroke={INK} strokeWidth={30} strokeLinecap="round" />
    <line x1={0} y1={-170} x2={0} y2={0} stroke="#aab2bf" strokeWidth={16} strokeLinecap="round" />
    <circle cx={0} cy={-185} r={20} fill="none" stroke={INK} strokeWidth={10} />
    {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0,0 Q70,4 78,-70" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" /><path d="M0,0 Q70,4 78,-70" fill="none" stroke="#aab2bf" strokeWidth={14} strokeLinecap="round" /></g>)}
  </g>
);

const Ship: React.FC<{x: number; y: number; s?: number; t: number; bean?: boolean}> = ({x, y, s = 1, t, bean}) => (
  <g transform={`translate(${x},${y + Math.sin(t * 2) * 6}) scale(${s})`}>
    <rect x={-120} y={-330} width={190} height={130} fill="#f2f4f7" stroke={INK} strokeWidth={SW} />
    {[-90, -30, 30].map((wx) => <rect key={wx} x={wx} y={-305} width={40} height={50} fill="#2b3f5c" stroke={INK} strokeWidth={4} />)}
    <rect x={-60} y={-380} width={60} height={50} fill="#E3262B" stroke={INK} strokeWidth={SW} />
    <path d="M150,-200 L150,-420 L330,-200" fill="none" stroke={INK} strokeWidth={22} strokeLinejoin="round" />
    <path d="M150,-200 L150,-420 L330,-200" fill="none" stroke="#ffc83d" strokeWidth={10} strokeLinejoin="round" />
    <path d="M-420,-200 L440,-200 L350,-30 L-330,-30 Z" fill="#1f3a5f" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-400} y={-200} width={830} height={30} fill="#E3262B" />
    {bean && <Bean x={-250} y={-200} s={0.55} t={t} mood="smug" pose="point" hair="cap" hairColor="#f2f4f7" body="#2f6fd6" />}
  </g>
);

const along = (pts: [number, number][], k: number): [number, number] => {
  const n = pts.length - 1; const f = clamp(k) * n; const i = Math.min(n - 1, Math.floor(f)); const u = f - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
};

const Land: React.FC<{d: string; label?: string; lx?: number; ly?: number}> = ({d, label, lx = 0, ly = 0}) => (
  <g><path d={d} fill="#e8d7a8" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />{label && <Label x={lx} y={ly} text={label} size={60} color="#7a5a2b" />}</g>
);

const Satellite: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = -20}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-40} y={-40} width={80} height={80} rx={10} fill="#d7dbe2" stroke={INK} strokeWidth={SW} />
    {[-1, 1].map((d) => <g key={d}><rect x={d > 0 ? 70 : -190} y={-30} width={120} height={60} fill="#2f6fd6" stroke={INK} strokeWidth={6} /><line x1={d > 0 ? 40 : -40} y1={0} x2={d > 0 ? 70 : -70} y2={0} stroke={INK} strokeWidth={8} /></g>)}
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><Sea t={t} />
    <Cable t={t} />
    <Bean x={300} y={CABLE_Y - 22} s={1} t={t} mood="shock" pose="point" hair="short" />
    <Vignette /></Frame>, zoom: 0.06},
  q: {C: ({t}) => <Frame><Defs /><Sea t={t} />
    <Cable t={t} cut />
    <Bean x={300} y={CABLE_Y - 22} s={1} t={t} mood="scream" pose="armsUp" hair="short" />
    <Vignette /></Frame>, zoom: 0.08},
  fibre: {C: ({t}) => <Frame><Defs /><PlainBG c1="#2a4f86" c2="#0b1a33" />
    <Satellite x={800} y={760} s={0.9} />
    <g transform="translate(540,1250)">
      <circle r={290} fill="#15171c" stroke={INK} strokeWidth={SW} />
      <circle r={235} fill="#8c93a3" stroke={INK} strokeWidth={6} />
      <circle r={175} fill="#d98a3d" stroke={INK} strokeWidth={6} />
      <circle r={110} fill="#2d3340" stroke={INK} strokeWidth={6} />
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2 + 0.5; const g = 0.55 + 0.45 * Math.sin(t * 8 + i * 1.3); return <g key={i}><circle cx={Math.cos(a) * 50} cy={Math.sin(a) * 50} r={22} fill="#bff3ff" opacity={g} /><circle cx={Math.cos(a) * 50} cy={Math.sin(a) * 50} r={11} fill="white" stroke={INK} strokeWidth={3} /></g>; })}
    </g>
    <Vignette /></Frame>, zoom: 0.05},
  one: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9b0" c2="#f0a85c" />
    <Phone x={770} y={1020} s={0.95} rot={6}><Spinner x={0} y={0} t={t} /><rect x={-110} y={110} width={220} height={18} rx={9} fill="#cfd6e2" /><rect x={-110} y={110} width={60 + (t * 30) % 20} height={18} rx={9} fill="#2f6fd6" /></Phone>
    <Bean x={290} y={1600} s={1.1} t={t} mood="sad" pose="shrug" hair="short" />
    <Vignette /></Frame>, zoom: 0.07},
  two: {C: ({t}) => <Frame><Defs /><PlainBG c1="#dff1ff" c2="#8cc3ee" />
    <g transform="translate(540,940)">
      <rect x={-400} y={-250} width={800} height={540} rx={26} fill="white" stroke={INK} strokeWidth={SW} />
      <rect x={-400} y={-250} width={800} height={70} rx={26} fill="#d7dbe2" stroke={INK} strokeWidth={SW} />
      {[-350, -310, -270].map((cx, i) => <circle key={i} cx={cx} cy={-215} r={12} fill={['#ff6b6b', '#ffc83d', '#6fcf6f'][i]} />)}
      <rect x={-330} y={-60} width={660} height={44} rx={22} fill="#cfd6e2" />
      <rect x={-330} y={-60} width={110 + Math.min(t * 22, 60)} height={44} rx={22} fill="#2f6fd6" />
      <Label x={0} y={-110} text="LOADING..." size={60} />
      <g transform={`translate(${-250 + Math.min(t * 22, 60) * 1.2},90)`}><ellipse cx={0} cy={40} rx={100} ry={26} fill="#8bd16f" stroke={INK} strokeWidth={6} /><circle cx={-20} cy={0} r={52} fill="#e0a45a" stroke={INK} strokeWidth={6} /><path d="M70,30 q40,-50 70,-30" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" /></g>
    </g>
    <Bean x={300} y={1830} s={0.8} t={t} mood="worried" pose="facepalm" hair="short" />
    <Vignette /></Frame>, zoom: 0.06},
  three: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffd0c4" c2="#d9534f" rays t={t} />
    <g transform="translate(790,1180)">
      <path d="M-210,-260 L0,-390 L210,-260 Z" fill="#c9ccd4" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={-210} y={-260} width={420} height={40} fill="#e8eaf0" stroke={INK} strokeWidth={SW} />
      {[-150, -50, 50, 150].map((cx) => <rect key={cx} x={cx - 22} y={-220} width={44} height={260} fill="#f4f5f9" stroke={INK} strokeWidth={6} />)}
      <rect x={-240} y={40} width={480} height={50} fill="#c9ccd4" stroke={INK} strokeWidth={SW} />
      <Label x={0} y={-270 + 30} text="BANK" size={40} color={INK} />
      <path d="M-140,-140 L140,0 M140,-140 L-140,0" fill="none" stroke="#E3262B" strokeWidth={18} opacity={Math.sin(t * 20) > 0 ? 1 : 0.3} />
    </g>
    <Bean x={260} y={1650} s={1.15} t={t} mood="scream" pose="armsUp" hair="short" />
    <Vignette /></Frame>, zoom: 0.08},
  routes: {C: ({t}) => {
    const A: [number, number] = [160, 920], B: [number, number] = [920, 920], C: [number, number] = [320, 1060], D: [number, number] = [540, 1130], E: [number, number] = [760, 1060];
    const path: [number, number][] = [A, C, D, E, B];
    const [px, py] = along(path, (t * 0.5) % 1);
    return <Frame><Defs /><PlainBG c1="#27406e" c2="#0c1630" />
      <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#7a2b2b" strokeWidth={12} strokeDasharray="22 18" />
      <g stroke="#E3262B" strokeWidth={20} strokeLinecap="round"><line x1={500} y1={880} x2={580} y2={960} /><line x1={580} y1={880} x2={500} y2={960} /></g>
      <polyline points={path.map((p) => p.join(',')).join(' ')} fill="none" stroke="#5f86c9" strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
      {[A, B, C, D, E].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={34} fill="#ffd23d" stroke={INK} strokeWidth={SW} />)}
      <circle cx={px} cy={py} r={22} fill="white" stroke="#ffd23d" strokeWidth={8} />
      <Bean x={540} y={1840} s={1} t={t} mood="smug" pose="idle" hair="short" />
      <Vignette /></Frame>;
  }, zoom: 0.06},
  egypt: {C: ({t}) => <Frame><Defs /><rect width={1080} height={1920} fill="#3aa0d8" />
    <Land d="M-20,-20 L1100,-20 L1100,850 C900,880 800,800 640,860 C480,920 300,860 140,900 C60,920 20,880 -20,900 Z" />
    <Land d="M-20,1230 C200,1180 380,1250 560,1210 C720,1170 860,1230 1100,1180 L1100,1940 L-20,1940 Z" label="EGYPT" lx={700} ly={1450} />
    <path d="M60,900 C300,1000 480,1120 700,1195" stroke={INK} strokeWidth={14} fill="none" strokeLinecap="round" />
    <path d="M60,900 C300,1000 480,1120 700,1195" stroke="#ffd23d" strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray="20 20" />
    <path d="M200,850 C400,980 560,1100 640,1200" stroke={INK} strokeWidth={14} fill="none" strokeLinecap="round" />
    <path d="M200,850 C400,980 560,1100 640,1200" stroke="#ffd23d" strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray="20 20" />
    <g transform={`translate(670,1195) scale(${pop(fr(t), 0.4)})`}><g stroke="#E3262B" strokeWidth={24} strokeLinecap="round"><line x1={-50} y1={-50} x2={50} y2={50} /><line x1={50} y1={-50} x2={-50} y2={50} /></g></g>
    <Bean x={240} y={1760} s={0.9} t={t} mood="shock" pose="armsUp" hair="short" />
    <Vignette /></Frame>, zoom: 0.06},
  slow: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9b0" c2="#f08a3c" />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${200 + i * 340},${900 + (i % 2) * 60}) rotate(${(i - 1) * 6})`}>
      <rect x={-110} y={-190} width={220} height={380} rx={34} fill="#23262e" stroke={INK} strokeWidth={SW} /><rect x={-92} y={-160} width={184} height={320} rx={14} fill="#f4f7fb" />
      <Spinner x={0} y={0} r={36} t={t + i * 0.2} /></g>)}
    <Bean x={540} y={1840} s={0.95} t={t} mood="worried" pose="shrug" hair="short" />
    <Vignette /></Frame>, zoom: 0.07},
  ship: {C: ({t}) => <Frame><Defs /><Sea t={t} wy={1250} bed={2300} />
    <Ship x={540} y={1262} s={0.95} t={t} bean />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  grapnel: {C: ({t, d}) => {
    const gx = 360 + clamp(t / d) * 380;
    return <Frame><Defs /><Sea t={t} />
      <Ship x={230} y={482} s={0.5} t={t} />
      <path d={`M300,${482 - 210} C320,900 ${gx - 30},1300 ${gx},${CABLE_Y - 150}`} fill="none" stroke="#e8d7a8" strokeWidth={9} />
      <Cable t={t} />
      <Grapnel x={gx} y={CABLE_Y - 70} s={1} rot={Math.sin(t * 6) * 6} />
      {[0, 1, 2].map((i) => <circle key={i} cx={gx - 100 - i * 40} cy={CABLE_Y - 90 + (i % 2) * 20} r={10 + i * 4} fill="#e9d6a1" opacity={0.7 - i * 0.2} />)}
      <Vignette /></Frame>;
  }, zoom: 0.05},
  snag: {C: ({t, d}) => {
    const lift = easeOut(clamp((t - 0.3) / (d * 0.6)));
    const ax = 540, ay = CABLE_Y - lift * 640;
    return <Frame><Defs /><Sea t={t} />
      <Ship x={540} y={482} s={0.5} t={t} />
      <path d={`M-30,${CABLE_Y} L330,${CABLE_Y} Q${ax - 110},${CABLE_Y - 40} ${ax},${ay} Q${ax + 110},${CABLE_Y - 40} 750,${CABLE_Y} L1110,${CABLE_Y}`} fill="none" stroke={INK} strokeWidth={56} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M-30,${CABLE_Y} L330,${CABLE_Y} Q${ax - 110},${CABLE_Y - 40} ${ax},${ay} Q${ax + 110},${CABLE_Y - 40} 750,${CABLE_Y} L1110,${CABLE_Y}`} fill="none" stroke="#6b7280" strokeWidth={40} strokeLinejoin="round" strokeLinecap="round" />
      <line x1={540} y1={300} x2={ax} y2={ay - 150} stroke="#e8d7a8" strokeWidth={9} />
      <Grapnel x={ax} y={ay - 20} s={1} />
      <Vignette /></Frame>;
  }, zoom: 0.05},
  end: {C: ({t}) => <Frame><Defs /><Sea t={t} />
    <Cable t={t} />
    <Bean x={300} y={CABLE_Y - 22} s={1} t={t} mood="smug" pose="point" hair="short" />
    <Vignette /></Frame>, zoom: 0.06},
  next: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff1b0" c2="#f08a3c" rays t={t} />
    <g transform="translate(540,960)">
      {Array.from({length: 14}, (_, i) => <line key={i} x1={0} y1={-250} x2={0} y2={-330} stroke="#ffc83d" strokeWidth={22} strokeLinecap="round" transform={`rotate(${i * (360 / 14) + t * 20})`} />)}
      <circle r={220} fill="#ffd23d" stroke={INK} strokeWidth={SW} />
      <g stroke={INK} strokeWidth={8} fill="#222"><rect x={-130} y={-50} width={110} height={60} rx={14} /><rect x={20} y={-50} width={110} height={60} rx={14} /></g>
      <path d="M-60,80 q60,50 120,0" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
    </g>
    <Bean x={540} y={1840} s={0.95} t={t} mood="worried" pose="idle" hair="short" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
});

const CloudSwap: React.FC<{a: number; b: number; from: number; to: number}> = ({a, b, from, to}) => {
  const T = useT();
  const t = useCurrentFrame() / FPS;
  if (t < from || t >= to) return null;
  const st: React.CSSProperties = {fontFamily: FONT, fontWeight: 900, fontSize: 96, color: 'white', WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.4)', lineHeight: 1.1};
  return (
    <div style={{position: 'absolute', top: '28%', left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, transform: 'translateY(-50%)'}}>
      <Annotate kind="strike" from={a} dur={0.4}><span style={st}>{T('THE CLOUD')}</span></Annotate>
      <Annotate kind="highlight" from={b} dur={0.5}><span style={{...st, color: '#ffc83d'}}>{T('THE SEA')}</span></Annotate>
    </div>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="What if undersea internet cables were cut?" to={S('fibre')} color="#1d1d22" />
      <BigText text="99%" sub="GOES UNDER THE SEA" from={0.05} to={S('q')} y={0.31} size={210} />
      <KineticTitle text="CABLES CUT!" from={S('q') + 0.05} to={S('fibre')} y={0.3} size={130} accent={['cut']} />
      <Pill text="GLASS FIBRE" from={S('fibre') + 0.1} to={S('one')} y={0.3} />
      <Icon kind="cross" from={wordT(tl, 'satellites') + 0.1} to={S('one')} x={0.74} y={0.4} size={220} />
      <Pill text="BUFFERING..." from={S('one') + 0.1} to={S('two')} y={0.3} />
      <Pill text="SLOW WEBSITES" from={S('two') + 0.1} to={S('three')} y={0.3} />
      <Pill text="BANKS OFFLINE" from={S('three') + 0.1} to={S('routes')} y={0.3} color="#ff8a80" />
      <Pill text="SPARE ROUTES" from={S('routes') + 0.1} to={S('egypt')} y={0.3} />
      <BigText text="2008" from={S('egypt') + 0.05} to={S('slow')} y={0.26} size={190} />
      <Pill text="NEAR ALEXANDRIA" from={S('egypt') + 0.2} to={S('slow')} y={0.35} size={50} />
      <Pill text="INDIA + MIDDLE EAST" from={S('slow') + 0.1} to={S('ship')} y={0.3} size={48} />
      <Pill text="CABLE SHIP" from={S('ship') + 0.1} to={S('grapnel')} y={0.3} />
      <Pill text="GRAPNEL HOOK" from={S('grapnel') + 0.1} to={S('snag')} y={0.3} />
      <DrawArrow d="M860,1000 C900,1200 820,1400 700,1500" from={wordT(tl, 'giant')} dur={0.6} to={S('snag')} />
      <Pill text="HAULED UP" from={S('snag') + 0.1} to={S('end')} y={0.3} />
      <StarBurst at={S('snag') + 0.35} x={0.5} y={0.6} r={300} />
      <CloudSwap a={wordT(tl, 'cloud') + 0.1} b={wordT(tl, 'sea', S('end'))} from={S('end') + 0.05} to={S('next')} />
      <Pill text="NEXT" from={S('next') + 0.05} y={0.25} />
      <KineticTitle text="WHAT IF THE SUN SWITCHED OFF?" from={S('next') + 0.15} y={0.36} size={84} mode="pop" accent={['sun']} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.28}));
  out.push({at: S('q') + 0.1, name: 'stamp', vol: 0.6}, {at: S('fibre') + 0.1, name: 'pop', vol: 0.5});
  out.push({at: S('one') + 0.1, name: 'blip', vol: 0.4}, {at: S('two') + 0.1, name: 'blip', vol: 0.4}, {at: S('three') + 0.1, name: 'stamp', vol: 0.5});
  out.push({at: S('routes') + 0.1, name: 'ding', vol: 0.4}, {at: S('egypt') + 0.05, name: 'impact', vol: 0.5});
  for (let k = 0; k < 6; k++) out.push({at: S('grapnel') + 0.3 + k * 0.3, name: 'tick', vol: 0.3});
  out.push({at: S('snag') + 0.35, name: 'thud', vol: 0.6}, {at: S('snag') + 0.4, name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'cloud'), name: 'stamp', vol: 0.4}, {at: wordT(tl, 'sea', S('end')), name: 'ding', vol: 0.45});
  out.push({at: S('next') + 0.1, name: 'pop', vol: 0.45});
  return out;
};

export const whatifcables: EpisodeModule = {Visual, sfx};
