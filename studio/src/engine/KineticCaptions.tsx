/**
 * Kinetic captions v2: the reference's "lockup" style (Downloads/subtitles reference.mp4), reworked after the
 * owner's review on 21 Dec 2026:
 *
 * - Fixed place: every phrase sits at the Bean channels' usual caption spot (centre at 70 % of the height).
 *   Nothing jumps between top and bottom.
 * - Most phrases are PLAIN: white words, no highlight, each word blurs in as it is spoken.
 * - Only the story's push words get a LOCKUP: the key word huge, heavy and neon lime with a glow; the words before
 *   it sit small above its left edge, the words after it sit on a line below, aligned to its right edge (extra
 *   accent words there can be lime too), and an outline icon draws itself into the empty space beside them.
 *   (Reference frame: "to" / "Understand" / ✈ "your value".)
 * - One family for both languages: Poppins, which ships Latin and Devanagari designed together, so Hindi gets
 *   real Devanagari letterforms (matras and conjuncts intact) in the same geometric style as the English.
 * - Motion: support words blur-in (8 px -> 0, 3 frames, rise 10 px); the key word punches in (scale 1.15 -> 1,
 *   blur 6 -> 0, 1-frame white flash); the block drifts 1.0 -> 0.97 while it holds; 2-frame fade out.
 */
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadPoppins} from '@remotion/google-fonts/Poppins';
import {fitText} from '@remotion/layout-utils';

const poppins = loadPoppins('normal', {weights: ['600', '700', '800', '900'], subsets: ['latin', 'devanagari']});
const FAMILY = poppins.fontFamily;

export type CapWord = {w: string; s: number; e: number};
export type CapIcon = 'arrow' | 'bolt' | 'drop' | 'hammer' | 'train' | 'spark';
export type CapPhrase = {
  words: number[];          // indices into the words array, in order
  key?: number;             // the push word: makes this phrase a lockup; leave out for a plain line
  accents?: number[];       // words after the key that are also in the accent colour
  icon?: CapIcon;
  accent?: string;          // colour for this phrase (e.g. red for a taunt)
  mark?: 'strike';
};

export const ACCENT = '#D9FF3F';   // the reference's neon lime
export const CAPTION_Y = 0.7;      // the Bean channels' caption spot (Captions.tsx default)

const ICONS: Record<CapIcon, string> = {
  arrow: 'M3 11 L21 3 L13 21 L11 13 Z M11 13 L21 3',
  bolt: 'M13 2 L4 14 H11 L10 22 L20 9 H13 Z',
  drop: 'M12 3 C12 3 5 11 5 15 A7 7 0 0 0 19 15 C19 11 12 3 12 3 Z',
  hammer: 'M13 3 L21 11 L18 14 L10 6 Z M12 9 L4 17 L6 19 L14 11',
  train: 'M6 3 H18 Q20 3 20 5 V15 Q20 17 18 17 H6 Q4 17 4 15 V5 Q4 3 6 3 Z M4 10 H20 M8 21 L10 17 M16 21 L14 17',
  spark: 'M12 2 V7 M12 17 V22 M2 12 H7 M17 12 H22 M5 5 L8.5 8.5 M15.5 15.5 L19 19 M19 5 L15.5 8.5 M8.5 15.5 L5 19',
};

/** What is shown on screen: no quotes, commas, ellipses or dandas; ! and ? stay. */
const clean = (w: string) => w.replace(/^["“”‘’']+|["“”‘’']+$/g, '').replace(/[…,.।:;"“”]/g, '');

export const KineticCaptions: React.FC<{
  words: CapWord[];
  phrases: CapPhrase[];
  lang: 'en' | 'hi';
  accent?: string;
  y?: number;
}> = ({words, phrases, lang, accent = ACCENT, y = CAPTION_Y}) => {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const t = frame / fps;
  const k = width / 1080;
  const hi = lang === 'hi';

  const idx = phrases.findIndex((p, i) => {
    const start = words[p.words[0]].s - 0.05;
    const next = phrases[i + 1] ? words[phrases[i + 1].words[0]].s - 0.05 : Infinity;
    return t >= start && t < next;
  });
  if (idx < 0) return null;
  const p = phrases[idx];
  const pStart = words[p.words[0]].s - 0.05;
  const pEnd = phrases[idx + 1] ? words[phrases[idx + 1].words[0]].s - 0.05 : words[p.words[p.words.length - 1]].e + 1.2;
  const out = interpolate(t, [pEnd - 2 / fps, pEnd], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const drift = interpolate(t, [pStart, pStart + 2.5], [1, 0.97], {extrapolateRight: 'clamp'});
  const col = p.accent ?? accent;
  const shadow = `0 ${3 * k}px ${14 * k}px rgba(0,0,0,0.6), 0 0 ${3 * k}px rgba(0,0,0,0.35)`;

  const appear = (w: CapWord) => interpolate(t, [w.s - 0.03, w.s + 3 / fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const word = (i: number, size: number, weight: number, color = 'white') => {
    const w = words[i];
    const a = appear(w);
    return (
      <span key={i} style={{
        display: 'inline-block', fontFamily: FAMILY, fontWeight: weight, fontSize: size, color,
        opacity: a, filter: `blur(${(1 - a) * 8 * k}px)`, transform: `translateY(${(1 - a) * 10 * k}px)`,
        textShadow: color === 'white' ? shadow : `0 0 ${18 * k}px ${color}77, ${shadow}`,
        lineHeight: hi ? 1.3 : 1.05, letterSpacing: hi ? 0 : -0.5 * k, whiteSpace: 'nowrap',
      }}>{clean(w.w)}</span>
    );
  };
  const wrap = (child: React.ReactNode) => (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', justifyContent: 'center',
        transform: `translateY(-50%) scale(${drift})`, opacity: out}}>
        {child}
      </div>
    </AbsoluteFill>
  );

  // ---- plain line: white words, no highlight
  if (p.key === undefined) {
    const size = (hi ? 78 : 84) * k;
    return wrap(
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18 * k, maxWidth: 900 * k, textAlign: 'center'}}>
        {p.words.map((i) => word(i, size, 800))}
      </div>,
    );
  }

  // ---- lockup: small lead words / HUGE key word / tail line with accents + icon
  const kw = words[p.key];
  const keyText = clean(kw.w);
  const fit = fitText({text: keyText, withinWidth: 900 * k, fontFamily: FAMILY, fontWeight: '900'}).fontSize;
  const keySize = Math.min((hi ? 150 : 172) * k, fit);
  const lead = p.words.filter((i) => i < p.key!);
  const tail = p.words.filter((i) => i > p.key!);
  const leadSize = (hi ? 52 : 56) * k;
  const tailSize = Math.min((hi ? 84 : 92) * k, keySize * 0.62);
  const kIn = spring({frame: Math.round((t - (kw.s - 0.03)) * fps), fps, config: {damping: 14, stiffness: 220, mass: 0.6}});
  const kOn = t >= kw.s - 0.03;
  const flash = interpolate(t, [kw.s - 0.03, kw.s + 1 / fps, kw.s + 4 / fps], [0, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const strike = p.mark === 'strike' ? interpolate(t, [kw.e, kw.e + 6 / fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  const iconAt = (tail.length ? words[tail[0]].s : kw.s) - 0.03;   // with the word it sits beside, never before it
  const draw = interpolate(t, [iconAt, iconAt + 9 / fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const iconSize = tail.length ? tailSize * 0.95 : leadSize * 1.25;

  return wrap(
    <div style={{display: 'inline-flex', flexDirection: 'column', position: 'relative', maxWidth: 960 * k}}>
      {lead.length > 0 && (
        <div style={{alignSelf: 'flex-start', display: 'flex', columnGap: 12 * k, marginLeft: 6 * k,
          marginBottom: hi ? -keySize * 0.12 : -keySize * 0.16, zIndex: 1}}>
          {lead.map((i) => word(i, leadSize, 700))}
        </div>
      )}
      <div style={{position: 'relative', opacity: kOn ? 1 : 0, alignSelf: 'center'}}>
        <span style={{
          display: 'inline-block', fontFamily: FAMILY, fontWeight: 900, fontSize: keySize, whiteSpace: 'nowrap',
          lineHeight: hi ? 1.28 : 1.0, letterSpacing: hi ? 0 : -3 * k, color: col,
          transform: `scale(${interpolate(kIn, [0, 1], [1.15, 1])})`,
          filter: `blur(${(1 - Math.min(1, kIn)) * 6 * k}px) brightness(${1 + flash})`,
          textShadow: `0 0 ${28 * k}px ${col}88, 0 ${4 * k}px ${20 * k}px rgba(0,0,0,0.6)`,
        }}>{keyText}</span>
        {strike > 0 && (
          <div style={{position: 'absolute', left: '-4%', top: '54%', height: 11 * k, width: `${108 * strike}%`,
            background: '#FF3B3B', borderRadius: 6 * k, boxShadow: `0 0 ${14 * k}px #FF3B3B`}} />
        )}
      </div>
      {tail.length > 0 && (
        <div style={{alignSelf: 'flex-end', display: 'flex', alignItems: 'center', columnGap: 16 * k,
          marginTop: hi ? -keySize * 0.1 : -keySize * 0.08, marginRight: 4 * k}}>
          {p.icon && <Icon name={p.icon} size={iconSize} color={col} draw={draw} k={k} />}
          {tail.map((i) => word(i, tailSize, 800, p.accents?.includes(i) ? col : 'white'))}
        </div>
      )}
      {tail.length === 0 && p.icon && (
        <div style={{position: 'absolute', right: -iconSize * 0.4, top: -iconSize * 0.2}}>
          <Icon name={p.icon} size={iconSize} color={col} draw={draw} k={k} />
        </div>
      )}
    </div>,
  );
};

const Icon: React.FC<{name: CapIcon; size: number; color: string; draw: number; k: number}> = ({name, size, color, draw, k}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{filter: `drop-shadow(0 0 ${8 * k}px ${color}99)`, overflow: 'visible'}}>
    <path d={ICONS[name]} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"
      pathLength={1} strokeDasharray={1} strokeDashoffset={draw} opacity={draw >= 1 ? 0 : 1} />
  </svg>
);

/** Group words into phrases automatically: break at punctuation, at pauses > 0.28 s, or after 4 words.
 *  A phrase becomes a lockup only if it holds a marked push word (`marks`); everything else stays plain. */
export function autoPhrases(words: CapWord[], marks: Set<number> = new Set()): CapPhrase[] {
  const out: CapPhrase[] = [];
  let cur: number[] = [];
  const flush = () => {
    if (!cur.length) return;
    const key = cur.find((i) => marks.has(i));
    out.push(key === undefined ? {words: cur} : {words: cur, key});
    cur = [];
  };
  words.forEach((w, i) => {
    cur.push(i);
    const gap = words[i + 1] ? words[i + 1].s - w.e : 1;
    if (/[.,!?…।]$/.test(w.w) || gap > 0.28 || cur.length >= 4) flush();
  });
  flush();
  return out;
}
