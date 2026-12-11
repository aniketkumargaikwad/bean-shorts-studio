/* Someone Ruined It #1: the 1911 Mona Lisa theft. Doodle cast in stylized 3D sets; one set is built
   per shot (hard cuts), so every set sits at the origin and the shared lights/shadows cover it. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CamKey, FPS, Sfx, Timeline, V3, cameraAt, clamp, easeIn, easeInOut, easeOut, lerp, prog, rng, shotOf} from '../engine/kit';
import {Box, CameraRig, Lights} from '../engine/World';
import {Look} from '../engine/Look';
import {BigText, Pill} from '../engine/Overlays';
import {KineticTitle} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import {Actor, Actors, DINK} from '../engine/Doodle';
import {Bars, Cloud, Door, Facade, Frame, Hooks, Room, Stairs, Table, ToonSky, Trunk, artTex, monaTex, paperTex} from '../engine/Sets';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

export const FOV = 40;
export type SetId = 'street' | 'gallery' | 'stairs' | 'flat' | 'police' | 'shop' | 'today';
export const SET: Record<string, SetId> = {
  hook: 'street', walkout: 'gallery', vincenzo: 'gallery', glass: 'gallery', monday: 'street', smock: 'gallery', nobody: 'gallery',
  lift: 'gallery', stairs: 'stairs', locked: 'stairs', plumber: 'stairs', gone: 'gallery', guards: 'gallery', police: 'flat', table: 'flat',
  under: 'flat', thumb: 'gallery', nocheck: 'gallery', picasso: 'police', trunk: 'flat', wall: 'gallery', florence: 'shop', arrest: 'shop',
  before: 'gallery', end: 'today',
};

// camera: one pose per shot, hard cuts (every shot is its own set-up), always drifting
export const camKeys: CamKey[] = [
  {shot: 'hook', pos: [0.8, 1.7, 5.5], look: [0, 2.6, -8], drift: [-0.4, 0, -1.6]},
  {shot: 'walkout', pos: [3.2, 1.7, 3.5], look: [0, 1.5, -3.5], drift: [-1.0, 0, -0.6], cut: true},
  {shot: 'vincenzo', pos: [0.4, 1.55, -0.6], look: [0, 1.45, -3.2], drift: [-0.2, 0, -0.35], cut: true},
  {shot: 'glass', pos: [0.9, 1.7, -1.2], look: [-0.35, 1.45, -5.4], drift: [-0.3, 0, -0.3], cut: true},
  {shot: 'monday', pos: [0, 1.7, 4], look: [0, 1.8, -8], drift: [0, 0.2, -1.4], cut: true},
  {shot: 'smock', pos: [-4, 1.6, 2.5], look: [0, 1.2, -2], drift: [1.4, 0, -0.4], cut: true},
  {shot: 'nobody', pos: [2.6, 1.4, 1.8], look: [-0.5, 1.2, -2.5], drift: [-0.5, 0, -0.5], cut: true},
  {shot: 'lift', pos: [1.9, 1.6, -1.2], look: [0.1, 1.6, -5.8], drift: [-0.4, 0, -0.3], cut: true},
  {shot: 'stairs', pos: [2.8, 2.2, 3.2], look: [0, 1.0, -1.2], drift: [-0.8, -0.2, -0.4], cut: true},
  {shot: 'locked', pos: [1.2, 1.5, 1.4], look: [1.05, 1.25, -3.6], drift: [-0.2, 0, -0.4], cut: true},
  {shot: 'plumber', pos: [0.5, 1.6, 2.8], look: [0.6, 1.2, -3.2], drift: [0.2, 0, -0.5], cut: true},
  {shot: 'gone', pos: [0, 1.7, 0.5], look: [0, 1.9, -5.8], drift: [0, 0, -1.2], cut: true},
  {shot: 'guards', pos: [-2.2, 1.5, 1.2], look: [0.2, 1.3, -3], drift: [0.6, 0, -0.4], cut: true},
  {shot: 'police', pos: [0.2, 1.7, 5.6], look: [0, 1.0, 0], drift: [0, 0, -0.8], cut: true},
  {shot: 'table', pos: [0.3, 1.5, 2.8], look: [0.05, 0.95, -1], drift: [-0.2, 0, -0.3], cut: true},
  {shot: 'under', pos: [0.4, 0.28, 1.4], look: [0, 0.1, -1], drift: [-0.2, 0, -0.45], cut: true},
  {shot: 'thumb', pos: [0.25, 2.05, -4.6], look: [0.05, 2.0, -5.8], drift: [-0.1, 0, -0.25], cut: true},
  {shot: 'nocheck', pos: [0, 2.0, -4.2], look: [0, 2.0, -5.8], drift: [0, 0, 0.3], cut: true},
  {shot: 'picasso', pos: [0, 1.7, 4.2], look: [0, 1.2, -1], drift: [0.8, 0, -0.6], cut: true},
  {shot: 'trunk', pos: [3.3, 1.2, 0.8], look: [2.3, 0.4, -2.0], drift: [-0.3, 0.3, -0.3], cut: true},
  {shot: 'wall', pos: [0, 1.6, 4], look: [0, 1.8, -5.8], drift: [0, 0.2, -1.4], cut: true},
  {shot: 'florence', pos: [-2.2, 1.6, 2.2], look: [0.3, 1.2, -1.6], drift: [0.6, 0, -0.4], cut: true},
  {shot: 'arrest', pos: [0.4, 1.5, 1.4], look: [0, 1.3, -1.8], drift: [0, 0, -0.5], cut: true},
  {shot: 'before', pos: [0, 1.7, 2.5], look: [0, 2.2, -5.8], drift: [0, 0.4, -0.8], cut: true},
  {shot: 'end', pos: [0, 1.6, 4.5], look: [0, 2.0, -5.8], drift: [0, 0.3, -2.2], cut: true},
];

/* ---------- the cast ---------- */
export const VIN = {hair: 'side', hairColor: '#2a1d14', mustache: true, shirt: '#6a8fd0'} as const;
export const GUARD = {hair: 'kepi', shirt: '#1f2b55', pants: '#1f2b55', mustache: true} as const;
const PLUMBER = {hair: 'cap', hairColor: '#d6412f', shirt: '#3c6fd1', pants: '#2d4f99'} as const;
const PAINTER = {hair: 'beret', shirt: '#c2563a', mustache: true} as const;
const DETECTIVE = {hair: 'bowler', mustache: true, shirt: '#5a4a3a', pants: '#3a3029'} as const;
const POET = {hair: 'curly', hairColor: '#1d1d1d', shirt: '#7a5a9a'} as const;
const PICASSO = {hair: 'bald', stripes: true, shirt: '#f4f2ec', pants: '#2a2a2a'} as const;
const DEALER = {hair: 'bald', glasses: true, mustache: true, shirt: '#8a3a3a'} as const;
const CROWD = ['#e2574c', '#4c9be2', '#5dbb63', '#f2c230', '#b06ad9', '#f28c38', '#3fbfb0'];

/** The painting as a 2D prop in a doodle's hands. */
export const MonaProp: React.FC<{s?: number}> = ({s = 1}) => (
  <g transform={`scale(${s})`}>
    <rect x={-58} y={-80} width={116} height={160} rx={4} fill="#5f7d5c" stroke={DINK} strokeWidth={5} />
    <path d="M-58,10 Q0,-20 58,10 L58,80 L-58,80 Z" fill="#2a2116" />
    <ellipse cx={0} cy={-22} rx={26} ry={34} fill="#1d1712" /><ellipse cx={0} cy={-18} rx={18} ry={24} fill="#e2b77c" />
    <path d="M-6,-6 q6,4 12,0" stroke="#2a2116" strokeWidth={3} fill="none" strokeLinecap="round" />
  </g>
);

const Gallery: React.FC<{mona: boolean; monaP?: V3; monaRot?: number; glass?: boolean; glow?: number; blue?: boolean; thumb?: boolean}> = ({mona, monaP = [0, 2.0, -5.85], monaRot = 0, glass, glow = 0, blue, thumb}) => (
  <group>
    <Room w={16} d={12} h={7} wall={blue ? '#33476a' : '#9b2f34'} floor="#b07a46" trim="#efe3c8" />
    {[-6.2, -3.4, 3.4, 6.2].map((x, i) => <Frame key={x} p={[x, 2.9, -5.85]} w={2.0} h={1.5} tex={artTex(i + 1)} />)}
    {[-4.8, 4.8].map((x, i) => <Frame key={x} p={[x, 5.1, -5.85]} w={1.6} h={1.1} tex={artTex(i + 7)} />)}
    <Hooks p={[0, 2.0, -5.9]} w={0.9} h={1.2} />
    {mona && <group position={monaP} rotation={[0, 0, monaRot]}><Frame p={[0, 0, 0]} w={0.8} h={1.1} tex={monaTex()} glass={glass} glow={glow} /></group>}
    {thumb && <mesh position={[0.2, 2.25, -5.7]}><planeGeometry args={[0.3, 0.3]} /><meshBasicMaterial map={thumbTex()} transparent opacity={0.85} depthWrite={false} /></mesh>}
    {/* rope barrier and bench */}
    <Box p={[0, 0.25, -2.5]} s={[3, 0.45, 0.8]} c="#5a3a24" tex="wood" tile={1} />
  </group>
);

let _thumb: THREE.CanvasTexture | null = null;
export const thumbTex = () => {
  if (_thumb) return _thumb;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3.5;
  for (let r = 8; r < 110; r += 9) { g.beginPath(); g.ellipse(128, 136, r * 0.78, r, 0.2, Math.PI * 0.05, Math.PI * 1.95); g.stroke(); }
  _thumb = new THREE.CanvasTexture(c); return _thumb;
};

let _sign: THREE.CanvasTexture | null = null;
export const signTex = () => {
  if (_sign) return _sign;
  const c = document.createElement('canvas'); c.width = 320; c.height = 160; const g = c.getContext('2d')!;
  g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, 320, 160); g.strokeStyle = '#7a1f1f'; g.lineWidth = 10; g.strokeRect(6, 6, 308, 148);
  g.fillStyle = '#7a1f1f'; g.font = 'bold 64px serif'; g.textAlign = 'center'; g.fillText('FERMÉ', 160, 82); g.font = 'bold 30px serif'; g.fillText('LE LUNDI', 160, 128);
  _sign = new THREE.CanvasTexture(c); _sign.colorSpace = THREE.SRGBColorSpace; return _sign;
};

const Street: React.FC<{door?: number}> = ({door = 0}) => (
  <group>
    <ToonSky top="#2f7fe0" bottom="#cfeeff" />
    {[[-14, 16, -60, 2.2], [10, 20, -70, 2.8], [26, 14, -55, 1.8], [-30, 22, -80, 3]].map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} />)}
    <Box p={[0, -0.1, -10]} s={[80, 0.2, 40]} c="#a9a397" tex="stone" tile={1.0} r={0.8} />
    <Facade p={[0, 0, -12]} w={56} h={13} />
    <Door p={[0, 0, -11.9]} w={2.4} h={4.2} c="#4a2f1c" open={door} />
    <mesh position={[2.3, 2.6, -11.85]}><planeGeometry args={[1.3, 0.65]} /><meshStandardMaterial map={signTex()} roughness={0.8} /></mesh>
    {[-9, 9].map((x) => <group key={x} position={[x, 0, -4]}><Box p={[0, 2, 0]} s={[0.16, 4, 0.16]} c="#1f2a22" m={0.6} /><mesh position={[0, 4.2, 0]}><sphereGeometry args={[0.3, 16, 12]} /><meshStandardMaterial color="#fff3c4" emissive="#ffe08a" emissiveIntensity={0.4} /></mesh></group>)}
  </group>
);

const Backstairs: React.FC<{frame: number; door: number}> = ({frame, door}) => (
  <group>
    <Room w={10} d={8} h={5} wall="#cdbf9e" floor="#9c9384" floorTex="stone" trim="#a89a7c" />
    <group position={[-2.6, 0, 0.4]}><Stairs p={[0, 0, 0]} n={12} w={2.2} /></group>
    <Door p={[1.2, 0, -3.88]} w={1.3} h={2.4} c="#4e5b4a" open={door} />
    <Box p={[3.6, 1.2, -3.6]} s={[0.12, 2.4, 0.12]} c="#6e7a80" m={0.7} />
    <Box p={[3.0, 1.9, -3.6]} s={[1.2, 0.12, 0.12]} c="#6e7a80" m={0.7} />
    {/* the dumped gold frame (empty), sliding down onto the steps */}
    {frame > 0 && <group position={[lerp(-0.7, -1.0, frame), lerp(1.6, 0.12, frame), lerp(-1.0, -1.3, frame)]} rotation={[-1.45 * frame, 0.3, 0.5 * frame]}>
      <Frame p={[0, 0, 0]} w={0.8} h={1.1} tex={artTex(99)} />
    </group>}
  </group>
);

const Flat: React.FC<{trunkOpen?: number; glow?: number}> = ({trunkOpen = 0, glow = 0}) => (
  <group>
    <Room w={9} d={7} h={4} wall="#cbb27a" floor="#8a5a34" trim="#efe3c8" />
    {[-3, -1.5, 0, 1.5, 3].map((x) => <Box key={x} p={[x, 2, -3.38]} s={[0.04, 4, 0.02]} c="#b89a5e" shadow={false} />)}
    <Box p={[-2.6, 2.3, -3.36]} s={[1.6, 1.4, 0.05]} c="#bfe0f5" e="#bfe0f5" ei={0.5} />
    <Box p={[-2.6, 2.3, -3.3]} s={[1.7, 0.08, 0.06]} c="#efe3c8" />
    <Box p={[-2.6, 2.3, -3.3]} s={[0.08, 1.5, 0.06]} c="#efe3c8" />
    <Table p={[0, 0, -1]} w={1.8} d={1.0} c="#6a3f22" cloth="#c94b4b" />
    {/* the painting hidden under the table */}
    <group position={[0, 0.06, -1]} rotation={[-Math.PI / 2, 0, 0.2]}>
      <mesh><planeGeometry args={[0.62, 0.86]} /><meshStandardMaterial map={monaTex()} emissive="#ffe9a8" emissiveIntensity={glow} emissiveMap={monaTex()} /></mesh>
    </group>
    <Trunk p={[2.4, 0, -2.2]} open={trunkOpen} rotY={-0.3} />
    {trunkOpen > 0.3 && <group position={[2.4, 0.62, -2.2]} rotation={[-1.2, -0.3, 0]}><mesh><planeGeometry args={[0.55, 0.75]} /><meshStandardMaterial map={monaTex()} emissive="#ffe9a8" emissiveIntensity={0.35} emissiveMap={monaTex()} /></mesh></group>}
    <Door p={[3.2, 0, -3.38]} w={1.1} h={2.3} c="#5a3a24" open={0.7} />
  </group>
);

const PoliceRoom: React.FC = () => (
  <group>
    <Room w={11} d={8} h={4.5} wall="#7f93a3" floor="#5d5a55" floorTex="concrete" trim="#55636e" />
    <Bars p={[-2.6, 0, -0.5]} w={4.6} h={3.2} />
    <Box p={[-4.9, 0.25, -2.8]} s={[1.8, 0.5, 0.8]} c="#6a5a4a" />
    <Table p={[2.6, 0, -1.4]} w={1.6} d={0.9} c="#4a3526" />
    <group position={[2.6, 2.9, -1.4]}>
      <mesh><coneGeometry args={[0.35, 0.3, 20, 1, true]} /><meshStandardMaterial color="#2c3a2a" side={THREE.DoubleSide} /></mesh>
      <pointLight position={[0, -0.3, 0]} intensity={6} distance={4} color="#ffe2a0" />
      <Box p={[0, 0.8, 0]} s={[0.02, 1.4, 0.02]} c="#222" shadow={false} />
    </group>
  </group>
);

const Shop: React.FC = () => (
  <group>
    <Room w={10} d={8} h={4.5} wall="#d9a85a" floor="#7a4a2a" trim="#f4e4c4" />
    {[-3, -1, 1, 3].map((x, i) => <Frame key={x} p={[x, 2.5, -3.85]} w={1.4} h={1.0} tex={artTex(i + 3)} />)}
    <Box p={[0, 0.5, -1.6]} s={[3.2, 1.0, 0.8]} c="#5a3420" tex="wood" tile={1} />
    <group position={[0.2, 1.42, -1.6]} rotation={[-0.25, 0, 0]}><Frame p={[0, 0, 0]} w={0.6} h={0.82} tex={monaTex()} gold="#8a6a3a" /></group>
    <Door p={[-3.4, 0, -3.88]} w={1.2} h={2.4} c="#3e2a1a" open={0.9} />
  </group>
);

/** Falling newspapers ("the whole world read about it"). */
export const Papers: React.FC<{t: number; t0: number}> = ({t, t0}) => {
  const r = rng(7);
  const heads = ['LA JOCONDE\nVOLÉE !', 'MONA LISA\nSTOLEN!', 'WHERE IS\nSHE?', 'LA JOCONDE\nRETROUVÉE'];
  return <group>{Array.from({length: 22}, (_, i) => {
    const x = (r() - 0.5) * 7, z = -1 - r() * 4, sp = 0.8 + r() * 0.7, ph = r() * 6, delay = r() * 1.2;
    const y = 6 - (t - t0 - delay) * sp * 2.2;
    if (t < t0 + delay || y < 0.05) return null;
    return <mesh key={i} position={[x + Math.sin(t * 2 + ph) * 0.3, y, z]} rotation={[Math.sin(t * 3 + ph) * 0.8, t * 1.5 + ph, Math.cos(t * 2 + ph) * 0.5]}>
      <planeGeometry args={[0.6, 0.8]} /><meshStandardMaterial map={paperTex(heads[i % 4])} side={THREE.DoubleSide} roughness={0.9} />
    </mesh>;
  })}</group>;
};

/* ---------- per-shot staging ---------- */
export const stage = (tl: Timeline, id: string, t: number) => {
  const S = (k: string) => shotOf(tl, k).s; const tt = t - S(id);
  const walkZ = (z0: number, z1: number, d: number) => lerp(z0, z1, clamp(tt / d));
  let actors: Actor[] = []; const g: Record<string, number> = {};
  const crowd = (n: number, z0: number, seed: number, mood: Actor['mood'] = 'neutral', pose: Actor['pose'] = 'idle'): Actor[] => {
    const r = rng(seed);
    return Array.from({length: n}, (_, i) => ({p: [-4 + (i % 7) * 1.3 + (r() - 0.5) * 0.4, 0, z0 + Math.floor(i / 7) * 1.1 + r() * 0.3] as V3,
      shirt: CROWD[i % CROWD.length], hair: (['messy', 'bun', 'side', 'curly', 'bowler', 'cap'] as const)[i % 6], hairColor: ['#3a2a20', '#c9852f', '#1d1d1d', '#7a3b1f'][i % 4],
      mood, pose, flip: i % 2 === 0, seed: i * 3, look: 0}));
  };
  switch (id) {
    case 'hook': actors = [{...VIN, smock: true, p: [0, 0, walkZ(-10, -3.2, 2.8)], pose: 'carry', mood: 'smug', hold: <MonaProp />}]; g.door = 1; break;
    case 'walkout': actors = [{...VIN, smock: true, p: [lerp(-1.5, 2.5, clamp(tt / 1.7)), 0, -2.6], pose: 'carry', mood: 'sly', hold: <MonaProp />, flip: true}]; g.mona = 0; break;
    case 'vincenzo': actors = [{...VIN, p: [0, 0, -3.2], mood: 'smug', pose: 'idle'}]; g.mona = 1; break;
    case 'glass': actors = [{...VIN, p: [-0.75, 0, -5.0], pose: 'reach', mood: 'neutral'}]; g.mona = 1; g.glass = 1; break;
    case 'monday': actors = [0, 1, 2].map((i) => ({...VIN, mustache: i === 1, hair: (['messy', 'side', 'bald'] as const)[i], smock: true, p: [-1.5 + i * 1.5, 0, walkZ(-5 + i * 0.6, -10.5, 2.2)] as V3, pose: 'walk' as const, flip: i === 2, seed: i * 2, mood: i === 1 ? 'sly' as const : 'bored' as const})); g.door = 1; break;
    case 'smock': actors = [0, 1, 2, 3].map((i) => ({...VIN, mustache: i !== 0, hair: (['messy', 'side', 'bald', 'bowler'] as const)[i], hairColor: '#2a1d14', smock: true, p: [lerp(-3, 2, clamp(tt / 2.6)) + i * 1.0 - 1.5, 0, -2 - (i % 2) * 0.6] as V3, pose: 'walk' as const, seed: i * 1.7, mood: i === 1 ? 'sly' as const : 'bored' as const})); g.mona = 1; break;
    case 'nobody': actors = [{...GUARD, p: [-0.6, 0, -2.2], mood: 'bored', pose: 'lean', hold: <rect x={-60} y={-70} width={120} height={90} fill="#efe8d6" stroke={DINK} strokeWidth={4} />},
      {...VIN, smock: true, p: [lerp(1.8, -2.6, clamp(tt / 1.3)), 0, -3.6], pose: 'walk', mood: 'sly', flip: true}]; g.mona = 1; break;
    case 'lift': {
      const up = easeInOut(prog(t, wordT(tl, 'off', S('lift')), 0.6));
      actors = [{...VIN, smock: true, p: [0.62, 0, -5.0], pose: 'reach', mood: up > 0.5 ? 'happy' : 'sly', flip: true}];
      g.mona = 1; g.monaY = 2.0 + 0.35 * up; g.monaZ = -5.85 + 0.5 * up; break;
    }
    case 'stairs': actors = [{...VIN, smock: true, p: [lerp(-0.6, 0.9, clamp(tt / 2)), 0, -0.6], pose: 'carry', mood: 'smug', hold: <MonaProp />}]; g.frame = easeIn(clamp((tt - 0.4) / 0.6)); g.door = 0; break;
    case 'locked': actors = [{...VIN, smock: true, p: [0.75, 0, -3.0], pose: 'reach', mood: tt > 0.5 ? 'shock' : 'sly', hold: <MonaProp s={0.8} />}]; g.door = Math.sin(tt * 30) * 0.015; g.frame = 1; break;
    case 'plumber': {
      const op = easeInOut(prog(tt, 1.2, 0.6));
      actors = [{...PLUMBER, p: [lerp(-1.6, 0.15, clamp(tt / 1.2)), 0, -2.4], pose: tt < 1.2 ? 'walk' : 'point', mood: 'happy', hold: tt < 1.2 ? <path d="M-10,-30 l40,60" stroke="#8a8f99" strokeWidth={12} strokeLinecap="round" /> : undefined},
        {...VIN, smock: true, p: [lerp(1.3, 1.2, op), 0, lerp(-2.0, -4.4, clamp((tt - 1.8) / 0.8))], pose: tt > 1.8 ? 'carry' : 'idle', mood: 'smug', hold: <MonaProp s={0.8} />}];
      g.door = op; g.frame = 1; break;
    }
    case 'gone': actors = [{...PAINTER, p: [lerp(-1.6, -0.45, clamp(tt / 1.0)), 0, -3.6], pose: tt < 1 ? 'walk' : 'armsUp', mood: tt < 1 ? 'happy' : 'shock', hold: tt < 1 ? <rect x={-20} y={-120} width={40} height={150} fill="#8a5a34" stroke={DINK} strokeWidth={4} /> : undefined}]; g.mona = 0; break;
    case 'guards': actors = [{...GUARD, p: [-0.6, 0, -2.4], pose: 'shrug', mood: 'bored'}, {...GUARD, hair: 'kepi', mustache: false, p: [0.9, 0, -2.6], pose: 'shrug', mood: 'happy', flip: true, seed: 3}]; g.mona = 0; break;
    case 'police': actors = [{...DETECTIVE, p: [lerp(-1.6, -0.5, clamp(tt / 1.2)), 0, 0.6], pose: tt < 1.2 ? 'walk' : 'idle', mood: 'neutral'}, {...GUARD, badge: true, p: [lerp(-2.4, -1.25, clamp(tt / 1.2)), 0, 0.2], pose: tt < 1.2 ? 'walk' : 'idle', mood: 'bored', seed: 2},
      {...VIN, p: [0.85, 0, 0.4], pose: 'idle', mood: 'sweat', flip: true}]; break;
    case 'table': actors = [{...DETECTIVE, p: [-0.45, 0, -0.35], pose: 'write', mood: 'bored'}, {...VIN, p: [0.62, 0, -0.1], pose: 'idle', mood: 'sweat', flip: true}]; break;
    case 'under': actors = []; g.glow = 0.35 + 0.15 * Math.sin(t * 5); break;
    case 'thumb': g.mona = 1; g.glass = 1; g.thumb = 1; break;
    case 'nocheck': g.mona = 1; g.glass = 1; g.thumb = 1; break;
    case 'picasso': actors = [{...POET, p: [-2.6, 0, -1.6], pose: 'idle', mood: 'cry'}, {...PICASSO, p: [2.3, 0, -0.5], pose: 'shrug', mood: 'sweat'}, {...DETECTIVE, p: [2.95, 0, -1.3], pose: 'point', mood: 'angry', flip: true}]; break;
    case 'trunk': actors = [{...VIN, p: [1.2, 0, -1.5], pose: 'idle', mood: 'smug'}]; g.trunk = easeOut(prog(tt, 0.4, 0.8)); break;
    case 'wall': actors = crowd(14, -3.4, 5, 'shock'); g.mona = 0; break;
    case 'florence': actors = [{...DEALER, p: [0.2, 0, -2.4], pose: 'idle', mood: 'shock'}, {...VIN, p: [1.2, 0, -0.6], pose: 'idle', mood: 'smug', flip: true}]; break;
    case 'arrest': actors = [{...VIN, p: [0, 0, -1.2], pose: 'cuffed', mood: 'shock'}, {...GUARD, badge: true, p: [-1.0, 0, -1.6], pose: 'point', mood: 'angry'}, {...GUARD, badge: true, p: [1.1, 0, -1.7], pose: 'idle', mood: 'angry', flip: true, seed: 4}]; break;
    case 'before': g.mona = 1; g.papers = S('before'); break;
    case 'end': actors = crowd(21, -3.2, 9, 'happy', 'phone'); g.mona = 1; g.glass = 1; g.blue = 1; g.glow = 0.15; break;
  }
  return {actors, g};
};

export const sceneFor = (tl: Timeline, id: string, t: number, g: Record<string, number>) => {
  switch (SET[id]) {
    case 'street': return <Street door={g.door ?? 0} />;
    case 'stairs': return <Backstairs frame={g.frame ?? 0} door={g.door ?? 0} />;
    case 'flat': return <Flat trunkOpen={g.trunk ?? 0} glow={g.glow ?? 0} />;
    case 'police': return <PoliceRoom />;
    case 'shop': return <Shop />;
    case 'today': return <Gallery mona glass glow={g.glow} blue />;
    default: return <>
      <Gallery mona={!!g.mona} monaP={[0, g.monaY ?? 2.0, g.monaZ ?? -5.85]} glass={!!g.glass} thumb={!!g.thumb} />
      {g.papers !== undefined && <Papers t={t} t0={g.papers} />}
    </>;
  }
};

export const curShot = (tl: Timeline, t: number) => { let i = 0; while (i + 1 < tl.shots.length && t >= tl.shots[i + 1].s) i++; return tl.shots[i].id; };

/** Thought bubble with a little camera (the guards' theory). */
export const Bubble: React.FC<{from: number; to: number}> = ({from, to}) => {
  const t = useCurrentFrame() / FPS; if (t < from || t >= to) return null;
  const s = easeOut(prog(t, from, 0.25));
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <g transform={`translate(560,560) scale(${s})`}>
      <circle cx={-170} cy={250} r={16} fill="white" stroke={DINK} strokeWidth={5} /><circle cx={-130} cy={200} r={26} fill="white" stroke={DINK} strokeWidth={5} />
      <ellipse cx={0} cy={0} rx={220} ry={150} fill="white" stroke={DINK} strokeWidth={6} />
      <rect x={-90} y={-50} width={180} height={110} rx={14} fill="#3a3f47" stroke={DINK} strokeWidth={5} /><circle cx={0} cy={6} r={36} fill="#9fc8ef" stroke={DINK} strokeWidth={6} /><rect x={-60} y={-74} width={50} height={26} fill="#3a3f47" stroke={DINK} strokeWidth={5} />
    </g>
  </svg>;
};

/** Cell bars in front of the camera (the jailed poet). */
export const CellBars: React.FC = () => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    {Array.from({length: 6}, (_, i) => <rect key={i} x={70 + i * 190} y={0} width={34} height={1920} fill="#3f454d" stroke={DINK} strokeWidth={5} />)}
    <rect x={0} y={1180} width={1080} height={40} fill="#3f454d" stroke={DINK} strokeWidth={5} />
  </svg>
);

/** Rubber-stamp text that slams in at an angle. */
export const Stamp: React.FC<{text: string; from: number; to?: number; y?: number; color?: string}> = ({text, from, to, y = 0.36, color = '#e0302a'}) => {
  const t = useCurrentFrame() / FPS; if (t < from || (to !== undefined && t >= to)) return null;
  const p = prog(t, from, 0.16); const s = 2.4 - 1.4 * easeOut(p);
  return <div style={{position: 'absolute', left: '50%', top: `${y * 100}%`, transform: `translate(-50%,-50%) rotate(-9deg) scale(${s})`, opacity: Math.min(1, p * 4)}}>
    <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 104, color, border: `12px solid ${color}`, borderRadius: 18, padding: '6px 30px', letterSpacing: 4, background: 'rgba(255,255,255,0.86)', whiteSpace: 'nowrap'}}>{text}</div>
  </div>;
};

/** Camera for time t, including the two set-ups inside the picasso shot. Returns the split time qT too. */
export const camFor = (tl: Timeline, t: number) => {
  const S = (id: string) => shotOf(tl, id).s;
  const id = curShot(tl, t);
  let cam = cameraAt(tl, camKeys, t);
  // the poet and Picasso stand far apart: two set-ups inside one shot (vertical frames are narrow)
  const qT = wordT(tl, 'questioned', S('picasso')) - 0.9;
  if (id === 'picasso') {
    const k = t < qT ? clamp((t - S('picasso')) / (qT - S('picasso'))) : clamp((t - qT) / 2.5);
    cam = t < qT ? {pos: [-2.6 + 0.3 * k, 1.5, 1.6 - 0.4 * k], look: [-2.6, 1.15, -1.6]} : {pos: [2.5 - 0.3 * k, 1.5, 2.6 - 0.4 * k], look: [2.55, 1.05, -0.8]};
  }
  return {id, cam, qT};
};

/** Every label, stamp and title on top of the picture (shared by all looks of this episode). */
export const MonaOverlays: React.FC<{tl: Timeline; qT: number; id: string; t: number}> = ({tl, qT, id, t}) => {
  const S = (k: string) => shotOf(tl, k).s;
  return (
    <>
      {id === 'picasso' && t < qT && <CellBars />}
      <Pill text="● PARIS · 1911" from={0.15} to={S('walkout')} y={0.2} color="#ffffff" size={46} />
      <Pill text="THE MONA LISA" from={S('walkout') + 0.1} to={S('vincenzo')} y={0.22} size={50} />
      <Pill text="VINCENZO PERUGGIA" from={S('vincenzo') + 0.15} to={S('glass')} y={0.22} color="#ffffff" size={50} />
      <Pill text="HE BUILT ITS GLASS CASE" from={wordT(tl, 'glass', S('glass')) - 0.1} to={S('monday')} y={0.22} size={46} />
      <Pill text="MONDAY · MUSEUM CLOSED" from={S('monday') + 0.2} to={S('smock')} y={0.22} color="#ffffff" size={46} />
      <Pill text="4 HOOKS" from={wordT(tl, 'four', S('lift')) - 0.05} to={S('stairs')} y={0.22} size={54} />
      <Pill text="A PLUMBER" from={wordT(tl, 'plumber', S('plumber')) - 0.05} to={S('gone')} y={0.22} color="#ffffff" size={54} />
      <BigText text="24 HOURS" sub="NOBODY NOTICED" from={wordT(tl, 'whole', S('gone')) - 0.05} to={S('guards')} y={0.25} size={130} />
      <Bubble from={S('guards') + 0.3} to={S('police')} />
      <Pill text="THE REPORT" from={wordT(tl, 'report', S('table')) - 0.1} to={S('under')} y={0.22} size={50} />
      <Pill text="HIS THUMBPRINT" from={S('thumb') + 0.2} to={S('nocheck')} y={0.22} color="#ffffff" size={50} />
      <Stamp text="NOBODY CHECKED" from={S('nocheck') + 0.05} to={S('picasso')} />
      <Pill text="A POET: JAILED" from={wordT(tl, 'poet', S('picasso')) - 0.1} to={qT} y={0.17} size={50} color="#ffffff" />
      <Pill text="PICASSO: QUESTIONED" from={qT + 0.05} to={S('trunk')} y={0.17} size={50} />
      <BigText text="2 YEARS" sub="IN A TRUNK" from={S('trunk') + 0.1} to={S('wall')} y={0.25} size={140} />
      <Pill text="FLORENCE · 1913" from={S('florence') + 0.1} to={S('arrest')} y={0.22} color="#ffffff" size={48} />
      <Stamp text="ARRESTED" from={wordT(tl, 'arrested', S('arrest')) - 0.05} to={S('before')} />
      <KineticTitle text="THE MOST FAMOUS PAINTING IN THE WORLD" from={wordT(tl, 'famous', S('end')) - 0.3} y={0.24} size={84} accent={['famous']} />
      <BrandBug from={S('end')} />
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const {id, cam, qT} = camFor(tl, t);
  const {actors, g} = stage(tl, id, t);
  const shake = id === 'arrest' && t - S('arrest') < 0.35 ? 0.04 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: '#87c3ef'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 1.6, 4]}}>
        <CameraRig pos={cam.pos} look={cam.look} t={t} fov={FOV} shake={shake} />
        <Lights sun={[6, 14, 10]} intensity={2.3} shadowSize={14} />
        {sceneFor(tl, id, t, g)}
        <Look env={1.0} exposure={1.05} bloom={0.3} ao={1.2} sat={0.2} />
      </ThreeCanvas>
      <Actors cam={{pos: cam.pos, look: cam.look, fov: FOV}} t={t} actors={actors} />
      <MonaOverlays tl={tl} qT={qT} id={id} t={t} />
    </AbsoluteFill>
  );
};

/** Small channel mark in the last shot. */
export const BrandBug: React.FC<{from: number}> = ({from}) => {
  const t = useCurrentFrame() / FPS; if (t < from) return null;
  const a = easeOut(prog(t, from + 0.4, 0.4));
  return <div style={{position: 'absolute', left: 0, right: 0, top: '86%', display: 'flex', justifyContent: 'center', opacity: a}}>
    <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#fff', background: '#22201f', padding: '10px 26px', borderRadius: 14, letterSpacing: 1.5}}>
      SOMEONE <span style={{color: '#ff4d3d'}}>RUINED</span> IT
    </div>
  </div>;
};

export const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.25}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.06, name: 'whoosh', vol: 0.22}));
  [S('walkout') + 0.1, S('vincenzo') + 0.15, wordT(tl, 'glass', S('glass')) - 0.1, S('monday') + 0.2, wordT(tl, 'four', S('lift')) - 0.05,
    wordT(tl, 'plumber', S('plumber')) - 0.05, wordT(tl, 'report', S('table')) - 0.1, S('thumb') + 0.2, wordT(tl, 'poet', S('picasso')) - 0.1,
    wordT(tl, 'picasso', S('picasso')) - 0.1, S('florence') + 0.1].forEach((at) => out.push({at, name: 'pop', vol: 0.4}));
  out.push({at: S('stairs') + 1.0, name: 'thud', vol: 0.55});
  for (let k = 0; k < 4; k++) out.push({at: S('locked') + 0.1 + k * 0.12, name: 'tick', vol: 0.35});
  out.push({at: S('plumber') + 1.2, name: 'ding', vol: 0.4});
  out.push({at: wordT(tl, 'whole', S('gone')) - 0.05, name: 'stamp', vol: 0.55});
  out.push({at: S('under') + 0.1, name: 'riser', vol: 0.3}, {at: S('under') + 0.9, name: 'ding', vol: 0.45});
  out.push({at: S('nocheck') + 0.05, name: 'stamp', vol: 0.7});
  out.push({at: S('trunk') + 0.4, name: 'thud', vol: 0.4}, {at: S('trunk') + 0.1, name: 'stamp', vol: 0.5});
  out.push({at: wordT(tl, 'arrested', S('arrest')) - 0.05, name: 'stamp', vol: 0.7}, {at: S('arrest'), name: 'impact', vol: 0.5});
  out.push({at: S('before') + 0.1, name: 'swoosh_up', vol: 0.4}, {at: S('end') - 0.8, name: 'riser', vol: 0.45}, {at: wordT(tl, 'famous', S('end')) - 0.3, name: 'impact', vol: 0.75});
  return out;
};

export const monalisa: EpisodeModule = {Visual, sfx, captionStyle: 'word', captionY: 0.72};
