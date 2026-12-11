/* Toon kit (the look of reference "video 3"): cel shading in a few flat tone bands, ink outlines drawn as
   inverted hulls, and 3D "bean doll" characters whose faces are drawn (the same moods as the 2D Doodle cast).
   Wrap a set in <CelCtx.Provider value> and every World.Box / Sets.Floor inside renders cel-shaded with ink. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {V3} from './kit';
import {DHair, DMood, DPose} from './Doodle';
import {monaTex} from './Sets';

export {CelCtx, INK, toonGrad, inkMat} from './CelCore';
import {INK, toonGrad, inkMat} from './CelCore';

/** A cel-shaded mesh with an ink outline. */
export const TMesh: React.FC<{geometry: THREE.BufferGeometry; color: string; p?: V3; rot?: V3; scale?: V3 | number; map?: THREE.Texture; ink?: number; shadow?: boolean; emissive?: string; ei?: number; o?: number}> = ({geometry, color, p, rot, scale, map, ink = 0.0045, shadow = true, emissive, ei = 0, o = 1}) => (
  <group position={p} rotation={rot} scale={scale as any}>
    <mesh geometry={geometry} castShadow={shadow} receiveShadow>
      <meshToonMaterial color={color} map={map} gradientMap={toonGrad()} emissive={emissive || '#000'} emissiveIntensity={ei} transparent={o < 1} opacity={o} />
    </mesh>
    {ink > 0 && o > 0.6 && <mesh geometry={geometry} material={inkMat(ink)} />}
  </group>
);

const _g = new Map<string, THREE.BufferGeometry>();
const geo = (key: string, make: () => THREE.BufferGeometry) => { let g = _g.get(key); if (!g) { g = make(); _g.set(key, g); } return g; };
export const sphereGeo = () => geo('sphere', () => new THREE.SphereGeometry(1, 40, 28));
const cylGeo = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 14, 1));
const coneGeo = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 14, 1));

/** A limb segment (cylinder) from a to b. */
const Seg: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; color: string}> = ({a, b, r, color}) => {
  const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  return <group position={mid} quaternion={q}><mesh geometry={cylGeo()} scale={[r, len, r]} castShadow><meshToonMaterial color={color} gradientMap={toonGrad()} /></mesh></group>;
};

/* ---------- faces: drawn on the head as a texture (front of the sphere = u 0.25) ---------- */
const _faces = new Map<string, THREE.CanvasTexture>();
type FaceOpts = {mood: DMood; blink: boolean; talk: number; mustache?: boolean; glasses?: boolean; skin: string; look: number};
const faceTex = (o: FaceOpts) => {
  const key = JSON.stringify(o);
  let t = _faces.get(key);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!;
  g.fillStyle = o.skin; g.fillRect(0, 0, 1024, 512);
  g.translate(256, 262); g.scale(1.9, 1.9);  // doodle face units (head radius 86) -> sphere texture
  g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5;
  const P = (d: string, fill?: string, stroke = true) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) g.stroke(p); };
  const ex = 30, ey = -4, lk = o.look * 9, m = o.mood;
  const browT: Record<DMood, number> = {neutral: 0, smug: -6, happy: 0, shock: 0, worried: 12, angry: -16, wince: -10, bored: 0, sly: -10, cry: 14, sweat: 10};
  const browY = ey - (m === 'shock' ? 32 : 24);
  P(`M${-ex - 14},${browY + browT[m] * 0.5} L${-ex + 14},${browY - browT[m] * 0.5}`);
  P(`M${ex - 14},${browY - browT[m] * 0.5} L${ex + 14},${browY + browT[m] * 0.5}`);
  if (o.blink || m === 'happy') [-ex, ex].forEach((cx) => P(m === 'happy' ? `M${cx - 11},${ey + 3} q11,-13 22,0` : `M${cx - 11},${ey} h22`));
  else if (m === 'wince') { P(`M${-ex - 12},${ey - 8} l18,8 l-18,8`); P(`M${ex + 12},${ey - 8} l-18,8 l18,8`); }
  else if (m === 'shock' || m === 'sweat' || m === 'worried') [-ex, ex].forEach((cx) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, ey, m === 'shock' ? 18 : 14, 0, 7); g.fill(); g.lineWidth = 4.5; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(cx + lk, ey + 1, 5, 0, 7); g.fill(); g.lineWidth = 5; });
  else if (m === 'smug' || m === 'bored' || m === 'sly') [-ex, ex].forEach((cx) => { P(`M${cx - 14},${ey - 2} h28`); g.fillStyle = INK; g.beginPath(); g.arc(cx + lk + (m === 'sly' ? 6 : 0), ey + 5, 5.5, 0, 7); g.fill(); });
  else if (m === 'cry') [-ex, ex].forEach((cx) => { P(`M${cx - 12},${ey} q12,-10 24,0`); P(`M${cx},${ey + 8} q-7,26 0,40 q7,-14 0,-40`, '#7cc8ff', false); });
  else [-ex, ex].forEach((cx) => { g.fillStyle = INK; g.beginPath(); g.arc(cx + lk, ey, 6.5, 0, 7); g.fill(); });
  if (o.glasses) { g.lineWidth = 4; [-ex, ex].forEach((cx) => { g.beginPath(); g.arc(cx, ey, 20, 0, 7); g.stroke(); }); P(`M${-ex + 20},${ey} h${2 * ex - 40}`); g.lineWidth = 5; }
  const my = 40;
  if (o.talk > 0) P(`M-12,${my} q12,${-6 + 22 * o.talk} 24,0 q-12,${-4 - 6 * o.talk} -24,0`, '#5a1f1f');
  else ({
    neutral: () => P(`M-12,${my} h24`), smug: () => P(`M-18,${my} q20,10 34,-8`), sly: () => P(`M-16,${my + 2} q18,6 32,-6`),
    happy: () => P(`M-22,${my - 6} q22,26 44,0 z`, '#7a2a2a'), shock: () => { g.fillStyle = '#5a1f1f'; g.beginPath(); g.ellipse(0, my + 2, 11, 15, 0, 0, 7); g.fill(); g.stroke(); },
    worried: () => P(`M-16,${my + 4} q8,-8 16,0 t16,0`), sweat: () => P(`M-16,${my + 4} q8,-8 16,0 t16,0`), angry: () => P(`M-18,${my + 6} q18,-14 36,0`),
    wince: () => P(`M-20,${my} h40`), bored: () => P(`M-14,${my + 2} h20`), cry: () => P(`M-18,${my + 8} q18,-16 36,0`),
  } as Record<DMood, () => void>)[m]();
  if (o.mustache) { g.lineWidth = 3; P(`M-30,${my - 12} q14,-14 30,-2 q16,-12 30,2 q-14,10 -30,2 q-16,8 -30,-2 z`, '#3a2a20'); }
  if (m === 'sweat' || m === 'worried') { g.lineWidth = 3; P(`M74,-52 q12,20 0,30 q-12,-10 0,-30`, '#8fd3ff'); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (_faces.size > 300) _faces.clear();
  _faces.set(key, t);
  return t;
};

/* ---------- the bean doll ---------- */
export type DollPose = DPose | 'tiptoe' | 'wave' | 'shh' | 'fold';
export type DollHold = 'mona' | 'pipe' | 'paper' | 'plank' | 'box' | 'phone';
export type DollProps = {
  p: V3; rotY?: number; t: number; mood?: DMood; pose?: DollPose; hair?: DHair; hairColor?: string; shirt?: string; pants?: string; skin?: string;
  mustache?: boolean; glasses?: boolean; stripes?: boolean; smock?: boolean; badge?: boolean; tie?: string; talk?: boolean; hold?: DollHold; seed?: number; s?: number; look?: number;
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** About 1.65 m tall, feet on y=0, facing +z. */
export const Doll: React.FC<DollProps> = ({p, rotY = 0, t, mood = 'neutral', pose = 'idle', hair = 'messy', hairColor = '#3a2a20', shirt = '#f2c230', pants = '#2c3550', skin = '#fbf7ef',
  mustache, glasses, stripes, smock, badge, tie, talk, hold, seed = 0, s = 1, look = 0}) => {
  const ph = t * 7 + seed;
  let bob = Math.sin(t * 2.6 + seed) * 0.008, lean = 0, hipY = 0.64, headTilt = 0;
  const sh = {l: V(-0.15, 1.0, 0), r: V(0.15, 1.0, 0)};
  let hl = V(-0.21, 0.62, 0.04), hr = V(0.21, 0.62, 0.04);
  let fl = V(-0.09, 0.02, 0.02), fr = V(0.09, 0.02, 0.02);
  let kneeFwd = 0.04;
  switch (pose) {
    case 'walk': case 'carry': {
      const a = Math.sin(ph);
      fl = V(-0.08, 0.02 + Math.max(0, a) * 0.07, a * 0.17); fr = V(0.08, 0.02 + Math.max(0, -a) * 0.07, -a * 0.17);
      if (pose === 'walk') { hl = V(-0.2, 0.64, -a * 0.18); hr = V(0.2, 0.64, a * 0.18); } else { hl = V(-0.13, 0.86, 0.26); hr = V(0.13, 0.86, 0.26); }
      bob = -Math.abs(a) * 0.02; break;
    }
    case 'tiptoe': {
      const a = Math.sin(t * 3.2 + seed);
      fl = V(-0.08, 0.06 + Math.max(0, a) * 0.12, a * 0.12); fr = V(0.08, 0.06 + Math.max(0, -a) * 0.12, -a * 0.12);
      hl = V(-0.2, 0.92, 0.16); hr = V(0.2, 0.92, 0.16); kneeFwd = 0.12; bob = 0.03 - Math.abs(a) * 0.02; break;
    }
    case 'point': hr = V(0.42, 1.14, 0.28); break;
    case 'shrug': hl = V(-0.36, 0.98, 0.12); hr = V(0.36, 0.98, 0.12); sh.l.y = sh.r.y = 1.04 + Math.sin(t * 5) * 0.01; headTilt = 0.12; break;
    case 'write': hl = V(-0.08, 0.74, 0.26); hr = V(0.08 + Math.sin(t * 16) * 0.03, 0.76, 0.26); lean = 0.08; break;
    case 'armsUp': hl = V(-0.27, 1.5 + Math.sin(ph) * 0.03, 0.04); hr = V(0.27, 1.5 - Math.sin(ph) * 0.03, 0.04); break;
    case 'cuffed': hl = V(-0.05, 0.66, 0.14); hr = V(0.05, 0.66, 0.14); break;
    case 'reach': hl = V(-0.16, 1.62, 0.26); hr = V(0.2, 1.6, 0.26); lean = -0.05; break;
    case 'lean': hl = V(-0.12, 0.72, 0.16); hr = V(0.27, 0.74, 0.05); lean = 0.1; break;
    case 'sit': hipY = 0.42; fl = V(-0.1, 0.02, 0.36); fr = V(0.1, 0.02, 0.36); kneeFwd = 0.32; hl = V(-0.16, 0.6, 0.25); hr = V(0.16, 0.6, 0.25); break;
    case 'phone': hr = V(0.24, 1.3, 0.08); break;
    case 'wave': hr = V(0.3 + Math.sin(t * 9) * 0.07, 1.42, 0.06); break;
    case 'shh': hr = V(0.02, 1.26, 0.34); break;
    case 'fold': hl = V(0.08, 0.86, 0.18); hr = V(-0.08, 0.88, 0.2); break;
  }
  if (mood === 'shock' || mood === 'sweat') bob += Math.sin(t * 38) * 0.004;
  const blink = Math.sin(t * 1.1 + seed * 2.3) > 0.988 && mood !== 'shock';
  const talkK = talk ? Math.max(0, Math.sin(t * 17 + seed)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0;
  const face = faceTex({mood, blink, talk: talk ? Math.round(talkK * 3) / 3 : 0, mustache, glasses, skin, look});
  const hipL = V(-0.07, hipY, 0), hipR = V(0.07, hipY, 0);
  const knee = (h: THREE.Vector3, f: THREE.Vector3) => V((h.x + f.x) / 2, (h.y + f.y) / 2 + 0.02, (h.z + f.z) / 2 + kneeFwd);
  const elbow = (a: THREE.Vector3, b: THREE.Vector3, side: number) => V((a.x + b.x) / 2 + side * 0.05, (a.y + b.y) / 2 - 0.02, (a.z + b.z) / 2 - 0.03);
  const kl = knee(hipL, fl), kr = knee(hipR, fr), el = elbow(sh.l, hl, -1), er = elbow(sh.r, hr, 1);
  const torso = smock ? '#f4f2ec' : shirt;
  const headY = 1.34;
  const stripeTex = useMemo(() => {
    if (!stripes && !tie) return undefined;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d')!;
    g.fillStyle = stripes ? '#f4f2ec' : tie!; g.fillRect(0, 0, 64, 64); g.fillStyle = stripes ? '#1f3f8f' : '#f2c230';
    for (let i = 0; i < 4; i++) { if (stripes) g.fillRect(0, i * 16, 64, 7); else { g.save(); g.translate(0, i * 16); g.rotate(-0.5); g.fillRect(-20, 0, 120, 5); g.restore(); } }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(stripes ? 1 : 1, stripes ? 3 : 2); return tx;
  }, [stripes, tie]);
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, rotY, 0]} scale={s}>
      <group rotation={[lean, 0, 0]}>
        {/* legs, shoes */}
        <Seg a={hipL} b={kl} r={0.022} color={INK} /><Seg a={kl} b={fl} r={0.022} color={INK} />
        <Seg a={hipR} b={kr} r={0.022} color={INK} /><Seg a={kr} b={fr} r={0.022} color={INK} />
        <TMesh geometry={sphereGeo()} color="#26211f" p={[fl.x, fl.y + 0.02, fl.z + 0.04]} scale={[0.05, 0.035, 0.085]} ink={0} />
        <TMesh geometry={sphereGeo()} color="#26211f" p={[fr.x, fr.y + 0.02, fr.z + 0.04]} scale={[0.05, 0.035, 0.085]} ink={0} />
        {/* pants + body */}
        <TMesh geometry={cylGeo()} color={pants} p={[0, hipY + 0.06, 0]} scale={[0.13, 0.14, 0.11]} ink={0.004} />
        <TMesh geometry={sphereGeo()} color={torso} map={stripes ? stripeTex : undefined} p={[0, hipY + 0.24, 0]} scale={smock ? [0.2, 0.33, 0.16] : [0.18, 0.27, 0.14]} />
        {tie && <mesh position={[0, hipY + 0.3, 0.135]} rotation={[-0.25, 0, 0]}><planeGeometry args={[0.05, 0.24]} /><meshToonMaterial map={stripeTex} gradientMap={toonGrad()} side={THREE.DoubleSide} /></mesh>}
        {badge && <TMesh geometry={sphereGeo()} color="#f2c230" p={[-0.08, hipY + 0.36, 0.125]} scale={[0.025, 0.03, 0.01]} ink={0.003} />}
        {/* arms, hands */}
        <Seg a={sh.l} b={el} r={0.02} color={INK} /><Seg a={el} b={hl} r={0.02} color={INK} />
        <Seg a={sh.r} b={er} r={0.02} color={INK} /><Seg a={er} b={hr} r={0.02} color={INK} />
        <mesh position={hl} geometry={sphereGeo()} scale={0.035}><meshToonMaterial color={INK} gradientMap={toonGrad()} /></mesh>
        <mesh position={hr} geometry={sphereGeo()} scale={0.035}><meshToonMaterial color={INK} gradientMap={toonGrad()} /></mesh>
        {pose === 'cuffed' && <mesh position={[0, 0.66, 0.15]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.045, 0.01, 6, 16]} /><meshStandardMaterial color="#9aa4b2" metalness={0.8} roughness={0.3} /></mesh>}
        {hold && <Held kind={hold} at={V((hl.x + hr.x) / 2, (hl.y + hr.y) / 2, (hl.z + hr.z) / 2 + 0.03)} hand={hr} />}
        {/* head */}
        <group position={[0, headY, 0]} rotation={[0, 0, headTilt * Math.sin(t * 5)]}>
          <mesh geometry={sphereGeo()} scale={[0.3, 0.28, 0.28]} castShadow>
            <meshToonMaterial map={face} gradientMap={toonGrad()} />
          </mesh>
          <mesh geometry={sphereGeo()} scale={[0.3, 0.28, 0.28]} material={inkMat(0.005)} />
          <Hair kind={hair} color={hairColor} />
        </group>
      </group>
    </group>
  );
};

const Held: React.FC<{kind: DollHold; at: THREE.Vector3; hand: THREE.Vector3}> = ({kind, at, hand}) => {
  switch (kind) {
    case 'mona': return <group position={at}><mesh><boxGeometry args={[0.36, 0.48, 0.03]} /><meshToonMaterial color="#c99a3a" gradientMap={toonGrad()} /></mesh>
      <mesh position={[0, 0, 0.017]}><planeGeometry args={[0.3, 0.42]} /><meshBasicMaterial map={monaTex()} /></mesh></group>;
    case 'paper': return <TMesh geometry={geo('paper', () => new THREE.BoxGeometry(0.34, 0.24, 0.005))} color="#efe8d6" p={[at.x, at.y + 0.08, at.z + 0.04]} rot={[-0.3, 0, 0]} ink={0.003} />;
    case 'pipe': return <group position={hand} rotation={[0.8, 0, 0.3]}><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.02, 0.02, 0.5, 10]} /><meshToonMaterial color="#8a8f99" gradientMap={toonGrad()} /></mesh></group>;
    case 'plank': return <group position={hand} rotation={[0, 0, 0.1]}><mesh position={[0, 0.3, 0]}><boxGeometry args={[0.08, 0.9, 0.03]} /><meshToonMaterial color="#8a5a34" gradientMap={toonGrad()} /></mesh></group>;
    case 'box': return <TMesh geometry={geo('cbox', () => new THREE.BoxGeometry(0.4, 0.3, 0.3))} color="#c99a5a" p={[at.x, at.y + 0.05, at.z + 0.08]} />;
    case 'phone': return <TMesh geometry={geo('phone', () => new THREE.BoxGeometry(0.05, 0.11, 0.015))} color="#eeeeee" p={[hand.x, hand.y + 0.03, hand.z]} ink={0.003} />;
  }
};

const Hair: React.FC<{kind: DHair; color: string}> = ({kind, color}) => {
  const c = color;
  switch (kind) {
    case 'messy': return <group>{[[-0.12, 0.2, 0.02, 0.4], [-0.04, 0.25, 0.04, 0.15], [0.05, 0.25, 0.02, -0.15], [0.13, 0.2, 0, -0.4], [0, 0.24, -0.08, 0], [-0.08, 0.22, -0.1, 0.3], [0.08, 0.22, -0.1, -0.3]].map(([x, y, z, rz], i) =>
      <TMesh key={i} geometry={coneGeo()} color={c} p={[x, y, z]} rot={[0, 0, rz]} scale={[0.06, 0.14, 0.06]} ink={0.003} />)}
      <TMesh geometry={sphereGeo()} color={c} p={[0, 0.12, -0.03]} scale={[0.29, 0.17, 0.26]} ink={0.004} /></group>;
    case 'side': return <TMesh geometry={sphereGeo()} color={c} p={[0.02, 0.12, -0.03]} rot={[0, 0, -0.2]} scale={[0.3, 0.18, 0.27]} ink={0.004} />;
    case 'curly': return <group>{Array.from({length: 11}, (_, i) => { const a = (i / 11) * Math.PI * 2; return <TMesh key={i} geometry={sphereGeo()} color={c} p={[Math.cos(a) * 0.24, 0.13 + Math.sin(a * 2) * 0.02, Math.sin(a) * 0.2 - 0.04]} scale={0.1} ink={0.003} />; })}
      <TMesh geometry={sphereGeo()} color={c} p={[0, 0.18, -0.04]} scale={[0.26, 0.14, 0.24]} ink={0.004} /></group>;
    case 'bun': return <group><TMesh geometry={sphereGeo()} color={c} p={[0, 0.13, -0.04]} scale={[0.29, 0.16, 0.26]} /><TMesh geometry={sphereGeo()} color={c} p={[0, 0.3, -0.06]} scale={0.09} /></group>;
    case 'kepi': return <group><TMesh geometry={cylGeo()} color="#1f2b55" p={[0, 0.25, -0.01]} scale={[0.22, 0.2, 0.22]} /><TMesh geometry={cylGeo()} color="#d63a3a" p={[0, 0.32, -0.01]} scale={[0.225, 0.04, 0.225]} ink={0} />
      <TMesh geometry={cylGeo()} color="#111" p={[0, 0.16, 0.12]} rot={[0.15, 0, 0]} scale={[0.16, 0.02, 0.16]} ink={0.003} /></group>;
    case 'beret': return <TMesh geometry={sphereGeo()} color="#2a2a2e" p={[-0.03, 0.2, -0.02]} rot={[0, 0, 0.25]} scale={[0.3, 0.08, 0.28]} />;
    case 'bowler': return <group><TMesh geometry={sphereGeo()} color="#2a2522" p={[0, 0.2, 0]} scale={[0.22, 0.17, 0.22]} /><TMesh geometry={cylGeo()} color="#2a2522" p={[0, 0.16, 0]} scale={[0.34, 0.02, 0.34]} /></group>;
    case 'cap': return <group><TMesh geometry={sphereGeo()} color={c} p={[0, 0.16, -0.01]} scale={[0.29, 0.16, 0.27]} /><TMesh geometry={cylGeo()} color={c} p={[0, 0.16, 0.22]} scale={[0.16, 0.02, 0.14]} /></group>;
    default: return null;
  }
};

/** Hides a cut: a dark pillar sweeps across the lens just before and after the cut, like passing behind a wall. */
export const CutWipe: React.FC<{t: number; cuts: number[]; color?: string; w?: number}> = ({t, cuts, color = '#2b2533', w = 0.16}) => {
  const {camera} = useThree();
  const c = cuts.find((x) => Math.abs(t - x) < w);
  if (c === undefined) return null;
  const k = (t - c + w) / (2 * w); // 0..1 across the window
  const f = new THREE.Vector3(); camera.getWorldDirection(f);
  const r = new THREE.Vector3().crossVectors(f, camera.up).normalize();
  const pos = camera.position.clone().add(f.clone().multiplyScalar(0.5)).add(r.multiplyScalar(0.55 - 1.1 * k));
  return <mesh position={pos} quaternion={camera.quaternion}><boxGeometry args={[0.34, 3, 0.05]} /><meshBasicMaterial color={color} /></mesh>;
};
