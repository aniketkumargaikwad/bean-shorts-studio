import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, V3, cameraAt, clamp, easeIn, easeInOut, easeOut, lerp, pop, prog, shotOf} from '../engine/kit';
import {Arrow3D, Bean3D, Box, CameraRig, City, Lights, Trees} from '../engine/World';
import {Banner, BigText, Burst, Counter, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, LightLeak, StarBurst} from '../engine/Motion';
import {Look, procTex} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const TZ = -1.4; // tower centre z (ground cross-section face is z = 0)
const VIS = 1.6; // visual exaggeration of the real lean angle
const rad = (deg: number) => (deg * VIS * Math.PI) / 180;

/** Camera that puts world height yTop at screen y `top` and the ground line at screen y gy. */
const fr = (yTop: number, gy: number, sx = 3, elev = 1.5, lx = 0.4, top = 0.37): {pos: V3; look: V3; dist: number} => {
  const H = yTop / (gy - top); const dist = H / 0.7677; const ly = yTop - (0.5 - top) * H;
  return {pos: [lx + sx, ly + elev, TZ + dist], look: [lx, ly, TZ], dist};
};
const key = (shot: string, f: {pos: V3; look: V3; dist: number}, drift: [number, number] = [0, 0], cut = false): CamKey =>
  ({shot, pos: f.pos, look: f.look, drift: [drift[0], drift[1], -f.dist * 0.08], cut});

const FULL = 8.6, LOW = 3.6;
/** full-tower framing: top at screen 0.335, ground at 0.70 */
const fw = (sx = 3, elev = 1.5, lx = 0.4) => fr(FULL, 0.7, sx, elev, lx, 0.335);
const camKeys: CamKey[] = [
  key('hook', fw(5, 2), [-2, 0]),
  key('why', fw(3, 1.5), [-1, 0]),
  key('rock', fw(-5, 2), [3, 0], true),
  key('clay', fr(LOW, 0.6, 4, 1), [-1.5, 0], true),
  key('found', fr(LOW, 0.56, 2, 0.5), [-0.5, 0]),
  key('sink', fr(LOW, 0.6, 5, 1), [-2, 0]),
  key('stop', fr(LOW, 0.6, -4, 1.5), [3, 0]),
  key('saved', fr(LOW, 0.62, 0, 1), [0, 0]),
  key('squeeze', fr(LOW, 0.5, 2, 0.5), [-1, 0], true),
  key('consol', fr(LOW, 0.52, -1, 0.5), [1, 0]),
  key('topple', fr(FULL, 0.62, 4, 2, 1.5), [-1, 0], true),
  key('restart', fw(-4, 2), [2, 0], true),
  key('curve', fw(5, 1), [-2, 0]),
  key('grow', fw(3, 2), [-1, 0], true),
  key('deg', fw(0, 1.5), [1, 0]),
  key('closed', fw(-3, 1.5), [1, 0]),
  {shot: 'drill', pos: [-2.6, 0.2, 13], look: [-3.0, -0.4, TZ], drift: [0.6, 0, -1], cut: true},
  {shot: 'pull', pos: [-2.2, 0.1, 12], look: [-2.8, -0.4, TZ], drift: [0.4, 0, -0.8]},
  key('sank', fw(-3, 1.5), [2, 0], true),
  key('underx', fw(2, 1.5), [-1, 0]),
  key('end', fw(6, 2), [-3, 0], true),
  key('still', fw(2, 2), [-1, 0]),
];

/* ---------- the tower: 8 tiers (ground floor, 6 galleries, belfry) ---------- */
const TIERS = [
  {h: 1.3, r: 1.18, cr: 1.24, nc: 14, rc: 0.07},
  ...Array.from({length: 6}, () => ({h: 0.92, r: 0.98, cr: 1.2, nc: 16, rc: 0.06})),
  {h: 0.8, r: 0.74, cr: 0.86, nc: 12, rc: 0.05},
];
const tierY = TIERS.reduce<number[]>((a, tr, i) => [...a, i === 0 ? 0 : a[i - 1] + TIERS[i - 1].h], []);

const Tier: React.FC<{i: number; s: number; curve: number; glow: number; ghost?: boolean}> = ({i, s, curve, glow, ghost}) => {
  const tr = TIERS[i];
  const dx = -curve * 0.075 * Math.pow(Math.max(0, i - 2), 1.5);
  const col = ghost ? '#ff4b4b' : '#f4efe4';
  const core = ghost ? '#ff4b4b' : '#ddd5c4';
  const mat = (c: string, map = false) => (
    <meshStandardMaterial color={c} roughness={0.55} metalness={0} map={map && !ghost ? procTex('stone', 3, 1) : undefined}
      emissive={glow > 0 ? '#ffc83d' : '#000'} emissiveIntensity={glow} transparent={ghost} opacity={ghost ? 0.5 : 1} depthWrite={!ghost} />
  );
  return (
    <group position={[dx, tierY[i], 0]} scale={[s, s, s]}>
      <mesh position={[0, tr.h / 2, 0]} castShadow={!ghost} receiveShadow><cylinderGeometry args={[tr.r, tr.r, tr.h, 32]} />{mat(core, true)}</mesh>
      {Array.from({length: tr.nc}, (_, k) => {
        const a = (k / tr.nc) * Math.PI * 2;
        return <mesh key={k} position={[Math.cos(a) * tr.cr, tr.h / 2, Math.sin(a) * tr.cr]} castShadow={!ghost}><cylinderGeometry args={[tr.rc, tr.rc, tr.h - 0.1, 8]} />{mat(col)}</mesh>;
      })}
      <mesh position={[0, tr.h - 0.04, 0]} castShadow={!ghost}><cylinderGeometry args={[tr.cr + 0.08, tr.cr + 0.08, 0.1, 32]} />{mat(col)}</mesh>
      {i === 0 && <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[tr.cr + 0.1, tr.cr + 0.12, 0.1, 32]} />{mat(col)}</mesh>}
      {i === TIERS.length - 1 && <mesh position={[0, tr.h + 0.08, 0]}><cylinderGeometry args={[0.55, tr.cr + 0.05, 0.16, 24]} />{mat(core)}</mesh>}
    </group>
  );
};

const Tower: React.FC<{pops: number[]; curve: number[]; glow?: number[]; ghost?: boolean; slabGlow?: number; hideSlab?: boolean}> = ({pops, curve, glow = [], ghost, slabGlow = 0, hideSlab}) => (
  <group>
    {!ghost && !hideSlab && <Box p={[0, -0.25, 0]} s={[2.9, 0.5, 2.85]} c="#b9b2a3" tex="stone" e="#ffc83d" ei={slabGlow} />}
    {pops.map((s, i) => (s > 0.001 ? <Tier key={i} i={i} s={s} curve={curve[i] ?? 0} glow={glow[i] ?? 0} ghost={ghost} /> : null))}
  </group>
);

/* ---------- ground cross-section ---------- */
const Ground: React.FC<{rock: boolean; firm: number}> = ({rock, firm}) => {
  const layers = rock
    ? [{h: 0.5, c: '#8a8d93'}, {h: 3, c: '#7f8288'}, {h: 3.5, c: '#73767c'}, {h: 4, c: '#6a6d73'}, {h: 14, c: '#5f6268'}]
    : [{h: 0.5, c: '#7a5a3a'}, {h: 2.5, c: '#a38a68'}, {h: 3.5, c: `rgb(${Math.round(lerp(132, 98, firm))},${Math.round(lerp(146, 104, firm))},${Math.round(lerp(158, 108, firm))})`}, {h: 4, c: '#c4a66e'}, {h: 14, c: '#9c7f55'}];
  let y = 0;
  return (
    <group>
      {layers.map((l, i) => {
        const mid = y - l.h / 2; y -= l.h;
        return <Box key={i} p={[0, mid, -30]} s={[60, l.h, 60]} c={l.c} r={1} tex={rock ? 'stone' : 'soil'} tile={3} />;
      })}
      <Box p={[0, 0.05, -30]} s={[60, 0.1, 60]} c={rock ? '#9b9ea4' : '#7cc457'} r={1} tex={rock ? 'stone' : 'grass'} tile={4} />
    </group>
  );
};

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const f = Math.round(t * FPS);
  const S = (id: string) => shotOf(tl, id).s;
  const cam = cameraAt(tl, camKeys, t);
  const inShot = (a: string, b?: string) => t >= S(a) && t < (b ? S(b) : 1e9);
  const rock = inShot('rock', 'clay');

  // ---- lean (real degrees), sink, tiers ----
  let lean = 4, sinkY = 0.3, shake = 0;
  const all = TIERS.map(() => 1);
  let pops = all, curve = TIERS.map((_, i) => (i >= 3 ? 1 : 0));
  if (t < S('why')) {
    const p = easeIn(prog(t, 0.4, S('why') - 0.4));
    lean = 4 + 14 * p; shake = 0.25 * p;
  } else if (t < S('rock')) {
    lean = 4 + 14 * (1 - easeOut(prog(t, S('why'), 0.35)));
    if (t - S('why') < 0.35) shake = 0.15;
  } else if (rock) {
    lean = 0; sinkY = 0; curve = all.map(() => 0);
    pops = TIERS.map((_, i) => pop(f, S('rock') + 0.15 + i * 0.22));
  } else if (t < S('restart')) {
    pops = TIERS.map((_, i) => (i < 3 ? pop(f, S('clay') + 0.3 + i * 0.35) : 0));
    lean = 2 * easeOut(prog(t, S('sink') + 0.3, 2));
    sinkY = 0.25 * easeOut(prog(t, S('sink') + 0.2, 2));
  } else {
    pops = TIERS.map((_, i) => (i < 3 ? 1 : pop(f, S('restart') + 0.4 + (i - 3) * 0.28)));
    sinkY = 0.25 + 0.05 * easeOut(prog(t, S('grow'), 3));
    lean = 2 + 3.5 * easeInOut(prog(t, S('grow'), S('closed') - S('grow')));
    if (t >= S('sank')) lean = 5.5 - 1.5 * easeInOut(prog(t, S('sank') + 0.2, 2.6));
  }
  const tierGlow = TIERS.map((_, i) => (inShot('curve', 'grow') && i >= 3 ? 0.35 + 0.2 * Math.sin(t * 8) : 0));
  const slabGlow = inShot('found', 'sink') ? 0.45 + 0.3 * Math.sin(t * 8) : 0;

  // clay gets firmer while the builders wait
  const firm = clamp((t - S('stop')) / (S('consol') + 1 - S('stop')));
  const consolGlow = inShot('consol', 'topple');

  // ghost tower toppling (what would have happened)
  const gT = prog(t, S('topple') + 0.9, 1.6);
  const ghost = inShot('topple', 'restart');

  // drilling
  const drill = t >= S('drill') && t < S('end');
  const dp = easeOut(prog(t, S('drill') + 0.3, 1.4));
  const A: V3 = [-4.4, 0.15, 0.06], B: V3 = [-1.3, -0.95, 0.06];
  const pipes = [0, 1, 2].map((k) => {
    const bx = B[0] + k * 0.15, by = B[1] - k * 0.32;
    const ex = lerp(A[0], bx, dp), ey = lerp(A[1], by, dp);
    const len = Math.hypot(ex - A[0], ey - A[1]);
    return {mid: [(A[0] + ex) / 2, (A[1] + ey) / 2, 0.06 + k * 0.01] as V3, len, ang: Math.atan2(ey - A[1], ex - A[0]), bx, by};
  });
  const pulling = t >= S('pull') && t < S('underx');
  const pileH = 0.08 + 0.5 * prog(t, S('pull'), S('underx') - S('pull'));

  // water squeezed out
  const water = inShot('squeeze', 'topple');

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={42} />
      <Lights sun={[12, 30, 18]} intensity={2.5} shadowSize={20} />
      <fog attach="fog" args={['#dfeaf2', 70, 160]} />
      <Ground rock={rock} firm={firm} />
      {!rock && <>
        <City z0={-30} z1={-70} x={60} n={50} maxH={5} />
        <Trees n={24} xr={30} z0={-12} z1={-30} avoid={6} />
      </>}
      {/* soft-clay highlight on the cut face */}
      {consolGlow && <mesh position={[0, -4.75, 0.03]}><planeGeometry args={[30, 3.4]} /><meshBasicMaterial color="#ffc83d" transparent opacity={0.22 + 0.12 * Math.sin(t * 8)} /></mesh>}
      {inShot('sink', 'stop') && <mesh position={[1.6, -1.6, 0.03]}><planeGeometry args={[2.6, 2.8]} /><meshBasicMaterial color="#ff3b3b" transparent opacity={0.25 + 0.15 * Math.sin(t * 9)} /></mesh>}
      {/* tower */}
      <group position={[0, -sinkY, TZ]} rotation={[0, 0, -rad(lean)]}>
        <Tower pops={pops} curve={curve} glow={tierGlow} slabGlow={slabGlow} hideSlab={lean > 6} />
      </group>
      {ghost && gT >= 0 && <group position={[1.2, -sinkY, TZ]} rotation={[0, 0, -rad(2) - easeIn(gT) * 1.25]}>
        <group position={[-1.2, 0, 0]}><Tower pops={all.map((_, i) => (i < 3 ? 0 : pop(f, S('topple') + 0.1 + (i - 3) * 0.12)))} curve={all.map(() => 0)} ghost /></group>
      </group>}
      {/* weight pushing down */}
      {water && <Arrow3D p={[0, 6 - 0.3 * Math.abs(Math.sin(t * 5)), TZ]} len={2} rotZ={-Math.PI / 2} color="#ff8a3d" r={0.16} />}
      {water && Array.from({length: 16}, (_, k) => {
        const u = ((t - S('squeeze')) * 0.55 + k / 16) % 1;
        const x = -3.2 + (k % 8) * 0.9 + 0.2 * Math.sin(k * 7);
        const y = lerp(-6, 0.2, u);
        return <mesh key={k} position={[x, y, 0.15]}><sphereGeometry args={[0.16, 14, 10]} /><meshStandardMaterial color="#4fb4ff" emissive="#4fb4ff" emissiveIntensity={0.5} transparent opacity={0.9 * (1 - u * u)} /></mesh>;
      })}
      {/* drilling rig + pipes on the high (north) side */}
      {drill && <>
        <Box p={[-4.9, 0.5, 0.3]} s={[0.9, 0.8, 0.6]} c="#e0a020" m={0.3} r={0.5} tex="metal" />
        {pipes.map((p, k) => p.len > 0.05 && <mesh key={k} position={p.mid} rotation={[0, 0, p.ang - Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, p.len, 10]} /><meshStandardMaterial color="#9aa1aa" metalness={0.6} roughness={0.35} /></mesh>)}
        {t >= S('pull') && pipes.map((p, k) => <mesh key={'h' + k} position={[p.bx + 0.25, p.by, 0.05]}><circleGeometry args={[0.22 * prog(t, S('pull') + k * 0.3, 1.2), 16]} /><meshBasicMaterial color="#2b1d12" /></mesh>)}
        {pulling && Array.from({length: 7}, (_, k) => {
          const u = ((t - S('pull')) * 0.7 + k / 7) % 1; const p = pipes[k % 3];
          return <Box key={'c' + k} p={[lerp(p.bx, A[0], u), lerp(p.by, A[1], u) + 0.12, 0.2]} s={[0.2, 0.16, 0.2]} c="#6b4a2f" tex="soil" />;
        })}
        {t >= S('pull') && <mesh position={[-5.7, 0.1 + pileH / 2, 0.2]}><coneGeometry args={[0.7, pileH, 10]} /><meshStandardMaterial color="#6b4a2f" roughness={1} /></mesh>}
      </>}
      {/* tourist doing the classic photo */}
      {t >= S('end') && <Bean3D p={[3.6, 0.1, -0.6]} s={0.75} body="#2f6fd6" hat="cap" t={t} wave rotY={-0.3} />}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#8fc6f0, #f4ead8)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 42, position: [5, 8, 30]}}>
        <Scene tl={tl} t={t} />
        <Look exposure={1.05} />
      </ThreeCanvas>
      <Banner text="This should have FALLEN" to={S('rock')} color="#E3262B" />
      <Icon kind="check" from={S('rock') + 1.9} to={S('clay')} x={0.5} y={0.24} size={170} label="STRAIGHT" />
      <BigText text="1173" sub="PISA" from={S('clay') + 0.05} to={wordT(tl, 'clay', S('clay')) - 0.05} y={0.27} size={150} />
      <Pill text="SOFT, WET CLAY" from={wordT(tl, 'clay', S('clay')) - 0.05} to={S('found')} y={0.3} />
      <BigText text="3 M" sub="FOUNDATION" from={S('found') + 0.3} to={S('sink')} y={0.27} size={150} />
      <Pill text="SINKING" from={S('sink') + 0.3} to={S('stop')} y={0.3} color="#ff6b6b" />
      <BigText text="~100 YEARS" sub="NO BUILDING" from={S('stop') + 0.05} to={S('saved')} y={0.27} size={130} />
      <KineticTitle text="THE PAUSE SAVED IT" accent={['pause', 'saved']} from={S('saved')} to={S('squeeze')} y={0.28} size={110} />
      <Pill text="WATER SQUEEZED OUT" from={wordT(tl, 'water', S('squeeze')) - 0.05} to={S('consol')} y={0.3} size={50} color="#8fd0ff" />
      <Pill text="CONSOLIDATION" from={wordT(tl, 'consolidation') - 0.1} to={S('topple')} y={0.3} />
      <Icon kind="cross" from={wordT(tl, 'toppled') - 0.05} to={S('restart')} x={0.5} y={0.3} size={200} />
      <LightLeak at={S('restart') - 0.3} dur={0.9} />
      <Pill text="TALLER ON THE LOW SIDE" from={wordT(tl, 'taller') - 0.1} to={S('curve')} y={0.3} size={48} />
      <Pill text="CURVED LIKE A BANANA" from={wordT(tl, 'curved') - 0.1} to={S('grow')} y={0.3} size={50} />
      <BigText text="5.5°" sub="1990" from={wordT(tl, 'five', S('deg')) - 0.05} to={S('closed')} y={0.27} size={160} />
      <Pill text="CLOSED" from={S('closed') + 0.1} to={S('drill')} y={0.3} color="#ff6b6b" />
      <Pill text="HIGH SIDE" from={S('drill') + 0.1} to={S('pull')} x={0.38} y={0.3} />
      <DrawArrow d="M400,640 C520,700 620,820 700,960" from={S('drill') + 0.3} dur={0.6} to={S('pull') + 0.4} />
      <Pill text="SOIL OUT" from={wordT(tl, 'soil', S('pull')) - 0.05} to={S('sank')} x={0.38} y={0.3} color="#d9a066" />
      <Counter fromVal={0} toVal={40} suffix=" CM" from={S('sank') + 0.4} to={S('underx')} dur={2.4} y={0.28} size={140} />
      <Pill text="UNDER-EXCAVATION" from={S('underx') + 0.05} to={S('end')} y={0.3} />
      <StarBurst at={S('underx') + 0.05} y={0.3} r={380} n={12} />
      <BigText text="2001" sub="REOPENED" from={S('end') + 0.05} to={S('still')} y={0.27} size={150} />
      <Burst at={S('end') + 0.05} y={0.27} r={280} />
      <KineticTitle text="STILL LEANING. NOT FALLING." accent={['leaning', 'falling']} from={S('still')} y={0.28} size={100} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.4}, {at: S('why'), name: 'impact', vol: 0.75}, {at: S('why') + 0.05, name: 'whoosh', vol: 0.5}];
  tl.shots.slice(2).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  for (let i = 0; i < 8; i++) out.push({at: S('rock') + 0.15 + i * 0.22, name: 'pop', vol: 0.3});
  out.push({at: S('rock') + 1.9, name: 'ding', vol: 0.4});
  out.push({at: S('clay') + 0.05, name: 'pop', vol: 0.45});
  for (let i = 0; i < 3; i++) out.push({at: S('clay') + 0.3 + i * 0.35, name: 'thud', vol: 0.45});
  out.push({at: wordT(tl, 'clay', S('clay')) - 0.05, name: 'pop', vol: 0.45}, {at: S('found') + 0.3, name: 'stamp', vol: 0.55});
  out.push({at: S('sink') + 0.3, name: 'blip', vol: 0.4});
  for (let k = 0; k < 10; k++) out.push({at: S('stop') + 0.05 + k * 0.14, name: 'tick', vol: 0.28});
  out.push({at: S('saved'), name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'water', S('squeeze')) - 0.05, name: 'pop', vol: 0.4}, {at: wordT(tl, 'consolidation') - 0.1, name: 'ding', vol: 0.45});
  out.push({at: S('topple') + 0.9, name: 'riser', vol: 0.35}, {at: S('topple') + 2.5, name: 'impact', vol: 0.75}, {at: wordT(tl, 'toppled') - 0.05, name: 'stamp', vol: 0.55});
  for (let i = 3; i < 8; i++) out.push({at: S('restart') + 0.4 + (i - 3) * 0.28, name: 'thud', vol: 0.4});
  out.push({at: wordT(tl, 'taller') - 0.1, name: 'pop', vol: 0.4}, {at: wordT(tl, 'curved') - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('grow'), name: 'riser', vol: 0.3}, {at: wordT(tl, 'five', S('deg')) - 0.05, name: 'stamp', vol: 0.6}, {at: S('closed') + 0.1, name: 'thud', vol: 0.55});
  out.push({at: S('drill') + 0.1, name: 'pop', vol: 0.4});
  for (let k = 0; k < 8; k++) out.push({at: S('drill') + 0.3 + k * 0.18, name: 'tick', vol: 0.3});
  out.push({at: wordT(tl, 'soil', S('pull')) - 0.05, name: 'pop', vol: 0.4});
  for (let k = 0; k < 12; k++) out.push({at: S('sank') + 0.4 + k * 0.2, name: 'tick', vol: 0.28});
  out.push({at: S('underx') + 0.05, name: 'ding', vol: 0.5});
  out.push({at: S('end') + 0.05, name: 'impact', vol: 0.6}, {at: S('still'), name: 'stamp', vol: 0.55});
  return out;
};

export const pisatower: EpisodeModule = {Visual, sfx};
