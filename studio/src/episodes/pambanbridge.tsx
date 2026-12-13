import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, easeInOut, easeOut, pop, prog, shotOf} from '../engine/kit';
import {Bean3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Flash, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, LightLeak, StarBurst} from '../engine/Motion';
import {FONT, YELLOW} from '../engine/Captions';
import {useT} from '../engine/text';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const DBG = false;
const DECK = 2.4, HALF = 5.5, TX = 6.0, TH = 8, WHEEL_Y = TH + 0.5, LIFT_MAX = 2.4, WB = 4.4;

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [1.5, 4.2, 15], look: [0, 3.4, 0], drift: [0.5, 0, -2]},
  {shot: 'need', pos: [0, 5, 36], look: [0, 3.8, 0], drift: [0, 0.5, -2]},
  {shot: 'old', pos: [4, 5, 30], look: [0, 3.4, 0], drift: [-1, 0.5, -2], cut: true},
  {shot: 'slow', pos: [-4, 3.5, 22], look: [-4, 2.8, 0], drift: [1, 0, -1]},
  {shot: 'new', pos: [0, 6, 38], look: [0, 4.5, 0], drift: [0, 0.5, -3], cut: true},
  {shot: 'heavy', pos: [5, 5, 24], look: [0, 3.5, 0], drift: [-1, 0.3, -1]},
  {shot: 'weights', pos: [8, 6.5, 24], look: [5.5, 5.5, 0], drift: [-1, 0, -1]},
  {shot: 'balance', pos: [0, 6, 41], look: [0, 5, 0], drift: [0, 0, -2]},
  {shot: 'cables', pos: [-6, 9, 22], look: [-5.5, 7.5, 0], drift: [1, 0, -1], cut: true},
  {shot: 'rise', pos: [0, 6, 36], look: [0, 5, 0], drift: [0, 0.5, -2]},
  {shot: 'ship', pos: [6, 4.5, 26], look: [0, 4, -2], drift: [-1, 0, -3]},
  {shot: 'down', pos: [-4, 5, 32], look: [0, 3.2, 0], drift: [2, 0, -1], cut: true},
  {shot: 'term', pos: [0, 6.5, 38], look: [0, 4.2, 0], drift: [0, 0, -3]},
  {shot: 'first', pos: [3, 5, 30], look: [0, 4, 0], drift: [-1, 0, -2]},
  {shot: 'end', pos: [1.5, 3.6, 18], look: [0, 4.0, 0], drift: [0.5, 0, -2], cut: true},
];

const Ship: React.FC<{z: number; t: number}> = ({z, t}) => (
  <group position={[0, Math.sin(t * 2.2) * 0.04, z]}>
    <Box p={[0, 0.3, 0]} s={[1.8, 0.8, 4.6]} c="#2d4a7a" tex="metal" />
    <Box p={[0, 0.72, 0.6]} s={[1.9, 0.1, 3.2]} c="#c9ccd1" />
    <Box p={[0, 1.15, 0.9]} s={[1.2, 0.8, 1.4]} c="#f2f2f2" />
    <mesh position={[0, 1.95, 0.9]} castShadow><cylinderGeometry args={[0.28, 0.32, 1.1, 12]} /><meshStandardMaterial color="#E3262B" /></mesh>
    <Box p={[0, 2.6, -0.9]} s={[0.14, 2.2, 0.14]} c="#555a60" />
    <Box p={[0, 3.3, -0.9]} s={[1.1, 0.12, 0.12]} c="#555a60" />
    <mesh position={[0, 3.8, -0.9]}><sphereGeometry args={[0.14, 12, 8]} /><meshStandardMaterial color="#ff3b3b" emissive="#ff3b3b" emissiveIntensity={0.8} /></mesh>
  </group>
);

const Train: React.FC<{x: number}> = ({x}) => (
  <group position={[x, DECK + 0.62, 0]}>
    <Box p={[0, 0.4, 0]} s={[2.4, 0.9, 1.1]} c="#2c6fd6" m={0.3} r={0.4} />
    <Box p={[-0.7, 1.0, 0]} s={[1.0, 0.5, 1.0]} c="#1d4a9a" />
    {[1, 2].map((k) => <Box key={k} p={[k * 2.6, 0.35, 0]} s={[2.4, 0.8, 1.1]} c={k % 2 ? '#e8a33d' : '#f2f2f2'} tex="metal" />)}
  </group>
);

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const f = Math.round(t * FPS);
  const old = t >= S('old').s && t < S('new').s;
  const modern = !old;

  // lift of the span (0..LIFT_MAX)
  let lift = 0;
  const rs = S('rise'), dn = S('down'), en = S('end');
  if (t >= rs.s && t < dn.s) lift = LIFT_MAX * easeInOut(prog(t, rs.s, Math.max(1, rs.e - rs.s - 0.2)));
  if (t >= dn.s && t < S('term').s) lift = LIFT_MAX * (1 - easeInOut(prog(t, dn.s + 0.2, 1.6)));
  if (t >= en.s) lift = LIFT_MAX * 0.6 * easeInOut(prog(t, en.s + 0.6, 2.2));
  const towerK = t < S('new').s ? 0 : easeOut(prog(t, S('new').s + 0.1, 1.0));
  const wT = wordT(tl, 'concrete', S('weights').s) - 0.1;
  const wPop = t >= wT ? Math.min(1, pop(f, wT)) : 0;
  const wheelSpin = (t >= rs.s && t < dn.s + 1.8 ? lift : 0) * 2.5;
  const glow = t >= S('balance').s && t < S('cables').s ? 0.35 + 0.3 * Math.sin(t * 8) : 0;
  const heavyGlow = t >= S('heavy').s && t < S('weights').s ? 0.25 + 0.2 * Math.sin(t * 9) : 0;

  // ship
  let shipZ = 99;
  if (t >= S('need').s && t < S('old').s) shipZ = 8;
  if (t >= rs.s && t < S('ship').s) shipZ = 8;
  if (t >= S('ship').s && t < dn.s + 0.2) shipZ = 8 - 24 * easeInOut(prog(t, S('ship').s + 0.1, Math.max(1.5, S('ship').e - S('ship').s)));
  if (shipZ < -14) shipZ = 99;

  // old bridge leaves
  const ang = old ? 1.15 * easeOut(prog(t, S('old').s + 0.4, 1.8)) : 0;
  const trainX = t >= dn.s + 1.8 && t < S('first').s ? -22 + 44 * prog(t, dn.s + 1.8, Math.max(1.5, S('first').s - dn.s - 1.8)) : 99;

  const spanY = DECK + lift;
  const heroBean = t < S('need').s || t >= en.s;
  const beanY = DECK + 0.2 + (t >= en.s ? lift : 0);

  const sides = [-1, 1];
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} fov={42} />
      <Lights sun={[10, 30, 20]} intensity={2.4} shadowSize={30} />
      <fog attach="fog" args={['#cfe6f5', 40, 110]} />
      {/* sea */}
      <Box p={[0, -0.2, 0]} s={[120, 0.3, 120]} c="#3b8fd4" m={0.2} r={0.25} shadow={false} />
      {/* approach decks + piers */}
      {!DBG && sides.map((sd) => (
        <group key={sd}>
          <Box p={[sd * (HALF + 8.5), DECK, 0]} s={[17, 0.4, 2.2]} c="#aab2ba" tex="concrete" />
          <Box p={[sd * (HALF + 8.5), DECK + 0.3, 0.7]} s={[17, 0.08, 0.1]} c="#3b3f45" shadow={false} />
          <Box p={[sd * (HALF + 8.5), DECK + 0.3, -0.7]} s={[17, 0.08, 0.1]} c="#3b3f45" shadow={false} />
          <Box p={[sd * TX, 1.0, 0]} s={[1.8, 2.4, 2.6]} c="#b9b2a4" tex="concrete" />
          {[1, 2, 3].map((k) => <Box key={k} p={[sd * (HALF + 3 * k + 1), 1.0, 0]} s={[1.2, 2.4, 2.0]} c="#b9b2a4" tex="concrete" />)}
        </group>
      ))}
      {/* middle span: old split leaves or the modern lift span */}
      {old && sides.map((sd) => (
        <group key={sd} position={[sd * HALF, DECK, 0]} rotation={[0, 0, -sd * ang]}>
          <Box p={[-sd * HALF / 2, 0, 0]} s={[HALF, 0.4, 2.2]} c="#8a5a3c" tex="metal" e="#ff7a2a" ei={t >= S('slow').s ? 0.18 + 0.12 * Math.sin(t * 6) : 0} />
          <Box p={[-sd * HALF / 2, 0.3, 0.7]} s={[HALF, 0.08, 0.1]} c="#3b3f45" shadow={false} />
          <Box p={[-sd * HALF / 2, 0.3, -0.7]} s={[HALF, 0.08, 0.1]} c="#3b3f45" shadow={false} />
        </group>
      ))}
      {old && sides.map((sd) => (
        <Bean3D key={'w' + sd} p={[sd * (HALF + 1.6), DECK + 0.2, 0.9]} s={1.3} body={sd < 0 ? '#e67e22' : '#8e44ad'} t={t + sd} wave bob={0.12} rotY={-sd * 0.4} />
      ))}
      {modern && !DBG && (
        <group position={[0, spanY - DECK, 0]}>
          <Box p={[0, DECK, 0]} s={[HALF * 2, 0.4, 2.2]} c="#9aa4ae" tex="metal" m={0.5} r={0.4} e="#ffc83d" ei={heavyGlow} />
          <Box p={[0, DECK + 0.3, 0.7]} s={[HALF * 2, 0.08, 0.1]} c="#3b3f45" shadow={false} />
          <Box p={[0, DECK + 0.3, -0.7]} s={[HALF * 2, 0.08, 0.1]} c="#3b3f45" shadow={false} />
          {[-1, 1].map((z) => <Box key={z} p={[0, DECK + 1.0, z * 1.05]} s={[HALF * 2, 0.14, 0.14]} c="#e8a33d" m={0.4} />)}
          {Array.from({length: 7}, (_, i) => [-1, 1].map((z) => <Box key={i + '_' + z} p={[-HALF + 0.4 + i * ((HALF * 2 - 0.8) / 6), DECK + 0.65, z * 1.05]} s={[0.12, 0.8, 0.12]} c="#e8a33d" m={0.4} />))}
        </group>
      )}
      {/* towers, wheels, cables, counterweights */}
      {modern && !DBG && sides.map((sd) => (
        <group key={'t' + sd}>
          <Box p={[sd * TX, 2 + (TH - 2) / 2 * towerK + 0.0, 0]} s={[1.0, Math.max(0.01, (TH - 2) * towerK), 1.6]} c="#d7dbe0" tex="concrete" />
          {towerK > 0.95 && t >= S('cables').s && (
            <mesh position={[sd * TX, WHEEL_Y, 0.95]} rotation={[Math.PI / 2, 0, 0]} scale={pop(f, S('cables').s)}>
              <cylinderGeometry args={[0.5, 0.5, 0.3, 24]} /><meshStandardMaterial color="#E3262B" metalness={0.5} roughness={0.3} />
            </mesh>
          )}
          {towerK > 0.95 && t >= S('cables').s && [0, 1, 2].map((k) => (
            <Box key={k} p={[sd * TX, WHEEL_Y, 1.12]} s={[0.9, 0.08, 0.04]} c="#222" rot={[0, 0, wheelSpin * sd + (k * Math.PI) / 3]} shadow={false} />
          ))}
          {wPop > 0.05 && <>
            <Box p={[sd * (TX + 0.5), WB - lift, 0.95]} s={[0.9 * wPop, 1.6 * wPop, 1.0 * wPop]} c="#7d7f84" tex="concrete" e="#ffc83d" ei={glow} />
            {/* cable: span -> wheel */}
            <mesh position={[sd * (TX - 0.5), (WHEEL_Y + DECK + 0.2 + lift) / 2, 0.95]}><cylinderGeometry args={[0.07, 0.07, WHEEL_Y - DECK - 0.2 - lift, 8]} /><meshStandardMaterial color={glow > 0 ? '#ffc83d' : '#333'} emissive="#ffc83d" emissiveIntensity={glow} /></mesh>
            {/* cable: wheel -> counterweight */}
            <mesh position={[sd * (TX + 0.5), (WHEEL_Y + WB - lift + 0.8) / 2, 0.95]}><cylinderGeometry args={[0.07, 0.07, WHEEL_Y - WB + lift - 0.8, 8]} /><meshStandardMaterial color={glow > 0 ? '#ffc83d' : '#333'} emissive="#ffc83d" emissiveIntensity={glow} /></mesh>
          </>}
        </group>
      ))}
      {shipZ < 90 && <Ship z={shipZ} t={t} />}
      {trainX < 90 && <Train x={trainX} />}
      {heroBean && <Bean3D p={[0, beanY, 0.3]} s={1.6} body="#e67e22" t={t} wave={t < S('need').s ? true : t >= en.s + 0.6} bob={t < S('need').s ? 0.1 : 0} />}
    </>
  );
};

const Lvl: React.FC = () => {
  const T = useT();
  return <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 52, color: '#fff', WebkitTextStroke: '7px #1a1a1a', paintOrder: 'stroke fill'}}>{T('LEVEL, LIKE AN ELEVATOR')}</span>;
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const tRise = wordT(tl, 'five', S('rise')) - 0.05;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#9fd0f2, #eaf5fc)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [1.5, 4.2, 15]}}>
        <Scene tl={tl} t={t} />
        <Look bloom={0} />
      </ThreeCanvas>
      <Banner text="LIFT A BRIDGE BY HAND?" to={S('need')} color="#E3262B" />
      <Icon kind="cross" from={S('hook') + 1.4} to={S('need')} x={0.5} y={0.32} size={200} />
      <Pill text="PAMBAN BRIDGE, INDIA" from={wordT(tl, 'pamban') - 0.05} to={S('old')} y={0.3} />
      <BigText text="1914" sub="OLD BRIDGE" from={S('old') + 0.05} to={S('slow')} y={0.27} size={150} />
      <Icon kind="warn" from={S('slow') + 0.1} to={S('new')} x={0.5} y={0.32} size={200} label="SLOW + RUSTY" />
      <Flash at={S('new')} max={0.4} />
      <BigText text="2025" sub="NEW BRIDGE" from={S('new') + 0.05} to={S('heavy')} y={0.27} size={150} />
      <StarBurst at={S('new') + 0.2} y={0.3} />
      <BigText text="72.5 M" sub="TOO HEAVY TO LIFT" from={S('heavy') + 0.05} to={S('weights')} y={0.27} size={140} />
      <KineticTitle text="SASH WINDOW TRICK" from={S('weights') + 0.05} to={S('balance')} y={0.27} size={96} accent={['SASH', 'WINDOW']} maxWidth={900} />
      <Pill text="COUNTERWEIGHTS" from={S('balance') + 0.1} to={S('cables')} y={0.3} />
      <Pill text="CABLES + WHEELS" from={S('cables') + 0.1} to={S('rise')} y={0.3} />
      <BigText text="17 M" from={wordT(tl, 'seventeen', S('rise')) - 0.05} to={tRise} y={0.24} size={150} />
      <BigText text="5.5 MIN" from={tRise} to={S('ship')} y={0.24} size={150} />
      <div style={{position: 'absolute', left: '50%', top: '34%', transform: 'translate(-50%,-50%)', opacity: t >= S('rise') + 0.6 && t < S('ship') ? 1 : 0}}>
        <Annotate kind="underline" from={S('rise') + 0.7}><Lvl /></Annotate>
      </div>
      <DrawArrow d="M 960 1100 C 990 1000 990 900 960 760" from={S('rise') + 0.3} dur={1.0} to={S('ship')} />
      <StarBurst at={S('ship') + 0.3} y={0.34} />
      <Icon kind="check" from={S('ship') + 1.1} to={S('down')} x={0.5} y={0.32} size={200} />
      <LightLeak at={S('term') + 0.02} dur={0.8} />
      <KineticTitle text="VERTICAL LIFT BRIDGE" from={S('term') + 0.1} to={S('first')} y={0.29} size={100} accent={['LIFT']} maxWidth={900} />
      <BigText text="INDIA'S FIRST" sub="REPLACES A 110-YEAR-OLD BRIDGE" from={S('first') + 0.05} to={S('end')} y={0.27} size={120} />
      <KineticTitle text="LET THE WEIGHTS DO IT" from={S('end') + 0.7} y={0.22} size={84} accent={['WEIGHTS']} mode="pop" maxWidth={900} />
      <StarBurst at={S('end') + 0.9} y={0.36} r={260} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 1.4, name: 'stamp', vol: 0.6}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: wordT(tl, 'pamban') - 0.05, name: 'pop', vol: 0.45}, {at: S('old') + 0.05, name: 'pop', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('old') + 0.4 + k * 0.3, name: 'tick', vol: 0.3});
  out.push({at: S('slow') + 0.1, name: 'thud', vol: 0.5}, {at: S('new'), name: 'impact', vol: 0.6}, {at: S('new') + 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('heavy') + 0.05, name: 'stamp', vol: 0.6}, {at: S('weights') + 0.05, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'concrete', S('weights')) - 0.1, name: 'thud', vol: 0.7});
  out.push({at: S('balance') + 0.1, name: 'pop', vol: 0.45}, {at: S('cables') + 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('rise') + 0.1, name: 'riser', vol: 0.4});
  for (let k = 0; k < 8; k++) out.push({at: S('rise') + 0.4 + k * 0.3, name: 'tick', vol: 0.25});
  out.push({at: wordT(tl, 'seventeen', S('rise')) - 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'five', S('rise')) - 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('ship') + 0.3, name: 'impact', vol: 0.5}, {at: S('ship') + 1.1, name: 'ding', vol: 0.45});
  out.push({at: S('down') + 1.8, name: 'whoosh', vol: 0.4}, {at: S('term') + 0.1, name: 'impact', vol: 0.6});
  out.push({at: S('first') + 0.05, name: 'stamp', vol: 0.6}, {at: S('end') + 0.7, name: 'ding', vol: 0.45});
  return out;
};

export const pambanbridge: EpisodeModule = {Visual, sfx};
