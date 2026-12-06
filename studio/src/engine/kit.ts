import {spring} from 'remotion';

export const FPS = 30;
export type Shot = {id: string; s: number; e: number; at: string};
export type Caption = {s: number; e: number; words: {t: string; hi: boolean}[]};
export type Timeline = {id: string; duration: number; shots: Shot[]; captions: Caption[]; words: {w: string; s: number; e: number}[]};
export type Sfx = {at: number; name: string; vol?: number};
export type V3 = [number, number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => clamp(t) ** 3;
/** 0..1 progress of `time` through [start, start+dur] */
export const prog = (time: number, start: number, dur: number) => clamp((time - start) / dur);

/** Overshooting pop 0 -> ~1.15 -> 1 (the reference "pop-in" look). */
export const pop = (frame: number, startSec: number, stiff = 180) =>
  frame < startSec * FPS ? 0 : spring({frame: frame - startSec * FPS, fps: FPS, config: {damping: 9, stiffness: stiff, mass: 0.5}});

/** Soft settle 0 -> 1 without overshoot. */
export const settle = (frame: number, startSec: number) =>
  frame < startSec * FPS ? 0 : spring({frame: frame - startSec * FPS, fps: FPS, config: {damping: 20, stiffness: 90}});

/** Deterministic pseudo-noise for shakes. */
export const noise = (t: number, seed = 0) => Math.sin(t * 47.3 + seed) * 0.5 + Math.sin(t * 91.7 + seed * 2.1) * 0.3 + Math.sin(t * 13.1 + seed * 3.7) * 0.2;

export const shotOf = (tl: Timeline, id: string) => {
  const s = tl.shots.find((x) => x.id === id);
  if (!s) throw new Error('missing shot ' + id);
  return s;
};

/** Seeded RNG so every render is identical. */
export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export type CamKey = {shot: string; pos: V3; look: V3; drift?: V3; cut?: boolean; fly?: number};

/** Camera pose for time t: each shot has a start pose + drift; shot changes fly smoothly (or hard-cut). */
export const cameraAt = (tl: Timeline, keys: CamKey[], t: number) => {
  const ks = keys.map((k) => ({...k, ...shotOf(tl, k.shot)}));
  let i = 0;
  while (i + 1 < ks.length && t >= ks[i + 1].s) i++;
  const end = (k: (typeof ks)[0]) => (i + 1 < ks.length && k === ks[i] ? ks[i + 1].s : k.e);
  const poseIn = (k: (typeof ks)[0], tt: number, kEnd: number) => {
    const p = clamp((tt - k.s) / Math.max(0.01, kEnd - k.s));
    const d = k.drift || [0, 0, 0];
    return {pos: [k.pos[0] + d[0] * p, k.pos[1] + d[1] * p, k.pos[2] + d[2] * p] as V3, look: k.look};
  };
  const k = ks[i];
  const cur = poseIn(k, t, end(k));
  if (i === 0 || k.cut) return cur;
  const prev = ks[i - 1];
  const prevEnd = poseIn(prev, k.s, k.s);
  const b = easeInOut(clamp((t - k.s) / (k.fly ?? 0.7)));
  return {pos: lerp3(prevEnd.pos, cur.pos, b), look: lerp3(prev.look, cur.look, b)};
};
