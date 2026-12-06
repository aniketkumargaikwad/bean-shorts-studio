import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeIn, easeInOut, lerp, prog, shotOf} from '../engine/kit';
import {Arrow3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, LightLeak, StarBurst} from '../engine/Motion';
import {Look} from '../engine/Look';
import {FONT} from '../engine/Captions';
import {useT} from '../engine/text';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const WS = 1.6; // water surface height
const Y0 = 1.7; // sub centre when surfaced

// camera poses are relative to a surfaced sub; the rig follows the sub's depth (see `follow`)
const camKeys: CamKey[] = [
  {shot: 'hook', pos: [3, 2.2, 21], look: [0, 0.9, 0], drift: [-1, 0.3, -1.5]},
  {shot: 'weight', pos: [-4, 1.6, 17], look: [0, 0.8, 0], drift: [1.5, 0, -1], cut: true},
  {shot: 'hollow', pos: [0, 0.8, 17], look: [0, 0.6, 0], drift: [0.5, 0.2, -1], cut: true},
  {shot: 'tanks', pos: [2.2, 1.8, 11.5], look: [0, 1.0, 0], drift: [-1, 0, -0.6]},
  {shot: 'dive', pos: [-1, 2.4, 13], look: [-0.5, 1.4, 0], drift: [0.6, 0, -0.8], cut: true},
  {shot: 'heavy', pos: [4, 0.8, 19], look: [0, 0.6, 0], drift: [-1.5, 0, -1], cut: true},
  {shot: 'neutral', pos: [0, 0.8, 18], look: [0, 0.5, 0], drift: [0.6, 0.2, -1]},
  {shot: 'hover', pos: [-4, 1.0, 17], look: [0, 0.4, 0], drift: [1.5, 0, -1], cut: true},
  {shot: 'trim', pos: [0, 0.8, 15], look: [0, 0.2, 0], drift: [0.5, 0, -1], cut: true},
  {shot: 'planes', pos: [-1, 1.8, 16], look: [-1, 1.2, 0], drift: [1, 0, -1], cut: true},
  {shot: 'up', pos: [2.5, 0.6, 17], look: [0, 0.4, 0], drift: [-1, 0, -1], cut: true},
  {shot: 'blow', pos: [-3, 0.8, 16], look: [0, 0.4, 0], drift: [1.5, 0, -1]},
  {shot: 'emergency', pos: [0, 0, 19], look: [0, 0.8, 0], drift: [0, 0.4, -1.5], cut: true},
  {shot: 'end', pos: [0, 2.2, 19], look: [0, 1.0, 0], drift: [0.5, 0, 1.5], cut: true},
];

const Edges: React.FC<{s: [number, number, number]; color?: string}> = ({s, color = '#ffffff'}) => (
  <lineSegments>
    <edgesGeometry args={[new THREE.BoxGeometry(...s)]} />
    <lineBasicMaterial color={color} />
  </lineSegments>
);

/** Translucent tank with a water level (w 0..1). */
const Tank: React.FC<{p: [number, number, number]; s: [number, number, number]; w: number; glow?: number; water?: string; edge?: string}> = ({p, s, w, glow = 0, water = '#1e7fd6', edge = '#ffffff'}) => {
  const h = s[1] * 0.94 * w;
  return (
    <group position={p}>
      <Box p={[0, 0, 0]} s={s} c="#d6efff" o={0.25} e={glow > 0 ? '#ffc83d' : undefined} ei={glow} shadow={false} />
      {w > 0.01 && <Box p={[0, -s[1] * 0.47 + h / 2, 0]} s={[s[0] * 0.94, h, s[2] * 0.94]} c={water} o={0.85} r={0.3} shadow={false} />}
      <Edges s={s} color={edge} />
    </group>
  );
};

type SubState = {w: number; trimB: number; trimS: number; fin: number; vent: boolean; ventBub: boolean; flood: boolean; blow: boolean; air: boolean; tankGlow: number; trimGlow: number; flaskGlow: number; hullGlow: number};

const Sub: React.FC<{y: number; pitch: number; st: SubState; t: number}> = ({y, pitch, st, t}) => {
  const hullMat = <meshStandardMaterial color="#a9b9cb" transparent opacity={0.3} roughness={0.4} metalness={0.3} depthWrite={false} emissive="#ffc83d" emissiveIntensity={st.hullGlow} />;
  const flood = st.flood ? 1 : 0;
  const nb = 14;
  return (
    <group position={[0, y, 0]} rotation={[0, 0, pitch]} scale={0.72}>
      {/* hollow hull (cutaway) */}
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.1, 1.1, 6, 32]} />{hullMat}</mesh>
      <mesh position={[3, 0, 0]} scale={[1.5, 1, 1]}><sphereGeometry args={[1.1, 32, 20]} />{hullMat}</mesh>
      <mesh position={[-3, 0, 0]} scale={[1.7, 1, 1]}><sphereGeometry args={[1.1, 32, 20]} />{hullMat}</mesh>
      {[-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((x) => {
        const r = x > 3 ? 1.1 * Math.sqrt(1 - ((x - 3) / 1.65) ** 2) : x < -3 ? 1.1 * Math.sqrt(1 - ((-3 - x) / 1.87) ** 2) : 1.1;
        return <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[r, 0.035, 8, 40]} /><meshStandardMaterial color="#56677a" metalness={0.5} roughness={0.4} /></mesh>;
      })}
      {/* compressed-air flasks */}
      {[-0.4, 0, 0.4].map((z, i) => (
        <mesh key={i} position={[0, -0.25 + (i === 1 ? 0.25 : 0), z * 0.9]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 2.4, 16]} />
          <meshStandardMaterial color="#e3262b" metalness={0.4} roughness={0.35} emissive="#ff5a3b" emissiveIntensity={st.flaskGlow} />
        </mesh>
      ))}
      {/* trim tanks (bow + stern) */}
      <Tank p={[2.4, -0.1, 0]} s={[1.0, 0.9, 1.0]} w={st.trimB} water="#ffb03d" glow={st.trimGlow} edge="#ffc83d" />
      <Tank p={[-2.6, -0.1, 0]} s={[1.0, 0.9, 1.0]} w={st.trimS} water="#ffb03d" glow={st.trimGlow} edge="#ffc83d" />
      {/* main ballast tanks (top + bottom) */}
      <Tank p={[-0.1, 1.38, 0]} s={[4.6, 0.7, 1.6]} w={st.w} glow={st.tankGlow} />
      <Tank p={[-0.1, -1.38, 0]} s={[4.6, 0.7, 1.6]} w={st.w} glow={st.tankGlow} />
      {/* flood ports on the bottom tank */}
      {[-1.6, -0.5, 0.6, 1.7].map((x) => <Box key={x} p={[x, -1.73, 0.5]} s={[0.4, 0.06, 0.3]} c="#15202b" shadow={false} />)}
      {/* vent on top */}
      <Box p={[-1.6, 1.85, 0]} s={[0.3, 0.32, 0.3]} c="#ffc83d" m={0.3} />
      <group position={[-1.6, 2.03, 0]} rotation={[0, 0, st.vent ? 1.1 : 0]}><Box p={[0.22, 0, 0]} s={[0.5, 0.07, 0.34]} c="#ffc83d" m={0.3} /></group>
      {/* sail + periscope */}
      <Box p={[0.5, 2.35, 0]} s={[1.3, 1.3, 0.6]} c="#6e7f92" m={0.5} r={0.4} tex="metal" />
      <mesh position={[0.9, 3.25, 0]}><cylinderGeometry args={[0.05, 0.05, 0.9, 8]} /><meshStandardMaterial color="#444" /></mesh>
      {/* hydroplanes: bow-side planes on the sail, stern planes */}
      <group position={[1.0, 2.3, 0]} rotation={[0, 0, st.fin]}><Box p={[0.4, 0, 0]} s={[1.1, 0.16, 1.6]} c="#ffc83d" m={0.3} e="#ffc83d" ei={Math.abs(st.fin) > 0.02 ? 0.4 : 0} /></group>
      <group position={[-4.2, 0, 0]} rotation={[0, 0, st.fin]}><Box p={[-0.3, 0, 0]} s={[1.3, 0.16, 2.6]} c="#ffc83d" m={0.3} e="#ffc83d" ei={Math.abs(st.fin) > 0.02 ? 0.4 : 0} /></group>
      <Box p={[-4.2, 0.6, 0]} s={[1.0, 1.2, 0.14]} c="#6e7f92" m={0.5} />
      {/* propeller */}
      <group position={[-5.0, 0, 0]} rotation={[t * 14, 0, 0]}>
        <Box p={[0, 0, 0]} s={[0.12, 1.3, 0.24]} c="#c9a24d" m={0.7} />
        <Box p={[0, 0, 0]} s={[0.12, 0.24, 1.3]} c="#c9a24d" m={0.7} />
      </group>
      {/* flow arrows */}
      {st.flood && [-1.2, 1.2].map((x) => <Arrow3D key={'f' + x} p={[x, -2.75 + 0.1 * Math.sin(t * 9 + x), 0.2]} len={1.1} rotZ={Math.PI / 2} color="#39a0ff" r={0.14} />)}
      {st.blow && [-1.2, 1.2].map((x) => <Arrow3D key={'b' + x} p={[x, -1.8 - 0.1 * Math.sin(t * 9 + x), 0.2]} len={1.1} rotZ={-Math.PI / 2} color="#e8f6ff" r={0.14} />)}
      {st.air && [-1.0, 1.0].map((x) => <React.Fragment key={'a' + x}>
        <Arrow3D p={[x, 0.15, 0.2]} len={1.1} rotZ={Math.PI / 2} color="#39ff6a" r={0.13} />
        <Arrow3D p={[x, -0.55, 0.2]} len={1.1} rotZ={-Math.PI / 2} color="#39ff6a" r={0.13} />
      </React.Fragment>)}
      {/* bubbles */}
      {st.ventBub && Array.from({length: nb}, (_, i) => {
        const ph = (t * 1.1 + i / nb) % 1;
        return <mesh key={i} position={[-1.6 + Math.sin(i * 7) * 0.25, 2.2 + ph * 2.6, Math.sin(i * 3) * 0.2]}><sphereGeometry args={[0.09 + 0.05 * ((i * 5) % 3), 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.9 * (1 - ph)} /></mesh>;
      })}
      {(st.blow || flood === 1) && Array.from({length: nb}, (_, i) => {
        const ph = (t * 1.3 + i / nb) % 1;
        const x = -1.6 + (i % 4) * 1.1;
        const dir = st.blow ? -1 : 1;
        return <mesh key={'w' + i} position={[x, dir < 0 ? -1.85 - ph * 1.5 : -3.3 + ph * 1.5, 0.45 + Math.sin(i) * 0.2]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color={st.blow ? '#ffffff' : '#9fd8ff'} transparent opacity={0.85 * (1 - ph)} /></mesh>;
      })}
    </group>
  );
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const ventsT = wordT(tl, 'vents', S('dive'));
  const closeT = wordT(tl, 'closes', S('up'));
  const compT = wordT(tl, 'compressed', S('up'));
  const shiftT = wordT(tl, 'shift', S('trim'));
  const waterT = wordT(tl, 'water', S('end'));
  const airT = wordT(tl, 'air', S('end'));
  const emT = S('emergency') + 0.4;
  const NEUT = -5.6, MID = -2.7;

  // ---- depth ----
  let y = Y0 + 0.08 * Math.sin(t * 1.6);
  let w = 0;
  const sinkT0 = ventsT + 1.2, sinkT1 = S('neutral') + 1.0;
  const tE = t - emT;
  if (t >= S('dive') && t < S('hover')) {
    w = easeInOut(prog(t, ventsT + 0.3, 3.2));
    y = lerp(Y0, NEUT, easeInOut(prog(t, sinkT0, sinkT1 - sinkT0)));
    if (t >= sinkT1) y = NEUT + 0.1 * Math.sin(t * 1.4);
  } else if (t >= S('hover') && t < S('blow')) {
    w = 1; y = NEUT + 0.12 * Math.sin((t - S('hover')) * 1.5);
  } else if (t >= S('blow') && t < emT) {
    const p = easeInOut(prog(t, S('blow') + 0.2, emT - S('blow') - 0.5));
    w = lerp(1, 0.4, p); y = lerp(NEUT, MID, p);
  } else if (t >= emT && t < waterT - 0.001) {
    w = lerp(0.4, 0, clamp(tE / 0.8));
    if (tE < 1.3) y = lerp(MID, 3.7, easeIn(tE / 1.3));
    else y = Y0 + 2.0 * Math.exp(-3 * (tE - 1.3)) * Math.cos(7 * (tE - 1.3));
  }
  if (t >= waterT) {
    // loop back: water in (dip), then air in (surface)
    const dip = easeInOut(prog(t, waterT, 0.9)) * (1 - easeInOut(prog(t, airT, 0.9)));
    w = dip; y = Y0 - 1.0 * dip + 0.08 * Math.sin(t * 1.6);
  }

  // ---- pitch / trim / fins ----
  let pitch = 0, trimB = 0.5, trimS = 0.5, fin = 0;
  if (t >= S('trim') && t < S('planes')) {
    const tip = easeInOut(prog(t, S('trim'), 0.5));
    const lv = easeInOut(prog(t, shiftT, 1.8));
    pitch = 0.2 * tip * (1 - lv);
    trimB = lerp(0.12, 0.5, lv) * tip + 0.5 * (1 - tip); trimS = lerp(0.88, 0.5, lv) * tip + 0.5 * (1 - tip);
  }
  if (t >= S('planes') && t < S('up')) {
    const k = (t - S('planes')) * 2.4;
    const a = Math.sin(k) * easeInOut(prog(t, S('planes'), 0.4));
    fin = 0.5 * a; pitch = 0.16 * a; y += 0.5 * a;
  }

  const st: SubState = {
    w, trimB, trimS, fin,
    vent: t >= ventsT && t < closeT,
    ventBub: t >= ventsT && t < ventsT + 3.4,
    flood: t >= ventsT + 0.3 && t < ventsT + 3.6,
    blow: (t >= S('blow') + 0.2 && t < S('emergency') - 0.2) || (t >= emT && t < emT + 1.0),
    air: t >= compT && t < S('emergency') + 1.4,
    tankGlow: t >= S('tanks') && t < S('dive') ? 0.5 + 0.3 * Math.sin(t * 8) : 0,
    trimGlow: t >= S('trim') && t < shiftT ? 0.5 + 0.3 * Math.sin(t * 8) : 0,
    flaskGlow: t >= compT && t < S('emergency') ? 0.5 + 0.3 * Math.sin(t * 8) : 0,
    hullGlow: t >= wordT(tl, 'hollow', S('hollow')) && t < S('tanks') ? 0.12 : 0,
  };

  // ---- camera ----
  const cam = cameraAt(tl, camKeys, t);
  const fol = t >= S('emergency') && t < S('end') ? 0.3 : 0.95;
  const dy = (y - Y0) * fol + 0.7;
  const shake = tE > 1.05 && tE < 1.45 ? 0.14 : 0;
  const pos: [number, number, number] = [cam.pos[0], cam.pos[1] + dy, cam.pos[2]];
  const look: [number, number, number] = [cam.look[0], cam.look[1] + dy, cam.look[2]];

  return (
    <>
      <CameraRig pos={pos} look={look} t={t} shake={shake} fov={42} />
      <Lights sun={[8, 30, 16]} intensity={2.4} shadowSize={25} />
      <fog attach="fog" args={['#1d78b3', 35, 90]} />
      {/* sea: back wall, translucent front water, seabed, surface line */}
      <Box p={[0, WS - 22, -5.2]} s={[90, 44, 0.3]} c="#0e5d93" r={0.95} tex="concrete" tile={6} />
      {Array.from({length: 14}, (_, i) => <Box key={i} p={[0, WS - 2 - i * 2, -5.0]} s={[90, 0.06, 0.02]} c="#7fc4ee" shadow={false} />)}
      <Box p={[0, WS - 13, 0]} s={[90, 26, 9]} c="#3aa0e0" o={0.22} shadow={false} />
      <Box p={[0, -15, -1]} s={[90, 1.6, 12]} c="#b59a6a" tex="soil" tile={5} />
      {[[-8, 1.2], [6, 1.6], [12, 0.9], [-14, 1.5]].map(([x, s], i) => <Box key={i} p={[x, -13.4 + s / 2, -2 + (i % 2)]} s={[s * 1.6, s, s * 1.2]} c="#7d756a" tex="stone" rot={[0, i * 0.7, 0]} />)}
      <Box p={[0, WS, 4.5]} s={[90, 0.08, 0.06]} c="#dff4ff" shadow={false} o={0.35} />
      <Sub y={y} pitch={pitch} st={st} t={t} />
    </>
  );
};

const Label: React.FC<{text: string; from: number; to: number; y: number; size?: number}> = ({text, from, to, y, size = 46}) => {
  const t = useCurrentFrame() / FPS; const T = useT();
  if (t < from || t >= to) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', justifyContent: 'center', transform: 'translateY(-50%)'}}>
      <Annotate kind="underline" from={from + 0.15} dur={0.6} color="#ffc83d">
        <span style={{fontFamily: FONT, fontWeight: 900, fontSize: size, color: '#fff', WebkitTextStroke: '6px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{T(text)}</span>
      </Annotate>
    </div>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const ventsT = wordT(tl, 'vents', S('dive'));
  const airHollow = wordT(tl, 'air', S('hollow'));
  const emT = S('emergency') + 0.4;
  const breach = emT + 1.1;
  const waterT = wordT(tl, 'water', S('end'));
  const airT = wordT(tl, 'air', S('end'));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#8fd0f5 0%, #d6efff 38%, #1d78b3 40%)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [3, 2, 21]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="A 19,000-ton submarine sinks ON COMMAND" to={S('weight')} color="#E3262B" />
      <BigText text="19,000 TONS" sub="SUBMERGED" from={S('weight') + 0.05} to={S('hollow')} y={0.27} size={130} />
      <Pill text="HOLLOW STEEL HULL" from={wordT(tl, 'hollow', S('hollow')) - 0.05} to={S('tanks')} y={0.3} color="#ffffff" />
      <DrawArrow d="M 800 470 C 860 560 780 660 640 840" from={airHollow - 0.1} dur={0.6} to={S('tanks')} />
      <Pill text="BALLAST TANK" from={wordT(tl, 'ballast', S('tanks')) - 0.1} to={S('dive')} y={0.3} />
      <Pill text="VENTS OPEN" from={ventsT - 0.1} to={S('heavy')} y={0.3} color="#ffc83d" />
      <Pill text="HEAVIER = SINKS" from={S('heavy') + 0.3} to={S('neutral')} y={0.3} color="#ff8a6a" />
      <KineticTitle text="NEUTRAL BUOYANCY" from={wordT(tl, 'neutral', S('neutral')) - 0.05} to={S('hover')} y={0.29} size={90} accent={['neutral', 'buoyancy']} />
      <Label text="WEIGHT = WATER PUSHED ASIDE" from={S('neutral') + 1.0} to={wordT(tl, 'neutral', S('neutral')) - 0.1} y={0.3} size={40} />
      <StarBurst at={S('hover') + 0.15} x={0.5} y={0.5} r={330} />
      <Pill text="TRIM TANKS" from={wordT(tl, 'trim', S('trim')) - 0.1} to={S('planes')} y={0.3} color="#ffb03d" />
      <Pill text="HYDROPLANES" from={wordT(tl, 'hydroplanes', S('planes')) - 0.1} to={S('up')} y={0.3} />
      <Pill text="COMPRESSED AIR" from={wordT(tl, 'compressed', S('up')) - 0.1} to={S('emergency')} y={0.3} color="#7dffa0" />
      <BigText text="EMERGENCY BLOW" from={S('emergency') + 0.05} to={S('end')} y={0.27} size={80} color="#ff5a4a" />
      <LightLeak at={breach - 0.1} dur={0.9} seed={5} />
      <StarBurst at={breach} x={0.5} y={0.5} r={380} />
      <KineticTitle text="WATER IN = SINK" from={waterT - 0.05} to={airT} y={0.29} size={96} accent={['water', 'sink']} />
      <KineticTitle text="AIR IN = FLOAT" from={airT - 0.05} y={0.29} size={96} accent={['air', 'float']} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const ventsT = wordT(tl, 'vents', S('dive'));
  const emT = S('emergency') + 0.4;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 0.1, name: 'whoosh', vol: 0.5}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('weight') + 0.05, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'hollow', S('hollow')) - 0.05, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'ballast', S('tanks')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: ventsT - 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 8; k++) out.push({at: ventsT + 0.3 + k * 0.4, name: 'blip', vol: 0.22});
  out.push({at: S('heavy') + 0.3, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'neutral', S('neutral')) - 0.05, name: 'stamp', vol: 0.6}, {at: S('neutral') + 1.0, name: 'ding', vol: 0.4});
  out.push({at: S('hover') + 0.15, name: 'ding', vol: 0.45});
  out.push({at: wordT(tl, 'trim', S('trim')) - 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'shift', S('trim')), name: 'thud', vol: 0.35});
  out.push({at: wordT(tl, 'hydroplanes', S('planes')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'closes', S('up')), name: 'thud', vol: 0.5});
  out.push({at: wordT(tl, 'compressed', S('up')) - 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'compressed', S('up')), name: 'riser', vol: 0.35});
  for (let k = 0; k < 6; k++) out.push({at: S('blow') + 0.3 + k * 0.4, name: 'blip', vol: 0.22});
  out.push({at: S('emergency') + 0.05, name: 'stamp', vol: 0.7}, {at: emT, name: 'riser', vol: 0.5}, {at: emT + 1.1, name: 'impact', vol: 0.85});
  out.push({at: wordT(tl, 'water', S('end')) - 0.05, name: 'stamp', vol: 0.55}, {at: wordT(tl, 'air', S('end')) - 0.05, name: 'ding', vol: 0.5});
  return out;
};

export const submarinedive: EpisodeModule = {Visual, sfx};
