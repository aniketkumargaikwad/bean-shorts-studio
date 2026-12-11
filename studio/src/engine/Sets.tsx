/* Stylized 3D set kit for doodle-cast episodes (bright, saturated, soft shadows): rooms, doors, frames,
   furniture and procedurally painted canvases. Pair with <Look /> and doodle Actors (engine/Doodle.tsx). */
import React, {useContext, useMemo} from 'react';
import {CelCtx, toonGrad} from './CelCore';
import * as THREE from 'three';
import {V3} from './kit';
import {Box} from './World';
import {procTex} from './Look';

/* ---------- painted canvases (drawn in code, no downloads) ---------- */
const _paint = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = _paint.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; _paint.set(key, t);
  }
  return t;
};

/** Our own doodle take on the Mona Lisa (a 1503 public-domain subject, redrawn in the channel's style). */
export const monaTex = () => canvasTex('mona', 300, 440, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 440); sky.addColorStop(0, '#8fae8a'); sky.addColorStop(0.45, '#5f7d5c'); sky.addColorStop(1, '#3b3a24');
  g.fillStyle = sky; g.fillRect(0, 0, 300, 440);
  g.fillStyle = '#6f8f80'; g.beginPath(); g.moveTo(0, 170); g.bezierCurveTo(60, 120, 110, 190, 150, 150); g.bezierCurveTo(200, 110, 250, 170, 300, 140); g.lineTo(300, 240); g.lineTo(0, 240); g.fill();
  g.strokeStyle = '#b48a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 230); g.bezierCurveTo(40, 200, 70, 230, 90, 210); g.stroke();
  g.fillStyle = '#2a2116'; g.beginPath(); g.ellipse(150, 330, 120, 150, 0, Math.PI, 0); g.lineTo(300, 440); g.lineTo(0, 440); g.fill(); // dress
  g.fillStyle = '#1d1712'; g.beginPath(); g.ellipse(150, 140, 62, 84, 0, 0, Math.PI * 2); g.fill(); // hair
  g.fillStyle = '#e2b77c'; g.beginPath(); g.ellipse(150, 150, 46, 60, 0, 0, Math.PI * 2); g.fill(); // face
  g.fillStyle = '#e2b77c'; g.beginPath(); g.moveTo(110, 250); g.quadraticCurveTo(150, 236, 190, 250); g.lineTo(184, 290); g.lineTo(116, 290); g.fill(); // chest
  g.fillStyle = '#d9ab6d'; g.beginPath(); g.ellipse(125, 395, 46, 20, -0.2, 0, Math.PI * 2); g.ellipse(180, 400, 46, 20, 0.15, 0, Math.PI * 2); g.fill(); // hands
  g.strokeStyle = '#2a2116'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 142); g.lineTo(140, 142); g.moveTo(160, 142); g.lineTo(172, 142); g.stroke();
  g.beginPath(); g.moveTo(136, 180); g.quadraticCurveTo(150, 188, 166, 178); g.stroke(); // the smile
  g.globalAlpha = 0.25; g.fillStyle = '#c8a050'; g.fillRect(0, 0, 300, 440); g.globalAlpha = 1;
});

/** A generic landscape / portrait for the other frames on the wall. */
export const artTex = (seed: number) => canvasTex('art' + seed, 240, 180, (g) => {
  const pal = [['#c9d6e8', '#6d8b5c', '#3f5a3a'], ['#f2d6a0', '#b5683c', '#5b3a26'], ['#9fc1d9', '#3d6b8c', '#203a52'], ['#e8c9c9', '#8c4f5a', '#3a2228'], ['#d9e0b0', '#8a9a4a', '#4a5228']][seed % 5];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 240, 180);
  g.fillStyle = pal[1]; g.beginPath(); g.moveTo(0, 110); for (let x = 0; x <= 240; x += 20) g.lineTo(x, 100 + Math.sin(x * 0.05 + seed) * 18); g.lineTo(240, 180); g.lineTo(0, 180); g.fill();
  g.fillStyle = pal[2]; g.beginPath(); g.arc(60 + (seed * 37) % 120, 70, 22, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.2; g.fillStyle = '#c8a050'; g.fillRect(0, 0, 240, 180); g.globalAlpha = 1;
});

/** Newspaper front page texture with a headline. */
export const paperTex = (head: string) => canvasTex('paper:' + head, 300, 400, (g) => {
  g.fillStyle = '#efe8d6'; g.fillRect(0, 0, 300, 400);
  g.fillStyle = '#222'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('LE PETIT PARISIEN', 150, 34);
  g.fillRect(16, 44, 268, 3);
  g.font = 'bold 40px serif'; head.split('\n').forEach((l, i) => g.fillText(l, 150, 96 + i * 44));
  g.fillStyle = '#9a917c'; g.fillRect(30, 200, 110, 150);
  for (let i = 0; i < 12; i++) g.fillRect(160, 200 + i * 13, 110, 5);
});

/* ---------- set pieces ---------- */
/** Flat floor plane with a properly tiled texture (Box textures stretch on thin slabs). */
export const Floor: React.FC<{w: number; d: number; c: string; kind?: 'wood' | 'stone' | 'concrete' | 'grass' | 'soil'; tile?: number; p?: V3; r?: number}> = ({w, d, c, kind = 'wood', tile = 1.5, p = [0, 0, 0], r = 0.6}) => {
  const map = procTex(kind, w / tile, d / tile);
  const cel = useContext(CelCtx);
  return <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d]} />{cel ? <meshToonMaterial color={c} map={map} gradientMap={toonGrad()} /> : <meshStandardMaterial color={c} map={map} roughness={r} bumpMap={map} bumpScale={0.6} />}</mesh>;
};

/** Gold picture frame with a painted canvas. Centre p, facing +z, canvas size w x h (metres). */
export const Frame: React.FC<{p: V3; w: number; h: number; tex: THREE.Texture; gold?: string; rotY?: number; glass?: boolean; glow?: number}> = ({p, w, h, tex, gold = '#c99a3a', rotY = 0, glass, glow = 0}) => {
  const b = Math.min(w, h) * 0.12;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0, 0.02]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.75} emissive="#ffe9a8" emissiveIntensity={glow} emissiveMap={glow ? tex : undefined} /></mesh>
      <Box p={[0, h / 2 + b / 2, 0]} s={[w + 2 * b, b, 0.08]} c={gold} m={0.6} r={0.35} />
      <Box p={[0, -h / 2 - b / 2, 0]} s={[w + 2 * b, b, 0.08]} c={gold} m={0.6} r={0.35} />
      <Box p={[-w / 2 - b / 2, 0, 0]} s={[b, h, 0.08]} c={gold} m={0.6} r={0.35} />
      <Box p={[w / 2 + b / 2, 0, 0]} s={[b, h, 0.08]} c={gold} m={0.6} r={0.35} />
      {glass && <mesh position={[0, 0, 0.09]}><planeGeometry args={[w + 2 * b, h + 2 * b]} /><meshPhysicalMaterial color="#dff4ff" transparent opacity={0.18} roughness={0.05} metalness={0} /></mesh>}
    </group>
  );
};

/** Room: floor at y=0, back wall at z=-d/2, side walls at x=±w/2, open towards +z. */
export const Room: React.FC<{w?: number; d?: number; h?: number; wall?: string; floor?: string; trim?: string; floorTex?: 'wood' | 'stone' | 'concrete'; sides?: boolean; ceiling?: boolean}> = ({w = 14, d = 10, h = 6, wall = '#a63a3a', floor = '#b7834f', trim = '#efe3c8', floorTex = 'wood', sides = true, ceiling}) => (
  <group>
    <Floor w={w} d={d + 6} p={[0, 0, 3]} c={floor} kind={floorTex} tile={1.2} r={0.55} />
    <Box p={[0, h / 2, -d / 2]} s={[w, h, 0.2]} c={wall} r={0.9} />
    <Box p={[0, 0.18, -d / 2 + 0.12]} s={[w, 0.36, 0.06]} c={trim} />
    <Box p={[0, h - 0.2, -d / 2 + 0.14]} s={[w, 0.3, 0.1]} c={trim} />
    {sides && <>
      <Box p={[-w / 2, h / 2, 0]} s={[0.2, h, d]} c={wall} r={0.9} />
      <Box p={[w / 2, h / 2, 0]} s={[0.2, h, d]} c={wall} r={0.9} />
      <Box p={[-w / 2 + 0.12, 0.18, 0]} s={[0.06, 0.36, d]} c={trim} />
      <Box p={[w / 2 - 0.12, 0.18, 0]} s={[0.06, 0.36, d]} c={trim} />
    </>}
    {ceiling && <Box p={[0, h, 0]} s={[w, 0.2, d]} c="#f4efe4" shadow={false} />}
  </group>
);

/** Panelled door in the back wall plane (centre-bottom at p). open 0..1 swings it inward. */
export const Door: React.FC<{p: V3; w?: number; h?: number; c?: string; open?: number; rotY?: number}> = ({p, w = 1.3, h = 2.4, c = '#6b4426', open = 0, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, h / 2, -0.02]} s={[w + 0.3, h + 0.15, 0.08]} c="#efe3c8" />
    <Box p={[0, h / 2, -0.04]} s={[w, h, 0.04]} c="#141210" shadow={false} />
    <group position={[-w / 2, 0, 0.04]} rotation={[0, -open * 1.5, 0]}>
      <Box p={[w / 2, h / 2, 0]} s={[w, h, 0.1]} c={c} tex="wood" tile={1} />
      <Box p={[w / 2, h * 0.7, 0.06]} s={[w * 0.7, h * 0.32, 0.03]} c={c} r={0.6} />
      <Box p={[w / 2, h * 0.28, 0.06]} s={[w * 0.7, h * 0.32, 0.03]} c={c} r={0.6} />
      <mesh position={[w * 0.86, h * 0.48, 0.1]}><sphereGeometry args={[0.06, 12, 10]} /><meshStandardMaterial color="#d9b24a" metalness={0.8} roughness={0.25} /></mesh>
    </group>
  </group>
);

export const Table: React.FC<{p: V3; w?: number; d?: number; c?: string; cloth?: string}> = ({p, w = 1.6, d = 0.9, c = '#7a4b2a', cloth}) => (
  <group position={p}>
    <Box p={[0, 0.78, 0]} s={[w, 0.08, d]} c={cloth ?? c} tex={cloth ? undefined : 'wood'} tile={1} />
    {cloth && <Box p={[0, 0.55, 0]} s={[w + 0.04, 0.45, d + 0.04]} c={cloth} r={0.95} />}
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <Box key={i} p={[sx * (w / 2 - 0.08), 0.38, sz * (d / 2 - 0.08)]} s={[0.08, 0.76, 0.08]} c={c} />)}
  </group>
);

export const Trunk: React.FC<{p: V3; open?: number; rotY?: number}> = ({p, open = 0, rotY = 0}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <Box p={[0, 0.3, 0]} s={[1.2, 0.6, 0.7]} c="#6d3f22" tex="wood" tile={1} />
    {[-0.4, 0.4].map((x) => <Box key={x} p={[x, 0.3, 0]} s={[0.08, 0.62, 0.72]} c="#3a3a3a" m={0.6} />)}
    <group position={[0, 0.6, -0.35]} rotation={[-open * 1.6, 0, 0]}><Box p={[0, 0.07, 0.35]} s={[1.22, 0.14, 0.72]} c="#6d3f22" tex="wood" tile={1} /></group>
  </group>
);

/** Straight flight of stairs climbing along -z. */
export const Stairs: React.FC<{p: V3; n?: number; w?: number; c?: string}> = ({p, n = 10, w = 2, c = '#c9b796'}) => (
  <group position={p}>{Array.from({length: n}, (_, i) => <Box key={i} p={[0, (i + 1) * 0.11, -i * 0.3]} s={[w, (i + 1) * 0.22, 0.3]} c={c} r={0.85} />)}</group>
);

/** Wall hooks: little brass pegs (the Mona Lisa hung on four). */
export const Hooks: React.FC<{p: V3; w: number; h: number}> = ({p, w, h}) => (
  <group position={p}>{[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy], i) => (
    <mesh key={i} position={[sx * w / 2, sy * h / 2, 0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.14, 10]} /><meshStandardMaterial color="#c7a04a" metalness={0.8} roughness={0.3} /></mesh>
  ))}</group>
);

/** Prison bars across x, in the plane z. */
export const Bars: React.FC<{p: V3; w?: number; h?: number}> = ({p, w = 4, h = 3}) => (
  <group position={p}>
    {Array.from({length: Math.round(w / 0.35)}, (_, i) => <mesh key={i} position={[-w / 2 + i * 0.35, h / 2, 0]}><cylinderGeometry args={[0.035, 0.035, h, 8]} /><meshStandardMaterial color="#4a4f57" metalness={0.7} roughness={0.35} /></mesh>)}
    <Box p={[0, h, 0]} s={[w, 0.1, 0.1]} c="#4a4f57" m={0.7} /><Box p={[0, 0.05, 0]} s={[w, 0.1, 0.1]} c="#4a4f57" m={0.7} />
  </group>
);

/** Soft gradient sky dome with puffy clouds (for exteriors). */
export const ToonSky: React.FC<{top?: string; bottom?: string}> = ({top = '#2f7fe0', bottom = '#bfe6ff'}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {top: {value: new THREE.Color(top)}, bottom: {value: new THREE.Color(bottom)}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float k = smoothstep(-0.05, 0.6, vP.y); gl_FragColor = vec4(mix(bottom, top, k), 1.0); }',
  }), [top, bottom]);
  return <mesh material={mat}><sphereGeometry args={[400, 32, 16]} /></mesh>;
};

export const Cloud: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>{[[0, 0, 0, 3], [3, -0.6, 0.5, 2.3], [-3, -0.8, 0.3, 2.2], [1.4, 1.2, -0.5, 2.2]].map(([x, y, z, r], i) => (
    <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 20, 14]} /><meshStandardMaterial color="#ffffff" roughness={1} emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
  ))}</group>
);

/** Classical facade block (Louvre-ish wing): long building with windows and columns, front at z=0. */
export const Facade: React.FC<{p: V3; w?: number; h?: number; c?: string}> = ({p, w = 40, h = 12, c = '#e8dcc0'}) => (
  <group position={p}>
    <Box p={[0, h / 2, -2]} s={[w, h, 4]} c={c} tex="stone" tile={3} />
    <Box p={[0, h + 1.2, -2.4]} s={[w, 2.4, 3.2]} c="#55606e" m={0.3} r={0.5} />
    {Array.from({length: Math.floor(w / 2.6)}, (_, i) => {
      const x = -w / 2 + 1.3 + i * 2.6;
      return <group key={i}>
        <Box p={[x, h * 0.62, 0.02]} s={[1.0, 2.2, 0.1]} c="#3d5266" m={0.4} r={0.2} />
        <Box p={[x, h * 0.25, 0.02]} s={[1.0, 2.0, 0.1]} c="#3d5266" m={0.4} r={0.2} />
        <Box p={[x + 1.3, h / 2, 0.15]} s={[0.35, h, 0.3]} c="#f2e8d2" tex="stone" tile={2} />
      </group>;
    })}
  </group>
);
