import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeInOut, easeOut, prog, shotOf} from '../engine/kit';
import {Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const PX = [-1.6, -0.8, 0, 0.8, 1.6];
const LK = [0.55, 0.8, 0.4, 0.7, 0.5]; // key-pin lengths
const LD = 0.6; // driver length
const SHEAR = 0.85, REST = -0.1, BLADE = -0.35, TOPY = 2.7;
const RIGHT = LK.map((l) => SHEAR - l - BLADE); // cut heights for the right key
const WRONG = RIGHT.map((h, i) => (i === 2 ? h - 0.28 : h));

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [7, 3, 13], look: [1.2, 0.6, 0], drift: [-8, -1, 1]},
  {shot: 'plug', pos: [4, 2, 12], look: [0, 0.3, 0], drift: [-1.5, 0, -1], cut: true},
  {shot: 'turns', pos: [10, 1.2, 5], look: [0, 0.2, 0], drift: [0, 0, 2]},
  {shot: 'pins', pos: [0, 1.6, 13], look: [0, 1.0, 0], drift: [0, 0, -1.5]},
  {shot: 'stack', pos: [0.9, 1.3, 6.8], look: [0, 1.1, 0], drift: [-0.4, 0.2, -0.5]},
  {shot: 'block', pos: [0, 1.0, 12], look: [0, 0.8, 0], drift: [0, 0, -1.5]},
  {shot: 'shear', pos: [-2, 1, 8], look: [0, 0.85, 0], drift: [2, 0, -0.5]},
  {shot: 'key', pos: [5, 1.3, 13], look: [2, 0.5, 0], drift: [-4, 0, -1]},
  {shot: 'lift', pos: [0, 1.2, 11.5], look: [0, 0.7, 0], drift: [0, 0, -1]},
  {shot: 'align', pos: [0.6, 0.95, 6.2], look: [0, 0.85, 0], drift: [-1, 0, 0]},
  {shot: 'open', pos: [7, 2, 10], look: [-0.8, 0.3, 0], drift: [-1, 0, 0]},
  {shot: 'wrong', pos: [0, 1.1, 10.5], look: [0, 0.8, 0], drift: [0, 0, -2], cut: true},
  {shot: 'yale', pos: [-7, 2.5, 11], look: [0, 0.6, 0], drift: [12, -0.5, 0], cut: true},
  {shot: 'egypt', pos: [5, 3, 13], look: [0, 0.8, 0], drift: [-6, 0, -1], cut: true},
];

const keyHeight = (cuts: number[], lx: number) => {
  // piecewise-linear profile through (PX_i, cut_i), tip ramp at -2.1, shoulder at 2.4
  const xs = [-2.15, ...PX, 2.4], hs = [0.12, ...cuts, cuts[cuts.length - 1]];
  if (lx < xs[0] || lx > xs[xs.length - 1]) return -1;
  for (let i = 0; i < xs.length - 1; i++) if (lx >= xs[i] && lx <= xs[i + 1]) return hs[i] + ((hs[i + 1] - hs[i]) * (lx - xs[i])) / (xs[i + 1] - xs[i]);
  return -1;
};

const KeyMesh: React.FC<{cuts: number[]; x: number; wood?: boolean}> = ({cuts, x, wood}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-2.15, 0); s.lineTo(-2.15, 0.12);
    for (let k = 1; k < 60; k++) { const lx = -2.15 + (k / 60) * 4.55; s.lineTo(lx, Math.max(0.02, keyHeight(cuts, lx))); }
    s.lineTo(2.4, 0); s.lineTo(-2.15, 0);
    return new THREE.ExtrudeGeometry(s, {depth: 0.14, bevelEnabled: false});
  }, [cuts.join(',')]);
  const c = wood ? '#a0703a' : '#d9dde2';
  return <group position={[x, BLADE, -0.07]}>
    <mesh geometry={geo} castShadow><meshStandardMaterial color={c} metalness={wood ? 0 : 0.85} roughness={0.25} /></mesh>
    <mesh position={[3.3, 0.35, 0.07]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.95, 0.95, 0.16, 32]} /><meshStandardMaterial color={c} metalness={wood ? 0 : 0.85} roughness={0.25} /></mesh>
    <mesh position={[3.6, 0.35, 0.07]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.2, 20]} /><meshStandardMaterial color="#14161c" /></mesh>
  </group>;
};

/** Unit helix spring, scaled to length. */
const Spring: React.FC<{y0: number; y1: number; x: number; glow?: number; wood?: boolean}> = ({y0, y1, x, glow = 0, wood}) => {
  const geo = useMemo(() => {
    class Helix extends THREE.Curve<THREE.Vector3> { getPoint(u: number) { const a = u * Math.PI * 2 * 7; return new THREE.Vector3(Math.cos(a) * 0.14, u, Math.sin(a) * 0.14); } }
    return new THREE.TubeGeometry(new Helix(), 160, 0.025, 6, false);
  }, []);
  if (wood) return null;
  return <mesh geometry={geo} position={[x, y0, 0]} scale={[1, Math.max(0.05, y1 - y0), 1]}><meshStandardMaterial color="#9aa3ad" metalness={0.8} roughness={0.3} emissive="#39ff6a" emissiveIntensity={glow} /></mesh>;
};

/** Cyan outline of the housing for the X-ray look. */
const XRay: React.FC = () => {
  const g = useMemo(() => {
    const cyl = new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.35, 1.35, 5, 48), 30);
    const box = new THREE.EdgesGeometry(new THREE.BoxGeometry(4.4, 2.0, 0.9));
    return {cyl, box};
  }, []);
  return <group>
    <lineSegments geometry={g.cyl} rotation={[0, 0, Math.PI / 2]}><lineBasicMaterial color="#6fd3ff" /></lineSegments>
    <lineSegments geometry={g.box} position={[0, 1.7, 0]}><lineBasicMaterial color="#6fd3ff" /></lineSegments>
    {[-2.2, 2.2].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><ringGeometry args={[1.32, 1.38, 64]} /><meshBasicMaterial color="#6fd3ff" side={THREE.DoubleSide} /></mesh>)}
  </group>;
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const inS = (a: string, b?: string) => t >= S(a).s && t < (b ? S(b).s : 1e9);
  const wood = inS('egypt');

  // key state
  let cuts: number[] | null = null, keyX = 7, plugRot = 0, jiggle = 0;
  if (inS('hook', 'plug')) { cuts = RIGHT; keyX = 6 * (1 - easeInOut(prog(t, 0.2, 1.4))); plugRot = easeOut(prog(t, 1.9, 0.6)) * (Math.PI / 2); }
  if (inS('turns', 'pins')) plugRot = Math.sin(prog(t, S('turns').s + 0.2, 1.4) * Math.PI) * (Math.PI / 2);
  if (inS('block', 'shear')) jiggle = Math.sin(t * 30) * 0.05 * (t > S('block').s + 1.5 ? 1 : 0);
  if (inS('key', 'wrong')) { cuts = RIGHT; keyX = 6 * (1 - easeInOut(prog(t, S('key').s + 0.1, S('align').s - S('key').s - 0.3))); }
  if (inS('open', 'wrong')) plugRot = easeOut(prog(t, S('open').s + 0.9, 0.7)) * (Math.PI / 2);
  if (inS('wrong', 'yale')) { cuts = WRONG; keyX = 6 * (1 - easeInOut(prog(t, S('wrong').s + 0.1, 1.2))); if (t > S('wrong').s + 1.5) jiggle = Math.sin(t * 30) * 0.05; }
  if (inS('yale')) { cuts = RIGHT; keyX = 0; plugRot = (Math.sin((t - S('yale').s) * 1.8) * 0.5 + 0.5) * (Math.PI / 2); }

  const pinBottoms = PX.map((px) => {
    if (!cuts) return REST;
    const h = keyHeight(cuts, px - keyX);
    return h < 0 ? REST : Math.max(REST, BLADE + h);
  });
  const pinsDrop = (i: number) => (t < S('pins').s ? 6 : (1 - easeOut(prog(t, S('pins').s + i * 0.12, 0.35))) * 6);
  const glowKey = inS('stack', 'block') && t > wordT(tl, 'key', S('stack').s) - 0.05 && t < wordT(tl, 'driver', S('stack').s) ? 0.8 : 0;
  const glowDrv = (inS('stack', 'block') && t > wordT(tl, 'driver', S('stack').s) - 0.05 && t < wordT(tl, 'spring', S('stack').s)) || inS('block', 'shear') ? 0.8 : 0;
  const glowSpr = inS('stack', 'block') && t > wordT(tl, 'spring', S('stack').s) - 0.05 ? 0.8 : 0;
  const aligned = pinBottoms.map((b, i) => Math.abs(b + LK[i] - SHEAR) < 0.03);
  const shearGlow = inS('shear', 'key') || inS('align', 'wrong') ? 0.3 + 0.2 * Math.sin(t * 8) : 0.08;

  const brass = wood ? '#8a5a2b' : '#d4a93a', steel = wood ? '#6b4420' : '#b9c0c8';
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} fov={38} />
      <Lights sun={[6, 10, 8]} intensity={2.2} shadowSize={8} />
      <pointLight position={[-4, 3, 5]} intensity={20} color="#9cc8ff" />
      {/* housing (glass) with pin tower */}
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.35, 1.35, 5, 48]} /><meshStandardMaterial color={wood ? '#c49a5e' : '#7fc8ff'} transparent opacity={wood ? 0.35 : 0.06} roughness={0.1} depthWrite={false} /></mesh>
      <Box p={[0, 1.7, 0]} s={[4.4, 2.0, 0.9]} c={wood ? '#c49a5e' : '#7fc8ff'} o={wood ? 0.3 : 0.05} r={0.1} shadow={false} />
      {!wood && <XRay />}
      {/* rotor: plug + key pins + key */}
      <group rotation={[plugRot + jiggle, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.85, 0.85, 5.1, 48]} /><meshStandardMaterial color={brass} metalness={wood ? 0 : 0.6} roughness={0.3} transparent opacity={0.42} emissive={brass} emissiveIntensity={inS('plug', 'turns') ? 0.35 + 0.25 * Math.sin(t * 8) : 0} /></mesh>
        <mesh position={[2.56, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.85, 0.85, 0.05, 48]} /><meshStandardMaterial color={brass} metalness={0.6} roughness={0.3} /></mesh>
        {PX.map((px, i) => (
          <mesh key={i} position={[px, pinBottoms[i] + LK[i] / 2 + pinsDrop(i), 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, LK[i], 20]} />
            <meshStandardMaterial color={wood ? '#9a6a3a' : '#e8b84a'} metalness={wood ? 0 : 0.7} roughness={0.25} emissive="#ffc83d" emissiveIntensity={glowKey} />
          </mesh>
        ))}
        {cuts && <KeyMesh cuts={cuts} x={keyX} wood={wood} />}
        {/* cam / bolt arm */}
        <Box p={[-2.75, -0.6, 0]} s={[0.3, 0.9, 0.3]} c={steel} m={0.6} />
      </group>
      {/* drivers + springs (stay in housing) */}
      {PX.map((px, i) => {
        const db = (t >= S('wrong').s && t < S('yale').s) || (t >= S('hook').s && t < S('plug').s) || t >= S('key').s ? pinBottoms[i] + LK[i] : REST + LK[i];
        const driverBottom = plugRot > 0.05 ? Math.max(db, SHEAR) : db;
        const bad = inS('wrong', 'yale') && !aligned[i] && t > S('wrong').s + 1.3;
        return <group key={i}>
          <mesh position={[px, driverBottom + LD / 2 + pinsDrop(i), 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, LD, 20]} />
            <meshStandardMaterial color={bad ? '#ff3b3b' : steel} metalness={wood ? 0 : 0.8} roughness={0.25} emissive={bad ? '#ff2a2a' : '#ff3b3b'} emissiveIntensity={bad ? 0.9 : glowDrv} />
          </mesh>
          {t >= S('pins').s + 0.6 && <Spring x={px} y0={driverBottom + LD} y1={TOPY} glow={glowSpr} wood={wood} />}
        </group>;
      })}
      {/* shear line */}
      <Box p={[0, SHEAR, 0.5]} s={[5.2, 0.03, 0.03]} c="#ffc83d" e="#ffc83d" ei={shearGlow} shadow={false} o={0.9} />
      {/* deadbolt */}
      <Box p={[-3.6 - plugRot * 0.9, -0.6, 0]} s={[1.6, 0.5, 0.5]} c={steel} m={0.7} r={0.3} />
      {/* egypt scenery */}
      {wood && <group>
        {[[-8, -14, 7], [3, -20, 9], [12, -16, 6]].map(([x, z, h], i) => <mesh key={i} position={[x, h / 2 - 2, z]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[h * 0.9, h, 4]} /><meshStandardMaterial color="#d9b26a" flatShading /></mesh>)}
        <Box p={[0, -2.2, -8]} s={[60, 0.2, 30]} c="#e0be7a" />
      </group>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const egypt = t >= S('egypt');
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: egypt ? 'linear-gradient(#f2c27a, #fbe6b8)' : 'radial-gradient(circle at 50% 42%, #3b4658, #0d1016)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 38, position: [5, 2.5, 8]}}>
        <Scene tl={tl} t={t} />
        <Look bloom={0} />
      </ThreeCanvas>
      <Banner text="Your key is a password made of metal" to={S('plug')} color="#b8860b" />
      <Pill text="THE PLUG" from={wordT(tl, 'plug') - 0.1} to={S('pins')} y={0.3} />
      <BigText text="5" sub="PIN STACKS" from={S('pins') + 0.05} to={S('stack')} y={0.27} size={170} />
      <Pill text="KEY PIN" from={wordT(tl, 'key', S('stack')) - 0.05} to={wordT(tl, 'driver', S('stack'))} y={0.3} />
      <Pill text="DRIVER PIN" from={wordT(tl, 'driver', S('stack')) - 0.05} to={wordT(tl, 'spring', S('stack'))} y={0.3} color="#ff8a8a" />
      <Pill text="SPRING" from={wordT(tl, 'spring', S('stack')) - 0.05} to={S('block')} y={0.3} color="#8fe07a" />
      <Icon kind="cross" from={S('block') + 1.5} to={S('shear')} x={0.5} y={0.3} size={180} />
      <Pill text="SHEAR LINE" from={S('shear') + 0.05} to={S('key')} y={0.3} />
      <Pill text="ALL LINED UP" from={S('align') + 0.3} to={S('open')} y={0.3} color="#8fe07a" />
      <Icon kind="check" from={S('open') + 1.0} to={S('wrong')} x={0.5} y={0.3} size={190} label="OPEN" />
      <Icon kind="cross" from={wordT(tl, 'locked') - 0.05} to={S('yale')} x={0.5} y={0.3} size={180} label="LOCKED" />
      <BigText text="< 1 MM" sub="OFF" from={wordT(tl, 'millimetre') - 0.3} to={wordT(tl, 'locked') - 0.05} y={0.27} size={150} />
      <Pill text="LINUS YALE JR. · 1860s" from={wordT(tl, 'linus') - 0.1} to={S('egypt')} y={0.3} color="#ffffff" />
      <BigText text="4,000" sub="YEARS AGO" from={wordT(tl, 'egyptians') - 0.1} y={0.27} size={160} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0.2, name: 'whoosh', vol: 0.4}];
  for (let k = 0; k < 5; k++) out.push({at: 0.5 + k * 0.22, name: 'tick', vol: 0.45});
  out.push({at: 1.9, name: 'thud', vol: 0.6}, {at: 2.4, name: 'ding', vol: 0.35});
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.22}));
  out.push({at: wordT(tl, 'plug') - 0.1, name: 'pop', vol: 0.45}, {at: S('turns') + 0.4, name: 'thud', vol: 0.45});
  for (let i = 0; i < 5; i++) out.push({at: S('pins') + 0.3 + i * 0.12, name: 'tick', vol: 0.5});
  ['key', 'driver', 'spring'].forEach((w) => out.push({at: wordT(tl, w, S('stack')) - 0.05, name: 'pop', vol: 0.45}));
  for (let k = 0; k < 6; k++) out.push({at: S('block') + 1.5 + k * 0.08, name: 'tick', vol: 0.5});
  out.push({at: S('shear') + 0.05, name: 'pop', vol: 0.45});
  for (let k = 0; k < 12; k++) out.push({at: S('key') + 0.3 + k * 0.28, name: 'tick', vol: 0.4});
  out.push({at: S('align') + 0.3, name: 'ding', vol: 0.4}, {at: S('open') + 0.9, name: 'thud', vol: 0.6}, {at: S('open') + 1.0, name: 'ding', vol: 0.4});
  for (let k = 0; k < 5; k++) out.push({at: S('wrong') + 0.3 + k * 0.2, name: 'tick', vol: 0.4});
  for (let k = 0; k < 6; k++) out.push({at: S('wrong') + 1.6 + k * 0.08, name: 'tick', vol: 0.5});
  out.push({at: wordT(tl, 'locked') - 0.05, name: 'stamp', vol: 0.6}, {at: wordT(tl, 'linus') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('egypt'), name: 'whoosh', vol: 0.4}, {at: wordT(tl, 'egyptians') - 0.1, name: 'impact', vol: 0.5});
  return out;
};

export const pinlock: EpisodeModule = {Visual, sfx};
