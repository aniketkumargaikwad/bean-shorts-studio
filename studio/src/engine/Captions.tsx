import React from 'react';
import {useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {FPS, Timeline, pop} from './kit';

const {fontFamily} = loadFont('normal', {weights: ['800', '900'], subsets: ['latin']});
const hindi = loadBaloo('normal', {weights: ['700', '800'], subsets: ['devanagari', 'latin']});
/** Montserrat for Latin, Baloo 2 automatically for Devanagari glyphs. */
export const FONT = `${fontFamily}, ${hindi.fontFamily}`;
export const YELLOW = '#FFC83D';

/** 1-3 word chunks, centred at ~70% height, white with soft shadow, keywords yellow (reference look). */
export const Captions: React.FC<{tl: Timeline; y?: number}> = ({tl, y = 0.7}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const c = tl.captions.find((x) => t >= x.s && t < x.e);
  if (!c) return null;
  const sc = 0.85 + 0.15 * pop(frame, c.s, 260);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${sc})`}}>
      <div
        style={{
          fontFamily: FONT, fontWeight: 900, fontSize: 74, lineHeight: 1.1, color: 'white', textAlign: 'center', maxWidth: 860,
          letterSpacing: -0.5, WebkitTextStroke: '3px rgba(0,0,0,0.85)', paintOrder: 'stroke fill',
          textShadow: '0 6px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)',
        }}
      >
        {c.words.map((w, i) => (
          <span key={i} style={{color: w.hi ? YELLOW : 'white'}}>{w.t}{i < c.words.length - 1 ? ' ' : ''}</span>
        ))}
      </div>
    </div>
  );
};
