/** Profile picture, banner and watermark of the two 3D story channels (23 Dec 2026): ToonMan Explains Hindi and ToonMan Explains. */
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Poppins';

const {fontFamily} = loadFont('normal', {weights: ['600', '700', '800', '900'], subsets: ['latin', 'devanagari']});
export type StoryBrandProps = {lang: 'hi' | 'en'};
const B = {
  hi: {name: 'ToonMan Explains', line: 'ट्रेन, जहाज़, पुल और मशीनों के असली राज़', face: 'face_hero', bg: ['#FFB02E', '#F2541B'], ring: '#7A1F06', scene: 'bg_hi.jpg', size: 168,
    cast: ['gent_smug', 'hero_spoon']},
  en: {name: 'ToonMan Explains', line: 'The real reason behind trains, ships, bridges & machines', face: 'face_driver', bg: ['#FFD34D', '#F29A12'], ring: '#0F2C4D', scene: 'bg_en.jpg', size: 158,
    cast: ['porter_laugh', 'driver_cheer']},
};
const pic = (n: string) => staticFile(`storybrand/${n}`);

const Rays: React.FC<{a: string; b: string}> = ({a, b}) => (
  <AbsoluteFill style={{background: `repeating-conic-gradient(from 6deg at 50% 62%, ${a} 0deg 12deg, ${b} 12deg 24deg)`}} />
);

export const StoryAvatar: React.FC<StoryBrandProps> = ({lang}) => {
  const b = B[lang];
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: b.bg[0]}}>
      <Rays a={b.bg[0]} b={lang === 'hi' ? '#FF9A1F' : '#FFC52E'} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, transparent 38%, ${b.bg[1]}cc 100%)`}} />
      <Img src={pic(`${b.face}.png`)} style={{position: 'absolute', width: 660, left: lang === 'hi' ? 34 : 40, top: 132, filter: 'drop-shadow(0 14px 18px rgba(0,0,0,.35))'}} />
      <Img src={pic('question.png')} style={{position: 'absolute', width: 158, right: 168, top: 34, transform: 'rotate(8deg)', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.35))'}} />
    </AbsoluteFill>
  );
};

export const StoryWatermark: React.FC<StoryBrandProps> = ({lang}) => (
  <AbsoluteFill><div style={{width: 150, height: 150, borderRadius: 75, overflow: 'hidden', border: `5px solid ${B[lang].ring}`, boxSizing: 'border-box', background: B[lang].bg[0], position: 'relative'}}>
    <Img src={pic(`${B[lang].face}.png`)} style={{position: 'absolute', width: 134, left: 3, top: 8}} />
  </div></AbsoluteFill>
);

/** Phones show only the middle 1546 x 423 of a banner: the name, the line and both faces stay inside it. */
export const StoryBanner: React.FC<StoryBrandProps & {guide?: boolean}> = ({lang, guide}) => {
  const b = B[lang];
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#1b1a2c'}}>
      <Img src={pic(b.scene)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(8,10,24,.28) 0%, rgba(8,10,24,.05) 28%, rgba(8,10,24,.42) 40%, rgba(8,10,24,.42) 60%, rgba(8,10,24,.05) 74%, rgba(8,10,24,.45) 100%)'}} />
      {[0, 1].map((i) => (
        <Img key={i} src={pic(`${b.cast[i]}.png`)} style={{position: 'absolute', height: 1010, top: lang === 'hi' ? (i ? 436 : 470) : (i ? 436 : 446), left: i ? 1592 : 262,
          filter: 'drop-shadow(0 18px 22px rgba(0,0,0,.5))'}} />
      ))}
      <div style={{position: 'absolute', left: 770, width: 1020, top: 508, height: 424, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily, textAlign: 'center'}}>
        <div style={{fontSize: 106, fontWeight: 900, lineHeight: 1.12, color: '#FFD34D', whiteSpace: 'nowrap', letterSpacing: -3,
          textShadow: '0 5px 0 #140c10, 4px 0 0 #140c10, -4px 0 0 #140c10, 0 -4px 0 #140c10, 0 14px 34px rgba(0,0,0,.65)'}}>{b.name}</div>
        {lang === 'hi' && <div style={{marginTop: 8, padding: '2px 34px 0', borderRadius: 18, background: '#E8431C', border: '5px solid #140c10', color: 'white', fontSize: 54, fontWeight: 900, lineHeight: 1.35}}>हिंदी</div>}
        <div style={{fontSize: lang === 'hi' ? 40 : 33, fontWeight: 700, color: 'white', marginTop: 14, lineHeight: 1.3, textShadow: '0 3px 14px rgba(0,0,0,.9), 0 0 4px rgba(0,0,0,.8)'}}>{b.line}</div>
      </div>
      {guide && <div style={{position: 'absolute', left: 507, top: 508, width: 1546, height: 423, border: '4px dashed red', boxSizing: 'border-box'}} />}
    </AbsoluteFill>
  );
};
