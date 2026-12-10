import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeIn, easeOut, prog, shotOf} from '../engine/kit';
import {Bean3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Burst, Flash, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import {useT} from '../engine/text';
import * as THREE from 'three';
import {Look, procTex} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [0, 17, 56], look: [0, 6.5, 0], drift: [-1.5, 0, -5]},
  {shot: 'dig', pos: [-10.5, 15, 24], look: [-10.5, 8.2, 0], drift: [4, 0, -2], cut: true},
  {shot: 'slope', pos: [-4, 15, 30], look: [-4, 7.5, 0], drift: [1, 0, -3]},
  {shot: 'nimes', pos: [0, 16, 62], look: [0, 7.5, 0], drift: [0, 0, -4]},
  {shot: 'steep', pos: [-9, 15, 23], look: [-9, 8.2, 0], drift: [3, 0, -1]},
  {shot: 'valley', pos: [0, 5, 31], look: [0, 4.6, 0], drift: [0, 0.5, -3], cut: true},
  {shot: 'arches', pos: [0, 4.5, 29], look: [0, 4.4, 0], drift: [0, 1.5, -2]},
  {shot: 'gard', pos: [4, 10, 32], look: [0, 6.5, 0], drift: [-3, -1, -2]},
  {shot: 'tank', pos: [-9.5, 14.5, 20], look: [-9.5, 8.2, 0], drift: [1.5, 0, -1], cut: true},
  {shot: 'basin', pos: [13, 13.5, 20], look: [13.5, 6.9, 0], drift: [-1.5, 0, -1], cut: true},
  {shot: 'nopump', pos: [0, 16, 56], look: [0, 6.5, 0], drift: [0, 2, -5], cut: true},
  {shot: 'end', pos: [12, 5, 30], look: [0, 5.5, 0], drift: [-8, 1, 0]},
];

// channel line: left run (spring -> gorge), deck over gorge, right run (gorge -> basin)
const LEFT: [number, number, number, number] = [-14, 9.2, -5, 7.7];
const DECK: [number, number, number, number] = [-5, 7.7, 5, 7.7];
const RIGHT: [number, number, number, number] = [5, 7.7, 11, 6.9];
const lineY = (x: number) => LEFT[1] + (x - LEFT[0]) * ((LEFT[3] - LEFT[1]) / (LEFT[2] - LEFT[0]));

const STONE = '#d8c39a';

/** Plain (unbevelled, no bump) box for the channel: thin rounded boxes with bump maps put NaN/inf pixels
 *  through Look's bloom at some camera angles, which turned whole frames white. */
const Slab: React.FC<{p: [number, number, number]; s: [number, number, number]; c: string; e?: string; ei?: number; tex?: boolean | 'grass'; tile?: number; rot?: [number, number, number]; shadow?: boolean; o?: number}> = ({p, s, c, e, ei = 0, tex, tile = 2, rot, shadow = true, o = 1}) => (
  <mesh position={p} rotation={rot} castShadow={shadow && !e && o > 0.5} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.85} emissive={e || '#000'} emissiveIntensity={ei} transparent={o < 1} opacity={o} depthWrite={o > 0.5} map={tex ? procTex(tex === true ? 'stone' : tex, Math.max(s[0], s[2]) / tile, s[1] / tile) : undefined} />
  </mesh>
);

const Seg: React.FC<{seg: [number, number, number, number]; p: number; flow: boolean; t: number}> = ({seg, p, flow, t}) => {
  const [x0, y0, x1, y1] = seg;
  const L = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.max(0.01, L * p);
  if (p <= 0) return null;
  return (
    <group position={[x0, y0, 0]} rotation={[0, 0, ang]}>
      <Slab p={[len / 2, 0, 0]} s={[len, 0.25, 1.8]} c={STONE} tex />
      {[-1, 1].map((sd) => <Slab key={sd} p={[len / 2, 0.3, sd * 0.8]} s={[len, 0.45, 0.2]} c={STONE} tex />)}
      <Slab p={[len / 2, 0.22, 0]} s={[len, 0.2, 1.4]} c="#3fa7e0" e="#2b8fd0" ei={0.35} />
      {flow && p >= 1 && Array.from({length: Math.max(3, Math.round(L / 1.6))}, (_, i) => {
        const n = Math.max(3, Math.round(L / 1.6));
        const x = (((t * 2.2 + (i * L) / n) % L) + L) % L;
        return <mesh key={i} position={[x, 0.36, (i % 3 - 1) * 0.35]}><sphereGeometry args={[0.13, 8, 6]} /><meshStandardMaterial color="#e8f6ff" emissive="#bfe8ff" emissiveIntensity={0.5} /></mesh>;
      })}
    </group>
  );
};

/** One tier of arches across the gorge (x -5..5). Grows up from its base. */
const Tier: React.FC<{y0: number; h: number; n: number; pierW: number; depth: number; p: number}> = ({y0, h, n, pierW, depth, p}) => {
  if (p <= 0.001) return null;
  const span = 10, w = span / n, r = (w - pierW) / 2, tube = Math.min(0.22, r * 0.25);
  return (
    <group position={[0, y0, 0]} scale={[1, p, 1]}>
      {Array.from({length: n + 1}, (_, i) => <Box key={i} p={[-5 + i * w, (h - 0.4) / 2, 0]} s={[pierW, h - 0.4, depth]} c={STONE} tex="stone" />)}
      <Box p={[0, h - 0.2, 0]} s={[span + pierW, 0.4, depth]} c="#cdb487" tex="stone" />
      {Array.from({length: n}, (_, i) => {
        const cx = -5 + (i + 0.5) * w;
        return <mesh key={i} position={[cx, h - 0.4 - r, 0]} scale={[1, 1, depth / (tube * 2)]} castShadow><torusGeometry args={[r, tube, 8, 28, Math.PI]} /><meshStandardMaterial color="#c9b080" roughness={0.9} /></mesh>;
      })}
    </group>
  );
};

const GRASS_T = 0.2;
const topY = (x: number) => (x <= -5 ? lineY(x) - 0.125 : x >= 11 ? 6.775 : 7.7 + (x - 5) * ((RIGHT[3] - RIGHT[1]) / (RIGHT[2] - RIGHT[0])) - 0.125);

const Terrain: React.FC = () => {
  const geo = React.useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-32, -16);
    sh.lineTo(-32, topY(-32));
    sh.lineTo(-5, topY(-5));
    sh.lineTo(-5, 0);
    sh.lineTo(5, 0);
    sh.lineTo(5, topY(5));
    sh.lineTo(11, topY(11));
    sh.lineTo(32, topY(11));
    sh.lineTo(32, -16);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 10, bevelEnabled: false});
    g.translate(0, 0, -8);
    return g;
  }, []);
  const map = React.useMemo(() => {
    const m = procTex('soil', 1, 1).clone();
    m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(0.18, 0.18); m.needsUpdate = true;
    return m;
  }, []);
  const aL = Math.atan2(LEFT[3] - LEFT[1], LEFT[2] - LEFT[0]);
  const aR = Math.atan2(RIGHT[3] - RIGHT[1], RIGHT[2] - RIGHT[0]);
  const grass = (x0: number, x1: number, a: number) => {
    const y0 = topY(x0), y1 = topY(x1), L = Math.hypot(x1 - x0, y1 - y0);
    return <Slab p={[(x0 + x1) / 2, (y0 + y1) / 2 - GRASS_T / 2, -3]} s={[L, GRASS_T, 10]} c="#7cc457" tex="grass" tile={4} rot={[0, 0, a]} />;
  };
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#c49a66" roughness={1} map={map} bumpMap={map} bumpScale={1.5} />
      </mesh>
      {grass(-32, -5, aL)}
      {grass(5, 11, aR)}
      <Slab p={[21.5, 6.775 - GRASS_T / 2, -3]} s={[21, GRASS_T, 10]} c="#7cc457" tex="grass" tile={4} />
      <Slab p={[0, 0.15, -3]} s={[10, 0.3, 9]} c="#3fa7e0" e="#2b8fd0" ei={0.3} shadow={false} />
    </group>
  );
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const cam = cameraAt(tl, camKeys, t);
  const hookDone = t < S('dig');
  const leftP = hookDone ? 1 : easeOut(prog(t, S('dig') + 0.3, 1.3));
  const rightP = hookDone ? 1 : easeOut(prog(t, S('slope') + 0.7, 1.0));
  const tierP = (i: number) => (hookDone ? 1 : easeOut(prog(t, S('arches') + 0.2 + i * 0.75, 0.6)));
  const deckP = hookDone ? 1 : easeOut(prog(t, S('gard') + 0.1, 1.0));
  const cityP = hookDone ? 1 : easeOut(prog(t, S('basin') + 0.1, 0.5));
  const spill = !hookDone && t >= S('valley') && t < S('gard') + 0.6;
  const rightFlow = hookDone || t < S('valley') || t >= S('gard') + 1.2;
  const tankP = easeOut(prog(t, S('tank') + 0.1, 0.5));
  const tankY = lineY(-9.5);
  const dropLine = !hookDone && t >= S('nimes') && t < S('steep');
  const lineP = easeOut(prog(t, S('nimes') + 0.4, 1.0));
  const shake = Math.abs(t - S('dig')) < 0.15 ? 0.1 : 0;
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={42} />
      <Lights sun={[14, 34, 22]} intensity={2.5} shadowSize={34} />
      <fog attach="fog" args={['#f1e6cf', 70, 170]} />
      <Terrain />
      {/* spring */}
      <group position={[-14.9, 9.5, 0]}>
        {[[-0.4, 0, -0.4, 1.0], [0.1, 0.1, -0.7, 1.3], [-0.9, -0.1, 0.3, 0.8]].map(([x, y, z, s], i) => <Box key={i} p={[x, y + 0.4, z]} s={[s, s * 0.8, s]} c="#8b8f94" tex="stone" rot={[0, i, 0]} />)}
        <mesh position={[0.5, 0.45, 0.15]}><sphereGeometry args={[0.55, 16, 12]} /><meshStandardMaterial color="#58b9f0" emissive="#2b8fd0" emissiveIntensity={0.6} /></mesh>
      </group>
      <Tier y0={0} h={3.5} n={2} pierW={0.9} depth={2.4} p={tierP(0)} />
      <Tier y0={3.5} h={2.5} n={4} pierW={0.6} depth={2.1} p={tierP(1)} />
      <Tier y0={6} h={1.6} n={8} pierW={0.35} depth={1.9} p={tierP(2)} />
      <Seg seg={LEFT} p={leftP} flow={true} t={t} />
      <Seg seg={RIGHT} p={rightP} flow={rightFlow} t={t} />
      <Seg seg={DECK} p={deckP} flow={t >= S('gard') + 0.6 || hookDone} t={t} />
      {/* water spilling into the gorge */}
      {spill && Array.from({length: 7}, (_, i) => {
        const f = (t * 1.3 + i / 7) % 1;
        return <mesh key={i} position={[-4.6 + f * 0.8, 7.7 - 7.2 * f * f, (i % 3 - 1) * 0.4]}><sphereGeometry args={[0.16, 8, 6]} /><meshStandardMaterial color="#58b9f0" emissive="#2b8fd0" emissiveIntensity={0.6} /></mesh>;
      })}
      {/* settling tank */}
      {tankP > 0.01 && !hookDone && (
        <group position={[-9.5, tankY + 0.55, 0]} scale={[tankP, tankP, tankP]}>
          <Slab p={[0, 0, 0]} s={[3.6, 1.3, 3.2]} c="#cfe9f8" o={0.4} />
          <Slab p={[0, -0.6 + 0.05 + 0.18 * prog(t, S('tank') + 0.8, 3), 0]} s={[3.5, 0.1 + 0.36 * prog(t, S('tank') + 0.8, 3), 3.1]} c="#7a5a3a" shadow={false} />
          {Array.from({length: 14}, (_, i) => {
            const d = easeIn(prog(t, S('tank') + 0.5 + (i % 7) * 0.2, 1.3));
            return <mesh key={i} position={[(i % 7 - 3) * 0.45, 0.5 - d * 1.0, i < 7 ? -0.7 : 0.7]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#7a5a3a" /></mesh>;
          })}
        </group>
      )}
      {/* basin + city */}
      {cityP > 0.01 && (
        <group scale={[cityP, cityP, cityP]} position={[0, 6.8 * (1 - cityP), 0]}>
          <mesh position={[12.6, 6.95, 0]} castShadow receiveShadow><cylinderGeometry args={[1.6, 1.7, 0.5, 28]} /><meshStandardMaterial color={STONE} roughness={0.9} /></mesh>
          <mesh position={[12.6, 7.12, 0]}><cylinderGeometry args={[1.4, 1.4, 0.2, 28]} /><meshStandardMaterial color="#3fa7e0" emissive="#2b8fd0" emissiveIntensity={0.4} /></mesh>
          {[[15.6, -0.9, 1.6], [17.4, 0.4, 2.0], [19.2, -0.6, 1.5]].map(([x, z, h], i) => (
            <group key={i}>
              <Box p={[x, 6.8 + h / 2, z]} s={[1.5, h, 1.5]} c={['#f2e9dc', '#e8d5b0', '#f0dcc0'][i]} tex="concrete" />
              <Box p={[x, 6.8 + h + 0.2, z]} s={[1.8, 0.4, 1.8]} c="#c4553a" />
              <mesh position={[(12.6 + x) / 2 + 0.2, 7.15, z * 0.5]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, x - 12.6 - 1.6, 8]} /><meshStandardMaterial color="#58b9f0" emissive="#2b8fd0" emissiveIntensity={0.7} /></mesh>
            </group>
          ))}
        </group>
      )}
      {/* 17 m drop marker */}
      {dropLine && <>
        <Slab p={[-1, 9.2, 1.4]} s={[27 * lineP, 0.07, 0.07]} c="#ffc83d" e="#ffc83d" ei={1} shadow={false} />
        <Slab p={[12.6, 8.0 - 1.2 * (1 - lineP), 1.4]} s={[0.12, 2.5 * lineP, 0.12]} c="#ffc83d" e="#ffc83d" ei={1} shadow={false} />
      </>}
      {/* little Roman bean watching the spring */}
      {!hookDone && t < S('nimes') && <Bean3D p={[-12, lineY(-12) - 0.1, -1.6]} s={1.5} body="#b5483a" hat="cap" t={t} wave={t > S('dig') + 0.4} rotY={0.3} />}
    </>
  );
};

const Note: React.FC<{text: string; from: number; to: number; y?: number; size?: number}> = ({text, from, to, y = 0.3, size = 120}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (t < from || t >= to) return null;
  const s = easeOut(prog(t, from, 0.25));
  return (
    <div style={{position: 'absolute', left: '50%', top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${0.7 + 0.3 * s})`, opacity: s, fontFamily: 'Montserrat, Poppins, sans-serif', fontWeight: 900, fontSize: size, color: '#ffc83d', textShadow: '0 6px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap', padding: '10px 30px'}}>
      <Annotate kind="circle" from={from + 0.3} dur={0.6}><span>{T(text)}</span></Annotate>
    </div>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#7ec0ee, #f7efe0)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [0, 9, 60]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="Romans moved water 50 km with gravity" to={S('dig')} color="#E3262B" />
      <BigText text="50 KM" from={wordT(tl, 'fifty') - 0.05} to={S('dig')} y={0.3} size={150} />
      <Flash at={S('dig')} max={0.5} />
      <Burst at={S('dig') + 0.02} y={0.45} r={280} />
      <Pill text="SPRING" from={wordT(tl, 'spring') - 0.05} to={S('slope')} y={0.3} />
      <Pill text="GENTLE SLOPE" from={wordT(tl, 'slope', S('slope')) - 0.1} to={S('nimes')} y={0.3} />
      <DrawArrow d="M 220 700 Q 560 700 860 820" from={wordT(tl, 'slope', S('slope')) + 0.2} dur={0.7} to={S('nimes')} />
      <Note text="ONLY 17 M" from={wordT(tl, 'seventeen') - 0.05} to={S('steep')} y={0.3} size={120} />
      <Pill text="TOO STEEP" from={wordT(tl, 'steep') - 0.1} to={wordT(tl, 'flat') - 0.1} y={0.3} color="#ff6b6b" />
      <Pill text="TOO FLAT" from={wordT(tl, 'flat') - 0.1} to={S('valley')} y={0.3} color="#8fd0ff" />
      <Icon kind="cross" from={S('valley') + 0.9} to={S('arches')} x={0.5} y={0.3} size={220} label="WATER STOPS" />
      <Pill text="STONE ARCHES" from={S('arches') + 0.1} to={wordT(tl, 'tiers') - 0.1} y={0.3} />
      <Pill text="3 TIERS" from={wordT(tl, 'tiers') - 0.1} to={wordT(tl, 'aqueduct') - 0.1} y={0.3} />
      <Pill text="AQUEDUCT" from={wordT(tl, 'aqueduct') - 0.1} to={S('gard')} y={0.3} color="#ff8a6a" />
      <StarBurst at={wordT(tl, 'aqueduct')} y={0.45} />
      <Pill text="PONT DU GARD" from={S('gard') + 0.05} to={wordT(tl, 'forty') - 0.1} y={0.3} color="#ffffff" />
      <BigText text="49 M" from={wordT(tl, 'forty') - 0.05} to={S('tank')} y={0.27} size={150} />
      <Pill text="SETTLING TANK" from={wordT(tl, 'settling') - 0.1} to={S('basin')} y={0.3} />
      <Pill text="ROUND BASIN" from={wordT(tl, 'basin') - 0.1} to={S('nopump')} y={0.3} />
      <KineticTitle text="NO PUMPS. NO ENGINES." from={S('nopump') + 0.05} to={S('end')} y={0.3} size={100} accent={['PUMPS.', 'ENGINES.']} />
      <Icon kind="check" from={S('end') + 0.5} x={0.5} y={0.3} size={200} label="ROMAN AQUEDUCT" />
      <StarBurst at={S('end') + 0.5} y={0.3} r={300} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 0.1, name: 'pop', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('dig'), name: 'stamp', vol: 0.5});
  out.push({at: wordT(tl, 'spring') - 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'slope', S('slope')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'seventeen') - 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'steep') - 0.1, name: 'blip', vol: 0.4}, {at: wordT(tl, 'flat') - 0.1, name: 'blip', vol: 0.4});
  out.push({at: S('valley') + 0.9, name: 'thud', vol: 0.5});
  for (let i = 0; i < 3; i++) out.push({at: S('arches') + 0.2 + i * 0.75, name: 'thud', vol: 0.5});
  out.push({at: wordT(tl, 'aqueduct'), name: 'impact', vol: 0.7});
  out.push({at: S('gard') + 0.05, name: 'pop', vol: 0.45}, {at: wordT(tl, 'forty') - 0.05, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'settling') - 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'basin') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('nopump') + 0.05, name: 'stamp', vol: 0.6});
  out.push({at: S('end') + 0.5, name: 'ding', vol: 0.5});
  return out;
};

export const romanaqueduct: EpisodeModule = {Visual, sfx};
