/* Bach Nikle bonus: the 2006 Prince borewell rescue (Haldaheri, Kurukshetra), built as a HYBRID of both
   looks: AI background plates (Option B, Cloudflare Workers AI, no people in them) + animated CC0 3D people
   (Option A, Quaternius soldiers and villagers) standing in the plate with real shadows, + diagram
   cross-sections for the engineering beats. The child is never shown (only an abstract marker). */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {FPS, Sfx, Timeline, V3, clamp, easeInOut, easeOut, lerp, noise, prog, shotOf} from '../engine/kit';
import {CameraRig} from '../engine/World';
import {HDRI, Person} from '../engine/CC0';
import {PlateShot} from '../engine/Plate';
import {Label, Tag} from '../engine/Real';
import {POPPINS} from '../engine/Captions';
import type {EpisodeModule} from '../engine/Episode';
import {DateCard, EndCard, curShot} from './silkyara';

const PLATE: Record<string, string> = {
  hook: 'hook', narrow: 'shaft', question: 'trucks', date: 'village', fell: 'hole', camera: 'scope', rope: 'rope', army: 'site',
  well: 'well', tv: 'vigil', tunnel: 'tunnel', out: 'dawn', joy: 'celebrate', end: 'end',
};
const KB: Record<string, [number, number, number, number]> = {
  hook: [1.0, 1.22, 0.45, 0.62], narrow: [1.0, 1.35, 0.5, 0.45], question: [1.0, 1.1, 0.5, 0.6], date: [1.0, 1.12, 0.5, 0.55], fell: [1.0, 1.2, 0.45, 0.55],
  camera: [1.0, 1.5, 0.5, 0.55], rope: [1.0, 1.18, 0.45, 0.5], army: [1.0, 1.08, 0.5, 0.6], well: [1.0, 1.15, 0.55, 0.7], tv: [1.0, 1.08, 0.5, 0.6],
  tunnel: [1.0, 1.2, 0.5, 0.5], out: [1.0, 1.1, 0.5, 0.6], joy: [1.0, 1.08, 0.5, 0.6], end: [1.0, 1.15, 0.45, 0.6],
};
const DIAGRAM = new Set(['slip', 'plan', 'risk']);

const SOLDIER = {Vest: '#4f6131', Yellow: '#3d4a2a', Grey: '#59603f', Brown2: '#4a4a32'};
const KURTA = ['#efe6d4', '#d9c7a3', '#b9d0e6', '#e8d27a'];

type Who = {who: 'worker' | 'man' | 'woman'; p: V3; rotY?: number; anim: string; tints?: Record<string, string>; seed?: number; prone?: boolean};

/** People standing in the plate: a transparent 3D layer with a shadow-catcher floor. */
const Crowd: React.FC<{people: Who[]; t: number; night?: boolean; cam: {pos: V3; look: V3}; sun?: V3}> = ({people, t, night, cam, sun = [4, 9, 6]}) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}} camera={{fov: 38, position: [0, 1.6, 6]}}>
      <ToneMap exposure={night ? 1.1 : 1.0} />
      <CameraRig pos={cam.pos} look={cam.look} t={t} fov={38} />
      <HDRI name={night ? 'dikhololo_night' : 'drakensberg_solitary_mountain_puresky'} intensity={night ? 1.2 : 0.9} />
      <hemisphereLight args={[night ? '#9fb4ff' : '#fff1dc', '#5a4a36', night ? 0.6 : 0.8]} />
      <directionalLight position={sun} intensity={night ? 1.6 : 2.4} color={night ? '#e8eeff' : '#ffe2b8'} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0005} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><shadowMaterial opacity={night ? 0.5 : 0.38} /></mesh>
      {people.map((w, i) => w.prone
        ? <group key={i} position={w.p} rotation={[0, w.rotY ?? 0, 0]}><group position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}><group rotation={[0, Math.PI, 0]}>
            <Person who={w.who} p={[0, 0, 0]} anim={w.anim} t={t + (w.seed ?? i) * 0.41} tints={w.tints} /></group></group></group>
        : <Person key={i} who={w.who} p={w.p} rotY={w.rotY ?? 0} anim={w.anim} t={t + (w.seed ?? i) * 0.41} tints={w.tints} h={w.who === 'woman' ? 1.6 : 1.72} />)}
    </ThreeCanvas>
  </AbsoluteFill>
);
const ToneMap: React.FC<{exposure: number}> = ({exposure}) => {
  const {gl} = useThree(); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.setClearColor(0x000000, 0); return null;
};

const peopleFor = (id: string, tt: number): {people: Who[]; night?: boolean; cam: {pos: V3; look: V3}; sun?: V3} | null => {
  const walk = (z0: number, z1: number, d: number) => lerp(z0, z1, clamp(tt / d));
  switch (id) {
    case 'question': return {cam: {pos: [0, 1.5, 7], look: [0, 1.0, 0]}, people: [0, 1, 2].map((i) => ({who: 'worker' as const, p: [-1.4 + i * 1.3, 0, walk(-3 - i * 0.6, 1.5 - i * 0.6, 2.4)] as V3, anim: 'Walk', tints: SOLDIER}))};
    case 'army': return {night: true, cam: {pos: [0, 1.6, 7.5], look: [0, 1.0, 0]}, sun: [-3, 8, 5], people: [
      {who: 'worker', p: [-2.2, 0, 0.6], rotY: 0.5, anim: 'Interact', tints: SOLDIER},
      {who: 'worker', p: [-0.6, 0, -0.8], rotY: 0.1, anim: 'Idle', tints: SOLDIER, seed: 3},
      {who: 'worker', p: [1.4, 0, 0.2], rotY: -0.6, anim: 'Walk', tints: SOLDIER, seed: 5},
      {who: 'worker', p: [2.6, 0, -1.4], rotY: -0.2, anim: 'Idle', tints: SOLDIER, seed: 7}]};
    case 'tv': return {night: true, cam: {pos: [0, 1.5, 6.5], look: [0, 1.0, 0]}, people: [
      {who: 'man', p: [-1.8, 0, 1.6], rotY: Math.PI, anim: 'Idle', tints: {Shirt: KURTA[0], Pants: '#3a3a40'}},
      {who: 'woman', p: [-0.5, 0, 1.9], rotY: Math.PI, anim: 'Idle', seed: 2},
      {who: 'man', p: [0.9, 0, 1.4], rotY: Math.PI + 0.2, anim: 'Idle', tints: {Shirt: KURTA[2], Pants: '#4a3e32'}, seed: 4},
      {who: 'man', p: [2.1, 0, 1.9], rotY: Math.PI - 0.2, anim: 'Idle', tints: {Shirt: KURTA[3], Pants: '#34363c'}, seed: 6}]};
    case 'tunnel': return {night: true, cam: {pos: [0, 0.75, 4.2], look: [0, 0.45, -2]}, sun: [0, 3, 4], people: [
      {who: 'worker', p: [0.1, 0, 1.6], anim: 'Punch_Right', tints: SOLDIER, prone: true}]};
    case 'out': return {cam: {pos: [0, 1.5, 7], look: [0, 1.05, 0]}, sun: [-6, 5, 4], people: [
      {who: 'worker', p: [-1.8, 0, 0.6], rotY: 0.3, anim: 'Wave', tints: SOLDIER},
      {who: 'worker', p: [0.2, 0, -0.4], anim: 'Wave', tints: SOLDIER, seed: 2},
      {who: 'man', p: [1.7, 0, 0.9], rotY: -0.4, anim: 'Clapping', tints: {Shirt: KURTA[1], Pants: '#3a3a40'}},
      {who: 'woman', p: [2.8, 0, -0.6], rotY: -0.5, anim: 'Idle', seed: 4}]};
    case 'joy': return {cam: {pos: [0, 1.5, 6.5], look: [0, 1.05, 0]}, people: [
      {who: 'man', p: [-1.6, 0, 0.8], rotY: 0.3, anim: 'Clapping', tints: {Shirt: KURTA[0], Pants: '#3a3a40'}},
      {who: 'man', p: [0.1, 0, -0.2], anim: 'Jump', tints: {Shirt: KURTA[3], Pants: '#34363c'}, seed: 2},
      {who: 'woman', p: [1.5, 0, 0.6], rotY: -0.3, anim: 'Jump', seed: 3},
      {who: 'worker', p: [2.7, 0, -0.8], rotY: -0.5, anim: 'Wave', tints: SOLDIER, seed: 5}]};
  }
  return null;
};

/* ---------- diagrams: a clean underground cross-section ---------- */
const Section: React.FC<{id: string; tt: number; t: number}> = ({id, tt, t}) => {
  const G = 640; // ground line (px)
  const ft = 16; // px per foot
  const bx = 420, bw = 22; // borewell x and width (about 1 ft wide, exaggerated slightly)
  const depth = 60 * ft;
  const kidY = id === 'slip' ? lerp(G + 40 * ft, G + 57 * ft, easeInOut(clamp((tt - 0.8) / 1.6))) : G + 57 * ft;
  const pit = id === 'plan' ? easeOut(clamp((tt - 0.6) / 2.2)) : 1;
  const crack = id === 'risk' ? clamp((tt - 0.4) / 1.2) : 0;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(#b7d4ea 0%, #e8d9bf 33%)'}}>
      <svg width={1080} height={1920}>
        <defs>
          <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b6a45" /><stop offset="0.45" stopColor="#6e5236" /><stop offset="1" stopColor="#4b3826" /></linearGradient>
          <pattern id="grit" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="7" cy="9" r="2" fill="#5a4330" /><circle cx="27" cy="22" r="1.6" fill="#a08158" /><circle cx="15" cy="33" r="1.2" fill="#3e2e20" /></pattern>
        </defs>
        <rect x={0} y={G} width={1080} height={1920 - G} fill="url(#soil)" />
        <rect x={0} y={G} width={1080} height={1920 - G} fill="url(#grit)" opacity={0.6} />
        {[0.22, 0.5, 0.78].map((k, i) => <path key={i} d={`M0 ${G + k * 1100} Q 300 ${G + k * 1100 - 30} 540 ${G + k * 1100 + 10} T 1080 ${G + k * 1100 - 20}`} stroke="#3b2c1e" strokeWidth={3} fill="none" opacity={0.5} />)}
        <rect x={0} y={G - 10} width={1080} height={14} fill="#6f8f3c" />
        {/* the borewell */}
        <rect x={bx - bw / 2} y={G} width={bw} height={depth} fill="#171310" />
        <rect x={bx - bw / 2 - 5} y={G - 26} width={bw + 10} height={26} fill="#555" />
        {/* the child: only an abstract glowing marker */}
        <circle cx={bx} cy={kidY} r={11} fill="#ffb020" /><circle cx={bx} cy={kidY} r={22 + 6 * Math.sin(t * 5)} fill="none" stroke="#ffb020" strokeWidth={3} opacity={0.7} />
        {/* depth ruler */}
        <line x1={bx - 70} y1={G} x2={bx - 70} y2={G + depth} stroke="#fff" strokeWidth={4} strokeDasharray="14 10" />
        <text x={bx - 90} y={G + depth / 2} fill="#fff" fontFamily={POPPINS} fontWeight={800} fontSize={44} textAnchor="end">60 FT</text>
        {/* the parallel pit (the dry well, deepened) and the tunnel */}
        {id !== 'slip' && <>
          <rect x={620} y={G} width={150} height={depth * pit + 60 * pit} fill="#2a2118" stroke="#ffb020" strokeWidth={id === 'plan' ? 6 : 3} strokeDasharray={id === 'plan' ? '18 10' : undefined} opacity={0.95} />
          <text x={695} y={G - 40} fill="#fff" fontFamily={POPPINS} fontWeight={800} fontSize={38} textAnchor="middle">NAYA GADDHA</text>
        </>}
        <text x={bx} y={G - 46} fill="#fff" fontFamily={POPPINS} fontWeight={800} fontSize={38} textAnchor="middle">BOREWELL</text>
        {/* risk: cracks spreading toward the borewell */}
        {crack > 0 && <g stroke="#ff4b3e" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.6 + 0.4 * Math.sin(t * 10)}>
          {[[620, G + 200], [620, G + 520], [620, G + 820]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l ${-60 * crack} ${-20 * crack} l ${-50 * crack} ${30 * crack} l ${-60 * crack} ${-10 * crack}`} />)}
        </g>}
      </svg>
    </AbsoluteFill>
  );
};

/** CCTV camera look for the 'camera' shot. */
const Cctv: React.FC<{on: boolean}> = ({on}) => {
  const t = useCurrentFrame() / FPS; if (!on) return null;
  return <AbsoluteFill>
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.95) 72%)'}} />
    <div style={{position: 'absolute', left: 70, top: 250, fontFamily: 'monospace', fontSize: 34, color: '#7dff9a', textShadow: '0 0 6px #000'}}>
      <span style={{color: Math.sin(t * 6) > 0 ? '#ff4b3e' : 'transparent'}}>●</span> REC  CCTV · BOREWELL
    </div>
    <div style={{position: 'absolute', right: 70, top: 250, fontFamily: 'monospace', fontSize: 34, color: '#7dff9a'}}>21-07-2006</div>
  </AbsoluteFill>;
};

/** Dashed depth line drawn over the hook plate. */
const Depth2D: React.FC<{from: number; to: number}> = ({from, to}) => {
  const t = useCurrentFrame() / FPS; if (t < from || t >= to) return null;
  const k = easeOut(prog(t, from, 0.8));
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <line x1={520} y1={1180} x2={520} y2={1180 + 640 * k} stroke="#fff" strokeWidth={6} strokeDasharray="18 12" />
    <text x={560} y={1180 + 360 * k} fill="#fff" fontFamily={POPPINS} fontWeight={800} fontSize={64} style={{paintOrder: 'stroke'}} stroke="rgba(0,0,0,0.6)" strokeWidth={8}>60 FEET</text>
  </svg>;
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (k: string) => shotOf(tl, k).s;
  const id = curShot(tl, t); const shot = shotOf(tl, id); const tt = t - shot.s;
  const kb = KB[id] ?? [1.03, 1.12, 0.5, 0.5];
  const crowd = peopleFor(id, tt);
  const shake = id === 'risk' ? 8 * clamp((tt - 0.4) / 1.2) : 0;
  return (
    <AbsoluteFill style={{background: '#000', transform: `translate(${noise(t * 8, 1) * shake}px, ${noise(t * 8, 2) * shake}px)`}}>
      {DIAGRAM.has(id) ? <Section id={id} tt={tt} t={t} /> : (
        <AbsoluteFill style={{filter: id === 'camera' ? 'saturate(0.45) contrast(1.25) brightness(1.1) hue-rotate(-10deg)' : 'none'}}>
          <PlateShot src={`plates/prince/${PLATE[id]}.jpg`} t={t} t0={shot.s} t1={shot.e} zoom={[kb[0], kb[1]]} focus={[kb[2], kb[3]]}>
            {crowd && <Crowd {...crowd} cam={id === 'tunnel' ? crowd.cam : {pos: [crowd.cam.pos[0], crowd.cam.pos[1] + 0.3, crowd.cam.pos[2] + 5], look: crowd.cam.look}} t={t} />}
          </PlateShot>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{background: '#000', opacity: 0.5 * (1 - easeOut(prog(t, shot.s, 0.18))), pointerEvents: 'none'}} />
      <Cctv on={id === 'camera'} />
      <Tag text="HALDAHERI, KURUKSHETRA" from={0.2} to={S('narrow')} dot="green" />
      <Depth2D from={0.9} to={S('narrow')} />
      <Label text="SIRF 1 FOOT CHAUDA" from={S('narrow') + 0.2} to={S('question')} y={0.22} size={56} color="#ff6a4a" />
      <DateCard from={S('date') + 0.1} to={S('fell')} a="21 JULY 2006" b="HALDAHERI · HARYANA" />
      <Tag text="KHULA BOREWELL" from={S('fell') + 0.2} to={S('slip')} dot="red" />
      <Tag text="AUR NEECHE FISLA" from={S('slip') + 0.8} to={S('camera')} dot="red" y={0.2} />
      <Tag text="OXYGEN PIPE" from={S('camera') + 1.8} to={S('rope')} dot="green" y={0.84} />
      <Label text="DOODH · KHAANA · CHOCOLATE" from={S('rope') + 0.3} to={S('army')} y={0.22} size={46} />
      <Tag text="INDIAN ARMY · ENGINEERS" from={S('army') + 0.2} to={S('plan')} dot="amber" />
      <Tag text="PLAN: PARALLEL GADDHA" from={S('plan') + 0.3} to={S('risk')} dot="green" y={0.2} />
      <Label text="BOREWELL DHANS SAKTA THA" from={S('risk') + 0.3} to={S('well')} y={0.2} size={50} color="#ff6a4a" />
      <Tag text="SOOKHA KUAAN" from={S('well') + 0.3} to={S('tv')} dot="green" />
      <Tag text="LIVE · POORA DESH" from={S('tv') + 0.2} to={S('tunnel')} dot="red" />
      <Tag text="HAATH SE TUNNEL" from={S('tunnel') + 0.3} to={S('out')} dot="amber" />
      <Tag text="23 JULY · ~50 GHANTE" from={S('out') + 0.2} to={S('joy')} dot="green" />
      <Label text="BACH NIKLA" from={S('joy') + 0.1} to={S('end')} y={0.22} size={84} color="#3ee07a" />
      <Tag text="SAPNA: INDIAN ARMY" from={S('end') + 1.0} to={S('end') + 9} dot="amber" />
    </AbsoluteFill>
  );
};

const sfx = (tl: Timeline): Sfx[] => {
  const S = (id: string) => shotOf(tl, id).s;
  const out: Sfx[] = [{at: 0, name: 'riser', vol: 0.3}];
  tl.shots.slice(1).forEach((s) => out.push({at: s.s - 0.06, name: 'whoosh', vol: 0.16}));
  [0.2, S('narrow') + 0.2, S('fell') + 0.2, S('camera') + 1.8, S('rope') + 0.3, S('army') + 0.2, S('plan') + 0.3, S('well') + 0.3, S('tv') + 0.2, S('tunnel') + 0.3].forEach((at) => out.push({at, name: 'blip', vol: 0.3}));
  out.push({at: S('date') + 0.1, name: 'ding', vol: 0.3});
  out.push({at: S('slip') + 0.8, name: 'swoosh_up', vol: 0.3}, {at: S('slip') + 2.3, name: 'thud', vol: 0.4});
  out.push({at: S('risk') + 0.3, name: 'impact', vol: 0.5}, {at: S('risk') + 0.6, name: 'stamp', vol: 0.4});
  for (let k = 0; k < 7; k++) out.push({at: S('tunnel') + 0.3 + k * 0.5, name: 'thud', vol: 0.28});
  out.push({at: S('out') - 0.8, name: 'riser', vol: 0.45}, {at: S('out') + 0.2, name: 'impact', vol: 0.6}, {at: S('joy') + 0.1, name: 'ding', vol: 0.5});
  out.push({at: S('end') + 0.1, name: 'swoosh_up', vol: 0.35});
  return out;
};

export const prince: EpisodeModule = {Visual, sfx, captionStyle: 'clean', captionY: 0.7, EndCard, music: {file: 'music/curious_100bpm.wav', vol: 0}};
