/* Someone Ruined It #2: why every airplane toilet still has an ashtray (Varig 820, 1973 -> FAA AD 74-08-09,
   14 CFR 25.853). Toon look (reference video 3). Camera rule (user feedback 2026-12-11): move only when the
   story moves - most shots hold with a slow sideways drift; a single snap on "someone ruined it". */
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {FPS, Sfx, Timeline, V3, clamp, easeIn, easeOut, lerp, prog, rng, shotOf} from '../engine/kit';
import {Box, CameraRig, Lights} from '../engine/World';
import {Floor} from '../engine/Sets';
import {Look} from '../engine/Look';
import {CelCtx, CutWipe, Doll, TMesh, sphereGeo} from '../engine/Cel';
import {Track, camAt, snapIn, topDown, track, wipeCuts} from '../engine/CamTrack';
import {BigText, Pill} from '../engine/Overlays';
import {FONT} from '../engine/Captions';
import {wordT} from '../engine/words';
import type {EpisodeModule} from '../engine/Episode';
import {Stamp} from './monalisa';

/* ---------- textures ---------- */
const _tx = new Map<string, THREE.CanvasTexture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = _tx.get(key);
  if (!t) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; _tx.set(key, t); }
  return t;
};
const noSmoke = () => tex('nosmoke', 256, 320, (g) => {
  g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#222'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 308);
  g.fillStyle = '#222'; g.fillRect(58, 112, 120, 22); g.fillStyle = '#e06a2c'; g.fillRect(178, 112, 22, 22);
  g.strokeStyle = '#d0302a'; g.lineWidth = 16; g.beginPath(); g.arc(128, 123, 84, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(68, 63); g.lineTo(188, 183); g.stroke();
  g.fillStyle = '#222'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('NO SMOKING', 128, 250); g.font = 'bold 22px sans-serif'; g.fillText('IN LAVATORY', 128, 282);
});
const lavSign = () => tex('lav', 256, 96, (g) => { g.fillStyle = '#2b3a33'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#7dff9a'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('VACANT', 128, 62); });
const directive = () => tex('ad', 512, 680, (g) => {
  g.fillStyle = '#f3efe2'; g.fillRect(0, 0, 512, 680); g.fillStyle = '#1b1b1b'; g.textAlign = 'center';
  g.font = 'bold 26px serif'; g.fillText('FEDERAL AVIATION ADMINISTRATION', 256, 60); g.fillRect(40, 76, 432, 3);
  g.font = 'bold 34px serif'; g.fillText('AIRWORTHINESS DIRECTIVE', 256, 130); g.font = 'bold 30px serif'; g.fillText('AD 74-08-09', 256, 172);
  g.textAlign = 'left'; g.font = '24px serif';
  ['1. No smoking in the lavatory.', '   Placard on every lavatory door.', '', '2. Never put a cigarette in the', '   lavatory waste bin.', '', '3. An ASHTRAY on or near', '   EVERY lavatory door.'].forEach((l, i) => g.fillText(l, 50, 240 + i * 38));
  for (let i = 0; i < 4; i++) { g.fillStyle = '#b9b2a0'; g.fillRect(50, 570 + i * 22, 412 - i * 50, 8); }
});
const fieldTex = () => tex('onions', 256, 256, (g) => { g.fillStyle = '#6f8a3a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#86a24a'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 14, 256); g.fillStyle = '#5a4630'; for (let x = 20; x < 256; x += 32) g.fillRect(x, 0, 6, 256); });

/* ---------- props ---------- */
/** Little stainless flip-lid ashtray on the door (front faces +z). */
const stubGeo = () => _stub ?? (_stub = new THREE.CylinderGeometry(0.007, 0.007, 0.05, 8));
let _stub: THREE.BufferGeometry | null = null;
const Ashtray: React.FC<{p: V3; stub?: number}> = ({p, stub = 0}) => (
  <group position={p}>
    <Box p={[0, 0, 0]} s={[0.16, 0.09, 0.05]} c="#c9ced6" m={0.6} r={0.3} />
    <Box p={[0, 0.02, 0.027]} s={[0.12, 0.018, 0.005]} c="#2c2f35" />
    {stub > 0 && <TMesh geometry={stubGeo()} color="#f2efe6" p={[0.03, 0.05, 0.03]} rot={[0, 0, 1.2]} ink={0.002} />}
  </group>
);

/** 1970s jet, fuselage along x. */
const Jet: React.FC<{p: V3; rotY?: number; rotZ?: number; livery?: string}> = ({p, rotY = 0, rotZ = 0, livery = '#2f5fb0'}) => {
  const fus = useMemo(() => new THREE.CylinderGeometry(1.9, 1.9, 30, 28, 1).rotateZ(Math.PI / 2), []);
  const nose = useMemo(() => new THREE.SphereGeometry(1.9, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(1.6, 1, 1), []);
  const eng = useMemo(() => new THREE.CylinderGeometry(0.55, 0.45, 3, 18, 1).rotateZ(Math.PI / 2), []);
  return (
    <group position={p} rotation={[0, rotY, rotZ]}>
      <TMesh geometry={fus} color="#f1f1ee" />
      <TMesh geometry={nose} color="#f1f1ee" p={[15, 0, 0]} />
      <TMesh geometry={nose} color="#f1f1ee" p={[-15, 0.2, 0]} rot={[0, Math.PI, 0]} scale={[1.4, 0.8, 0.8]} />
      <Box p={[0, -0.3, 1.92]} s={[34, 0.35, 0.02]} c={livery} />
      <Box p={[0, -0.3, -1.92]} s={[34, 0.35, 0.02]} c={livery} />
      {Array.from({length: 26}, (_, i) => <Box key={i} p={[-12 + i * 1.0, 0.45, 1.88]} s={[0.32, 0.4, 0.06]} c="#2a3346" />)}
      <Box p={[-1, -0.9, 0]} s={[4.2, 0.35, 26]} c="#e6e6e2" rot={[0, 0.35, 0]} />
      <Box p={[-14.5, 3.2, 0]} s={[3.4, 4.8, 0.3]} c={livery} rot={[0, 0, 0.35]} />
      <Box p={[-15, 0.8, 0]} s={[2.6, 0.25, 9]} c="#e6e6e2" />
      {[-7, -3.2, 3.2, 7].map((z) => <TMesh key={z} geometry={eng} color="#d8d8d4" p={[0.6, -1.9, z]} />)}
    </group>
  );
};

/** Grey smoke puffs that grow over time k (0..1) from a source. */
const Smoke: React.FC<{src: V3; k: number; t: number; spread?: number; n?: number; dark?: boolean; size?: number}> = ({src, k, t, spread = 2.5, n = 26, dark, size = 1}) => {
  const r = rng(5);
  return <group>{Array.from({length: n}, (_, i) => {
    const d = r(), a = r() * 6.28, h = r();
    const kk = clamp(k * 1.6 - d * 0.6);
    if (kk <= 0) return null;
    const p: V3 = [src[0] + Math.cos(a) * spread * kk * d + Math.sin(t + i) * 0.1, src[1] + h * 1.2 * kk + 0.2, src[2] + Math.sin(a) * spread * kk * d];
    return <TMesh key={i} geometry={sphereGeo()} color={dark ? '#4a4a52' : '#8f9098'} p={p} scale={(0.25 + 0.55 * kk * (0.5 + h)) * size} o={0.55} ink={0} shadow={false} />;
  })}</group>;
};

/* ---------- sets ---------- */
const Gate: React.FC = () => (
  <group>
    <Floor w={160} d={160} c="#a7a8a3" kind="concrete" tile={4} p={[0, 0, -20]} />
    {Array.from({length: 10}, (_, i) => <Box key={i} p={[-60 + i * 12, 0.02, 6]} s={[6, 0.02, 0.25]} c="#f2c230" shadow={false} />)}
    <Box p={[0, 6, -30]} s={[120, 12, 6]} c="#d8dde3" />
    {Array.from({length: 16}, (_, i) => <Box key={i} p={[-56 + i * 7.5, 6.5, -26.9]} s={[6.2, 7, 0.1]} c="#5b7fa6" />)}
    <Jet p={[2, 3.4, -10]} />
    {/* jet bridge */}
    <Box p={[9, 4.6, -17]} s={[2.6, 2.6, 10]} c="#c9ced6" />
    <Box p={[9, 2, -14]} s={[0.4, 4, 0.4]} c="#6e7a80" />
  </group>
);

/** Aisle-side view of the lavatory door: folding door, VACANT light, NO SMOKING placard, ashtray. */
const LavDoor: React.FC<{stub?: number}> = ({stub = 0}) => (
  <group>
    <Floor w={8} d={10} c="#6c5a4a" kind="wood" tile={0.6} p={[0, 0, 0]} />
    <Box p={[0, 1.2, -1.1]} s={[4, 2.4, 0.2]} c="#e9e3d6" />
    <Box p={[0.3, 1.0, -0.98]} s={[0.78, 1.95, 0.06]} c="#dcd5c4" />
    <Box p={[0.3, 1.0, -0.94]} s={[0.04, 1.9, 0.02]} c="#b9b2a2" />
    <mesh position={[0.3, 2.12, -0.95]}><planeGeometry args={[0.3, 0.11]} /><meshBasicMaterial map={lavSign()} /></mesh>
    <mesh position={[-0.42, 1.38, -0.99]}><planeGeometry args={[0.26, 0.33]} /><meshBasicMaterial map={noSmoke()} toneMapped={false} /></mesh>
    <Ashtray p={[-0.42, 1.08, -0.97]} stub={stub} />
    <pointLight position={[0.3, 2.2, 1.5]} intensity={7} distance={6} color="#fff4e0" />
    <Box p={[-1.6, 0.5, 0.4]} s={[0.9, 1.0, 0.9]} c="#c76a2a" />
  </group>
);

/** Inside the lavatory: counter with the waste-bin flap, sink, mirror, a pile of paper towels. */
const LavInside: React.FC<{t: number; t0: number; glow: number; open?: boolean}> = ({t, t0, glow, open}) => {
  const cig = useMemo(() => new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), []);
  const k = clamp((t - t0 - 0.6) / 0.9);
  const cp: V3 = [lerp(-0.4, 0.05, k), lerp(1.6, 0.62, easeIn(k)) + Math.sin(k * Math.PI) * 0.25, lerp(0.4, -0.15, k)];
  const r = rng(3);
  return (
    <group>
      <Floor w={3} d={3} c="#8a8478" kind="concrete" tile={0.4} />
      <Box p={[0, 1.2, -0.6]} s={[1.6, 2.4, 0.1]} c="#e7e1d2" />
      <Box p={[-0.8, 1.2, 0]} s={[0.1, 2.4, 1.4]} c="#e2dccc" />
      {!open ? <Box p={[0, 0.45, -0.32]} s={[1.2, 0.9, 0.5]} c="#c9c2b0" /> : <>
        <Box p={[0, 0.45, -0.55]} s={[1.2, 0.9, 0.04]} c="#b3ab98" /><Box p={[-0.58, 0.45, -0.32]} s={[0.04, 0.9, 0.5]} c="#b3ab98" /><Box p={[0.58, 0.45, -0.32]} s={[0.04, 0.9, 0.5]} c="#b3ab98" />
        <Box p={[0.05, 0.48, -0.25]} s={[0.42, 0.3, 0.36]} c="#7d8088" o={0.999} />
      </>}
      <Box p={[0, 0.94, -0.32]} s={[1.24, 0.06, 0.54]} c="#d6d0c0" />
      <Box p={[0.3, 0.96, -0.32]} s={[0.36, 0.04, 0.3]} c="#9aa3ad" m={0.6} />
      <Box p={[0, 1.6, -0.54]} s={[1.0, 0.7, 0.02]} c="#a9c4d6" m={0.7} r={0.1} />
      {/* bin flap and the bin seen through it */}
      <group position={[0.05, 0.73, -0.06]} rotation={[open ? -1.3 : -1.3 * clamp((t - t0 - 0.9) / 0.4) * (t - t0 < 2.2 ? 1 : 0), 0, 0]}><Box p={[0, -0.11, 0]} s={[0.36, 0.22, 0.02]} c="#9da2a8" m={0.5} /></group>
      {Array.from({length: 16}, (_, i) => <TMesh key={i} geometry={sphereGeo()} color="#f7f6f1" p={[0.05 + (r() - 0.5) * 0.3, 0.64 + r() * 0.1, -0.12 - r() * 0.2]} scale={0.045 + r() * 0.03} ink={0.002} />)}
      {glow > 0 && <pointLight position={[0.05, 0.72, -0.18]} intensity={0.9 * glow} distance={0.7} color="#ff7a2a" />}
      {glow > 0 && [0, 1, 2].map((i) => <TMesh key={i} geometry={sphereGeo()} color="#ff7a2a" emissive="#ff4a10" ei={0.5 * glow} p={[0.02 + i * 0.03, 0.7, -0.2 + i * 0.02]} scale={0.012 + 0.008 * glow * (1 + Math.sin(t * 9 + i))} ink={0} shadow={false} />)}
      {glow > 0.3 && <Smoke src={[0.05, 0.72, -0.2]} k={(glow - 0.3) * 0.8} t={t} spread={0.12} n={8} size={0.18} />}
      {k > 0 && k < 1 && <group position={cp} rotation={[t * 9, 0, t * 6]}><TMesh geometry={cig} color="#f2efe6" ink={0.002} /><TMesh geometry={sphereGeo()} color="#ff5a1a" emissive="#ff3a00" ei={3} p={[0, 0.04, 0]} scale={0.01} ink={0} /></group>}
    </group>
  );
};

/** 1970s cabin looking aft down the aisle toward the lavatory. */
const Cabin: React.FC<{t: number; smoke: number; mood: 'calm' | 'smoke'}> = ({t, smoke, mood}) => {
  const r = rng(11);
  const pax = useMemo(() => Array.from({length: 14}, (_, i) => ({row: Math.floor(i / 2), side: i % 2 ? 1 : -1, hair: (['side', 'curly', 'bun', 'messy', 'bowler'] as const)[i % 5],
    shirt: ['#c76a2a', '#8a5a3a', '#d9b44a', '#6a8a4a', '#b8463c', '#5a6f9a', '#a8784a'][i % 7], hc: ['#3a2a20', '#7a3b1f', '#1d1d1d', '#c9852f'][i % 4]})), []);
  return (
    <group>
      <Floor w={4} d={26} c="#7a4a2e" kind="wood" tile={0.5} p={[0, 0, -10]} />
      <Box p={[-1.9, 1.2, -10]} s={[0.1, 2.4, 26]} c="#efe7d4" />
      <Box p={[1.9, 1.2, -10]} s={[0.1, 2.4, 26]} c="#efe7d4" />
      <Box p={[0, 2.4, -10]} s={[3.8, 0.1, 26]} c="#f3ecdc" />
      {[-1, 1].map((sx) => <Box key={sx} p={[sx * 1.45, 2.05, -10]} s={[0.8, 0.35, 26]} c="#e3d8c0" />)}
      {Array.from({length: 12}, (_, i) => [-1, 1].map((sx) => <Box key={i + 'w' + sx} p={[sx * 1.84, 1.35, -1 - i * 1.6]} s={[0.04, 0.3, 0.22]} c="#a8c8e0" />))}
      {Array.from({length: 7}, (_, row) => [-1, 1].map((sx) => <group key={row + 's' + sx}>
        <Box p={[sx * 1.15, 0.45, -1.5 - row * 1.6]} s={[1.1, 0.22, 0.6]} c="#b8572e" />
        <Box p={[sx * 1.15, 0.95, -1.85 - row * 1.6]} s={[1.1, 0.95, 0.15]} c="#b8572e" />
      </group>))}
      {pax.map((q, i) => <Doll key={i} p={[q.side * 1.25, 0, -1.4 - q.row * 1.6]} rotY={0} t={t} pose="sit" hair={q.hair} hairColor={q.hc} shirt={q.shirt} seed={i}
        mood={mood === 'smoke' ? (i % 3 ? 'shock' : 'sweat') : (i % 4 ? 'neutral' : 'happy')} s={0.92} />)}
      {/* lavatory door at the end of the aisle */}
      <Box p={[0, 1.2, -21]} s={[3.8, 2.4, 0.2]} c="#e2dccc" />
      <Box p={[0, 1.0, -20.88]} s={[0.78, 1.95, 0.06]} c="#d5cebd" />
      {smoke > 0 && <Smoke src={[0, 1.2, -20]} k={smoke} t={t} spread={2.2} n={34} />}
      {smoke > 0 && <Smoke src={[0, 1.6, -14]} k={clamp(smoke - 0.3)} t={t} spread={1.6} n={24} />}
      <pointLight position={[0, 2.2, -5]} intensity={8} distance={14} color="#fff0d2" />
    </group>
  );
};

/** The onion field near Orly: the jet sliding to a stop, smoke from the back. */
const Field: React.FC<{t: number; t0: number; dusk?: boolean}> = ({t, t0, dusk}) => {
  const k = easeOut(clamp((t - t0) / 2.6));
  const f = fieldTex(); f.wrapS = f.wrapT = THREE.RepeatWrapping; f.repeat.set(30, 30);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[600, 600]} /><meshToonMaterial map={f} gradientMap={undefined} /></mesh>
      <Jet p={[lerp(-26, 0, k), 1.6, 0]} rotZ={0.02} livery="#2f5fb0" />
      <Smoke src={[-12 + lerp(-26, 0, k), 2.5, 0]} k={clamp((t - t0) / 3)} t={t} spread={6} n={30} dark />
      {Array.from({length: 8}, (_, i) => <Box key={i} p={[-60 + i * 18, 4, -80]} s={[10, 8, 6]} c="#c9b89a" />)}
    </group>
  );
};

const Office: React.FC = () => (
  <group>
    <Floor w={10} d={10} c="#7d7466" kind="wood" tile={0.8} />
    <Box p={[0, 2, -2.5]} s={[8, 4, 0.2]} c="#9fb3ad" />
    <Box p={[0, 0.75, -0.6]} s={[2.4, 0.08, 1.1]} c="#6b4a30" />
    {[-1.05, 1.05].map((x) => <Box key={x} p={[x, 0.37, -0.6]} s={[0.12, 0.74, 1.0]} c="#5a3e28" />)}
    <mesh position={[0.1, 0.8, -0.5]} rotation={[-Math.PI / 2, 0, 0.08]}><planeGeometry args={[0.55, 0.73]} /><meshBasicMaterial map={directive()} /></mesh>
    <Box p={[-0.7, 0.84, -0.7]} s={[0.4, 0.1, 0.3]} c="#efe8d6" />
    <Box p={[1.8, 1.0, -2.3]} s={[1.2, 2.0, 0.4]} c="#6e7a80" />
    <Box p={[-2.2, 2.6, -2.38]} s={[1.4, 0.9, 0.04]} c="#3f5a3a" />
    <pointLight position={[0.3, 2.4, 0.4]} intensity={6} distance={6} color="#fff2d8" />
  </group>
);

/* ---------- shot list ---------- */
const SET: Record<string, 'gate' | 'door' | 'inside' | 'cabin' | 'field' | 'office'> = {
  hook: 'gate', gate: 'gate', door: 'door', sign: 'door', joke: 'door', ruined: 'door', descent: 'cabin', bin: 'inside', paper: 'inside', smoke: 'cabin',
  field: 'field', toll: 'field', regs: 'office', law: 'office', anyway: 'door', safe: 'door', end: 'cabin',
};
const BG: Record<string, string> = {gate: '#9fd0f0', door: '#cfc8b8', inside: '#bdb6a4', cabin: '#d9cdb4', field: '#b8d4e6', toll: '#e8b48a', office: '#b9c7c2'};
/** Slow sideways drift: the camera breathes without zooming. */
const hold = (pos: V3, look: V3, dx = 0.25): Track[string] => [{u: 0, pos: [pos[0] - dx / 2, pos[1], pos[2]], look}, {u: 1, pos: [pos[0] + dx / 2, pos[1], pos[2]], look: [look[0] + dx / 4, look[1], look[2]]}];
const TRACK: Track = {
  hook: track([-26, 7, 30], [-14, 6.5, 26], [2, 3.5, -10]),                         // establishing: the jet at the gate
  gate: hold([16, 1.8, 2], [8, 1.6, -6], 0.4),                                        // mechanic with the clipboard
  door: [{u: 0, pos: [-0.42, 1.1, -0.62], look: [-0.42, 1.12, -0.97]}, {u: 0.7, pos: [0.1, 1.35, 2.4], look: [0, 1.2, -1]}, {u: 1, pos: [0.15, 1.35, 2.5], look: [0, 1.2, -1]}], // reveal from the ashtray
  sign: hold([-0.3, 1.25, 0.25], [-0.42, 1.22, -0.98], 0.08),
  joke: hold([1.2, 1.5, 2.6], [0, 1.2, -0.8], 0.3),
  ruined: snapIn([0.3, 1.35, 1.6], [-0.42, 1.24, -0.98], [-0.4, 1.25, -0.25], 0.25),   // the one snap
  descent: track([0, 1.5, 2.5], [0, 1.5, -2.5], [0, 1.2, -21]),                       // walking down the aisle
  bin: hold([1.1, 1.5, 1.5], [0.05, 0.8, -0.3], 0.15),
  paper: [{u: 0, pos: [0.35, 1.25, 0.55], look: [0.05, 0.66, -0.22]}, {u: 1, pos: [0.3, 1.2, 0.48], look: [0.05, 0.66, -0.22]}],
  smoke: hold([0, 1.6, 1.5], [0, 1.2, -18], 0.3),
  field: track([24, 4.5, 30], [16, 4, 24], [-4, 2, 0], [0, 2, 0]),                                 // follows the slide
  toll: hold([30, 7, 40], [0, 3, 0], 1.2),
  regs: hold([1.6, 1.5, 2.2], [0, 1.1, -0.8], 0.3),
  law: topDown([0.1, 0.8, -0.5], 1.05, 0.95),
  anyway: hold([1.4, 1.4, 3.2], [0, 1.1, -0.9], 0.3),
  safe: hold([-0.3, 1.25, -0.45], [-0.42, 1.12, -0.98], 0.05),
  end: track([0, 1.5, 2.6], [0, 1.6, 4.2], [0, 1.2, -21]),                              // pull back down the aisle
};
const WIPES = ['door', 'descent', 'bin', 'field', 'regs', 'anyway', 'end'];

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (k: string) => shotOf(tl, k).s;
  const c = camAt(tl, TRACK, t, 38);
  const id = c.id; const tt = t - S(id);
  const set = SET[id];
  const glow = id === 'paper' ? clamp(tt / 1.6) : id === 'bin' ? clamp((tt - 2.2) / 1.5) : 0;
  const smoke = id === 'smoke' ? clamp(tt / 2.8) : 0;
  const shake = id === 'smoke' ? 0.015 : id === 'field' && tt < 2.6 ? 0.04 * (1 - tt / 2.6) : 0;
  const dolls = (() => {
    switch (id) {
      case 'gate': return <Doll p={[9, 0, -3]} rotY={0.5} t={t} pose="idle" mood="worried" hair="cap" hairColor="#e0742a" shirt="#f2a23a" hold="paper" />;
      case 'joke': return <Doll p={[0.9, 0, -0.1]} rotY={-0.6} t={t} pose="point" mood="sly" hair="side" shirt="#5a8ac8" tie="#b8322f" />;
      case 'anyway': return <Doll p={[lerp(1.6, 0.6, clamp(tt / 1.6)), 0, -0.2]} rotY={-1.2} t={t} pose="tiptoe" mood="sly" hair="messy" shirt="#7a5a9a" />;
      case 'regs': return <><Doll p={[0, 0, -1.35]} t={t} pose="write" mood="bored" hair="bowler" glasses mustache shirt="#5a4a3a" />
        <Doll p={[1.3, 0, -0.9]} rotY={-0.7} t={t} pose="point" mood="angry" hair="side" glasses shirt="#3f5a7a" tie="#2a2a2a" /></>;
      default: return null;
    }
  })();
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 38, position: [0, 1.6, 4]}}>
        <CameraRig pos={c.pos} look={c.look} t={t} fov={c.fov} shake={shake} />
        <color attach="background" args={[BG[id] ?? BG[set]]} />
        {set === 'field' && <fog attach="fog" args={[BG[id] ?? BG[set], 70, 300]} />}
        <Lights sun={[8, 14, 10]} intensity={id === 'toll' ? 1.6 : set === 'inside' ? 1.4 : 2.4} shadowSize={set === 'gate' || set === 'field' ? 40 : 10} />
        <CelCtx.Provider value>
          {set === 'gate' && <Gate />}
          {set === 'door' && <LavDoor stub={id === 'safe' ? 1 : 0} />}
          {set === 'inside' && <LavInside t={t} t0={S('bin')} glow={glow} open={id === 'paper'} />}
          {set === 'cabin' && <Cabin t={t} smoke={smoke} mood={id === 'smoke' ? 'smoke' : 'calm'} />}
          {set === 'field' && <Field t={t} t0={S('field')} dusk={id === 'toll'} />}
          {set === 'office' && <Office />}
        </CelCtx.Provider>
        {dolls}
        {id === 'safe' && <Smoke src={[-0.39, 1.14, -0.94]} k={0.3 + 0.1 * Math.sin(t * 2)} t={t} spread={0.04} n={6} size={0.06} />}
        <CutWipe t={t} cuts={wipeCuts(tl, WIPES)} color="#2b2a33" />
        <Look env={0.9} exposure={set === 'inside' ? 0.82 : 1.06} bloom={set === 'inside' ? 0.2 : 0.32} ao={0.45} sat={0.12} vignette={0.42} />
      </ThreeCanvas>
      {/* soft red alarm wash while the smoke spreads */}
      {id === 'smoke' && <AbsoluteFill style={{background: '#ff3a2a', opacity: 0.08 + 0.06 * Math.sin(t * 8), mixBlendMode: 'multiply'}} />}
      <Pill text="NO GO: ASHTRAY MISSING" from={S('gate') + 0.6} to={S('door')} y={0.2} color="#ffffff" size={44} />
      <Pill text="NO SMOKING" from={wordT(tl, 'sign', S('sign')) - 0.1} to={wordT(tl, 'ashtray', S('sign')) - 0.05} y={0.2} size={48} color="#ffffff" />
      <Pill text="+ AN ASHTRAY" from={wordT(tl, 'ashtray', S('sign')) - 0.05} to={S('joke')} y={0.2} size={48} />
      <Stamp text="THE LAW" from={wordT(tl, 'law', S('joke')) - 0.05} to={S('ruined')} y={0.3} color="#1f6f3a" />
      <Pill text="JULY 1973 · RIO → PARIS" from={S('descent') + 0.2} to={S('bin')} y={0.18} color="#ffffff" size={46} />
      <Pill text="WASTE BIN" from={wordT(tl, 'bin', S('bin')) - 0.1} to={S('paper')} y={0.2} size={48} />
      <Pill text="5 KM SHORT OF ORLY" from={S('field') + 1.2} to={S('toll')} y={0.2} color="#ffffff" size={46} />
      <BigText text="11 / 134" sub="SURVIVED" from={S('toll') + 0.3} to={S('regs')} y={0.26} size={130} color="#ffffff" />
      <Pill text="FAA · AD 74-08-09" from={S('law') + 0.3} to={S('anyway')} y={0.16} color="#ffffff" size={44} />
      <Stamp text="REQUIRED" from={wordT(tl, 'ashtray', S('law')) - 0.05} to={S('anyway')} y={0.62} />
      <EndMark from={S('end') + 0.6} />
    </AbsoluteFill>
  );
};

const EndMark: React.FC<{from: number}> = ({from}) => {
  const t = useCurrentFrame() / FPS; if (t < from) return null;
  const a = easeOut(prog(t, from, 0.5));
  return <div style={{position: 'absolute', left: 0, right: 0, top: '84%', display: 'flex', justifyContent: 'center', opacity: a}}>
    <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#fff', background: '#22201f', padding: '10px 26px', borderRadius: 14, letterSpacing: 1.5}}>
      SOMEONE <span style={{color: '#ff4d3d'}}>RUINED</span> IT
    </div>
  </div>;
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.2}];
  ['door', 'descent', 'bin', 'field', 'regs', 'anyway', 'end'].forEach((k) => out.push({at: S(k) - 0.08, name: 'whoosh', vol: 0.18}));
  out.push({at: S('gate') + 0.6, name: 'pop', vol: 0.35}, {at: wordT(tl, 'law', S('joke')) - 0.05, name: 'stamp', vol: 0.55});
  out.push({at: S('ruined') + 0.3, name: 'impact', vol: 0.45});
  out.push({at: S('bin') + 1.4, name: 'swoosh_up', vol: 0.25}, {at: S('paper') + 0.2, name: 'riser', vol: 0.35});
  out.push({at: S('field') + 0.1, name: 'thud', vol: 0.7}, {at: S('field') + 0.6, name: 'thud', vol: 0.5});
  out.push({at: wordT(tl, 'ashtray', S('law')) - 0.05, name: 'stamp', vol: 0.6}, {at: S('end') + 0.5, name: 'ding', vol: 0.35});
  return out;
};

export const ashtray: EpisodeModule = {Visual, sfx, captionStyle: 'quiet', captionY: 0.6};
