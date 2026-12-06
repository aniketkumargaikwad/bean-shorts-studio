import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, V3, cameraAt, clamp, easeIn, easeInOut, easeOut, lerp, pop, prog, rng, shotOf} from '../engine/kit';
import {Bean3D, Box, CameraRig, Lights, Mountains, Trees} from '../engine/World';
import {Banner, BigText, Icon, Pill} from '../engine/Overlays';
import {KineticTitle, LightLeak, StarBurst} from '../engine/Motion';
import {Look, procTex} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

/* Story: a Ming city wall (Nanjing) -> why plain lime mortar fails -> sticky rice soup + lime
   -> amylopectin keeps the calcium carbonate crystals tiny -> Ming tombs/walls -> "a wall out of lunch". */

type Mode = 'wall' | 'lab' | 'micro' | 'kitchen' | 'tomb';
const modeAt = (tl: Timeline, t: number): Mode => {
  const S = (id: string) => shotOf(tl, id).s;
  if (t < S('stack')) return 'wall';
  if (t < S('crystals')) return 'lab';
  if (t < S('strange')) return 'micro';
  if (t < S('amylo')) return 'kitchen';
  if (t < S('term')) return 'micro';
  if (t < S('ming')) return 'lab';
  if (t < S('tomb')) return 'wall';
  if (t < S('today')) return 'tomb';
  return 'wall';
};

const camKeys: CamKey[] = [
  {shot: 'hook', pos: [13, 3.8, 14], look: [1.5, 4, 0], drift: [-2, 0.5, -3]},
  {shot: 'how', pos: [-2.5, 3.4, 7.5], look: [-5.5, 3.2, 0], drift: [-1, 0, -1.5]},
  {shot: 'stack', pos: [1.4, 2.0, 7.2], look: [0, 1.05, 0], drift: [-0.6, 0, -0.6], cut: true},
  {shot: 'push', pos: [0.6, 2.2, 8.6], look: [0.4, 1.0, 0], drift: [0, 0, 0.4]},
  {shot: 'mortar', pos: [0.9, 1.7, 4.8], look: [0, 0.65, 0], drift: [-0.4, 0, -0.4], cut: true},
  {shot: 'burn', pos: [1.2, 2.0, 5.8], look: [0, 1.0, 0], drift: [-0.8, 0, -0.6], cut: true},
  {shot: 'spread', pos: [1.4, 2.0, 7.2], look: [0, 1.05, 0], drift: [-0.8, 0, -0.5], cut: true},
  {shot: 'co2', pos: [-1.5, 2.2, 7.6], look: [0, 1.05, 0], drift: [1, 0, -0.4]},
  {shot: 'stone', pos: [1.2, 1.8, 6.4], look: [0, 1.0, 0], drift: [-0.6, 0, -0.4]},
  {shot: 'crystals', pos: [0.5, 2.4, 8.2], look: [0, 2.15, 0], drift: [-0.3, 0, -0.6], cut: true},
  {shot: 'rain', pos: [-0.5, 2.4, 7.8], look: [0, 2.1, 0], drift: [0.4, 0, -0.4]},
  {shot: 'strange', pos: [-0.6, 2.8, 9], look: [-0.85, 1.2, 0], drift: [0.4, 0, -1], cut: true},
  {shot: 'cook', pos: [0.9, 3.4, 5.6], look: [0, 1.0, 0], drift: [-0.4, 0, -0.6]},
  {shot: 'stir', pos: [1.6, 3.2, 9.4], look: [1.3, 0.9, 0], drift: [-0.3, 0, -0.8]},
  {shot: 'amylo', pos: [0, 2.0, 7.6], look: [0, 2.05, 0], drift: [0, 0, -0.8], cut: true},
  {shot: 'tiny', pos: [0.6, 2.4, 8.2], look: [0, 2.15, 0], drift: [-0.4, 0, -0.5]},
  {shot: 'tight', pos: [-0.6, 2.6, 7.8], look: [0, 2.15, 0], drift: [0.4, 0, -0.4]},
  {shot: 'term', pos: [1.4, 2.0, 7.2], look: [0, 1.05, 0], drift: [-1, 0, -0.6], cut: true},
  {shot: 'strong', pos: [-1.2, 2.0, 7.0], look: [0, 1.05, 0], drift: [0.8, 0, -0.4]},
  {shot: 'ming', pos: [-15, 7, 19], look: [0, 4, -2], drift: [4, 0, -3], cut: true},
  {shot: 'nanjing', pos: [10, 3.2, 11], look: [-3, 4, -1], drift: [-3, 0, -2]},
  {shot: 'tomb', pos: [2.3, 5, 20], look: [-0.2, 1.2, 0], drift: [-0.5, 0, -1.5], cut: true},
  {shot: 'dozer', pos: [5, 3, 13], look: [1.2, 1.2, 0], drift: [-1, 0, -1]},
  {shot: 'today', pos: [6.5, 2.8, 9.5], look: [3.5, 1.9, 0], drift: [-0.6, 0, -0.8], cut: true},
  {shot: 'end', pos: [11, 3.8, 12], look: [1.5, 3.8, 0], drift: [3, 1, 4], cut: true},
  {shot: 'lunch', pos: [15, 5, 17], look: [1.5, 4.2, 0], drift: [1, 0.5, 2]},
];

const hex = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();

/* ---------- brick wall texture (map + mortar mask for the glowing joints) ---------- */
const WALL_L = 80, WALL_H = 6, WALL_D = 5;
let _brick: {map: THREE.CanvasTexture; mask: THREE.CanvasTexture} | null = null;
const brickTex = () => {
  if (_brick) return _brick;
  const n = 512, rows = 8, rh = n / rows, bw = n / 2, mw = 8;
  const c = document.createElement('canvas'); c.width = c.height = n; const ctx = c.getContext('2d')!;
  const m = document.createElement('canvas'); m.width = m.height = n; const mx = m.getContext('2d')!;
  ctx.fillStyle = '#d6cfbf'; ctx.fillRect(0, 0, n, n);
  mx.fillStyle = '#fff'; mx.fillRect(0, 0, n, n);
  const R = rng(7);
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? bw / 2 : 0; const shades = [100 + R() * 40, 100 + R() * 40];
    for (let k = -1; k < 3; k++) {
      const g = shades[((k % 2) + 2) % 2]; const x = k * bw + off;
      ctx.fillStyle = `rgb(${g + 6},${g + 2},${g - 6})`; ctx.fillRect(x + mw / 2, r * rh + mw / 2, bw - mw, rh - mw);
      mx.fillStyle = '#000'; mx.fillRect(x + mw / 2, r * rh + mw / 2, bw - mw, rh - mw);
    }
  }
  const img = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < n * n; i++) { const v = (R() - 0.5) * 28; img.data[i * 4] += v; img.data[i * 4 + 1] += v; img.data[i * 4 + 2] += v; }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const mask = new THREE.CanvasTexture(m);
  [map, mask].forEach((tx) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(WALL_L / 2.4, WALL_H / 2.4); tx.anisotropy = 4; });
  _brick = {map, mask};
  return _brick;
};

/** Ming city wall: brick face at z = 0, top walkway at y = WALL_H, gate + gate pavilion at x = 0. */
const Wall: React.FC<{glow: number; z?: number}> = ({glow, z = 0}) => {
  const {map, mask} = brickTex();
  return (
    <group position={[0, 0, z]}>
      <Box p={[0, WALL_H / 2, -WALL_D / 2 - 0.02]} s={[WALL_L, WALL_H, WALL_D]} c="#8a857d" tex="stone" tile={3} />
      <mesh position={[0, WALL_H / 2, 0.005]} receiveShadow>
        <planeGeometry args={[WALL_L, WALL_H]} />
        <meshStandardMaterial map={map} roughness={0.9} emissive="#ffc83d" emissiveMap={mask} emissiveIntensity={glow} />
      </mesh>
      {Array.from({length: 40}, (_, i) => <Box key={i} p={[-39 + i * 2, WALL_H + 0.4, -0.3]} s={[1.1, 0.8, 0.6]} c="#7f7a72" tex="stone" />)}
      {/* gate */}
      <mesh position={[0, 1.5, 0.02]}><planeGeometry args={[2.4, 3]} /><meshStandardMaterial color="#211b17" roughness={1} /></mesh>
      <mesh position={[0, 3, 0.02]}><circleGeometry args={[1.2, 24, 0, Math.PI]} /><meshStandardMaterial color="#211b17" roughness={1} /></mesh>
      {/* gate pavilion */}
      <Box p={[0, WALL_H + 1, -2.5]} s={[6, 2, 3.4]} c="#a8322a" r={0.7} />
      {[-2.6, -1.3, 0, 1.3, 2.6].map((x) => <Box key={x} p={[x, WALL_H + 1, -0.78]} s={[0.22, 2, 0.22]} c="#7d1f1a" />)}
      <group position={[0, WALL_H + 2.7, -2.5]} scale={[1.45, 1, 0.85]}>
        <mesh rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[4.6, 1.6, 4]} /><meshStandardMaterial color="#3a3f45" roughness={0.6} flatShading /></mesh>
      </group>
    </group>
  );
};

/** Giant bowl of rice (the hook / payoff prop). Origin at the bowl's foot. */
const GRAINS = (() => {
  const R = rng(4); const out: {p: V3; ry: number; rz: number}[] = [];
  for (let k = 0; k < 110; k++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.9;
    out.push({p: [Math.cos(a) * rr, 0.95 + 0.45 * Math.sqrt(Math.max(0, 0.94 - rr * rr)), Math.sin(a) * rr], ry: R() * 6, rz: 1.2 + R() * 0.6});
  }
  return out;
})();
const RiceBowl: React.FC<{p: V3; s: number}> = ({p, s}) => (s < 0.001 ? null : (
  <group position={p} scale={s}>
    <mesh position={[0, 1, 0]} castShadow><sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#f4f1ea" side={THREE.DoubleSide} roughness={0.25} /></mesh>
    <mesh position={[0, 1, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1, 0.045, 8, 48]} /><meshStandardMaterial color="#2f5fb8" roughness={0.3} /></mesh>
    <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.915, 0.035, 8, 48]} /><meshStandardMaterial color="#2f5fb8" roughness={0.3} /></mesh>
    <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.45, 0.42, 0.12, 32]} /><meshStandardMaterial color="#e9e5dc" /></mesh>
    <mesh position={[0, 0.95, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.97, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#fbfaf5" roughness={0.6} /></mesh>
    {GRAINS.map((g, k) => <mesh key={k} position={g.p} rotation={[0, g.ry, g.rz]}><capsuleGeometry args={[0.035, 0.08, 4, 8]} /><meshStandardMaterial color="#ffffff" roughness={0.5} /></mesh>)}
  </group>
));

/* ---------- lab: bricks + mortar ---------- */
const BH = 0.36, BD = 0.58;
const ROWS = [
  [{x: -0.62, w: 1.2}, {x: 0.62, w: 1.2}],
  [{x: -0.93, w: 0.58}, {x: 0, w: 1.2}, {x: 0.93, w: 0.58}],
  [{x: -0.62, w: 1.2}, {x: 0.62, w: 1.2}],
  [{x: -0.93, w: 0.58}, {x: 0, w: 1.2}, {x: 0.93, w: 0.58}],
];
const Bricks: React.FC<{gap: number; rowS: number[]; rowDy?: number[]; mortar?: number[]; mortarC?: string; mortarGlow?: number; top?: {dx: number; dy: number; rz: number}}> = ({gap, rowS, rowDy = [0, 0, 0, 0], mortar = [0, 0, 0], mortarC = '#f4f1ea', mortarGlow = 0, top}) => (
  <group>
    {ROWS.map((row, r) => {
      const y = BH / 2 + r * (BH + gap) + rowDy[r];
      const s = rowS[r]; if (s < 0.001) return null;
      const tp = r === 3 && top ? top : {dx: 0, dy: 0, rz: 0};
      return (
        <group key={r} position={[tp.dx, y + tp.dy, 0]} rotation={[0, 0, tp.rz]}>
          {row.map((b, k) => <group key={k} position={[b.x, 0, 0]} scale={s}><Box p={[0, 0, 0]} s={[b.w - 0.03, BH, BD]} c="#9c9488" tex="stone" tile={1} /></group>)}
        </group>
      );
    })}
    {gap > 0 && mortar.map((g, k) => (g > 0.001 ? <Box key={'m' + k} p={[0, (k + 1) * (BH + gap) - gap / 2, 0]} s={[2.44 * g, gap, BD - 0.02]} c={mortarC} r={0.95} e="#ffc83d" ei={mortarGlow} /> : null))}
  </group>
);

const Fire: React.FC<{p: V3; t: number; s?: number}> = ({p, t, s = 1}) => (
  <group position={p} scale={s}>
    {[0, 1].map((k) => <mesh key={'l' + k} position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, k * 1.4 + 0.4]}><cylinderGeometry args={[0.07, 0.07, 0.9, 8]} /><meshStandardMaterial color="#5a3a22" roughness={1} /></mesh>)}
    {Array.from({length: 8}, (_, k) => {
      const a = (k / 8) * Math.PI * 2; const h = 0.55 + 0.25 * Math.sin(t * 14 + k * 2.1); const rr = k === 7 ? 0 : 0.3;
      return <mesh key={k} position={[Math.cos(a) * rr, h / 2 + 0.05, Math.sin(a) * rr]}><coneGeometry args={[k === 7 ? 0.22 : 0.14, k === 7 ? h * 1.3 : h, 8]} /><meshStandardMaterial color={k % 2 ? '#ff8a1f' : '#ffc83d'} emissive={k % 2 ? '#ff6a00' : '#ffb300'} emissiveIntensity={1.4} /></mesh>;
    })}
  </group>
);

const Drops: React.FC<{t: number; t0: number; xs: number[]; y0: number; y1: number; bounce?: boolean; z?: number; r?: number}> = ({t, t0, xs, y0, y1, bounce, z = 0.4, r = 0.07}) => (
  <>
    {xs.map((x, i) => {
      const u = (t - t0 - i * 0.17) / 0.9; if (u < 0) return null;
      const fr = u % 1; let y: number, xx = x, o = 1;
      if (!bounce) { y = lerp(y0, y1, fr * fr); o = 1 - fr ** 4; }
      else if (fr < 0.6) y = lerp(y0, y1, (fr / 0.6) ** 2);
      else { const b = (fr - 0.6) / 0.4; y = y1 + 0.5 * Math.sin(b * Math.PI); xx = x + (i % 2 ? 1 : -1) * 0.6 * b; o = 1 - b; }
      return <mesh key={i} position={[xx, y, z]} scale={[1, 1.3, 1]}><sphereGeometry args={[r, 14, 10]} /><meshStandardMaterial color="#4fb4ff" emissive="#4fb4ff" emissiveIntensity={0.5} transparent opacity={0.9 * o} /></mesh>;
    })}
  </>
);

const Puffs: React.FC<{t: number; t0: number; p: V3; n?: number; c?: string; size?: number}> = ({t, t0, p, n = 5, c = '#ffffff', size = 0.17}) => (
  <>
    {Array.from({length: n}, (_, k) => {
      const u = ((t - t0) * 0.6 + k / n) % 1; if (t < t0) return null;
      return <mesh key={k} position={[p[0] + Math.sin(k * 2.3 + u * 3) * 0.25, p[1] + u * 1.4, p[2]]}><sphereGeometry args={[size * (0.6 + u), 12, 10]} /><meshStandardMaterial color={c} transparent opacity={0.22 * (1 - u)} depthWrite={false} /></mesh>;
    })}
  </>
);

/** A cylinder between two points. */
const Link: React.FC<{a: V3; b: V3; r: number; c: string; e?: number; o?: number}> = ({a, b, r, c, e = 0, o = 1}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}><cylinderGeometry args={[r, r, len, 10]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} transparent={o < 1} opacity={o} /></mesh>;
};

/* ---------- micro view: calcium carbonate crystals ---------- */
const BIGC = (() => {
  const R = rng(21); const out: {x: number; y: number; w: number; h: number; d: number; rz: number; ry: number}[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    out.push({x: -0.975 + c * 0.65 + (R() - 0.5) * 0.14, y: 0.825 + r * 0.65 + (R() - 0.5) * 0.14, w: 0.36 + R() * 0.2, h: 0.32 + R() * 0.22, d: 0.3 + R() * 0.25, rz: (R() - 0.5) * 0.9, ry: (R() - 0.5) * 0.6});
  }
  return out;
})();
const CRUMBLE = [1, 2, 3, 6];
const GAPX = [-0.65, 0, 0.65, -0.33, 0.33];

const MOL = (() => {
  const nodes: V3[] = []; const edges: [number, number][] = [];
  const chain = (start: V3, dir: V3, n: number, parent: number) => {
    let prev = parent; let p = start; const ids: number[] = [];
    for (let i = 0; i < n; i++) {
      p = [p[0] + dir[0], p[1] + dir[1] + 0.06 * Math.sin(nodes.length * 1.7), p[2] + dir[2]];
      nodes.push(p); const id = nodes.length - 1;
      if (prev >= 0) edges.push([prev, id]);
      prev = id; ids.push(id);
    }
    return ids;
  };
  const main = chain([-1.6, -0.9, 0], [0.3, 0.04, 0], 10, -1);
  const b1 = chain(nodes[main[2]], [0.1, 0.28, 0.05], 5, main[2]);
  const b2 = chain(nodes[main[6]], [-0.08, 0.28, -0.05], 6, main[6]);
  chain(nodes[b1[2]], [0.28, 0.12, 0], 3, b1[2]);
  chain(nodes[b2[3]], [-0.28, 0.1, 0.05], 3, b2[3]);
  chain(nodes[b2[1]], [0.28, 0.14, 0], 3, b2[1]);
  chain(nodes[main[8]], [0.05, 0.3, 0], 3, main[8]);
  return {nodes, edges};
})();

/* ---------- kitchen + tomb props ---------- */
const Pot: React.FC<{soup: string; tilt: number}> = ({soup, tilt}) => (
  <group position={[1.0, 0.45, 0]} rotation={[0, 0, -tilt]}>
    <group position={[-1.0, 0, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow><cylinderGeometry args={[1.0, 0.7, 0.9, 32, 1, true]} /><meshStandardMaterial color="#2d2f33" metalness={0.6} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7, 32]} /><meshStandardMaterial color="#2d2f33" metalness={0.6} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.0, 0.05, 8, 40]} /><meshStandardMaterial color="#1f2124" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, 0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.95, 32]} /><meshStandardMaterial color={soup} roughness={0.35} /></mesh>
    </group>
  </group>
);

const Dozer: React.FC<{x: number}> = ({x}) => (
  <group position={[x, 0, 0.7]} scale={1.3}>
    {[-0.55, 0.55].map((z) => <Box key={z} p={[0, 0.25, z]} s={[1.9, 0.5, 0.35]} c="#2b2b2e" r={0.9} />)}
    <Box p={[0.1, 0.75, 0]} s={[1.5, 0.6, 1.1]} c="#f2b51e" m={0.3} r={0.5} tex="metal" />
    <Box p={[0.35, 1.4, 0]} s={[0.8, 0.7, 0.95]} c="#f2b51e" m={0.3} r={0.5} />
    <Box p={[0.35, 1.47, 0.48]} s={[0.6, 0.38, 0.03]} c="#33414f" m={0.5} r={0.2} />
    <Box p={[-0.05, 1.47, 0]} s={[0.03, 0.38, 0.75]} c="#33414f" m={0.5} r={0.2} />
    {[-0.45, 0.45].map((z) => <Box key={'a' + z} p={[-0.75, 0.55, z]} s={[0.6, 0.12, 0.1]} c="#555a60" m={0.5} />)}
    <Box p={[-1.1, 0.5, 0]} s={[0.14, 0.8, 1.6]} c="#8a8f96" m={0.5} r={0.4} tex="metal" />
    <mesh position={[0.6, 1.25, -0.3]}><cylinderGeometry args={[0.05, 0.05, 0.5, 8]} /><meshStandardMaterial color="#222" /></mesh>
  </group>
);

const Tomb: React.FC = () => (
  <group position={[-2, 0, 0]}>
    <mesh position={[0, 0.4, 0]} castShadow receiveShadow><cylinderGeometry args={[2.4, 2.5, 0.8, 40]} /><meshStandardMaterial color="#a39d92" map={procTex('stone', 4, 1)} roughness={0.85} /></mesh>
    <mesh position={[0, 0.8, 0]} scale={[1, 0.7, 1]} castShadow><sphereGeometry args={[2.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6fae4f" map={procTex('grass', 3, 2)} roughness={1} /></mesh>
    <Box p={[0, 0.75, 2.55]} s={[0.8, 1.5, 0.22]} c="#8f897f" tex="stone" tile={1} />
  </group>
);

const Ground: React.FC<{mode: Mode}> = ({mode}) => (
  <group>
    <Box p={[0, -0.1, -20]} s={[220, 0.2, 220]} c={mode === 'kitchen' ? '#9a8158' : '#7cb457'} r={1} tex={mode === 'kitchen' ? 'soil' : 'grass'} tile={4} />
    <Trees n={40} xr={60} z0={-12} z1={-45} avoid={mode === 'tomb' ? 6 : 0} />
    <Mountains z={-140} />
  </group>
);

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const f = Math.round(t * FPS);
  const S = (id: string) => shotOf(tl, id).s;
  const W = (w: string, after = 0) => wordT(tl, w, after);
  const cam = cameraAt(tl, camKeys, t);
  const inShot = (a: string, b?: string) => t >= S(a) && t < (b ? S(b) : 1e9);
  const mode = modeAt(tl, t);
  let shake = 0;

  /* ---- wall ---- */
  let wallGlow = 0, bowlS = 0;
  if (mode === 'wall') {
    if (t < S('stack')) { wallGlow = clamp((t - 0.3) / 0.4) * (0.55 + 0.35 * Math.sin(t * 7)); bowlS = 1.5 * pop(f, 0.6); }
    if (t >= S('end')) { wallGlow = 0.5 + 0.3 * Math.sin(t * 7); bowlS = 1.5 + (t >= S('lunch') ? 0.35 * easeOut(prog(t, S('lunch'), 0.5)) : 0); }
  }

  /* ---- lab ---- */
  let rowS = [1, 1, 1, 1], rowDy = [0, 0, 0, 0], gap = 0, mortar = [0, 0, 0], mortarC = '#f4f1ea', mortarGlow = 0, showBricks = false;
  let top: {dx: number; dy: number; rz: number} | undefined;
  if (inShot('stack', 'mortar')) {
    showBricks = true;
    rowDy = [0, 1, 2, 3].map((r) => { const st = S('stack') + 0.1 + r * 0.22; return t < st ? 99 : 1.6 * (1 - easeIn(prog(t, st, 0.25))); });
    rowS = rowDy.map((d) => (d > 50 ? 0 : 1));
    if (t >= S('push')) {
      const tt = t - (S('push') + 0.35);
      if (tt > 0) {
        const dx = 2.4 * easeOut(clamp(tt / 0.5)); const fall = Math.max(0, tt - 0.25);
        top = {dx, dy: Math.max(-(3 * BH) - 0.05, -4.9 * fall * fall * 1.5), rz: -1.1 * clamp(tt / 0.6)};
        if (tt > 0.55 && tt < 0.8) shake = 0.06;
      }
    }
  }
  if (inShot('spread', 'crystals') || inShot('term', 'ming')) {
    showBricks = true; gap = 0.09;
    if (inShot('spread', 'co2')) {
      const s0 = S('spread');
      rowS = [0, 1, 2, 3].map((r) => pop(f, s0 + 0.05 + r * 0.38));
      mortar = [0, 1, 2].map((k) => easeOut(prog(t, s0 + 0.22 + k * 0.38, 0.2)));
    } else mortar = [1, 1, 1];
    if (inShot('stone', 'crystals')) mortarC = hex('#f4f1ea', '#b3a998', prog(t, S('stone') + 0.2, 1.2));
    if (t >= S('term')) { mortarC = '#ffd978'; mortarGlow = 0.9 + 0.4 * Math.sin(t * 8); }
  }
  const showBucket = inShot('mortar', 'burn');
  const burn = inShot('burn', 'spread');
  const slaked = burn && t >= W('slaked', S('burn')) - 0.05;
  const wetT = W('water', S('burn'));
  const co2 = inShot('co2', 'stone');

  /* ---- micro ---- */
  const big = inShot('crystals', 'strange');
  const crumbleT = W('crumbles', S('rain'));
  const mol = inShot('amylo', 'tiny');
  const small = inShot('tiny', 'term');

  /* ---- kitchen ---- */
  const cookT = S('cook');
  const soupC = t < cookT + 0.9 ? '#bcdcea' : hex('#bcdcea', '#f1e8d2', prog(t, cookT + 0.9, 0.6));
  const tilt = inShot('stir') ? 0.45 * easeOut(prog(t, S('stir') + 0.05, 0.4)) : 0;
  const pour = inShot('stir') && t > S('stir') + 0.35;
  const tubC = hex('#f4f4f0', '#efe3c0', prog(t, S('stir') + 0.5, 0.8));

  /* ---- tomb ---- */
  const tc = S('tomb') + 1.25;
  let dozerX = 8;
  if (mode === 'tomb') {
    if (t < tc) dozerX = lerp(8, 1.85, easeIn(prog(t, S('tomb') + 0.15, 1.1)));
    else { const u = ((t - tc) / 0.8) % 1; dozerX = 1.85 + 0.7 * Math.sin(Math.PI * u); if (u < 0.12) shake = 0.1; }
  }

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={42} />
      <Lights sun={[12, 30, 18]} intensity={2.5} shadowSize={24} />
      {(mode === 'wall' || mode === 'tomb' || mode === 'kitchen') && <fog attach="fog" args={['#dfeaf2', 45, 150]} />}

      {mode === 'wall' && <>
        <Ground mode={mode} />
        <Wall glow={wallGlow} />
        <RiceBowl p={[4.6, 0, 4.6]} s={bowlS} />
        {t >= S('today') && t < S('end') && <>
          <Bean3D p={[3.0, 0, 1.4]} s={1.3} body="#2f6fd6" hat="cap" t={t} wave rotY={-0.5} />
          <mesh position={[4.3, 0.3, 1.4]}><cylinderGeometry args={[0.35, 0.3, 0.6, 20]} /><meshStandardMaterial color="#7b8088" metalness={0.5} roughness={0.4} /></mesh>
          <mesh position={[4.3, 0.61, 1.4]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.33, 20]} /><meshStandardMaterial color="#efe3c0" emissive="#ffc83d" emissiveIntensity={0.3} /></mesh>
          <mesh position={[2.4, 2.0, 0.02]}><planeGeometry args={[1.2, 0.08]} /><meshBasicMaterial color="#ffd86b" transparent opacity={clamp((t - S('today') - 0.5) / 0.6)} /></mesh>
          <mesh position={[2.4, 2.3, 0.02]}><planeGeometry args={[1.2, 0.08]} /><meshBasicMaterial color="#ffd86b" transparent opacity={clamp((t - S('today') - 1.0) / 0.6)} /></mesh>
        </>}
      </>}

      {mode === 'lab' && <>
        <Box p={[0, -0.2, 3]} s={[14, 0.4, 13]} c="#9a6a3a" tex="wood" r={0.7} />
        <Box p={[0, 4.5, -3.6]} s={[18, 10, 0.2]} c="#dccfb8" tex="concrete" r={0.95} />
        {showBricks && <Bricks gap={gap} rowS={rowS} rowDy={rowDy} mortar={mortar} mortarC={mortarC} mortarGlow={mortarGlow} top={top} />}
        {showBucket && <group scale={pop(f, S('mortar'))}>
          <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.6, 0.48, 0.8, 32]} /><meshStandardMaterial color="#7b8088" metalness={0.5} roughness={0.4} /></mesh>
          <mesh position={[0, 0.8, 0]} scale={[1, 0.35, 1]}><sphereGeometry args={[0.57, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f4f1ea" roughness={0.9} /></mesh>
        </group>}
        {burn && <>
          {!slaked && <mesh position={[0, 0.75, 0]} castShadow scale={pop(f, S('burn'))}><icosahedronGeometry args={[0.65, 0]} /><meshStandardMaterial color="#c9c1b2" roughness={0.9} flatShading map={procTex('stone', 1, 1)} /></mesh>}
          {!slaked && t < wetT && <Fire p={[0, 0, 0.1]} t={t} s={1.5} />}
          {!slaked && t >= wetT && <Drops t={t} t0={wetT - 0.1} xs={[-0.25, 0.15, 0.35, -0.05]} y0={3.2} y1={1.35} bounce z={0.2} />}
          {!slaked && t >= wetT && <Puffs t={t} t0={wetT + 0.2} p={[0, 1.2, 0]} />}
          {slaked && <mesh position={[0, 0, 0]} scale={[1, 0.6 * pop(f, W('slaked', S('burn')) - 0.05), 1]}><sphereGeometry args={[0.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f7f5ef" roughness={1} /></mesh>}
          {slaked && <Puffs t={t} t0={W('slaked', S('burn'))} p={[0, 0.6, 0]} n={4} />}
        </>}
        {co2 && Array.from({length: 9}, (_, i) => {
          const R = rng(40 + i); const sx = (R() < 0.5 ? -1 : 1) * (1.8 + R() * 1.2), sy = 0.3 + R() * 2.4;
          const ty = (1 + (i % 3)) * (BH + 0.09) - 0.045; const tx = (R() - 0.5) * 1.8;
          const u = clamp((t - S('co2') - 0.1 - i * 0.12) / 1.2); const e = easeInOut(u);
          const p: V3 = [lerp(sx, tx, e), lerp(sy, ty, e), lerp(1.6, 0.32, e)]; const o = 1 - u ** 6; const rz = t * 2 + i;
          if (u <= 0 || o < 0.02) return null;
          return <group key={i} position={p} rotation={[0, 0, rz]}>
            <mesh><sphereGeometry args={[0.085, 14, 10]} /><meshStandardMaterial color="#2a2a2e" transparent opacity={o} /></mesh>
            {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.15, 0, 0]}><sphereGeometry args={[0.075, 14, 10]} /><meshStandardMaterial color="#e3402f" transparent opacity={o} /></mesh>)}
          </group>;
        })}
        {inShot('strong', 'ming') && <Drops t={t} t0={S('strong') + 0.3} xs={[-0.8, -0.2, 0.4, 0.9]} y0={3.4} y1={1.72} bounce z={0} r={0.08} />}
      </>}

      {mode === 'micro' && <>
        {big && BIGC.map((c, i) => {
          let y = c.y, rz = c.rz, o = 1;
          if (CRUMBLE.includes(i) && t > crumbleT + i * 0.06) { const tt = t - crumbleT - i * 0.06; y -= 4.9 * tt * tt; rz += tt * 3; o = clamp(1 - tt / 0.9); }
          if (o <= 0) return null;
          const s = pop(f, S('crystals') + 0.05 + i * 0.04);
          return <group key={i} position={[c.x, y, 0]} rotation={[0, c.ry, rz]} scale={s}><Box p={[0, 0, 0]} s={[c.w, c.h, c.d]} c="#eef3f7" m={0.1} r={0.25} e="#bfe3ff" ei={0.12} o={o < 1 ? Math.max(0.51, o) : 1} /></group>;
        })}
        {big && t >= S('rain') && <Drops t={t} t0={S('rain') + 0.05} xs={GAPX} y0={3.8} y1={-0.2} z={0.35} r={0.08} />}
        {mol && <group position={[0, 1.75, 0]} rotation={[0.1, 0.35 * Math.sin((t - S('amylo')) * 1.2), 0]}>
          {MOL.edges.map(([a, b], k) => (pop(f, S('amylo') + 0.1 + b * 0.035) > 0.5 ? <Link key={k} a={MOL.nodes[a]} b={MOL.nodes[b]} r={0.035} c="#ffd86b" e={0.4} /> : null))}
          {MOL.nodes.map((n, k) => { const s = pop(f, S('amylo') + 0.1 + k * 0.035); return s > 0.001 ? <mesh key={k} position={n} scale={s}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#ffc83d" emissive="#ffb300" emissiveIntensity={0.6} roughness={0.3} /></mesh> : null; })}
        </group>}
        {small && Array.from({length: 144}, (_, i) => {
          const r = Math.floor(i / 12), c = i % 12; const s = pop(f, S('tiny') + 0.15 + (r + c) * 0.025);
          return s > 0.001 ? <group key={i} position={[-1.3 + 0.1083 + c * 0.2167, 0.5 + 0.1083 + r * 0.2167, 0]} scale={s}><Box p={[0, 0, 0]} s={[0.19, 0.19, 0.19]} c="#eef3f7" m={0.1} r={0.25} e="#bfe3ff" ei={0.12} /></group> : null;
        })}
        {small && Array.from({length: 11}, (_, k) => {
          const o = 0.85 * clamp((t - S('tiny') - 0.8 - k * 0.04) / 0.3);
          return <React.Fragment key={k}>
            <mesh position={[0, 0.5 + (k + 1) * 0.2167, 0.1]}><planeGeometry args={[2.6, 0.025]} /><meshBasicMaterial color="#ffc83d" transparent opacity={o} /></mesh>
            <mesh position={[-1.3 + (k + 1) * 0.2167, 1.8, 0.1]}><planeGeometry args={[0.025, 2.6]} /><meshBasicMaterial color="#ffc83d" transparent opacity={o} /></mesh>
          </React.Fragment>;
        })}
        {small && t >= S('tight') && <Drops t={t} t0={S('tight') + 0.1} xs={[-0.9, -0.3, 0.3, 0.9]} y0={4.0} y1={3.22} bounce z={0} r={0.08} />}
      </>}

      {mode === 'kitchen' && <>
        <Ground mode={mode} />
        <Wall glow={0} z={-16} />
        {Array.from({length: 8}, (_, k) => { const a = (k / 8) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 0.95, 0.18, Math.sin(a) * 0.95]} castShadow><icosahedronGeometry args={[0.24, 0]} /><meshStandardMaterial color="#8d877d" flatShading roughness={1} /></mesh>; })}
        <Fire p={[0, 0, 0]} t={t} s={1.4} />
        <Pot soup={soupC} tilt={tilt} />
        <Bean3D p={[-1.9, 0, 0.5]} s={1.15} body="#b5523b" rotY={0.7} t={t} wave={t >= cookT} />
        {inShot('cook', 'stir') && Array.from({length: 26}, (_, k) => {
          const st = cookT + 0.15 + k * 0.035; const u = clamp((t - st) / 0.45); if (t < st || u >= 1) return null;
          const R = rng(90 + k); const x = (R() - 0.5) * 1.2, z = (R() - 0.5) * 1.0;
          return <mesh key={k} position={[x, lerp(3.6, 1.25, u * u), z]} rotation={[R() * 3, R() * 3, R() * 3]}><capsuleGeometry args={[0.06, 0.14, 4, 8]} /><meshStandardMaterial color="#ffffff" roughness={0.5} /></mesh>;
        })}
        {t >= S('stir') && <group position={[2.7, 0, 0.4]}>
          <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.95, 0.85, 0.6, 32]} /><meshStandardMaterial color="#8a5a32" map={procTex('wood', 2, 1)} roughness={0.8} /></mesh>
          <mesh position={[0, 0.605, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.88, 32]} /><meshStandardMaterial color={tubC} roughness={0.9} /></mesh>
          {(() => { const w = (t - S('stir')) * 5; return <mesh position={[Math.cos(w) * 0.35, 0.95, Math.sin(w) * 0.35]} rotation={[Math.sin(w) * 0.3, 0, Math.cos(w) * 0.3]}><cylinderGeometry args={[0.04, 0.04, 1.1, 8]} /><meshStandardMaterial color="#7a5230" /></mesh>; })()}
        </group>}
        {pour && <Link a={[1.45, 1.25, 0.1]} b={[2.55, 0.62, 0.4]} r={0.09} c="#f1e8d2" />}
      </>}

      {mode === 'tomb' && <>
        <Ground mode={mode} />
        <Tomb />
        <Dozer x={dozerX} />
        {t >= tc && <Puffs t={t} t0={tc} p={[0.4, 0.3, 0.7]} n={5} c="#b59a74" size={0.3} />}
      </>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const W = (w: string, after = 0) => wordT(tl, w, after);
  const mode = modeAt(tl, t);
  const bg = mode === 'micro' ? 'radial-gradient(circle at 50% 45%, #35527c, #121a2b)' : mode === 'lab' ? 'linear-gradient(#e9dcc6, #c9b190)' : 'linear-gradient(#8fc6f0, #f4ead8)';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: bg}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [13, 3.8, 14]}}>
        <Scene tl={tl} t={t} />
        <Look exposure={1.05} />
      </ThreeCanvas>
      <Banner text="This wall is held together with RICE" to={S('stack')} color="#E3262B" />
      <BigText text="600 YEARS" sub="NANJING, CHINA" from={S('how') + 0.05} to={S('stack')} y={0.3} size={130} />
      <Pill text="NO MORTAR" from={S('stack') + 0.2} to={S('push')} y={0.3} />
      <Icon kind="cross" from={S('push') + 0.9} to={S('mortar')} x={0.5} y={0.3} size={180} />
      <Pill text="MORTAR" from={S('mortar') + 0.05} to={S('burn')} y={0.3} />
      <Pill text="LIMESTONE + FIRE" from={S('burn') + 0.1} to={W('water', S('burn')) - 0.05} y={0.3} color="#ff9a4a" />
      <Pill text="+ WATER" from={W('water', S('burn')) - 0.05} to={W('slaked', S('burn')) - 0.05} y={0.3} color="#8fd0ff" />
      <Pill text="SLAKED LIME" from={W('slaked', S('burn')) - 0.05} to={S('co2')} y={0.3} />
      <Pill text="CARBON DIOXIDE" from={W('carbon', S('co2')) - 0.05} to={S('stone')} y={0.3} color="#e6e9ee" />
      <Pill text="BACK INTO STONE" from={S('stone') + 0.1} to={S('crystals')} y={0.3} />
      <Pill text="BIG, MESSY CRYSTALS" from={S('crystals') + 0.2} to={W('gaps', S('crystals')) - 0.05} y={0.3} size={50} />
      <Pill text="GAPS" from={W('gaps', S('crystals')) - 0.05} to={S('rain')} y={0.3} color="#ff6b6b" />
      <Pill text="WATER GETS IN" from={S('rain') + 0.05} to={W('crumbles', S('rain')) - 0.05} y={0.3} color="#8fd0ff" />
      <Icon kind="cross" from={W('crumbles', S('rain')) - 0.05} to={S('strange') - 0.2} x={0.5} y={0.3} size={170} label="CRUMBLES" />
      <LightLeak at={S('strange') - 0.35} dur={0.9} />
      <BigText text="1,500 YEARS AGO" from={S('strange') + 0.1} to={S('cook')} y={0.27} size={110} />
      <Pill text="STICKY RICE SOUP" from={W('soup', S('cook')) - 0.05} to={S('stir')} y={0.3} />
      <Pill text="+ LIME" from={W('lime', S('stir')) - 0.05} to={S('amylo')} y={0.3} />
      <Pill text="STARCH" from={S('amylo') + 0.2} to={W('amylopectin', S('amylo')) - 0.05} y={0.3} />
      <Pill text="AMYLOPECTIN" from={W('amylopectin', S('amylo')) - 0.05} to={S('tiny')} y={0.3} />
      <StarBurst at={W('amylopectin', S('amylo'))} y={0.3} r={360} n={10} />
      <Pill text="TINY CRYSTALS" from={W('tiny', S('tiny')) - 0.05} to={S('tight')} y={0.3} />
      <Pill text="NO GAPS" from={W('gaps', S('tight')) - 0.05} to={S('term')} y={0.3} color="#7be08f" />
      <KineticTitle text="STICKY RICE MORTAR" accent={['sticky', 'rice', 'चिपचिपे', 'चावल']} from={S('term')} to={S('strong')} y={0.29} size={100} />
      <StarBurst at={S('term') + 0.3} y={0.29} r={400} n={12} />
      <Pill text="STRONGER" from={S('strong') + 0.05} to={W('water', S('strong')) - 0.1} y={0.3} />
      <Pill text="KEEPS WATER OUT" from={W('water', S('strong')) - 0.1} to={S('ming')} y={0.3} color="#8fd0ff" />
      <BigText text="MING DYNASTY" sub="1368–1644" from={S('ming') + 0.05} to={S('nanjing')} y={0.27} size={110} />
      <Pill text="NANJING CITY WALL" from={S('nanjing') + 0.05} to={S('tomb')} y={0.3} />
      <Pill text="MING TOMB" from={S('tomb') + 0.1} to={S('dozer')} y={0.3} />
      <Pill text="TOMB 1 : BULLDOZER 0" from={S('dozer') + 0.1} to={S('today')} y={0.3} size={48} color="#ff8a6a" />
      <Pill text="STILL USED TODAY" from={S('today') + 0.1} to={S('end')} y={0.3} />
      <KineticTitle text="CONGRATULATIONS" from={S('end')} to={S('lunch')} y={0.29} size={96} mode="pop" />
      <KineticTitle text="A WALL MADE OF LUNCH" accent={['lunch', 'लंच']} from={S('lunch')} y={0.29} size={100} />
      <StarBurst at={S('lunch') + 0.4} y={0.3} r={420} n={12} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const W = (w: string, after = 0) => wordT(tl, w, after);
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.35}, {at: 0.6, name: 'pop', vol: 0.5}, {at: 0.65, name: 'ding', vol: 0.35}, {at: S('how') + 0.05, name: 'stamp', vol: 0.55}];
  tl.shots.slice(2).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  for (let r = 0; r < 4; r++) out.push({at: S('stack') + 0.35 + r * 0.22, name: 'thud', vol: 0.4});
  out.push({at: S('stack') + 0.2, name: 'pop', vol: 0.4});
  out.push({at: S('push') + 0.35, name: 'whoosh', vol: 0.55}, {at: S('push') + 0.9, name: 'thud', vol: 0.7}, {at: S('push') + 0.9, name: 'stamp', vol: 0.5});
  out.push({at: S('mortar') + 0.05, name: 'pop', vol: 0.45}, {at: S('burn') + 0.1, name: 'pop', vol: 0.4});
  for (let k = 0; k < 4; k++) out.push({at: W('water', S('burn')) + 0.4 + k * 0.17, name: 'blip', vol: 0.3});
  out.push({at: W('slaked', S('burn')) - 0.05, name: 'pop', vol: 0.5});
  for (let r = 0; r < 4; r++) out.push({at: S('spread') + 0.05 + r * 0.38, name: 'pop', vol: 0.35});
  out.push({at: W('carbon', S('co2')) - 0.05, name: 'blip', vol: 0.4}, {at: S('stone') + 0.1, name: 'ding', vol: 0.45});
  for (let i = 0; i < 16; i += 2) out.push({at: S('crystals') + 0.05 + i * 0.04, name: 'tick', vol: 0.28});
  out.push({at: W('gaps', S('crystals')) - 0.05, name: 'stamp', vol: 0.5});
  for (let k = 0; k < 5; k++) out.push({at: S('rain') + 0.6 + k * 0.17, name: 'blip', vol: 0.28});
  out.push({at: W('crumbles', S('rain')) - 0.05, name: 'thud', vol: 0.6}, {at: W('crumbles', S('rain')) + 0.2, name: 'stamp', vol: 0.45});
  out.push({at: S('strange') - 0.35, name: 'riser', vol: 0.35}, {at: S('strange') + 0.1, name: 'impact', vol: 0.6});
  for (let k = 0; k < 10; k++) out.push({at: S('cook') + 0.15 + k * 0.09, name: 'tick', vol: 0.25});
  out.push({at: W('soup', S('cook')) - 0.05, name: 'pop', vol: 0.45}, {at: S('stir') + 0.35, name: 'whoosh', vol: 0.45}, {at: W('lime', S('stir')) - 0.05, name: 'pop', vol: 0.45});
  for (let k = 0; k < 8; k++) out.push({at: S('amylo') + 0.1 + k * 0.15, name: 'blip', vol: 0.22});
  out.push({at: W('amylopectin', S('amylo')) - 0.05, name: 'ding', vol: 0.5});
  for (let k = 0; k < 12; k++) out.push({at: S('tiny') + 0.15 + k * 0.05, name: 'tick', vol: 0.22});
  out.push({at: W('tiny', S('tiny')) - 0.05, name: 'pop', vol: 0.4}, {at: W('gaps', S('tight')) - 0.05, name: 'ding', vol: 0.45});
  out.push({at: S('term'), name: 'impact', vol: 0.65}, {at: S('term') + 0.3, name: 'ding', vol: 0.4});
  out.push({at: S('strong') + 0.05, name: 'pop', vol: 0.45}, {at: W('water', S('strong')) - 0.1, name: 'pop', vol: 0.4});
  out.push({at: S('ming') + 0.05, name: 'stamp', vol: 0.55}, {at: S('nanjing') + 0.05, name: 'pop', vol: 0.45});
  out.push({at: S('tomb') + 0.1, name: 'pop', vol: 0.4}, {at: S('tomb') + 0.2, name: 'riser', vol: 0.3});
  const tc = S('tomb') + 1.25;
  for (let k = 0; tc + k * 0.8 < S('today'); k++) out.push({at: tc + k * 0.8, name: k === 0 ? 'impact' : 'thud', vol: k === 0 ? 0.7 : 0.55});
  out.push({at: S('dozer') + 0.1, name: 'stamp', vol: 0.5});
  out.push({at: S('today') + 0.1, name: 'pop', vol: 0.45}, {at: S('end'), name: 'riser', vol: 0.4}, {at: S('lunch'), name: 'impact', vol: 0.7}, {at: S('lunch') + 0.4, name: 'ding', vol: 0.5});
  return out;
};

export const greatwallrice: EpisodeModule = {Visual, sfx};
