/**
 * Kinetic captions: the premium "key word + supporting words" style, reverse engineered frame by frame (30 fps)
 * from the owner's subtitles reference (Downloads/subtitles reference.mp4, 18 Dec 2026):
 *
 * - A phrase is 1-5 words. ONE key word is huge, heavy and in the accent colour with a soft glow; the other words
 *   are small white words stacked above/below it, set in the same family at a lighter weight.
 * - Words appear exactly when spoken: support words blur-in (blur 8px -> 0, opacity 0 -> 1, rise 10px) over 3 frames.
 * - The key word "punches" in: scale 1.15 -> 1.0, pale -> full accent, blur 6 -> 0 over 5 frames, with a 1-frame
 *   white flash on its fill. Whole phrase then drifts slowly (scale 1.0 -> 0.97) while it holds.
 * - Phrases replace each other with a 2-frame fade; position alternates between the upper and lower safe zone
 *   (Instagram safe zone x 65-960, y 269-1248 on 1080x1920), never over the centre of a face close-up.
 * - Optional marks on a key word: 'strike' (red line drawn through it, as on "Content is failing").
 * Works for English (Inter) and Hindi (Noto Sans Devanagari): the same layout, Devanagari gets more line height.
 */
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadDeva} from '@remotion/google-fonts/NotoSansDevanagari';

const inter = loadInter('normal', {weights: ['600', '900'], subsets: ['latin']});
const deva = loadDeva('normal', {weights: ['600', '900'], subsets: ['devanagari', 'latin']});

export type CapWord = {w: string; s: number; e: number};
export type CapPhrase = {
  words: number[];          // indices into the words array, in order
  key: number;              // index (into words) of the key word
  pos?: 'top' | 'mid' | 'low';
  mark?: 'strike';
  accent?: string;          // override the accent for this phrase (e.g. red for a taunt)
};

export const ACCENT = '#D9FF3F';   // the reference's neon lime

export const KineticCaptions: React.FC<{
  words: CapWord[];
  phrases: CapPhrase[];
  lang: 'en' | 'hi';
  accent?: string;
  scale?: number;           // 1 = designed for 1080 px wide
}> = ({words, phrases, lang, accent = ACCENT, scale = 1}) => {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const t = frame / fps;
  const k = (width / 1080) * scale;
  const family = lang === 'hi' ? `${deva.fontFamily}, ${inter.fontFamily}` : `${inter.fontFamily}, ${deva.fontFamily}`;

  // the phrase on screen: from its first word's start until the next phrase starts
  const idx = phrases.findIndex((p, i) => {
    const start = words[p.words[0]].s - 0.05;
    const next = phrases[i + 1] ? words[phrases[i + 1].words[0]].s - 0.05 : Infinity;
    return t >= start && t < next;
  });
  if (idx < 0) return null;
  const p = phrases[idx];
  const pStart = words[p.words[0]].s - 0.05;
  const pNext = phrases[idx + 1] ? words[phrases[idx + 1].words[0]].s - 0.05 : pStart + 99;
  const out = interpolate(t, [pNext - 2 / fps, pNext], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const drift = interpolate(t, [pStart, pStart + 2.5], [1, 0.97], {extrapolateRight: 'clamp'});
  const col = p.accent ?? accent;

  const before = p.words.filter((i) => i < p.key);
  const after = p.words.filter((i) => i > p.key);
  const y = p.pos === 'top' ? 0.27 : p.pos === 'mid' ? 0.44 : 0.6;

  const support = (ids: number[]) => (
    <div style={{display: 'flex', gap: 14 * k, justifyContent: 'center', flexWrap: 'wrap', maxWidth: 860 * k}}>
      {ids.map((i) => {
        const w = words[i];
        const a = interpolate(t, [w.s - 0.03, w.s + 3 / fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <span key={i} style={{
            fontFamily: family, fontWeight: 600, fontSize: (lang === 'hi' ? 50 : 46) * k, color: 'white',
            opacity: a, filter: `blur(${(1 - a) * 8 * k}px)`, transform: `translateY(${(1 - a) * 10 * k}px)`,
            textShadow: `0 ${3 * k}px ${14 * k}px rgba(0,0,0,0.55)`, letterSpacing: lang === 'hi' ? 0 : -0.5 * k,
            lineHeight: lang === 'hi' ? 1.35 : 1.1,
          }}>{w.w}</span>
        );
      })}
    </div>
  );

  const kw = words[p.key];
  const kIn = spring({frame: Math.round((t - (kw.s - 0.03)) * fps), fps, config: {damping: 14, stiffness: 220, mass: 0.6}});
  const kOn = t >= kw.s - 0.03;
  const flash = interpolate(t, [kw.s - 0.03, kw.s + 1 / fps, kw.s + 4 / fps], [0, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const keySize = (lang === 'hi' ? 132 : 140) * k * (kw.w.length > 9 ? 0.82 : 1);
  const strike = p.mark === 'strike' ? interpolate(t, [kw.e, kw.e + 6 / fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, transform: `translateY(-50%) scale(${drift})`,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 * k, opacity: out,
      }}>
        {before.length ? support(before) : null}
        <div style={{position: 'relative', opacity: kOn ? 1 : 0}}>
          <span style={{
            display: 'inline-block', fontFamily: family, fontWeight: 900, fontSize: keySize,
            lineHeight: lang === 'hi' ? 1.25 : 1.0, letterSpacing: lang === 'hi' ? 0 : -3 * k,
            color: col, transform: `scale(${interpolate(kIn, [0, 1], [1.15, 1])})`,
            filter: `blur(${(1 - Math.min(1, kIn)) * 6 * k}px) brightness(${1 + flash})`,
            textShadow: `0 0 ${26 * k}px ${col}88, 0 ${4 * k}px ${20 * k}px rgba(0,0,0,0.6)`,
          }}>{kw.w}</span>
          {strike > 0 && (
            <div style={{position: 'absolute', left: '-4%', top: '52%', height: 10 * k, width: `${108 * strike}%`,
              background: '#FF3B3B', borderRadius: 6 * k, boxShadow: `0 0 ${14 * k}px #FF3B3B`}} />
          )}
        </div>
        {after.length ? support(after) : null}
      </div>
    </AbsoluteFill>
  );
};

/** Group words into phrases automatically: break at punctuation, at pauses > 0.28 s, or after 4 words.
 *  The key word is the one marked with a leading '*' in the script, else the longest word. */
export function autoPhrases(words: CapWord[], marks: Set<number> = new Set()): CapPhrase[] {
  const out: CapPhrase[] = [];
  let cur: number[] = [];
  const flush = () => {
    if (!cur.length) return;
    const key = cur.find((i) => marks.has(i)) ?? cur.reduce((a, b) => (words[b].w.length > words[a].w.length ? b : a), cur[0]);
    out.push({words: cur, key, pos: out.length % 2 ? 'top' : 'low'});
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
