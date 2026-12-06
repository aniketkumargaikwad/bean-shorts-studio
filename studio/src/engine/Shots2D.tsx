/* Shot sequencer for 2D episodes: each shot is a full-frame component; adds push-in camera,
   cut-snap / crossfade / whip transitions, vignette. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {FPS, Timeline, clamp, easeInOut, easeOut, shotOf} from './kit';
import {LightLeak} from './Motion';

export type ShotFC = React.FC<{t: number; d: number; T: number; tl: Timeline}>;
export type ShotDef = {C: ShotFC; tr?: 'cut' | 'fade' | 'whip' | 'leak'; zoom?: number; ox?: number; oy?: number};

export const Shots2D: React.FC<{tl: Timeline; shots: Record<string, ShotDef>}> = ({tl, shots}) => {
  const T = useCurrentFrame() / FPS;
  const order = tl.shots;
  let i = 0;
  while (i + 1 < order.length && T >= order[i + 1].s) i++;
  const render = (k: number, alpha: number, extra: string) => {
    const sh = order[k]; const def = shots[sh.id];
    if (!def) return null;
    const d = sh.e - sh.s; const t = T - sh.s;
    const z = def.zoom ?? 0.08; const p = clamp(t / d);
    const sc = 1 + z * easeInOut(p);
    const tx = (def.ox ?? 0) * p, ty = (def.oy ?? 0) * p;
    return (
      <AbsoluteFill key={sh.id} style={{opacity: alpha, transform: `${extra} translate(${tx}px,${ty}px) scale(${sc})`, transformOrigin: '50% 45%'}}>
        <def.C t={Math.max(0, t)} d={d} T={T} tl={tl} />
      </AbsoluteFill>
    );
  };
  const cur = order[i]; const def = shots[cur.id] || ({} as ShotDef);
  const tt = T - cur.s; const tr = def.tr ?? 'cut';
  if (i > 0 && tr === 'fade' && tt < 0.35) {
    const a = easeInOut(tt / 0.35);
    return <AbsoluteFill>{render(i - 1, 1, '')}{render(i, a, '')}</AbsoluteFill>;
  }
  if (i > 0 && tr === 'whip' && tt < 0.25) {
    const a = easeOut(tt / 0.25);
    return <AbsoluteFill style={{filter: `blur(${(1 - a) * 18}px)`}}>{render(i - 1, 1, `translateX(${-a * 1080}px)`)}{render(i, 1, `translateX(${(1 - a) * 1080}px)`)}</AbsoluteFill>;
  }
  if (i > 0 && tr === 'leak' && tt < 0.8) {
    // cinematic cut: crossfade under a light-leak flash
    const a = easeInOut(clamp(tt / 0.3));
    return <AbsoluteFill>{tt < 0.3 && render(i - 1, 1, '')}{render(i, a, '')}<LightLeak at={cur.s - 0.1} dur={0.9} seed={i} /></AbsoluteFill>;
  }
  // cut: quick 1.06 -> 1 snap-in
  const snap = i > 0 && tt < 0.2 ? `scale(${1 + 0.06 * (1 - easeOut(tt / 0.2))})` : '';
  return render(i, 1, snap);
};

export const useShotTime = (tl: Timeline, id: string) => {
  const T = useCurrentFrame() / FPS; const s = shotOf(tl, id);
  return T - s.s;
};
