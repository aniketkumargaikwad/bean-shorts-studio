import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeInOut, easeOut, lerp, prog, shotOf} from '../engine/kit';
import {Box, CameraRig, Lights, Tree} from '../engine/World';
import {Banner, BigText, Burst, Counter, Flash, Icon, Pill} from '../engine/Overlays';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const LAKE = 2.6, STEP = LAKE / 3;
const ATL = [-17.5, -15.5, -13.5], PAC = [13.5, 15.5, 17.5];
const terrainH = (x: number) => (Math.abs(x) > 19 ? -1.5 : 0.6 + 5.2 * Math.exp(-((x / 8.5) ** 2)) + 1.2 * Math.sin(x * 0.8) * Math.exp(-((x / 11) ** 2)));

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [-9, 4.5, 9], look: [-15.5, 1.4, 0], drift: [-2, -0.5, -1]},
  {shot: 'y1914', pos: [0, 16, 34], look: [0, 1, -3], drift: [0, -2, -4], cut: true},
  {shot: 'land', pos: [-8, 6, 16], look: [0, 4, -4], drift: [12, 0, 0]},
  {shot: 'french', pos: [0, 5, 13], look: [0, 3, -4], drift: [0, -0.5, -2]},
  {shot: 'dam', pos: [-6, 5, 13], look: [-12.5, 2, 0], drift: [-1, 0, -1]},
  {shot: 'flood', pos: [0, 10, 26], look: [0, 2, -3], drift: [0, 1, 0]},
  {shot: 'biggest', pos: [8, 14, 24], look: [0, 2, -4], drift: [-16, -2, 0]},
  {shot: 'stairs', pos: [-9, 5, 11], look: [-15.5, 1.2, 0], drift: [-2, 0, -1]},
  {shot: 'enter', pos: [-14, 3.5, 9], look: [-19, 0.5, 0], drift: [1, 0, -1]},
  {shot: 'valves', pos: [-13, 2.2, 6.5], look: [-17.5, 0.4, 0], drift: [0, 0.5, -0.5]},
  {shot: 'rise', pos: [-14, 3.5, 7], look: [-17.5, 1.2, 0], drift: [0, 0.5, 0]},
  {shot: 'next', pos: [-9, 5, 11], look: [-15.5, 1.6, 0], drift: [1, 0.5, 0]},
  {shot: 'cross', pos: [0, 12, 30], look: [0, 2, 0], drift: [8, -2, 0], fly: 0.6},
  {shot: 'water', pos: [10, 5, 14], look: [17, 0.8, 0], drift: [2, 0, -1]},
  {shot: 'title', pos: [0, 18, 38], look: [0, 1.5, -3], drift: [0, -3, -4]},
];

const Ship: React.FC<{x: number; y: number}> = ({x, y}) => (
  <group position={[x, y, 0]}>
    <mesh position={[0, 0.12, 0]} castShadow><boxGeometry args={[1.6, 0.36, 0.55]} /><meshStandardMaterial color="#c0392b" /></mesh>
    <mesh position={[0, 0.34, 0]} castShadow><boxGeometry args={[1.64, 0.1, 0.58]} /><meshStandardMaterial color="#1d1d22" /></mesh>
    {[-0.45, -0.1, 0.25].map((cx, i) => <Box key={i} p={[cx, 0.5, 0]} s={[0.3, 0.22, 0.45]} c={['#2e86de', '#f39c12', '#27ae60'][i]} />)}
    <Box p={[0.6, 0.62, 0]} s={[0.3, 0.46, 0.45]} c="#f4f4f4" />
    <mesh position={[0.6, 0.98, 0]}><cylinderGeometry args={[0.06, 0.08, 0.3, 10]} /><meshStandardMaterial color="#222" /></mesh>
  </group>
);

const Water: React.FC<{x0: number; x1: number; top: number; bottom?: number; z0?: number; z1?: number; o?: number}> = ({x0, x1, top, bottom = -0.6, z0 = -1.1, z1 = 1.1, o = 0.75}) =>
  top - bottom < 0.01 ? null : <mesh position={[(x0 + x1) / 2, (top + bottom) / 2, (z0 + z1) / 2]}><boxGeometry args={[x1 - x0, top - bottom, z1 - z0]} /><meshStandardMaterial color="#2f8fe0" transparent opacity={o} roughness={0.15} metalness={0.1} /></mesh>;

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const inS = (a: string, b?: string) => t >= S(a).s && t < (b ? S(b).s : 1e9);

  const built = t >= S('stairs').s || t < S('y1914').s; // locks exist in hook teaser & after stairs
  const lockRise = t < S('y1914').s ? 1 : easeOut(prog(t, S('stairs').s + 0.4, 1.2));
  const damH = t < S('y1914').s ? 1 : easeOut(prog(t, S('dam').s + 0.6, 1.3));
  const lakeLevel = t < S('y1914').s ? LAKE : lerp(0.6, LAKE, easeInOut(prog(t, S('flood').s + 0.2, 2.6)));
  const trench = inS('french', 'dam') ? easeOut(prog(t, S('french').s + 0.2, 1.2)) * (1 - easeOut(prog(t, S('french').s + 2.0, 1.0))) : 0;

  // chamber levels + ship path
  let L = [0, STEP, 2 * STEP], P = [2 * STEP, STEP, 0];
  let sx = -26, sy = 0;
  const g = [true, true, true, true]; // atlantic gates closed?
  if (t < S('y1914').s) { sx = ATL[1]; L[1] = lerp(STEP, 2 * STEP, easeInOut(prog(t, 0.5, 3.5))); sy = L[1]; }
  if (inS('enter', 'valves')) { const p = easeInOut(prog(t, S('enter').s, 2.4)); sx = lerp(-25, ATL[0], p); sy = 0; g[0] = t > S('enter').s + 2.6; if (!g[0]) {/* open */} }
  if (inS('valves', 'next')) { sx = ATL[0]; L[0] = lerp(0, STEP, easeInOut(prog(t, S('valves').s + 1.2, S('next').s - S('valves').s - 1.2))); sy = L[0]; }
  if (inS('next', 'cross')) {
    const tt = t - S('next').s; L[0] = STEP;
    if (tt < 0.9) { sx = lerp(ATL[0], ATL[1], easeInOut(clamp((tt - 0.2) / 0.7))); sy = STEP; }
    else if (tt < 1.6) { sx = ATL[1]; L[1] = lerp(STEP, 2 * STEP, (tt - 0.9) / 0.7); sy = L[1]; }
    else if (tt < 2.0) { L[1] = 2 * STEP; sx = lerp(ATL[1], ATL[2], easeInOut((tt - 1.6) / 0.4)); sy = 2 * STEP; }
    else { L[1] = 2 * STEP; sx = ATL[2]; L[2] = lerp(2 * STEP, LAKE, clamp((tt - 2.0) / 0.6)); sy = L[2]; }
  }
  if (inS('cross', 'water')) {
    const tt = t - S('cross').s; L = [STEP, 2 * STEP, LAKE];
    if (tt < 1.8) { sx = lerp(ATL[2], PAC[0], easeInOut(tt / 1.8)); sy = LAKE; }
    else { const k = clamp((tt - 1.8) / 1.4); const idx = Math.min(3, Math.floor(k * 4)); sx = lerp(PAC[0], 21, easeInOut(k)); sy = LAKE - idx * STEP; P = [Math.min(2 * STEP, sy), Math.min(STEP, sy), 0]; }
  }
  if (t >= S('water').s) { sx = 22 + (t - S('water').s) * 0.5; sy = 0; L = [STEP, 2 * STEP, LAKE]; }
  const gateOpen = (x: number) => Math.abs(sx - x) < 1.1;

  const terrain = useMemo(() => Array.from({length: 84}, (_, i) => { const x = -21 + i * 0.5; return {x, h: terrainH(x)}; }), []);
  const flowOn = inS('valves', 'rise') && t > S('valves').s + 0.6;
  const outflow = inS('water', 'title');

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} fov={40} shake={inS('french', 'dam') && t > S('french').s + 2.0 && t < S('french').s + 2.6 ? 0.1 : 0} />
      <Lights sun={[-10, 30, 18]} intensity={2.4} shadowSize={35} />
      <fog attach="fog" args={['#cfe9f7', 40, 110]} />
      {/* oceans */}
      <Water x0={-60} x1={-18.5} top={0} bottom={-3} z0={-40} z1={8} o={0.85} />
      <Water x0={18.5} x1={60} top={0} bottom={-3} z0={-40} z1={8} o={0.85} />
      <Box p={[0, -3.2, -10]} s={[120, 0.4, 60]} c="#c9b27a" tex="soil" tile={6} />
      {/* terrain (voxel columns behind the canal) */}
      {terrain.map(({x, h}) => h > -1 && <group key={x}>
        <Box p={[x, (h - 3) / 2, -5]} s={[0.52, h + 3, 8]} c={h > 3.5 ? '#5f9f4a' : '#7cb85a'} r={1} tex="grass" tile={3} />
        <Box p={[x, (h - 3) / 2, -0.95]} s={[0.52, h + 3, 0.1]} c="#8a6a45" r={1} shadow={false} tex="soil" tile={2} />
      </group>)}
      {/* front land strips for the canal walls */}
      {Array.from({length: 14}, (_, i) => <Tree key={i} p={[-10 + i * 1.6, terrainH(-10 + i * 1.6) + 0.05, -4 - (i % 3)]} s={0.7} />)}
      {/* french trench + landslide */}
      {trench > 0 && <group>
        <Box p={[0, 3.2, -0.85]} s={[3 * trench + 0.01, 6.6, 0.15]} c="#2e2014" shadow={false} />
        {t > S('french').s + 2.0 && Array.from({length: 8}, (_, i) => <Box key={i} p={[(i - 4) * 0.35, 6.4 - easeOut(prog(t, S('french').s + 2 + i * 0.05, 0.6)) * 5, -0.7]} s={[0.5, 0.5, 0.5]} c="#7a5a3a" />)}
      </group>}
      {/* Gatun dam */}
      <Box p={[-12.5, -0.3 + (LAKE + 1.2) * damH / 2, 0]} s={[1.2, (LAKE + 1.2) * damH + 0.01, 4]} c="#a8a8a0" tex="concrete" />
      {/* lake */}
      {(t < S('y1914').s || t >= S('flood').s) && <Water x0={-12} x1={12.5} top={lakeLevel} bottom={-0.6} z0={-1.1} z1={1.4} o={0.8} />}
      {(t < S('y1914').s || t >= S('flood').s) && <Water x0={-12} x1={12.5} top={lakeLevel} bottom={lakeLevel - 0.01} z0={-9} z1={-1.1} o={0.75} />}
      {/* locks */}
      {built && <group scale={[1, Math.max(0.02, lockRise), 1]}>
        {[ATL, PAC].map((side, si) => side.map((cx, i) => {
          const lvl = si === 0 ? L[i] : P[i];
          return <group key={`${si}-${i}`}>
            <Box p={[cx, 1.4, -1.2]} s={[2, 4, 0.2]} c="#b9b8b2" tex="concrete" />
            <Box p={[cx, -0.7, 0]} s={[2, 0.2, 2.4]} c="#9a9a94" tex="concrete" />
            <Box p={[cx, 1.4, 1.2]} s={[2, 4, 0.2]} c="#b9b8b2" o={0.22} shadow={false} />
            <Water x0={cx - 0.98} x1={cx + 0.98} top={lvl} />
          </group>;
        }))}
        {[-18.5, -16.5, -14.5, -12.5 + 0.7, 12.5 - 0.7, 14.5, 16.5, 18.5].map((gx, i) => (
          <Box key={'g' + i} p={[gx, gateOpen(gx) ? -2 : 1.3, 0]} s={[0.14, 3.8, 2.2]} c="#3d4652" m={0.4} />
        ))}
      </group>}
      {/* culverts / gravity flow */}
      {flowOn && Array.from({length: 14}, (_, i) => { const k = (t * 1.2 + i / 14) % 1; return <mesh key={i} position={[lerp(-12.8, ATL[0], k), lerp(LAKE - 0.3, -0.5, Math.min(1, k * 1.4)), -0.9]}><sphereGeometry args={[0.13, 8, 6]} /><meshBasicMaterial color="#8fd8ff" /></mesh>; })}
      {flowOn && <Box p={[(ATL[0] - 12.8) / 2, -0.5, -0.9]} s={[Math.abs(ATL[0] + 12.8), 0.1, 0.1]} c="#5aa9e6" o={0.6} shadow={false} />}
      {outflow && Array.from({length: 18}, (_, i) => { const k = (t * 0.9 + i / 18) % 1; return <mesh key={'o' + i} position={[lerp(12.6, 24, k), lerp(LAKE, 0, Math.min(1, k * 1.2)) + 0.2, 0.5 - (i % 3) * 0.4]}><sphereGeometry args={[0.16, 8, 6]} /><meshBasicMaterial color="#8fd8ff" /></mesh>; })}
      <Ship x={sx} y={sy} />
      {/* 26 m marker */}
      {(t < S('y1914').s || inS('next', 'cross')) && <group position={[-19.6, 0, 1.4]}>
        <Box p={[0, LAKE / 2, 0]} s={[0.06, LAKE, 0.06]} c="#ffc83d" e="#ffc83d" ei={0.9} shadow={false} />
        {[0, LAKE].map((y) => <Box key={y} p={[0, y, 0]} s={[0.5, 0.06, 0.06]} c="#ffc83d" e="#ffc83d" ei={0.9} shadow={false} />)}
      </group>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#5fb4f2 0%, #a8dcff 50%, #e6f5ff 75%)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [-9, 4.5, 9]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="Ships climb a mountain of water here" to={S('y1914')} color="#1e6fb8" />
      <BigText text="26 M" sub="NO PUMPS" from={wordT(tl, 'twenty') - 0.05} to={S('y1914')} x={0.5} y={0.27} size={160} />
      <BigText text="1914" from={S('y1914') + 0.05} to={S('land')} y={0.25} size={150} />
      <Pill text="ATLANTIC" from={S('y1914') + 0.6} to={S('land')} x={0.25} y={0.36} color="#ffffff" size={42} />
      <Pill text="PACIFIC" from={S('y1914') + 0.6} to={S('land')} x={0.75} y={0.36} color="#ffffff" size={42} />
      <Pill text="HIGHER THAN THE SEA" from={S('land') + 0.2} to={S('french')} y={0.3} />
      <Icon kind="cross" from={wordT(tl, 'failed') - 0.1} to={S('dam')} x={0.5} y={0.3} size={200} label="FAILED" />
      <Pill text="GATUN DAM" from={S('dam') + 0.6} to={S('flood')} y={0.3} />
      <Pill text="GATUN LAKE" from={S('flood') + 1.0} to={S('biggest')} y={0.3} color="#8fd8ff" />
      <Pill text="BIGGEST MAN-MADE LAKE" from={S('biggest') + 0.1} to={S('stairs')} y={0.3} size={46} />
      <Pill text="LOCKS" from={wordT(tl, 'locks') - 0.1} to={S('enter')} y={0.3} />
      <Pill text="GATES CLOSE" from={wordT(tl, 'gates', S('enter')) - 0.1} to={S('valves')} y={0.3} color="#ffffff" />
      <Pill text="GRAVITY ONLY" from={wordT(tl, 'gravity') - 0.1} to={S('rise')} y={0.3} color="#8fd8ff" />
      <Counter toVal={3} suffix=" STEPS UP" from={wordT(tl, 'three', S('next')) - 0.6} to={S('cross')} dur={0.6} y={0.3} size={120} />
      <Pill text="3 STEPS DOWN" from={wordT(tl, 'three', S('cross')) - 0.1} to={S('water')} y={0.3} />
      <BigText text="50 MILLION" sub="GALLONS PER SHIP" from={wordT(tl, 'fifty') - 0.1} to={S('title')} y={0.27} size={120} />
      <Flash at={S('title')} />
      <Burst at={S('title')} y={0.3} r={360} />
      <BigText text="PANAMA CANAL" sub="82 km · opened 1914" from={S('title')} y={0.3} size={120} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: wordT(tl, 'twenty') - 0.05, name: 'stamp', vol: 0.55}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.26}));
  out.push({at: S('y1914') + 0.05, name: 'pop', vol: 0.45}, {at: S('land') + 0.2, name: 'pop', vol: 0.4});
  out.push({at: S('french') + 2.0, name: 'thud', vol: 0.7}, {at: wordT(tl, 'failed') - 0.1, name: 'stamp', vol: 0.6});
  out.push({at: S('dam') + 0.6, name: 'thud', vol: 0.6}, {at: S('flood') + 0.2, name: 'riser', vol: 0.35}, {at: S('biggest') + 0.1, name: 'pop', vol: 0.45});
  for (let i = 0; i < 6; i++) out.push({at: S('stairs') + 0.4 + i * 0.15, name: 'blip', vol: 0.25});
  out.push({at: S('enter') + 2.6, name: 'thud', vol: 0.55}, {at: wordT(tl, 'gravity') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('valves') + 0.8, name: 'whoosh', vol: 0.4}, {at: S('valves') + 2.0, name: 'whoosh', vol: 0.35});
  [0.2, 1.6, 2.0].forEach((d) => out.push({at: S('next') + d, name: 'thud', vol: 0.45}));
  out.push({at: S('next') + 2.6, name: 'ding', vol: 0.4});
  for (let i = 0; i < 4; i++) out.push({at: S('cross') + 1.8 + i * 0.35, name: 'blip', vol: 0.3});
  out.push({at: wordT(tl, 'fifty') - 0.1, name: 'impact', vol: 0.5});
  out.push({at: S('title') - 1.4, name: 'riser', vol: 0.45}, {at: S('title'), name: 'impact', vol: 0.8}, {at: S('title') + 0.05, name: 'ding', vol: 0.45});
  return out;
};

export const panama: EpisodeModule = {Visual, sfx};
