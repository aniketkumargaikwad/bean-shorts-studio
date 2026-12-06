import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, V3, cameraAt, clamp, easeInOut, easeOut, lerp, pop, prog, shotOf} from '../engine/kit';
import {Bean3D, Box, CameraRig, City, Lights, Trees} from '../engine/World';
import {Banner, BigText, Burst, Counter, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, LightLeak, StarBurst} from '../engine/Motion';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

/* 300 m tower -> 10 world units. Platforms at 57 m, 115 m, 276 m. */
const H = 10, P1 = 1.9, P2 = 3.83, P3 = 9.2, TIP = 10.5;
const halfW = (y: number) => 0.2 + 1.88 * Math.exp(-y / 2.4);
const LEVELS = [0, 0.95, P1, 2.4, 3.1, P2, 4.6, 5.4, 6.2, 7.0, 7.8, 8.5, P3];

/** Camera that puts world height yTop at screen y `top` and the ground line at screen y gy. */
const fr = (yTop: number, gy: number, sx = 3, elev = 1.5, lx = 0, top = 0.36): {pos: V3; look: V3; dist: number} => {
  const Hs = yTop / (gy - top); const dist = Hs / 0.7677; const ly = yTop - (0.5 - top) * Hs;
  return {pos: [lx + sx, ly + elev, dist], look: [lx, ly, 0], dist};
};
const key = (shot: string, f: {pos: V3; look: V3; dist: number}, drift: [number, number] = [0, 0], cut = false): CamKey =>
  ({shot, pos: f.pos, look: f.look, drift: [drift[0], drift[1], -f.dist * 0.07], cut});
const FULL = 11.4;
const fw = (sx = 3, elev = 1.5, lx = 0) => fr(FULL, 0.9, sx, elev, lx, 0.39);

/* the iron bar demo, on its own stand in the plaza */
const LAB: V3 = [0, 2, 0];
const lab = (d: number, sx = 0.6, lx = -0.15): {pos: V3; look: V3; dist: number} => ({pos: [lx + sx, LAB[1] + 0.3, d], look: [lx, LAB[1] - 0.2, 0], dist: d});

const camKeys: CamKey[] = [
  key('hook', fw(6, 2), [-3, 0]),
  key('why', fw(2, 1.5), [-1, 0]),
  key('bar', lab(14), [0, 0], true),
  key('atoms', lab(12.5, 0.3), [0, 0]),
  key('longer', lab(13.8, 0.6, 0), [0, 0]),
  key('term', lab(13.5, -0.6, 0), [0.8, 0]),
  key('stack', fw(5, 2), [-2, 0], true),
  {shot: 'rivets', pos: [3.4, 3.4, 10.5], look: [0, 3.0, 0], drift: [-1.5, 0.3, -0.8], cut: true},
  key('height', fw(-4, 2), [2, 0], true),
  key('summer', fw(4, 2), [-2, 0], true),
  key('stretch', fw(1, 1), [-1, 0]),
  key('winter', fw(-3, 1.5), [1.5, 0], true),
  key('weird', fw(1, 1.5, 1.2), [-0.5, 0], true),
  key('oneside', fw(4, 1.5, 1.6), [-1, 0]),
  key('lean', fw(0, 2, 1.2), [-1, 0], true),
  key('away', fw(-2, 2, 1.0), [1, 0]),
  {shot: 'loop', pos: [3, 15.2, 16.5], look: [0, 8.2, 0], drift: [-1.5, 0, -1]},
  {shot: 'trace', pos: [-2.5, 15.8, 15.5], look: [0, 8.8, 0], drift: [-1, 0, -1]},
  key('crack', fw(4, 2), [-2, 0], true),
  {shot: 'planned', pos: [0.8, 2.4, 10.5], look: [0, 1.9, 2], drift: [-0.6, 0, -0.8], cut: true},
  {shot: 'lattice', pos: [3.2, 6.4, 8.4], look: [0, 5.6, 0], drift: [-1.2, 0.3, -0.5], cut: true},
  {shot: 'harm', pos: [-3.2, 5.8, 8.6], look: [0, 5.4, 0], drift: [1, 0, -0.5]},
  key('end', fw(6, 2.5), [-4, 0], true),
];

/* ---------- tower geometry ---------- */
type Deform = {stretch: number; bx: number; bz: number};
const D = (p: V3, d: Deform): THREE.Vector3 => {
  const k = Math.pow(Math.max(0, p[1]) / H, 2);
  return new THREE.Vector3(p[0] + d.bx * k, p[1] * d.stretch, p[2] + d.bz * k);
};
const UP = new THREE.Vector3(0, 1, 0);

const Beam: React.FC<{a: V3; b: V3; d: Deform; th: number; s?: number; glow?: number; gc?: string; col?: string}> = ({a, b, d, th, s = 1, glow = 0, gc = '#ff7a2a', col = '#7b4a30'}) => {
  if (s <= 0.001) return null;
  const A = D(a, d), B = D(b, d);
  const dir = B.clone().sub(A); const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} scale={[s, s, s]} castShadow receiveShadow>
      <boxGeometry args={[th, len, th]} />
      <meshStandardMaterial color={col} metalness={0.45} roughness={0.5} emissive={gc} emissiveIntensity={glow} />
    </mesh>
  );
};

const FACES: {n: [number, number]; c: (w: number, sd: number) => [number, number]}[] = [
  {n: [1, 0], c: (w, sd) => [w, sd * w]},
  {n: [-1, 0], c: (w, sd) => [-w, sd * w]},
  {n: [0, 1], c: (w, sd) => [sd * w, w]},
  {n: [0, -1], c: (w, sd) => [sd * w, -w]},
];
const CORNERS: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/** The tower. `built` = per level pop scale (0..1), heat = overall glow, faceGlow(n) = glow of the face with normal n, wave = lattice highlight height. */
const Tower: React.FC<{d: Deform; built: number[]; heat: number; heatCol: string; faceGlow: (n: [number, number]) => number; wave?: number; f: number}> = ({d, built, heat, heatCol, faceGlow, wave = -99}) => {
  const out: React.ReactNode[] = [];
  const wv = (y: number) => (Math.abs(y - wave) < 0.8 ? 0.9 * (1 - Math.abs(y - wave) / 0.8) : 0);
  for (let i = 0; i < LEVELS.length - 1; i++) {
    const y0 = LEVELS[i], y1 = LEVELS[i + 1]; const s = built[i] ?? 1;
    if (s <= 0.001) continue;
    const w0 = halfW(y0), w1 = halfW(y1);
    const legTh = y0 < P1 ? 0.42 : lerp(0.2, 0.09, y0 / H);
    // four corner legs
    CORNERS.forEach(([cx, cz], k) => out.push(
      <Beam key={`l${i}${k}`} a={[cx * w0, y0, cz * w0]} b={[cx * w1, y1, cz * w1]} d={d} th={legTh} s={s} glow={heat + wv((y0 + y1) / 2)} gc={wv((y0 + y1) / 2) > 0 ? '#ffc83d' : heatCol} />));
    // X braces on each face (above the arches)
    if (y0 >= P1 - 0.01) FACES.forEach((fc, k) => {
      const g = faceGlow(fc.n) + heat + wv((y0 + y1) / 2); const gc = wv((y0 + y1) / 2) > 0 ? '#ffc83d' : faceGlow(fc.n) > 0 ? '#ff5a1a' : heatCol;
      const [ax, az] = fc.c(w0, -1), [bx, bz] = fc.c(w1, 1), [cx, cz] = fc.c(w0, 1), [dx, dz] = fc.c(w1, -1);
      const th = lerp(0.07, 0.04, y0 / H);
      out.push(<Beam key={`x${i}${k}a`} a={[ax, y0, az]} b={[bx, y1, bz]} d={d} th={th} s={s} glow={g} gc={gc} />);
      out.push(<Beam key={`x${i}${k}b`} a={[cx, y0, cz]} b={[dx, y1, dz]} d={d} th={th} s={s} glow={g} gc={gc} />);
      out.push(<Beam key={`h${i}${k}`} a={[ax, y1 - 0.001, az].map((v, j) => (j === 1 ? v : v * w1 / w0)) as V3} b={[cx * w1 / w0, y1, cz * w1 / w0]} d={d} th={th} s={s} glow={g} gc={gc} />);
    });
    // braces inside each lower leg (makes the legs read as lattice)
    if (y0 < P1) CORNERS.forEach(([cx, cz], k) => {
      const wi0 = w0 - 0.55, wi1 = w1 - 0.38;
      out.push(<Beam key={`i${i}${k}`} a={[cx * w0, y0, cz * w0]} b={[cx * wi1, y1, cz * wi1]} d={d} th={0.14} s={s} glow={heat} gc={heatCol} />);
      out.push(<Beam key={`j${i}${k}`} a={[cx * wi0, y0, cz * wi0]} b={[cx * w1, y1, cz * w1]} d={d} th={0.14} s={s} glow={heat} gc={heatCol} />);
    });
  }
  // platforms + top
  const plat = (y: number, ext: number, idx: number) => {
    const s = built[idx] ?? 1; if (s <= 0.001) return null;
    const c = D([0, y, 0], d); const w = 2 * halfW(y) + ext;
    return <Box key={'pl' + y} p={[c.x, c.y, c.z]} s={[w * s, 0.16, w * s]} c="#6e4630" tex="metal" m={0.4} r={0.5} e={heatCol} ei={heat * 0.5} />;
  };
  out.push(plat(P1, 0.5, 2), plat(P2, 0.35, 5));
  // arches between the legs
  const aS = built[1] ?? 1;
  if (aS > 0.001) FACES.forEach((fc, k) => {
    const c = D([fc.n[0] * halfW(1.0), 0.05, fc.n[1] * halfW(1.0)], d);
    out.push(<mesh key={'ar' + k} position={[c.x, c.y, c.z]} rotation={[0, fc.n[0] !== 0 ? Math.PI / 2 : 0, 0]} scale={[aS, aS * d.stretch, aS]}>
      <torusGeometry args={[1.05, 0.07, 8, 32, Math.PI]} /><meshStandardMaterial color="#7b4a30" metalness={0.45} roughness={0.5} emissive={heatCol} emissiveIntensity={heat} />
    </mesh>);
  });
  const topS = built[LEVELS.length - 2] ?? 1;
  if (topS > 0.001) {
    const c = D([0, P3, 0], d), c2 = D([0, P3 + 0.35, 0], d), c3 = D([0, (P3 + TIP) / 2 + 0.3, 0], d);
    out.push(<Box key="top" p={[c.x, c.y, c.z]} s={[0.75 * topS, 0.14, 0.75 * topS]} c="#6e4630" tex="metal" m={0.4} />);
    out.push(<Box key="cab" p={[c2.x, c2.y, c2.z]} s={[0.4 * topS, 0.5 * topS, 0.4 * topS]} c="#8a5838" m={0.3} e={heatCol} ei={heat} />);
    out.push(<mesh key="sp" position={[c3.x, c3.y, c3.z]} scale={[topS, topS * d.stretch, topS]}><cylinderGeometry args={[0.03, 0.09, TIP - P3 - 0.5, 8]} /><meshStandardMaterial color="#d9d9d9" metalness={0.6} roughness={0.3} /></mesh>);
  }
  return <group>{out}</group>;
};

/* ---------- iron bar demo ---------- */
const IronBar: React.FC<{heat: number; t: number; show: number}> = ({heat, t, show}) => {
  const L0 = 3.4, L = L0 * (1 + 0.16 * heat), x0 = -1.85;
  const rows = 4, cols = 8, sp = L / cols;
  const col = new THREE.Color('#6d737b').lerp(new THREE.Color('#d9541e'), heat).getStyle();
  const amp = 0.02 + 0.07 * heat;
  return (
    <group position={LAB} scale={[show, show, show]}>
      <Box p={[x0 - 0.3, -0.3, 0]} s={[0.5, 2.6, 1.2]} c="#3a3d42" tex="metal" m={0.5} />
      <Box p={[x0 + L / 2, 0, 0]} s={[L, 1.3, 0.9]} c={col} m={0.6} r={0.35} e="#ff5a1a" ei={0.6 * heat} />
      {Array.from({length: rows * cols}, (_, k) => {
        const r = k % rows, c = Math.floor(k / rows);
        const jx = amp * Math.sin(t * 37 + k * 2.1), jy = amp * Math.sin(t * 43 + k * 1.3);
        return <mesh key={k} position={[x0 + sp * (c + 0.5) + jx, -0.45 + r * 0.3 + jy, 0.5]}><sphereGeometry args={[0.11, 14, 10]} />
          <meshStandardMaterial color={heat > 0.3 ? '#ffb347' : '#cfd6de'} emissive="#ff7a2a" emissiveIntensity={heat * 0.8} /></mesh>;
      })}
      {/* flames */}
      {[-1.0, 0, 1.0].map((x, k) => {
        const fl = heat > 0 ? 0.6 + 0.4 * heat + 0.12 * Math.sin(t * 25 + k * 2) : 0;
        return fl > 0 ? <mesh key={'f' + k} position={[x0 + 1.7 + x, -1.25 + 0.25 * fl, 0]} scale={[1, fl, 1]}><coneGeometry args={[0.3, 0.9, 16]} /><meshStandardMaterial color="#ff8a2a" emissive="#ff6a00" emissiveIntensity={2} transparent opacity={0.9} /></mesh> : null;
      })}
      <Box p={[x0 + 1.7, -1.95, 0]} s={[3.0, 0.3, 0.8]} c="#2f3236" tex="metal" m={0.5} />
      {/* ruler: white = cold length, yellow = hot length */}
      <Box p={[x0 + L0 / 2, -0.85, 0.48]} s={[L0, 0.05, 0.05]} c="#ffffff" shadow={false} />
      <Box p={[x0 + L0, -0.7, 0.48]} s={[0.06, 0.35, 0.06]} c="#ffffff" shadow={false} />
      {heat > 0.05 && <Box p={[x0 + L, -0.7, 0.5]} s={[0.08, 0.45, 0.08]} c="#ffc83d" e="#ffc83d" ei={1} shadow={false} />}
    </group>
  );
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const f = Math.round(t * FPS);
  const S = (id: string) => shotOf(tl, id).s;
  const cam = cameraAt(tl, camKeys, t);
  const inShot = (a: string, b?: string) => t >= S(a) && t < (b ? S(b) : 1e9);
  const labOn = inShot('bar', 'stack');

  // ---- seasons: stretch (exaggerated ~x50 for visibility) ----
  let stretch = 1, heat = 0, heatCol = '#ff7a2a';
  if (t < S('bar')) {
    const g = easeInOut(prog(t, 0.2, 1.4)), sh = easeInOut(prog(t, S('why'), 0.6));
    stretch = 1 + 0.07 * g - 0.07 * sh; heat = 0.35 * g * (1 - sh);
  } else if (inShot('summer', 'winter')) {
    const g = easeInOut(prog(t, S('stretch') - 0.3, 1.8));
    stretch = 1 + 0.07 * g; heat = 0.15 + 0.3 * g;
  } else if (inShot('winter', 'weird')) {
    const g = easeInOut(prog(t, S('winter') + 0.2, 1.6));
    stretch = 1.07 - 0.1 * g; heat = 0.25 * g; heatCol = '#4fb4ff';
  } else if (inShot('weird', 'end')) {
    stretch = 0.97 + 0.03 * easeOut(prog(t, S('weird'), 0.6));
  } else if (inShot('end')) {
    const g = easeInOut(prog(t, S('end') + 0.3, 1.6));
    stretch = 1 + 0.05 * g; heat = 0.2 * g;
  }

  // ---- sun + lean ----
  let sunA = 0.35, bend = 0;
  const leanP = easeInOut(prog(t, S('lean') + 0.6, 1.6));
  if (inShot('lean', 'loop')) bend = 1.5 * leanP;
  else if (inShot('loop', 'crack')) { bend = 1.5; sunA = 0.35 - Math.PI * 2 * easeInOut(prog(t, S('loop') + 0.4, S('crack') - S('loop') - 0.8)); }
  else if (inShot('crack', 'planned')) bend = 1.5 * (1 - easeOut(prog(t, S('crack'), 0.8)));
  const sunOn = inShot('weird', 'crack');
  const sunPos: V3 = [Math.cos(sunA) * 4.2, 8.0, Math.sin(sunA) * 4.2];
  const d: Deform = {stretch, bx: -Math.cos(sunA) * bend, bz: -Math.sin(sunA) * bend};
  const faceGlow = (n: [number, number]) => {
    if (!inShot('oneside', 'crack')) return 0;
    const dot = n[0] * Math.cos(sunA) + n[1] * Math.sin(sunA);
    return dot > 0.3 ? (0.35 + 0.25 * Math.sin(t * 8)) * dot : 0;
  };

  // ---- build-up ----
  let built = LEVELS.map(() => 1);
  if (inShot('stack', 'rivets')) built = LEVELS.map((_, i) => pop(f, S('stack') + 0.15 + i * 0.16));
  const wave = inShot('lattice', 'end') ? 1.2 + ((t - S('lattice')) * 3.2) % 9 : -99;

  const winter = inShot('winter', 'weird') || (t >= S('why') && t < S('bar'));
  const shake = t >= S('why') && t < S('why') + 0.25 ? 0.12 : 0;

  // ---- loop trail at the top ----
  const loopP = inShot('loop', 'crack') ? clamp((0.35 - sunA) / (Math.PI * 2)) : 0;
  const topY = P3 * stretch + 0.02;

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={42} />
      <Lights sun={sunOn ? [sunPos[0] * 4, 30, sunPos[2] * 4 + 6] : [12, 30, 18]} intensity={winter ? 1.9 : 2.5} shadowSize={16} />
      <fog attach="fog" args={[winter ? '#dbe6f0' : '#e8eef2', 60, 160]} />
      {/* ground: Champ de Mars */}
      <Box p={[0, -0.25, -10]} s={[90, 0.5, 90]} c={winter ? '#dfe7ea' : '#7cc457'} r={1} tex={winter ? 'concrete' : 'grass'} tile={4} />
      <Box p={[0, 0.02, 0]} s={[7.5, 0.06, 7.5]} c="#d8c9a8" r={0.95} tex="stone" tile={3} />
      <Box p={[0, 0.02, 9]} s={[2.4, 0.06, 12]} c="#d8c9a8" r={0.95} tex="stone" tile={3} />
      <City z0={-35} z1={-80} x={70} n={50} maxH={4} />
      <Trees n={26} xr={26} z0={-6} z1={-28} avoid={6} />
      {!labOn && <Tower d={d} built={built} heat={heat} heatCol={heatCol} faceGlow={faceGlow} wave={wave} f={f} />}
      {labOn && <IronBar heat={easeInOut(prog(t, S('bar') + 0.4, S('term') - S('bar')))} t={t} show={pop(f, S('bar'))} />}
      {/* sun */}
      {sunOn && <mesh position={sunPos}><sphereGeometry args={[0.6, 24, 16]} /><meshStandardMaterial color="#ffd23d" emissive="#ffb000" emissiveIntensity={3} /></mesh>}
      {/* loop traced by the top */}
      {loopP > 0.01 && <mesh position={[0, topY, 0]} rotation={[-Math.PI / 2, 0, -(Math.PI + 0.35)]}>
        <torusGeometry args={[1.5, 0.06, 8, 64, Math.PI * 2 * loopP]} /><meshStandardMaterial color="#ffc83d" emissive="#ffc83d" emissiveIntensity={1.4} />
      </mesh>}
      {/* height line */}
      {inShot('height', 'summer') && (() => {
        const hp = easeOut(prog(t, S('height') + 0.1, 1.2)); const yy = TIP * hp;
        return <group>
          <Box p={[2.9, yy / 2, 0.5]} s={[0.08, Math.max(0.01, yy), 0.08]} c="#ffc83d" e="#ffc83d" ei={1} shadow={false} />
          <Box p={[2.9, yy, 0.5]} s={[0.5, 0.08, 0.08]} c="#ffc83d" e="#ffc83d" ei={1} shadow={false} />
          <Box p={[2.9, 0.05, 0.5]} s={[0.5, 0.08, 0.08]} c="#ffc83d" e="#ffc83d" ei={1} shadow={false} />
        </group>;
      })()}
      {/* summer/winter: growth marker vs. normal height */}
      {inShot('stretch', 'weird') && <>
        <Box p={[0, TIP, 0.02]} s={[2.6, 0.04, 0.04]} c="#ffffff" shadow={false} />
        <Box p={[0, TIP * stretch, 0.04]} s={[2.0, 0.07, 0.07]} c={heatCol === '#4fb4ff' ? '#4fb4ff' : '#ffc83d'} e={heatCol === '#4fb4ff' ? '#4fb4ff' : '#ffc83d'} ei={1} shadow={false} />
      </>}
      {/* snow */}
      {inShot('winter', 'weird') && Array.from({length: 60}, (_, k) => {
        const u = ((t - S('winter')) * 0.25 + k / 60) % 1;
        return <mesh key={'s' + k} position={[-7 + ((k * 37) % 14) + 0.3 * Math.sin(t + k), 13 - u * 13, -3 + ((k * 13) % 9)]}><sphereGeometry args={[0.06, 6, 4]} /><meshBasicMaterial color="#ffffff" /></mesh>;
      })}
      {/* Eiffel's engineers + tourists */}
      {inShot('planned', 'lattice') && <>
        <Bean3D p={[-0.6, 0.05, 3.0]} s={1} body="#2c2c34" hat="top" t={t} wave={t > S('planned') + 0.4} rotY={0.15} />
        <Bean3D p={[0.8, 0.05, 2.8]} s={0.95} body="#5a3a2a" t={t + 1} rotY={-0.2} />
      </>}
      {inShot('end') && <>
        <Bean3D p={[-2.7, 0.05, 1.6]} s={0.85} body="#2f6fd6" hat="cap" t={t} wave rotY={0.2} />
        <Bean3D p={[2.6, 0.05, 1.8]} s={0.85} body="#e67e22" t={t + 2} rotY={-0.2} />
      </>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const winter = (t >= S('winter') && t < S('weird')) || (t >= S('why') + 0.3 && t < S('bar'));
  const summer = (t >= S('summer') && t < S('winter')) || t < S('why') || t >= S('end');
  const bg = winter ? 'linear-gradient(#9fb6cf, #e9eef4)' : summer ? 'linear-gradient(#6fb3ef, #ffe0a8)' : 'linear-gradient(#8fc6f0, #f4ead8)';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: bg}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [5, 8, 30]}}>
        <Scene tl={tl} t={t} />
        <Look exposure={1.05} />
      </ThreeCanvas>
      <Banner text="TALLER IN SUMMER?!" to={S('bar')} color="#E3262B" />
      <Icon kind="check" from={S('why') + 0.1} to={S('bar')} x={0.5} y={0.3} size={180} label="TRUE" />
      <Pill text="HEAT" from={S('bar') + 0.3} to={S('atoms')} y={0.3} color="#ff8a5a" />
      <Pill text="ATOMS SHAKE + PUSH APART" from={S('atoms') + 0.05} to={S('longer')} y={0.3} size={46} />
      <Pill text="LONGER" from={wordT(tl, 'longer') - 0.1} to={S('term')} y={0.3} />
      <KineticTitle text="THERMAL EXPANSION" accent={['thermal', 'expansion']} from={wordT(tl, 'thermal') - 0.05} to={S('stack')} y={0.29} size={110} />
      <BigText text="18,038" sub="IRON PARTS" from={wordT(tl, 'eighteen') - 0.05} to={S('rivets')} y={0.27} size={150} />
      <BigText text="2.5 MILLION" sub="RIVETS" from={wordT(tl, 'rivets') - 0.3} to={S('height')} y={0.27} size={120} />
      <Counter fromVal={0} toVal={300} suffix=" M" from={S('height') + 0.05} to={S('summer')} dur={1.3} y={0.28} size={140} />
      <LightLeak at={S('summer') - 0.3} dur={0.9} />
      <Pill text="SUMMER: IRON WARMS UP" from={S('summer') + 0.15} to={wordT(tl, 'stretches') - 0.1} y={0.3} size={48} color="#ffb36b" />
      <Pill text="STRETCHES UP" from={wordT(tl, 'stretches') - 0.1} to={S('winter')} y={0.3} />
      <Pill text="EXAGGERATED" from={S('stretch')} to={S('weird')} y={0.375} size={30} color="#ffffff" />
      <Pill text="WINTER: SHRINKS" from={wordT(tl, 'shrinks') - 0.6} to={S('weird')} y={0.3} color="#8fd0ff" />
      <KineticTitle text="SUN HITS ONE SIDE" accent={['one', 'side']} from={S('oneside') + 0.05} to={S('lean')} y={0.29} size={100} />
      <Pill text="THAT SIDE STRETCHES MORE" from={S('lean') + 0.1} to={S('away')} y={0.3} size={46} color="#ff8a5a" />
      <Pill text="LEANS AWAY FROM THE SUN" from={wordT(tl, 'leans') - 0.1} to={S('loop')} y={0.3} size={46} />
      <DrawArrow d="M790,720 C690,650 530,650 400,705" from={wordT(tl, 'leans')} dur={0.6} to={S('loop')} />
      <BigText text="15 CM" sub="LOOP AT THE TOP, EVERY SUNNY DAY" from={wordT(tl, 'fifteen') - 0.05} to={S('crack')} y={0.27} size={150} />
      <Icon kind="warn" from={S('crack') + 0.05} to={S('planned')} x={0.5} y={0.3} size={200} label="WHY NO CRACKS?" />
      <Pill text="PLANNED FROM DAY ONE" from={S('planned') + 0.3} to={S('lattice')} y={0.3} size={50} />
      <Pill text="OPEN IRON LATTICE" from={wordT(tl, 'lattice') - 0.2} to={S('harm')} y={0.3} />
      <Icon kind="check" from={wordT(tl, 'harm') - 0.1} to={S('end')} x={0.5} y={0.3} size={180} label="NO HARM" />
      <KineticTitle text="A SLIGHTLY TALLER TOWER" accent={['taller']} from={wordT(tl, 'taller', S('end')) - 0.2} y={0.29} size={100} />
      <StarBurst at={wordT(tl, 'taller', S('end')) - 0.2} y={0.29} r={380} n={12} />
      <Burst at={S('stack') + 0.15} y={0.6} r={260} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.4}, {at: S('why'), name: 'impact', vol: 0.7}, {at: S('why') + 0.1, name: 'ding', vol: 0.4}];
  tl.shots.slice(2).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: S('bar'), name: 'pop', vol: 0.45}, {at: S('bar') + 0.3, name: 'blip', vol: 0.4}, {at: S('atoms') + 0.05, name: 'pop', vol: 0.4});
  for (let k = 0; k < 8; k++) out.push({at: S('atoms') + 0.3 + k * 0.2, name: 'tick', vol: 0.25});
  out.push({at: wordT(tl, 'longer') - 0.1, name: 'pop', vol: 0.45}, {at: wordT(tl, 'thermal') - 0.05, name: 'stamp', vol: 0.6});
  for (let i = 0; i < LEVELS.length; i++) out.push({at: S('stack') + 0.15 + i * 0.16, name: 'thud', vol: 0.3});
  out.push({at: wordT(tl, 'eighteen') - 0.05, name: 'stamp', vol: 0.55}, {at: wordT(tl, 'rivets') - 0.3, name: 'stamp', vol: 0.55});
  for (let k = 0; k < 9; k++) out.push({at: S('height') + 0.05 + k * 0.14, name: 'tick', vol: 0.28});
  out.push({at: S('summer') + 0.15, name: 'pop', vol: 0.4}, {at: S('stretch') - 0.3, name: 'riser', vol: 0.3}, {at: wordT(tl, 'stretches') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: wordT(tl, 'shrinks') - 0.6, name: 'pop', vol: 0.45}, {at: S('weird'), name: 'impact', vol: 0.55});
  out.push({at: S('oneside') + 0.05, name: 'stamp', vol: 0.55}, {at: S('lean') + 0.1, name: 'pop', vol: 0.4}, {at: wordT(tl, 'leans') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('loop') + 0.4, name: 'riser', vol: 0.3}, {at: wordT(tl, 'fifteen') - 0.05, name: 'stamp', vol: 0.6});
  out.push({at: S('crack') + 0.05, name: 'blip', vol: 0.5}, {at: S('planned') + 0.3, name: 'pop', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('lattice') + 0.2 + k * 0.3, name: 'blip', vol: 0.25});
  out.push({at: wordT(tl, 'lattice') - 0.2, name: 'pop', vol: 0.45}, {at: wordT(tl, 'harm') - 0.1, name: 'ding', vol: 0.45});
  out.push({at: wordT(tl, 'taller', S('end')) - 0.2, name: 'impact', vol: 0.65});
  return out;
};

export const eiffelgrows: EpisodeModule = {Visual, sfx};
