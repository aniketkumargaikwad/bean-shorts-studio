import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeIn, easeOut, noise, pop, prog, settle, shotOf} from '../engine/kit';
import {Arrow3D, Box, CameraRig, City, Frustum, GroundSection, Lights, Mountains, Trees} from '../engine/World';
import {Banner, BigText, Burst, Counter, Flash, Icon, Pill} from '../engine/Overlays';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';

const TZ = -3; // tower centre z
const BASE = -1; // tower base y (top of slab)

const wordT = (tl: Timeline, w: string, after = 0) => {
  const x = tl.words.find((k) => k.s >= after && k.w.toLowerCase().replace(/[^\w]/g, '') === w);
  return x ? x.s : after;
};

const camKeys: CamKey[] = [
  {shot: 'land', pos: [16, 7, 30], look: [0, -1, -3], drift: [-4, -1, -4]},
  {shot: 'hazards', pos: [10, 5, 24], look: [0, 0, -3], drift: [-2, 0, -2]},
  {shot: 'dig', pos: [7, 2.5, 15], look: [0, -1.5, -2], drift: [-1, 0, -1], fly: 0.4},
  {shot: 'weight', pos: [0, 3, 19], look: [0, -3, -2], drift: [0, -0.5, -2]},
  {shot: 'piles', pos: [8, 1, 20], look: [0, -5, -2], drift: [-2, 0, -1]},
  {shot: 'depth', pos: [5, -4, 16], look: [1, -6, -2], drift: [-1, 0, -1]},
  {shot: 'pilesLabel', pos: [-6, -2, 17], look: [0, -5.5, -2], drift: [1, 0, -1]},
  {shot: 'slab', pos: [7, 3, 14], look: [0, -1.5, -3], drift: [-1, 0, -1]},
  {shot: 'up', pos: [12, 8, 26], look: [0, 5, -3], drift: [0, 4, 4], fly: 0.5},
  {shot: 'core', pos: [16, 20, 44], look: [0, 20, -3], drift: [-4, 4, 0]},
  {shot: 'columns', pos: [-16, 24, 48], look: [0, 22, -3], drift: [4, 2, 2]},
  {shot: 'wind', pos: [24, 26, 80], look: [0, 25, -3], drift: [-6, 0, -6]},
  {shot: 'sick', pos: [9, 45, 17], look: [0, 44.5, -3], drift: [-2, 0, -2]},
  {shot: 'ball', pos: [5, 44.5, 10], look: [0, 43.5, -3], drift: [-1, -0.5, -1]},
  {shot: 'damperLabel', pos: [-5, 43, 12], look: [0, 43.5, -3], drift: [1, 0, -1]},
  {shot: 'swing', pos: [12, 37, 36], look: [0, 38, -3], drift: [-4, 0, -2]},
  {shot: 'y2015', pos: [3, 44, 10], look: [0, 43.5, -3], drift: [0, 0, -1]},
  {shot: 'finish', pos: [34, 18, 72], look: [0, 24, -3], drift: [-60, 6, 4], fly: 0.9},
  {shot: 'title', pos: [0, 6, 88], look: [0, 27, -3], drift: [0, 2, -6]},
];

const PILES = (() => {
  const out: {x: number; z: number; k: number}[] = [];
  let k = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) out.push({x: -2.4 + c * 0.8, z: -r * 1.5 - (r === 0 ? 0 : 0.2), k: k++});
  return out.sort((a, b) => a.k - b.k);
})();
const COLS: [number, number][] = [[2.1, 1], [2.1, -1], [-2.1, 1], [-2.1, -1], [1, 2.1], [-1, 2.1], [1, -2.1], [-1, -2.1]];
const MODULES = 8;

const Scene: React.FC<{tl: Timeline; t: number; f: number}> = ({tl, t, f}) => {
  const S = (id: string) => shotOf(tl, id);
  const cam = cameraAt(tl, camKeys, t);
  const shake = (t > wordT(tl, 'earthquakes') && t < S('dig').s ? 0.25 : 0) + (prog(t, S('weight').s + 0.6, 0.5) > 0 && prog(t, S('weight').s + 0.6, 0.5) < 1 ? 0.2 : 0)
    + (t > S('title').s && t < S('title').s + 0.4 ? 0.6 : 0);

  // --- foundation ---
  const pitDepth = 2 * easeOut(prog(t, S('dig').s, 0.6));
  const slabH = 1 * easeOut(prog(t, S('slab').s + 0.4, 0.9));

  // --- superstructure ---
  const coreH = 52 * easeOut(prog(t, S('core').s, 1.3));
  const ringsVisible = Math.floor(clamp((t - S('columns').s - 0.6) / 1.8) * 60);

  // --- sway & pendulum ---
  const w = (2 * Math.PI) / 2.4;
  let sway = 0, swingX = 0;
  if (t >= S('wind').s && t < S('ball').s) sway = 0.014 * Math.sin(w * (t - S('wind').s)) * clamp((t - S('wind').s) / 1.2);
  if (t >= S('swing').s && t < S('y2015').s) {
    const tt = t - S('swing').s; const amp = clamp(tt / 0.8) * (1 - 0.55 * clamp((tt - 2.4) / 2));
    sway = 0.012 * Math.sin(w * tt) * amp; swingX = -0.55 * Math.sin(w * tt) * amp;
  }
  if (t >= S('y2015').s && t < S('finish').s) { const tt = t - S('y2015').s; swingX = -0.9 * Math.sin(w * tt) * clamp(tt / 0.6); sway = 0.002 * Math.sin(w * tt); }
  const ballDrop = settle(f, S('ball').s + 0.15);
  const pivotY = 47.2, cable = 3.6;
  const ballY = pivotY - cable + (1 - ballDrop) * 12;
  const windOn = (t >= S('wind').s && t < S('ball').s) || (t >= S('swing').s && t < S('finish').s);

  // --- skin ---
  const skinStart = S('finish').s;
  const modVis = (i: number) => pop(f, skinStart + 0.25 + i * 0.28, 220);
  const baseVis = pop(f, skinStart, 200);
  const spireVis = pop(f, skinStart + 0.25 + MODULES * 0.28, 200);

  const storm = t > S('hazards').s && t < S('dig').s + 0.3 ? 1 : 0;
  // cutaway: fade the front of the structure so the damper is visible in close-ups
  const cut = t >= S('sick').s && t < S('finish').s;
  const op = (z: number) => (cut && z > 0.5 ? 0.1 : 1);

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={40} />
      <Lights />
      <fog attach="fog" args={[storm ? '#7d8ba3' : '#d6ecfb', 90, 260]} />
      <GroundSection pitDepth={pitDepth} pw={3} pd={6} />
      <City />
      <Trees n={36} avoid={6} />
      <Mountains />

      {/* piles drop in, staggered */}
      {PILES.map((p) => {
        const st = S('piles').s + p.k * 0.075;
        const pr = prog(t, st, 0.32);
        if (pr <= 0) return null;
        const y = -6 + (1 - easeIn(pr)) * 18;
        return (
          <mesh key={p.k} position={[p.x, y, TZ + 3 + p.z - 0.001]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 8, 14]} />
            <meshStandardMaterial color={t < S('slab').s ? '#9aa3ad' : '#8c949c'} roughness={0.6} emissive="#ffd23d" emissiveIntensity={t > S('pilesLabel').s && t < S('slab').s ? 0.35 + 0.25 * Math.sin(t * 8) : 0} />
          </mesh>
        );
      })}
      {/* 80 m depth marker */}
      {t > S('depth').s && t < S('slab').s && (
        <group position={[3.5, -2, 0.1]}>
          <Box p={[0, -4 * easeOut(prog(t, S('depth').s, 0.6)), 0]} s={[0.08, 8 * easeOut(prog(t, S('depth').s, 0.6)) + 0.01, 0.08]} c="#ffc83d" e="#ffc83d" ei={0.8} shadow={false} />
          <Box p={[0, 0, 0]} s={[0.6, 0.08, 0.08]} c="#ffc83d" e="#ffc83d" ei={0.8} shadow={false} />
          {prog(t, S('depth').s, 0.6) >= 1 && <Box p={[0, -8, 0]} s={[0.6, 0.08, 0.08]} c="#ffc83d" e="#ffc83d" ei={0.8} shadow={false} />}
        </group>
      )}
      {/* weight arrows pressing on clay */}
      {t > S('weight').s + 0.3 && t < S('piles').s && [-2, 0, 2].map((x, i) => (
        <Arrow3D key={i} p={[x, 2.5 - ((t * 2 + i * 0.3) % 1) * 1.2, 0.3]} len={2} rotZ={-Math.PI / 2} color="#ff3b3b" r={0.16} />
      ))}
      {/* concrete slab */}
      {slabH > 0.01 && <Box p={[0, -2 + slabH / 2, TZ]} s={[5.9, slabH, 5.98]} c="#b9b8b2" r={0.9} tex="concrete" />}

      {/* tower group: pivots at its base for sway */}
      <group position={[0, BASE, TZ]} rotation={[0, 0, -sway]}>
        {/* steel core: 4 posts + rings */}
        {coreH > 0.05 && [[0.9, 0.9], [0.9, -0.9], [-0.9, 0.9], [-0.9, -0.9]].map(([x, z], i) => (
          <Box key={i} p={[x, coreH / 2, z]} s={[0.22, coreH, 0.22]} c="#d24a2a" m={0.3} r={0.5} o={op(z)} />
        ))}
        {coreH > 2 && Array.from({length: Math.floor(coreH / 1.6)}, (_, i) => {
          const y = 1.6 * (i + 1);
          if (y > 40 && y < 47.6) return null;
          return <group key={i}>
            <Box p={[0, y, 0.9]} s={[1.9, 0.14, 0.14]} c="#d24a2a" m={0.3} r={0.5} o={op(0.9)} />
            <Box p={[0, y, -0.9]} s={[1.9, 0.14, 0.14]} c="#d24a2a" m={0.5} r={0.4} />
            <Box p={[0.9, y, 0]} s={[0.14, 0.14, 1.9]} c="#d24a2a" m={0.5} r={0.4} />
            <Box p={[-0.9, y, 0]} s={[0.14, 0.14, 1.9]} c="#d24a2a" m={0.5} r={0.4} />
          </group>;
        })}
        {/* mega columns */}
        {COLS.map(([x, z], i) => {
          const h = 46 * easeOut(prog(t, S('columns').s + 0.2 + i * 0.12, 0.9));
          if (h < 0.05) return null;
          const glow = t < S('wind').s ? 0.5 + 0.3 * Math.sin(t * 9 + i) : 0;
          return <Box key={i} p={[x, h / 2, z]} s={[0.5, h, 0.5]} c="#cfc9bc" r={0.85} tex="concrete" e="#ffc83d" ei={glow} o={op(z)} />;
        })}
        {/* floor rings */}
        {Array.from({length: ringsVisible}, (_, i) => {
          const y = 0.8 * (i + 1); const hw = 2.55;
          if (y > 40.4 && y < 47.6) return null;
          return <group key={'r' + i}>
            <Box p={[0, y, hw]} s={[hw * 2, 0.1, 0.35]} c="#ece8e0" r={0.9} tex="concrete" o={op(hw)} />
            <Box p={[0, y, -hw]} s={[hw * 2, 0.1, 0.35]} c="#ece8e0" r={0.9} tex="concrete" />
            <Box p={[hw, y, 0]} s={[0.35, 0.1, hw * 2]} c="#ece8e0" r={0.9} tex="concrete" />
            <Box p={[-hw, y, 0]} s={[0.35, 0.1, hw * 2]} c="#ece8e0" r={0.9} tex="concrete" />
          </group>;
        })}
        {/* tuned mass damper: pendulum */}
        {t > S('ball').s && (
          <group>
            <Box p={[0, pivotY + 0.2, 0]} s={[2.2, 0.3, 2.2]} c="#555" m={0.6} r={0.4} />
            {[[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5]].map(([dx, dz], i) => {
              const bx = swingX + dx * 0.6, bz = dz * 0.6; const top: [number, number] = [dx * 1.6, dz * 1.6];
              const mx = (bx + top[0]) / 2, my = (ballY + pivotY) / 2, mz = (bz + top[1]) / 2;
              const len = Math.hypot(bx - top[0], ballY - pivotY, bz - top[1]);
              const ax = Math.atan2(bz - top[1], ballY - pivotY), az = Math.atan2(bx - top[0], pivotY - ballY);
              return <mesh key={i} position={[mx, my, mz]} rotation={[ax + Math.PI, 0, az]}><cylinderGeometry args={[0.035, 0.035, len, 6]} /><meshStandardMaterial color="#333" metalness={0.8} roughness={0.3} /></mesh>;
            })}
            <mesh position={[swingX, ballY, 0]} castShadow>
              <sphereGeometry args={[0.85, 48, 32]} />
              <meshStandardMaterial color="#f2b632" metalness={0.35} roughness={0.28} emissive="#b86f00" emissiveIntensity={0.35} />
            </mesh>
            {/* counter-arrows during swing */}
            {t > S('swing').s && t < S('finish').s && Math.abs(swingX) > 0.15 && (
              <Arrow3D p={[swingX + Math.sign(swingX) * 1.0, ballY, 0.9]} len={1.4} rotZ={swingX > 0 ? 0 : Math.PI} color="#ffc83d" r={0.12} />
            )}
          </group>
        )}
        {/* glass skin (pagoda modules) */}
        {baseVis > 0 && <Frustum y={0} h={24 * Math.min(baseVis, 1)} hwBot={3.3} hwTop={2.6} c="#4f9a92" o={0.95} />}
        {Array.from({length: MODULES}, (_, i) => {
          const v = modVis(i); if (v <= 0) return null;
          return <group key={'m' + i} position={[0, 24 + i * 2.75, 0]} scale={[v, v, v]}>
            <Frustum y={0} h={2.75} hwBot={2.25} hwTop={2.95} c={i % 2 ? '#4a948c' : '#56a39a'} o={0.97} />
            <Box p={[0, 2.7, 0]} s={[4.2, 0.08, 4.2]} c="#2c5f59" shadow={false} />
          </group>;
        })}
        {spireVis > 0 && <group scale={[1, spireVis, 1]} position={[0, 24 + MODULES * 2.75, 0]}>
          <Frustum y={0} h={2.2} hwBot={1.9} hwTop={1.3} c="#4f9a92" />
          <mesh position={[0, 6.5, 0]}><cylinderGeometry args={[0.12, 0.35, 9, 8]} /><meshStandardMaterial color="#d8dde0" metalness={0.8} roughness={0.3} /></mesh>
        </group>}
        {/* elevator light streaks */}
        {t > skinStart + 2.8 && [0, 1].map((k) => {
          const y = ((t - skinStart - 2.8) * 22 + k * 25) % 50;
          return <Box key={'e' + k} p={[k ? 1.3 : -1.3, y, 3.35]} s={[0.25, 3, 0.05]} c="#fff6c8" e="#fff2a8" ei={2} shadow={false} o={0.9} />;
        })}
      </group>

      {/* wind */}
      {windOn && Array.from({length: 7}, (_, i) => {
        const ph = ((t * 0.9 + i * 0.37) % 1);
        return <Arrow3D key={'w' + i} p={[-16 + ph * 26, 28 + i * 3.2, TZ + 4 - (i % 3) * 3]} len={4} color="#2fd0ff" r={0.2} o={Math.sin(ph * Math.PI)} />;
      })}
      {/* typhoon swirl in 2015 */}
      {t > S('y2015').s && t < S('finish').s && (
        <group position={[-14, 52, -20]} rotation={[0.3, 0, (t - S('y2015').s) * 2]}>
          {Array.from({length: 18}, (_, i) => {
            const a = i * 0.7, r = 1 + i * 0.5;
            return <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]}><sphereGeometry args={[0.9 + i * 0.1, 8, 6]} /><meshStandardMaterial color="#eef2f7" transparent opacity={0.75} /></mesh>;
          })}
        </group>
      )}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id);
  const storm = t > S('hazards').s && t < S('dig').s + 0.3;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: storm ? 'linear-gradient(#4b5a78, #9aa7bb)' : 'linear-gradient(#5fb4f2 0%, #a8dcff 45%, #e6f5ff 70%)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [16, 7, 30]}}>
        <Scene tl={tl} t={t} f={f} />
        <Look />
      </ThreeCanvas>
      {/* 2D graphics layer */}
      <Banner text="This 660-ton ball saves a skyscraper" to={S('dig').s} />
      <Pill text="TAIPEI, TAIWAN" from={0.4} to={S('hazards').s} y={0.3} color="#ffffff" size={48} />
      <Icon kind="typhoon" from={wordT(tl, 'typhoons')} to={S('dig').s} x={0.3} y={0.33} size={230} label="TYPHOONS" />
      <Icon kind="quake" from={wordT(tl, 'earthquakes')} to={S('dig').s} x={0.7} y={0.33} size={230} label="QUAKES" />
      <BigText text="700,000" sub="TONS" from={wordT(tl, 'seven', S('weight').s)} to={S('piles').s} y={0.32} size={170} />
      <Counter toVal={380} suffix=" PILES" from={S('piles').s + 0.1} to={wordT(tl, 'eighty', S('piles').s) + 0.1} dur={1.4} y={0.3} size={110} />
      <BigText text="80 M" from={wordT(tl, 'eighty', S('piles').s) + 0.1} to={S('pilesLabel').s} x={0.68} y={0.36} size={160} />
      <Pill text="FOUNDATION PILES" from={wordT(tl, 'foundation') - 0.05} to={S('slab').s} y={0.3} />
      <Pill text="STEEL CORE" from={S('core').s + 0.1} to={S('columns').s} y={0.3} color="#ff8a6a" />
      <Pill text="MEGA COLUMNS" from={S('columns').s + 0.3} to={S('wind').s} y={0.3} />
      <BigText text="500 M" from={S('wind').s + 0.2} to={S('sick').s} x={0.5} y={0.3} size={150} />
      <Icon kind="sick" from={wordT(tl, 'seasick') - 0.15} to={S('ball').s} x={0.72} y={0.34} size={240} />
      <BigText text="660 TONS" from={S('ball').s + 0.85} to={S('damperLabel').s} y={0.3} size={140} />
      <Pill text="TUNED MASS DAMPER" from={wordT(tl, 'tuned') - 0.05} to={S('swing').s + 0.6} y={0.3} />
      <BigText text="2015" from={S('y2015').s + 0.05} to={wordT(tl, 'full', S('y2015').s)} y={0.3} size={170} />
      <BigText text="1 M" sub="OF SWING" from={wordT(tl, 'full', S('y2015').s)} to={S('finish').s} y={0.3} size={160} />
      <Counter toVal={101} suffix=" FLOORS" from={S('finish').s + 0.3} to={S('title').s} dur={2.6} y={0.3} size={110} />
      <Flash at={S('title').s} />
      <Burst at={S('title').s} y={0.32} r={380} />
      <BigText text="TAIPEI 101" sub="508 m · Taiwan" from={S('title').s} y={0.32} size={150} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id);
  const out: Sfx[] = [{at: 0, name: 'swoosh_up', vol: 0.35}];
  ['hazards', 'weight', 'piles', 'slab', 'up', 'core', 'columns', 'wind', 'sick', 'ball', 'swing', 'y2015', 'finish'].forEach((id) => out.push({at: S(id).s - 0.1, name: 'whoosh', vol: 0.3}));
  out.push({at: 0.4, name: 'blip', vol: 0.4});
  out.push({at: wordT(tl, 'typhoons'), name: 'pop', vol: 0.55}, {at: wordT(tl, 'earthquakes'), name: 'thud', vol: 0.7}, {at: wordT(tl, 'earthquakes'), name: 'pop', vol: 0.4});
  out.push({at: S('dig').s, name: 'thud', vol: 0.5}, {at: S('dig').s + 0.3, name: 'thud', vol: 0.4});
  out.push({at: wordT(tl, 'seven', S('weight').s), name: 'impact', vol: 0.7});
  for (let k = 0; k < 28; k += 2) out.push({at: S('piles').s + k * 0.075 + 0.3, name: 'thud', vol: 0.3});
  for (let k = 0; k < 14; k++) out.push({at: S('piles').s + 0.1 + k * 0.15, name: 'tick', vol: 0.25});
  out.push({at: wordT(tl, 'eighty', S('piles').s) + 0.1, name: 'stamp', vol: 0.6});
  out.push({at: wordT(tl, 'foundation') - 0.05, name: 'pop', vol: 0.55}, {at: S('slab').s + 0.5, name: 'thud', vol: 0.5});
  out.push({at: S('core').s, name: 'riser', vol: 0.25}, {at: S('core').s + 0.1, name: 'pop', vol: 0.45});
  for (let i = 0; i < 8; i++) out.push({at: S('columns').s + 0.2 + i * 0.12, name: 'blip', vol: 0.25});
  out.push({at: S('columns').s + 0.3, name: 'pop', vol: 0.5}, {at: S('wind').s + 0.2, name: 'stamp', vol: 0.55});
  out.push({at: S('wind').s + 0.8, name: 'whoosh', vol: 0.45}, {at: S('wind').s + 2.0, name: 'whoosh', vol: 0.45});
  out.push({at: wordT(tl, 'seasick') - 0.15, name: 'pop', vol: 0.55});
  out.push({at: S('ball').s + 0.7, name: 'thud', vol: 0.8}, {at: S('ball').s + 0.85, name: 'impact', vol: 0.55});
  out.push({at: wordT(tl, 'tuned') - 0.05, name: 'pop', vol: 0.55});
  for (let k = 0; k < 4; k++) out.push({at: S('swing').s + 0.6 + k * 1.2, name: 'whoosh', vol: 0.3});
  out.push({at: S('y2015').s + 0.05, name: 'stamp', vol: 0.6}, {at: wordT(tl, 'full', S('y2015').s), name: 'pop', vol: 0.55});
  for (let i = 0; i <= 9; i++) out.push({at: S('finish').s + 0.25 + i * 0.28, name: 'pop', vol: 0.3});
  out.push({at: S('finish').s + 2.9, name: 'ding', vol: 0.4});
  out.push({at: S('title').s - 1.5, name: 'riser', vol: 0.45}, {at: S('title').s, name: 'impact', vol: 0.8}, {at: S('title').s + 0.05, name: 'ding', vol: 0.45});
  return out;
};

export const taipei101: EpisodeModule = {Visual, sfx};
