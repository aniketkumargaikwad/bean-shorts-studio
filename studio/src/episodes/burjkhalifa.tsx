import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeOut, prog, shotOf} from '../engine/kit';
import {Arrow3D, Bean3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import {useT} from '../engine/text';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const TH = 2.4, NT = 9;

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [0, 2.4, 11.5], look: [0, 2.1, 0], drift: [0.4, 0, -1.2]},
  {shot: 'swirl', pos: [15, 9, 24], look: [0, 9, 0], drift: [-1.5, 0.5, -1.5], cut: true},
  {shot: 'vortex', pos: [14, 10, 24], look: [0, 9.5, 0], drift: [-1.5, 0, -1.5]},
  {shot: 'square', pos: [-14, 10, 24], look: [0, 9.5, 0], drift: [2, 0, -1.5]},
  {shot: 'ytower', pos: [12, 44, 30], look: [0, 6, 0], drift: [-1, -6, 0], cut: true},
  {shot: 'core', pos: [13, 38, 30], look: [0, 6, 0], drift: [-1, -2, 0]},
  {shot: 'spiral', pos: [20, 13, 36], look: [0, 12, 0], drift: [-3, 1, -2]},
  {shot: 'confuse', pos: [20, 14, 36], look: [0, 12, 0], drift: [-4, 0, -1]},
  {shot: 'tunnel', pos: [4, 3.5, 14], look: [0, 3.2, 0], drift: [-1.5, 0, -1.5], cut: true},
  {shot: 'tall', pos: [14, 3, 40], look: [0, 12.5, 0], drift: [-3, 8, -4], cut: true},
  {shot: 'piles', pos: [11, 0.5, 24], look: [0, -2.5, 0], drift: [-1, -0.5, -1], cut: true},
  {shot: 'friction', pos: [10, -1, 22], look: [0, -4.5, 0], drift: [-1.5, -0.5, -1]},
  {shot: 'end', pos: [5, 2, 44], look: [0, 12, 0], drift: [-1, 1, -4], cut: true},
];

const fract = (x: number) => x - Math.floor(x);

/** The Y tower: 3 wings per tier + hex core. setb 0 = straight wings, 1 = spiral setbacks. */
const Tower: React.FC<{grow?: number; setb?: number; wingO?: number; coreGlow?: number; tiers?: number}> = ({grow = 1, setb = 0, wingO = 1, coreGlow = 0, tiers = NT}) => (
  <group scale={[1, Math.max(0.001, grow), 1]}>
    {Array.from({length: tiers}, (_, i) => (
      <group key={i} position={[0, i * TH, 0]}>
        {[0, 1, 2].map((k) => {
          const L = Math.max(1.6, 3.4 - setb * 0.4 * (i + k * 0.8));
          return (
            <group key={k} rotation={[0, Math.PI / 2 + (k * Math.PI * 2) / 3, 0]} scale={[L, 1, 1]}>
              <Box p={[0.5, TH / 2, 0]} s={[1, TH - 0.04, 1.7]} c={i % 2 ? '#a9c6e2' : '#c4daf0'} m={0.5} r={0.3} tex="metal" o={wingO} shadow={wingO > 0.9} />
            </group>
          );
        })}
      </group>
    ))}
    {tiers >= NT && <mesh position={[0, NT * TH + 2.2, 0]}><coneGeometry args={[0.55, 4.4, 10]} /><meshStandardMaterial color="#dfe6ee" metalness={0.7} roughness={0.25} /></mesh>}
    <mesh position={[0, (tiers * TH) / 2, 0]}><cylinderGeometry args={[1.3, 1.3, tiers * TH - 0.2, 6]} /><meshStandardMaterial color={coreGlow > 0 ? '#ffc83d' : '#8d949c'} emissive="#ffc83d" emissiveIntensity={coreGlow} metalness={0.3} roughness={0.5} /></mesh>
  </group>
);

/** Swirls peeling off a tower. mix 0 = all in sync (red), 1 = every height different (blue). */
const Swirls: React.FC<{t: number; t0: number; heights: number[]; x0: number; mix: number}> = ({t, t0, heights, x0, mix}) => {
  const c = new THREE.Color('#ff4d4d').lerp(new THREE.Color('#4dc3ff'), mix);
  return (
    <group>
      {heights.flatMap((h, hi) => [-1, 1].map((sd) => {
        const ph = (sd > 0 ? 0.5 : 0) + mix * fract(hi * 0.37 + 0.13);
        const u = fract((t - t0) * 0.7 + ph);
        const sz = (0.45 + u * 0.8) * (1 + mix * (fract(hi * 1.7) - 0.4));
        return (
          <mesh key={`${hi}_${sd}`} position={[x0 + u * 6.5, h, sd * (x0 * 0.75 + u * 0.6)]} rotation={[Math.PI / 2, 0, 0]} scale={sz}>
            <torusGeometry args={[1, 0.2, 12, 28]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.7} transparent opacity={Math.min(1, (1 - u) * 1.6)} />
          </mesh>
        );
      }))}
    </group>
  );
};

const WindArrows: React.FC<{t: number; ys: number[]; x?: number}> = ({t, ys, x = -9}) => (
  <group>
    {ys.map((y, i) => [-2, 2].map((z) => <Arrow3D key={`${i}_${z}`} p={[x + ((t * 3 + i * 0.7) % 2), y, z]} len={3} r={0.12} o={0.85} />))}
  </group>
);

const Fan: React.FC<{t: number}> = ({t}) => (
  <group position={[-6.5, 2.4, 0]} rotation={[0, 0, t * 14]}>
    {[0, 1, 2, 3].map((k) => <Box key={k} p={[0, 0, 0]} s={[0.15, 3.4, 0.5]} c="#5b6168" m={0.6} rot={[0, 0, (k * Math.PI) / 4]} />)}
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.4, 16]} /><meshStandardMaterial color="#E3262B" /></mesh>
  </group>
);

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const cam = cameraAt(tl, camKeys, t);
  const inShot = (a: string, b?: string) => t >= S(a) && t < (b ? S(b) : 1e9);

  const hook = t < S('swirl');
  const square = inShot('swirl', 'ytower');
  const tunnel = inShot('tunnel', 'tall');
  const yTower = !hook && !square && !tunnel;
  const underground = inShot('piles', 'end');

  // Y tower state
  const grow = inShot('ytower', 'core') ? easeOut(prog(t, S('ytower'), 1.1)) : 1;
  const setb = t < S('spiral') ? 0 : easeOut(prog(t, S('spiral') + 0.3, 1.5));
  const tStep = wordT(tl, 'step', S('spiral'));
  const mixY = inShot('spiral', 'confuse') ? easeOut(prog(t, tStep, 0.9)) : inShot('confuse', 'tunnel') ? 1 : 0;
  const swaying = inShot('spiral', 'confuse') ? 0.5 * (1 - mixY) : 0;
  const sqSway = t >= wordT(tl, 'sway') ? easeOut(prog(t, wordT(tl, 'sway'), 0.6)) : 0;

  // bean in the street
  const lean = 0.3 + 0.08 * Math.sin(t * 9);

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={hook ? 0.05 : 0} fov={42} />
      <Lights sun={[14, 34, 20]} intensity={2.4} shadowSize={34} />
      <fog attach="fog" args={['#e8d9b8', 45, 150]} />

      {/* ground */}
      {!underground && <Box p={[0, -0.2, 0]} s={[90, 0.4, 90]} c="#dcc48e" r={1} tex="soil" tile={6} />}
      {underground && <>
        <Box p={[0, -6.2, 0]} s={[34, 12, 34]} c="#d9bf86" r={1} tex="soil" tile={5} o={0.22} shadow={false} />
        <Box p={[0, 0.02, 0]} s={[34, 0.06, 34]} c="#c9ae72" shadow={false} />
      </>}

      {/* hook: street between two buildings */}
      {hook && <>
        <Box p={[-5.2, 8, 0]} s={[5, 16, 12]} c="#b9c3cf" tex="concrete" />
        <Box p={[5.2, 8, 0]} s={[5, 16, 12]} c="#c8c0b4" tex="concrete" />
        <group position={[0, 0, 2.5]} rotation={[lean, 0, 0]}><Bean3D p={[0, 0, 0]} s={1.25} body="#e67e22" t={t} /></group>
        {[0.8, 1.9, 3.0].map((y, i) => [-1.8, 1.8].map((x) => <Arrow3D key={`${i}_${x}`} p={[x, y, -6 + ((t * 5 + i * 1.3) % 5)]} rotY={-Math.PI / 2} len={2.4} r={0.1} o={0.8} />))}
      </>}

      {/* plain square tower */}
      {square && <>
        <group rotation={[0.06 * sqSway * Math.sin(t * 6.5), 0, 0]}>
          <Box p={[0, 9, 0]} s={[3.6, 18, 3.6]} c="#c4d3e2" m={0.4} r={0.35} tex="metal" />
        </group>
        <Swirls t={t} t0={S('swirl')} heights={inShot('swirl', 'vortex') ? [9] : [3, 7, 11, 15]} x0={2.4} mix={0} />
        <WindArrows t={t} ys={[4, 10, 15]} />
      </>}

      {/* Y tower */}
      {yTower && <group rotation={[0.045 * swaying * Math.sin(t * 6.5), 0, 0]}>
        <Tower grow={grow} setb={setb} wingO={inShot('core', 'spiral') ? 0.5 : 1} coreGlow={inShot('core', 'spiral') ? 0.7 + 0.3 * Math.sin(t * 8) : 0} />
      </group>}
      {yTower && inShot('spiral', 'tunnel') && <>
        <Swirls t={t} t0={S('spiral')} heights={[3, 7, 11, 15]} x0={3.8} mix={mixY} />
        <WindArrows t={t} ys={[4, 10, 15]} />
      </>}

      {/* wind tunnel with a small model */}
      {tunnel && <>
        <Box p={[0, -0.1, 0]} s={[16, 0.2, 7]} c="#5b6168" m={0.5} tex="metal" />
        <Box p={[0, 4.8, -3.4]} s={[16, 10, 0.2]} c="#cfd8e3" o={0.35} shadow={false} />
        <Fan t={t} />
        <group scale={0.28}><Tower setb={1} /></group>
        {[0.8, 2.2, 3.6].map((y, i) => [-1, 1].map((z) => <Arrow3D key={`${i}_${z}`} p={[-5 + ((t * 3 + i * 0.6) % 2.4), y, z * 1.4]} len={2} r={0.08} o={0.85} />))}
      </>}

      {/* foundation */}
      {underground && <>
        <Box p={[0, -0.7, 0]} s={[9, 1.4, 9]} c="#a8a8a2" tex="concrete" o={t >= S('piles') + 0.4 ? 1 : 0} />
        {t >= wordT(tl, 'concrete', S('piles')) && [-3, -1, 1, 3].flatMap((x) => [-3, -1, 1, 3].map((z) => {
          const k = easeOut(prog(t, wordT(tl, 'concrete', S('piles')) + (Math.abs(x) + Math.abs(z)) * 0.04, 0.4));
          const fr = inShot('friction') ? 0.5 + 0.4 * Math.sin(t * 8 + x) : 0;
          return <mesh key={`${x}_${z}`} position={[x, -1.4 - 4.5 * k, z]} scale={[1, k, 1]}><cylinderGeometry args={[0.32, 0.32, 9, 12]} /><meshStandardMaterial color="#8d949c" emissive="#ffc83d" emissiveIntensity={fr * 0.5} metalness={0.2} roughness={0.7} /></mesh>;
        }))}
        {inShot('friction') && [-4.5, 4.5].flatMap((x) => [-5, -7.5].map((y) => <Arrow3D key={`${x}_${y}`} p={[x * 0.9, y, 4.8]} rotZ={Math.PI / 2} len={1.8} r={0.12} color="#ffc83d" />))}
      </>}

      {/* tall full tower (stays visible above ground) */}
      {(inShot('tall', 'end') && !underground) && <Tower setb={1} />}
      {underground && <Tower setb={1} />}
      {inShot('end') && <>
        <Tower setb={1} />
        <Bean3D p={[-3.5, 0, 28]} s={2.2} body="#e67e22" rotY={Math.PI} t={t} />
      </>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  const S = (id: string) => shotOf(tl, id).s;
  const tMetres = wordT(tl, 'metres', S('tall')) + 0.15;
  const tSides = wordT(tl, 'sides', S('friction'));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#9fd0f2, #f4e6c8)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [0, 2.3, 9]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="The wind shoves YOU. Now picture a skyscraper." to={S('swirl')} color="#E3262B" />
      <Pill text="VORTEX SHEDDING" from={wordT(tl, 'vortex') - 0.05} to={S('square')} y={0.3} />
      <div style={{position: 'absolute', left: 0, right: 0, top: '30%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 84, color: '#fff', WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', opacity: t >= S('square') + 0.4 && t < S('ytower') ? 1 : 0}}>
        <Annotate kind="underline" from={S('square') + 0.8} dur={0.6}><span>{T('ALL IN SYNC')}</span></Annotate>
      </div>
      <BigText text="Y-SHAPE" sub="3 WINGS" from={S('ytower') + 0.1} to={S('core')} y={0.27} size={150} />
      <Pill text="BUTTRESSED CORE" from={wordT(tl, 'buttressed') - 0.05} to={S('spiral')} y={0.3} />
      <DrawArrow d="M 250 760 C 330 760 400 800 470 880" from={S('core') + 0.3} dur={0.6} to={S('spiral')} />
      <DrawArrow d="M 830 760 C 750 760 680 800 610 880" from={S('core') + 0.5} dur={0.6} to={S('spiral')} />
      <Pill text="SPIRAL SETBACKS" from={wordT(tl, 'step') - 0.1} to={S('confuse')} y={0.3} size={52} />
      <KineticTitle text="CONFUSE THE WIND" from={wordT(tl, 'different') - 0.1} to={S('tunnel')} y={0.3} size={100} accent={['confuse']} />
      <Pill text="WIND TUNNEL TESTS" from={S('tunnel') + 0.15} to={S('tall')} y={0.3} size={52} />
      <StarBurst at={S('tall') + 0.1} y={0.35} r={380} />
      <BigText text="828 M" from={S('tall') + 0.05} to={tMetres} y={0.27} size={170} />
      <BigText text="163 FLOORS" from={tMetres} to={S('piles')} y={0.27} size={130} />
      <Pill text="CONCRETE PILES" from={wordT(tl, 'concrete', S('piles')) - 0.1} to={S('friction')} y={0.3} />
      <Pill text="FRICTION PILE" from={wordT(tl, 'friction', tSides) - 0.1} to={S('end')} y={0.3} />
      <Burst at={wordT(tl, 'friction', tSides)} y={0.5} r={240} />
      <Icon kind="check" from={S('end') + 0.5} x={0.5} y={0.3} size={200} label="CONFUSES THE WIND" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const tSides = wordT(tl, 'sides', S('friction'));
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 0.05, name: 'pop', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.3}));
  out.push({at: wordT(tl, 'vortex') - 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'sway'), name: 'thud', vol: 0.5});
  out.push({at: S('square') + 0.8, name: 'blip', vol: 0.4}, {at: S('ytower') + 0.1, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'buttressed') - 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'step') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'different') - 0.1, name: 'stamp', vol: 0.6}, {at: S('tunnel') + 0.15, name: 'pop', vol: 0.45});
  out.push({at: S('tall') + 0.1, name: 'impact', vol: 0.7}, {at: wordT(tl, 'metres', S('tall')) + 0.15, name: 'pop', vol: 0.5});
  out.push({at: S('piles') + 0.4, name: 'thud', vol: 0.7}, {at: wordT(tl, 'concrete', S('piles')) - 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 5; k++) out.push({at: wordT(tl, 'concrete', S('piles')) + k * 0.12, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'friction', tSides), name: 'impact', vol: 0.6}, {at: S('end') + 0.5, name: 'ding', vol: 0.45});
  return out;
};

export const burjkhalifa: EpisodeModule = {Visual, sfx};
