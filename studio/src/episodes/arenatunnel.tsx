import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CamKey, FPS, Sfx, Timeline, cameraAt, clamp, easeOut, lerp, prog, shotOf} from '../engine/kit';
import {Arrow3D, Bean3D, Box, CameraRig, Lights} from '../engine/World';
import {Banner, BigText, Flash, Icon, Pill} from '../engine/Overlays';
import {DrawArrow, KineticTitle, StarBurst, Annotate} from '../engine/Motion';
import {FONT} from '../engine/Captions';
import {useT} from '../engine/text';
import {Look} from '../engine/Look';
import type {EpisodeModule} from '../engine/Episode';
import {wordT} from '../engine/words';

const ZC = -1.5; // tunnel axis z
const R = 1.5; // machine radius
const TAIL = -3.2; // machine tail (local x)
const SLOT = 1.7;
const tbmXat = (t: number) => -3 + 0.45 * t;

// poses are relative to the machine (single-machine shots) or absolute (later shots)
const camKeys: CamKey[] = [
  {shot: 'hook', pos: [2, 3.2, 16], look: [0, 2.8, ZC], drift: [0, -0.8, -2]},
  {shot: 'wheel', pos: [6.2, 0.5, 6.4], look: [0.2, 0.7, ZC], drift: [-0.6, 0, 0], cut: true},
  {shot: 'cut', pos: [-0.8, 1.2, 8.6], look: [-0.8, 0.9, ZC], drift: [1.2, 0, -0.6]},
  {shot: 'hole', pos: [4.2, 0.6, 8.5], look: [1.2, 0.9, ZC], drift: [-0.4, 0, -0.5], cut: true},
  {shot: 'press', pos: [3.8, 1.2, 9], look: [0.9, 0.9, ZC], drift: [0.4, 0, 0]},
  {shot: 'term1', pos: [-0.3, 2.2, 10.5], look: [-0.3, 0.9, ZC], drift: [0.5, 0, -0.5]},
  {shot: 'arms', pos: [-8.6, 1.8, 8], look: [-4.2, 0.8, ZC], drift: [0.6, 0, 0], cut: true},
  {shot: 'ring', pos: [-7.6, 1.2, 7], look: [-4, 0.8, ZC], drift: [0.4, 0.3, 0]},
  {shot: 'push', pos: [-3, 1.8, 10.5], look: [-3, 0.9, ZC], drift: [1, 0, -0.5], cut: true},
  {shot: 'seal', pos: [-9, 2.2, 12], look: [-5, 0.9, ZC], drift: [3, 0, 0]},
  {shot: 'eleven', pos: [0, 3, 37], look: [0, 1.2, ZC], drift: [0, 0, -4], cut: true},
  {shot: 'meet', pos: [0, 0.6, 7.2], look: [0, 0.5, ZC], drift: [0, 0, -0.8], cut: true},
  {shot: 'length', pos: [0, 1.8, 22], look: [0, 1.6, ZC], drift: [0, 0, -4], cut: true},
  {shot: 'end', pos: [-13, -0.5, ZC + 0.3], look: [10, -0.1, ZC], drift: [5, 0, 0], cut: true},
];

const STEEL = '#8d949c';

/** Half-shell (back half) or arc of a tunnel lining, axis along x. */
const Shell: React.FC<{x: number; len: number; r?: number; th0: number; thL: number; c?: string; e?: number; o?: number}> = ({x, len, r = 1.68, th0, thL, c = '#9a968c', e = 0, o = 1}) => (
  <group position={[x, 0, ZC]}>
    {[r, r - 0.17].map((rr, i) => (
      <mesh key={i} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[rr, rr, len, 28, 1, true, th0, thL]} />
        <meshStandardMaterial color={c} roughness={0.85} metalness={0.1} side={2} emissive="#ffc83d" emissiveIntensity={e} transparent={o < 1} opacity={o} />
      </mesh>
    ))}
  </group>
);

const Tbm: React.FC<{x: number; dir?: 1 | -1; spin: number; glow?: number; jack?: number; t: number; chunks?: boolean}> = ({x, dir = 1, spin, glow = 0, jack = 0, t, chunks = true}) => (
  <group position={[x, 0, ZC]} rotation={[0, dir === 1 ? 0 : Math.PI, 0]}>
    {/* translucent shield skin + solid rims */}
    <mesh position={[TAIL / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[R, R, -TAIL, 36]} />
      <meshStandardMaterial color="#f08a24" metalness={0.5} roughness={0.35} transparent opacity={0.3} depthWrite={false} />
    </mesh>
    {[0, TAIL].map((px) => (
      <mesh key={px} position={[px, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[R, 0.1, 10, 36]} /><meshStandardMaterial color="#f08a24" metalness={0.5} roughness={0.3} /></mesh>
    ))}
    {[1, 2].map((k) => <mesh key={k} position={[TAIL * k / 3, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[R, 0.05, 8, 36]} /><meshStandardMaterial color="#f08a24" metalness={0.5} roughness={0.3} /></mesh>)}
    {/* pressurised soil chamber behind the cutter head */}
    <mesh position={[-0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[R - 0.1, R - 0.1, 0.7, 32]} />
      <meshStandardMaterial color="#a8855c" roughness={1} emissive="#ff8a1f" emissiveIntensity={glow} />
    </mesh>
    <mesh position={[-0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R - 0.05, R - 0.05, 0.12, 32]} /><meshStandardMaterial color="#4a4f57" metalness={0.6} roughness={0.4} /></mesh>
    {/* screw conveyor + spoil chunks */}
    <Box p={[-2.2, -0.55, 0]} s={[3.2, 0.3, 0.3]} c="#5b6168" m={0.6} rot={[0, 0, 0.12]} />
    {chunks && Array.from({length: 7}, (_, i) => {
      const u = (t * 0.9 + i / 7) % 1;
      return <Box key={i} p={[-1 - u * 5.2, -0.48 - u * 0.1 + 0.2, (i % 3 - 1) * 0.1]} s={[0.26, 0.2, 0.24]} c="#9c8a6e" shadow={false} />;
    })}
    {/* hydraulic jacks at the tail */}
    {Array.from({length: 6}, (_, k) => {
      const a = (k * Math.PI) / 3 + 0.3; const L = 0.12 + 0.28 * jack;
      return <mesh key={k} position={[TAIL - L / 2, Math.sin(a) * 1.2, Math.cos(a) * 1.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, L, 10]} /><meshStandardMaterial color="#E3262B" metalness={0.5} roughness={0.4} emissive="#ff3b3b" emissiveIntensity={0.3 * jack} /></mesh>;
    })}
    {/* cutter head */}
    <group position={[0.25, 0, 0]} rotation={[spin, 0, 0]}>
      <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[R - 0.05, 0.14, 10, 40]} /><meshStandardMaterial color="#454a52" metalness={0.7} roughness={0.35} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.45, 16]} /><meshStandardMaterial color="#454a52" metalness={0.7} roughness={0.35} /></mesh>
      {Array.from({length: 6}, (_, k) => (
        <group key={k} rotation={[(k * Math.PI) / 3, 0, 0]}>
          <Box p={[0, 0, 0]} s={[0.38, 0.26, 2.9]} c="#4b5058" m={0.7} r={0.35} shadow={false} />
          {[-1.3, -0.8, -0.3, 0.3, 0.8, 1.3].map((d, j) => <Box key={j} p={[0.24, 0, d]} s={[0.2, 0.34, 0.2]} c="#ffc83d" m={0.6} r={0.3} e="#ffb000" ei={0.45} shadow={false} />)}
        </group>
      ))}
    </group>
  </group>
);

const Scene: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const S = (id: string) => shotOf(tl, id).s;
  const single = t < S('eleven');
  const tx = tbmXat(Math.min(t, S('eleven')));
  const camRaw = cameraAt(tl, camKeys, t);
  const off = single ? tx : 0;
  const cam = {pos: [camRaw.pos[0] + off, camRaw.pos[1], camRaw.pos[2]] as [number, number, number], look: [camRaw.look[0] + off, camRaw.look[1], camRaw.look[2]] as [number, number, number]};
  const inShot = (a: string, b?: string) => t >= S(a) && t < (b ? S(b) : 1e9);

  // two-machine / finished states
  let xl = 0, xr = 0, done = false, handshake = false;
  if (!single) {
    const dd = t < S('meet') ? lerp(5.0, 3.4, prog(t, S('eleven'), S('meet') - S('eleven'))) : lerp(3.4, 1.0, prog(t, S('meet'), 0.8));
    xl = -dd; xr = dd;
    if (t >= S('meet') + 0.9) { done = true; handshake = t < S('length'); }
  }

  // single-machine states
  const spin = t * 5;
  const gap = inShot('hole', 'press') ? 0.55 * easeOut(prog(t, S('hole'), 0.5)) : inShot('press', 'term1') ? 0.55 * (1 - easeOut(prog(t, S('press'), 0.45))) : 0;
  const glow = inShot('press', 'arms') ? 0.5 + 0.3 * Math.sin(t * 9) : 0;
  const jack = inShot('push', 'seal') ? easeOut(prog(t, S('push'), 0.8)) : 0;
  const ringArc = (k: number) => (inShot('arms', 'ring') ? prog(t, S('arms') + 0.35 + k * 0.7, 0.45) : 1);
  const aheadFrom = single ? tx + 0.4 + gap + (inShot('wheel', 'cut') ? 7 : 0) : xl + 0.4;
  const aheadTo = single ? 140 : xr - 0.4;
  const shake = single && inShot('hole', 'press') ? 0.03 : 0;

  const limeStone = '#d6cfba';
  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} t={t} shake={shake} fov={50} />
      <Lights sun={[10, 30, 22]} intensity={2.4} shadowSize={40} />
      {/* ground cross-section */}
      <Box p={[40, 3.35, -4]} s={[200, 3.3, 8]} c="#9a7b57" tex="soil" tile={3} r={1} />
      <Box p={[40, -6.85, -4]} s={[200, 10.3, 8]} c="#7d6a55" tex="soil" tile={3} r={1} />
      <Box p={[40, 0, -5.6]} s={[200, 3.5, 4.8]} c="#7a6f60" tex="stone" r={1} />
      {!done && aheadTo > aheadFrom && <Box p={[(aheadFrom + aheadTo) / 2, 0, -1.6]} s={[aheadTo - aheadFrom, 3.4, 3.2]} c={limeStone} tex="stone" r={1}
        e={inShot('press', 'arms') ? '#39ff6a' : undefined} ei={inShot('press', 'arms') ? 0.1 : 0} />}
      {/* sea + land */}
      <Box p={[0, 7.5, -4]} s={[44, 5, 8]} c="#2f9be0" o={0.55} r={0.2} />
      <Box p={[0, 10.0, -4]} s={[44, 0.08, 8]} c="#bfe6ff" shadow={false} />
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * 62, 5.3, -4]} s={[80, 0.6, 8]} c="#6fbf4a" tex="grass" r={1} />)}

      {single && <>
        <Shell x={(tx + TAIL - 0.9 - 60) / 2} len={tx + TAIL - 0.9 + 60} th0={Math.PI / 2} thL={Math.PI} />
        {/* ring slot: 6 arcs, assembled in the 'arms' shot */}
        {Array.from({length: 6}, (_, k) => {
          const pr = ringArc(k); if (pr <= 0) return null;
          const th = (k * Math.PI) / 3; const d = (1 - easeOut(pr)) * 3.2;
          const e = inShot('arms', 'push') ? 0.6 * (1 - prog(t, S('arms') + 0.35 + k * 0.7 + 0.45, 0.5)) * (inShot('arms', 'ring') ? 1 : 0) : 0;
          return (
            <group key={k} position={[0, Math.sin(th + Math.PI / 6) * d, Math.cos(th + Math.PI / 6) * d]}>
              <Shell x={tx + TAIL - 0.6} len={0.58} th0={th + 0.03} thL={Math.PI / 3 - 0.06} c={inShot('ring', 'push') ? '#cfc9b8' : '#9a968c'} e={e + (inShot('ring', 'push') ? 0.18 * (0.5 + 0.5 * Math.sin(t * 8)) : 0)} />
            </group>
          );
        })}
        {inShot('arms', 'ring') && (() => {
          const k = Math.min(5, Math.max(0, Math.floor((t - S('arms') - 0.35) / 0.7)));
          const th = (k * Math.PI) / 3 + Math.PI / 6;
          return <group position={[tx + TAIL - 0.6, 0, ZC]} rotation={[Math.PI / 2 - th, 0, 0]}><Box p={[0, 0.8, 0]} s={[0.28, 1.6, 0.28]} c="#E3262B" m={0.4} /></group>;
        })()}
        <Tbm x={tx} spin={spin} glow={glow} jack={jack} t={t} />
        {/* the hole wants to collapse: rocks + water pour into the gap */}
        {gap > 0.02 && <>
          <Box p={[tx + 0.4 + gap / 2 + 0.02, 0, -1.6]} s={[gap, 3.4, 3.2]} c="#1b1712" shadow={false} />
          {Array.from({length: 5}, (_, i) => {
            const u = (t * 1.6 + i * 0.37) % 1;
            return <Box key={i} p={[tx + 0.5 + (i % 3) * 0.12, 1.6 - u * 3.1, -0.4 + (i % 2) * 0.3]} s={[0.24, 0.2, 0.22]} c="#8a7a62" shadow={false} />;
          })}
          {Array.from({length: 5}, (_, i) => {
            const u = (t * 1.3 + i / 5) % 1; const yy = -1.1 + i * 0.55;
            return <mesh key={'w' + i} position={[tx + 3.4 - u * 2.9, yy, 0.15]} scale={[2.6, 1, 1]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#2f9be0" emissive="#2f9be0" emissiveIntensity={0.7} /></mesh>;
          })}
        </>}
        {/* pressure arrows pushing back into the ground */}
        {inShot('press', 'arms') && [-1, -0.3, 0.4, 1.1].map((yy, i) => {
          const pr = prog(t, S('press') + 0.25 + i * 0.12, 0.3);
          return pr > 0 ? <Arrow3D key={i} p={[tx + 0.45, yy, 0.12]} len={2.2 * easeOut(pr) + 0.01} color="#39ff6a" r={0.1} /> : null;
        })}
      </>}

      {!single && !done && <>
        <Tbm x={xl} spin={spin} t={t} chunks={false} />
        <Tbm x={xr} dir={-1} spin={-spin} t={t} chunks={false} />
        <Shell x={(xl + TAIL - 0.9 - 60) / 2} len={xl + TAIL - 0.9 + 60} th0={Math.PI / 2} thL={Math.PI} />
        <Shell x={(xr - TAIL + 0.9 + 60) / 2} len={60 - (xr - TAIL + 0.9)} th0={Math.PI / 2} thL={Math.PI} />
      </>}
      {done && <>
        <Shell x={0} len={120} th0={inShot('end') ? 0 : Math.PI / 2} thL={inShot('end') ? Math.PI * 2 : Math.PI} />
        {handshake && <>
          <Box p={[0, -1.45, ZC]} s={[4, 0.1, 2.6]} c="#6d6f75" tex="concrete" />
          <Bean3D p={[-0.55, -1.4, ZC]} s={0.78} body="#e67e22" rotY={1.0} t={t} wave hat="cap" />
          <Bean3D p={[0.55, -1.4, ZC]} s={0.78} body="#2f6fd6" rotY={-1.0} t={t + 0.3} wave hat="cap" />
        </>}
        {inShot('length', 'end') && <Box p={[lerp(-14, 14, prog(t, S('length'), 4.5)), -0.7, ZC]} s={[6, 1.5, 1.8]} c="#2f6fd6" m={0.5} r={0.3} e="#8fd0ff" ei={0.15} />}
        {inShot('end') && <>
          {Array.from({length: 24}, (_, i) => <mesh key={i} position={[-30 + i * 2.6, 0, ZC]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[1.6, 0.04, 6, 28]} /><meshStandardMaterial color="#6e6a62" roughness={0.9} /></mesh>)}
          <Box p={[0, 1.2, ZC]} s={[70, 0.08, 0.3]} c="#ffffff" e="#fff6d8" ei={0.7} shadow={false} />
          <pointLight position={[cam.pos[0] + 8, 0.4, ZC]} intensity={10} distance={30} decay={1.5} color="#fff2d0" />
          <Box p={[lerp(34, 8, prog(t, S('end') + 0.2, 6)), -0.7, ZC]} s={[6, 1.5, 1.8]} c="#2f6fd6" m={0.5} r={0.3} e="#8fd0ff" ei={0.15} />
          <Box p={[lerp(34, 8, prog(t, S('end') + 0.2, 6)) - 3.05, -0.9, ZC + 0.5]} s={[0.12, 0.3, 0.3]} c="#ffffff" e="#ffffff" ei={1.2} shadow={false} />
          <Box p={[lerp(34, 8, prog(t, S('end') + 0.2, 6)) - 3.05, -0.9, ZC - 0.5]} s={[0.12, 0.3, 0.3]} c="#ffffff" e="#ffffff" ei={1.2} shadow={false} />
        </>}
      </>}
    </>
  );
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const T = useT();
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(#9fd3f5, #eaf5fc)'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 50, position: [2, 4, 22]}}>
        <Scene tl={tl} t={t} />
        <Look />
      </ThreeCanvas>
      <Banner text="Dig under the SEA, no flood?" to={S('wheel')} color="#E3262B" />
      <Pill text="CUTTER HEAD" from={wordT(tl, 'cutter', S('wheel')) - 0.1} to={S('hole')} y={0.3} />
      <Icon kind="warn" from={S('hole') + 0.3} to={S('press')} x={0.5} y={0.3} size={200} />
      <Flash at={S('hole') + 0.3} max={0.25} />
      <Pill text="PRESSURISED FACE" from={wordT(tl, 'pressurised', S('term1')) - 0.1} to={S('arms')} y={0.3} color="#7dff9a" />
      <Pill text="SEGMENT RING" from={S('ring') + 0.05} to={S('seal')} y={0.3} />
      <DrawArrow d="M 200 400 C 400 320 700 320 880 420" from={S('push') + 0.5} dur={0.7} to={S('seal')} />
      <KineticTitle text="RING AFTER RING" from={S('seal') + 0.1} to={S('eleven')} y={0.28} size={100} accent={['ring']} />
      <BigText text="11 MACHINES" from={wordT(tl, 'eleven', S('eleven')) - 0.1} to={S('meet')} y={0.26} size={110} />
      <Pill text="ENGLAND" from={S('eleven') + 1.2} to={S('meet')} x={0.2} y={0.36} size={40} color="#ffffff" />
      <Pill text="FRANCE" from={S('eleven') + 1.2} to={S('meet')} x={0.8} y={0.36} size={40} color="#ffffff" />
      <BigText text="1990" sub="THEY MEET" from={S('meet') + 0.05} to={S('length')} y={0.26} size={150} />
      <StarBurst at={S('meet') + 0.9} y={0.5} r={330} />
      <BigText text="50 KM" from={wordT(tl, 'fifty', S('length')) - 0.1} to={wordT(tl, 'thirty', S('length')) - 0.1} y={0.27} size={150} />
      <BigText text="38 KM" sub="UNDER THE SEA" from={wordT(tl, 'thirty', S('length')) - 0.1} to={S('end')} y={0.27} size={150} />
      <div style={{position: 'absolute', left: '50%', top: '27%', transform: 'translate(-50%,-50%)', fontFamily: FONT, fontWeight: 900, fontSize: 88, color: '#fff', WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap',
        opacity: t >= wordT(tl, 'congratulations', S('end')) - 0.1 ? 1 : 0}}>
        <Annotate kind="underline" from={wordT(tl, 'congratulations', S('end')) + 0.1} dur={0.6} color="#ffc83d"><span>{T('CHANNEL TUNNEL')}</span></Annotate>
      </div>
      <StarBurst at={wordT(tl, 'congratulations', S('end')) + 0.05} y={0.27} r={380} />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}, {at: 0.1, name: 'pop', vol: 0.45}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.08, name: 'whoosh', vol: 0.25}));
  out.push({at: wordT(tl, 'cutter', S('wheel')) - 0.1, name: 'pop', vol: 0.45});
  out.push({at: S('hole') + 0.3, name: 'stamp', vol: 0.6}, {at: S('hole') + 0.5, name: 'thud', vol: 0.5});
  out.push({at: wordT(tl, 'pressurised', S('term1')) - 0.1, name: 'pop', vol: 0.45});
  for (let k = 0; k < 6; k++) out.push({at: S('arms') + 0.8 + k * 0.7, name: 'thud', vol: 0.35});
  out.push({at: S('ring') + 0.05, name: 'pop', vol: 0.45}, {at: S('push') + 0.5, name: 'pop', vol: 0.4});
  out.push({at: S('seal') + 0.1, name: 'stamp', vol: 0.55});
  out.push({at: wordT(tl, 'eleven', S('eleven')) - 0.1, name: 'stamp', vol: 0.6});
  out.push({at: S('meet') + 0.05, name: 'stamp', vol: 0.6}, {at: S('meet') + 0.9, name: 'ding', vol: 0.5});
  out.push({at: wordT(tl, 'fifty', S('length')) - 0.1, name: 'pop', vol: 0.5}, {at: wordT(tl, 'thirty', S('length')) - 0.1, name: 'pop', vol: 0.5});
  out.push({at: wordT(tl, 'congratulations', S('end')) - 0.4, name: 'riser', vol: 0.4}, {at: wordT(tl, 'congratulations', S('end')), name: 'impact', vol: 0.7}, {at: wordT(tl, 'congratulations', S('end')) + 0.3, name: 'ding', vol: 0.45});
  return out;
};

export const arenatunnel: EpisodeModule = {Visual, sfx};
