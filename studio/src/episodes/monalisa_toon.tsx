/* Someone Ruined It #1 in the toon look of reference "video 3": the same story, sets and staging as
   monalisa.tsx, but cel-shaded with ink outlines, the cast as 3D bean dolls with drawn faces, a camera
   that moves on every shot (reveals, push-ins, orbits, snaps, top-downs, crane moves), occluder wipes
   on scene changes, quiet captions, and narration with natural sentence breaths. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {FPS, Timeline, V3, shotOf} from '../engine/kit';
import {CameraRig, Lights} from '../engine/World';
import {Look} from '../engine/Look';
import {Actor} from '../engine/Doodle';
import {CelCtx, CutWipe, Doll, DollHold, DollPose} from '../engine/Cel';
import {Track, camAt, orbit, pushIn, reveal, snapIn, topDown, track, wipeCuts} from '../engine/CamTrack';
import type {EpisodeModule} from '../engine/Episode';
import {MonaOverlays, camFor, sceneFor, sfx, stage} from './monalisa';

const TRACK: Track = {
  hook: reveal([2.0, 2.55, -10.5], [2.3, 2.6, -11.85], [1.0, 1.55, 1.2], [0, 1.35, -6], 0.5),
  walkout: track([-1.6, 1.45, 1.2], [2.4, 1.5, 1.0], [-1.2, 1.2, -2.6], [2.4, 1.2, -2.6]),
  vincenzo: snapIn([0.35, 1.5, 0.6], [0, 1.38, -3.2], [0.1, 1.42, -1.5], 0.35),
  glass: orbit([-0.45, 1.5, -5.2], 3.0, 1.7, 0.5, -0.1),
  monday: [{u: 0, pos: [0, 5.5, 3], look: [0, 2.2, -10]}, {u: 1, pos: [0.2, 1.7, -1.5], look: [0, 1.7, -11]}],
  smock: track([-4.2, 1.5, 2.0], [-1.2, 1.5, 1.6], [-1.6, 1.2, -2], [1.0, 1.2, -2.2]),
  nobody: pushIn([2.6, 1.45, 1.8], [-0.4, 1.2, -2.6], 1.2),
  lift: [{u: 0, pos: [-1.5, 1.25, -2.4], look: [0.35, 1.6, -5.3]}, {u: 1, pos: [-1.2, 1.45, -3.0], look: [0.35, 1.8, -5.4]}],
  stairs: [{u: 0, pos: [2.8, 3.3, 3.2], look: [-0.6, 1.0, -1.0]}, {u: 1, pos: [1.7, 2.3, 1.6], look: [-0.2, 0.9, -1.0]}],
  locked: snapIn([1.7, 1.5, 0.7], [0.9, 1.3, -3.2], [1.05, 1.45, -1.5], 0.3),
  plumber: track([0.7, 1.5, 2.9], [0.3, 1.5, 1.6], [0.4, 1.2, -3], [0.7, 1.2, -3]),
  gone: pushIn([0, 1.7, 1.5], [0, 2.0, -5.9], 3.0),
  guards: pushIn([0.15, 1.5, 1.6], [0.15, 1.15, -2.5], 0.9),
  police: track([1.9, 1.6, 4.0], [0.6, 1.6, 3.0], [0, 1.1, 0.3]),
  table: pushIn([0.45, 1.5, 2.6], [0.1, 1.0, -0.4], 0.9),
  under: [{u: 0, pos: [0.7, 0.25, 1.3], look: [0, 0.08, -1]}, {u: 1, pos: [0.3, 0.2, 0.35], look: [0, 0.06, -1]}],
  thumb: [{u: 0, pos: [0.4, 2.1, -4.4], look: [0.15, 2.1, -5.8]}, {u: 1, pos: [0.25, 2.15, -5.0], look: [0.2, 2.2, -5.8]}],
  nocheck: [{u: 0, pos: [0.1, 2.0, -5.1], look: [0, 2.0, -5.85]}, {u: 1, pos: [0, 1.8, -2.2], look: [0, 2.0, -5.85]}],
  trunk: topDown([2.4, 0.6, -2.2], 2.2, 1.5),
  wall: [{u: 0, pos: [0, 1.4, 1.5], look: [0, 1.8, -5.8]}, {u: 1, pos: [0, 2.7, 0.4], look: [0, 2.0, -5.8]}],
  florence: orbit([0.6, 1.3, -1.6], 2.6, 1.6, -0.7, -0.15),
  arrest: snapIn([0.5, 1.5, 2.2], [0, 1.25, -1.3], [0.2, 1.4, 0.5], 0.12),
  before: [{u: 0, pos: [0, 2.0, -4.6], look: [0, 2.0, -5.8]}, {u: 1, pos: [0, 1.85, 0.6], look: [0, 2.0, -5.8]}],
  end: [{u: 0, pos: [0, 1.5, 1.0], look: [0, 2.0, -5.8]}, {u: 1, pos: [0, 3.3, 4.6], look: [0, 2.0, -5.8]}],
};
const WIPES = ['walkout', 'smock', 'stairs', 'police', 'picasso', 'florence', 'before', 'end'];

/** The 2D cast's props mapped to 3D props in the dolls' hands. */
const holdOf = (a: Actor): DollHold | undefined => {
  if (!a.hold) return undefined;
  if (a.hair === 'cap') return 'pipe';
  if (a.hair === 'kepi') return 'paper';
  if (a.hair === 'beret') return 'plank';
  return 'mona';
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (k: string) => shotOf(tl, k).s;
  const base = camFor(tl, t);
  const id = base.id;
  const c = id === 'picasso' ? {pos: base.cam.pos, look: base.cam.look, fov: 38} : camAt(tl, TRACK, t, 38);
  const {actors, g} = stage(tl, id, t);
  // face the way they move (the 2D cast only flipped left/right)
  const before = stage(tl, id, Math.max(S(id), t - 0.12)).actors, after = stage(tl, id, t + 0.12).actors;
  const dolls = actors.filter((a) => a.show !== false).map((a, i) => {
    const b = before[i]?.p ?? a.p, f = after[i]?.p ?? a.p;
    const vx = f[0] - b[0], vz = f[2] - b[2];
    const moving = Math.hypot(vx, vz) > 0.03;
    const toCam = Math.atan2(c.pos[0] - a.p[0], c.pos[2] - a.p[2]);
    return {a, rotY: moving ? Math.atan2(vx, vz) : toCam + (a.flip ? -0.35 : 0.35) * 0.6};
  });
  const shake = id === 'arrest' && t - S('arrest') < 0.35 ? 0.04 : 0;
  const night = false;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: '#9cc9ee'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 38, position: [0, 1.6, 4]}}>
        <CameraRig pos={c.pos as V3} look={c.look as V3} t={t} fov={c.fov} shake={shake} />
        <Lights sun={[5, 12, 9]} intensity={night ? 1.2 : 2.6} shadowSize={14} />
        <CelCtx.Provider value>
          {sceneFor(tl, id, t, g)}
        </CelCtx.Provider>
        {dolls.map(({a, rotY}, i) => (
          <Doll key={i} p={a.p} rotY={rotY} t={t} mood={a.mood} pose={a.pose as DollPose} hair={a.hair} hairColor={a.hairColor} shirt={a.shirt} pants={a.pants}
            mustache={a.mustache} glasses={a.glasses} stripes={a.stripes} smock={a.smock} badge={a.badge} hold={holdOf(a)} seed={a.seed ?? i} look={a.look}
            tie={a.hair === 'side' && !a.smock ? '#b8322f' : undefined} s={(a.h ?? 1.7) / 1.7} />
        ))}
        <CutWipe t={t} cuts={wipeCuts(tl, WIPES)} />
        <Look env={0.9} exposure={1.08} bloom={0.32} ao={0.45} sat={0.14} vignette={0.42} />
      </ThreeCanvas>
      <MonaOverlays tl={tl} qT={base.qT} id={id} t={t} />
    </AbsoluteFill>
  );
};

export const monalisa_toon: EpisodeModule = {Visual, sfx, captionStyle: 'quiet', captionY: 0.6};
