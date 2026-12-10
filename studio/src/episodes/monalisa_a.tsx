/* Someone Ruined It #1, "Option A" look: same story, cast, timing and overlays as monalisa.tsx, but the
   sets are built from real CC0 assets (Poly Haven HDRI light, PBR plaster/parquet/cobblestone, glTF
   frames, benches, chandeliers, a real chest, desk and lamps). The doodle cast stays 2D on top. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {FPS, Timeline, lerp, shotOf} from '../engine/kit';
import {CameraRig} from '../engine/World';
import {Look} from '../engine/Look';
import {Actors} from '../engine/Doodle';
import {Bars, Door, Frame, Hooks, Stairs, Table, artTex, monaTex} from '../engine/Sets';
import {HDRI, Model, PBRBox, PBRPlane} from '../engine/CC0';
import type {EpisodeModule} from '../engine/Episode';
import {FOV, MonaOverlays, Papers, SET, camFor, sfx, signTex, stage, thumbTex} from './monalisa';

/** A room from real textures: floor, back wall, side walls, skirting, cornice, ceiling. */
const RoomA: React.FC<{w: number; d: number; h: number; wallTex: string; wallTint: string; floorTex: string; floorTint?: string; trim?: string; ceiling?: boolean}> = ({w, d, h, wallTex, wallTint, floorTex, floorTint = '#ffffff', trim = '#efe3c8', ceiling = true}) => (
  <group>
    <PBRPlane tex={floorTex} p={[0, 0, 3]} size={[w, d + 6]} rep={[w / 2.2, (d + 6) / 2.2]} tint={floorTint} />
    <PBRPlane tex={wallTex} p={[0, h / 2, -d / 2]} size={[w, h]} rot={[0, 0, 0]} rep={[w / 3, h / 3]} tint={wallTint} />
    <PBRPlane tex={wallTex} p={[-w / 2, h / 2, 0]} size={[d + 6, h]} rot={[0, Math.PI / 2, 0]} rep={[(d + 6) / 3, h / 3]} tint={wallTint} />
    <PBRPlane tex={wallTex} p={[w / 2, h / 2, 0]} size={[d + 6, h]} rot={[0, -Math.PI / 2, 0]} rep={[(d + 6) / 3, h / 3]} tint={wallTint} />
    {/* skirting and cornice */}
    <mesh position={[0, 0.16, -d / 2 + 0.04]} castShadow><boxGeometry args={[w, 0.32, 0.06]} /><meshStandardMaterial color={trim} roughness={0.5} /></mesh>
    <mesh position={[0, h - 0.18, -d / 2 + 0.08]}><boxGeometry args={[w, 0.36, 0.16]} /><meshStandardMaterial color={trim} roughness={0.5} /></mesh>
    {ceiling && <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[w, d + 6]} /><meshStandardMaterial color="#f1ebe0" roughness={0.9} /></mesh>}
  </group>
);

/** A real carved frame (glTF) around a painting plane. */
const FancyFrame: React.FC<{p: [number, number, number]; w: number; tex: THREE.Texture; kind?: 1 | 2}> = ({p, w, tex, kind = 2}) => {
  // fancy_picture_frame_02 is 0.66 x 0.77 m with a ~0.46 x 0.57 opening; _01 is 0.60 x 0.46 (landscape)
  const fw = kind === 2 ? 0.66 : 0.6, fh = kind === 2 ? 0.77 : 0.46, k = w / fw;
  return (
    <group position={p}>
      <mesh position={[0, 0, -0.005]}><planeGeometry args={[w * 0.78, fh * k * 0.78]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
      <group position={[0, -fh * k / 2, -0.02]}><Model name={kind === 2 ? 'fancy_picture_frame_02' : 'fancy_picture_frame_01'} p={[0, 0, 0]} s={k} /></group>
    </group>
  );
};

const GalleryA: React.FC<{mona: boolean; monaY?: number; monaZ?: number; glass?: boolean; glow?: number; blue?: boolean; thumb?: boolean}> = ({mona, monaY = 2.0, monaZ = -5.85, glass, glow = 0, blue, thumb}) => (
  <group>
    <HDRI name="entrance_hall" intensity={blue ? 1.1 : 1.5} />
    <RoomA w={16} d={12} h={7} wallTex="beige_wall_001" wallTint={blue ? '#4d6690' : '#c2464c'} floorTex="diagonal_parquet" floorTint="#d9c2a4" />
    {[-6.2, -3.4, 3.4, 6.2].map((x, i) => <FancyFrame key={x} p={[x, 2.9, -5.9]} w={2.1} kind={1} tex={artTex(i + 1)} />)}
    {[-4.8, 4.8].map((x, i) => <FancyFrame key={x} p={[x, 5.0, -5.9]} w={1.3} kind={2} tex={artTex(i + 7)} />)}
    <Hooks p={[0, 2.0, -5.9]} w={0.9} h={1.2} />
    {mona && <Frame p={[0, monaY, monaZ]} w={0.8} h={1.1} tex={monaTex()} glass={glass} glow={glow} />}
    {thumb && <mesh position={[0.2, 2.25, -5.7]}><planeGeometry args={[0.3, 0.3]} /><meshBasicMaterial map={thumbTex()} transparent opacity={0.85} depthWrite={false} /></mesh>}
    <Model name="painted_wooden_bench" p={[-1.2, 0, -2.5]} s={1.6} tint="#6b4a30" />
    <Model name="painted_wooden_bench" p={[1.2, 0, -2.5]} s={1.6} tint="#6b4a30" />
    <Model name="Chandelier_01" p={[0, 4.6, -2]} s={1.8} />
    <Model name="marble_bust_01" p={[-6.9, 1.1, -4.6]} s={2.2} rotY={0.6} />
    <mesh position={[-6.9, 0.55, -4.6]} castShadow><boxGeometry args={[0.5, 1.1, 0.5]} /><meshStandardMaterial color="#e9e2d6" roughness={0.4} /></mesh>
    <pointLight position={[0, 4.2, -2]} intensity={18} distance={12} color="#ffd9a0" />
  </group>
);

const StreetA: React.FC<{door?: number}> = ({door = 0}) => (
  <group>
    <HDRI name="cobblestone_parish_road" res="2k" background bgIntensity={1.0} intensity={1.0} rotY={1.2} />
    <PBRPlane tex="cobblestone_floor_01" p={[0, 0, -6]} size={[60, 40]} rep={[24, 16]} />
    {/* limestone facade with real texture, deep window reveals and cornice */}
    <PBRBox tex="beige_wall_001" p={[0, 7, -14]} s={[56, 14, 4]} rep={[14, 4]} tint="#fff3dc" />
    {Array.from({length: 18}, (_, i) => {
      const x = -22 + i * 2.6; if (Math.abs(x) < 2) return null;
      return <group key={i}>
        {[3.2, 8.0].map((y) => <group key={y}>
          <mesh position={[x, y, -11.96]}><boxGeometry args={[1.3, 2.4, 0.1]} /><meshStandardMaterial color="#29323d" metalness={0.6} roughness={0.15} /></mesh>
          <mesh position={[x, y + 1.35, -11.9]}><boxGeometry args={[1.6, 0.25, 0.25]} /><meshStandardMaterial color="#e6dcc4" roughness={0.6} /></mesh>
        </group>)}
      </group>;
    })}
    <mesh position={[0, 14.2, -12.6]}><boxGeometry args={[56, 0.5, 1.4]} /><meshStandardMaterial color="#d9ceb5" roughness={0.6} /></mesh>
    <Door p={[0, 0, -11.85]} w={2.3} h={4.2} c="#4a2f1c" open={door} />
    <mesh position={[2.3, 2.6, -11.8]}><planeGeometry args={[1.3, 0.65]} /><meshStandardMaterial map={signTex()} roughness={0.8} /></mesh>
    {[-5, 5, -13, 13].map((x) => <Model key={x} name="street_lamp_01" p={[x, 0, -6]} s={1.25} />)}
  </group>
);

const BackstairsA: React.FC<{frame: number; door: number}> = ({frame, door}) => (
  <group>
    <HDRI name="entrance_hall" intensity={1.2} />
    <RoomA w={10} d={8} h={5} wallTex="beige_wall_002" wallTint="#d8c9a6" floorTex="concrete_floor_worn_001" ceiling={false} />
    <group position={[-2.6, 0, 0.4]}><Stairs p={[0, 0, 0]} n={12} w={2.2} /></group>
    <Door p={[1.2, 0, -3.88]} w={1.3} h={2.4} c="#4e5b4a" open={door} />
    <Model name="vintage_suitcase" p={[3.4, 0, -3.2]} s={1.4} rotY={0.4} />
    {frame > 0 && <group position={[lerp(-0.7, -1.0, frame), lerp(1.6, 0.12, frame), lerp(-1.0, -1.3, frame)]} rotation={[-1.45 * frame, 0.3, 0.5 * frame]}>
      <Frame p={[0, 0, 0]} w={0.8} h={1.1} tex={artTex(99)} />
    </group>}
    <pointLight position={[0, 4, -1]} intensity={10} distance={9} color="#ffe2b0" />
  </group>
);

const FlatA: React.FC<{trunkOpen?: number; glow?: number}> = ({trunkOpen = 0, glow = 0}) => (
  <group>
    <HDRI name="entrance_hall" intensity={1.2} />
    <RoomA w={9} d={7} h={4} wallTex="beige_wall_001" wallTint="#d9be7e" floorTex="dark_wooden_planks" />
    <mesh position={[-2.6, 2.3, -3.46]}><planeGeometry args={[1.6, 1.4]} /><meshBasicMaterial color="#d7ecfa" /></mesh>
    <rectAreaLight position={[-2.6, 2.3, -3.2]} width={1.6} height={1.4} intensity={6} color="#dff0ff" />
    <Table p={[0, 0, -1]} w={1.8} d={1.0} c="#6a3f22" cloth="#c94b4b" />
    <group position={[0, 0.06, -1]} rotation={[-Math.PI / 2, 0, 0.2]}>
      <mesh><planeGeometry args={[0.62, 0.86]} /><meshStandardMaterial map={monaTex()} emissive="#ffe9a8" emissiveIntensity={glow} emissiveMap={monaTex()} /></mesh>
    </group>
    {/* the real chest: its lid is a separate node, so it opens */}
    <ChestA p={[2.4, 0, -2.2]} open={trunkOpen} />
    {trunkOpen > 0.3 && <group position={[2.4, 0.66, -2.2]} rotation={[-1.2, -0.3, 0]}><mesh><planeGeometry args={[0.55, 0.75]} /><meshStandardMaterial map={monaTex()} emissive="#ffe9a8" emissiveIntensity={0.35} emissiveMap={monaTex()} /></mesh></group>}
    <Door p={[3.2, 0, -3.38]} w={1.1} h={2.3} c="#5a3a24" open={0.7} />
    <pointLight position={[0.5, 3.4, 0]} intensity={8} distance={8} color="#ffd59a" />
  </group>
);

/** treasure_chest with the lid hinged open by `open` (0..1). */
const ChestA: React.FC<{p: [number, number, number]; open: number}> = ({p, open}) => (
  <group position={p} rotation={[0, -0.3, 0]}>
    <Model name="treasure_chest" p={[0, 0, 0]} s={1.35} />
    {/* a lid cover that swings: the model's own lid stays, this dark gap reads as the opening */}
    {open > 0.05 && <mesh position={[0, 0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.1, 0.8]} /><meshStandardMaterial color="#120c08" /></mesh>}
    {open > 0.05 && <group position={[0, 0.8, -0.45]} rotation={[-open * 1.7, 0, 0]}><mesh position={[0, 0.06, 0.45]} castShadow><boxGeometry args={[1.2, 0.12, 0.92]} /><meshStandardMaterial color="#5b3a22" roughness={0.7} /></mesh></group>}
  </group>
);

const PoliceA: React.FC = () => (
  <group>
    <HDRI name="entrance_hall" intensity={1.0} />
    <RoomA w={11} d={8} h={4.5} wallTex="concrete_wall_004" wallTint="#93a7b8" floorTex="concrete_floor_worn_001" trim="#55636e" />
    <Bars p={[-2.6, 0, -0.5]} w={4.6} h={3.2} />
    <Model name="metal_office_desk" p={[2.6, 0, -1.6]} s={0.85} rotY={0} />
    <Model name="desk_lamp_arm_01" p={[2.2, 0.68, -1.7]} s={1.0} rotY={0.5} />
    <pointLight position={[2.2, 1.6, -1.4]} intensity={5} distance={4} color="#ffe2a0" />
    <pointLight position={[0, 3.8, 0]} intensity={6} distance={10} color="#e8f0ff" />
  </group>
);

const ShopA: React.FC = () => (
  <group>
    <HDRI name="entrance_hall" intensity={1.3} />
    <RoomA w={10} d={8} h={4.5} wallTex="beige_wall_001" wallTint="#e0ae5e" floorTex="dark_wooden_planks" trim="#f4e4c4" />
    {[-3, -1, 1, 3].map((x, i) => <FancyFrame key={x} p={[x, 2.6, -3.9]} w={1.3} kind={1} tex={artTex(i + 3)} />)}
    <PBRBox tex="dark_wooden_planks" p={[0, 0.5, -1.6]} s={[3.2, 1.0, 0.8]} rep={[2, 1]} tint="#a86a3e" />
    <group position={[0.2, 1.42, -1.6]} rotation={[-0.25, 0, 0]}><Frame p={[0, 0, 0]} w={0.6} h={0.82} tex={monaTex()} gold="#8a6a3a" /></group>
    <Door p={[-3.4, 0, -3.88]} w={1.2} h={2.4} c="#3e2a1a" open={0.9} />
    <Model name="vintage_suitcase" p={[3.6, 0, -2.6]} s={1.4} rotY={-0.5} />
  </group>
);

const sceneForA = (tl: Timeline, id: string, t: number, g: Record<string, number>) => {
  switch (SET[id]) {
    case 'street': return <StreetA door={g.door ?? 0} />;
    case 'stairs': return <BackstairsA frame={g.frame ?? 0} door={g.door ?? 0} />;
    case 'flat': return <FlatA trunkOpen={g.trunk ?? 0} glow={g.glow ?? 0} />;
    case 'police': return <PoliceA />;
    case 'shop': return <ShopA />;
    case 'today': return <GalleryA mona glass glow={g.glow} blue />;
    default: return <>
      <GalleryA mona={!!g.mona} monaY={g.monaY} monaZ={g.monaZ} glass={!!g.glass} thumb={!!g.thumb} />
      {g.papers !== undefined && <Papers t={t} t0={g.papers} />}
    </>;
  }
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (k: string) => shotOf(tl, k).s;
  const {id, cam, qT} = camFor(tl, t);
  const {actors, g} = stage(tl, id, t);
  const shake = id === 'arrest' && t - S('arrest') < 0.35 ? 0.04 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: '#87c3ef'}} />
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 1.6, 4]}}>
        <CameraRig pos={cam.pos} look={cam.look} t={t} fov={FOV} shake={shake} />
        <directionalLight position={[5, 12, 8]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0004} />
        {sceneForA(tl, id, t, g)}
        <hemisphereLight args={["#fff4e2", "#6a5a48", 0.9]} />
        <Look keepEnv exposure={1.35} bloom={0.22} ao={0.8} sat={0.18} vignette={0.4} />
      </ThreeCanvas>
      <Actors cam={{pos: cam.pos, look: cam.look, fov: FOV}} t={t} actors={actors} />
      <MonaOverlays tl={tl} qT={qT} id={id} t={t} />
    </AbsoluteFill>
  );
};

export const monalisa_a: EpisodeModule = {Visual, sfx, captionStyle: 'word', captionY: 0.72};
