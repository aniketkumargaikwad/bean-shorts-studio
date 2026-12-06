import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useT} from '../engine/text';
import {Sfx, Timeline, clamp, easeOut, pop, shotOf, FPS} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Defs, Germ, Label, Paper, PlainBG, Plane, SkyBG, Sign, SW, INK, Vignette} from '../engine/Toon';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, LightLeak, StarBurst} from '../engine/Motion';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const SNOW = {top: '#8fb8e0', bottom: '#eaf5ff', ground: '#f6faff', hills: '#c9dcf0'};
const DUSK = {top: '#2b2f5e', bottom: '#c98fb0', ground: '#dfe8f5', hills: '#7f8db8'};
const PARKA = '#d8402f';
const fr = (t: number) => Math.round(t * FPS);

const Snow: React.FC<{t: number}> = ({t}) => (
  <g fill="white" opacity={0.85}>
    {Array.from({length: 40}, (_, i) => {
      const x = ((i * 97 + Math.sin(t * 1.5 + i) * 30) % 1080 + 1080) % 1080;
      const y = ((i * 211 + t * (120 + (i % 5) * 30)) % 1920);
      return <circle key={i} cx={x} cy={y} r={3 + (i % 3) * 2} />;
    })}
  </g>
);

const Houses: React.FC<{y: number; s?: number}> = ({y, s = 1}) => (
  <g transform={`translate(0,${y}) scale(${s})`}>
    {[['#d8402f', 60, 190], ['#f2b632', 300, 230], ['#3f8fc4', 560, 200], ['#e07a3f', 800, 220]].map(([c, x, w], i) => (
      <g key={i} transform={`translate(${x},0)`}>
        <rect x={0} y={-170} width={+w} height={170} fill={c as string} stroke={INK} strokeWidth={SW} />
        <path d={`M-14,-170 L${+w / 2},-260 L${+w + 14},-170 Z`} fill="#4a4a55" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x={+w / 2 - 22} y={-120} width={44} height={60} fill="#ffe9a8" stroke={INK} strokeWidth={5} />
      </g>
    ))}
  </g>
);

const Coffin: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-170,-40 L-110,-80 L110,-80 L170,-40 L110,80 L-110,80 Z" fill="#7a5233" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-30,-50 h60 M0,-50 v100" stroke="#e8c88f" strokeWidth={10} strokeLinecap="round" />
  </g>
);

const Cross: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-14} y={-130} width={28} height={130} fill="#f1ece0" stroke={INK} strokeWidth={6} />
    <rect x={-50} y={-100} width={100} height={26} fill="#f1ece0" stroke={INK} strokeWidth={6} />
    <ellipse cx={0} cy={0} rx={60} ry={14} fill="white" stroke={INK} strokeWidth={4} />
  </g>
);

const Ban: React.FC<{x: number; y: number; r: number; t: number; at: number}> = ({x, y, r, t, at}) => {
  const s = t < at ? 0 : pop(fr(t), at);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={r} fill="white" stroke="#E3262B" strokeWidth={r * 0.14} />
      <Cross x={0} y={r * 0.45} s={r / 150} />
      <line x1={-r * 0.7} y1={-r * 0.7} x2={r * 0.7} y2={r * 0.7} stroke="#E3262B" strokeWidth={r * 0.14} strokeLinecap="round" />
    </g>
  );
};

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame t={t}><SkyBG t={t} {...SNOW} sun={false} />
    <Houses y={1180} />
    <g transform={`translate(780,1120) scale(${pop(fr(t), 0.1)})`}><rect x={-12} y={-20} width={24} height={330} fill="#7a5233" stroke={INK} strokeWidth={6} /><Sign x={0} y={-90} text="NO DYING" bg="#E3262B" fg="white" w={440} /></g>
    <Bean x={330} y={1760} s={1.5} t={t} mood="shock" pose="armsUp" body={PARKA} />
    <Snow t={t} /></Frame>, zoom: 0.08},
  notreally: {C: ({t}) => <Frame t={t}><PlainBG c1="#f4f9ff" c2="#9fc4e8" rays t={t} />
    <Bean x={540} y={1790} s={1.6} t={t} mood="smug" pose="shrug" body={PARKA} />
    </Frame>, zoom: 0.1},
  town: {C: ({t}) => <Frame t={t}><SkyBG t={t} {...SNOW} sun={false} horizon={1050} />
    <Houses y={1250} s={1} /><Houses y={1500} s={0.9} />
    <Snow t={t} /></Frame>, tr: 'fade', zoom: 0.06},
  ground: {C: ({t}) => <Frame t={t}><rect width={1080} height={1920} fill="#9fc4e8" />
    <rect y={820} width={1080} height={110} fill="#f6faff" />
    <rect y={930} width={1080} height={990} fill="#5d4a3f" />
    {Array.from({length: 22}, (_, i) => <path key={i} d={`M${(i * 211) % 1000 + 40},${960 + (i * 137) % 900} l18,-30 l18,30 l-18,30 z`} fill="#bfe6ff" opacity={0.75} />)}
    <rect y={930} width={1080} height={40} fill="#cfeaff" opacity={0.7} />
    <Bean x={920} y={850} s={1.1} t={t} mood="neutral" pose="idle" body={PARKA} />
    <Snow t={t} /></Frame>, zoom: 0.07},
  rot: {C: ({t}) => <Frame t={t}><rect width={1080} height={1920} fill="#4a3d36" />
    <rect x={90} y={820} width={900} height={640} rx={40} fill="#bfe6ff" stroke={INK} strokeWidth={SW} opacity={0.9} />
    <Coffin x={540} y={1140} s={2} />
    {Array.from({length: 10}, (_, i) => <path key={i} d={`M${130 + i * 90},${860 + (i * 53) % 90} l14,-24 l14,24 l-14,24 z`} fill="white" opacity={0.7} />)}
    <g transform={`translate(840,720) scale(${pop(fr(t), 0.25)})`}><Germ x={0} y={0} s={1.3} t={t} /><line x1={-70} y1={-70} x2={70} y2={70} stroke="#E3262B" strokeWidth={18} strokeLinecap="round" /><line x1={70} y1={-70} x2={-70} y2={70} stroke="#E3262B" strokeWidth={18} strokeLinecap="round" /></g>
    </Frame>, zoom: 0.07},
  stay: {C: ({t}) => <Frame t={t}><SkyBG t={t} {...SNOW} sun={false} horizon={1250} />
    {[0, 1, 2, 3, 4].map((i) => <Cross key={i} x={150 + i * 195} y={1480 + (i % 2) * 70} s={1.2} />)}
    <Bean x={540} y={1800} s={1.3} t={t} mood="sad" pose="idle" body={PARKA} />
    <Snow t={t} /></Frame>, tr: 'cut', zoom: 0.06},
  dig: {C: ({t}) => <Frame t={t}><PlainBG c1="#cfe3f5" c2="#4f6b88" />
    <rect y={1480} width={1080} height={440} fill="#5d4a3f" />
    <ellipse cx={540} cy={1480} rx={400} ry={50} fill="#2c2420" />
    <Bean x={260} y={1470} s={1.2} t={t} mood="worried" pose="hold" hair="bald" body="#f2f2f2" />
    <Bean x={820} y={1470} s={1.2} t={t} mood="shock" pose="point" hair="bun" body="#f2f2f2" flip />
    <g transform={`translate(540,1180) scale(${pop(fr(t), 0.4) * 1.6})`}><Germ x={0} y={0} t={t} /></g>
    </Frame>, tr: 'leak', zoom: 0.07},
  rule: {C: ({t}) => <Frame t={t}><PlainBG c1="#2b3a5e" c2="#0e1424" rays t={t} />
    <Ban x={540} y={1050} r={330} t={t} at={0.1} />
    </Frame>, tr: 'cut', zoom: 0.08},
  dying: {C: ({t}) => <Frame t={t}><PlainBG c1="#fff1d6" c2="#e2a86a" />
    <rect x={120} y={1780} width={840} height={80} rx={20} fill="#8a6a3e" stroke={INK} strokeWidth={SW} />
    <Bean x={540} y={1800} s={1.5} t={t} mood="sick" pose="idle" body="#7aa6d6" />
    </Frame>, tr: 'cut', zoom: 0.08},
  flown: {C: ({t}) => {
    const px = -200 + t * 330;
    return <Frame t={t}><SkyBG t={t * 3} {...SNOW} sun clouds />
      <Houses y={1500} s={0.9} />
      <Plane x={px} y={1050 - t * 40} s={1.5} rot={-8} />
      <Bean x={900} y={1830} s={0.8} t={t} mood="worried" pose="wave" flip body={PARKA} />
    </Frame>;
  }, tr: 'whip', zoom: 0.05},
  body: {C: ({t}) => {
    const px = 1250 - t * 380;
    return <Frame t={t}><SkyBG t={t * 3} {...DUSK} sun={false} />
      <Plane x={px} y={1000 + t * 10} s={1.5} rot={4} />
      <Coffin x={px + 10} y={1250 + t * 10} s={0.6} />
      <Houses y={1620} s={0.85} />
    </Frame>;
  }, zoom: 0.05},
  gov: {C: ({t}) => <Frame t={t}><PlainBG c1="#fff4d6" c2="#e6b46a" />
    <Paper x={540} y={960} s={1.3} title="LAW" lines={6} stamp="NOT ILLEGAL" stampColor="#2e9a4a" rot={-4} />
    <Bean x={200} y={1860} s={0.8} t={t} mood="smug" pose="point" hair="short" body="#2c3e66" tie="#a33" />
    </Frame>, tr: 'cut', zoom: 0.07},
  buried: {C: ({t}) => <Frame t={t}><SkyBG t={t} {...SNOW} sun={false} horizon={1250} />
    <Ban x={540} y={1000} r={290} t={t} at={0.2} />
    <Snow t={t} /></Frame>, zoom: 0.07},
  stayDead: {C: ({t}) => <Frame t={t}><SkyBG t={t} {...DUSK} sun={false} horizon={1250} />
    <Houses y={1480} s={0.9} />
    <Plane x={900 - t * 140} y={800 - t * 30} s={0.8} rot={-6} />
    <Bean x={430} y={1800} s={1.5} t={t} mood="sad" pose="wave" body={PARKA} />
    <Snow t={t} /></Frame>, tr: 'fade', zoom: 0.06},
  end: {C: ({t}) => <Frame t={t}><PlainBG c1="#fff1c2" c2="#f0b45e" rays t={t} />
    <g transform={`translate(540,860) scale(${pop(fr(t), 0.2)})`}>
      <rect x={-420} y={-300} width={840} height={600} rx={30} fill="#1d1d22" stroke="white" strokeWidth={10} />
      <Label x={-200} y={-170} text="DYING" size={80} color="#ffc83d" />
      <Label x={200} y={-170} text="BURIED" size={80} color="#ffc83d" />
      <path d="M-290,60 l60,70 l130,-170" fill="none" stroke="#3fd16a" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M110,-40 l180,180 M290,-40 l-180,180" fill="none" stroke="#E3262B" strokeWidth={34} strokeLinecap="round" />
    </g>
    <Bean x={540} y={1860} s={0.9} t={t} mood="smug" pose="shrug" body={PARKA} />
    </Frame>, zoom: 0.07},
});

const Frame: React.FC<{t: number; children: React.ReactNode}> = ({children}) => (
  <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}><Defs />{children}<Vignette /></svg>
);

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const nm = wordT(tl, 'exactly', S('notreally'));
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="In this town, dying is illegal" to={S('town')} color="#E3262B" />
      <NotReally tl={tl} from={S('notreally')} to={S('town')} at={nm} />
      <Pill text="LONGYEARBYEN" from={wordT(tl, 'longyearbyen') - 0.1} to={S('ground')} y={0.3} />
      <Pill text="PERMAFROST" from={wordT(tl, 'permafrost') - 0.1} to={S('rot')} y={0.3} />
      <Pill text="NO ROT" from={S('rot') + 0.15} to={S('stay')} y={0.3} color="#ffffff" />
      <BigText text="1998" from={wordT(tl, 'ninety') - 0.1} to={wordT(tl, 'flu') - 0.1} y={0.3} size={150} />
      <Pill text="1918 FLU" from={wordT(tl, 'flu') - 0.1} to={S('rule')} y={0.3} />
      <BigText text="SINCE 1950" sub="NO BURIALS" from={wordT(tl, 'fifty')} to={S('dying')} y={0.3} size={120} />
      <Icon kind="sick" from={S('dying') + 0.1} to={S('flown')} y={0.31} size={230} />
      <Pill text="MAINLAND" from={wordT(tl, 'mainland') - 0.1} to={S('body')} y={0.3} />
      <DrawArrow d="M120,520 C400,380 700,380 950,470" from={wordT(tl, 'mainland') - 0.05} dur={0.7} to={S('body')} />
      <Pill text="FLOWN OUT TOO" from={S('body') + 0.2} to={S('gov')} y={0.3} size={50} />
      <Pill text="THE GOVERNOR" from={S('gov') + 0.05} to={wordT(tl, 'law')} y={0.25} size={50} />
      <KineticTitle text="CAN'T BE BURIED" from={S('buried') + 0.05} to={S('stayDead')} y={0.3} size={96} accent={['buried']} maxWidth={900} />
      <StarBurst at={S('end') + 0.25} y={0.4} />
      <LightLeak at={S('dig') - 0.1} />
    </AbsoluteFill>
  );
};

const NotReally: React.FC<{tl: Timeline; from: number; to: number; at: number}> = ({from, to, at}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const T = useT();
  if (t < from || t >= to) return null;
  const s = pop(f, from + 0.05);
  return (
    <div style={{position: 'absolute', top: '30%', left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${s})`}}>
      <Annotate kind="strike" from={at} dur={0.4} color="#E3262B">
        <span style={{fontFamily: 'Montserrat, Poppins, sans-serif', fontWeight: 900, fontSize: 150, color: '#FFC83D', WebkitTextStroke: '10px #1d1d22', paintOrder: 'stroke fill'}}>{T('ILLEGAL')}</span>
      </Annotate>
    </div>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'impact', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('hook') + 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'exactly', S('notreally')), name: 'stamp', vol: 0.5});
  out.push({at: wordT(tl, 'longyearbyen') - 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'permafrost') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('rot') + 0.15, name: 'stamp', vol: 0.6}, {at: S('dig') + 0.4, name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'ninety') - 0.1, name: 'impact', vol: 0.5}, {at: wordT(tl, 'flu') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('rule') + 0.1, name: 'stamp', vol: 0.7}, {at: wordT(tl, 'fifty'), name: 'thud', vol: 0.55});
  out.push({at: S('dying') + 0.1, name: 'blip', vol: 0.4}, {at: wordT(tl, 'mainland') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('body') + 0.2, name: 'pop', vol: 0.45}, {at: S('gov') + 0.05, name: 'pop', vol: 0.45}, {at: S('gov') + 0.6, name: 'stamp', vol: 0.6});
  out.push({at: S('buried') + 0.2, name: 'stamp', vol: 0.6});
  out.push({at: S('end') - 1.0, name: 'riser', vol: 0.4}, {at: S('end') + 0.25, name: 'impact', vol: 0.7}, {at: S('end') + 0.3, name: 'ding', vol: 0.4});
  return out;
};

export const deadtown: EpisodeModule = {Visual, sfx};
