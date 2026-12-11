import React from 'react';
import {useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadBaloo} from '@remotion/google-fonts/Baloo2';
import {loadFont as loadPoppins} from '@remotion/google-fonts/Poppins';
import {FPS, Timeline, pop} from './kit';

const {fontFamily} = loadFont('normal', {weights: ['800', '900'], subsets: ['latin']});
const hindi = loadBaloo('normal', {weights: ['700', '800'], subsets: ['devanagari', 'latin']});
const poppins = loadPoppins('normal', {weights: ['600', '700', '800'], subsets: ['latin']});
/** Montserrat for Latin, Baloo 2 automatically for Devanagari glyphs. */
export const FONT = `${fontFamily}, ${hindi.fontFamily}`;
/** Poppins (Bach Nikle labels and captions). */
export const POPPINS = `${poppins.fontFamily}, ${hindi.fontFamily}`;
export const YELLOW = '#FFC83D';

/** Caption looks:
 *  bean  - 1-3 word chunks, Montserrat 900, keywords yellow (Bean Explains / Samjhaye)
 *  word  - one word at a time, white with a dark outline (Someone Ruined It)
 *  clean - 2-3 words, Poppins bold, white with a soft shadow, no outline (Bach Nikle)
 *  quiet - 1-2 words, small white bold with a soft shadow, lets the picture lead (reference video 3) */
export type CaptionStyle = 'bean' | 'word' | 'clean' | 'quiet';

export const Captions: React.FC<{tl: Timeline; y?: number; style?: CaptionStyle}> = ({tl, y = 0.7, style = 'bean'}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const c = tl.captions.find((x) => t >= x.s && t < x.e);
  if (!c) return null;
  if (style === 'word') {
    const sc = 0.8 + 0.2 * pop(frame, c.s, 320);
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${sc})`}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 86, color: 'white', textAlign: 'center', maxWidth: 900, letterSpacing: -0.5,
          WebkitTextStroke: '10px #141414', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35)'}}>
          {c.words.map((w) => w.t).join(' ')}
        </div>
      </div>
    );
  }
  if (style === 'quiet') {
    const sc = 0.97 + 0.03 * pop(frame, c.s, 200);
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${sc})`}}>
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 50, color: 'white', textAlign: 'center', maxWidth: 820, letterSpacing: 0.2,
          textShadow: '0 2px 4px rgba(0,0,0,0.85), 0 0 14px rgba(0,0,0,0.5)'}}>
          {c.words.map((w) => w.t).join(' ')}
        </div>
      </div>
    );
  }
  if (style === 'clean') {
    const sc = 0.94 + 0.06 * pop(frame, c.s, 240);
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${sc})`}}>
        <div style={{fontFamily: POPPINS, fontWeight: 700, fontSize: 70, color: 'white', textAlign: 'center', maxWidth: 900, lineHeight: 1.12,
          textShadow: '0 3px 6px rgba(0,0,0,0.75), 0 0 24px rgba(0,0,0,0.45)'}}>
          {c.words.map((w) => w.t).join(' ')}
        </div>
      </div>
    );
  }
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
