import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeIn, easeOut, noise, pop, prog, shotOf} from '../engine/kit';
import {Bean3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Burst, Icon, Pill} from '../engine/Overlays';
import {Annotate, DrawArrow, KineticTitle, StarBurst} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import {useT} from '../engine/text';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const BX = 0.5, BS = 1.2; // bean x and scale in the lab
const MAG_X = -1.7;

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [0.5, 1.5, 6.5], look: [0.5, 1.45, 0], drift: [0.2, 0.05, -0.5]},
  {shot: 'rewind', pos: [-0.6, 1.7, 9.5], look: [-0.6, 1.4, 0], drift: [0.3, 0, -0.8], cut: true},
  {shot: 'nothot', pos: [-0.6, 1.5, 8.2], look: [-0.5, 1.4, 0], drift: [0.4, 0, -0.4]},
  {shot: 'pop', pos: [-0.5, 1.5, 7.4], look: [-0.5, 1.15, 0], drift: [0, 0.1, -0.5]},
  {shot: 'waves', pos: [-0.6, 1.6, 8.6], look: [-0.5, 1.4, 0], drift: [0.2, 0, -0.6]},
  {shot: 'shake', pos: [0, 4.4, 10.5], look: [0, 0.9, 0], drift: [0, 0.3, -0.6], cut: true},
  {shot: 'molecule', pos: [0, 0, 12.5], look: [0, 0, 0], drift: [0, 0, -0.6], cut: true},
  {shot: 'flip', pos: [0.4, 0.2, 12.5], look: [0, 0, 0], drift: [-0.6, 0, -0.5]},
  {shot: 'heat', pos: [-0.3, 0, 12], look: [0, 0, 0], drift: [0.4, 0, -0.5]},
  {shot: 'flame', pos: [0, 0, 11.5], look: [0, 0, 0], drift: [0, 0, -0.5]},
  {shot: 'spots', pos: [0, 7.6, 9.0], look: [0, 0.6, 0], drift: [0, 0.4, 0.4], cut: true},
  {shot: 'plate', pos: [0, 7.2, 8.8], look: [0, 0.5, 0], drift: [0.5, 0, 0.6]},
  {shot: 'patent', pos: [0, 3.6, 11], look: [0, 1.4, 0], drift: [0, 0, -1]},
  {shot: 'end', pos: [0.5, 1.5, 6.8], look: [0.5, 1.45, 0], drift: [0.2, 0.05, -0.5], cut: true},
];

/** Wave rings travelling from (x0) towards (x1) at height y. */
const WaveRings: React.FC<{t: number; x0: number; x1: number; y: number; z?: number; n?: number; speed?: number; maxR?: number}> = ({t, x0, x1, y, z = 0, n = 4, speed = 1.3, maxR = 0.6}) => (
  <group>
    {Array.from({length: n}, (_, k) => {
      const ph = (t * speed + k / n) % 1;
      return (
        <mesh key={k} position={[x0 + (x1 - x0) * ph, y, z]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.22 + maxR * ph, 0.045, 8, 40]} />
          <meshBasicMaterial color="#5ee0ff" transparent opacity={0.9 * (1 - ph) ** 0.7} />
        </mesh>
      );
    })}
  </group>
);

const Magnetron: React.FC<{power: number; t: number}> = ({power, t}) => (
  <group position={[MAG_X, 0, 0]}>
    <Box p={[0, 0.45, 0]} s={[0.9, 0.9, 0.8]} c="#4a4f57" tex="metal" m={0.4} />
    <group position={[0, 1.25, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow><cylinderGeometry args={[0.36, 0.36, 0.9, 24]} /><meshStandardMaterial color="#8a8f96" metalness={0.8} roughness={0.3} /></mesh>
      {[-0.32, -0.18, -0.04, 0.1, 0.24].map((y) => (
        <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.5, 0.5, 0.035, 24]} /><meshStandardMaterial color="#b9bec4" metalness={0.7} roughness={0.35} /></mesh>
      ))}
      <mesh position={[0, -0.6, 0]}><cylinderGeometry args={[0.11, 0.11, 0.35, 12]} /><meshStandardMaterial color="#d4a017" metalness={0.6} roughness={0.3} emissive="#ffc83d" emissiveIntensity={power * (0.8 + 0.4 * Math.sin(t * 20))} /></mesh>
    </group>
    <Box p={[0.05, 1.25, 0.5]} s={[0.5, 0.3, 0.2]} c="#E3262B" m={0.3} e="#ff3b3b" ei={power * 0.5} />
  </group>
);

/** water molecule: oxygen (blue, minus) with two hydrogens (red, plus). rot = angle in radians, heat 0..1 */
const Molecule: React.FC<{p: [number, number, number]; rot: number; heat: number}> = ({p, rot, heat}) => {
  const o = heat > 0.02 ? (heat > 0.5 ? '#ff9a3d' : '#7fb0ff') : '#4aa3ff';
  return (
    <group position={p} rotation={[0, 0, rot]} scale={1.1}>
      <mesh><sphereGeometry args={[0.46, 28, 20]} /><meshStandardMaterial color={o} emissive={heat > 0.5 ? '#ff6a00' : '#1f6fd6'} emissiveIntensity={0.25 + heat * 0.9} roughness={0.35} /></mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.5, 0.4, 0]}><sphereGeometry args={[0.28, 24, 16]} /><meshStandardMaterial color="#ff4d4d" emissive="#ff2a2a" emissiveIntensity={0.35 + heat * 0.6} roughness={0.35} /></mesh>
      ))}
    </group>
  );
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const cam = cameraAt(tl, camKeys, t);
  const lab = t < S('shake') || t >= S('end');
  const micro = t >= S('molecule') && t < S('spots');
  const oven = !lab && !micro;

  // chocolate melting
  let melt = 0;
  if (t < S('rewind')) melt = easeOut(prog(t, 0.3, 1.8));
  else if (t < S('shake')) melt = easeOut(prog(t, wordT(tl, 'goo', S('nothot')) - 0.4, 1.2));
  else melt = 1;
  const power = t >= S('rewind') + 0.5 && t < S('shake') ? 1 : 0;

  // popcorn + egg
  const tPop = wordT(tl, 'popped', S('pop')), tEgg = wordT(tl, 'egg', S('pop')), tBurst = wordT(tl, 'burst', S('pop'));
  const inPop = t >= S('pop') && t < S('waves');
  const kernels: [number, number][] = [[-0.2, 0.9], [-0.55, 0.7], [-0.85, 0.95], [-0.4, 1.05], [-0.7, 0.6]];

  // oven bits
  const spinStart = S('plate') + 0.4;
  const spin = t < spinStart ? 0 : easeIn(prog(t, spinStart, 0.8)) * 0.8 * 2.2 + Math.max(0, t - spinStart - 0.8) * 2.2;
  const shakeJit = (t >= S('shake') && t < S('molecule')) ? 1 : 0;

  // micro flips
  const tf = t - S('flip');
  const heat = prog(t, S('heat'), 1.8);
  const flipping = t >= S('flip');
  const wv = flipping ? Math.sin(tf * (t >= S('heat') ? 8.5 : 6.5)) : 1;
  const fieldUp = wv >= 0;
  const molRot = (i: number) => {
    const base = flipping ? (Math.PI / 2) * (1 - Math.tanh(3 * wv)) : 0;
    const jit = heat > 0 ? 0.18 * heat * noise(t * 3 + i * 5, i) : 0.03 * Math.sin(t * 3 + i);
    return base + jit;
  };
  const molPos = (i: number): [number, number, number] => {
    const x = -1.2 + i * 2.4, y = -0.1;
    const j = 0.1 + heat * 0.25;
    return [x + (heat > 0 ? j * noise(t * 5 + i, i + 1) : 0), y + (heat > 0 ? j * noise(t * 5 + i, i + 7) : 0.04 * Math.sin(t * 2 + i)), 0];
  };

  const fogC = micro ? '#0b1530' : lab ? '#dfe6ec' : '#e4eaf0';
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={(inPop && t > tBurst && t < tBurst + 0.3) ? 0.12 : shakeJit * 0.03} fov={42} />
      <Lights sun={[8, 20, 14]} intensity={micro ? 1.6 : 2.4} shadowSize={14} />
      <fog attach="fog" args={[fogC, 25, 70]} />

      {lab && <>
        <Box p={[0, -0.1, 0]} s={[16, 0.2, 10]} c="#c8cdd2" tex="concrete" />
        <Box p={[0, 3, -3]} s={[16, 6, 0.2]} c="#dfe5ea" tex="concrete" />
        <Box p={[-4.2, 2.6, -2.7]} s={[1.6, 2.4, 0.2]} c="#5e7a99" m={0.2} />
        <Box p={[3.4, 1.4, -2.2]} s={[1.6, 1.4, 1.2]} c="#8a6b45" tex="wood" />
        <Box p={[-0.2, 0.05, 0]} s={[0.01, 0.01, 0.01]} c="#000" shadow={false} />
        {(t >= S('rewind')) && t < S('end') && <Magnetron power={power} t={t} />}
        {t >= S('end') && <Magnetron power={0} t={t} />}
        <Bean3D p={[BX, 0, 0]} s={BS} body="#e9e3d2" t={t} />
        {/* pocket */}
        <Box p={[BX, 0.68 * BS, 0.34 * BS]} s={[0.36 * BS, 0.28 * BS, 0.04]} c="#b9b2a0" />
        {/* chocolate bar bending down as it melts */}
        <group position={[BX, 0.74 * BS, 0.37 * BS]} rotation={[0, 0, -0.9 * melt]}>
          <Box p={[0, 0.2 * BS * (1 - 0.3 * melt), 0.005]} s={[0.26 * BS, 0.4 * BS * (1 - 0.3 * melt), 0.05]} c={melt > 0.6 ? '#4a2c14' : '#6b4226'} r={0.4} />
          <Box p={[0, 0.03, 0.04]} s={[0.26 * BS, 0.07, 0.03]} c="#ffc83d" />
        </group>
        {[-0.1, 0.02, 0.13].map((dx, i) => melt > 0.15 && (
          <Box key={i} p={[BX + dx * BS, 0.58 * BS - 0.14 * BS * melt * (1 + i * 0.4), 0.37 * BS]} s={[0.05 * BS, 0.28 * BS * melt * (1 + i * 0.4), 0.03]} c="#4a2c14" r={0.3} shadow={false} />
        ))}
        <mesh position={[BX + 0.05, 0.02, 0.5 * BS]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7 * melt, 28]} /><meshStandardMaterial color="#4a2c14" roughness={0.25} /></mesh>
        {t >= S('nothot') + 0.3 && t < S('shake') && <WaveRings t={t} x0={MAG_X + 0.55} x1={BX - 0.4} y={1.25} />}
        {/* popcorn + egg */}
        {inPop && <Box p={[-0.55, 0.45, 0.8]} s={[1.7, 0.9, 0.9]} c="#8a6b45" tex="wood" />}
        {inPop && t < tEgg && kernels.map(([x, z], i) => {
          const tp = tPop + i * 0.09; const hop = t >= tp ? Math.sin(Math.PI * clamp((t - tp) / 0.45)) * 0.9 : 0;
          const popped = t >= tp + 0.2;
          return <mesh key={i} position={[x, 0.9 + (popped ? 0.2 : 0.08) + hop, z]} scale={popped ? 2.4 : 1} castShadow><sphereGeometry args={[0.09, 12, 10]} /><meshStandardMaterial color={popped ? '#fff3c4' : '#e0a82e'} roughness={0.6} /></mesh>;
        })}
        {inPop && t >= tEgg && t < tBurst && (
          <mesh position={[-0.55 + 0.03 * Math.sin(t * 90), 1.27, 0.8]} scale={[0.5, 0.68, 0.5]} castShadow><sphereGeometry args={[0.5, 24, 18]} /><meshStandardMaterial color="#fffaf0" roughness={0.4} /></mesh>
        )}
        {inPop && t >= tBurst && <>
          <mesh position={[-0.55, 0.92, 0.8]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.55, 24]} /><meshStandardMaterial color="#fff4c8" /></mesh>
          <mesh position={[-0.55, 0.94, 0.8]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.22, 20]} /><meshStandardMaterial color="#ffb21a" /></mesh>
        </>}
      </>}

      {oven && <>
        <Box p={[0, -0.4, 0]} s={[30, 0.2, 30]} c="#aeb7c0" tex="concrete" />
        <Box p={[0, -0.1, 0]} s={[4.4, 0.2, 3.8]} c="#d8dbe0" tex="metal" m={0.4} />
        <Box p={[0, 1.4, -1.9]} s={[4.4, 2.8, 0.15]} c="#e8ebee" tex="metal" m={0.4} />
        <Box p={[-2.2, 1.4, 0]} s={[0.15, 2.8, 3.8]} c="#d0d4d9" o={0.55} />
        <Box p={[2.2, 1.4, 0]} s={[0.15, 2.8, 3.8]} c="#c9ced4" tex="metal" m={0.4} />
        {/* magnetron on the wall */}
        <Box p={[1.95, 1.9, 0]} s={[0.4, 0.55, 0.7]} c="#3a3f47" m={0.5} e="#ffc83d" ei={0.5} />
        {(t < S('molecule') || t >= S('spots')) && <WaveRings t={t} x0={1.7} x1={-1.4} y={1.9} n={5} speed={1.1} maxR={0.5} />}
        {/* turntable plate + food */}
        <group position={[0, 0.2, 0]} rotation={[0, spin, 0]}>
          <mesh receiveShadow castShadow><cylinderGeometry args={[1.55, 1.55, 0.07, 40]} /><meshStandardMaterial color="#c4d6e6" metalness={0.1} roughness={0.35} /></mesh>
          <mesh position={[0.75, 0.25 + 0.015 * shakeJit * Math.sin(t * 60), 0]} castShadow><cylinderGeometry args={[0.62, 0.5, 0.42, 28]} /><meshStandardMaterial color="#f2f2f2" roughness={0.4} /></mesh>
          <mesh position={[0.75, 0.47 + 0.03 * shakeJit * Math.sin(t * 60), 0]}><cylinderGeometry args={[0.55, 0.55, 0.05, 28]} /><meshStandardMaterial color="#ff8a3d" roughness={0.3} emissive="#ff5a1a" emissiveIntensity={shakeJit * 0.15} /></mesh>
          <Box p={[-1.15, 0.1, 0.1]} s={[0.22, 0.12, 0.22]} c="#E3262B" />
          <Box p={[0.1, 0.1, 1.2]} s={[0.22, 0.12, 0.22]} c="#2fbf5b" />
        </group>
        {/* hot and cold spots */}
        {t >= S('spots') && t < S('patent') && [-1.3, 0, 1.3].flatMap((x, i) => [-0.9, 0.9].map((z, j) => {
          const hot = (i + j) % 2 === 0; const ps = pop(Math.round(t * FPS), S('spots') + 0.25 + (i * 2 + j) * 0.12);
          return <mesh key={`${i}${j}`} position={[x, 0.85, z]} scale={ps * (1 + 0.08 * Math.sin(t * 6 + i + j))}><sphereGeometry args={[0.38, 20, 16]} /><meshStandardMaterial color={hot ? '#ff4a3a' : '#4aa3ff'} emissive={hot ? '#ff2a1a' : '#1f6fd6'} emissiveIntensity={hot ? 0.9 : 0.5} transparent opacity={hot ? 0.6 : 0.5} depthWrite={false} /></mesh>;
        }))}
        {/* glass door */}
        {t >= S('patent') && <Box p={[0, 1.4, 1.95]} s={[4.4, 2.8, 0.1]} c="#9fd0ff" o={0.3} />}
        {t >= S('patent') && <Box p={[2.45, 1.4, 1.95]} s={[0.5, 2.8, 0.14]} c="#2a2f38" m={0.4} />}
      </>}

      {micro && <>
        {[0, 1].map((i) => <Molecule key={i} p={molPos(i)} rot={molRot(i)} heat={heat} />)}
        {flipping && t < S('heat') + 0.01 && (
          <group position={[0, 1.15, 0]}>
            <mesh position={[0, fieldUp ? -0.0 : 0, 0]} rotation={[0, 0, fieldUp ? 0 : Math.PI]}>
              <coneGeometry args={[0.28, 0.5, 16]} /><meshStandardMaterial color="#5ee0ff" emissive="#5ee0ff" emissiveIntensity={0.9} />
            </mesh>
            <mesh position={[0, fieldUp ? -0.45 : 0.45, 0]}><cylinderGeometry args={[0.1, 0.1, 0.5, 10]} /><meshStandardMaterial color="#5ee0ff" emissive="#5ee0ff" emissiveIntensity={0.9} /></mesh>
          </group>
        )}
      </>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  const S = (id: string) => shotOf(tl, id).s;
  const micro = t >= S('molecule') && t < S('spots');
  const lab = t < S('shake') || t >= S('end');
  const bg = micro ? 'linear-gradient(#0b1530, #1a2f66)' : lab ? 'linear-gradient(#cfd9e3, #f1f4f7)' : 'linear-gradient(#c9d6e2, #eef3f7)';
  const tMag = wordT(tl, 'magnetron', S('rewind')), tGoo = wordT(tl, 'goo', S('nothot'));
  const tPopcorn = wordT(tl, 'popcorn', S('pop')), tEgg = wordT(tl, 'egg', S('pop')), tBurst = wordT(tl, 'burst', S('pop'));
  const tInv = wordT(tl, 'invisible', S('waves')), tWig = wordT(tl, 'wiggle', S('waves')), tMicro = wordT(tl, 'microwave', S('waves'));
  const tShakes = wordT(tl, 'shakes', S('shake'));
  const tMol = wordT(tl, 'molecule', S('molecule')), tPlus = wordT(tl, 'plus', S('molecule')), tMinus = wordT(tl, 'minus', S('molecule'));
  const tBill = wordT(tl, 'billions', S('flip')), tRubs = wordT(tl, 'rubs', S('heat')), tHeat = wordT(tl, 'heat', S('heat'));
  const tHot = wordT(tl, 'hot', S('spots')), tCold = wordT(tl, 'cold', S('spots')), tSix = wordT(tl, 'six', S('spots'));
  const tTurn = wordT(tl, 'turntable', S('plate')), tTwo = wordT(tl, 'two', S('patent')), tMelted = wordT(tl, 'melted', S('end'));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: bg}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [0.5, 1.45, 5.2]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      {/* cold open */}
      <Banner text="His chocolate melted. Nothing was hot." to={S('rewind')} color="#E3262B" />
      <KineticTitle text="A MINUTE EARLIER" from={S('rewind') + 0.02} to={S('rewind') + 1.4} y={0.3} size={96} accent={['EARLIER']} />
      <BigText text="1945" sub="RADAR LAB" from={S('rewind') + 1.4} to={tMag - 0.1} y={0.27} size={150} />
      <Pill text="MAGNETRON" from={tMag - 0.1} to={S('nothot')} y={0.3} />
      <Pill text="NOTHING WAS HOT" from={S('nothot') + 0.05} to={tGoo - 0.1} y={0.3} color="#ffffff" size={50} />
      <BigText text="GOO" from={tGoo} to={S('pop')} y={0.27} size={170} />
      <Pill text="POPCORN" from={tPopcorn - 0.1} to={tEgg - 0.1} y={0.3} />
      <Pill text="EGG" from={tEgg - 0.1} to={S('waves')} y={0.3} />
      <Burst at={tBurst} x={0.48} y={0.5} r={280} />
      <Pill text="INVISIBLE WAVES" from={tInv - 0.1} to={tWig - 0.1} y={0.3} color="#5ee0ff" size={50} />
      <DrawArrow d="M 330 1010 C 450 940 600 940 790 1030" from={tInv} dur={0.8} to={tWig - 0.1} color="#5ee0ff" />
      <BigText text="2.45 BILLION" sub="WIGGLES A SECOND" from={tWig - 0.05} to={tMicro - 0.1} y={0.27} size={110} />
      <Pill text="MICROWAVE" from={tMicro - 0.1} to={S('shake')} y={0.3} />
      {/* inside the oven */}
      <KineticTitle text="IT SHAKES IT" from={tShakes - 0.15} to={S('molecule')} y={0.3} size={110} accent={['SHAKES']} />
      <StarBurst at={tShakes} y={0.3} r={380} />
      <Pill text="WATER MOLECULE" from={tMol - 0.1} to={tPlus - 0.1} y={0.3} color="#4aa3ff" />
      <Pill text="+ END" from={tPlus - 0.1} to={tMinus - 0.1} y={0.3} color="#ff6b6b" />
      <Pill text="− END" from={tMinus - 0.1} to={S('flip')} y={0.3} color="#6bb5ff" />
      <KineticTitle text="BILLIONS OF FLIPS" from={tBill - 0.1} to={S('heat')} y={0.28} size={92} accent={['FLIPS']} />
      <Pill text="RUBBING" from={tRubs - 0.1} to={tHeat - 0.1} y={0.3} color="#ffb04a" />
      <BigText text="HEAT" from={tHeat - 0.05} to={S('flame')} y={0.27} size={170} />
      <StarBurst at={tHeat} y={0.5} r={380} />
      <Icon kind="cross" from={S('flame') + 0.05} to={S('spots')} y={0.3} size={190} label="NO FLAME" />
      {/* hot spots + turntable */}
      <Pill text="HOT SPOTS" from={tHot - 0.1} to={tCold - 0.05} y={0.3} color="#ff6b6b" />
      <Pill text="COLD SPOTS" from={tCold - 0.05} to={tSix - 0.1} y={0.3} color="#6bb5ff" />
      <div style={{position: 'absolute', left: '50%', top: '30%', transform: 'translate(-50%,-50%)', fontFamily: FONT, fontWeight: 900, fontSize: 84, color: '#fff', WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap',
        opacity: t >= tSix - 0.1 && t < S('plate') ? 1 : 0}}>
        <Annotate kind="underline" from={tSix} dur={0.6} color="#ffc83d"><span>{T('6 CM APART')}</span></Annotate>
      </div>
      <Pill text="TURNTABLE" from={tTurn - 0.1} to={S('patent')} y={0.3} />
      <BigText text="OCT 1945" sub="PATENT FILED" from={S('patent') + 0.05} to={tTwo - 0.1} y={0.27} size={130} />
      <BigText text="1947" sub="YOU CAN BUY ONE" from={tTwo - 0.05} to={S('end')} y={0.27} size={150} />
      {/* loop back to the chocolate */}
      <div style={{position: 'absolute', left: '50%', top: '24%', transform: 'translate(-50%,-50%)', fontFamily: FONT, fontWeight: 900, fontSize: 80, color: '#fff', WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap',
        opacity: t >= tMelted - 0.1 ? 1 : 0}}>
        <Annotate kind="underline" from={tMelted} dur={0.6} color="#ffc83d"><span>{T('MELTED BY WAVES')}</span></Annotate>
      </div>
      <StarBurst at={tMelted} y={0.24} r={380} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 0.4, name: 'thud', vol: 0.4}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  const w = (x: string, a: string) => wordT(tl, x, S(a));
  out.push({at: S('rewind') + 0.05, name: 'stamp', vol: 0.6}, {at: S('rewind') + 1.4, name: 'pop', vol: 0.45}, {at: w('magnetron', 'rewind') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: w('goo', 'nothot'), name: 'impact', vol: 0.55}, {at: w('popcorn', 'pop') - 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 5; k++) out.push({at: w('popped', 'pop') + k * 0.09, name: 'blip', vol: 0.35});
  out.push({at: w('egg', 'pop') - 0.1, name: 'pop', vol: 0.45}, {at: w('burst', 'pop'), name: 'impact', vol: 0.8});
  out.push({at: w('invisible', 'waves') - 0.1, name: 'pop', vol: 0.4}, {at: w('wiggle', 'waves'), name: 'stamp', vol: 0.6}, {at: w('microwave', 'waves') - 0.1, name: 'ding', vol: 0.45});
  out.push({at: w('shakes', 'shake'), name: 'stamp', vol: 0.7}, {at: w('shakes', 'shake') + 0.05, name: 'impact', vol: 0.6});
  out.push({at: w('molecule', 'molecule') - 0.1, name: 'pop', vol: 0.45}, {at: w('plus', 'molecule') - 0.1, name: 'pop', vol: 0.4}, {at: w('minus', 'molecule') - 0.1, name: 'pop', vol: 0.4});
  for (let k = 0; k < 8; k++) out.push({at: S('flip') + k * 0.48, name: 'tick', vol: 0.3});
  out.push({at: w('billions', 'flip') - 0.1, name: 'stamp', vol: 0.55}, {at: w('rubs', 'heat') - 0.1, name: 'pop', vol: 0.4}, {at: w('heat', 'heat') - 0.05, name: 'impact', vol: 0.7});
  out.push({at: S('flame') + 0.05, name: 'thud', vol: 0.5});
  out.push({at: w('hot', 'spots') - 0.1, name: 'pop', vol: 0.45}, {at: w('cold', 'spots') - 0.05, name: 'pop', vol: 0.45}, {at: w('six', 'spots'), name: 'blip', vol: 0.4});
  out.push({at: S('plate') + 0.4, name: 'riser', vol: 0.35}, {at: w('turntable', 'plate') - 0.1, name: 'ding', vol: 0.5});
  out.push({at: S('patent') + 0.05, name: 'stamp', vol: 0.6}, {at: w('two', 'patent') - 0.05, name: 'pop', vol: 0.5});
  out.push({at: w('melted', 'end'), name: 'ding', vol: 0.5});
  return out;
};

export const microwave: EpisodeModule = {Visual, sfx};
