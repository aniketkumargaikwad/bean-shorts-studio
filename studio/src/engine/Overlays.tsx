import React from 'react';
import {useCurrentFrame} from 'remotion';
import {FONT, YELLOW} from './Captions';
import {FPS, clamp, easeOut, pop, prog} from './kit';
import {useT} from './text';

type Win = {from: number; to?: number};
const visible = (t: number, w: Win) => t >= w.from && (w.to === undefined || t < w.to);
const fadeOut = (t: number, to?: number) => (to === undefined ? 1 : clamp((to - t) / 0.2));

/** Yellow rounded pill term label ("STEPWELL", "RETAINING WALL"). x,y are 0..1 screen coords of the centre. */
export const Pill: React.FC<Win & {text: string; x?: number; y?: number; color?: string; size?: number}> = ({text, from, to, x = 0.5, y = 0.3, color = YELLOW, size = 56}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (!visible(t, {from, to})) return null;
  const s = pop(f, from);
  return (
    <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${s})`, opacity: fadeOut(t, to)}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size, color: '#1a1a1a', background: color, padding: '14px 34px', borderRadius: 999,
        border: '5px solid #1a1a1a', boxShadow: '0 10px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap', letterSpacing: 1}}>{T(text)}</div>
    </div>
  );
};

/** Big chunky yellow number that slams in (e.g. "28 M", "600 YEARS"). */
export const BigText: React.FC<Win & {text: string; x?: number; y?: number; size?: number; color?: string; sub?: string}> = ({text, from, to, x = 0.5, y = 0.35, size = 150, color = YELLOW, sub}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (!visible(t, {from, to})) return null;
  const p = prog(t, from, 0.18);
  const s = p < 1 ? 2.2 - 1.2 * easeOut(p) : 1 + 0.02 * Math.sin((t - from) * 3);
  return (
    <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${s})`, opacity: Math.min(p * 3, 1) * fadeOut(t, to), textAlign: 'center'}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size, color, lineHeight: 1, whiteSpace: 'nowrap',
        WebkitTextStroke: '8px #1a1a1a', paintOrder: 'stroke fill', textShadow: '0 12px 0 rgba(0,0,0,0.45)'}}>{T(text)}</div>
      {sub && <div style={{fontFamily: FONT, fontWeight: 800, fontSize: size * 0.32, color: 'white', marginTop: 10, WebkitTextStroke: '3px #1a1a1a', paintOrder: 'stroke fill'}}>{T(sub)}</div>}
    </div>
  );
};

/** Rolling counter (2,340,000 -> 9,000,000 style). */
export const Counter: React.FC<Win & {fromVal?: number; toVal: number; dur?: number; suffix?: string; x?: number; y?: number; size?: number}> = ({from, to, fromVal = 0, toVal, dur = 1.5, suffix = '', x = 0.5, y = 0.3, size = 130}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (!visible(t, {from, to})) return null;
  const v = Math.round(fromVal + (toVal - fromVal) * easeOut(prog(t, from, dur)));
  const s = pop(f, from);
  return (
    <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${s})`, opacity: fadeOut(t, to)}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size, color: YELLOW, WebkitTextStroke: '7px #1a1a1a', paintOrder: 'stroke fill',
        textShadow: '0 10px 0 rgba(0,0,0,0.45)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>{v.toLocaleString('en-US')}{T(suffix)}</div>
    </div>
  );
};

/** White radial impact lines + flash around a point (the pop-in "burst"). */
export const Burst: React.FC<{at: number; x?: number; y?: number; r?: number; color?: string}> = ({at, x = 0.5, y = 0.4, r = 260, color = 'white'}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  const p = prog(t, at, 0.3);
  if (p <= 0 || p >= 1) return null;
  const lines = Array.from({length: 12}, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + 0.2; const r0 = r * (0.45 + 0.6 * p); const r1 = r * (0.7 + 0.7 * p);
    return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke={color} strokeWidth={14 * (1 - p)} strokeLinecap="round" />;
  });
  return (
    <svg style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, overflow: 'visible'}} width={1} height={1}>
      <circle r={r * 0.5 * easeOut(p)} fill={color} opacity={0.5 * (1 - p)} />
      {lines}
    </svg>
  );
};

export const Flash: React.FC<{at: number; dur?: number; max?: number}> = ({at, dur = 0.25, max = 0.85}) => {
  const t = useCurrentFrame() / FPS; const p = prog(t, at, dur);
  if (p <= 0 || p >= 1) return null;
  return <div style={{position: 'absolute', inset: 0, background: 'white', opacity: max * (1 - p) ** 2}} />;
};

/** Persistent hook banner at top (3D_5 red title box), kept below platform UI (y≈14%). */
export const Banner: React.FC<{text: string; color?: string; to?: number}> = ({text, color = '#E3262B', to}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (to !== undefined && t > to) return null;
  return (
    <div style={{position: 'absolute', top: '13.5%', left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${pop(f, 0.05)})`, opacity: fadeOut(t, to)}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 46, color: 'white', background: color, padding: '12px 28px', borderRadius: 14,
        border: '4px solid white', boxShadow: '0 8px 24px rgba(0,0,0,0.35)', maxWidth: 880, textAlign: 'center', lineHeight: 1.15}}>{T(text)}</div>
    </div>
  );
};

/** Simple vector icons that pop in: typhoon, quake, sick face, warning. */
export const Icon: React.FC<Win & {kind: 'typhoon' | 'quake' | 'sick' | 'warn' | 'check' | 'cross'; x?: number; y?: number; size?: number; label?: string}> = ({kind, from, to, x = 0.5, y = 0.4, size = 260, label}) => {
  const f = useCurrentFrame(); const t = f / FPS; const T = useT();
  if (!visible(t, {from, to})) return null;
  const s = pop(f, from); const wob = Math.sin((t - from) * 8) * 4;
  const g = {
    typhoon: (
      <g>
        <circle r="92" fill="#3b4a6b" stroke="#1a1a1a" strokeWidth="8" />
        {[0, 1, 2].map((i) => <path key={i} d="M0,0 C40,-10 70,-50 60,-85" stroke="#cfe3ff" strokeWidth="16" fill="none" strokeLinecap="round" transform={`rotate(${i * 120 + (t - from) * 400})`} />)}
        <circle r="16" fill="#cfe3ff" />
      </g>
    ),
    quake: (
      <g>
        <circle r="92" fill="#ff8a3d" stroke="#1a1a1a" strokeWidth="8" />
        <path d="M-70,0 L-45,-30 L-20,30 L5,-45 L30,35 L50,-15 L70,0" stroke="#1a1a1a" strokeWidth="12" fill="none" strokeLinejoin="round" strokeLinecap="round" transform={`translate(${Math.sin(t * 60) * 5},0)`} />
      </g>
    ),
    sick: (
      <g>
        <circle r="92" fill="#8fd36b" stroke="#1a1a1a" strokeWidth="8" />
        <path d="M-50,-30 l25,15 M-50,0 l25,-15 M50,-30 l-25,15 M50,0 l-25,-15" stroke="#1a1a1a" strokeWidth="10" strokeLinecap="round" />
        <path d="M-45,45 q11,-16 22,0 t22,0 t22,0 t22,0" stroke="#1a1a1a" strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
    ),
    warn: (
      <g>
        <path d="M0,-95 L95,75 L-95,75 Z" fill={YELLOW} stroke="#1a1a1a" strokeWidth="10" strokeLinejoin="round" />
        <rect x="-9" y="-40" width="18" height="70" rx="9" fill="#1a1a1a" /><circle cy="52" r="11" fill="#1a1a1a" />
      </g>
    ),
    check: (<g><circle r="92" fill="#2fbf5b" stroke="#1a1a1a" strokeWidth="8" /><path d="M-45,0 L-12,35 L50,-35" stroke="white" strokeWidth="22" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>),
    cross: (<g><path d="M-80,-80 L80,80 M80,-80 L-80,80" stroke="#E3262B" strokeWidth="34" strokeLinecap="round" /></g>),
  }[kind];
  return (
    <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${s}) rotate(${wob}deg)`, opacity: fadeOut(t, to), textAlign: 'center'}}>
      <svg width={size} height={size} viewBox="-100 -100 200 200" style={{overflow: 'visible', filter: 'drop-shadow(0 10px 0 rgba(0,0,0,0.3))'}}>{g}</svg>
      {label && <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size * 0.2, color: 'white', WebkitTextStroke: '5px #1a1a1a', paintOrder: 'stroke fill', marginTop: -6}}>{T(label)}</div>}
    </div>
  );
};
