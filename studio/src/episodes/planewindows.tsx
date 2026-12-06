import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeOut, prog, shotOf} from '../engine/kit';
import {Arrow3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Counter, Flash, Icon, Pill} from '../engine/Overlays';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [5, 1.2, 7], look: [0, 0.3, 0], drift: [-2, 0.3, -1]},
  {shot: 'fall', pos: [10, 3, 16], look: [0, -1, 0], drift: [-2, 0, 2]},
  {shot: 'comet', pos: [14, 4, 18], look: [0, 0, 0], drift: [-22, -2, -2], cut: true},
  {shot: 'crash', pos: [-8, 2, 14], look: [0, -1, 0], drift: [4, 0, 2], cut: true},
  {shot: 'tank', pos: [16, 9, 22], look: [0, 0, 0], drift: [-6, -3, -4], cut: true},
  {shot: 'tear', pos: [3.4, 0.9, 4.2], look: [2.6, 0.5, 1.2], drift: [-0.3, 0, -0.5]},
  {shot: 'pressure', pos: [1.5, 1.2, 9], look: [0, 0, 0], drift: [-2, 0, -1.5], cut: true},
  {shot: 'stress', pos: [0, 0, 8], look: [0, 0, 0], drift: [0, 0, -1.5], cut: true},
  {shot: 'crack', pos: [0.9, 0.9, 5.2], look: [0.5, 0.6, 0], drift: [-0.1, 0, -0.8]},
  {shot: 'round', pos: [0, 0, 7.5], look: [0, 0, 0], drift: [0, 0, -0.5]},
  {shot: 'flow', pos: [-1.5, 0.5, 7], look: [0, 0, 0], drift: [3, 0, -1]},
  {shot: 'hole', pos: [4, 1, 5.5], look: [0, 0, 0], drift: [-2, 0, -0.5], cut: true},
];

/** de Havilland Comet-style airliner along X. brk: 0 intact, >0 breaking apart. */
const Comet: React.FC<{brk?: number; round?: boolean; stressGlow?: number; inflate?: number}> = ({brk = 0, round, stressGlow = 0, inflate = 0}) => {
  const sx = 1 + inflate * 0.05;
  const win = (x: number, i: number) => round
    ? <mesh key={i} position={[x, 0.35, 1.2 * sx]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.17, 0.04, 20]} /><meshStandardMaterial color="#1c2f4a" /></mesh>
    : <group key={i}><Box p={[x, 0.35, 1.2 * sx]} s={[0.36, 0.36, 0.04]} c="#1c2f4a" shadow={false} />
        {stressGlow > 0 && [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => <mesh key={k} position={[x + a * 0.18, 0.35 + b * 0.18, 1.23 * sx]}><sphereGeometry args={[0.06, 8, 6]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={stressGlow} /></mesh>)}</group>;
  const front = <group>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[3.5, 0, 0]} scale={[sx, 1, sx]} castShadow><cylinderGeometry args={[1.2, 1.2, 7, 32]} /><meshStandardMaterial color="#f4f6f8" metalness={0.3} roughness={0.35} /></mesh>
    <mesh position={[7, 0, 0]} scale={[2.2, 1, 1]} castShadow><sphereGeometry args={[1.2, 32, 16, 0, Math.PI * 2, 0, Math.PI]} /><meshStandardMaterial color="#f4f6f8" metalness={0.3} roughness={0.35} /></mesh>
    <mesh position={[8.7, 0.45, 0]} rotation={[0, 0, -0.6]}><boxGeometry args={[0.9, 0.35, 1.6]} /><meshStandardMaterial color="#1c2f4a" /></mesh>
    {Array.from({length: 9}, (_, i) => win(0.6 + i * 0.75, i))}
    <Box p={[3.5, -0.25, 1.21 * sx]} s={[7, 0.12, 0.02]} c="#1f4fa0" shadow={false} />
  </group>;
  const back = <group>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[-3.5, 0, 0]} scale={[sx, 1, sx]} castShadow><cylinderGeometry args={[1.2, 1.2, 7, 32]} /><meshStandardMaterial color="#f4f6f8" metalness={0.3} roughness={0.35} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[-8.5, 0.2, 0]} castShadow><cylinderGeometry args={[1.15, 0.3, 3, 32]} /><meshStandardMaterial color="#f4f6f8" metalness={0.3} roughness={0.35} /></mesh>
    {Array.from({length: 8}, (_, i) => win(-0.6 - i * 0.75, i))}
    <Box p={[-3.5, -0.25, 1.21 * sx]} s={[7, 0.12, 0.02]} c="#1f4fa0" shadow={false} />
    {/* wings with root engines */}
    <mesh position={[-1, -0.6, 0]} rotation={[0, 0, 0]}><boxGeometry args={[3.2, 0.2, 14]} /><meshStandardMaterial color="#e3e7eb" metalness={0.4} roughness={0.3} /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[-0.4, -0.55, sd * 1.9]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 2.4, 16]} /><meshStandardMaterial color="#9aa3ad" metalness={0.6} /></mesh>)}
    <mesh position={[-9.2, 1.6, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[2.2, 2.6, 0.15]} /><meshStandardMaterial color="#1f4fa0" /></mesh>
    <mesh position={[-9.2, 0.3, 0]}><boxGeometry args={[1.6, 0.12, 4.4]} /><meshStandardMaterial color="#e3e7eb" /></mesh>
  </group>;
  return <group>
    <group position={[brk * 2.5, -brk * brk * 6, brk * 0.6]} rotation={[0, 0, -brk * 1.2]}>{front}</group>
    <group position={[-brk * 1.2, -brk * brk * 4, -brk * 0.4]} rotation={[brk * 0.3, 0, brk * 0.6]}>{back}</group>
    {brk > 0 && Array.from({length: 10}, (_, i) => <mesh key={i} position={[0.5 + (i % 3) * 0.5, -brk * 3 + i * 0.25, (i % 2) - 0.5]}><sphereGeometry args={[0.3 + brk * 0.6 + (i % 3) * 0.15, 10, 8]} /><meshStandardMaterial color="#666" transparent opacity={0.65 * (1 - brk * 0.4)} /></mesh>)}
  </group>;
};

/** Aluminium skin plate with a window hole whose corner radius r goes 0 (square) -> 0.5 (round). */
const Plate: React.FC<{r: number; crack?: number}> = ({r, crack = 0}) => {
  const geo = useMemo(() => {
    const W = 7, H = 6, w = 1.6, h = 1.9; const rr = Math.max(0.01, r * Math.min(w, h));
    const s = new THREE.Shape(); s.moveTo(-W / 2, -H / 2); s.lineTo(W / 2, -H / 2); s.lineTo(W / 2, H / 2); s.lineTo(-W / 2, H / 2); s.lineTo(-W / 2, -H / 2);
    const p = new THREE.Path(); const x0 = -w / 2, y0 = -h / 2;
    p.moveTo(x0 + rr, y0); p.lineTo(x0 + w - rr, y0); p.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rr); p.lineTo(x0 + w, y0 + h - rr);
    p.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rr, y0 + h); p.lineTo(x0 + rr, y0 + h); p.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rr); p.lineTo(x0, y0 + rr); p.quadraticCurveTo(x0, y0, x0 + rr, y0);
    s.holes.push(p);
    return new THREE.ExtrudeGeometry(s, {depth: 0.12, bevelEnabled: false, curveSegments: 24});
  }, [Math.round(r * 50)]);
  return <group>
    <mesh geometry={geo} position={[0, 0, -0.06]} receiveShadow><meshStandardMaterial color="#c9d0d8" metalness={0.55} roughness={0.35} /></mesh>
    {Array.from({length: 7}, (_, i) => <mesh key={i} position={[-3 + i, 2.7, 0.07]}><sphereGeometry args={[0.05, 8, 6]} /><meshStandardMaterial color="#8a939d" metalness={0.7} /></mesh>)}
    {crack > 0 && <group position={[0.8, 0.95, 0.08]} rotation={[0, 0, 0.75]}>
      <mesh position={[crack * 0.9, 0, 0]}><boxGeometry args={[crack * 1.8, 0.035, 0.02]} /><meshBasicMaterial color="#1a0505" /></mesh>
      <mesh position={[crack * 1.4, 0.15 * crack, 0]} rotation={[0, 0, 0.6]}><boxGeometry args={[crack * 0.6, 0.03, 0.02]} /><meshBasicMaterial color="#1a0505" /></mesh>
    </group>}
  </group>;
};

/** Stress "particles" flowing horizontally around the window. */
const StressFlow: React.FC<{t: number; r: number; on: number}> = ({t, r, on}) => {
  const w = 0.8, h = 0.95;
  const dots: React.ReactNode[] = [];
  for (let lane = 0; lane < 15; lane++) {
    const y0 = -2.6 + lane * (5.2 / 14);
    for (let k = 0; k < 9; k++) {
      const x = ((k / 9 + t * 0.18 + lane * 0.037) % 1) * 7 - 3.5;
      let y = y0; let hot = 0;
      const inBand = Math.abs(y0) < h + 0.35;
      if (inBand) {
        const push = h + 0.25 - Math.abs(y0);
        if (r < 0.25) {
          const f = Math.abs(x) < w ? 1 : Math.exp(-(((Math.abs(x) - w) * 6) ** 2));
          y = y0 + Math.sign(y0 || 1) * Math.max(0, push) * f;
          if (Math.abs(Math.abs(x) - w) < 0.25 && push > 0) hot = 1;
        } else {
          const R = w + 0.45; const f = Math.abs(x) < R ? Math.sqrt(1 - (x / R) ** 2) : 0;
          y = y0 + Math.sign(y0 || 1) * Math.max(0, push) * f;
        }
      }
      dots.push(<mesh key={lane * 20 + k} position={[x, y, 0.15]}><sphereGeometry args={[hot ? 0.07 : 0.045, 8, 6]} /><meshBasicMaterial color={hot ? '#ff2a2a' : r < 0.25 ? '#4fd8ff' : '#39ff6a'} transparent opacity={on} /></mesh>);
    }
  }
  return <group>{dots}{r < 0.25 && [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={'h' + i} position={[a * w, b * h, 0.14]}><sphereGeometry args={[0.18 + 0.06 * Math.sin(t * 9), 12, 10]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={0.7 * on} /></mesh>)}</group>;
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const inS = (a: string, b?: string) => t >= S(a).s && t < (b ? S(b).s : 1e9);
  const planeMode = t < S('pressure').s;
  let brk = 0, shake = 0;
  if (inS('fall', 'comet')) brk = easeOut(prog(t, S('fall').s + 0.3, 1.6));
  if (inS('crash', 'tank')) brk = easeOut(prog(t, S('crash').s + 1.2, 2.2));
  if ((inS('fall', 'comet') && t - S('fall').s < 0.7) || (inS('crash', 'tank') && Math.abs(t - S('crash').s - 1.3) < 0.3)) shake = 0.15;
  const tankMode = inS('tank', 'pressure');
  const inflate = tankMode ? (Math.sin((t - S('tank').s) * 7) * 0.5 + 0.5) : 0;
  const glow = inS('hook', 'fall') || inS('tear', 'pressure') ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
  const plateMode = inS('stress', 'hole');
  const r = inS('round') ? easeOut(prog(t, S('round').s + 0.2, 1.2)) * 0.5 : 0;
  const crack = inS('crack', 'round') ? easeOut(prog(t, S('crack').s + 0.4, 2.2)) : 0;

  // pressure cross-section breathing
  const breathe = Math.sin((t - S('pressure').s) * 5) * 0.5 + 0.5;
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={40} />
      <Lights sun={[10, 20, 14]} intensity={2.3} shadowSize={20} />
      {planeMode && !tankMode && <group position={[0, Math.sin(t * 1.5) * 0.15, 0]} rotation={[0.04, 0.1, inS('hook', 'fall') ? 0 : -0.03]}>
        <Comet brk={brk} stressGlow={glow} />
      </group>}
      {/* clouds */}
      {planeMode && !tankMode && Array.from({length: 8}, (_, i) => <mesh key={i} position={[((i * 9 - t * 6) % 60) + 30 - 60, -6 - (i % 3) * 2, -26 - (i % 4) * 5]}><sphereGeometry args={[1.4 + (i % 3) * 0.5, 12, 10]} /><meshStandardMaterial color="white" roughness={1} /></mesh>)}
      {tankMode && <group>
        <Box p={[0, -2.2, 0]} s={[26, 0.4, 8]} c="#6d7782" />
        <group position={[0, 0, 0]}><Comet inflate={inflate} /></group>
        <mesh position={[0, 0.4, 0]}><boxGeometry args={[24, 5.6, 7]} /><meshStandardMaterial color="#3aa0e8" transparent opacity={0.35} roughness={0.1} /></mesh>
        {[-12, 12].map((x) => <Box key={x} p={[x, 0.4, 0]} s={[0.3, 6, 7.4]} c="#56606b" />)}
      </group>}
      {inS('pressure', 'stress') && <group rotation={[0.15, 0.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1 + breathe * 0.08, 1, 1 + breathe * 0.08]}><cylinderGeometry args={[2, 2, 3, 48, 1, true]} /><meshStandardMaterial color="#e9edf1" metalness={0.3} roughness={0.4} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0, 1.5]}><torusGeometry args={[2 + breathe * 0.16, 0.06, 8, 64]} /><meshBasicMaterial color="#ffc83d" /></mesh>
        {Array.from({length: 10}, (_, i) => { const a = (i / 10) * Math.PI * 2; return <group key={i}><Arrow3D p={[Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0]} len={1.0 + breathe * 0.5} rotZ={a} color="#39ff6a" r={0.07} /></group>; })}
      </group>}
      {plateMode && <group>
        <Plate r={r} crack={crack} />
        {(inS('stress', 'crack') || inS('round')) && <StressFlow t={t} r={r} on={inS('round') ? clamp((t - S('round').s - 0.9) / 0.4) : 1} />}
      </group>}
      {inS('hole') && <group rotation={[0, -0.5, 0]}>
        {[0, 1, 2].map((k) => {
          const z = (k - 1) * (0.25 + easeOut(prog(t, S('hole').s + 0.3, 0.8)) * 0.7);
          return <group key={k} position={[0, 0, z]}>
            <mesh><boxGeometry args={[1.5, 1.9, 0.04]} /><meshStandardMaterial color={['#bfe6ff', '#d6f0ff', '#e9f6ff'][k]} transparent opacity={0.55} roughness={0.05} /></mesh>
            {k === 1 && <mesh position={[0, -0.75, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.08, 12]} /><meshBasicMaterial color="#ff2a2a" /></mesh>}
          </group>;
        })}
        {t > S('hole').s + 1.5 && <Arrow3D p={[0, 0.3, -2.4]} len={1.4} rotY={Math.PI / 2} color="#39ff6a" r={0.09} />}
      </group>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const studio = t >= S('pressure');
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: studio ? 'radial-gradient(circle at 50% 45%, #3a4252, #10131a)' : t >= S('tank') ? 'linear-gradient(#cfd8e2, #8e9aa8)' : 'linear-gradient(#4aa3ec, #bfe4ff 70%)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [5, 1.2, 7]}}>
        <Scene tl={tl} t={t} />
        <Look env={0.55} exposure={0.85} />
      </ThreeCanvas>
      <Banner text="Why plane windows are NEVER square" to={S('comet')} color="#1f4fa0" />
      <Flash at={S('fall') + 0.3} max={0.7} />
      <BigText text="1952" from={S('comet') + 0.05} to={wordT(tl, 'comet') - 0.05} y={0.27} size={150} />
      <Pill text="DE HAVILLAND COMET" from={wordT(tl, 'comet') - 0.1} to={wordT(tl, 'first')} y={0.3} color="#ffffff" />
      <Pill text="WORLD'S FIRST JET AIRLINER" from={wordT(tl, 'first') - 0.05} to={S('crash')} y={0.3} size={46} />
      <BigText text="1954" sub="2 CRASHES" from={S('crash') + 0.05} to={S('tank')} y={0.27} size={150} />
      <Flash at={S('crash') + 1.2} max={0.6} />
      <Counter toVal={3000} suffix=" FLIGHTS" from={wordT(tl, 'pressurized') - 0.1} to={S('tear')} dur={2.6} y={0.3} size={110} />
      <Pill text="WATER TANK TEST" from={S('tank') + 0.3} to={wordT(tl, 'pressurized') - 0.1} y={0.3} />
      <Icon kind="warn" from={S('tear') + 0.3} to={S('pressure')} x={0.5} y={0.3} size={200} label="CORNER" />
      <Pill text="PRESSURIZED CABIN" from={S('pressure') + 0.2} to={S('stress')} y={0.3} color="#8fe07a" />
      <Pill text="STRESS PILES UP" from={wordT(tl, 'piles') - 0.1} to={S('crack')} y={0.3} color="#ff6b6b" />
      <Pill text="CRACK" from={S('crack') + 0.6} to={S('round')} y={0.3} color="#ff6b6b" />
      <Pill text="ROUND = NO CORNERS" from={S('round') + 0.3} to={S('hole')} y={0.3} color="#8fe07a" />
      <Pill text="BREATHER HOLE" from={wordT(tl, 'breather') - 0.1} y={0.3} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('fall') + 0.3, name: 'impact', vol: 0.8}, {at: S('comet') + 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'first') - 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('crash') + 0.05, name: 'stamp', vol: 0.55}, {at: S('crash') + 1.2, name: 'impact', vol: 0.75});
  for (let k = 0; k < 16; k++) out.push({at: wordT(tl, 'pressurized') + k * 0.16, name: 'tick', vol: 0.25});
  out.push({at: S('tear') + 0.3, name: 'stamp', vol: 0.6}, {at: S('pressure') + 0.2, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'piles') - 0.1, name: 'pop', vol: 0.45}, {at: S('crack') + 0.5, name: 'riser', vol: 0.35}, {at: S('crack') + 2.6, name: 'impact', vol: 0.5});
  out.push({at: S('round') + 0.3, name: 'ding', vol: 0.4}, {at: wordT(tl, 'breather') - 0.1, name: 'pop', vol: 0.5});
  return out;
};

export const planewindows: EpisodeModule = {Visual, sfx};
