import React, {useContext, useMemo} from 'react';
import {CelCtx, inkMat, toonGrad} from './CelCore';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, noise, rng} from './kit';
import {RoundedBoxGeometry} from 'three-stdlib';
import {grainTexture, procTex, TexKind} from './Look';

/** Drives the R3F camera from Remotion time (useFrame does not run during rendering). */
export const CameraRig: React.FC<{pos: V3; look: V3; fov?: number; shake?: number; t: number}> = ({pos, look, fov = 40, shake = 0, t}) => {
  const {camera} = useThree();
  const c = camera as THREE.PerspectiveCamera;
  const sx = shake * noise(t, 1), sy = shake * noise(t, 2);
  c.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  c.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  if (c.fov !== fov) { c.fov = fov; }
  c.near = 0.1; c.far = 2000;
  c.updateProjectionMatrix();
  return null;
};

export const Lights: React.FC<{sun?: V3; intensity?: number; shadowSize?: number}> = ({sun = [30, 50, 25], intensity = 2.2, shadowSize = 60}) => (
  <>
    <hemisphereLight args={['#dff1ff', '#6b5a45', 0.55]} />
    <directionalLight position={[-sun[0] * 0.6, sun[1] * 0.4, -sun[2]]} intensity={intensity * 0.35} color="#bcd8ff" />
    <directionalLight position={sun} intensity={intensity} castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-radius={4}
      shadow-camera-left={-shadowSize} shadow-camera-right={shadowSize} shadow-camera-top={shadowSize} shadow-camera-bottom={-shadowSize} shadow-camera-far={300} shadow-bias={-0.0004} />
  </>
);

const _geoCache = new Map<string, THREE.BufferGeometry>();
/** Bevelled box geometry (cached): rounded edges catch highlights like real objects. */
export const bevelBox = (s: V3) => {
  const key = s.map((v) => v.toFixed(3)).join(',');
  let g = _geoCache.get(key);
  if (!g) {
    const mn = Math.min(...s);
    g = mn < 0.06 || _geoCache.size > 4000 ? new THREE.BoxGeometry(...s) : new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(0.05, mn * 0.12));
    if (_geoCache.size <= 4000) _geoCache.set(key, g);
  }
  return g;
};

export const Box: React.FC<{p: V3; s: V3; c: string; r?: number; m?: number; e?: string; ei?: number; o?: number; shadow?: boolean; rot?: V3; tex?: TexKind; tile?: number}> = ({p, s, c, r = 0.8, m = 0, e, ei = 0, o = 1, shadow = true, rot, tex, tile = 2}) => {
  const map = tex ? procTex(tex, Math.max(s[0], s[2]) / tile, s[1] / tile) : undefined;
  const cel = useContext(CelCtx);
  if (cel) return (
    <group position={p} rotation={rot}>
      <mesh castShadow={shadow && o > 0.5} receiveShadow geometry={bevelBox(s)}>
        <meshToonMaterial color={c} map={map} gradientMap={toonGrad()} emissive={e || '#000'} emissiveIntensity={ei} transparent={o < 1} opacity={o} depthWrite={o > 0.5} />
      </mesh>
      {o > 0.6 && Math.min(...s) >= 0.06 && Math.max(...s) < 30 && <mesh geometry={bevelBox(s)} material={inkMat(0.0035)} />}
    </group>
  );
  return (
    <mesh position={p} rotation={rot} castShadow={shadow && o > 0.5} receiveShadow geometry={bevelBox(s)}>
      <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000'} emissiveIntensity={ei} transparent={o < 1} opacity={o} depthWrite={o > 0.5}
        map={map} roughnessMap={map ?? grainTexture()} bumpMap={map ?? grainTexture()} bumpScale={tex ? 1.5 : 0.6} />
    </mesh>
  );
};

/** Earth cross-section with an optional pit cut from the front face (2D_4 look).
 *  Ground top at y=0; front face at z=0. Pit spans x in [-pw,pw], z in [-pd,0], depth pitDepth. */
export const GroundSection: React.FC<{pw?: number; pd?: number; pitDepth?: number; width?: number; depth?: number; layers?: {h: number; c: string}[]}> = ({
  pw = 3, pd = 6, pitDepth = 0, width = 60, depth = 60,
  layers = [{h: 0.6, c: '#6b4a2f'}, {h: 4.4, c: '#b07a4a'}, {h: 4, c: '#7d5a3c'}, {h: 5, c: '#5b5650'}],
}) => {
  const total = layers.reduce((a, l) => a + l.h, 0);
  const slices: React.ReactNode[] = [];
  let y = 0;
  layers.forEach((l, i) => {
    const top = y, bot = y - l.h, mid = (top + bot) / 2;
    const half = width / 2;
    // left / right of pit (full depth)
    slices.push(<Box key={`l${i}`} p={[-(half + pw) / 2, mid, -depth / 2]} s={[half - pw, l.h, depth]} c={l.c} r={1} tex="soil" tile={3} />);
    slices.push(<Box key={`r${i}`} p={[(half + pw) / 2, mid, -depth / 2]} s={[half - pw, l.h, depth]} c={l.c} r={1} tex="soil" tile={3} />);
    // behind pit
    slices.push(<Box key={`b${i}`} p={[0, mid, -(depth + pd) / 2]} s={[pw * 2, l.h, depth - pd]} c={l.c} r={1} tex="soil" tile={3} />);
    // under pit: only the part below pitDepth
    const cutTop = Math.min(top, -pitDepth);
    if (cutTop > bot) slices.push(<Box key={`u${i}`} p={[0, (cutTop + bot) / 2, -pd / 2]} s={[pw * 2, cutTop - bot, pd]} c={l.c} r={1} tex="soil" tile={3} />);
    y = bot;
  });
  // grass skin + darker stripe lines on the front face for texture
  const stripes = useMemo(() => {
    const R = rng(3); const out: React.ReactNode[] = [];
    for (let k = 0; k < 40; k++) {
      const yy = -0.7 - R() * (total - 1); const x = (R() - 0.5) * width; const w = 2 + R() * 8;
      if (Math.abs(x) < pw + w / 2) continue;
      out.push(<mesh key={k} position={[x, yy, 0.011]}><planeGeometry args={[w, 0.08 + R() * 0.12]} /><meshBasicMaterial color="#000" transparent opacity={0.12} /></mesh>);
    }
    return out;
  }, [total, width, pw]);
  return (
    <group>
      {slices}
      <Box p={[-(width / 2 + pw) / 2, 0.06, -depth / 2]} s={[width / 2 - pw, 0.12, depth]} c="#7cc457" r={1} tex="grass" tile={4} />
      <Box p={[(width / 2 + pw) / 2, 0.06, -depth / 2]} s={[width / 2 - pw, 0.12, depth]} c="#7cc457" r={1} tex="grass" tile={4} />
      <Box p={[0, 0.06, -(depth + pd) / 2]} s={[pw * 2, 0.12, depth - pd]} c="#7cc457" r={1} tex="grass" tile={4} />
      {pitDepth < 0.05 && <Box p={[0, 0.06, -pd / 2]} s={[pw * 2, 0.12, pd]} c="#7cc457" r={1} tex="grass" tile={4} />}
      {stripes}
    </group>
  );
};

/** Low-poly skyline in the distance. */
export const City: React.FC<{z0?: number; z1?: number; x?: number; n?: number; seed?: number; maxH?: number}> = ({z0 = -25, z1 = -70, x = 70, n = 70, seed = 11, maxH = 9}) => {
  const items = useMemo(() => {
    const R = rng(seed); const out: React.ReactNode[] = [];
    const pal = ['#d9e2ec', '#c3cfdb', '#e8ecef', '#aebccb', '#f2e9dc'];
    for (let i = 0; i < n; i++) {
      const w = 1.2 + R() * 2.5, h = 1 + R() ** 2 * maxH, d = 1.2 + R() * 2.5;
      const px = (R() - 0.5) * 2 * x, pz = z0 + (z1 - z0) * R();
      if (Math.abs(px) < 6 && pz > -32) continue;
      out.push(<Box key={i} p={[px, h / 2, pz]} s={[w, h, d]} c={pal[Math.floor(R() * pal.length)]} r={0.9} tex="concrete" tile={2} />);
    }
    return out;
  }, [z0, z1, x, n, seed, maxH]);
  return <group>{items}</group>;
};

export const Tree: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.08, 0.12, 1, 6]} /><meshStandardMaterial color="#6b4a2f" /></mesh>
    <mesh position={[0, 1.3, 0]} castShadow><icosahedronGeometry args={[0.6, 0]} /><meshStandardMaterial color="#4f9e3f" flatShading roughness={1} /></mesh>
  </group>
);

export const Trees: React.FC<{n?: number; seed?: number; xr?: number; z0?: number; z1?: number; avoid?: number}> = ({n = 30, seed = 5, xr = 30, z0 = -8, z1 = -30, avoid = 5}) => {
  const items = useMemo(() => {
    const R = rng(seed); const out: React.ReactNode[] = [];
    for (let i = 0; i < n; i++) {
      const x = (R() - 0.5) * 2 * xr, z = z0 + (z1 - z0) * R();
      if (Math.abs(x) < avoid) continue;
      out.push(<Tree key={i} p={[x, 0.1, z]} s={0.8 + R() * 0.8} />);
    }
    return out;
  }, [n, seed, xr, z0, z1, avoid]);
  return <group>{items}</group>;
};

export const Mountains: React.FC<{z?: number}> = ({z = -120}) => (
  <group>
    {[[-60, 30, '#7fae8a'], [-20, 42, '#6f9f7c'], [25, 36, '#7fae8a'], [70, 46, '#6a9a78']].map(([x, h, c], i) => (
      <mesh key={i} position={[x as number, (h as number) / 2 - 1, z - i * 8]}><coneGeometry args={[(h as number) * 1.2, h as number, 5]} /><meshStandardMaterial color={c as string} flatShading roughness={1} /></mesh>
    ))}
  </group>
);

/** Glowing flow arrow (3D_1/3D_4 neon-green look). Points along +X by default. */
export const Arrow3D: React.FC<{p: V3; len?: number; rotZ?: number; rotY?: number; color?: string; r?: number; o?: number}> = ({p, len = 3, rotZ = 0, rotY = 0, color = '#39ff6a', r = 0.18, o = 1}) => (
  <group position={p} rotation={[0, rotY, rotZ]}>
    <mesh position={[len / 2 - r * 1.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[r, r, len - r * 3, 10]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} transparent opacity={o} /></mesh>
    <mesh position={[len - r * 1.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[r * 2.4, r * 3.2, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} transparent opacity={o} /></mesh>
  </group>
);

/** Square frustum (Taipei-101-style module): hw = half-width. */
export const Frustum: React.FC<{y: number; h: number; hwTop: number; hwBot: number; c: string; o?: number; m?: number; r?: number; e?: string; ei?: number}> = ({y, h, hwTop, hwBot, c, o = 1, m = 0.4, r = 0.25, e, ei = 0}) => (
  <mesh position={[0, y + h / 2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[hwTop * Math.SQRT2, hwBot * Math.SQRT2, h, 4, 1]} />
    <meshStandardMaterial color={c} metalness={m} roughness={r} transparent={o < 1} opacity={o} flatShading emissive={e || '#000'} emissiveIntensity={ei} />
  </mesh>
);

/** 3D bean person (matches the 2D characters). Origin at feet. */
export const Bean3D: React.FC<{p: V3; s?: number; body?: string; skin?: string; hat?: 'top' | 'cap' | 'none'; rotY?: number; t?: number; wave?: boolean; bob?: number}> = ({p, s = 1, body = '#2f6fd6', skin = '#ffe2c4', hat = 'none', rotY = 0, t = 0, wave, bob = 0}) => (
  <group position={[p[0], p[1] + Math.abs(Math.sin(t * 6)) * bob, p[2]]} scale={s} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.75, 0]} castShadow><capsuleGeometry args={[0.32, 0.6, 8, 16]} /><meshStandardMaterial color={body} roughness={0.6} /></mesh>
    <mesh position={[0, 1.55, 0]} castShadow><sphereGeometry args={[0.36, 24, 16]} /><meshStandardMaterial color={skin} roughness={0.7} /></mesh>
    {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 1.6, 0.33]}><sphereGeometry args={[0.045, 10, 8]} /><meshBasicMaterial color="#1d1d22" /></mesh>)}
    <mesh position={[0, 1.5, 0.34]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.015, 6, 12, Math.PI]} /><meshBasicMaterial color="#1d1d22" /></mesh>
    {hat === 'top' && <group position={[0, 1.88, 0]}><mesh><cylinderGeometry args={[0.24, 0.24, 0.4, 16]} /><meshStandardMaterial color="#222" /></mesh><mesh position={[0, -0.19, 0]}><cylinderGeometry args={[0.4, 0.4, 0.04, 20]} /><meshStandardMaterial color="#222" /></mesh></group>}
    {hat === 'cap' && <mesh position={[0, 1.82, 0]}><sphereGeometry args={[0.37, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#1f2a44" /></mesh>}
    <mesh position={[0.42, wave ? 1.45 + Math.sin(t * 12) * 0.1 : 0.8, 0]} rotation={[0, 0, wave ? 2.6 : 0.25]}><capsuleGeometry args={[0.07, 0.45, 4, 8]} /><meshStandardMaterial color={body} /></mesh>
    <mesh position={[-0.42, 0.8, 0]} rotation={[0, 0, -0.25]}><capsuleGeometry args={[0.07, 0.45, 4, 8]} /><meshStandardMaterial color={body} /></mesh>
  </group>
);

/** Studio floor with blueprint grid (3D_2 / 3D_3 reference look). */
export const GridFloor: React.FC<{size?: number; color?: string; line?: string; y?: number}> = ({size = 120, color = '#3d7bd9', line = '#9cc8ff', y = 0}) => (
  <group position={[0, y, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
    <gridHelper args={[size, size / 2, line, line]} position={[0, 0.01, 0]} />
  </group>
);
