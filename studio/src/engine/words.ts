import {Timeline} from './kit';

/** Start time of the first narration word equal to `w` (case/punctuation-insensitive) at or after `after` seconds. */
export const wordT = (tl: Timeline, w: string, after = 0) => {
  const cues = (tl as any).cues as Record<string, number[]> | undefined;
  if (cues && cues[w.toLowerCase()]) { const c = cues[w.toLowerCase()].find((v) => v >= after - 0.001); return c ?? after; }
  const x = tl.words.find((k) => k.s >= after - 0.001 && k.w.toLowerCase().replace(/[^\w']/g, '') === w.toLowerCase());
  return x ? x.s : after;
};
