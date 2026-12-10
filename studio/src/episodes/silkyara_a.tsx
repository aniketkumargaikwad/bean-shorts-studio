/* Bach Nikle #1, "Option A" look: the same shots, camera, timing and overlays as silkyara.tsx, rebuilt with
   real CC0 assets: Poly Haven HDRI skies and light, PBR rock / soil / shotcrete textures on the terrain,
   rubble and tunnel, scanned boulders, real floodlights, generator and barriers, and animated Quaternius
   workers in place of the procedural mannequins. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {FPS, Timeline, V3, cameraAt, clamp, noise, shotOf} from '../engine/kit';
import {CameraRig} from '../engine/World';
import {Look} from '../engine/Look';
import {HDRI, Model, usePBR} from '../engine/CC0';
import {RealSkin} from '../engine/Real';
import type {EpisodeModule} from '../engine/Episode';
import {EndCard, FOV, R0, R1, SET, SilkOverlays, camKeys, curShot, sceneFor, sfx} from './silkyara';

/** Loads the texture sets and hands them to the Real.tsx kit through the skin context. */
const Skinned: React.FC<{children: React.ReactNode; set: string}> = ({children, set}) => {
  const lining = usePBR('concrete_wall_004', [15, 3]);
  const floor = usePBR('dry_ground_rocks', [3, 15]);
  const rock = usePBR('aerial_rocks_02', [1, 1]);
  const soil = usePBR('brown_mud_rocks_01', [3, 12]);
  const portal = usePBR('concrete_wall_004', [6, 3]);
  const outdoor = set === 'valley' || set === 'night' || set === 'rig';
  return <RealSkin.Provider value={{lining, floor, rock, soil, portal, people: true, noSky: outdoor}}>{children}</RealSkin.Provider>;
};

/** Real props dressing each set. */
const Dressing: React.FC<{set: string; id: string}> = ({set, id}) => {
  if (set === 'valley' || set === 'night') return <group>
    <Model name="mountainside" p={[-17, 0, -1]} s={1.6} rotY={0.4} />
    <Model name="mountainside" p={[17, 0, -1.5]} s={1.6} rotY={-2.6} />
    <Model name="boulder_01" p={[-7.5, 0, 6]} s={1.2} rotY={0.8} />
    <Model name="namaqualand_boulder_02" p={[8, 0, 4]} s={1.1} rotY={2.1} />
    <Model name="rock_moss_set_01" p={[-12, 0, 12]} s={1.3} />
    <Model name="concrete_road_barrier" p={[-3, 0, 9]} rotY={0.1} />
    <Model name="concrete_road_barrier" p={[-1.3, 0, 9.2]} rotY={-0.05} />
    <Model name="concrete_road_barrier" p={[3.2, 0, 9]} rotY={0.08} />
    <Model name="portable_generator" p={[6.5, 0, 7]} rotY={-0.6} s={1.3} />
    {[0, 1, 2, 3, 4].map((i) => <Model key={i} name="cement_bag" p={[-6 + (i % 3) * 0.5, 0.18 * Math.floor(i / 3), 8 + (i % 2) * 0.4]} rotY={i * 0.4} />)}
    {set === 'night' && [-11, 11].map((x) => <Model key={x} name="flood_lights" p={[x, 0, 13]} s={2.2} rotY={x < 0 ? -2.6 : 2.6} />)}
  </group>;
  if (set === 'tunnel') return <group>
    <Model name="boulder_01" p={[-2.6, 0, R0 + 3.6]} s={0.9} rotY={0.5} />
    <Model name="namaqualand_boulder_02" p={[2.8, 0, R0 + 4]} s={0.8} rotY={1.7} />
    <Model name="portable_generator" p={[3.6, 0, -12]} rotY={-1.6} />
    {id !== 'auger' && id !== 'machine' && id !== 'break' && <Model name="concrete_road_barrier" p={[-3, 0, -14]} rotY={1.5} />}
    {[0, 1, 2].map((i) => <Model key={i} name="cement_bag" p={[-3.6, 0.18 * (i % 2), -10 - i * 0.6]} rotY={i * 0.7} />)}
  </group>;
  if (set === 'trapped') return <group>
    <Model name="boulder_01" p={[-3, 0, R1 + 4.2]} s={0.9} rotY={1.1} />
    <Model name="namaqualand_boulder_02" p={[2.6, 0, R1 + 4.5]} s={0.8} rotY={0.2} />
    {[0, 1].map((i) => <Model key={i} name="cement_bag" p={[3.4, 0, -99 + i * 0.7]} rotY={i} />)}
  </group>;
  return null;
};

const HDR: Record<string, {name: string; bg: boolean; i: number; bgI?: number; rot?: number}> = {
  valley: {name: 'drakensberg_solitary_mountain_puresky', bg: true, i: 1.0, bgI: 1.0, rot: 2.2},
  rig: {name: 'drakensberg_solitary_mountain_puresky', bg: true, i: 1.0, bgI: 1.0, rot: 2.2},
  night: {name: 'dikhololo_night', bg: true, i: 0.5, bgI: 0.6, rot: 0.6},
  tunnel: {name: 'concrete_tunnel', bg: false, i: 0.8},
  trapped: {name: 'concrete_tunnel', bg: false, i: 0.45},
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (id: string) => shotOf(tl, id).s;
  const id = curShot(tl, t); const tt = t - S(id);
  const set = SET[id];
  const c = cameraAt(tl, camKeys, t);
  const shakeAmt = id === 'fall' ? 0.12 * (1 - clamp((tt - 0.6) / 1.5)) : id === 'break' && tt < 1.6 ? 0.03 : 0;
  const cam = {pos: [c.pos[0] + noise(t, 1) * shakeAmt, c.pos[1] + noise(t, 2) * shakeAmt, c.pos[2]] as V3, look: c.look, fov: FOV};
  const h = HDR[set];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: id === 'camera' ? 'saturate(0.55) contrast(1.15) brightness(1.1) hue-rotate(-8deg)' : 'contrast(1.05) saturate(0.82) hue-rotate(-4deg)'}}>
        <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 30, 120], far: 6000}}>
          <CameraRig pos={cam.pos} look={cam.look} t={t} fov={FOV} />
          {h && <HDRI name={h.name} res={h.bg ? '2k' : '1k'} background={h.bg} intensity={h.i} bgIntensity={h.bgI} rotY={h.rot} />}
          <Skinned set={set}>
            {sceneFor(id, t, tt)}
            <Dressing set={set} id={id} />
          </Skinned>
          <Look keepEnv={!!h} env={0.35} exposure={id === 'wait' || id === 'out' || id === 'end' ? 1.15 : id === 'through' || id === 'dig' ? 0.85 : 1.0} bloom={0.4} ao={0.9} sat={0.06} />
        </ThreeCanvas>
      </AbsoluteFill>
      <SilkOverlays tl={tl} cam={cam} id={id} />
    </AbsoluteFill>
  );
};

export const silkyara_a: EpisodeModule = {Visual, sfx, captionStyle: 'clean', captionY: 0.7, EndCard, music: {file: 'music/curious_100bpm.wav', vol: 0}};
