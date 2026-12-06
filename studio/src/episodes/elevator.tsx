import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeIn, easeOut, pop, prog, shotOf} from '../engine/kit';
import {Bean3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Burst, Flash, Icon, Pill} from '../engine/Overlays';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const RAIL_X = 1.55, TOP = 22;

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [3, 7, 11], look: [0, 5, 0], drift: [-1, -1.5, -1]},
  {shot: 'why', pos: [2, 4.5, 8], look: [0, 4, 0], drift: [-0.5, 0, -0.5]},
  {shot: 'rope', pos: [4, 8, 13], look: [0, 6.5, 0], drift: [-1, 0, -1], cut: true},
  {shot: 'drop', pos: [3, 5, 12], look: [0, 3, 0], drift: [0, -1, 0]},
  {shot: 'otis', pos: [2, 2.2, 6], look: [0, 1.4, 0], drift: [-0.5, 0, -0.8], cut: true},
  {shot: 'rails', pos: [5, 4, 13], look: [0, 6, 0], drift: [-2, 3, -1]},
  {shot: 'spring', pos: [2.6, 11.4, 5.2], look: [0, 9.6, 0], drift: [-1, 0, -0.5]},
  {shot: 'snap', pos: [3.6, 11, 7], look: [0, 9.2, 0], drift: [-1.5, -0.5, -0.5]},
  {shot: 'jam', pos: [3.0, 10.4, 2.8], look: [RAIL_X - 0.3, 9.7, 0], drift: [-0.4, 0, -0.3]},
  {shot: 'demo', pos: [0, 6, 18], look: [0, 6, 0], drift: [0, 0, -4], cut: true},
  {shot: 'cut', pos: [2, 9.5, 6], look: [0, 9, 0], drift: [0, 0, -0.5]},
  {shot: 'stop', pos: [3, 8.5, 8], look: [0, 8.5, 0], drift: [-1, 0, 0]},
  {shot: 'safe', pos: [-2, 9.8, 5], look: [0, 9.6, 0], drift: [1, 0, -0.5]},
  {shot: 'cables', pos: [3, 10, 9], look: [0, 8, 0], drift: [-2, 1, -1], cut: true},
  {shot: 'governor', pos: [5, 14, 16], look: [0, 12, 0], drift: [-2, -2, -2]},
  {shot: 'end', pos: [0, 4.2, 6.5], look: [0, 3.6, 0], drift: [0, 0.5, 3]},
];

type Mode = 'modern' | 'old' | 'otis' | 'hall';

const Rails: React.FC<{h: number; glow?: number}> = ({h, glow = 0}) => (
  <group>
    {[-1, 1].map((sd) => (
      <group key={sd} position={[sd * RAIL_X, 0, 0]}>
        <Box p={[sd * 0.1, h / 2, 0]} s={[0.12, h, 0.3]} c="#8d949c" m={0.6} r={0.35} />
        {Array.from({length: Math.floor(h / 0.35)}, (_, i) => (
          <mesh key={i} position={[-sd * 0.02, 0.2 + i * 0.35, 0]} rotation={[0, 0, sd * 0.5]}>
            <boxGeometry args={[0.16, 0.12, 0.28]} />
            <meshStandardMaterial color="#9aa1aa" metalness={0.6} roughness={0.35} emissive="#ffc83d" emissiveIntensity={glow} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** The car / platform with Otis brake on top. spring 0 = taut (bowed), 1 = released (flat, pawls out). */
const Car: React.FC<{y: number; mode: Mode; spring: number; t: number; people?: boolean; showSpring?: boolean; springGlow?: number; clamp?: number}> = ({y, mode, spring, t, people, showSpring = true, springGlow = 0, clamp: cl = 0}) => {
  const wood = mode === 'old' || mode === 'hall';
  const bow = 0.55 * (1 - spring);
  const half = 1.25 - 0.05 + spring * 0.3;
  const ang = Math.atan2(bow, half);
  const len = Math.hypot(bow, half);
  return (
    <group position={[0, y, 0]}>
      <Box p={[0, 0, 0]} s={[2.6, 0.18, 2.2]} c={wood ? '#9a6a3a' : '#c9ccd1'} tex={wood ? 'wood' : 'metal'} />
      {!wood && <>
        <Box p={[0, 1.4, -1.05]} s={[2.6, 2.8, 0.1]} c="#d9dde2" tex="metal" m={0.5} r={0.4} />
        <Box p={[-1.25, 1.4, 0]} s={[0.1, 2.8, 2.2]} c="#cfd3d8" o={0.55} />
        <Box p={[1.25, 1.4, 0]} s={[0.1, 2.8, 2.2]} c="#cfd3d8" o={0.55} />
        <Box p={[0, 2.85, 0]} s={[2.6, 0.12, 2.2]} c="#b9bec4" />
      </>}
      {wood && <>
        {[-1.1, 1.1].map((x) => <Box key={x} p={[x, 1.6, -0.9]} s={[0.14, 3.2, 0.14]} c="#7a5230" tex="wood" />)}
        <Box p={[0, 3.2, -0.9]} s={[2.4, 0.16, 0.16]} c="#7a5230" tex="wood" />
      </>}
      {showSpring && (
        <group position={[0, wood ? 3.3 : 2.95, 0]}>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * half / 2, bow / 2, 0]} rotation={[0, 0, -sd * ang]}>
              <boxGeometry args={[len, 0.1, 0.35]} />
              <meshStandardMaterial color="#5b6168" metalness={0.7} roughness={0.3} emissive="#ffc83d" emissiveIntensity={springGlow} />
            </mesh>
          ))}
          {/* pawls */}
          {[-1, 1].map((sd) => <Box key={'p' + sd} p={[sd * (half + 0.1 + spring * 0.12), 0, 0]} s={[0.25 + spring * 0.25, 0.16, 0.3]} c="#E3262B" m={0.4} e="#ff3b3b" ei={spring * 0.6} />)}
        </group>
      )}
      {cl > 0 && [-1, 1].map((sd) => <Box key={'c' + sd} p={[sd * (RAIL_X - 0.05), 1.0, 0.25]} s={[0.3, 0.6, 0.18]} c="#E3262B" e="#ff3b3b" ei={0.5 * cl} />)}
      {people && <>
        <Bean3D p={[-0.55, 0.09, 0.1]} s={0.9} body="#e67e22" t={t} />
        <Bean3D p={[0.55, 0.09, -0.1]} s={0.95} body="#8e44ad" t={t} />
      </>}
      {mode === 'hall' && <Bean3D p={[0, 0.09, 0.2]} s={1.05} body="#2c2c34" hat="top" t={t} wave={t > 0} />}
    </group>
  );
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const inShot = (a: string, b?: string) => t >= S(a).s && t < (b ? S(b).s : 1e9);

  let mode: Mode = 'modern';
  if (inShot('rope', 'otis')) mode = 'old';
  else if (inShot('otis', 'demo')) mode = 'otis';
  else if (inShot('demo', 'cables')) mode = 'hall';

  // car height, rope state, spring state
  let carY = 5, ropeOK = true, spring = 0, shake = 0, people = true, cablesN = 1, railsH = TOP, springGlow = 0, cl = 0, gov = false, govSpin = 0;
  if (t < S('rope').s) {
    const tt = t; const brk = 0.9;
    if (tt < brk) carY = 4 + tt * 1.2;
    else { ropeOK = false; spring = clamp((tt - brk) / 0.15); const fall = Math.min(tt, 1.45) - brk; carY = 4 + brk * 1.2 - 4.9 * fall * fall; if (tt > 1.45 && tt < 1.75) shake = 0.12; }
    cablesN = 1;
  } else if (mode === 'old') {
    people = false; railsH = 0;
    const brk = S('drop').s + 0.25;
    if (t < brk) carY = 6 + (t - S('rope').s) * 0.25;
    else { ropeOK = false; const f = t - brk; carY = 6 + (brk - S('rope').s) * 0.25 - 9.8 * f * f; }
  } else if (mode === 'otis') {
    people = false;
    railsH = t < S('rails').s ? 0 : TOP * easeOut(prog(t, S('rails').s, 1.6));
    carY = 7;
    const showCar = t >= S('spring').s;
    if (!showCar) carY = -50;
    springGlow = inShot('spring', 'snap') ? 0.5 + 0.4 * Math.sin(t * 8) : 0;
    const brk = S('snap').s + 0.5;
    if (t >= brk) { ropeOK = false; spring = clamp((t - brk) / 0.12); const f = Math.min(t - brk, 0.22); carY = 7 - 4.9 * f * f; if (t - brk > 0.22 && t - brk < 0.5) shake = 0.1; }
  } else if (mode === 'hall') {
    people = false; railsH = 14;
    const brk = S('cut').s + 0.35;
    carY = 8;
    if (t >= brk) { ropeOK = false; spring = clamp((t - brk) / 0.12); const f = Math.min(t - brk, 0.2); carY = 8 - 4.9 * f * f; if (t - brk > 0.2 && t - brk < 0.45) shake = 0.08; }
  } else {
    cablesN = 6; carY = 6;
    if (inShot('governor', 'end')) {
      gov = true; const tt = t - S('governor').s; const stopAt = 2.6;
      const v = Math.min(tt, stopAt); carY = 9 - 0.6 * v * v; govSpin = tt < stopAt ? tt * tt * 3 : stopAt * stopAt * 3;
      if (tt >= stopAt) { cl = clamp((tt - stopAt) / 0.15); if (tt - stopAt < 0.3) shake = 0.08; }
    }
    if (inShot('end')) { carY = 0.2; }
  }

  const ropeTop = TOP + 2;
  const carTop = carY + (mode === 'old' || mode === 'hall' ? 3.3 : 2.95);
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={42} />
      <Lights sun={[8, 30, 14]} intensity={2.4} shadowSize={20} />
      <fog attach="fog" args={[mode === 'hall' ? '#d9c7a8' : '#cfe0ef', 25, 70]} />
      {/* shaft or hall */}
      {mode !== 'hall' && <>
        <Box p={[0, TOP / 2, -1.4]} s={[4.2, TOP + 6, 0.2]} c={mode === 'old' ? '#c9b48f' : '#e6ebf0'} r={0.95} tex="concrete" />
        {Array.from({length: 8}, (_, i) => <Box key={i} p={[0, i * 3, -1.28]} s={[4.2, 0.06, 0.02]} c="#b8c2cc" shadow={false} />)}
        <Box p={[0, -0.1, 0]} s={[6, 0.2, 6]} c="#9aa3ad" tex="concrete" />
      </>}
      {mode === 'hall' && <>
        <Box p={[0, -0.1, 0]} s={[40, 0.2, 40]} c="#a87d4f" tex="wood" />
        <Box p={[0, 10, -8]} s={[40, 20, 0.3]} c="#e8d5b0" tex="concrete" />
        {Array.from({length: 18}, (_, i) => <Bean3D key={i} p={[-6 + (i % 6) * 2.4 + (Math.floor(i / 6) % 2) * 1.2, 0, 3 + Math.floor(i / 6) * 1.6]} s={0.95} body={['#3d3d48', '#5a3a2a', '#2c3e50', '#6b4a3a'][i % 4]} hat={i % 2 ? 'top' : 'none'} rotY={Math.PI} t={t + i} bob={t > S('safe').s ? 0.15 : 0} />)}
      </>}
      <Rails h={railsH} glow={inShot('rails', 'spring') || inShot('jam', 'demo') ? 0.25 + 0.2 * Math.sin(t * 8) : 0} />
      {mode === 'otis' && t < S('spring').s && <Bean3D p={[0, 0, 0.6]} s={1.2} body="#2c2c34" hat="top" t={t} wave={t > S('otis').s + 0.4} />}
      <Car y={carY} mode={mode} spring={spring} t={t} people={people && mode === 'modern'} showSpring={mode !== 'modern' || t < S('rope').s} springGlow={springGlow} clamp={cl} />
      {/* rope / cables */}
      {ropeOK && Array.from({length: cablesN}, (_, i) => {
        const x = cablesN === 1 ? 0 : -0.5 + i * 0.2; const len = ropeTop - carTop;
        const hl = inShot('cables', 'governor') && t > S('cables').s + 0.6 + i * 0.25;
        return <mesh key={i} position={[x, carTop + len / 2, 0]}><cylinderGeometry args={[0.04, 0.04, len, 8]} /><meshStandardMaterial color={mode === 'old' || mode === 'hall' ? '#b08850' : hl ? '#ffc83d' : '#444'} emissive={hl ? '#ffc83d' : '#000'} emissiveIntensity={hl ? 0.8 : 0} /></mesh>;
      })}
      {!ropeOK && <>
        {/* snapped ends: upper part whips up, lower part falls slack */}
        <mesh position={[0.1, ropeTop - 2, 0]} rotation={[0, 0, 0.2]}><cylinderGeometry args={[0.04, 0.04, 4, 8]} /><meshStandardMaterial color="#555" /></mesh>
        <mesh position={[0.3, carTop + 0.25, 0]} rotation={[0, 0, 1.3]}><cylinderGeometry args={[0.04, 0.04, 1, 8]} /><meshStandardMaterial color="#555" /></mesh>
      </>}
      {/* governor wheel */}
      {gov && <group position={[1.0, 16, 0.3]} rotation={[0, 0, -govSpin]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.8, 0.8, 0.2, 24]} /><meshStandardMaterial color="#E3262B" metalness={0.4} /></mesh>
        {[0, 1, 2].map((k) => <Box key={k} p={[0, 0, 0.12]} s={[1.5, 0.12, 0.05]} c="#222" rot={[0, 0, (k * Math.PI) / 3]} shadow={false} />)}
      </group>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const hall = t >= S('demo') && t < S('cables');
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: hall ? 'linear-gradient(#f3e3c4, #c9a878)' : 'linear-gradient(#bcdcf5, #eef6fc)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [3, 7, 11]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="If the cable snaps, you DON'T fall" to={S('rope')} color="#E3262B" />
      <Flash at={0.9} max={0.6} />
      <Icon kind="check" from={1.75} to={S('rope')} x={0.5} y={0.3} size={200} />
      <BigText text="1850s" from={S('rope') + 0.05} to={S('drop')} y={0.27} size={150} />
      <Icon kind="cross" from={S('drop') + 0.5} to={S('otis')} x={0.5} y={0.32} size={240} />
      <Pill text="ELISHA OTIS" from={wordT(tl, 'elisha') - 0.05} to={S('rails')} y={0.3} color="#ffffff" />
      <Pill text="TOOTHED RAILS" from={wordT(tl, 'teeth') - 0.15} to={S('spring')} y={0.3} />
      <Pill text="STEEL SPRING" from={wordT(tl, 'spring', S('spring')) - 0.1} to={S('snap')} y={0.3} />
      <Flash at={S('snap') + 0.5} max={0.5} />
      <Burst at={S('snap') + 0.72} y={0.42} r={300} />
      <Pill text="LOCKED IN THE TEETH" from={S('jam') + 0.2} to={S('demo')} y={0.3} color="#ff6b6b" />
      <BigText text="1854" sub="NEW YORK" from={S('demo') + 0.05} to={S('cut')} y={0.25} size={150} />
      <Flash at={S('cut') + 0.35} max={0.6} />
      <BigText text="ALL SAFE" sub="GENTLEMEN" from={S('safe') + 0.05} to={S('cables')} y={0.27} size={150} />
      <Pill text="EACH CABLE HOLDS THE CAR" from={wordT(tl, 'each', S('cables')) - 0.1} to={S('governor')} y={0.3} size={46} />
      <Pill text="SPEED GOVERNOR" from={wordT(tl, 'governor') - 0.1} to={S('end')} y={0.3} color="#ff8a6a" />
      <Icon kind="check" from={S('end') + 0.5} x={0.5} y={0.3} size={200} label="SAFEST RIDE" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 0.9, name: 'stamp', vol: 0.7}, {at: 0.95, name: 'whoosh', vol: 0.6}, {at: 1.45, name: 'impact', vol: 0.75}, {at: 1.75, name: 'ding', vol: 0.4}];
  tl.shots.slice(2).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('rope') + 0.05, name: 'pop', vol: 0.45}, {at: S('drop') + 0.25, name: 'stamp', vol: 0.6}, {at: S('drop') + 0.3, name: 'whoosh', vol: 0.6});
  out.push({at: wordT(tl, 'elisha') - 0.05, name: 'pop', vol: 0.45});
  for (let k = 0; k < 10; k++) out.push({at: S('rails') + k * 0.16, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'teeth') - 0.15, name: 'pop', vol: 0.45}, {at: wordT(tl, 'spring', S('spring')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('snap') + 0.5, name: 'stamp', vol: 0.75}, {at: S('snap') + 0.72, name: 'impact', vol: 0.8});
  out.push({at: S('jam') + 0.2, name: 'thud', vol: 0.5}, {at: S('demo') + 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('cut') + 0.35, name: 'stamp', vol: 0.75}, {at: S('cut') + 0.55, name: 'thud', vol: 0.8});
  out.push({at: S('safe') + 0.05, name: 'ding', vol: 0.45});
  for (let i = 0; i < 6; i++) out.push({at: S('cables') + 0.6 + i * 0.25, name: 'blip', vol: 0.3});
  out.push({at: S('governor') + 0.3, name: 'riser', vol: 0.4}, {at: S('governor') + 2.6, name: 'impact', vol: 0.7});
  out.push({at: S('end') + 0.5, name: 'ding', vol: 0.45});
  return out;
};

export const elevator: EpisodeModule = {Visual, sfx};
