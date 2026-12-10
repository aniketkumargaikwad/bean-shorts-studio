/* "Bach Nikle" near-realistic 3D kit (no downloads, all procedural): physical sky, fBm mountain terrain
   with grass/rock/snow by height and slope, instanced pines and rubble, a shotcrete road tunnel with steel
   ribs, an auger machine, procedural posed humans (hard hats, hi-vis), plus the reference-style overlays
   (dot tags, date cards, dashed measuring lines, target rings) drawn on top. */
import React, {useContext, useMemo} from 'react';
import * as THREE from 'three';
import {Sky} from 'three-stdlib';
import {ImprovedNoise} from 'three-stdlib';
import {useCurrentFrame} from 'remotion';
import {FPS, V3, clamp, easeOut, prog, rng} from './kit';
import {procTex} from './Look';
import {POPPINS} from './Captions';
import {Cam, project} from './Doodle';
import {Person} from './CC0';

/** Optional "real assets" skin (Option A): PBR texture sets from CC0.usePBR and animated CC0 people.
 *  Empty by default, so every existing episode renders exactly as before. */
type PBRProps = Record<string, any>;
export type Skin = {lining?: PBRProps; floor?: PBRProps; rock?: PBRProps; soil?: PBRProps; terrain?: PBRProps; portal?: PBRProps; people?: boolean; noSky?: boolean};
export const RealSkin = React.createContext<Skin>({});

/* ---------- sky ---------- */
export const PhysSky: React.FC<{elev?: number; azim?: number; turbidity?: number; rayleigh?: number}> = (props) => (useContext(RealSkin).noSky ? null : <PhysSkyInner {...props} />);
const PhysSkyInner: React.FC<{elev?: number; azim?: number; turbidity?: number; rayleigh?: number}> = ({elev = 12, azim = 160, turbidity = 6, rayleigh = 1.6}) => {
  const sky = useMemo(() => { const s = new Sky(); s.scale.setScalar(4000); return s; }, []);
  const u = (sky.material as THREE.ShaderMaterial).uniforms;
  const phi = THREE.MathUtils.degToRad(90 - elev), th = THREE.MathUtils.degToRad(azim);
  u.sunPosition.value.setFromSphericalCoords(1, phi, th);
  u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
  return <primitive object={sky} />;
};

/** Night sky: dark gradient dome with stars. */
export const NightSky: React.FC = () => (useContext(RealSkin).noSky ? null : <NightSkyInner />);
const NightSkyInner: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ float k = smoothstep(-0.1, 0.7, vP.y); vec3 c = mix(vec3(0.05,0.08,0.16), vec3(0.01,0.015,0.04), k);
      vec3 q = floor(vP * 420.0); float s = step(0.9975, h(q)) * smoothstep(0.0, 0.3, vP.y); gl_FragColor = vec4(c + s * 0.9, 1.0); }`,
  }), []);
  return <mesh material={mat}><sphereGeometry args={[3000, 48, 24]} /></mesh>;
};

/* ---------- terrain ---------- */
const NOISE = new ImprovedNoise();
const fbm = (x: number, z: number, oct = 6) => { let a = 0.5, f = 1, v = 0; for (let i = 0; i < oct; i++) { v += a * NOISE.noise(x * f, z * f, 1.7 + i * 3.1); a *= 0.5; f *= 2.03; } return v; };
const ridge = (x: number, z: number) => { let a = 0.5, f = 1, v = 0; for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(NOISE.noise(x * f, z * f, 9.3 + i)); v += a * n * n; a *= 0.5; f *= 2.1; } return v; };

/** Mountain height (m) at x, z. A valley runs along x near z = +40; the mountain rises towards -z. */
const smooth = (e0: number, e1: number, x: number) => { const k = clamp((x - e0) / (e1 - e0)); return k * k * (3 - 2 * k); };
export const heightAt = (x: number, z: number) => {
  const back = clamp((-z + 10) / 140); // 0 near the valley, 1 deep in the range
  const mount = ridge(x / 180, z / 180) * 330 * Math.pow(back, 0.8) + back * 90;
  const hills = fbm(x / 60, z / 60) * 14;
  const valley = -6 * Math.exp(-(((z - 40) / 30) ** 2));
  let h = mount + hills + valley;
  // flat work pad + road in front of the tunnel portal (portal mouth at the origin, facing +z)
  const pad = (1 - smooth(18, 40, Math.abs(x))) * smooth(-2, 4, z) * (1 - smooth(70, 110, z));
  h = h * (1 - pad) + 0.0 * pad;
  // cut slope behind the portal face so the hillside covers the concrete wall
  const cut = (1 - smooth(16, 40, Math.abs(x))) * (1 - smooth(-3, 0, z));
  h = Math.max(h, cut * (12.5 + Math.max(0, -z) * 0.9));
  // keep a trench behind the tunnel mouth (hidden by the portal face) so the hillside never fills it
  if (Math.abs(x) < 6 && z > -15 && z < 0.5) return -2;
  return h;
};

export const Terrain: React.FC<{size?: number; seg?: number; cx?: number; cz?: number; snow?: number; night?: boolean}> = ({size = 900, seg = 220, cx = 0, cz = -250, snow = 260, night}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute; const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + cx, z = pos.getZ(i) + cz; pos.setXYZ(i, x, heightAt(x, z), z); }
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    const grass = new THREE.Color('#4f6a2c'), dry = new THREE.Color('#7d7444'), rock = new THREE.Color('#6d655c'), snowC = new THREE.Color('#eef2f6'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), slope = 1 - nrm.getY(i), n = fbm(pos.getX(i) / 25, pos.getZ(i) / 25, 3);
      c.copy(grass).lerp(dry, clamp(0.5 + n * 1.5));
      c.lerp(rock, clamp((slope - 0.42) * 3 + (y - 220) / 160));
      c.lerp(snowC, clamp((y - snow + n * 40) / 25) * clamp(1.2 - slope * 2));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [size, seg, cx, cz, snow]);
  const det = procTex('stone', size / 6, size / 6);
  const skin = useContext(RealSkin).terrain;
  if (skin) return <mesh geometry={geo} receiveShadow castShadow><meshStandardMaterial vertexColors {...skin} metalness={0} roughness={1} color={night ? '#8090b0' : '#ffffff'} /></mesh>;
  return <mesh geometry={geo} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.95} bumpMap={det} bumpScale={2} color={night ? '#8090b0' : '#ffffff'} /></mesh>;
};

/** Instanced pines on gentle slopes below the tree line. */
export const Pines: React.FC<{n?: number; seed?: number; x0?: number; x1?: number; z0?: number; z1?: number; maxY?: number; avoid?: (x: number, z: number) => boolean}> = ({n = 900, seed = 3, x0 = -350, x1 = 350, z0 = -260, z1 = 90, maxY = 230, avoid}) => {
  const {mats, count} = useMemo(() => {
    const r = rng(seed); const out: THREE.Matrix4[] = []; const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    for (let i = 0; i < n * 3 && out.length < n; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); const y = heightAt(x, z);
      const sl = Math.abs(heightAt(x + 2, z) - y) + Math.abs(heightAt(x, z + 2) - y);
      if (y > maxY || sl > 4.5 || (avoid && avoid(x, z))) continue;
      const s = 0.7 + r() * 0.9; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      out.push(m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (0.9 + r() * 0.5), s)).clone());
    }
    return {mats: out, count: out.length};
  }, [n, seed, x0, x1, z0, z1, maxY]);
  const ref = (im: THREE.InstancedMesh | null) => { if (im) { mats.forEach((mm, i) => im.setMatrixAt(i, mm)); im.instanceMatrix.needsUpdate = true; } };
  const ref2 = (im: THREE.InstancedMesh | null) => { if (im) { mats.forEach((mm, i) => im.setMatrixAt(i, mm)); im.instanceMatrix.needsUpdate = true; } };
  const cone = useMemo(() => {
    const parts = [[2.6, 5, 4.2], [2.0, 4.4, 6.6], [1.3, 3.6, 8.8]].map(([r, h, y]) => { const g = new THREE.ConeGeometry(r, h, 9); g.translate(0, y, 0); return g; });
    const merged = new THREE.BufferGeometry(); const pos: number[] = []; const nrm: number[] = [];
    parts.forEach((g) => { const ng = g.toNonIndexed(); pos.push(...(ng.attributes.position.array as any)); nrm.push(...(ng.attributes.normal.array as any)); });
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); return merged;
  }, []);
  const trunk = useMemo(() => { const g = new THREE.CylinderGeometry(0.25, 0.35, 3, 5); g.translate(0, 1.5, 0); return g; }, []);
  return <>
    <instancedMesh ref={ref} args={[cone, undefined, count]} castShadow receiveShadow><meshStandardMaterial color="#24402a" roughness={0.95} /></instancedMesh>
    <instancedMesh ref={ref2} args={[trunk, undefined, count]} castShadow><meshStandardMaterial color="#4a3526" roughness={0.95} /></instancedMesh>
  </>;
};

/* ---------- rubble ---------- */
/** Instanced rock pile. shape(x01, z01) -> 0..1 height factor; placed inside box [x0,x1]x[z0,z1], max height h. */
export const Rubble: React.FC<{x0: number; x1: number; z0: number; z1: number; h: number; n?: number; seed?: number; color?: string; fall?: number; y0?: number}> = ({x0, x1, z0, z1, h, n = 700, seed = 5, color = '#7a7266', fall = 1, y0 = 0}) => {
  const data = useMemo(() => {
    const r = rng(seed); const out: {p: V3; s: number; rot: V3; d: number}[] = [];
    for (let i = 0; i < n; i++) {
      const u = r(), v = r(); const x = x0 + u * (x1 - x0), z = z0 + v * (z1 - z0);
      const prof = Math.sin(Math.PI * clamp(v)) ** 0.5 * (1 - 0.5 * Math.abs(u - 0.5)); // heaped in the middle of the run
      const y = y0 + r() * h * prof; out.push({p: [x, y, z], s: 0.25 + r() * 0.75, rot: [r() * 6, r() * 6, r() * 6], d: r()});
    }
    return out;
  }, [x0, x1, z0, z1, h, n, seed, y0]);
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.5, 2); const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)); const n = NOISE.noise(v.x * 2.2 + seed, v.y * 2.2, v.z * 2.2) * 0.45 + NOISE.noise(v.x * 6, v.y * 6 + seed, v.z * 6) * 0.12;
      v.multiplyScalar(1 + n); p.setXYZ(i, v.x * 1.15, v.y * 0.72, v.z);
    }
    g.computeVertexNormals(); return g;
  }, [seed]);
  const ref = (im: THREE.InstancedMesh | null) => {
    if (!im) return; const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const c = new THREE.Color();
    data.forEach((d, i) => {
      const f = clamp(fall * 1.6 - d.d * 0.6); // 0 = still in the roof, 1 = landed
      const y = d.p[1] + (1 - easeOut(f)) * 6.5;
      e.set(d.rot[0] + (1 - f) * 3, d.rot[1], d.rot[2]); q.setFromEuler(e);
      m.compose(new THREE.Vector3(d.p[0], y, d.p[2]), q, new THREE.Vector3(d.s, d.s, d.s)); im.setMatrixAt(i, m);
      c.set(color).multiplyScalar(0.75 + d.d * 0.45); im.setColorAt(i, c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  };
  const tex = procTex('stone', 1, 1);
  const skin = useContext(RealSkin).rock;
  return <instancedMesh ref={ref} args={[geo, undefined, data.length]} castShadow receiveShadow>{skin ? <meshStandardMaterial {...skin} metalness={0} roughness={1} /> : <meshStandardMaterial roughness={0.95} map={tex} bumpMap={tex} bumpScale={2} />}</instancedMesh>;
};

/** Packed debris slope: a noisy heap filling the tunnel between z0 (near) and z1 (far). */
export const Mound: React.FC<{z0: number; z1: number; w?: number; h?: number; seed?: number; color?: string; opacity?: number}> = ({z0, z1, w = 9.2, h = 6.4, seed = 2, color = '#6f6556', opacity = 1}) => {
  const geo = useMemo(() => {
    const len = Math.abs(z1 - z0); const g = new THREE.PlaneGeometry(w, len + 8, 48, 80); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const ez = Math.abs(z) - len / 2; // <0 inside the plug, >0 on the slopes
      const prof = ez < 0 ? 1 : Math.max(0, 1 - ez / 4);
      const n = NOISE.noise(x * 0.6 + seed, z * 0.6, seed) * 0.5 + NOISE.noise(x * 2, z * 2, seed + 4) * 0.15;
      p.setY(i, Math.max(0, h * Math.pow(prof, 1.4) * (0.86 + 0.14 * (1 - (x / (w / 2)) ** 2)) + n * prof));
    }
    g.computeVertexNormals(); return g;
  }, [z0, z1, w, h, seed]);
  const tex = procTex('soil', 3, 6);
  const skin = useContext(RealSkin).soil;
  return <mesh geometry={geo} position={[0, 0, (z0 + z1) / 2]} receiveShadow castShadow>{skin ? <meshStandardMaterial {...skin} color="#d8cfc0" metalness={0} roughness={1} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} /> : <meshStandardMaterial color={color} roughness={0.97} map={tex} bumpMap={tex} bumpScale={4} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />}</mesh>;
};

/* ---------- tunnel ---------- */
/** Road tunnel along -z from z=0 to z=-len: vertical walls to the springline, then a half-round crown. */
export const Tunnel: React.FC<{len?: number; r?: number; wall?: number; lights?: boolean; ribs?: boolean; dark?: number; crown?: boolean}> = ({len = 80, r = 4.6, wall = 1.6, lights = true, ribs = true, dark = 0, crown = true}) => {
  const tex = procTex('concrete', len / 4, 3);
  const fl = procTex('soil', 3, len / 4);
  const sk = useContext(RealSkin);
  const mat = sk.lining ? <meshStandardMaterial {...sk.lining} color={dark ? '#b8b2a6' : '#e2dccf'} metalness={0} roughness={1} side={THREE.BackSide} /> : <meshStandardMaterial color={dark ? '#9a9588' : '#bdb6a8'} roughness={0.92} map={tex} bumpMap={tex} bumpScale={3} side={THREE.BackSide} />;
  return (
    <group>
      {crown && <mesh position={[0, wall, -len / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <cylinderGeometry args={[r, r, len, 48, 1, true, -Math.PI / 2, Math.PI]} />{mat}
      </mesh>}
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * r, wall / 2, -len / 2]} rotation={[0, sx * -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[len, wall]} />{sk.lining ? <meshStandardMaterial {...sk.lining} color="#cfc8ba" metalness={0} roughness={1} /> : <meshStandardMaterial color="#9b9588" roughness={0.92} map={tex} bumpMap={tex} bumpScale={3} />}</mesh>)}
      <mesh position={[0, 0.01, -len / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2 * r, len]} />{sk.floor ? <meshStandardMaterial {...sk.floor} color="#bdb3a2" metalness={0} roughness={0.8} /> : <meshStandardMaterial color="#5e564a" roughness={0.55} metalness={0.1} map={fl} bumpMap={fl} bumpScale={2} />}</mesh>
      {ribs && crown && Array.from({length: Math.floor(len / 3)}, (_, i) => (
        <mesh key={i} position={[0, wall, -1.5 - i * 3]}><torusGeometry args={[r - 0.12, 0.09, 6, 32, Math.PI]} /><meshStandardMaterial color="#5b4636" roughness={0.6} metalness={0.5} /></mesh>
      ))}
      {lights && Array.from({length: Math.floor(len / 6)}, (_, i) => (
        <mesh key={'l' + i} position={[r - 0.35, wall + 1.6, -3 - i * 6]}><boxGeometry args={[0.12, 0.12, 0.9]} /><meshStandardMaterial color="#fff2c8" emissive="#ffe6a8" emissiveIntensity={6} /></mesh>
      ))}
      {/* ventilation duct along the crown */}
      {crown && <mesh position={[-1.6, wall + 3.7, -len / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, len, 16, 1, true]} /><meshStandardMaterial color="#d8c25a" roughness={0.7} side={THREE.DoubleSide} /></mesh>}
    </group>
  );
};

/** Concrete portal face with the tunnel mouth at the origin (facing +z), built into the slope. */
export const Portal: React.FC<{r?: number; wall?: number}> = ({r = 4.6, wall = 1.6}) => {
  const tex = procTex('concrete', 6, 3);
  const skP = useContext(RealSkin).portal;
  const shape = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-14, 0); s.lineTo(14, 0); s.lineTo(14, 12); s.lineTo(-14, 12); s.lineTo(-14, 0);
    const h = new THREE.Path(); h.moveTo(-r, 0); h.lineTo(-r, wall); h.absarc(0, wall, r, Math.PI, 0, true); h.lineTo(r, 0); h.lineTo(-r, 0); s.holes.push(h); return s;
  }, [r, wall]);
  return <group>
    <mesh position={[0, 0, 0]} castShadow receiveShadow><extrudeGeometry args={[shape, {depth: 1.2, bevelEnabled: false}]} />{skP ? <meshStandardMaterial {...skP} color="#e6e0d4" metalness={0} roughness={1} /> : <meshStandardMaterial color="#b9b4a8" roughness={0.9} map={tex} bumpMap={tex} bumpScale={2} />}</mesh>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2 * r, 0.1]} /><meshBasicMaterial color="#111" /></mesh>
    {/* dark interior so the mouth reads as deep */}
    <mesh position={[0, wall, -6]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[r - 0.05, r - 0.05, 12, 32, 1, true, -Math.PI / 2, Math.PI]} /><meshBasicMaterial color="#0c0b0a" side={THREE.BackSide} /></mesh>
    <mesh position={[0, wall / 2, -6]}><boxGeometry args={[2 * r - 0.1, wall, 12]} /><meshBasicMaterial color="#0c0b0a" side={THREE.BackSide} /></mesh>
  </group>;
};

/** Steel pipe along -z from z0 (length len, radius r). */
export const Pipe: React.FC<{p: V3; len: number; r: number; color?: string}> = ({p, len, r, color = '#6d6a66'}) => (
  <mesh position={[p[0], p[1], p[2] - len / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[r, r, len, 28, 1, true]} /><meshStandardMaterial color={color} metalness={0.75} roughness={0.38} side={THREE.DoubleSide} />
  </mesh>
);

/** Horizontal auger boring machine on rails, pushing along -z. spin = auger angle. */
export const Auger: React.FC<{p: V3; spin: number; glow?: number}> = ({p, spin, glow = 0}) => {
  const screw = useMemo(() => {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 240; i++) { const a = i * 0.32; pts.push(new THREE.Vector3(Math.cos(a) * 0.32, Math.sin(a) * 0.32, -i * 0.03)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.05, 6, false);
  }, []);
  return <group position={p}>
    {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, 0.08, 1]}><boxGeometry args={[0.16, 0.16, 12]} /><meshStandardMaterial color="#3a3836" metalness={0.8} roughness={0.4} /></mesh>)}
    <mesh position={[0, 0.9, 3.2]} castShadow><boxGeometry args={[1.9, 1.5, 3.4]} /><meshStandardMaterial color="#e8b21c" roughness={0.45} metalness={0.2} /></mesh>
    <mesh position={[0, 1.8, 4.2]} castShadow><boxGeometry args={[1.4, 0.5, 1.4]} /><meshStandardMaterial color="#2c2b29" roughness={0.6} /></mesh>
    <mesh position={[0, 0.9, 1.3]} castShadow><boxGeometry args={[1.2, 1.2, 0.5]} /><meshStandardMaterial color="#c99a18" roughness={0.5} metalness={0.3} /></mesh>
    <Pipe p={[0, 0.9, 1.05]} len={6} r={0.42} />
    <group position={[0, 0.9, -4.9]} rotation={[0, 0, spin]}><mesh geometry={screw}><meshStandardMaterial color="#9da3a8" metalness={0.85} roughness={0.3} emissive="#ff7a2a" emissiveIntensity={glow} /></mesh></group>
  </group>;
};

/* ---------- humans ---------- */
export type HPose = 'stand' | 'walk' | 'sit' | 'lie' | 'prone' | 'wave' | 'hammer' | 'carry' | 'kneel' | 'cheer';
export type HumanProps = {p: V3; rotY?: number; pose?: HPose; t?: number; seed?: number; skin?: string; shirt?: string; pants?: string; helmet?: string | null; vest?: boolean; lamp?: boolean; scale?: number; hair?: string};

const M = (c: string, r = 0.8, m = 0) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;
const Limb: React.FC<{len: number; r: number; c: string}> = ({len, r, c}) => <mesh position={[0, -len / 2, 0]} castShadow><capsuleGeometry args={[r, len - 2 * r, 4, 10]} />{M(c)}</mesh>;

/** Procedural person, about 1.72 m. Origin at the feet (for 'lie' / 'prone' the body is laid along -z). */
const ANIM: Record<HPose, string> = {stand: 'Idle', walk: 'Walk', sit: 'Idle_Neutral', lie: 'Idle', prone: 'Punch_Right', wave: 'Wave', hammer: 'Punch_Right', carry: 'Walk', kneel: 'Interact', cheer: 'Wave'};
export const Human: React.FC<HumanProps> = (props) => {
  const sk = useContext(RealSkin);
  if (!sk.people) return <HumanProc {...props} />;
  const {p, rotY = 0, pose = 'stand', t = 0, seed = 0, helmet = '#f07a1c', vest = true, scale = 1} = props;
  const person = <Person p={[0, 0, 0]} rotY={0} anim={ANIM[pose]} t={t + seed * 0.37} h={1.72 * scale} vest={vest ? '#f2c21c' : '#5a6f8a'} helmet={helmet ?? '#3a3a3a'} />;
  if (pose === 'prone' || pose === 'lie' || pose === 'hammer') {
    // lying on the front, head toward -z (like the procedural 'prone')
    return <group position={p} rotation={[0, rotY, 0]}><group position={[0, 0.16 * scale, 0]} rotation={[-Math.PI / 2, 0, 0]}><group rotation={[0, Math.PI, 0]}>{person}</group></group></group>;
  }
  return <group position={p} rotation={[0, rotY, 0]}>{person}</group>;
};
const HumanProc: React.FC<HumanProps> = ({p, rotY = 0, pose = 'stand', t = 0, seed = 0, skin = '#8a5a3c', shirt = '#5a6f8a', pants = '#3a3a40', helmet = '#f07a1c', vest = true, lamp, scale = 1, hair = '#1b1612'}) => {
  const ph = t * 6 + seed;
  let hipY = 0.92, lHip = 0, rHip = 0, lKnee = 0, rKnee = 0, lSh = 0.05, rSh = 0.05, lShZ = 0.14, rShZ = -0.14, lEl = -0.15, rEl = -0.15, spine = 0, head = 0, bodyRotX = 0, liftY = 0;
  switch (pose) {
    case 'walk': { const a = Math.sin(ph); lHip = a * 0.45; rHip = -a * 0.45; lKnee = Math.max(0, -a) * 0.7; rKnee = Math.max(0, a) * 0.7; lSh = -a * 0.4; rSh = a * 0.4; break; }
    case 'sit': hipY = 0.16; lHip = rHip = -1.45; lKnee = rKnee = 1.75; lSh = rSh = -0.5; lEl = rEl = -0.9; spine = 0.1; head = 0.15 + Math.sin(t * 0.7 + seed) * 0.05; break;
    case 'kneel': hipY = 0.55; lHip = -1.4; lKnee = 1.5; rHip = 0.1; rKnee = 1.55; lSh = rSh = -0.7; lEl = rEl = -0.6; spine = -0.25; head = -0.3; break;
    case 'lie': bodyRotX = -Math.PI / 2; liftY = 0; lSh = rSh = 0; break;
    case 'prone': bodyRotX = Math.PI / 2; liftY = 0.2; lSh = rSh = -2.9 + Math.sin(ph * 0.8) * 0.2; lEl = rEl = -0.3; head = -0.9; break;
    case 'wave': rSh = -2.7 + Math.sin(t * 9 + seed) * 0.25; rShZ = -0.4; rEl = -0.3; break;
    case 'cheer': lSh = -2.8 + Math.sin(t * 7 + seed) * 0.15; rSh = -2.8 - Math.sin(t * 7 + seed) * 0.15; lShZ = 0.3; rShZ = -0.3; break;
    case 'hammer': { const k = (Math.sin(t * 7 + seed) + 1) / 2; rSh = -1.2 - k * 1.3; rEl = -0.4 - k * 0.6; lSh = -1.0; lEl = -0.6; spine = -0.2; break; }
    case 'carry': lSh = rSh = -0.9; lEl = rEl = -0.6; break;
  }
  const sk = skin; const sh = shirt;
  return (
    <group position={[p[0], p[1] + liftY, p[2]]} rotation={[0, rotY, 0]} scale={scale}>
      <group rotation={[bodyRotX, 0, 0]} position={[0, pose === 'lie' || pose === 'prone' ? 0.2 : 0, pose === 'lie' || pose === 'prone' ? -hipY : 0]}>
        <group position={[0, hipY, 0]}>
          {/* legs */}
          {[[-0.1, lHip, lKnee], [0.1, rHip, rKnee]].map(([x, hp, kn], i) => (
            <group key={i} position={[x, 0, 0]} rotation={[hp, 0, 0]}>
              <Limb len={0.46} r={0.075} c={pants} />
              <group position={[0, -0.46, 0]} rotation={[kn, 0, 0]}>
                <Limb len={0.44} r={0.06} c={pants} />
                <mesh position={[0, -0.44, 0.06]} castShadow><boxGeometry args={[0.11, 0.08, 0.26]} />{M('#2a2420', 0.7)}</mesh>
              </group>
            </group>
          ))}
          <mesh position={[0, 0.02, 0]} castShadow><boxGeometry args={[0.32, 0.18, 0.2]} />{M(pants)}</mesh>
          {/* torso */}
          <group rotation={[spine, 0, 0]}>
            <mesh position={[0, 0.33, 0]} castShadow><capsuleGeometry args={[0.165, 0.3, 4, 12]} />{M(sh)}</mesh>
            {vest && <mesh position={[0, 0.33, 0]} scale={[1.05, 1, 1.08]}><capsuleGeometry args={[0.168, 0.26, 4, 12]} /><meshStandardMaterial color="#ff7417" roughness={0.6} emissive="#ff5a00" emissiveIntensity={0.08} /></mesh>}
            {vest && <mesh position={[0, 0.3, 0]} scale={[1.1, 1, 1.12]}><cylinderGeometry args={[0.172, 0.172, 0.04, 16]} /><meshStandardMaterial color="#e8ecef" roughness={0.3} metalness={0.4} emissive="#ffffff" emissiveIntensity={0.15} /></mesh>}
            {/* arms */}
            {[[-0.22, lSh, lShZ, lEl], [0.22, rSh, rShZ, rEl]].map(([x, s, sz, el], i) => (
              <group key={i} position={[x, 0.55, 0]} rotation={[s, 0, sz]}>
                <Limb len={0.3} r={0.055} c={sh} />
                <group position={[0, -0.3, 0]} rotation={[el, 0, 0]}>
                  <Limb len={0.27} r={0.045} c={sk} />
                  <mesh position={[0, -0.29, 0]}><sphereGeometry args={[0.05, 10, 8]} />{M(sk, 0.6)}</mesh>
                  {pose === 'hammer' && i === 1 && <group position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]}><mesh><cylinderGeometry args={[0.015, 0.015, 0.35, 6]} />{M('#6a4a2a')}</mesh><mesh position={[0, 0.17, 0]}><boxGeometry args={[0.12, 0.06, 0.06]} />{M('#555', 0.4, 0.8)}</mesh></group>}
                </group>
              </group>
            ))}
            {/* neck + head */}
            <mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.05, 0.055, 0.1, 10]} />{M(sk, 0.6)}</mesh>
            <group position={[0, 0.76, 0]} rotation={[head, 0, 0]}>
              <mesh scale={[0.92, 1.1, 1]} castShadow><sphereGeometry args={[0.105, 20, 16]} />{M(sk, 0.55)}</mesh>
              <mesh position={[0, 0.0, 0.1]}><sphereGeometry args={[0.022, 8, 6]} />{M(sk, 0.6)}</mesh>
              {[-0.035, 0.035].map((ex) => <mesh key={ex} position={[ex, 0.02, 0.092]}><sphereGeometry args={[0.012, 8, 6]} />{M('#1a1410', 0.3)}</mesh>)}
              {[-0.1, 0.1].map((ex) => <mesh key={ex} position={[ex, 0, 0]} scale={[0.4, 1, 0.7]}><sphereGeometry args={[0.03, 8, 6]} />{M(sk, 0.6)}</mesh>)}
              {helmet ? <group position={[0, 0.045, 0]}>
                <mesh castShadow><sphereGeometry args={[0.13, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={helmet} roughness={0.35} /></mesh>
                <mesh position={[0, 0, 0.02]}><cylinderGeometry args={[0.15, 0.15, 0.015, 24]} /><meshStandardMaterial color={helmet} roughness={0.35} /></mesh>
                {lamp && <mesh position={[0, 0.05, 0.13]}><boxGeometry args={[0.05, 0.035, 0.02]} /><meshStandardMaterial color="#fff" emissive="#fff6d8" emissiveIntensity={8} /></mesh>}
              </group> : <mesh position={[0, 0.035, -0.01]} scale={[1, 0.85, 1.05]}><sphereGeometry args={[0.108, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />{M(hair, 0.9)}</mesh>}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

/** Simple rescue stretcher with an optional person lying on it. */
export const Stretcher: React.FC<{p: V3; rotY?: number; person?: boolean; shirt?: string}> = ({p, rotY = 0, person = true, shirt = '#7a5f4a'}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.7, 0]} castShadow><boxGeometry args={[0.6, 0.05, 2.0]} /><meshStandardMaterial color="#e8642c" roughness={0.6} /></mesh>
    {person && <Human p={[0, 0.74, 0.95]} pose="lie" helmet={null} vest={false} shirt={shirt} />}
    <mesh position={[0, 0.82, 0.1]}><boxGeometry args={[0.62, 0.12, 1.3]} /><meshStandardMaterial color="#d8d4c8" roughness={0.9} /></mesh>
  </group>
);

/* ---------- 2D overlays (reference look: Poppins, dark pills, red/green dots) ---------- */
type Win = {from: number; to?: number};
const vis = (t: number, w: Win) => t >= w.from && (w.to === undefined || t < w.to);

/** Dark pill tag with a status dot: red = danger / hypothetical, green = fact / good news, amber = info. */
export const Tag: React.FC<Win & {text: string; dot?: 'red' | 'green' | 'amber' | 'none'; x?: number; y?: number; size?: number}> = ({text, from, to, dot = 'green', x = 0.5, y = 0.17, size = 34}) => {
  const t = useCurrentFrame() / FPS;
  if (!vis(t, {from, to})) return null;
  const a = easeOut(prog(t, from, 0.25)); const out = to === undefined ? 1 : clamp((to - t) / 0.2);
  const dc = {red: '#ff4b3e', green: '#3ee07a', amber: '#ffb020', none: 'transparent'}[dot];
  return <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) translateY(${(1 - a) * 14}px)`, opacity: a * out}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: POPPINS, fontWeight: 700, fontSize: size, color: '#fff', background: 'rgba(18,22,28,0.78)', padding: '10px 26px', borderRadius: 999, letterSpacing: 1, whiteSpace: 'nowrap', boxShadow: '0 4px 18px rgba(0,0,0,0.35)'}}>
      {dot !== 'none' && <span style={{width: size * 0.42, height: size * 0.42, borderRadius: 99, background: dc, boxShadow: `0 0 12px ${dc}`}} />}
      {text}
    </div>
  </div>;
};

/** Plain uppercase label with a soft shadow (no box), for big facts ("60 METER MALBA"). */
export const Label: React.FC<Win & {text: string; x?: number; y?: number; size?: number; color?: string}> = ({text, from, to, x = 0.5, y = 0.25, size = 52, color = '#fff'}) => {
  const t = useCurrentFrame() / FPS; if (!vis(t, {from, to})) return null;
  const a = easeOut(prog(t, from, 0.3)); const out = to === undefined ? 1 : clamp((to - t) / 0.2);
  return <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${0.92 + 0.08 * a})`, opacity: a * out, textAlign: 'center'}}>
    {text.split('\n').map((l, i) => <div key={i} style={{fontFamily: POPPINS, fontWeight: 800, fontSize: size, color: i === 0 ? color : '#fff', lineHeight: 1.15, whiteSpace: 'nowrap', textShadow: '0 3px 8px rgba(0,0,0,0.8), 0 0 22px rgba(0,0,0,0.5)'}}>{l}</div>)}
  </div>;
};

/** Dashed measuring line between two world points, with a label at the end. */
export const Measure: React.FC<Win & {cam: Cam; a: V3; b: V3; text: string; color?: string}> = ({from, to, cam, a, b, text, color = '#ffffff'}) => {
  const t = useCurrentFrame() / FPS; if (!vis(t, {from, to})) return null;
  const k = easeOut(prog(t, from, 0.6)); const pa = project(cam, a), pb = project(cam, b);
  const ex = pa.x + (pb.x - pa.x) * k, ey = pa.y + (pb.y - pa.y) * k;
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <line x1={pa.x} y1={pa.y} x2={ex} y2={ey} stroke={color} strokeWidth={5} strokeDasharray="16 12" strokeLinecap="round" style={{filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.7))'}} />
    <circle cx={pa.x} cy={pa.y} r={8} fill={color} />
    {k > 0.95 && <text x={pb.x + 20} y={pb.y + 12} fill="#fff" fontFamily={POPPINS} fontWeight={800} fontSize={44} style={{paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.65)', strokeWidth: 8}}>{text}</text>}
  </svg>;
};

/** Pulsing target ring around a world point (who / where). */
export const Ring: React.FC<Win & {cam: Cam; p: V3; r?: number; color?: string; label?: string}> = ({from, to, cam, p, r = 70, color = '#ffffff', label}) => {
  const t = useCurrentFrame() / FPS; if (!vis(t, {from, to})) return null;
  const pr = project(cam, p); const k = easeOut(prog(t, from, 0.35)); const pulse = 1 + 0.06 * Math.sin((t - from) * 6);
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <circle cx={pr.x} cy={pr.y} r={r * (1.6 - 0.6 * k) * pulse} fill="none" stroke={color} strokeWidth={9} opacity={k} style={{filter: 'drop-shadow(0 0 8px rgba(0,0,0,0.6))'}} />
    {label && <text x={pr.x} y={pr.y - r - 28} textAnchor="middle" fill="#fff" fontFamily={POPPINS} fontWeight={800} fontSize={40} opacity={k} style={{paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.65)', strokeWidth: 8}}>{label}</text>}
  </svg>;
};
