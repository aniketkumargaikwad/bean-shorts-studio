import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FPS, Sfx, Timeline, clamp, easeIn, pop, shotOf} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, BeanProps, Calendar, Clock, Defs, Frame, INK, Label, Paper, PlainBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Pill} from '../engine/Overlays';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const STAFF = {hair: 'cap' as const, hairColor: '#1f2a44', body: '#1f2a44', tie: '#E3262B'};

const Platform: React.FC<{t: number; rain?: boolean; dim?: boolean}> = ({t, rain, dim}) => (
  <g>
    <rect width={1080} height={1920} fill={dim ? '#5d6470' : '#e9edf2'} />
    {Array.from({length: 10}, (_, i) => <line key={i} x1={0} y1={200 + i * 90} x2={1080} y2={200 + i * 90} stroke="#000" opacity={0.05} strokeWidth={4} />)}
    <rect x={0} y={150} width={1080} height={40} fill={dim ? '#3a3f48' : '#9aa3ad'} />
    <rect y={1150} width={1080} height={120} fill="#4a4f58" />
    <rect y={1270} width={1080} height={650} fill={dim ? '#7b818c' : '#c9cdd3'} />
    <rect y={1270} width={1080} height={46} fill="#ffc83d" />
    {Array.from({length: 27}, (_, i) => <circle key={i} cx={20 + i * 40} cy={1293} r={7} fill="#d9a520" />)}
    {rain && Array.from({length: 40}, (_, i) => { const y = ((i * 97 + t * 1600) % 2000) - 80; return <line key={i} x1={(i * 61) % 1080} y1={y} x2={(i * 61) % 1080 - 20} y2={y + 70} stroke="#cfe3ff" strokeWidth={4} opacity={0.6} />; })}
  </g>
);

const Board: React.FC<{x: number; y: number; s?: number; time: string; color?: string; sub?: string}> = ({x, y, s = 1, time, color = '#ffb020', sub}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-330} y={-130} width={660} height={260} rx={18} fill="#111" stroke={INK} strokeWidth={SW} />
    <text x={0} y={40} textAnchor="middle" fontFamily="Consolas, 'Courier New', monospace" fontWeight={700} fontSize={140} fill={color}>{time}</text>
    {sub && <text x={0} y={105} textAnchor="middle" fontFamily="Consolas, monospace" fontSize={44} fill="#9aa">{sub}</text>}
  </g>
);

const Bow: React.FC<BeanProps & {deg: number}> = ({deg, ...p}) => <g transform={`rotate(${deg},${p.x},${p.y})`}><Bean {...p} /></g>;
const bowDeg = (t: number, at = 0.2) => 35 * clamp((t - at) / 0.4) * (1 - 0.15 * Math.sin(t * 3));

const BulletTrain: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-900,-220 L300,-220 Q560,-210 760,-40 L780,0 L-900,0 Z" fill="white" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-900} y={-80} width={1660} height={30} fill="#1e5bb8" />
    <path d="M330,-200 Q480,-190 600,-110 L330,-110 Z" fill="#20314f" stroke={INK} strokeWidth={5} />
    {Array.from({length: 7}, (_, i) => <rect key={i} x={-860 + i * 160} y={-180} width={110} height={60} rx={10} fill="#20314f" />)}
  </g>
);

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t}) => <Frame><Defs /><Platform t={t} />
    <Train x={540 + easeIn(clamp((t - 0.5) / 2)) * 1800} y={1150} s={0.9} />
    <Bow x={540} y={1750} s={1.15} t={t} mood="sad" {...STAFF} deg={bowDeg(t, 1.6)} />
    <Vignette /></Frame>, zoom: 0.08},
  date: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffffff" c2="#d7dde6" />
    <g transform={`scale(${pop(fr(t), 0.05)})`} style={{transformOrigin: '540px 900px'}}><Calendar x={540} y={900} s={1.5} top="NOV" big="2017" /></g>
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  sched: {C: ({t}) => <Frame><Defs /><Platform t={t} />
    <Train x={540} y={1150} s={0.9} />
    <Board x={540} y={520} time="9:44:40" sub="SCHEDULED" />
    <Bean x={300} y={1750} s={0.9} t={t} mood="neutral" {...STAFF} pose="point" />
    <Vignette /></Frame>, zoom: 0.07},
  left: {C: ({t}) => <Frame><Defs /><Platform t={t} />
    <Train x={540 + easeIn(clamp(t / 1.4)) * 1900} y={1150} s={0.9} />
    <Board x={540} y={520} time={t < 0.4 ? '9:44:40' : '9:44:20'} color={t < 0.4 ? '#ffb020' : '#ff3b3b'} sub={t < 0.4 ? 'SCHEDULED' : 'DEPARTED'} />
    <Bean x={300} y={1750} s={0.9} t={t} mood="shock" {...STAFF} pose="armsUp" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.06},
  nobody: {C: ({t}) => <Frame><Defs /><Platform t={t} />
    {[0, 1, 2].map((i) => <Bean key={i} x={220 + i * 320} y={1720 + (i % 2) * 60} s={0.8} t={t} mood={i === 1 ? 'smug' : 'neutral'} pose="shrug" body={['#7f8c8d', '#2c3e50', '#95a5a6'][i]} tie={i === 1 ? '#3b82f6' : undefined} hair={(['short', 'bob', 'spiky'] as const)[i]} seed={i} />)}
    <Vignette /></Frame>, zoom: 0.06},
  apology: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fffaf0" c2="#e6dcc6" />
    <g transform={`scale(${pop(fr(t), 0.05)})`} style={{transformOrigin: '540px 820px'}}><Paper x={540} y={820} s={1.15} title="OFFICIAL APOLOGY" sub="for the severe inconvenience" lines={4} rot={2} /></g>
    {[0, 1, 2].map((i) => <Bow key={i} x={220 + i * 320} y={1850} s={0.75} t={t} mood="sad" {...STAFF} deg={bowDeg(t, 0.6 + i * 0.1)} seed={i} />)}
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  bullet: {C: ({t}) => <Frame><Defs /><PlainBG c1="#bfe6ff" c2="#5aa0e6" />
    <g transform="translate(540,600)"><circle r={130} fill="#fff" opacity={0.9} /></g>
    <path d="M-100,1200 L1200,1200" stroke="#555" strokeWidth={14} />
    {Array.from({length: 10}, (_, i) => { const x = ((i * 160 - t * 3000) % 1400 + 1400) % 1400 - 200; return <line key={i} x1={x} y1={900 + i * 30} x2={x + 220} y2={900 + i * 30} stroke="white" strokeWidth={6} opacity={0.7} />; })}
    <BulletTrain x={360 + Math.sin(t * 30) * 2} y={1190} s={0.85} />
    <Vignette /></Frame>, zoom: 0.05},
  year: {C: ({t}) => {
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return <Frame><Defs /><PlainBG c1="#ffffff" c2="#d7dde6" />
      <Calendar x={540} y={900} s={1.4} top={months[Math.min(11, Math.floor(t * 14))]} big="365" />
      <Vignette /></Frame>;
  }, tr: 'cut', zoom: 0.05},
  cert: {C: ({t, d}) => {
    const p = clamp(t / d);
    return <Frame><Defs /><Platform t={t} />
      <Bean x={250} y={1750} s={0.95} t={t} mood="happy" {...STAFF} pose="hold" />
      <Bean x={800} y={1750} s={0.95} t={t} mood={p > 0.6 ? 'smug' : 'worried'} pose={p > 0.6 ? 'point' : 'idle'} hair="short" body="#34495e" tie="#3b82f6" seed={2} />
      <g transform={`translate(${380 + clamp((t - 0.6) / 0.6) * 260},${1420 - Math.sin(clamp((t - 0.6) / 0.6) * Math.PI) * 120}) scale(${0.45})`}><Paper x={0} y={0} title="DELAY" sub="CERTIFICATE" lines={3} stamp="5 MIN" rot={0} /></g>
      <Board x={540} y={520} time="+5 MIN" color="#ff3b3b" sub="DELAYED" />
      <Vignette /></Frame>;
  }, zoom: 0.06},
  promise: {C: ({t}) => <Frame><Defs /><PlainBG c1="#ffe9e9" c2="#c94a4a" rays t={t} />
    <Clock x={540} y={980} s={2.2} h={9} m={44} sec={20 + Math.sin(t * 20) * 2} />
    {t > 0.8 && <path d={`M420,700 L520,880 L470,960 L600,1140 L560,1260`} fill="none" stroke={INK} strokeWidth={14} strokeLinejoin="round" opacity={pop(fr(t), 0.8)} />}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  again: {C: ({t}) => <Frame><Defs /><Platform t={t} />
    <Train x={540 + easeIn(clamp((t - 1.2) / 1.6)) * 1900} y={1150} s={0.9} color="#fffaf0" stripe="#1e5bb8" />
    <g transform={`scale(${pop(fr(t), 0.1)})`} style={{transformOrigin: '540px 560px'}}><Calendar x={540} y={560} s={0.9} top="MAY" big="2018" color="#1e5bb8" /></g>
    <Vignette /></Frame>, tr: 'whip', zoom: 0.06},
  again2: {C: ({t}) => <Frame><Defs /><Platform t={t} />
    {[0, 1, 2].map((i) => <Bow key={i} x={220 + i * 320} y={1800} s={0.85} t={t} mood="sad" {...STAFF} deg={bowDeg(t, 0.05 + i * 0.08)} seed={i} />)}
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  end: {C: ({t}) => <Frame><Defs /><Platform t={t} rain dim />
    <Board x={540} y={520} time="+20 MIN" color="#ff3b3b" sub="DELAYED" />
    <Bean x={540} y={1800} s={1.3} t={t} mood="angry" pose="facepalm" hair="spiky" body="#e67e22" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.08},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="20 seconds early = national apology" to={S('sched')} color="#E3262B" />
      <BigText text="20 SEC" sub="EARLY" from={wordT(tl, 'twenty') - 0.05} to={S('date')} y={0.27} size={160} />
      <Pill text="TSUKUBA EXPRESS" from={wordT(tl, 'tokyo') - 0.2} to={S('sched')} y={0.3} color="#ffffff" />
      <BigText text="0" sub="COMPLAINTS" from={S('nobody') + 0.05} to={S('apology')} y={0.3} size={200} />
      <BigText text="< 1 MIN" sub="AVERAGE DELAY" from={wordT(tl, 'less') - 0.1} to={S('cert')} y={0.27} size={150} />
      <Pill text="DELAY CERTIFICATE" from={wordT(tl, 'certificate') - 0.1} to={S('promise')} y={0.36} />
      <Pill text="BROKEN PROMISE" from={wordT(tl, 'promise') - 0.1} to={S('again')} y={0.3} color="#ff6b6b" />
      <BigText text="25 SEC" sub="EARLY" from={wordT(tl, 'twenty', S('again') + 1) - 0.05} to={S('again2')} y={0.47} size={140} />
      <Pill text="APOLOGY #2" from={S('again2') + 0.05} to={S('end')} y={0.3} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.4, name: 'whoosh', vol: 0.5}, {at: wordT(tl, 'twenty') - 0.05, name: 'stamp', vol: 0.55}, {at: wordT(tl, 'apologized'), name: 'ding', vol: 0.35}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('date') + 0.05, name: 'pop', vol: 0.5}, {at: S('sched') + 0.1, name: 'blip', vol: 0.4});
  out.push({at: S('left') + 0.4, name: 'stamp', vol: 0.6}, {at: S('left') + 0.3, name: 'whoosh', vol: 0.55});
  out.push({at: S('nobody') + 0.05, name: 'pop', vol: 0.45}, {at: S('apology') + 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('bullet'), name: 'whoosh', vol: 0.6}, {at: wordT(tl, 'less') - 0.1, name: 'stamp', vol: 0.5});
  for (let k = 0; k < 10; k++) out.push({at: S('year') + k * 0.07, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'certificate') - 0.1, name: 'pop', vol: 0.45}, {at: S('promise') + 0.8, name: 'impact', vol: 0.55});
  out.push({at: S('again') + 0.1, name: 'pop', vol: 0.45}, {at: S('again') + 1.2, name: 'whoosh', vol: 0.5}, {at: S('again2') + 0.05, name: 'ding', vol: 0.35});
  out.push({at: S('end') + 0.1, name: 'thud', vol: 0.4});
  return out;
};

export const japantrain: EpisodeModule = {Visual, sfx};
