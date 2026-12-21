/**
 * BeanSamjhaye3D preview ("the water trough" hook): the Blender render (studio3d/blender/trough_preview.py),
 * the AI Awaaz v3 voice (Vikram, Expressive), sound on the picture's events, and the new kinetic captions.
 * Word times come from Whisper on the voice, mapped to the script's own Devanagari words.
 */
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {CapPhrase, CapWord, KineticCaptions} from './KineticCaptions';

// script words with the voice's times (Whisper heard "तेज़" twice; merged into one word)
export const TROUGH_HI_WORDS: CapWord[] = [
  ['पूरी', 0.0, 0.4], ['सर्दी…', 0.4, 0.92], ['ये', 1.31, 1.64], ['आदमी', 1.64, 2.04], ['पटरियों', 2.04, 2.5],
  ['के', 2.5, 2.66], ['बीच,', 2.66, 2.98], ['लोहे', 2.98, 3.42], ['की', 3.42, 3.6], ['एक', 3.6, 3.76],
  ['लंबी', 3.76, 4.12], ['नाली', 4.12, 4.44], ['ठोकता', 4.44, 4.84], ['रहा।', 4.84, 5.12], ['लोग', 5.59, 5.92],
  ['हँसते', 5.92, 6.3], ['थे…', 6.3, 6.52], ['"पागल', 7.24, 7.9], ['है!"', 7.9, 8.1], ['पर', 8.51, 8.84],
  ['एक', 8.84, 9.1], ['तूफ़ानी', 9.1, 9.64], ['रात…', 9.64, 10.02], ['इसी', 10.02, 10.62], ['नाली', 10.62, 10.96],
  ['ने', 10.96, 11.1], ['वो', 11.1, 11.26], ['कर', 11.26, 11.44], ['दिखाया,', 11.44, 11.92], ['जो', 11.92, 12.12],
  ['सबसे', 12.12, 12.56], ['तेज़', 12.56, 13.0], ['ट्रेन', 13.0, 13.14], ['भी', 13.14, 13.28], ['नहीं', 13.28, 13.54],
  ['कर', 13.54, 13.68], ['पाई।', 13.68, 14.02],
].map(([w, s, e]) => ({w: w as string, s: s as number, e: e as number}));

const R = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => a + i);
export const TROUGH_HI_PHRASES: CapPhrase[] = [
  {words: R(0, 1), key: 1, pos: 'top'},          // पूरी सर्दी… (face close-up: keep off the face)
  {words: R(2, 3), key: 3, pos: 'top'},          // ये आदमी
  {words: R(4, 6), key: 4, pos: 'low'},          // पटरियों के बीच
  {words: R(7, 11), key: 11, pos: 'low'},        // लोहे की एक लंबी नाली
  {words: R(12, 13), key: 12, pos: 'top'},       // ठोकता रहा
  {words: R(14, 16), key: 15, pos: 'low'},       // लोग हँसते थे
  {words: R(17, 18), key: 17, pos: 'top', accent: '#FF5A4E'},  // "पागल है!" (over the laughing mouth otherwise)
  {words: R(19, 22), key: 21, pos: 'top'},       // पर एक तूफ़ानी रात
  {words: R(23, 25), key: 24, pos: 'low'},       // इसी नाली ने
  {words: R(26, 28), key: 28, pos: 'low'},       // वो कर दिखाया
  {words: R(29, 32), key: 31, pos: 'top'},       // जो सबसे तेज़ ट्रेन
  {words: R(33, 36), key: 34, pos: 'low'},       // भी नहीं कर पाई
];

const HITS = [0.4, 1.64, 2.04, 2.98, 3.76, 4.12, 4.44];   // hammer strikes, same as the Blender scene
const sfx = (f: string, at: number, volume: number) => (
  <Sequence key={`${f}${at}`} from={Math.round(at * 30)}><Audio src={staticFile(`sfx/${f}`)} volume={volume} /></Sequence>
);

export const Bean3DTroughHi: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: 'black'}}>
    <OffthreadVideo src={staticFile('3d/trough_hi.mp4')} style={{width: '100%', height: '100%'}} muted />
    <Audio src={staticFile('3d/trough_hi_vo.mp3')} />
    <Audio src={staticFile('amb/railway.wav')} volume={(f) => (f < 255 ? 0.18 : 0.0)} />
    {HITS.map((t) => sfx('impact.wav', t, 0.32))}
    {sfx('riser.wav', 7.6, 0.25)}
    {sfx('thud.wav', 8.73, 0.55)}
    {sfx('whoosh.wav', 9.3, 0.5)}
    {sfx('impact.wav', 10.1, 0.45)}
    {sfx('swoosh_up.wav', 10.15, 0.45)}
    {sfx('thud.wav', 13.8, 0.5)}
    <KineticCaptions words={TROUGH_HI_WORDS} phrases={TROUGH_HI_PHRASES} lang="hi" />
  </AbsoluteFill>
);
