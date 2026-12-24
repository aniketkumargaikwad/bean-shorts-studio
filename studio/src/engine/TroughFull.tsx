/**
 * The full water-trough story (Hindi and English): the opening (Bean3DPreview.tsx) plus the ten shots of trough_full.py.
 * Made without any channel's name: the owner does not want the 3D videos on the existing channels (22 Dec 2026).
 * Times come from studio3d/export_beats.py, the same calendar the pictures were rendered with.
 */
import React from 'react';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {TROUGH_EN, TROUGH_EN_PHRASES, TROUGH_HI, TROUGH_HI_PHRASES} from './Bean3DPreview';
import {CapPhrase, CapWord, KineticCaptions} from './KineticCaptions';
// 23 Dec 2026: natural voices; tools/trough_retime.py re-cut the picture to them
import en from './trough_nat_en.json';
import hi from './trough_nat_hi.json';

const FPS = 30;
const RED = '#FF5A4E';
const R = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => a + i);
type Cap = {w: [number, number]; key?: number; icon?: CapPhrase['icon']; accents?: number[]; accent?: string};
/** Word numbers count from the first word after the opening. */
const rest = (first: number, caps: Cap[]): CapPhrase[] => caps.map(({w, key, accents, ...p}) => ({
  words: R(first + w[0], first + w[1]), ...(key === undefined ? {} : {key: first + key}), ...(accents ? {accents: accents.map((i) => first + i)} : {}), ...p}));

const EN_REST: Cap[] = [
  {w: [0, 0], key: 0},                                   // 1860
  {w: [1, 2]}, {w: [3, 5]}, {w: [6, 8]},                 // Steam engines / had to stop / every few miles
  {w: [9, 11], key: 11, icon: 'drop'},                   // just to DRINK
  {w: [12, 15]}, {w: [16, 18]},                          // So how do you / fill a train
  {w: [19, 21], key: 19, icon: 'train'},                 // WITHOUT stopping it?
  {w: [22, 23], key: 23},                                // A SCOOP
  {w: [24, 27]}, {w: [28, 29]}, {w: [30, 31]},           // like a giant spoon / drops under / the engine
  {w: [32, 34], key: 33, icon: 'bolt'},                  // and SPEED alone
  {w: [35, 38]},                                         // pushes the water up
  {w: [39, 41], key: 39, icon: 'drop'},                  // THOUSANDS of litres
  {w: [42, 43]}, {w: [44, 46]},                          // in seconds / and the train
  {w: [47, 48], key: 47},                                // NEVER slowed
  {w: [49, 52], key: 50, accent: RED},                   // The MAD man's trough
  {w: [53, 56]},                                         // let the Irish Mail
  {w: [57, 59], key: 58, accents: [59], icon: 'train'},  // run 84 miles
  {w: [60, 63], key: 62},                                // without a SINGLE stop
];
const HI_REST: Cap[] = [
  {w: [0, 0], key: 0},                                   // 1860
  {w: [1, 4]}, {w: [5, 8]}, {w: [9, 11]},                // भाप के इंजन को / हर थोड़ी दूर पर / रुकना पड़ता था
  {w: [12, 16], key: 13, icon: 'drop'},                  // सिर्फ़ पानी भरने के लिए
  {w: [17, 19]}, {w: [20, 22]},                          // पर बिना रुके / चलती ट्रेन में
  {w: [23, 25], key: 25},                                // पानी आएगा कैसे?
  {w: [26, 28]}, {w: [29, 31]},                          // इंजन के नीचे / एक चम्मच जैसा
  {w: [32, 35], key: 32},                                // स्कूप नीचे गिरता है
  {w: [36, 38], key: 37, icon: 'bolt'},                  // और रफ़्तार ही
  {w: [39, 41]}, {w: [42, 44]},                          // पानी को ऊपर / धकेल देती है
  {w: [45, 48]},                                         // कुछ ही सेकंड में
  {w: [49, 50], key: 49, icon: 'drop'},                  // हज़ारों लीटर
  {w: [51, 52]}, {w: [53, 55]},                          // और ट्रेन / रुकी तक नहीं
  {w: [56, 61], key: 58, accent: RED},                   // जिसे सब पागल कह रहे थे
  {w: [62, 65]}, {w: [66, 67]},                          // उसी की नाली पर / आयरिश मेल
  {w: [68, 69], key: 68, accents: [69], icon: 'train'},  // 135 किलोमीटर
  {w: [70, 72], key: 70, accents: [71]},                 // बिना रुके दौड़ी
];

type Cal = typeof en;
type Spec = {lang: 'hi' | 'en'; cal: Cal; open: typeof TROUGH_EN; phrases: CapPhrase[]; video: string; vo: string};
const SPECS: Record<'en' | 'hi', Spec> = {
  en: {lang: 'en', cal: en, open: TROUGH_EN, phrases: [...TROUGH_EN_PHRASES, ...rest(28, EN_REST)], video: '3d/trough_nat_en.mp4', vo: '3d/trough_nat_en.wav'},
  hi: {lang: 'hi', cal: hi as Cal, open: TROUGH_HI, phrases: [...TROUGH_HI_PHRASES, ...rest(37, HI_REST)], video: '3d/trough_nat_hi.mp4', vo: '3d/trough_nat_hi.wav'},
};
export const FULL_FRAMES = {en: en.frames, hi: hi.frames};

/** Sounds step back while a word is spoken and come up again in the gaps. */
const duck = (words: CapWord[], f: number, depth: number) => {
  const t = f / FPS;
  const away = Math.min(...words.map((w) => Math.max(w.s - t, t - w.e, 0)));
  return interpolate(away, [0, 0.1], [depth, 1], {extrapolateRight: 'clamp'});
};
type Snd = {key: string; t: number; src: string; vol: number; until?: number; loop?: boolean; depth?: number; fadeIn?: number; fadeOut?: number};

const Story: React.FC<{s: Spec}> = ({s: {lang, cal, phrases, video, vo}}) => {
  const words = cal.words as CapWord[], o = cal.open;
  const gain = 0.8;                                      // the voice comes first (it is louder than any effect)
  const S = cal.start, cut = cal.f0 / FPS, end = cal.frames / FPS;
  const strikes = [Math.round(o.storm * FPS) + 6, Math.round(o.end * FPS) - 10].map((f) => f / FPS);
  const sounds: Snd[] = [
    // ---- the opening, exactly as before; the storm stops at the cut to 1860
    {key: 'wind', t: 0, src: 'sfx3d/wind.wav', vol: 0.22, until: o.storm, loop: true, depth: 1, fadeOut: 0.03},
    {key: 'crackle', t: 0, src: 'sfx3d/crackle.wav', vol: 0.16, until: o.hits[o.hits.length - 1] + 1, depth: 1, fadeOut: 0.03},
    ...o.hits.map((t, i) => ({key: `clang${i}`, t, src: 'sfx3d/clang.wav', vol: 0.42, depth: 0.7})),
    {key: 'riser', t: o.storm - 0.85, src: 'sfx/riser.wav', vol: 0.22},
    {key: 'rain', t: o.storm, src: 'sfx3d/rain.wav', vol: 0.42, until: cut, loop: true, fadeIn: 0.2},
    ...strikes.map((t, i) => ({key: `thunder${i}`, t, src: 'sfx3d/thunder.wav', vol: 0.75, depth: 0.22, until: cut + 0.5, fadeOut: 0.6})),
    {key: 'chuff', t: o.head - 0.5, src: 'sfx3d/chuff_pass.wav', vol: 0.55},
    {key: 'whoosh', t: o.head - 0.05, src: 'sfx/whoosh.wav', vol: 0.4},
    {key: 'water', t: o.s5 + 4 / FPS, src: 'sfx3d/water_rush.wav', vol: 0.6},
    {key: 'impact', t: o.s5, src: 'sfx/impact.wav', vol: 0.35},
    {key: 'chuff2', t: o.s6 - 0.1, src: 'sfx3d/chuff_pass.wav', vol: 0.5, until: cut},
    {key: 'whoosh2', t: o.s6 + 0.1, src: 'sfx/whoosh.wav', vol: 0.4},
    {key: 'water2', t: o.s6 + 0.5, src: 'sfx3d/water_rush.wav', vol: 0.45, until: cut},
    // ---- 1860: the engine brakes, then drinks while the gentleman's watch ticks
    {key: 'day', t: cut, src: 'sfx3d/wind.wav', vol: 0.10, until: S.think, loop: true, depth: 1},
    {key: 'brake', t: cal.stop - 2.85, src: 'sfx3d/brake.wav', vol: 0.55, until: S.think, fadeIn: 0.1, depth: 0.17},
    {key: 'pour', t: S.tank, src: 'sfx3d/pour.wav', vol: 0.42, until: S.think, loop: true, fadeIn: 0.05, depth: 0.2},
    ...R(0, Math.floor((S.think - S.tank) / 0.33) - 1).map((i) => ({key: `tick${i}`, t: S.tank + 0.1 + i * 0.33, src: 'sfx/tick.wav', vol: 0.55, depth: 0.4})),
    // ---- dusk: the question, the spoon
    {key: 'wind2', t: S.think, src: 'sfx3d/wind.wav', vol: 0.18, until: S.scoop, loop: true, depth: 1},
    {key: 'crackle2', t: S.think, src: 'sfx3d/crackle.wav', vol: 0.16, until: S.scoop, depth: 1},
    {key: 'q', t: S.think + 0.42, src: 'sfx/pop.wav', vol: 0.5, depth: 0.3},
    {key: 'ding', t: S.idea + 0.43, src: 'sfx/ding.wav', vol: 0.36, depth: 0.24},
    // ---- the scoop at speed
    {key: 'run', t: S.scoop, src: 'sfx3d/train_run.wav', vol: 0.42, until: S.mockers, loop: true, fadeIn: 0.05},
    {key: 'dropin', t: cal.drop, src: 'sfx/impact.wav', vol: 0.35},
    {key: 'rush', t: cal.drop + 0.08, src: 'sfx3d/water_rush.wav', vol: 0.5, until: S.cheer},
    {key: 'fill', t: cal.rise, src: 'sfx3d/tank_fill.wav', vol: 0.6, until: S.cheer + 0.2, depth: 0.2},
    {key: 'burst', t: cal.top, src: 'sfx3d/splash_big.wav', vol: 0.4},
    {key: 'over', t: S.cheer, src: 'sfx3d/water_rush.wav', vol: 0.5, until: S.never},
    {key: 'whistle', t: S.never + 0.05, src: 'sfx3d/whistle.wav', vol: 0.4},
    {key: 'swish', t: S.never - 0.03, src: 'sfx/whoosh.wav', vol: 0.35},
    // ---- the mockers get theirs
    {key: 'chuff3', t: cal.splash - 0.75, src: 'sfx3d/chuff_pass.wav', vol: 0.55, until: S.away},
    {key: 'soak', t: cal.splash + 0.24, src: 'sfx3d/splash_big.wav', vol: 0.75, depth: 0.5},
    ...[0.95, 1.2, 1.5].map((d, i) => ({key: `drip${i}`, t: cal.splash + d, src: 'sfx3d/drip.wav', vol: 0.35, depth: 0.6, until: S.away})),
    // ---- away into the sunset, and the hat comes off
    {key: 'run2', t: S.away, src: 'sfx3d/train_run.wav', vol: 0.36, until: S.respect + 1.0, loop: true, fadeOut: 1.4},
    {key: 'whistle2', t: S.away + 0.1, src: 'sfx3d/whistle.wav', vol: 0.22},
    {key: 'wind3', t: S.respect, src: 'sfx3d/wind.wav', vol: 0.18, until: end, depth: 1},
    {key: 'crackle3', t: S.respect, src: 'sfx3d/crackle.wav', vol: 0.16, until: end, depth: 1},
    {key: 'hat', t: S.respect + 0.3, src: 'sfx/swoosh_up.wav', vol: 0.3, depth: 0.7},
    {key: 'lift', t: cal.end - 0.6, src: 'sfx/whoosh.wav', vol: 0.3, depth: 0.8},
  ];
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <OffthreadVideo src={staticFile(video)} style={{width: '100%', height: '100%'}} muted />
      <Audio src={staticFile(vo)} />
      {sounds.map(({key, t, src, vol, until, loop, depth = 0.36, fadeIn = 0, fadeOut = 0.08}) => {
        const from = Math.max(0, Math.round(t * FPS));
        const stop = until === undefined ? cal.frames : Math.min(cal.frames, Math.round(until * FPS));
        return stop <= from ? null : (
          <Sequence key={key} from={from} durationInFrames={stop - from}>
            <Audio loop={loop} src={staticFile(src)} volume={(f) => vol * gain * duck(words, from + f, depth)
              * (fadeIn ? Math.min(1, f / (fadeIn * FPS)) : 1) * (until === undefined ? 1 : Math.min(1, (stop - from - f) / Math.max(1, fadeOut * FPS)))} />
          </Sequence>
        );
      })}
      <KineticCaptions words={words} phrases={phrases} lang={lang} y={lang === 'hi' ? 0.748 : undefined} />{/* lower in Hindi: 'पागल' touched the chin (gate, 24 Dec) */}
    </AbsoluteFill>
  );
};
export const TroughFullEn: React.FC = () => <Story s={SPECS.en} />;
export const TroughFullHi: React.FC = () => <Story s={SPECS.hi} />;
