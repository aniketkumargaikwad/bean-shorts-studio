/* Real CC0 assets in the three.js scenes (the "Option A" look): Poly Haven HDRIs for light and sky,
   PBR textures (colour + normal + AO/roughness/metal), glTF models, and Quaternius animated people.
   Fetch them with tools/assets/fetch_cc0.py. Everything loads through useLoader (Suspense), which
   <ThreeCanvas> turns into delayRender, so frames wait until assets are ready. */
import React, {useMemo} from 'react';
import {useLoader, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader, RGBELoader, SkeletonUtils} from 'three-stdlib';
import {staticFile} from 'remotion';
import type {V3} from './kit';

const BASE = 'assets/cc0';

/** HDRI as image-based lighting (and optionally the visible sky). */
export const HDRI: React.FC<{name: string; res?: '1k' | '2k'; background?: boolean; intensity?: number; bgIntensity?: number; blur?: number; rotY?: number}> = ({name, res = '1k', background = false, intensity = 1, bgIntensity = 1, blur = 0, rotY = 0}) => {
  const hdr = useLoader(RGBELoader, staticFile(`${BASE}/hdri/${name}_${res}.hdr`));
  const {gl, scene} = useThree();
  const env = useMemo(() => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromEquirectangular(hdr).texture; pm.dispose(); return t;
  }, [hdr, gl]);
  scene.environment = env;
  (scene as any).environmentIntensity = intensity;
  (scene as any).environmentRotation = new THREE.Euler(0, rotY, 0);
  if (background) {
    scene.background = hdr;
    (scene as any).backgroundIntensity = bgIntensity;
    (scene as any).backgroundBlurriness = blur;
    (scene as any).backgroundRotation = new THREE.Euler(0, rotY, 0);
  }
  return null;
};

type PBRSet = {map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture; metalnessMap: THREE.Texture};
/** Poly Haven texture set, tiled `rep` times. Each call gets its own clones so repeats don't clash. */
export const usePBR = (name: string, rep: [number, number] = [1, 1]): PBRSet => {
  const [d, n, a] = useLoader(THREE.TextureLoader, ['diff', 'nor', 'arm'].map((k) => staticFile(`${BASE}/tex/${name}/${k}.jpg`)));
  return useMemo(() => {
    const prep = (src: THREE.Texture, srgb = false) => {
      const t = src.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
      t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
    };
    const arm = prep(a);
    return {map: prep(d, true), normalMap: prep(n), roughnessMap: arm, aoMap: arm, metalnessMap: arm};
  }, [d, n, a, rep[0], rep[1]]);
};

/** A flat textured surface (floor, wall, ground). `rot` defaults to lying flat. */
export const PBRPlane: React.FC<{tex: string; p: V3; size: [number, number]; rep?: [number, number]; rot?: V3; tint?: string; normal?: number; rough?: number}> = ({tex, p, size, rep, rot = [-Math.PI / 2, 0, 0], tint = '#ffffff', normal = 1, rough = 1}) => {
  const m = usePBR(tex, rep ?? [size[0] / 2, size[1] / 2]);
  return (
    <mesh position={p} rotation={rot} receiveShadow>
      <planeGeometry args={[size[0], size[1]]} />
      <meshStandardMaterial {...m} color={tint} metalness={1} roughness={rough} normalScale={new THREE.Vector2(normal, normal)} />
    </mesh>
  );
};

/** A textured box (walls with thickness, counters, slabs). */
export const PBRBox: React.FC<{tex: string; p: V3; s: V3; rep?: [number, number]; tint?: string; rot?: V3}> = ({tex, p, s, rep, tint = '#ffffff', rot}) => {
  const m = usePBR(tex, rep ?? [Math.max(s[0], s[2]) / 2, s[1] / 2]);
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial {...m} color={tint} metalness={1} roughness={1} />
    </mesh>
  );
};

/** A Poly Haven glTF model at real-world scale (or scaled so its height is `h` metres). Feet on y=0. */
export const Model: React.FC<{name: string; p: V3; rotY?: number; rot?: V3; s?: number; h?: number; tint?: string; onReady?: (o: THREE.Object3D) => void}> = ({name, p, rotY = 0, rot, s, h, tint}) => {
  const g = useLoader(GLTFLoader, staticFile(`${BASE}/models/${name}/${name}.gltf`));
  const obj = useMemo(() => {
    const c = g.scene.clone(true);
    c.traverse((o: any) => {
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true;
        if (tint) { o.material = o.material.clone(); o.material.color = new THREE.Color(tint); }
      }
    });
    c.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c);
    const k = s ?? (h ? h / Math.max(1e-3, box.max.y - box.min.y) : 1);
    const wrap = new THREE.Group(); c.position.y = -box.min.y; wrap.add(c); wrap.scale.setScalar(k);
    return wrap;
  }, [g, s, h, tint]);
  return <primitive object={obj} position={p} rotation={rot ?? [0, rotY, 0]} />;
};

/** Quaternius animated person. `anim` is a clip name (Idle, Walk, Run, Wave, Interact, Punch_Right...),
 *  played deterministically at time `t`. Normalised to `h` metres tall, feet on y=0. */
export const Person: React.FC<{who?: string; p: V3; rotY?: number; anim?: string; t: number; h?: number; speed?: number; vest?: string; helmet?: string; tints?: Record<string, string>}> = ({who = 'worker', p, rotY = 0, anim = 'Idle', t, h = 1.72, speed = 1, vest, helmet, tints}) => {
  const g = useLoader(GLTFLoader, staticFile(`${BASE}/people/${who}.glb`));
  const {obj, mixer, clips} = useMemo(() => {
    const c = SkeletonUtils.clone(g.scene) as THREE.Object3D;
    c.traverse((o: any) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const next = mats.map((m: any) => {
          const n = m.clone();
          if (vest && /Vest/i.test(m.name)) n.color = new THREE.Color(vest);
          if (helmet && /Yellow/i.test(m.name)) n.color = new THREE.Color(helmet);
          if (tints) for (const [k, v] of Object.entries(tints)) if (new RegExp(k, 'i').test(m.name)) n.color = new THREE.Color(v);
          n.roughness = Math.max(0.55, n.roughness ?? 0.7);
          return n;
        });
        o.material = Array.isArray(o.material) ? next : next[0];
      }
    });
    c.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c, true);
    const wrap = new THREE.Group(); wrap.add(c);
    const k = h / Math.max(1e-3, box.max.y - box.min.y); c.position.y = -box.min.y; wrap.scale.setScalar(k);
    const mx = new THREE.AnimationMixer(c);
    const map: Record<string, THREE.AnimationClip> = {};
    g.animations.forEach((a) => { map[a.name.replace(/^.*\|/, '')] = a; });
    return {obj: wrap, mixer: mx, clips: map};
  }, [g, h, vest, helmet, JSON.stringify(tints ?? {})]);
  const lc = anim.toLowerCase();
  const clip = clips[anim] ?? Object.entries(clips).find(([k]) => k.toLowerCase().endsWith(lc))?.[1]
    ?? Object.entries(clips).find(([k]) => k.toLowerCase().includes(lc))?.[1]
    ?? Object.entries(clips).find(([k]) => /idle|standing/i.test(k))?.[1] ?? Object.values(clips)[0];
  mixer.stopAllAction();
  const act = mixer.clipAction(clip); act.reset(); act.play();
  mixer.setTime((t * speed) % clip.duration);
  return <primitive object={obj} position={p} rotation={[0, rotY, 0]} />;
};
