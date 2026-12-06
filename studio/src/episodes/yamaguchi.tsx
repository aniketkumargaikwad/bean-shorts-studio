import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FPS, Sfx, Timeline, clamp, easeOut, pop, shotOf} from '../engine/kit';
import {Shots2D, ShotDef} from '../engine/Shots2D';
import {Bean, BeanProps, Calendar, Defs, Frame, INK, Label, Paper, PlainBG, SkyBG, SW, Train, Vignette} from '../engine/Toon';
import {Banner, BigText, Counter, Flash, Pill} from '../engine/Overlays';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const fr = (t: number) => Math.round(t * FPS);
const HERO = {hair: 'short' as const, body: '#5d6670', tie: '#2c3e50'};

/** Hero with head bandages. */
const Hero: React.FC<Partial<BeanProps> & {x: number; y: number; t: number; bandage?: boolean}> = ({bandage, ...p}) => {
  const s = p.s ?? 1;
  return <g>
    <Bean {...HERO} {...p} />
    {bandage && <g transform={`translate(${p.x},${p.y - 440 * s}) scale(${s})`}>
      <path d="M-105,-110 Q0,-150 105,-110 L100,-80 Q0,-118 -100,-80 Z" fill="white" stroke={INK} strokeWidth={5} />
      <path d="M40,-30 L95,-50 L100,-20 L45,0 Z" fill="white" stroke={INK} strokeWidth={5} />
    </g>}
  </g>;
};

const Shipyard: React.FC<{t: number; burnt?: boolean}> = ({t, burnt}) => (
  <g>
    <SkyBG t={t} top={burnt ? '#7d6b5d' : '#7fbfe8'} bottom={burnt ? '#c9a98a' : '#e1f2fb'} ground="#8a8f99" hills={burnt ? '#6b5a4d' : '#6f8fa8'} horizon={1250} sun={!burnt} clouds={!burnt} />
    {[180, 820].map((x, i) => <g key={x} stroke={INK} strokeWidth={8} fill="none"><line x1={x} y1={1250} x2={x} y2={620 + i * 60} /><line x1={x - 60} y1={640 + i * 60} x2={x + 260 - i * 520} y2={640 + i * 60} /><line x1={x + 200 - i * 400} y1={640 + i * 60} x2={x + 200 - i * 400} y2={820 + i * 60} /></g>)}
    <rect y={1250} width={1080} height={50} fill="#5b7fa0" />
  </g>
);

const Office: React.FC<{flash?: number}> = ({flash = 0}) => (
  <g>
    <rect width={1080} height={1920} fill="#d9cbb3" />
    <rect x={560} y={360} width={420} height={520} fill={flash > 0 ? '#ffffff' : '#a9d3ef'} stroke={INK} strokeWidth={SW} />
    <line x1={770} y1={360} x2={770} y2={880} stroke={INK} strokeWidth={SW} /><line x1={560} y1={620} x2={980} y2={620} stroke={INK} strokeWidth={SW} />
    <rect y={1380} width={1080} height={540} fill="#8a6a4a" />
    <rect x={120} y={1300} width={840} height={60} fill="#6b4a2f" stroke={INK} strokeWidth={SW} />
    {flash > 0 && <rect width={1080} height={1920} fill="white" opacity={flash} />}
  </g>
);

const Dove: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x},${y + Math.sin(t * 2) * 15}) scale(${s})`}>
    <path d={`M0,0 Q-60,${-60 - Math.sin(t * 6) * 30} -140,-40 Q-70,-10 -30,10 Z`} fill="white" stroke={INK} strokeWidth={5} />
    <path d="M-40,10 Q20,-30 80,-10 L110,-20 L95,0 Q60,30 -10,30 Z" fill="white" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <circle cx={78} cy={-10} r={4} fill={INK} />
  </g>
);

const RouteMap: React.FC<{t: number; d: number; travel?: boolean}> = ({t, d, travel}) => {
  const p = travel ? clamp(t / d) : 0;
  const A = [760, 820], B = [260, 1150];
  return <g>
    <PlainBG c1="#eaf2f7" c2="#9fbccf" />
    <path d="M900,300 C780,520 860,700 700,860 C560,1000 420,1040 300,1120 C220,1170 200,1260 250,1330" fill="none" stroke="#7d9fb5" strokeWidth={70} strokeLinecap="round" opacity={0.5} />
    <path d={`M${A[0]},${A[1]} Q520,1080 ${B[0]},${B[1]}`} fill="none" stroke={INK} strokeWidth={10} strokeDasharray="26 18" />
    {[[A, 'HIROSHIMA'], [B, 'NAGASAKI']].map(([pt, n]) => <g key={n as string}><circle cx={(pt as number[])[0]} cy={(pt as number[])[1]} r={30} fill="#E3262B" stroke={INK} strokeWidth={6} /><Label x={(pt as number[])[0]} y={(pt as number[])[1] - 60} text={n as string} size={56} /></g>)}
    <g transform={`translate(${A[0] + (B[0] - A[0]) * p},${A[1] + (B[1] - A[1]) * p + Math.sin(p * Math.PI) * 90}) scale(0.22)`}><Train x={0} y={0} /></g>
  </g>;
};

const shots = (tl: Timeline): Record<string, ShotDef> => ({
  hook: {C: ({t, d}) => <Frame><Defs /><RouteMap t={t} d={d} /><Vignette /></Frame>, zoom: 0.06},
  train1: {C: ({t, d}) => <Frame><Defs /><RouteMap t={t} d={d} travel /><Vignette /></Frame>, zoom: 0.04},
  date: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f4efe6" c2="#c9bfae" />
    <g transform={`scale(${pop(fr(t), 0.05)})`} style={{transformOrigin: '540px 900px'}}><Calendar x={540} y={900} s={1.5} top="AUG 6" big="1945" color="#5d6670" /></g>
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  trip: {C: ({t}) => <Frame><Defs /><Shipyard t={t} />
    <Hero x={540} y={1720} s={1.25} t={t} mood="neutral" pose="hold" />
    <g transform="translate(540,1500)"><rect x={-70} y={-10} width={140} height={100} rx={10} fill="#6b4a2f" stroke={INK} strokeWidth={SW} /></g>
    <Vignette /></Frame>, zoom: 0.07},
  walk: {C: ({t}) => <Frame><Defs /><Shipyard t={t} />
    <Hero x={240 + t * 120} y={1700} s={0.95} t={t} mood="happy" pose="walk" />
    <Vignette /></Frame>, zoom: 0.05},
  flash: {C: ({t}) => <Frame><Defs /><Shipyard t={t} />
    <Hero x={540} y={1700} s={0.95} t={t} mood="shock" pose="armsUp" />
    <rect width={1080} height={1920} fill="white" opacity={clamp(1 - (t - 0.15) / 1.6)} />
    </Frame>, tr: 'cut', zoom: 0.04},
  blast: {C: ({t}) => <Frame><Defs /><Shipyard t={t} burnt />
    {[0, 1, 2].map((i) => { const k = clamp((t - i * 0.25) / 1.2); return <circle key={i} cx={1000} cy={700} r={easeOut(k) * 1400} fill="none" stroke="white" strokeWidth={40 * (1 - k)} opacity={1 - k} />; })}
    <g transform={`rotate(${-80 * easeOut(clamp((t - 0.3) / 0.4))},540,1700)`}><Hero x={540} y={1700} s={0.95} t={t} mood="shock" /></g>
    <Vignette /></Frame>, zoom: 0.06},
  hurt: {C: ({t}) => <Frame><Defs /><PlainBG c1="#d8cfc4" c2="#7d6f62" />
    <Hero x={540} y={2050} s={2.1} t={t} mood="worried" bandage />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  shelter: {C: ({t}) => <Frame><Defs /><PlainBG c1="#4a4250" c2="#151218" />
    <path d="M0,700 Q540,380 1080,700 L1080,1920 L0,1920 Z" fill="#2b2630" />
    <Hero x={540} y={1650} s={1} t={t} mood="sleep" pose="sit" bandage />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  train2: {C: ({t}) => <Frame><Defs /><SkyBG t={t * 3} top="#9bc4e0" bottom="#e6f0f5" ground="#7a9a5a" hills="#5f7f4a" horizon={1200} />
    {Array.from({length: 8}, (_, i) => { const x = ((i * 170 - t * 900) % 1360 + 1360) % 1360 - 140; return <rect key={i} x={x} y={1240} width={60} height={14} fill="#5a4a3a" />; })}
    <Train x={560} y={1250} s={0.8} color="#3d4a3a" stripe="#c9a43a" />
    <Vignette /></Frame>, zoom: 0.05},
  work: {C: ({t}) => <Frame><Defs /><Office />
    <Hero x={540} y={1740} s={1.15} t={t} mood="neutral" bandage pose="hold" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  boss: {C: ({t}) => <Frame><Defs /><Office />
    <Hero x={290} y={1740} s={1.05} t={t} mood="worried" bandage pose="point" />
    <Bean x={800} y={1740} s={1.05} t={t} mood="neutral" hair="bald" body="#2c3e50" tie="#7a1f1f" seed={3} />
    <g transform={`translate(540,520) scale(${pop(fr(t), 0.3)})`}>
      <path d="M-260,-150 L260,-150 Q300,-150 300,-110 L300,90 Q300,130 260,130 L-60,130 L-140,220 L-120,130 L-260,130 Q-300,130 -300,90 L-300,-110 Q-300,-150 -260,-150 Z" fill="white" stroke={INK} strokeWidth={SW} />
      <Label x={0} y={-30} text="1 BOMB" size={80} /><Label x={0} y={70} text="= 1 CITY" size={80} color="#c0392b" />
    </g>
    <Vignette /></Frame>, zoom: 0.06},
  impossible: {C: ({t}) => <Frame><Defs /><Office />
    <Bean x={540} y={2000} s={2} t={t} mood="smug" pose="shrug" hair="bald" body="#2c3e50" tie="#7a1f1f" seed={3} />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.1},
  flash2: {C: ({t}) => <Frame><Defs /><Office flash={clamp(1 - (t - 0.25) / 1.8) * (t > 0.25 ? 1 : 0)} />
    <Hero x={290} y={1740} s={1.05} t={t} mood="shock" bandage pose="armsUp" />
    <Bean x={800} y={1740} s={1.05} t={t} mood="shock" hair="bald" body="#2c3e50" tie="#7a1f1f" pose="armsUp" seed={3} />
    {t > 0.25 && <rect width={1080} height={1920} fill="white" opacity={clamp(1 - (t - 0.25) / 1.4)} />}
    </Frame>, zoom: 0.05},
  again: {C: ({t}) => <Frame><Defs /><PlainBG c1="#f4efe6" c2="#a99c8a" />
    <Hero x={540} y={1800} s={1.4} t={t} mood="worried" bandage pose="idle" />
    <Vignette /></Frame>, tr: 'cut', zoom: 0.08},
  old: {C: ({t}) => <Frame><Defs /><SkyBG t={t} top="#8fd0ff" bottom="#fff4dc" ground="#9bd16a" hills="#7fbf5a" />
    {Array.from({length: 9}, (_, i) => <g key={i} transform={`translate(${80 + i * 115},${1500 + (i % 2) * 60})`}><line x1={0} y1={0} x2={0} y2={-60} stroke="#3f7a2a" strokeWidth={6} /><circle cy={-70} r={18} fill={['#ff8fab', '#ffd23d', '#ffffff'][i % 3]} stroke={INK} strokeWidth={4} /></g>)}
    <Bean x={540} y={1700} s={1.2} t={t} mood="happy" hair="short" hairColor="#e8e8e8" body="#7a8a6a" pose="wave" />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.06},
  end: {C: ({t}) => <Frame><Defs /><PlainBG c1="#fffdf6" c2="#d8ccb6" />
    <g transform={`scale(${pop(fr(t), 0.1)})`} style={{transformOrigin: '540px 1000px'}}><Paper x={540} y={1000} s={1.3} title="RECOGNIZED" sub="survivor of both bombings" lines={3} rot={-2} stamp={t > 1.6 ? 'BOTH' : undefined} stampColor="#5d6670" /></g>
    <Dove x={760} y={520} s={1.2} t={t} />
    <Vignette /></Frame>, tr: 'fade', zoom: 0.05},
});

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <Shots2D tl={tl} shots={shots(tl)} />
      <Banner text="He survived BOTH atomic bombs" to={S('date')} color="#2c3e50" />
      <Pill text="TSUTOMU YAMAGUCHI" from={wordT(tl, 'tsutomu') - 0.05} to={S('walk')} y={0.3} color="#ffffff" />
      <Pill text="SHIP ENGINEER" from={wordT(tl, 'engineer') - 0.1} to={S('walk')} y={0.37} />
      <Pill text="LAST DAY OF HIS TRIP" from={S('walk') + 0.05} to={S('flash')} y={0.3} color="#ffffff" />
      <BigText text="3 KM" sub="FROM THE BLAST" from={wordT(tl, 'three', S('blast')) - 0.05} to={S('hurt')} y={0.3} size={170} />
      <Pill text="NAGASAKI" from={S('train2') + 0.3} to={S('work')} y={0.3} color="#ffffff" />
      <Calendar2 tl={tl} />
      <BigText text="IMPOSSIBLE" from={wordT(tl, 'impossible') - 0.05} to={S('flash2')} y={0.3} size={130} color="#ff6b6b" />
      <BigText text="AGAIN" sub="3 KM AWAY" from={S('again') + 0.05} to={S('old')} y={0.3} size={170} />
      <Counter toVal={93} suffix=" YEARS" from={wordT(tl, 'ninety') - 0.1} to={S('end')} dur={1.4} y={0.3} size={120} />
      <Flash at={S('flash')} max={0.9} dur={0.4} />
      <Flash at={S('flash2') + 0.25} max={0.9} dur={0.4} />
    </AbsoluteFill>
  );
};

const Calendar2: React.FC<{tl: Timeline}> = ({tl}) => {
  const S = shotOf(tl, 'work').s;
  return <Pill text="AUGUST 9" from={S + 0.1} to={shotOf(tl, 'boss').s} y={0.3} color="#ffffff" />;
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.05, name: 'blip', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.22}));
  out.push({at: S('train1') + 0.1, name: 'whoosh', vol: 0.35}, {at: S('date') + 0.05, name: 'pop', vol: 0.4});
  out.push({at: S('flash') - 0.8, name: 'riser', vol: 0.35}, {at: S('flash'), name: 'impact', vol: 0.75});
  out.push({at: wordT(tl, 'three', S('blast')) - 0.05, name: 'thud', vol: 0.5});
  out.push({at: S('boss') + 0.3, name: 'pop', vol: 0.4}, {at: wordT(tl, 'impossible') - 0.05, name: 'stamp', vol: 0.5});
  out.push({at: S('flash2') - 0.5, name: 'riser', vol: 0.35}, {at: S('flash2') + 0.25, name: 'impact', vol: 0.75});
  out.push({at: S('again') + 0.05, name: 'thud', vol: 0.45});
  for (let k = 0; k < 9; k++) out.push({at: wordT(tl, 'ninety') + k * 0.15, name: 'tick', vol: 0.2});
  out.push({at: S('end') + 1.6, name: 'stamp', vol: 0.45}, {at: S('end') + 1.7, name: 'ding', vol: 0.35});
  return out;
};

export const yamaguchi: EpisodeModule = {Visual, sfx, music: {file: 'music/curious_100bpm.wav', vol: 0.07}};
