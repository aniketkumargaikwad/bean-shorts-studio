/* Bach Nikle #1, "Option B" look: the same narration, timing and overlays as silkyara.tsx, but every scene
   is an AI-generated cinematic background plate (Cloudflare Workers AI, FLUX.2 klein; no real people)
   with a slow push-in, shake, dust and light effects. The schematic cutaways stay 3D (they are diagrams). */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {FPS, Timeline, V3, cameraAt, clamp, easeOut, noise, prog, rng, shotOf} from '../engine/kit';
import {CameraRig} from '../engine/World';
import {Look} from '../engine/Look';
import {PlateShot} from '../engine/Plate';
import type {EpisodeModule} from '../engine/Episode';
import {EndCard, FOV, SET, SilkOverlays, camKeys, curShot, sceneFor, sfx} from './silkyara';

const PLATE: Record<string, string> = {
  hook: 'valley', inside: 'trapped', machine: 'auger', question: 'tunnel', date: 'portal', collapse: 'tunnel', fall: 'collapse',
  camera: 'trapped', auger: 'auger', break: 'auger', vertical: 'rig', wait: 'shrine', miners: 'pipe', dig: 'inpipe', through: 'inpipe',
  out: 'night', end: 'dawn',
};
const KB: Record<string, [number, number, number, number]> = {
  hook: [1.0, 1.18, 0.62, 0.82], inside: [1.05, 1.15, 0.45, 0.7], machine: [1.05, 1.2, 0.4, 0.55], question: [1.0, 1.3, 0.5, 0.55], date: [1.0, 1.12, 0.5, 0.6],
  collapse: [1.0, 1.2, 0.5, 0.55], fall: [1.25, 1.05, 0.5, 0.5], camera: [1.25, 1.4, 0.45, 0.7], auger: [1.0, 1.15, 0.35, 0.55], break: [1.35, 1.6, 0.4, 0.55],
  vertical: [1.0, 1.15, 0.5, 0.4], wait: [1.0, 1.12, 0.5, 0.6], miners: [1.0, 1.2, 0.5, 0.6], dig: [1.0, 1.15, 0.5, 0.45], through: [1.15, 2.4, 0.5, 0.42],
  out: [1.0, 1.15, 0.5, 0.6], end: [1.0, 1.2, 0.5, 0.6],
};
const DIAGRAM = new Set(['blocked', 'pipe', 'dig47', 'nine']);

/** Grinding sparks for the broken auger. */
const Sparks: React.FC<{t: number}> = ({t}) => {
  const r = rng(3);
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    {Array.from({length: 40}, (_, i) => {
      const a = r() * Math.PI * 2, sp = 300 + r() * 500, ph = (t * 2.2 + r()) % 1;
      const x = 430 + Math.cos(a) * sp * ph, y = 1060 + Math.sin(a) * sp * ph * 0.7 + ph * ph * 300;
      return <line key={i} x1={x} y1={y} x2={x - Math.cos(a) * 26} y2={y - Math.sin(a) * 18} stroke="#ffc46a" strokeWidth={4} strokeLinecap="round" opacity={1 - ph} />;
    })}
  </svg>;
};

/** Falling dust and grit (collapse). */
const Dust: React.FC<{t: number; k: number}> = ({t, k}) => {
  const r = rng(9);
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <rect width={1080} height={1920} fill="#6b5a45" opacity={0.45 * k} />
    {Array.from({length: 90}, (_, i) => {
      const x = r() * 1080, sp = 500 + r() * 900, s = 2 + r() * 7, y = ((t * sp + r() * 1920) % 2100) - 100;
      return <circle key={i} cx={x + Math.sin(t * 2 + i) * 12} cy={y} r={s} fill="#c9b79a" opacity={0.8 * k} />;
    })}
  </svg>;
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const id = curShot(tl, t); const tt = t - S(id);
  const shot = shotOf(tl, id);
  const c = cameraAt(tl, camKeys, t);
  const cam = {pos: c.pos as V3, look: c.look, fov: FOV};
  const shakeAmt = id === 'fall' ? 26 * (1 - clamp((tt - 0.6) / 1.5)) : id === 'break' && tt < 1.6 ? 9 : 0;
  const sx = noise(t * 8, 1) * shakeAmt, sy = noise(t * 8, 2) * shakeAmt;
  const kb = KB[id] ?? [1.03, 1.12, 0.5, 0.5];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {DIAGRAM.has(id) ? (
        <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 30, 120], far: 6000}}>
          <CameraRig pos={cam.pos} look={cam.look} t={t} fov={FOV} />
          {sceneFor(id, t, tt)}
          <Look env={0.35} exposure={0.95} bloom={0.45} ao={1.0} sat={0.02} />
        </ThreeCanvas>
      ) : (
        <AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px)`, filter: id === 'camera' ? 'saturate(0.5) contrast(1.2) brightness(1.15) hue-rotate(-8deg)' : 'none'}}>
          <PlateShot src={`plates/silkyara_b/${PLATE[id] ?? SET[id]}.jpg`} t={t} t0={shot.s} t1={shot.e} zoom={[kb[0], kb[1]]} focus={[kb[2], kb[3]]} />
          {id === 'fall' && <Dust t={t} k={1 - clamp((tt - 1.2) / 1.5)} />}
          {id === 'collapse' && tt > (shot.e - shot.s) - 0.5 && <AbsoluteFill style={{background: '#000', opacity: clamp((tt - (shot.e - shot.s - 0.5)) / 0.5) * 0.6}} />}
          {id === 'break' && tt < 1.8 && <Sparks t={t} />}
          {id === 'through' && <AbsoluteFill style={{background: `radial-gradient(circle at 50% 42%, rgba(255,246,222,${clamp((tt - 0.6) / 1.4)}) ${8 + 40 * clamp((tt - 0.6) / 1.6)}%, rgba(255,246,222,0) ${30 + 50 * clamp((tt - 0.6) / 1.6)}%)`}} />}
          {(id === 'out' || id === 'end') && <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 100%, rgba(255,190,120,0.18), rgba(0,0,0,0) 60%)'}} />}
        </AbsoluteFill>
      )}
      {/* soft flash on each cut */}
      <AbsoluteFill style={{background: '#000', opacity: 0.5 * (1 - easeOut(prog(t, shot.s, 0.18))), pointerEvents: 'none'}} />
      <SilkOverlays tl={tl} cam={cam} id={id} plate />
    </AbsoluteFill>
  );
};

export const silkyara_b: EpisodeModule = {Visual, sfx, captionStyle: 'clean', captionY: 0.7, EndCard, music: {file: 'music/curious_100bpm.wav', vol: 0}};
