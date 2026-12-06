import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeIn, easeOut, prog, rng, shotOf} from '../engine/kit';
import {Arrow3D, Box, CameraRig, GridFloor, Lights} from '../engine/World';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const TRACK_LEN = 60, SLEEPER_GAP = 0.65;

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [1.6, 0.9, 6], look: [0, 0, -6], drift: [-0.6, 0.3, -1]},
  {shot: 'derail', pos: [5, 3, 8], look: [0, -0.3, -3], drift: [-1, 0, -1], cut: true},
  {shot: 'name', pos: [3.2, 1.5, 5], look: [0, -0.6, -1], drift: [-1, 0, -0.5], cut: true},
  {shot: 'weight', pos: [5, 3, 9], look: [0, 0.5, -4], drift: [-1, 0, -1]},
  {shot: 'sleepers', pos: [0.5, 0.6, 5.5], look: [0, -0.6, 0], drift: [0, 0, -0.5], cut: true},
  {shot: 'spread', pos: [0, -0.4, 8.5], look: [0, -1.2, 0], drift: [0, 0, -0.8]},
  {shot: 'why', pos: [0, 3.2, 8], look: [0, 0.6, 0], drift: [0, 0, -1], cut: true},
  {shot: 'lock', pos: [-2.2, 1.6, 4], look: [-1.6, 0.5, 0], drift: [0, 0, -0.5]},
  {shot: 'marbles', pos: [2.2, 1.6, 4.4], look: [1.6, 0.4, 0], drift: [0, 0, -0.5]},
  {shot: 'grip', pos: [4, 4, 6], look: [0, -0.3, -2], drift: [-2, -0.5, 0], cut: true},
  {shot: 'heat', pos: [-3, 2.5, 6], look: [0, 0, -4], drift: [2, 0, -1]},
  {shot: 'rain', pos: [0, 0.4, 7.5], look: [0, -1, 0], drift: [0, 0, -0.8]},
  {shot: 'plants', pos: [4, 2.2, 5], look: [0, -0.4, -2], drift: [-1.5, 0, 0]},
  {shot: 'end', pos: [1.8, 0.7, 7], look: [0, 0.2, -8], drift: [-0.6, 0.3, -2]},
];

/** Thousands of angular stones via instancing. region(R) returns a position or null. */
const Stones: React.FC<{n: number; seed: number; place: (R: () => number) => [number, number, number] | null; size?: number; round?: boolean; color?: string; offset?: (i: number) => [number, number, number]}> = ({n, seed, place, size = 0.09, round, color = '#8e8f8a', offset}) => {
  const data = useMemo(() => {
    const R = rng(seed); const out: {p: [number, number, number]; r: [number, number, number]; s: number}[] = [];
    let guard = 0;
    while (out.length < n && guard++ < n * 20) { const p = place(R); if (p) out.push({p, r: [R() * 6, R() * 6, R() * 6], s: size * (0.7 + R() * 0.6)}); }
    return out;
  }, [n, seed]);
  const geo = useMemo(() => (round ? new THREE.SphereGeometry(1, 10, 8) : new THREE.DodecahedronGeometry(1, 0)), [round]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color, roughness: round ? 0.35 : 0.95, flatShading: !round}), [color, round]);
  const ref = (m: THREE.InstancedMesh | null) => {
    if (!m) return;
    const o = new THREE.Object3D();
    data.forEach((d, i) => {
      const off = offset ? offset(i) : [0, 0, 0];
      o.position.set(d.p[0] + off[0], d.p[1] + off[1], d.p[2] + off[2]); o.rotation.set(...d.r); o.scale.setScalar(d.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return <instancedMesh ref={ref} args={[geo, mat, data.length]} castShadow receiveShadow />;
};

const berm = (R: () => number): [number, number, number] | null => {
  const y = -1 + R() * 0.92; const half = 2.8 - (y + 1) * 1.25; const x = (R() * 2 - 1) * half; const z = -R() * 14;
  return [x, y, z];
};
const bermFace = (R: () => number): [number, number, number] | null => {
  const y = -1 + R() * 0.92; const half = 2.8 - (y + 1) * 1.25; return [(R() * 2 - 1) * half, y, -R() * 0.15];
};

const Rail: React.FC<{x: number; heat?: number; buckle?: number; t?: number}> = ({x, heat = 0, buckle = 0}) => {
  const segs = 30;
  return <group>{Array.from({length: segs}, (_, i) => {
    const z = -i * (TRACK_LEN / segs) - 1; const dx = buckle * Math.sin(i * 0.9) * Math.exp(-(((i - 6) / 4) ** 2));
    const c = heat > 0 ? new THREE.Color('#9aa3ad').lerp(new THREE.Color('#ff5a1a'), heat).getStyle() : '#9aa3ad';
    return <group key={i} position={[x + dx, 0, z]}>
      <Box p={[0, 0.22, 0]} s={[0.12, 0.09, TRACK_LEN / segs + 0.01]} c={c} m={0.7} r={0.3} e={heat > 0 ? '#ff5a1a' : undefined} ei={heat * 0.8} />
      <Box p={[0, 0.12, 0]} s={[0.04, 0.12, TRACK_LEN / segs + 0.01]} c="#7d8690" m={0.6} />
      <Box p={[0, 0.04, 0]} s={[0.2, 0.04, TRACK_LEN / segs + 0.01]} c="#7d8690" m={0.6} />
    </group>;
  })}</group>;
};

const Train: React.FC<{z: number; tilt?: number; drop?: number}> = ({z, tilt = 0, drop = 0}) => (
  <group position={[0, 0.3 - drop, z]} rotation={[0, 0, tilt]}>
    <Box p={[0, 1.2, -4]} s={[2.2, 1.9, 8]} c="#e8b02e" />
    <Box p={[0, 1.5, 0.05]} s={[1.6, 0.8, 0.05]} c="#1c2f4a" shadow={false} />
    <Box p={[0, 0.5, 0.06]} s={[2.2, 0.25, 0.05]} c="#c0392b" shadow={false} />
    {[-1, -7].map((zz) => [-0.75, 0.75].map((x) => <mesh key={`${zz}${x}`} position={[x, 0.25, zz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.15, 16]} /><meshStandardMaterial color="#333" /></mesh>))}
  </group>
);

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const inS = (a: string, b?: string) => t >= S(a).s && t < (b ? S(b).s : 1e9);
  const lab = inS('why', 'grip');
  const noBallast = inS('derail', 'name');
  const sink = noBallast ? easeOut(prog(t, S('derail').s + 0.2, 1.2)) : 0;
  const heat = inS('heat', 'rain') ? easeOut(prog(t, S('heat').s + 0.3, 1.0)) : 0;
  const buckle = inS('heat', 'rain') ? 0.18 * Math.sin((t - S('heat').s) * 6) * clamp((t - S('heat').s - 1) / 0.5) * (1 - clamp((t - S('heat').s - 2.6) / 0.8)) : 0;
  let trainZ = 40;
  if (inS('hook', 'derail')) trainZ = -30 + (t / 2.3) * 22;
  if (inS('derail', 'name')) trainZ = -6;
  if (inS('weight', 'sleepers')) trainZ = -1.5;
  if (inS('grip', 'heat')) trainZ = -20 + (t - S('grip').s) * 5;
  if (inS('end')) trainZ = -40 + (t - S('end').s) * 14;
  const pebbleSpill = inS('marbles', 'grip') ? easeOut(prog(t, S('marbles').s + 0.4, 1.4)) : 0;
  const shake = inS('weight', 'sleepers') && t - S('weight').s < 0.4 ? 0.08 : 0;

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={42} />
      <Lights sun={[6, 14, 8]} intensity={2.4} shadowSize={14} />
      <fog attach="fog" args={['#cfe6f5', 18, 60]} />
      {!lab && <group position={[0, -sink * 0.5, 0]}>
        {/* subgrade layers */}
        <Box p={[0, -2, -TRACK_LEN / 2]} s={[16, 2, TRACK_LEN]} c={noBallast ? '#6b4a2f' : '#8a6a45'} r={1} tex="soil" tile={3} />
        <Box p={[0, -3.5, -TRACK_LEN / 2]} s={[16, 1, TRACK_LEN]} c="#6e5638" r={1} tex="soil" tile={3} />
        <Box p={[0, -1.02, -TRACK_LEN / 2]} s={[16, 0.04, TRACK_LEN]} c="#7cb85a" r={1} tex="grass" tile={3} />
        {!noBallast && <>
          <Stones n={2200} seed={4} place={berm} />
          <Stones n={700} seed={9} place={bermFace} size={0.1} color="#7d7e79" />
          {/* solid core so the berm reads as a mass */}
          <mesh position={[0, -0.55, -7]}><boxGeometry args={[4.2, 0.85, 14]} /><meshStandardMaterial color="#77786f" roughness={1} /></mesh>
        </>}
        {/* sleepers */}
        {Array.from({length: 40}, (_, i) => {
          const z = -0.3 - i * SLEEPER_GAP; const glow = inS('sleepers', 'spread') || inS('grip', 'heat') ? 0.35 + 0.25 * Math.sin(t * 8) : 0;
          const slide = inS('grip', 'heat') ? 0.04 * Math.sin(t * 20) * clamp(1 - (t - S('grip').s - 1.5)) : 0;
          return <Box key={i} p={[slide, -0.1 - (noBallast ? sink * 0.3 * Math.sin(i) : 0), z]} s={[2.6, 0.2, 0.28]} c="#b8b4aa" tex="concrete" e="#ffc83d" ei={glow} />;
        })}
        <group rotation={[0, 0, noBallast ? sink * 0.06 : 0]}>
          <Rail x={-0.72} heat={heat} buckle={buckle} />
          <Rail x={0.72} heat={heat} buckle={buckle} />
        </group>
        {/* plants trying to grow at the edge, none on ballast */}
        {inS('plants', 'end') && Array.from({length: 10}, (_, i) => { const s = easeOut(prog(t, S('plants').s + i * 0.08, 0.5)); return <mesh key={i} position={[(i % 2 ? 1 : -1) * (3.3 + (i % 3) * 0.4), -1 + s * 0.25, -i * 1.2 - 0.5]} scale={[s, s, s]}><coneGeometry args={[0.18, 0.6, 6]} /><meshStandardMaterial color="#4f9e3f" /></mesh>; })}
        {/* vibration rings fading in the ballast */}
        {inS('plants', 'end') && t > wordT(tl, 'vibration') - 0.1 && [0, 1, 2].map((k) => { const p = ((t * 1.2 + k / 3) % 1); return <mesh key={'v' + k} position={[0, 0.02, -3]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.3 + p * 2.4, 0.38 + p * 2.4, 48]} /><meshBasicMaterial color="#ffc83d" transparent opacity={(1 - p) * 0.8} side={THREE.DoubleSide} /></mesh>; })}
      </group>}
      {!lab && <Train z={trainZ} tilt={noBallast ? -sink * 0.25 : 0} drop={noBallast ? sink * 0.6 : 0} />}
      {/* load arrows */}
      {inS('weight', 'sleepers') && [-0.72, 0.72].map((x) => <Arrow3D key={x} p={[x, 2.8 - ((t * 2) % 1) * 0.6, 0.3]} len={2} rotZ={-Math.PI / 2} color="#ff3b3b" r={0.12} />)}
      {inS('sleepers', 'why') && (() => {
        const p = inS('spread') ? easeOut(prog(t, S('spread').s, 3.5)) : 0; const layers = [0.15, -0.6, -1.6];
        return layers.map((y, li) => li <= Math.floor(p * 3.01) || (li === 0) ? <group key={li}>{Array.from({length: 3 + li * 2}, (_, k) => {
          const n = 3 + li * 2; const ang = -Math.PI / 2 + ((k - (n - 1) / 2) / Math.max(1, n - 1)) * (0.5 + li * 0.5);
          return <Arrow3D key={k} p={[(k - (n - 1) / 2) * (0.5 + li * 0.3), y, 0.35]} len={0.7} rotZ={ang} color={['#ff3b3b', '#ff8a3d', '#ffc83d'][li]} r={0.06} />;
        })}</group> : null);
      })()}
      {/* rain through the gaps */}
      {inS('rain', 'plants') && Array.from({length: 40}, (_, i) => { const k = (t * 0.7 + i / 40) % 1; const x = ((i * 0.37) % 1) * 4 - 2; const y = 3 - k * 6; return <mesh key={'r' + i} position={[x, y, 0.25]}><sphereGeometry args={[y > -1 ? 0.05 : 0.04, 6, 5]} /><meshBasicMaterial color={y > -1 ? '#9fd4ff' : '#3a8fe0'} transparent opacity={y < -3 ? 0 : 0.9} /></mesh>; })}
      {/* lab: sharp stones vs pebbles */}
      {lab && <group>
        <GridFloor color="#3d7bd9" line="#9cc8ff" />
        <Stones n={420} seed={21} size={0.13} place={(R) => { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.0; const h = (1 - r) * 1.1 * R(); return [-1.6 + Math.cos(a) * r, 0.08 + h, Math.sin(a) * r * 0.8]; }} color="#9a9b95" />
        <Stones n={420} seed={22} size={0.12} round color="#c9b89a" place={(R) => { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.0; const h = (1 - r) * 1.1 * R(); return [1.6 + Math.cos(a) * r, 0.08 + h, Math.sin(a) * r * 0.8]; }}
          offset={(i) => { const a = (i * 2.399) % (Math.PI * 2); const d = pebbleSpill * (0.5 + ((i * 7) % 10) / 6); return [Math.cos(a) * d, -pebbleSpill * 0.4 * (((i * 13) % 10) / 10), Math.sin(a) * d * 0.6]; }} />
        {inS('lock', 'marbles') && <Arrow3D p={[-3.4, 0.4, 0]} len={1.1} color="#ff3b3b" r={0.08} />}
      </group>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const lab = t >= S('why') && t < S('grip');
  const rain = t >= S('rain') && t < S('plants');
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: lab ? 'linear-gradient(#8fc4ff, #d7ebff)' : rain ? 'linear-gradient(#6c7a8f, #b8c4d2)' : t >= S('heat') && t < S('rain') ? 'linear-gradient(#ffb36b, #ffe7c2)' : 'linear-gradient(#5fb4f2, #e6f5ff 70%)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [1.6, 0.9, 6]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="These stones stop trains from derailing" to={S('name')} color="#c0392b" />
      <Icon kind="cross" from={S('derail') + 0.8} to={S('name')} x={0.5} y={0.3} size={200} label="NO BALLAST" />
      <Pill text="BALLAST" from={wordT(tl, 'ballast') - 0.1} to={S('weight')} y={0.3} />
      <BigText text="1000s" sub="OF TONS" from={wordT(tl, 'thousands') - 0.1} to={S('sleepers')} y={0.27} size={160} />
      <Pill text="SLEEPERS" from={wordT(tl, 'sleepers') - 0.1} to={S('spread')} y={0.3} />
      <Pill text="LOAD SPREADS OUT" from={S('spread') + 0.3} to={S('why')} y={0.3} color="#ffb36b" />
      <Pill text="SHARP" from={S('why') + 0.2} to={S('grip')} x={0.28} y={0.36} color="#ffffff" />
      <Pill text="SMOOTH" from={S('why') + 0.6} to={S('grip')} x={0.72} y={0.36} color="#ffffff" />
      <Icon kind="check" from={wordT(tl, 'puzzle') - 0.1} to={S('marbles')} x={0.5} y={0.27} size={170} label="LOCKS" />
      <Icon kind="cross" from={S('marbles') + 0.8} to={S('grip')} x={0.5} y={0.27} size={170} label="ROLLS" />
      <Pill text="NO SIDEWAYS SLIDE" from={S('grip') + 0.5} to={S('heat')} y={0.3} />
      <BigText text="HEAT" sub="RAILS EXPAND" from={S('heat') + 0.3} to={wordT(tl, 'holds', S('heat'))} y={0.27} size={150} color="#ff7a3d" />
      <Pill text="HELD DOWN" from={wordT(tl, 'holds', S('heat')) - 0.1} to={S('rain')} y={0.3} />
      <Pill text="DRAINS FAST" from={S('rain') + 0.6} to={S('plants')} y={0.3} color="#8fd8ff" />
      <Pill text="NO WEEDS · LESS NOISE" from={S('plants') + 0.3} to={S('end')} y={0.3} color="#8fe07a" size={46} />
      <Pill text="NOT GRAVEL. ENGINEERING." from={wordT(tl, 'gravel') - 0.1} y={0.3} size={46} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.35}, {at: 0.3, name: 'whoosh', vol: 0.45}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('derail') + 0.4, name: 'impact', vol: 0.7}, {at: S('derail') + 0.8, name: 'stamp', vol: 0.55});
  out.push({at: wordT(tl, 'ballast') - 0.1, name: 'pop', vol: 0.45}, {at: S('weight') + 0.05, name: 'thud', vol: 0.7}, {at: wordT(tl, 'thousands') - 0.1, name: 'impact', vol: 0.45});
  out.push({at: wordT(tl, 'sleepers') - 0.1, name: 'pop', vol: 0.45});
  for (let i = 0; i < 3; i++) out.push({at: S('spread') + 0.2 + i * 1.15, name: 'blip', vol: 0.35});
  out.push({at: S('why') + 0.2, name: 'pop', vol: 0.4}, {at: S('why') + 0.6, name: 'pop', vol: 0.4});
  out.push({at: wordT(tl, 'puzzle') - 0.1, name: 'ding', vol: 0.4});
  for (let k = 0; k < 10; k++) out.push({at: S('marbles') + 0.4 + k * 0.1, name: 'tick', vol: 0.35});
  out.push({at: S('marbles') + 0.8, name: 'stamp', vol: 0.5}, {at: S('grip') + 0.5, name: 'pop', vol: 0.4});
  out.push({at: S('heat') + 0.3, name: 'riser', vol: 0.35}, {at: wordT(tl, 'holds', S('heat')) - 0.1, name: 'thud', vol: 0.55});
  out.push({at: S('rain') + 0.6, name: 'pop', vol: 0.4}, {at: S('plants') + 0.3, name: 'pop', vol: 0.4});
  out.push({at: S('end') + 0.2, name: 'whoosh', vol: 0.6}, {at: wordT(tl, 'gravel') - 0.1, name: 'ding', vol: 0.45});
  return out;
};

export const ballast: EpisodeModule = {Visual, sfx};
