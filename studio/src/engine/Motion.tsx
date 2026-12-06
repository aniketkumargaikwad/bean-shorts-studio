/* Motion-graphics kit (Remotion 4.0.546 packages). Everything is time-driven (seconds on the episode
   timeline, like Overlays.tsx), deterministic, and safe to drop into any 2D or 3D episode.

   KineticTitle  word-by-word slam / rise / pop typography with accent words
   Annotate      hand-drawn highlight / circle / underline / box / strike-through (rough-notation)
   DrawArrow     an arrow that draws itself along any SVG path (paths.evolvePath)
   StarBurst     radiating stars + sparkles for reveals (shapes)
   LightLeak     cinematic light-leak flash for cuts and reveals (effects)
   Blur          real motion blur for fast-moving layers (motion-blur)
   LottieClip    plays a local Lottie JSON from public/lottie/ (lottie)
   FitTitle      one-line title auto-sized to a width (layout-utils)
   Wobble        organic noise drift for floating elements (noise)
*/
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Sequence, Solid, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Box as RBox, Circle as RCircle, Highlight, StrikeThrough, Underline} from '@remotion/rough-notation';
import {evolvePath, getLength, getPointAtLength, getTangentAtLength} from '@remotion/paths';
import {makeStar} from '@remotion/shapes';
import {lightLeak} from '@remotion/effects/light-leak';
import {HtmlInCanvasMotionBlur} from '@remotion/motion-blur';
import {Lottie, LottieAnimationData} from '@remotion/lottie';
import {fitText} from '@remotion/layout-utils';
import {noise2D} from '@remotion/noise';
import {FONT, YELLOW} from './Captions';
import {FPS, clamp} from './kit';
import {useT} from './text';

const INK = '#1a1a1a';
const win = (t: number, from: number, to?: number) => t >= from && (to === undefined || t < to);

/** Word-by-word kinetic typography. Words listed in `accent` turn yellow. */
export const KineticTitle: React.FC<{text: string; from: number; to?: number; x?: number; y?: number; size?: number; mode?: 'slam' | 'rise' | 'pop'; stagger?: number; accent?: string[]; color?: string; maxWidth?: number}> = ({
  text, from, to, x = 0.5, y = 0.3, size = 110, mode = 'slam', stagger = 0.09, accent = [], color = '#fff', maxWidth = 960,
}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (!win(t, from, to)) return null;
  const words = T(text).split(' ');
  const out = to === undefined ? 1 : clamp((to - t) / 0.2);
  return (
    <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: 'translate(-50%,-50%)', width: maxWidth, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `0 ${size * 0.3}px`, opacity: out}}>
      {words.map((w, i) => {
        const st = from + i * stagger;
        const s = spring({frame: f - st * FPS, fps: FPS, config: {damping: mode === 'pop' ? 8 : 12, stiffness: 200, mass: 0.6}});
        const tr = mode === 'slam' ? `scale(${interpolate(s, [0, 1], [2.4, 1])}) rotate(${interpolate(s, [0, 1], [i % 2 ? 8 : -8, 0])}deg)`
          : mode === 'rise' ? `translateY(${interpolate(s, [0, 1], [60, 0])}px)` : `scale(${s})`;
        const hi = accent.map((a) => a.toLowerCase()).includes(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
        return <span key={i} style={{display: 'inline-block', fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.05, color: hi ? YELLOW : color,
          WebkitTextStroke: `${Math.max(4, size / 14)}px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 ${size / 12}px 0 rgba(0,0,0,0.4)`,
          transform: t < st ? 'scale(0)' : tr, opacity: t < st ? 0 : Math.min(1, s * 2)}}>{w}</span>;
      })}
    </div>
  );
};

/** Hand-drawn annotation that draws itself in `dur` seconds. */
export const Annotate: React.FC<{kind?: 'highlight' | 'circle' | 'underline' | 'box' | 'strike'; from: number; dur?: number; color?: string; children: React.ReactNode}> = ({kind = 'highlight', from, dur = 0.5, color, children}) => {
  const t = useCurrentFrame() / FPS;
  const progress = clamp((t - from) / dur);
  const c = color ?? (kind === 'highlight' ? 'rgba(255, 200, 61, 0.75)' : '#E3262B');
  const C = {highlight: Highlight, circle: RCircle, underline: Underline, box: RBox, strike: StrikeThrough}[kind];
  return <C color={c} progress={progress}>{children}</C>;
};

/** Arrow that draws itself along an SVG path (1080x1920 coordinate space). */
export const DrawArrow: React.FC<{d: string; from: number; dur?: number; to?: number; color?: string; width?: number; head?: number}> = ({d, from, dur = 0.6, to, color = YELLOW, width = 14, head = 46}) => {
  const t = useCurrentFrame() / FPS;
  if (!win(t, from, to)) return null;
  const p = clamp((t - from) / dur);
  const ev = evolvePath(p, d);
  const L = getLength(d) * p;
  const pt = getPointAtLength(d, Math.max(0.01, L)); const tg = getTangentAtLength(d, Math.max(0.01, L));
  const ang = (Math.atan2(tg.y, tg.x) * 180) / Math.PI;
  return (
    <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}} width={1080} height={1920}>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 10} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      {p > 0.05 && <path d={`M0,0 L${-head},${-head * 0.6} L${-head * 0.75},0 L${-head},${head * 0.6} Z`} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" transform={`translate(${pt.x},${pt.y}) rotate(${ang})`} />}
    </svg>
  );
};

/** Radiating stars + sparkles around a point (0..1 screen coords) for reveals. */
export const StarBurst: React.FC<{at: number; x?: number; y?: number; r?: number; n?: number; color?: string; dur?: number}> = ({at, x = 0.5, y = 0.4, r = 320, n = 10, color = YELLOW, dur = 0.7}) => {
  const t = useCurrentFrame() / FPS; const p = (t - at) / dur;
  if (p <= 0 || p >= 1) return null;
  const star = makeStar({points: 5, innerRadius: 14, outerRadius: 34});
  return (
    <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}} width={1080} height={1920}>
      {Array.from({length: n}, (_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.3; const d = r * (0.3 + 0.9 * Math.sqrt(p)); const s = (1 - p) * (0.7 + (i % 3) * 0.25);
        return <path key={i} d={star.path} fill={i % 2 ? '#fff' : color} stroke={INK} strokeWidth={4}
          transform={`translate(${x * 1080 + Math.cos(a) * d - star.width / 2 * s},${y * 1920 + Math.sin(a) * d - star.height / 2 * s}) scale(${s}) rotate(${p * 180 * (i % 2 ? 1 : -1)},${star.width / 2},${star.height / 2})`} />;
      })}
    </svg>
  );
};

/** Cinematic light leak over a cut or reveal. Plays from `at` for `dur` seconds. */
export const LightLeak: React.FC<{at: number; dur?: number; seed?: number; hueShift?: number}> = ({at, dur = 0.9, seed = 3, hueShift = 0}) => {
  const t = useCurrentFrame() / FPS; const {width, height} = useVideoConfig();
  const p = (t - at) / dur;
  if (p <= 0 || p >= 1) return null;
  return <AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}><Solid width={width} height={height} effects={[lightLeak({seed, hueShift, progress: p})]} /></AbsoluteFill>;
};

/** Real motion blur for a fast-moving layer (renders the children at sub-frame times). */
export const Blur: React.FC<{children: React.ReactNode; samples?: number; shutterAngle?: number}> = ({children, samples = 6, shutterAngle = 180}) => {
  const {width, height} = useVideoConfig();
  return <HtmlInCanvasMotionBlur width={width} height={height} samples={samples} shutterAngle={shutterAngle}>{children}</HtmlInCanvasMotionBlur>;
};

/** Plays public/lottie/<file> (a LottieFiles JSON you add) from `from` seconds, positioned in screen space. */
export const LottieClip: React.FC<{file: string; from: number; to?: number; x?: number; y?: number; size?: number; loop?: boolean; speed?: number}> = ({file, from, to, x = 0.5, y = 0.4, size = 500, loop, speed = 1}) => {
  const [data, setData] = useState<LottieAnimationData | null>(null);
  const [handle] = useState(() => delayRender(`lottie ${file}`));
  useEffect(() => {
    fetch(staticFile(`lottie/${file}`)).then((r) => r.json()).then((j) => { setData(j); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [file, handle]);
  if (!data) return null;
  const dur = to === undefined ? undefined : Math.max(1, Math.round((to - from) * FPS));
  return (
    <Sequence from={Math.round(from * FPS)} durationInFrames={dur} layout="none">
      <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: size, height: size, transform: 'translate(-50%,-50%)'}}>
        <Lottie animationData={data} loop={loop} playbackRate={speed} />
      </div>
    </Sequence>
  );
};

/** Single-line title auto-fitted to `width` px. */
export const FitTitle: React.FC<{text: string; from: number; to?: number; y?: number; width?: number; color?: string}> = ({text, from, to, y = 0.2, width = 900, color = YELLOW}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (!win(t, from, to)) return null;
  const s = T(text);
  const {fontSize} = fitText({text: s, withinWidth: width, fontFamily: FONT, fontWeight: 900});
  const k = spring({frame: f - from * FPS, fps: FPS, config: {damping: 10, stiffness: 180}});
  return <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, textAlign: 'center', transform: `translateY(-50%) scale(${k})`}}>
    <span style={{fontFamily: FONT, fontWeight: 900, fontSize: Math.min(fontSize, 200), color, WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{s}</span>
  </div>;
};

/** Organic floating drift (px) for an element: wrap with transform={wobble(t, seed)}. */
export const wobble = (t: number, seed = 0, amp = 10) => `translate(${noise2D(`x${seed}`, t * 0.6, 0) * amp}px,${noise2D(`y${seed}`, 0, t * 0.6) * amp}px)`;

/** Demo/test composition that exercises every effect (Studio: MotionKitDemo). */
export const MotionKitDemo: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(#5fb4f2,#e6f5ff)'}}>
      <KineticTitle text="Why are plane windows ROUND?" accent={['round']} from={0.1} y={0.22} />
      <div style={{position: 'absolute', top: '42%', width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 80, color: INK}}>
        Square corners <Annotate kind="circle" from={0.9}>crack</Annotate>, round ones <Annotate kind="highlight" from={1.4}>don't</Annotate>
      </div>
      <DrawArrow d="M200,1500 C400,1250 700,1350 860,1120" from={1.8} />
      <StarBurst at={2.4} y={0.58} />
      <div style={{position: 'absolute', left: 440, top: 1600, width: 200, height: 200, borderRadius: 30, background: YELLOW, border: '8px solid #1a1a1a', transform: wobble(t, 1, 30)}} />
      <LightLeak at={3.0} />
      <FitTitle text="BEAN EXPLAINS" from={3.4} y={0.1} />
    </AbsoluteFill>
  );
};
