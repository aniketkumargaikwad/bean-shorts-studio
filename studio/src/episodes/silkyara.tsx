/* Bach Nikle #1: Silkyara tunnel rescue (Uttarakhand, 12-28 Nov 2023). Near-realistic procedural 3D:
   valley + portal exteriors (dawn / day / night), the tunnel interior with the 60 m rubble plug, schematic
   cutaways, the auger machine, and a POV inside the 800 mm pipe. One set per shot. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, V3, cameraAt, clamp, easeInOut, easeOut, lerp, noise, prog, rng, shotOf} from '../engine/kit';
import {Box, CameraRig} from '../engine/World';
import {Look} from '../engine/Look';
import {POPPINS} from '../engine/Captions';
import {Auger, Human, HPose, Label, Measure, Mound, NightSky, PhysSky, Pines, Pipe, Portal, Ring, Rubble, Stretcher, Tag, Terrain, Tunnel, heightAt} from '../engine/Real';
import type {EpisodeModule} from '../engine/Episode';

export const FOV = 38;
export const R0 = -30, R1 = -90;
export const RIG_Y = heightAt(0, -70); // rubble plug: rescue side face at R0, trapped side face at R1 (60 m)
export type SetId = 'valley' | 'night' | 'tunnel' | 'trapped' | 'cutaway' | 'pipeIn' | 'rig';
export const SET: Record<string, SetId> = {
  hook: 'valley', inside: 'trapped', machine: 'tunnel', question: 'tunnel', date: 'valley', collapse: 'trapped', fall: 'trapped',
  blocked: 'cutaway', pipe: 'cutaway', camera: 'trapped', auger: 'tunnel', dig47: 'cutaway', break: 'tunnel', nine: 'cutaway',
  vertical: 'rig', wait: 'night', miners: 'tunnel', dig: 'pipeIn', through: 'pipeIn', out: 'night', end: 'night',
};

export const camKeys: CamKey[] = [
  {shot: 'hook', pos: [12, 7, 56], look: [0, 8, -12], drift: [-4, 1, -14]},
  {shot: 'inside', pos: [1.6, 1.4, -100.5], look: [-0.3, 0.9, -96], drift: [-0.3, 0, 0.6], cut: true},
  {shot: 'machine', pos: [2.6, 1.6, -15.5], look: [0, 1.0, -30], drift: [-0.6, 0, -1.4], cut: true},
  {shot: 'question', pos: [0.4, 1.7, -19], look: [0, 2.2, -32], drift: [0, 0.2, -5], cut: true},
  {shot: 'date', pos: [7, 2.4, 30], look: [0, 6.5, 0], drift: [-2, 0, -6], cut: true},
  {shot: 'collapse', pos: [-1.6, 1.6, -104], look: [0.4, 1.6, -86], drift: [0.5, 0, 1.5], cut: true},
  {shot: 'fall', pos: [1.0, 1.4, -102], look: [0, 3.0, -88], drift: [0, 0, -0.8], cut: true},
  {shot: 'blocked', pos: [26, 30, -14], look: [0, 1, -64], drift: [-6, -3, -4], cut: true},
  {shot: 'pipe', pos: [18, 22, -22], look: [0, 2, -62], drift: [-4, -2, -4], cut: true},
  {shot: 'camera', pos: [0.2, 1.25, -93.0], look: [0, 1.0, -99], drift: [0, 0, -0.5], cut: true},
  {shot: 'auger', pos: [3.2, 2.3, -10], look: [0, 1.0, -26], drift: [-1.0, -0.3, -1.6], cut: true},
  {shot: 'dig47', pos: [20, 24, -12], look: [0, 1, -58], drift: [-4, -2, -6], cut: true},
  {shot: 'break', pos: [2.0, 1.5, -21.5], look: [0, 0.9, -28.5], drift: [-0.3, 0, -0.8], cut: true},
  {shot: 'nine', pos: [10, 22, -60], look: [0, 1, -82], drift: [-2, -2, -3], cut: true},
  {shot: 'vertical', pos: [55, RIG_Y + 32, -10], look: [0, RIG_Y + 6, -70], drift: [-14, -4, -8], cut: true},
  {shot: 'wait', pos: [3, 2.2, 30], look: [0, 3.2, 6], drift: [-1.5, 0, -5], cut: true},
  {shot: 'miners', pos: [1.8, 1.6, 3], look: [0, 1.2, -12], drift: [-0.4, 0, -2.5], cut: true},
  {shot: 'dig', pos: [0, 0.62, 1.2], look: [0, 0.4, -6], drift: [0, 0, -0.8], cut: true},
  {shot: 'through', pos: [0, 0.6, -2.5], look: [0, 0.45, -9], drift: [0, 0, -2.0], cut: true},
  {shot: 'out', pos: [6, 2.0, 18], look: [0, 1.4, 2], drift: [-2, 0, -4], cut: true},
  {shot: 'end', pos: [0, 2.2, 22], look: [0, 3.5, 0], drift: [0, 1.5, 6], cut: true},
];

/* ---------- people ---------- */
const SKIN = ['#8a5a3c', '#6e4630', '#9c6a48', '#7a4f36', '#5e3c28'];
const SHIRT = ['#5a6f8a', '#7a5f4a', '#3f5a48', '#8a4a4a', '#4a4a5a', '#6a6a3a'];
type P = {p: V3; rotY?: number; pose?: HPose; helmet?: string | null; vest?: boolean; lamp?: boolean};
const crowd = (list: P[], t: number) => list.map((h, i) => <Human key={i} {...h} t={t} seed={i * 1.7} skin={SKIN[i % 5]} shirt={SHIRT[i % 6]} pants={i % 3 ? '#34363c' : '#4a3e32'} />);

const trappedGroup = (t: number, waving = false): P[] => {
  const r = rng(4); const out: P[] = [];
  for (let i = 0; i < 9; i++) out.push({p: [-3.2 + (i % 5) * 1.5 + (r() - 0.5) * 0.4, 0, -95 - Math.floor(i / 5) * 2.2 - r()], rotY: Math.PI + (r() - 0.5) * 0.8, pose: waving && i < 3 ? 'wave' : (i % 3 === 0 ? 'stand' : 'sit'), helmet: ['#f07a1c', '#f2f2ee', '#f0c21c'][i % 3], vest: i % 2 === 0, lamp: true});
  return out;
};

/* ---------- sets ---------- */
const DayLights: React.FC<{dawn?: boolean}> = ({dawn}) => (
  <>
    <hemisphereLight args={[dawn ? '#ffd9b0' : '#cfe4ff', '#4a3f32', dawn ? 0.55 : 0.7]} />
    <directionalLight position={dawn ? [-120, 40, 60] : [120, 160, 80]} intensity={dawn ? 2.2 : 3.0} color={dawn ? '#ffbf86' : '#fff4e2'} castShadow
      shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={80} shadow-camera-bottom={-80} shadow-camera-far={600} shadow-bias={-0.0005} />
  </>
);

const Valley: React.FC<{t: number; dawn?: boolean; walkers?: boolean}> = ({t, dawn, walkers}) => (
  <group>
    <PhysSky elev={dawn ? 3 : 24} azim={dawn ? 110 : 200} turbidity={dawn ? 9 : 5} rayleigh={dawn ? 2.6 : 1.4} />
    <fog attach="fog" args={[dawn ? '#d9b9a0' : '#b8cde0', 120, 1400]} />
    <DayLights dawn={dawn} />
    <Terrain />
    <Pines n={1400} avoid={(x, z) => Math.abs(x) < 26 && z > -12 && z < 110} />
    <Portal />
    <Box p={[0, 0.02, 40]} s={[8, 0.04, 80]} c="#4a4744" r={0.8} tex="concrete" tile={4} />
    {[[-9, 9], [9, 14], [-12, 22]].map(([x, z], i) => <Box key={i} p={[x, 1.3, z]} s={[2.4, 2.6, 5]} c={['#d9a62a', '#c8c3b8', '#3f6aa8'][i]} r={0.5} />)}
    {walkers && crowd([0, 1, 2, 3].map((i) => ({p: [-1.4 + i * 0.9, 0, lerp(16, 5, clamp(t / 4)) + i * 1.3] as V3, rotY: Math.PI, pose: 'walk' as HPose, helmet: ['#f07a1c', '#f2f2ee'][i % 2], vest: true})), t)}
  </group>
);

const NightValley: React.FC<{t: number; mode: 'wait' | 'out' | 'end'; tt: number}> = ({t, mode, tt}) => {
  const flash = Math.sin(t * 12) > 0;
  const fam: P[] = Array.from({length: 10}, (_, i) => ({p: [-3.2 + (i % 5) * 1.5 + (i > 4 ? 0.7 : 0), 0, 15 + (i > 4 ? 1.6 : 0)] as V3, rotY: Math.PI + (i % 3 - 1) * 0.25, pose: 'stand' as HPose, helmet: null, vest: false}));
  const rescuers: P[] = Array.from({length: 8}, (_, i) => ({p: [3 + (i % 4) * 1.2, 0, 8 + Math.floor(i / 4) * 1.6] as V3, rotY: -2.4, pose: (mode === 'end' ? 'cheer' : 'stand') as HPose, helmet: '#f07a1c', vest: true}));
  return (
    <group>
      <NightSky />
      <fog attach="fog" args={['#0b1020', 40, 600]} />
      <hemisphereLight args={['#3a4a70', '#0a0a10', 0.35]} />
      <directionalLight position={[-80, 120, 40]} intensity={0.45} color="#9fb4ff" />
      <Terrain night />
      <Pines n={900} avoid={(x, z) => Math.abs(x) < 26 && z > -12 && z < 110} />
      <Portal />
      {/* floodlights */}
      {[-11, 11].map((x) => <group key={x} position={[x, 0, 14]}>
        <Box p={[0, 4, 0]} s={[0.2, 8, 0.2]} c="#333" m={0.6} />
        <mesh position={[0, 8.2, 0]}><boxGeometry args={[1.4, 0.6, 0.3]} /><meshStandardMaterial color="#fff" emissive="#fff3d0" emissiveIntensity={10} /></mesh>
        <pointLight position={[0, 7.5, 0]} intensity={70} distance={40} decay={1.6} color="#ffe8c0" />
      </group>)}
      {/* ambulances */}
      {[[-5, 20], [4.5, 24]].map(([x, z], i) => <group key={i} position={[x, 0, z]} rotation={[0, i ? -0.3 : 0.25, 0]}>
        <Box p={[0, 1.3, 0]} s={[2.2, 2.2, 5.4]} c="#f2f2ee" r={0.4} />
        <Box p={[0, 1.0, 0]} s={[2.24, 0.25, 5.44]} c="#d8262a" r={0.5} />
        <mesh position={[0, 2.5, 1.8]}><boxGeometry args={[1.4, 0.18, 0.35]} /><meshStandardMaterial color={flash ? '#ff2a2a' : '#2a5aff'} emissive={flash ? '#ff2a2a' : '#2a5aff'} emissiveIntensity={9} /></mesh>
        <pointLight position={[0, 3, 2]} intensity={40} distance={14} color={flash ? '#ff3030' : '#3060ff'} />
      </group>)}
      {crowd(fam, t)}
      {mode !== 'wait' && crowd(rescuers, t)}
      {mode === 'out' && [0, 1].map((k) => {
        const z = lerp(-1, 14, clamp((tt - k * 1.4) / 3.2));
        return <group key={k}>
          <Stretcher p={[-1.2 + k * 2.2, 0, z]} rotY={0} />
          {crowd([{p: [-1.6 + k * 2.2, 0, z + 1.1], rotY: 0, pose: 'carry', helmet: '#f07a1c', vest: true}, {p: [-0.8 + k * 2.2, 0, z - 1.1], rotY: 0, pose: 'carry', helmet: '#f2f2ee', vest: true}], t)}
        </group>;
      })}
    </group>
  );
};

const TunnelLights: React.FC<{zs: number[]; color?: string; k?: number}> = ({zs, color = '#ffd9a0', k = 1}) => (
  <>
    <ambientLight intensity={0.3 * k} color="#c8b8a0" />
    <hemisphereLight args={['#fff0d8', '#3a3026', 0.35 * k]} />
    {zs.map((z, i) => <pointLight key={i} position={[i % 2 ? 2.6 : -2.6, 4.4, z]} intensity={150 * k} distance={34} decay={1.4} color={color} />)}
  </>
);

const TunnelSet: React.FC<{t: number; id: string; tt: number}> = ({t, id, tt}) => {
  const augerOn = id === 'auger' || id === 'machine' || id === 'break';
  const spin = id === 'break' ? (tt < 1.2 ? t * 14 : 1.2 * 14 + Math.sin(t * 30) * 0.05) : t * 10;
  const glow = id === 'break' && tt < 1.6 ? 0.6 + 0.4 * Math.sin(t * 40) : 0;
  const miners: P[] = Array.from({length: 6}, (_, i) => ({p: [-1.5 + (i % 3) * 1.4, 0, lerp(2, -7, clamp(tt / 5)) - Math.floor(i / 3) * 1.6 - (i % 3) * 0.4] as V3, rotY: Math.PI, pose: 'walk' as HPose, helmet: ['#f2f2ee', '#f07a1c', '#f0c21c'][i % 3], vest: false, lamp: true}));
  return (
    <group>
      <fog attach="fog" args={['#4a4136', 10, 90]} />
      <TunnelLights zs={[-8, -18, -26]} />
      <Tunnel len={60} />
      <Mound z0={R0 - 4} z1={-58} seed={3} />
      <Rubble x0={-4.4} x1={4.4} z0={R0 - 3} z1={R0 + 2.5} h={5.6} n={520} seed={11} />
      {augerOn && <>
        <Auger p={[0, 0, -21]} spin={spin} glow={glow} />
        <Pipe p={[0, 0.9, -24.5]} len={8} r={0.42} />
        {crowd([{p: [2.4, 0, -19], rotY: -2.2, pose: 'stand', helmet: '#f2f2ee', vest: true}, {p: [-2.5, 0, -17], rotY: 2.4, pose: id === 'break' ? 'stand' : 'stand', helmet: '#f07a1c', vest: true}], t)}
      </>}
      {id === 'break' && tt < 1.8 && Array.from({length: 14}, (_, i) => {
        const a = (i / 14) * 6.28 + t * 9; const d = ((t * 3 + i * 0.37) % 1) * 1.2;
        return <mesh key={i} position={[Math.cos(a) * d * 0.8, 0.9 + Math.sin(a) * d * 0.8, -29.6 + d * 0.5]}><sphereGeometry args={[0.025, 6, 4]} /><meshBasicMaterial color="#ffb347" /></mesh>;
      })}
      {id === 'miners' && crowd(miners, t)}
      {id === 'question' && crowd([{p: [-1.6, 0, -24], rotY: Math.PI, pose: 'stand', helmet: '#f07a1c', vest: true}, {p: [1.2, 0, -25], rotY: Math.PI + 0.3, pose: 'stand', helmet: '#f2f2ee', vest: true}], t)}
    </group>
  );
};

const TrappedSet: React.FC<{t: number; id: string; tt: number}> = ({t, id, tt}) => {
  const fall = id === 'fall' ? clamp(tt / 1.4) : id === 'collapse' ? 0 : 1;
  const walking: P[] = [0, 1, 2].map((i) => ({p: [-1.2 + i * 1.2, 0, lerp(-88, -96, clamp(tt / 3)) - i] as V3, rotY: Math.PI, pose: 'walk' as HPose, helmet: '#f07a1c', vest: true, lamp: true}));
  return (
    <group>
      <fog attach="fog" args={[id === 'fall' ? '#6a6052' : '#3e372e', id === 'fall' ? 2 + 10 * (1 - fall) : 8, id === 'fall' ? 30 : 70]} />
      <TunnelLights zs={[-92, -100, -108]} k={id === 'camera' ? 1.3 : 1} />
      <group position={[0, 0, -60]}><Tunnel len={60} /></group>
      {id !== 'collapse' && <>
        {id !== 'fall' && <Mound z0={-62} z1={R1 + 4} seed={5} />}
        <Rubble x0={-4.4} x1={4.4} z0={R1 - 2.5} z1={R1 + 3} h={5.6} n={id === 'fall' ? 620 : 520} seed={12} fall={fall} />
      </>}
      {id === 'collapse' ? crowd(walking, t) : id === 'inside' || id === 'camera' ? crowd(trappedGroup(t, id === 'camera'), t) : crowd(trappedGroup(t).slice(0, 5).map((h) => ({...h, pose: 'stand' as HPose})), t)}
    </group>
  );
};

/** Schematic cutaway: tunnel floor + low walls, the 60 m plug, the people on both sides, pipes. */
const Cutaway: React.FC<{t: number; id: string; tt: number}> = ({t, id, tt}) => {
  const small = id === 'pipe' ? clamp(tt / 2.4) : id === 'blocked' ? 0 : 1;
  const big = id === 'dig47' ? clamp(tt / 2.6) * 47 : id === 'nine' ? 47 : 0;
  return (
    <group>
      <color attach="background" args={['#1a2230']} />
      <fog attach="fog" args={['#1a2230', 60, 160]} />
      <hemisphereLight args={['#dfe8ff', '#2a2520', 1.1]} />
      <directionalLight position={[30, 60, 20]} intensity={2.2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} />
      <group position={[0, 0, 0]}><Tunnel len={120} crown={false} lights={false} /></group>
      <Mound z0={R0} z1={R1} h={5.2} seed={7} opacity={id === 'blocked' ? 1 : 0.42} />
      {id === 'blocked' && <Rubble x0={-4.4} x1={4.4} z0={R1} z1={R0} h={5.6} n={900} seed={21} />}
      {small > 0 && <mesh position={[1.5, 3.2, R0 + 2 - (R0 - R1 + 4) * small / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, (R0 - R1 + 4) * small, 10]} /><meshStandardMaterial color="#9ad7ff" emissive="#4ab8ff" emissiveIntensity={1.2} />
      </mesh>}
      {big > 0 && <mesh position={[-0.5, 1.2, R0 + 2 - (big + 2) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.55, 0.55, big + 2, 16]} /><meshStandardMaterial color="#c9c4bc" metalness={0.6} roughness={0.35} emissive="#ffb020" emissiveIntensity={0.25} />
      </mesh>}
      {id === 'nine' && <mesh position={[-0.5, 1.2, R0 - 47 - 4.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 9, 16]} /><meshStandardMaterial color="#ff4b3e" transparent opacity={0.35 + 0.25 * Math.sin(t * 6)} emissive="#ff2a1a" emissiveIntensity={1.4} />
      </mesh>}
      {crowd(trappedGroup(t).map((h) => ({...h, p: [h.p[0], 0, h.p[2] - 4] as V3, pose: 'stand' as HPose})), t)}
      {crowd([0, 1, 2, 3].map((i) => ({p: [-2.6 + i * 1.6, 0, -18 - (i % 2)] as V3, rotY: Math.PI, pose: 'stand' as HPose, helmet: '#f07a1c', vest: true})), t)}
    </group>
  );
};

/** Inside the 800 mm pipe: a miner lying on his front, hammering at the rock ahead. */
const PipeIn: React.FC<{t: number; id: string; tt: number}> = ({t, id, tt}) => {
  const open = id === 'through' ? clamp((tt - 0.6) / 1.2) : 0;
  return (
    <group>
      <color attach="background" args={['#050403']} />
      <fog attach="fog" args={['#1a140e', 1, id === 'through' ? 16 : 9]} />
      <ambientLight intensity={0.05} />
      <group position={[0, 0.45, 0]}>
        <mesh position={[0, 0, -10]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.42, 0.42, 22, 32, 1, true]} /><meshStandardMaterial color="#5d5953" metalness={0.8} roughness={0.42} side={2} /></mesh>
        {Array.from({length: 8}, (_, i) => <mesh key={i} position={[0, 0, -1 - i * 2.4]} rotation={[0, 0, 0]}><torusGeometry args={[0.415, 0.012, 6, 32]} /><meshStandardMaterial color="#3a3835" metalness={0.8} roughness={0.5} /></mesh>)}
      </group>
      {/* rock face ahead; opens to the light on the other side */}
      {open < 1 && <Rubble x0={-0.38} x1={0.38} z0={-7.4} z1={-6.6} h={0.85} n={90} seed={31} y0={0.06} />}
      {open > 0 && <mesh position={[0, 0.45, -7.6]}><circleGeometry args={[0.4 * open, 24]} /><meshBasicMaterial color="#d8cbb0" /></mesh>}
      {open > 0 && <pointLight position={[0, 0.45, -7.2]} intensity={2.5 * open} distance={8} color="#fff2d0" />}
      {id === 'dig' && <Human p={[0, 0.06, -2.2]} rotY={Math.PI} pose="hammer" t={t} helmet="#f2f2ee" vest={false} lamp shirt="#6a5a48" scale={0.95} />}
      <pointLight position={[0, 0.7, -4.6]} intensity={4.5} distance={6} decay={1.6} color="#ffe6b8" />
      {/* dust motes in the headlamp beam */}
      {Array.from({length: 40}, (_, i) => { const r = rng(i + 5); const z = -3 - ((t * 0.3 + r()) % 1) * 4; return <mesh key={i} position={[(r() - 0.5) * 0.6, 0.2 + r() * 0.5 + Math.sin(t + i) * 0.03, z]}><sphereGeometry args={[0.006, 4, 3]} /><meshBasicMaterial color="#ffe9c0" /></mesh>; })}
    </group>
  );
};

const RigSet: React.FC<{t: number}> = ({t}) => {
  const hx = 0, hz = -70, hy = heightAt(hx, hz);
  return (
    <group>
      <PhysSky elev={30} azim={200} />
      <fog attach="fog" args={['#b8cde0', 150, 1500]} />
      <DayLights />
      <Terrain />
      <Pines n={1200} avoid={(x, z) => Math.abs(x - hx) < 18 && Math.abs(z - hz) < 18} />
      <Portal />
      <group position={[hx, hy, hz]}>
        <Box p={[0, 0.3, 0]} s={[16, 0.6, 16]} c="#8a8478" tex="concrete" tile={3} />
        {[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([x, z], i) => <Box key={i} p={[x * 0.6, 11, z * 0.6]} s={[0.35, 22, 0.35]} c="#d84a2a" m={0.4} rot={[z * -0.02, 0, x * 0.02]} />)}
        {Array.from({length: 7}, (_, i) => <Box key={'b' + i} p={[0, 2 + i * 3, 0]} s={[2.6, 0.2, 2.6]} c="#d84a2a" m={0.4} />)}
        <group rotation={[0, t * 2, 0]}><mesh position={[0, 2, 0]}><cylinderGeometry args={[0.35, 0.35, 4, 12]} /><meshStandardMaterial color="#666" metalness={0.8} roughness={0.3} /></mesh></group>
        <Box p={[6, 1.6, 3]} s={[3, 2.4, 6]} c="#e8b21c" r={0.5} />
      </group>
    </group>
  );
};

export const curShot = (tl: Timeline, t: number) => { let i = 0; while (i + 1 < tl.shots.length && t >= tl.shots[i + 1].s) i++; return tl.shots[i].id; };

export const sceneFor = (id: string, t: number, tt: number) => {
  switch (SET[id]) {
    case 'valley': return <Valley t={tt} dawn={id === 'date'} walkers={id === 'date'} />;
    case 'night': return <NightValley t={t} tt={tt} mode={id as 'wait' | 'out' | 'end'} />;
    case 'tunnel': return <TunnelSet t={t} id={id} tt={tt} />;
    case 'trapped': return <TrappedSet t={t} id={id} tt={tt} />;
    case 'cutaway': return <Cutaway t={t} id={id} tt={tt} />;
    case 'pipeIn': return <PipeIn t={t} id={id} tt={tt} />;
    default: return <RigSet t={t} />;
  }
};

export const DateCard: React.FC<{from: number; to: number; a: string; b: string}> = ({from, to, a, b}) => {
  const t = useCurrentFrame() / FPS; if (t < from || t >= to) return null;
  const k = easeOut(prog(t, from, 0.5)); const out = clamp((to - t) / 0.25);
  return <div style={{position: 'absolute', left: 0, right: 0, top: '30%', textAlign: 'center', opacity: k * out, transform: `translateY(${(1 - k) * 20}px)`}}>
    <div style={{fontFamily: POPPINS, fontWeight: 800, fontSize: 64, color: '#fff', letterSpacing: 2, textShadow: '0 3px 10px rgba(0,0,0,0.85)'}}>{a}</div>
    <div style={{fontFamily: POPPINS, fontWeight: 700, fontSize: 40, color: '#ffb020', letterSpacing: 3, marginTop: 6, textShadow: '0 3px 10px rgba(0,0,0,0.85)'}}>{b}</div>
  </div>;
};

/** Endoscope-camera look for the 'camera' shot: round mask, green REC, timestamp. */
export const ScopeView: React.FC<{on: boolean}> = ({on}) => {
  const t = useCurrentFrame() / FPS; if (!on) return null;
  return <AbsoluteFill>
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <defs><radialGradient id="scope" cx="50%" cy="46%" r="52%"><stop offset="70%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.96} /></radialGradient></defs>
      <rect width={1080} height={1920} fill="url(#scope)" />
    </svg>
    <div style={{position: 'absolute', left: 70, top: 250, fontFamily: 'monospace', fontSize: 34, color: '#7dff9a', textShadow: '0 0 6px #000'}}>
      <span style={{color: Math.sin(t * 6) > 0 ? '#ff4b3e' : 'transparent'}}>●</span> REC  ENDOSCOPE CAM 01
    </div>
    <div style={{position: 'absolute', right: 70, top: 250, fontFamily: 'monospace', fontSize: 34, color: '#7dff9a'}}>21-11-2023</div>
  </AbsoluteFill>;
};

/** Days ticking by (the wait). */
export const DayCount: React.FC<{from: number; to: number}> = ({from, to}) => {
  const t = useCurrentFrame() / FPS; if (t < from || t >= to) return null;
  const d = Math.round(lerp(10, 16, clamp((t - from) / (to - from - 0.6))));
  return <div style={{position: 'absolute', left: 0, right: 0, top: '24%', textAlign: 'center', fontFamily: POPPINS, fontWeight: 800, fontSize: 92, color: '#fff', textShadow: '0 4px 12px rgba(0,0,0,0.9)'}}>
    DIN <span style={{color: '#ffb020'}}>{d}</span>
  </div>;
};

/** All tags, labels, rings and measuring lines (shared by every look of this episode).
 *  cam3d: the 3D camera the Ring/Measure overlays project through (plate looks pass only for 3D shots). */
export const SilkOverlays: React.FC<{tl: Timeline; cam: {pos: V3; look: V3; fov: number}; id: string; plate?: boolean}> = ({tl, cam, id, plate}) => {
  const S = (k: string) => shotOf(tl, k).s;
  const portal: V3 = [0, 3, 0];
  const rigTop: V3 = [0, RIG_Y + 2, -70];
  const three = !plate || ['blocked', 'pipe', 'dig47', 'nine'].includes(id);
  return (
    <>
      <ScopeView on={id === 'camera'} />
      {/* hook */}
      <Tag text="UTTARKASHI, UTTARAKHAND" from={0.2} to={S('inside')} dot="green" />
      {three && <Ring cam={cam} p={portal} r={110} from={0.3} to={S('inside')} label="41 MAZDOOR" />}
      {three && <Measure cam={cam} a={[0, 2.5, 2]} b={[0, 2.5, -200]} text="200 M ANDAR" from={1.0} to={S('inside')} />}
      <Tag text="17 DIN" from={S('inside') + 0.05} to={S('machine')} dot="red" y={0.2} size={44} />
      <Tag text="AUGER MACHINE" from={S('machine') + 0.2} to={S('machine') + 2.2} dot="amber" />
      <Tag text="TOOT GAYI" from={S('machine') + 2.2} to={S('question')} dot="red" />
      <DateCard from={S('date') + 0.1} to={S('collapse')} a="12 NOV 2023" b="DIWALI KI SUBAH · 5:30 AM" />
      <Tag text="SILKYARA TUNNEL" from={S('collapse') + 0.2} to={S('fall')} dot="amber" />
      <Label text={'60 METER MALBA'} from={S('blocked') + 0.3} to={S('pipe')} y={0.14} size={62} color="#ff6a4a" />
      <Measure cam={cam} a={[5.6, 0, R0]} b={[5.6, 0, R1]} text="60 M" from={S('blocked') + 0.5} to={S('pipe')} />
      <Ring cam={cam} p={[0, 1, -97]} r={46} from={S('blocked') + 1.4} to={S('pipe')} label="41 LOG" />
      <Tag text="6 INCH PIPE" from={S('pipe') + 0.3} to={S('camera')} dot="green" />
      <Label text={'KHAANA · PAANI · HAWA'} from={S('pipe') + 2.6} to={S('camera')} y={0.24} size={50} />
      <Tag text="SAB ZINDA" from={S('camera') + 1.4} to={S('auger')} dot="green" y={0.86} size={44} />
      <Tag text="AUGER MACHINE · DILLI SE" from={S('auger') + 0.2} to={S('dig47')} dot="amber" />
      <Measure cam={cam} a={[-0.5, 1.2, R0 + 2]} b={[-0.5, 1.2, R0 - 47]} text="47 M" from={S('dig47') + 0.4} to={S('break')} color="#ffb020" />
      <Tag text="BLADE TOOT GAYE" from={S('break') + 0.5} to={S('nine')} dot="red" />
      <Label text={'SIRF 9 METER BAAKI'} from={S('nine') + 0.2} to={S('vertical')} y={0.2} size={60} color="#ff6a4a" />
      <Tag text="UPAR SE DRILLING" from={S('vertical') + 0.3} to={S('vertical') + 2.4} dot="amber" />
      {three && <Measure cam={cam} a={rigTop} b={[0, RIG_Y - 30, -70]} text="DHEERE..." from={S('vertical') + 0.8} to={S('wait')} color="#ff6a4a" />}
      <DayCount from={S('wait') + 0.2} to={S('miners')} />
      <Tag text="12 RAT-HOLE MINERS" from={S('miners') + 0.3} to={S('dig')} dot="green" />
      <Tag text="HAATH SE KHUDAI" from={S('dig') + 0.4} to={S('through')} dot="amber" />
      <Tag text="28 NOV · DIN 17" from={S('through') + 0.2} to={S('out')} dot="green" />
      <Label text={'41 / 41 BAHAR'} from={S('out') + 1.2} to={S('end')} y={0.22} size={72} color="#3ee07a" />
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const id = curShot(tl, t); const tt = t - S(id);
  const c = cameraAt(tl, camKeys, t);
  const shakeAmt = id === 'fall' ? 0.12 * (1 - clamp((tt - 0.6) / 1.5)) : id === 'break' && tt < 1.6 ? 0.03 : 0;
  const cam = {pos: [c.pos[0] + noise(t, 1) * shakeAmt, c.pos[1] + noise(t, 2) * shakeAmt, c.pos[2]] as V3, look: c.look, fov: FOV};
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: id === 'camera' ? 'saturate(0.55) contrast(1.15) brightness(1.1) hue-rotate(-8deg)' : id === 'nine' || id === 'blocked' || id === 'pipe' || id === 'dig47' ? 'none' : 'contrast(1.04)'}}>
        <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 30, 120], far: 6000}}>
          <CameraRig pos={cam.pos} look={cam.look} t={t} fov={FOV} />
          {sceneFor(id, t, tt)}
          <Look env={0.35} exposure={id === 'wait' || id === 'out' || id === 'end' ? 1.1 : id === 'through' || id === 'dig' ? 0.8 : 0.95} bloom={0.45} ao={1.0} sat={0.02} />
        </ThreeCanvas>
      </AbsoluteFill>
      <SilkOverlays tl={tl} cam={cam} id={id} />
    </AbsoluteFill>
  );
};

/** End card: our emblem (an amber ring opening upward = "out"), name, follow line. */
export const EndCard: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS; const last = tl.words[tl.words.length - 1].e; const from = last + 0.05;
  if (t < from) return null;
  const k = easeOut(prog(t, from, 0.5));
  return <AbsoluteFill style={{background: `rgba(6,8,12,${0.82 * k})`, alignItems: 'center', justifyContent: 'center'}}>
    <div style={{transform: `scale(${0.9 + 0.1 * k})`, opacity: k, textAlign: 'center', marginTop: -260}}>
      <svg width={240} height={240} viewBox="0 0 240 240">
        <circle cx={120} cy={120} r={92} fill="none" stroke="#ffb020" strokeWidth={14} strokeDasharray={`${2 * Math.PI * 92 * 0.86} 999`} transform="rotate(-62 120 120)" strokeLinecap="round" />
        <path d="M120 170 V70 M84 104 L120 66 L156 104" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{fontFamily: POPPINS, fontWeight: 800, fontSize: 92, color: '#fff', letterSpacing: 3, marginTop: 18}}>BACH <span style={{color: '#ffb020'}}>NIKLE</span></div>
      <div style={{fontFamily: POPPINS, fontWeight: 600, fontSize: 40, color: '#d6dbe2', marginTop: 8}}>Follow @BachNikle</div>
      <div style={{fontFamily: POPPINS, fontWeight: 500, fontSize: 26, color: '#8a94a3', marginTop: 26}}>3D reconstruction · asli ghatna par aadharit</div>
    </div>
  </AbsoluteFill>;
};

export const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.06, name: 'whoosh', vol: 0.16}));
  [0.2, S('inside'), S('machine') + 0.2, S('collapse') + 0.2, S('pipe') + 0.3, S('camera') + 1.4, S('auger') + 0.2, S('vertical') + 0.3, S('miners') + 0.3, S('dig') + 0.4, S('through') + 0.2].forEach((at) => out.push({at, name: 'blip', vol: 0.3}));
  out.push({at: S('machine') + 2.2, name: 'impact', vol: 0.45});
  out.push({at: S('date') + 0.1, name: 'ding', vol: 0.3});
  out.push({at: S('fall'), name: 'impact', vol: 0.9}, {at: S('fall') + 0.25, name: 'thud', vol: 0.7}, {at: S('fall') + 0.6, name: 'thud', vol: 0.5});
  out.push({at: S('blocked') + 0.3, name: 'stamp', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('break') + 0.1 + k * 0.18, name: 'tick', vol: 0.4});
  out.push({at: S('break') + 1.2, name: 'thud', vol: 0.6}, {at: S('nine') + 0.2, name: 'stamp', vol: 0.5});
  for (let k = 0; k < 7; k++) out.push({at: S('wait') + 0.3 + k * 0.5, name: 'tick', vol: 0.25});
  for (let k = 0; k < 8; k++) out.push({at: S('dig') + 0.2 + k * 0.45, name: 'thud', vol: 0.3});
  out.push({at: S('through') + 0.6, name: 'riser', vol: 0.4}, {at: S('through') + 1.5, name: 'impact', vol: 0.6});
  out.push({at: S('out') + 1.2, name: 'ding', vol: 0.45}, {at: S('end') + 0.1, name: 'swoosh_up', vol: 0.35});
  return out;
};

export const silkyara: EpisodeModule = {Visual, sfx, captionStyle: 'clean', captionY: 0.7, EndCard, music: {file: 'music/curious_100bpm.wav', vol: 0}};
