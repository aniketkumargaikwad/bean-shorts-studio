import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FPS, Sfx, Timeline, clamp, pop, shotOf} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, Calendar, Defs, Frame, Germ, INK, Label, Paper, PlainBG, Plane, Plate, SW, Vignette, Clock} from '../engine/Toon';
import {Banner, BigText, Counter, Flash, Icon, Pill} from '../engine/Overlays';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const PILOT = {hair: 'pilot' as const, body: '#1f2a44', tie: '#ffc83d'};

const Cockpit: React.FC<{t: number; alarm?: boolean; landing?: boolean}> = ({t, alarm, landing}) => (
  <g>
    <rect width={1080} height={1920} fill="#2a2f3a" />
    <defs><linearGradient id="ws" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f8fe0" /><stop offset="1" stopColor="#bfe6ff" /></linearGradient></defs>
    <path d="M40,300 L1040,300 L980,900 L100,900 Z" fill="url(#ws)" stroke={INK} strokeWidth={SW} />
    <line x1={540} y1={300} x2={540} y2={900} stroke="#2a2f3a" strokeWidth={30} />
    {[0, 1].map((i) => { const x = ((i * 600 + t * 120) % 1300) - 100; return <g key={i} fill="white" opacity={0.9}><ellipse cx={x} cy={520 + i * 140} rx={110} ry={40} /><ellipse cx={x + 60} cy={495 + i * 140} rx={70} ry={40} /></g>; })}
    {landing && <g><rect x={300} y={820} width={480} height={80} fill="#555" transform={`translate(0,${-clamp(t / 2) * 60})`} /><line x1={540} y1={830} x2={540} y2={900} stroke="white" strokeWidth={10} strokeDasharray="20 20" /></g>}
    <rect x={0} y={1080} width={1080} height={840} fill="#20242c" />
    <rect x={60} y={1120} width={960} height={260} rx={20} fill="#151820" stroke={INK} strokeWidth={SW} />
    {Array.from({length: 6}, (_, i) => <g key={i}><rect x={100 + i * 150} y={1160} width={120} height={90} rx={10} fill={alarm && i % 2 === 0 && Math.sin(t * 12) > 0 ? '#E3262B' : '#1f6f4a'} /><circle cx={160 + i * 150} cy={1310} r={18} fill={['#ffc83d', '#E3262B', '#39d06a'][i % 3]} /></g>)}
    {alarm && <rect width={1080} height={1920} fill="#E3262B" opacity={0.12 + 0.12 * Math.sin(t * 12)} />}
  </g>
);

const Cabin: React.FC<{t: number; sick?: number; plates?: boolean; attendant?: boolean}> = ({t, sick = 0, plates, attendant}) => {
  const seats = [[200, 1300], [540, 1300], [880, 1300], [200, 1750], [540, 1750], [880, 1750]];
  return <g>
    <rect width={1080} height={1920} fill="#e9e4da" />
    <path d="M0,0 L1080,0 L1080,260 Q540,380 0,260 Z" fill="#d6d0c4" />
    {[160, 540, 920].map((x) => <rect key={x} x={x - 60} y={420} width={120} height={160} rx={60} fill="#9fd6ff" stroke={INK} strokeWidth={6} />)}
    <rect y={1500} width={1080} height={420} fill="#7d8796" />
    {seats.map(([x, y], i) => <g key={i}>
      <rect x={x - 120} y={y - 380} width={240} height={330} rx={40} fill="#2b4f8a" stroke={INK} strokeWidth={SW} />
      <Bean x={x} y={y + 30} s={0.62} t={t} seed={i} mood={i < sick ? 'sick' : plates ? 'happy' : 'neutral'} pose={i < sick ? 'hold' : 'idle'} body={['#e67e22', '#8e44ad', '#16a085', '#c0392b', '#2980b9', '#7f8c8d'][i]} hair={(['short', 'bob', 'spiky', 'bun', 'short', 'bob'] as const)[i]} hairColor={i % 2 ? '#5a3a1a' : INK} />
      {plates && i >= sick && <g transform={`translate(${x},${y - 30})`}><Plate x={0} y={0} s={0.45} food="omelette" /></g>}
    </g>)}
    {attendant && <Bean x={540 + Math.sin(t) * 40} y={1900} s={0.9} t={t} mood="happy" pose="hold" hair="bun" body="#c0392b" />}
  </g>;
};

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><Cockpit t={t} />
    <Bean x={300} y={1900} s={1.1} t={t} mood="neutral" {...PILOT} pose="hold" />
    <Bean x={780} y={1900} s={1.1} t={t} mood="neutral" {...PILOT} pose="hold" seed={2} />
    <Plate x={300} y={1640} s={0.8} food="steak" /><Plate x={780} y={1640} s={0.8} food="fish" />
    <g transform={`translate(540,1500) scale(${pop(fr(t), 0.6)})`}><Label x={0} y={60} text="≠" size={260} color="#E3262B" /></g>
    <Vignette /></Frame>, zoom: 0.08},
  omelette: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d8ffb8" c2="#3f7a2a" rays t={t} />
    <Plate x={540} y={1050} s={2.2 * pop(fr(t), 0.05)} food="omelette" glow="#7bd36b" />
    <Vignette /></Frame>, zoom: 0.12},
  year: {C: ({t}) => <Frame><Defs /><PlainBG c1="#bfe6ff" c2="#4a90d9" />
    <g transform={`scale(${pop(fr(t), 0.05)})`} style={{transformOrigin: '540px 900px'}}><Calendar x={540} y={900} s={1.5} top="FEB" big="1975" /></g>
    <Plane x={540 + (t - 1.4) * 500} y={1500} s={0.9} rot={-6} />
    <Vignette /></Frame>, zoom: 0.07},
  plane: {C: ({t, d}) => {
    const p = clamp(t / d);
    return <Frame><Defs /><PlainBG c1="#e6f4ff" c2="#8cc4f0" />
      <path d="M220,1300 Q540,700 840,1150" fill="none" stroke={INK} strokeWidth={10} strokeDasharray="30 22" opacity={0.6} />
      {[[220, 1300, 'ALASKA'], [840, 1150, 'COPENHAGEN']].map(([x, y, n]) => <g key={n as string}><circle cx={x as number} cy={y as number} r={26} fill="#E3262B" stroke={INK} strokeWidth={6} /><Label x={x as number} y={(y as number) + 90} text={n as string} size={46} /></g>)}
      <Plane x={220 + p * 620} y={1300 - Math.sin(p * Math.PI) * 420 - p * 150} s={0.55} rot={-25 + p * 50} />
      <Vignette /></Frame>;
  }, tr: 'fade', zoom: 0.05},
  breakfast: {C: ({t}) => <Frame><Defs /><Cabin t={t} plates attendant /><Vignette /></Frame>, zoom: 0.06},
  cook: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f5f1e8" c2="#c8bfae" />
    <rect y={1350} width={1080} height={570} fill="#9aa3ad" stroke={INK} strokeWidth={SW} />
    <Bean x={540} y={1700} s={1.6} t={t} mood="neutral" pose="hold" hair="chef" body="#f4f4f4" />
    <circle cx={540 + 55 * 1.6} cy={1700 - 440 * 1.6 + 170 * 1.6} r={60 + Math.sin(t * 8) * 8} fill="none" stroke="#E3262B" strokeWidth={10} />
    <Vignette /></Frame>, tr: 'whip', zoom: 0.1},
  germs: {C: ({t, d}) => <Frame><Defs /><PlainBG c1="#fff2c2" c2="#d9b25e" />
    <Plate x={540} y={1150} s={1.9} food="omelette" />
    {Array.from({length: Math.floor(2 + clamp(t / d) * 16)}, (_, i) => <Germ key={i} x={300 + ((i * 137) % 480)} y={980 + ((i * 89) % 300)} s={0.5 + (i % 3) * 0.15} t={t} />)}
    <Clock x={850} y={520} s={0.9} h={t * 4} m={t * 360} />
    <Vignette /></Frame>, zoom: 0.08},
  sick1: {C: ({t}) => <Frame><Defs /><Cabin t={t} sick={1} /><Vignette /></Frame>, tr: 'cut', zoom: 0.08, oy: 60},
  sick2: {C: ({t, d}) => <Frame><Defs /><Cabin t={t} sick={1 + Math.floor(clamp(t / d) * 6)} /><Vignette /></Frame>, zoom: 0.05},
  hospital: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f3fbff" c2="#bcd9e8" />
    <g transform="translate(540,520)"><rect x={-110} y={-110} width={220} height={220} rx={20} fill="white" stroke={INK} strokeWidth={SW} /><rect x={-30} y={-80} width={60} height={160} fill="#E3262B" /><rect x={-80} y={-30} width={160} height={60} fill="#E3262B" /></g>
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${200 + i * 340},${1350 + (i % 2) * 120})`}>
      <rect x={-150} y={-40} width={300} height={90} rx={16} fill="white" stroke={INK} strokeWidth={SW} /><rect x={-150} y={40} width={20} height={120} fill={INK} /><rect x={130} y={40} width={20} height={120} fill={INK} />
      <g transform="rotate(-90) translate(40,-30)"><Bean x={0} y={0} s={0.45} t={t} mood="sick" seed={i} body="#9fb6c7" /></g>
    </g>)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  scary: {C: ({t}) => <Frame><Defs /><PlainBG c1="#3a2030" c2="#0b0710" rays t={t} />
    <Bean x={540} y={2150} s={2.4} t={t} mood="shock" {...PILOT} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.14},
  cockpit: {C: ({t}) => <Frame><Defs /><Cockpit t={t} alarm />
    <g transform="rotate(-18,300,1900)"><Bean x={300} y={1900} s={1.1} t={t} mood="sick" {...PILOT} /></g>
    <g transform="rotate(16,780,1900)"><Bean x={780} y={1900} s={1.1} t={t} mood="sick" {...PILOT} seed={2} /></g>
    <Vignette /></Frame>, zoom: 0.08},
  skip: {C: ({t}) => <Frame><Defs /><Cockpit t={t} />
    <Bean x={300} y={1900} s={1.1} t={t} mood="happy" {...PILOT} pose="shrug" />
    <Bean x={780} y={1900} s={1.1} t={t} mood="happy" {...PILOT} pose="shrug" seed={2} />
    <Plate x={540} y={1550} s={0.8} food="omelette" />
    {t > 0.2 && <g transform={`translate(540,1550) scale(${pop(fr(t), 0.2) * 0.9})`}><path d="M-120,-120 L120,120 M120,-120 L-120,120" stroke="#E3262B" strokeWidth={34} strokeLinecap="round" /></g>}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  rule: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fff8e6" c2="#e0c48a" />
    <g transform={`scale(${pop(fr(t), 0.05)})`} style={{transformOrigin: '540px 1000px'}}><Paper x={540} y={1000} s={1.4} title="CREW MEAL RULE" sub="effective immediately" stamp={t > 0.8 ? 'OFFICIAL' : undefined} /></g>
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  meals: {C: ({t, T}) => {
    const s0 = T - t; const cop = wordT(tl, 'co-pilot', s0) - s0;
    return <Frame><Defs /><PlainBG c1="#ffffff" c2="#cfd8e3" />
      <line x1={540} y1={300} x2={540} y2={1920} stroke={INK} strokeWidth={8} strokeDasharray="30 20" />
      <Bean x={270} y={1250} s={0.7} t={t} mood="happy" pose="hold" hair="chef" body="#f4f4f4" />
      <Bean x={810} y={1250} s={0.7} t={t} mood="happy" pose="hold" hair="chef" body="#f4f4f4" seed={3} hairColor="#5a3a1a" />
      <Bean x={270} y={1880} s={0.85} t={t} mood="happy" {...PILOT} />
      {t > cop - 0.1 && <Bean x={810} y={1880} s={0.85} t={t} mood="happy" {...PILOT} seed={2} />}
      <Plate x={270} y={1360} s={0.75} food="steak" />{t > cop - 0.1 && <Plate x={810} y={1360} s={0.75} food="fish" />}
      <Label x={270} y={620} text="CAPTAIN" size={64} />{t > cop - 0.1 && <Label x={810} y={620} text="CO-PILOT" size={64} />}
      <Label x={270} y={700} text="cook A" size={44} color="#666" />{t > cop - 0.1 && <Label x={810} y={700} text="cook B" size={44} color="#666" />}
      <Vignette /></Frame>;
  }, zoom: 0.05},
  end: {C: ({t}) => <Frame><Defs /><Cockpit t={t} landing />
    <g transform="rotate(-18,300,1900)"><Bean x={300} y={1900} s={1.1} t={t} mood="sick" {...PILOT} /></g>
    <Bean x={780} y={1900} s={1.1} t={t} mood="smug" {...PILOT} pose="salute" seed={2} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.07},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="Why pilots never share a meal" to={S('year')} color="#1f2a44" />
      <Pill text="300+ PASSENGERS" from={wordT(tl, 'three', S('plane')) - 0.1} to={S('breakfast')} y={0.3} color="#ffffff" />
      <Pill text="HAM & OMELETTE" from={wordT(tl, 'ham') - 0.1} to={S('cook')} y={0.3} />
      <Pill text="ANCHORAGE KITCHEN" from={S('cook') + 0.1} to={wordT(tl, 'infected') - 0.05} y={0.3} color="#ffffff" />
      <Pill text="INFECTED CUT" from={wordT(tl, 'infected') - 0.05} to={S('germs')} y={0.3} color="#ff6b6b" />
      <Pill text="STAPH BACTERIA" from={S('germs') + 0.1} to={S('sick1')} y={0.3} color="#8fe07a" />
      <Counter toVal={196} suffix=" SICK" from={wordT(tl, 'almost') - 0.05} to={S('hospital')} dur={1.6} y={0.3} size={120} />
      <BigText text="140+" sub="IN HOSPITAL" from={S('hospital') + 0.05} to={S('scary')} y={0.33} size={170} />
      <Icon kind="warn" from={S('cockpit') + 0.3} to={S('skip')} x={0.5} y={0.33} size={220} label="NO PILOT" />
      <Icon kind="check" from={S('end') + 0.6} x={0.5} y={0.3} size={200} />
      <Flash at={S('scary')} max={0.5} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'swoosh_up', vol: 0.35}, {at: 0.6, name: 'stamp', vol: 0.6}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('omelette') + 0.05, name: 'impact', vol: 0.55}, {at: S('year') + 0.05, name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'three', S('plane')) - 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'ham') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'infected') - 0.05, name: 'stamp', vol: 0.5});
  for (let k = 0; k < 8; k++) out.push({at: S('germs') + 0.2 + k * 0.3, name: 'blip', vol: 0.22});
  out.push({at: S('sick1') + 0.1, name: 'thud', vol: 0.5});
  for (let k = 0; k < 10; k++) out.push({at: wordT(tl, 'almost') + k * 0.15, name: 'tick', vol: 0.25});
  out.push({at: S('hospital') + 0.05, name: 'impact', vol: 0.45}, {at: S('scary') - 0.6, name: 'riser', vol: 0.4}, {at: S('scary'), name: 'impact', vol: 0.6});
  for (let k = 0; k < 6; k++) out.push({at: S('cockpit') + k * 0.5, name: 'blip', vol: 0.35});
  out.push({at: S('skip') + 0.2, name: 'stamp', vol: 0.6}, {at: S('rule') + 0.8, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'co-pilot', S('meals')) - 0.1, name: 'pop', vol: 0.45}, {at: S('end') + 0.6, name: 'ding', vol: 0.45});
  return out;
};

export const pilotmeals: EpisodeModule = {Visual, sfx};
