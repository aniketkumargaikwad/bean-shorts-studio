/* Camera moves per shot (reference "video 3" grammar): every shot is a short move, not a held frame.
   A track gives each shot a list of keys at u = 0..1 of the shot; the camera eases through them.
   Helpers build the common moves so episodes read like a shot list. */
import {Timeline, V3, clamp, shotOf} from './kit';

export type TKey = {u: number; pos: V3; look: V3; fov?: number};
export type Track = Record<string, TKey[]>;
export type CamState = {pos: V3; look: V3; fov: number};

const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x)); // soft in and out
const snapEase = (x: number) => 1 - Math.pow(1 - clamp(x), 4);       // fast start, gentle stop

/** Camera for time t. A key with `snap` (fov < 0 trick avoided: use snapIn helper) eases fast. */
export const camAt = (tl: Timeline, track: Track, t: number, fov = 38): CamState & {id: string; u: number} => {
  let i = 0; while (i + 1 < tl.shots.length && t >= tl.shots[i + 1].s) i++;
  const sh = tl.shots[i];
  const u = clamp((t - sh.s) / Math.max(0.2, sh.e - sh.s));
  const keys = track[sh.id] ?? [{u: 0, pos: [0, 1.6, 6], look: [0, 1.2, 0]}];
  if (keys.length === 1) return {id: sh.id, u, pos: keys[0].pos, look: keys[0].look, fov: keys[0].fov ?? fov};
  let j = 0; while (j + 1 < keys.length - 1 && u > keys[j + 1].u) j++;
  const a = keys[j], b = keys[j + 1];
  const k = (b as any).snap ? snapEase((u - a.u) / Math.max(1e-3, b.u - a.u)) : ease((u - a.u) / Math.max(1e-3, b.u - a.u));
  return {id: sh.id, u, pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: (a.fov ?? fov) + ((b.fov ?? fov) - (a.fov ?? fov)) * k};
};

/* ---------- move builders ---------- */
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** Slow push toward `look` from `from` by `dist` metres. */
export const pushIn = (from: V3, look: V3, dist = 0.8, fov?: number): TKey[] => {
  const d: V3 = [look[0] - from[0], look[1] - from[1], look[2] - from[2]]; const l = Math.hypot(...d) || 1;
  return [{u: 0, pos: from, look, fov}, {u: 1, pos: add(from, [d[0] / l * dist, d[1] / l * dist, d[2] / l * dist]), look, fov}];
};
/** Pull back from a close prop to reveal the scene. */
export const reveal = (close: V3, closeLook: V3, wide: V3, wideLook: V3, at = 0.55): TKey[] => [
  {u: 0, pos: close, look: closeLook}, {u: at, pos: wide, look: wideLook}, {u: 1, pos: add(wide, [0, 0, -0.35]), look: wideLook}];
/** Orbit around a point (radius r, height h) from angle a0 to a1 (radians, 0 = camera on +z). */
export const orbit = (c: V3, r: number, h: number, a0: number, a1: number, n = 4): TKey[] =>
  Array.from({length: n}, (_, i) => { const a = a0 + (a1 - a0) * (i / (n - 1)); return {u: i / (n - 1), pos: [c[0] + Math.sin(a) * r, h, c[2] + Math.cos(a) * r] as V3, look: c}; });
/** Hold briefly, then snap closer on the beat word (u = when). */
export const snapIn = (from: V3, look: V3, to: V3, when = 0.4): TKey[] => [
  {u: 0, pos: from, look}, {u: when, pos: lerp3(from, to, 0.08), look}, {u: Math.min(1, when + 0.18), pos: to, look, snap: true} as any, {u: 1, pos: lerp3(to, look, 0.06), look}];
/** Straight down onto a table or floor, slowly rotating/lowering. */
export const topDown = (c: V3, h0: number, h1: number): TKey[] => [
  {u: 0, pos: [c[0] + 0.01, c[1] + h0, c[2] + 0.02], look: c}, {u: 1, pos: [c[0] - 0.02, c[1] + h1, c[2] + 0.05], look: c}];
/** Lateral track (dolly) past a subject. */
export const track = (a: V3, b: V3, look: V3, lookB?: V3): TKey[] => [{u: 0, pos: a, look}, {u: 1, pos: b, look: lookB ?? look}];

/** Cut times between shots that should be hidden by a passing occluder. */
export const wipeCuts = (tl: Timeline, ids: string[]) => ids.map((id) => shotOf(tl, id).s);
