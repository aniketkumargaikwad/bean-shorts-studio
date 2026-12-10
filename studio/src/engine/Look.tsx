/* Cinematic render look for every 3D episode: image-based lighting (studio reflections),
   ACES filmic tone mapping, soft shadows, ambient occlusion, bloom, vignette, anti-aliasing.
   Closes the gap to the Blender/Unreal-style references without any paid tools. */
import React, {useEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three-stdlib';
import {EffectComposer, N8AO, Bloom, Vignette, SMAA, BrightnessContrast, HueSaturation} from '@react-three/postprocessing';

/** keepEnv: leave scene.environment alone (an <HDRI> from CC0.tsx provides it). */
export const Look: React.FC<{env?: number; exposure?: number; bloom?: number; ao?: number; sat?: number; keepEnv?: boolean; vignette?: number}> = ({env = 0.9, exposure = 1.0, bloom = 0.35, ao = 1.6, sat = 0.08, keepEnv = false, vignette = 0.55}) => {
  const {gl, scene} = useThree();
  const envMap = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return tex;
  }, [gl]);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = exposure;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!keepEnv) { scene.environment = envMap; (scene as any).environmentIntensity = env; }
  useEffect(() => () => envMap.dispose(), [envMap]);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {ao > 0 ? <N8AO aoRadius={1.2} intensity={ao} distanceFalloff={1} quality="medium" halfRes /> : <></>}
      {bloom > 0 ? <Bloom intensity={bloom} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur /> : <></>}
      <HueSaturation saturation={sat} />
      <BrightnessContrast contrast={0.06} />
      <Vignette offset={0.3} darkness={vignette} />
      <SMAA />
    </EffectComposer>
  );
};

/** Shared procedural grain texture: breaks up flat CG surfaces (used as roughness + bump). */
let _grain: THREE.CanvasTexture | null = null;
export const grainTexture = () => {
  if (_grain) return _grain;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const ctx = c.getContext('2d')!; const img = ctx.createImageData(n, n);
  let seed = 12345; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n * n; i++) { const v = 170 + r() * 70 + (r() < 0.02 ? -60 : 0); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  _grain = new THREE.CanvasTexture(c); _grain.wrapS = _grain.wrapT = THREE.RepeatWrapping; _grain.repeat.set(2, 2);
  return _grain;
};

/* ---------- procedural PBR-ish textures (no downloads) ---------- */
export type TexKind = 'soil' | 'concrete' | 'metal' | 'grass' | 'wood' | 'stone';
const _tex = new Map<string, THREE.CanvasTexture>();
const _base = new Map<TexKind, HTMLCanvasElement>();

const hash = (x: number, y: number, s: number) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x: number, y: number, s: number, per: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const w = (a: number) => ((a % per) + per) % per;
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s), c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number, s: number, per: number, oct = 5) => { let v = 0, amp = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += amp * vnoise(x * f, y * f, s + i, per * f); amp *= 0.5; f *= 2; } return v; };

const baseCanvas = (kind: TexKind) => {
  if (_base.has(kind)) return _base.get(kind)!;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const ctx = c.getContext('2d')!; const img = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n) * 8, v = (y / n) * 8; let g = 1, tint = [1, 1, 1];
    switch (kind) {
      case 'soil': { const f = fbm(u, v, 1, 8); const strata = 0.5 + 0.5 * Math.sin(v * 3.1 + fbm(u, v, 9, 8) * 4); g = 0.62 + f * 0.45 + strata * 0.08 + (hash(x, y, 3) < 0.012 ? -0.35 : 0) + (hash(x, y, 5) < 0.008 ? 0.25 : 0); break; }
      case 'concrete': { const f = fbm(u * 1.5, v * 1.5, 2, 12); g = 0.78 + f * 0.25 + (hash(x, y, 4) - 0.5) * 0.12 + (hash(x, y, 8) < 0.004 ? -0.3 : 0); break; }
      case 'metal': { const f = fbm(u * 0.3, v * 12, 3, 8); g = 0.82 + f * 0.2 + (hash(x, y * 7, 2) - 0.5) * 0.05; break; }
      case 'grass': { const f = fbm(u * 2, v * 2, 4, 16); const blade = hash(x, Math.floor(y / 3), 6); g = 0.7 + f * 0.35 + (blade - 0.5) * 0.25; tint = [0.92, 1.05, 0.85]; break; }
      case 'wood': { const f = fbm(u * 0.4, v * 6, 5, 8); g = 0.75 + 0.1 * Math.sin((v + f * 2.5) * 9) + f * 0.2; tint = [1.05, 0.98, 0.9]; break; }
      case 'stone': { const f = fbm(u * 2, v * 2, 7, 16); const cell = vnoise(u * 3, v * 3, 11, 24); g = 0.7 + f * 0.3 - (cell > 0.78 ? 0.25 : 0); break; }
    }
    const i = (y * n + x) * 4; const val = Math.max(0, Math.min(1, g));
    img.data[i] = Math.min(255, val * 255 * tint[0]); img.data[i + 1] = Math.min(255, val * 255 * tint[1]); img.data[i + 2] = Math.min(255, val * 255 * tint[2]); img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); _base.set(kind, c); return c;
};

/** Tileable texture of `kind`, repeated (rx, ry) times; cached per bucket. */
export const procTex = (kind: TexKind, rx = 1, ry = 1) => {
  const bx = Math.max(1, Math.round(rx * 2) / 2), by = Math.max(1, Math.round(ry * 2) / 2);
  const key = `${kind}:${bx}:${by}`;
  let t = _tex.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(baseCanvas(kind)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(bx, by);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; _tex.set(key, t);
  }
  return t;
};
