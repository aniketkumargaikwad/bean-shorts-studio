/**
 * BeanSamjhaye3D / Bean Explains 3D preview ("the water trough" hook), v2.
 * Picture: studio3d/blender/trough_v2.py, rendered once per language so every cut, blow, laugh and the scoop
 * land on that language's own words. Captions: KineticCaptions v2 (fixed spot, lockups only on push words).
 * Sound: the voice plus locally synthesized effects (tools/sfx/synth3d.py) placed on the picture's events.
 * Voices (owner's picks, 21 Dec 2026): Bunty V2 (Hindi), Brian V2 (English). Word times: trough_words_<lang>.json, the same
 * files the scene uses (studio3d/voice_samples/*_cut.whisper.json).
 */
import React from 'react';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {CapPhrase, CapWord, KineticCaptions} from './KineticCaptions';
import enWords from './trough_words_en.json';
import hiWords from './trough_words_hi.json';

export const TROUGH_HI_WORDS: CapWord[] = hiWords;
export const TROUGH_EN_WORDS: CapWord[] = enWords;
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

export const TROUGH_EN_PHRASES: CapPhrase[] = [
  {words: R(0, 1)},                                       // All winter
  {words: R(2, 4)},                                       // this man hammered
  {words: R(5, 11), key: 8, icon: 'hammer'},              // a long iron / TROUGH / between the rails
  {words: R(12, 13)},                                     // People laughed
  {words: R(14, 15), key: 15, accent: RED},               // He's / MAD
  {words: R(16, 19), key: 18, icon: 'bolt'},              // But one / STORMY / night
  {words: R(20, 22)},                                     // that trough did
  {words: R(23, 26), key: 25, icon: 'train', accents: [26]},  // what the / FASTEST / train
  {words: R(27, 27)},                                     // couldn't
];

type Spec = {
  lang: 'hi' | 'en'; video: string; vo: string; words: CapWord[]; phrases: CapPhrase[];
  hits: number[]; storm: number; head: number; s5: number; s6: number; end: number;
};
// beats mirror trough_v2.py BEATS (same word indices)
const beat = (w: CapWord[], hits: number[], storm: number, head: number, s5: number, s6: number) =>
  ({hits: hits.map((i) => w[i].s), storm: w[storm].s, head: w[head].s, s5: w[s5].s, s6: w[s6].s});
export const TROUGH_HI: Spec = {lang: 'hi', video: '3d/trough_v2_hi.mp4', vo: '3d/trough_hi_vo.mp3', words: TROUGH_HI_WORDS,
  phrases: TROUGH_HI_PHRASES, end: 18.0, ...beat(TROUGH_HI_WORDS, [1, 3, 4, 7, 11, 12, 13], 19, 21, 23, 30)};
export const TROUGH_EN: Spec = {lang: 'en', video: '3d/trough_v2_en.mp4', vo: '3d/trough_en_vo.mp3', words: TROUGH_EN_WORDS,
  phrases: TROUGH_EN_PHRASES, end: 15.1, ...beat(TROUGH_EN_WORDS, [1, 3, 4, 7, 8, 11], 16, 18, 20, 25)};

const FPS = 30;
/** Sounds step back while a word is being spoken (softly, over 3 frames) and come up again in the gaps. */
const duck = (words: CapWord[], f: number, depth: number) => {
  const t = f / FPS;
  const away = Math.min(...words.map((w) => Math.max(w.s - t, t - w.e, 0)));
  return interpolate(away, [0, 0.1], [depth, 1], {extrapolateRight: 'clamp'});
};
const placer = (words: CapWord[], gain: number) => (key: string, t: number, src: string, volume: number | ((f: number) => number), depth = 0.36) => {
  const from = Math.max(0, Math.round(t * FPS));
  return (
    <Sequence key={key} from={from}>
      <Audio loop={src.endsWith('rain.wav')} src={staticFile(src)}
        volume={(f) => (typeof volume === 'number' ? volume : volume(f)) * duck(words, from + f, depth) * gain} />
    </Sequence>
  );
};

const Trough3D: React.FC<{spec: Spec}> = ({spec: s}) => {
  const at = placer(s.words, s.lang === 'en' ? 0.8 : 1);   // Brian's recording is about 2 dB quieter
  const stormF = Math.round(s.storm * FPS);
  const strikes = [stormF + 6, Math.round(s.end * FPS) - 10];   // lightning frames in the scene
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <OffthreadVideo src={staticFile(s.video)} style={{width: '100%', height: '100%'}} muted />
      <Audio src={staticFile(s.vo)} />
      {/* dusk: cold wind and the brazier, until the storm */}
      <Audio loop src={staticFile('sfx3d/wind.wav')} volume={(f) => (f < stormF ? 0.22 : 0)} />
      <Audio src={staticFile('sfx3d/crackle.wav')} volume={(f) => (f < Math.round(s.hits[s.hits.length - 1] * FPS) + 30 ? 0.16 : 0)} />
      {s.hits.map((t, i) => at(`clang${i}`, Math.round(t * FPS) / FPS, 'sfx3d/clang.wav', 0.42, 0.7))}
      {at('riser', s.storm - 0.85, 'sfx/riser.wav', 0.22)}
      {/* storm: rain bed, thunder on each lightning strike */}
      {at('rain', s.storm, 'sfx3d/rain.wav', (f) => interpolate(f, [0, 6], [0, 0.42], {extrapolateRight: 'clamp'}))}
      {strikes.map((fr, i) => at(`thunder${i}`, fr / FPS, 'sfx3d/thunder.wav', 0.75, 0.22))}
      {/* the engine: chuffs rushing past, a whoosh at the head-on, the water eruption */}
      {at('chuff', s.head - 0.5, 'sfx3d/chuff_pass.wav', 0.55)}
      {at('whoosh', s.head - 0.05, 'sfx/whoosh.wav', 0.4)}
      {at('water', s.s5 + 4 / FPS, 'sfx3d/water_rush.wav', 0.6)}
      {at('impact', s.s5, 'sfx/impact.wav', 0.35)}
      {/* the mail thunders past the ganger */}
      {at('chuff2', s.s6 - 0.1, 'sfx3d/chuff_pass.wav', 0.5)}
      {at('whoosh2', s.s6 + 0.1, 'sfx/whoosh.wav', 0.4)}
      {at('water2', s.s6 + 0.5, 'sfx3d/water_rush.wav', 0.45)}
      <KineticCaptions words={s.words} phrases={s.phrases} lang={s.lang} />
    </AbsoluteFill>
  );
};

export const Bean3DTroughHi: React.FC = () => <Trough3D spec={TROUGH_HI} />;
export const Bean3DTroughEn: React.FC = () => <Trough3D spec={TROUGH_EN} />;
