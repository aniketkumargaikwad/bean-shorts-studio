/**
 * BeanSamjhaye3D / Bean Explains 3D preview ("the water trough" hook), v2.
 * Picture: studio3d/blender/trough_v2.py, rendered once per language so every cut, blow, laugh and the scoop
 * land on that language's own words. Captions: KineticCaptions v2 (fixed spot, lockups only on push words).
 * Sound: the voice plus locally synthesized effects (tools/sfx/synth3d.py) placed on the picture's events.
 * The voice is a placeholder until the owner picks one (docs/scripts/trough_story.md).
 */
import React from 'react';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {CapPhrase, CapWord, KineticCaptions} from './KineticCaptions';

const toWords = (rows: [string, number, number][]): CapWord[] => rows.map(([w, s, e]) => ({w, s, e}));

// Hindi: the script's own Devanagari words with the voice's times (Whisper heard "तेज़" twice; merged)
export const TROUGH_HI_WORDS = toWords([
  ['पूरी', 0.0, 0.4], ['सर्दी…', 0.4, 0.92], ['ये', 1.31, 1.64], ['आदमी', 1.64, 2.04], ['पटरियों', 2.04, 2.5],
  ['के', 2.5, 2.66], ['बीच,', 2.66, 2.98], ['लोहे', 2.98, 3.42], ['की', 3.42, 3.6], ['एक', 3.6, 3.76],
  ['लंबी', 3.76, 4.12], ['नाली', 4.12, 4.44], ['ठोकता', 4.44, 4.84], ['रहा।', 4.84, 5.12], ['लोग', 5.59, 5.92],
  ['हँसते', 5.92, 6.3], ['थे…', 6.3, 6.52], ['"पागल', 7.24, 7.9], ['है!"', 7.9, 8.1], ['पर', 8.51, 8.84],
  ['एक', 8.84, 9.1], ['तूफ़ानी', 9.1, 9.64], ['रात…', 9.64, 10.02], ['इसी', 10.02, 10.62], ['नाली', 10.62, 10.96],
  ['ने', 10.96, 11.1], ['वो', 11.1, 11.26], ['कर', 11.26, 11.44], ['दिखाया,', 11.44, 11.92], ['जो', 11.92, 12.12],
  ['सबसे', 12.12, 12.56], ['तेज़', 12.56, 13.0], ['ट्रेन', 13.0, 13.14], ['भी', 13.14, 13.28], ['नहीं', 13.28, 13.54],
  ['कर', 13.54, 13.68], ['पाई।', 13.68, 14.02],
]);
const R = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => a + i);
const RED = '#FF5A4E';
export const TROUGH_HI_PHRASES: CapPhrase[] = [
  {words: R(0, 1)},                                       // पूरी सर्दी
  {words: R(2, 3)},                                       // ये आदमी
  {words: R(4, 6)},                                       // पटरियों के बीच
  {words: R(7, 13), key: 11, icon: 'hammer'},             // लोहे की एक लंबी / नाली / ठोकता रहा
  {words: R(14, 16)},                                     // लोग हँसते थे
  {words: R(17, 18), key: 17, accent: RED},               // पागल / है!
  {words: R(19, 22), key: 21, icon: 'bolt'},              // पर एक / तूफ़ानी / रात
  {words: R(23, 25)},                                     // इसी नाली ने
  {words: R(26, 28)},                                     // वो कर दिखाया
  {words: R(29, 32), key: 31, icon: 'train', accents: [32]},  // जो सबसे / तेज़ / ट्रेन
  {words: R(33, 36)},                                     // भी नहीं कर पाई
];

// English: Whisper's words on the English sample
export const TROUGH_EN_WORDS = toWords([
  ['All', 0.0, 0.42], ['winter,', 0.42, 0.86], ['this', 1.44, 1.62], ['man', 1.62, 1.94], ['hammered', 1.94, 2.42],
  ['a', 2.42, 2.5], ['long', 2.5, 2.9], ['iron', 2.9, 3.34], ['trough', 3.34, 3.8], ['between', 3.8, 4.16],
  ['the', 4.16, 4.38], ['rails.', 4.38, 4.7], ['People', 5.44, 5.74], ['laughed.', 5.74, 6.22], ["He's", 7.2, 7.7],
  ['lost', 7.7, 7.98], ['it.', 7.98, 8.26], ['But', 8.74, 8.96], ['one', 8.96, 9.24], ['stormy', 9.24, 9.7],
  ['night,', 9.7, 9.94], ['that', 10.44, 10.6], ['trough', 10.6, 11.0], ['did', 11.0, 11.22], ['what', 11.22, 11.4],
  ['the', 11.4, 11.54], ['fastest', 11.54, 11.96], ['train', 11.96, 12.32], ['in', 12.32, 12.46], ['the', 12.46, 12.56],
  ['country', 12.56, 12.9], ["couldn't.", 12.9, 13.3],
]);
export const TROUGH_EN_PHRASES: CapPhrase[] = [
  {words: R(0, 1)},                                       // All winter
  {words: R(2, 4)},                                       // this man hammered
  {words: R(5, 11), key: 8, icon: 'hammer'},              // a long iron / TROUGH / between the rails
  {words: R(12, 13)},                                     // People laughed
  {words: R(14, 16), key: 15, accent: RED},               // He's / LOST / it
  {words: R(17, 20), key: 19, icon: 'bolt'},              // But one / STORMY / night
  {words: R(21, 23)},                                     // that trough did
  {words: R(24, 27), key: 26, icon: 'train', accents: [27]},  // what the / FASTEST / train
  {words: R(28, 31)},                                     // in the country couldn't
];

type Spec = {
  lang: 'hi' | 'en'; video: string; vo: string; words: CapWord[]; phrases: CapPhrase[];
  hits: number[]; storm: number; head: number; s5: number; end: number;
};
// beats mirror trough_v2.py BEATS (same word indices)
const beat = (w: CapWord[], hits: number[], storm: number, head: number, s5: number) =>
  ({hits: hits.map((i) => w[i].s), storm: w[storm].s, head: w[head].s, s5: w[s5].s});
export const TROUGH_HI: Spec = {lang: 'hi', video: '3d/trough_v2_hi.mp4', vo: '3d/trough_hi_vo.mp3', words: TROUGH_HI_WORDS,
  phrases: TROUGH_HI_PHRASES, end: 14.1, ...beat(TROUGH_HI_WORDS, [1, 3, 4, 7, 11, 12, 13], 19, 21, 23)};
export const TROUGH_EN: Spec = {lang: 'en', video: '3d/trough_v2_en.mp4', vo: '3d/trough_en_vo.mp3', words: TROUGH_EN_WORDS,
  phrases: TROUGH_EN_PHRASES, end: 13.6, ...beat(TROUGH_EN_WORDS, [1, 3, 4, 7, 8, 11], 17, 19, 21)};

const FPS = 30;
const at = (key: string, t: number, src: string, volume: number | ((f: number) => number)) => (
  <Sequence key={key} from={Math.max(0, Math.round(t * FPS))}><Audio src={staticFile(src)} volume={volume} /></Sequence>
);

const Trough3D: React.FC<{spec: Spec}> = ({spec: s}) => {
  const stormF = Math.round(s.storm * FPS);
  const strikes = [stormF + 6, Math.round(s.end * FPS) - 10];   // lightning frames in the scene
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <OffthreadVideo src={staticFile(s.video)} style={{width: '100%', height: '100%'}} muted />
      <Audio src={staticFile(s.vo)} />
      {/* dusk: cold wind and the brazier, until the storm */}
      <Audio src={staticFile('sfx3d/wind.wav')} volume={(f) => (f < stormF ? 0.22 : 0)} />
      <Audio src={staticFile('sfx3d/crackle.wav')} volume={(f) => (f < Math.round(s.hits[s.hits.length - 1] * FPS) + 30 ? 0.16 : 0)} />
      {s.hits.map((t, i) => at(`clang${i}`, t - 0.01, 'sfx3d/clang.wav', 0.42))}
      {at('riser', s.storm - 0.85, 'sfx/riser.wav', 0.22)}
      {/* storm: rain bed, thunder on each lightning strike */}
      {at('rain', s.storm, 'sfx3d/rain.wav', (f) => interpolate(f, [0, 6], [0, 0.42], {extrapolateRight: 'clamp'}))}
      {strikes.map((fr, i) => at(`thunder${i}`, fr / FPS, 'sfx3d/thunder.wav', 0.75))}
      {/* the engine: chuffs rushing past, a whoosh at the head-on, the water eruption */}
      {at('chuff', s.head - 0.5, 'sfx3d/chuff_pass.wav', 0.55)}
      {at('whoosh', s.head - 0.05, 'sfx/whoosh.wav', 0.4)}
      {at('water', s.s5 + 4 / FPS, 'sfx3d/water_rush.wav', 0.6)}
      {at('impact', s.s5, 'sfx/impact.wav', 0.35)}
      <KineticCaptions words={s.words} phrases={s.phrases} lang={s.lang} />
    </AbsoluteFill>
  );
};

export const Bean3DTroughHi: React.FC = () => <Trough3D spec={TROUGH_HI} />;
export const Bean3DTroughEn: React.FC = () => <Trough3D spec={TROUGH_EN} />;
