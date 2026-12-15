import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Captions, CaptionStyle} from './Captions';
import {FPS, Sfx, Timeline} from './kit';
import {TextCtx} from './text';

export type EpisodeModule = {
  Visual: React.FC<{tl: Timeline}>;
  sfx: (tl: Timeline) => Sfx[];
  music?: {file: string; vol: number};
  captionY?: number;
  captionStyle?: CaptionStyle;
  /** end card drawn over the last seconds (channel branding) */
  EndCard?: React.FC<{tl: Timeline}>;
};

export type EpisodeProps = {id: string; tl?: Timeline};

/** Topic-matched background ambience per episode (base id, language suffix stripped). */
const AMBIENCE: Record<string, {amb: string; vol: number; music: number}> = {
  // beds are loudness-matched at -22 dBFS RMS; vol 0.15 ≈ -16.5 dB -> sits ~17 dB under the narration
  emuwar: {amb: 'outback', vol: 0.15, music: 0.07},
  pilotmeals: {amb: 'cabin', vol: 0.15, music: 0.07},
  dancingplague: {amb: 'medieval', vol: 0.2, music: 0},
  japantrain: {amb: 'station', vol: 0.15, music: 0.06},
  yamaguchi: {amb: 'somber', vol: 0.18, music: 0},
  elevator: {amb: 'shaft', vol: 0.15, music: 0.06},
  planewindows: {amb: 'sky', vol: 0.14, music: 0.06},
  pinlock: {amb: 'workshop', vol: 0.15, music: 0.07},
  panama: {amb: 'port', vol: 0.16, music: 0.06},
  ballast: {amb: 'railway', vol: 0.15, music: 0.06},
  taipei101: {amb: 'highrise', vol: 0.15, music: 0.07},
  chenab: {amb: 'highrise', vol: 0.15, music: 0.07},
};

// vc_<episode>_<provider> = a voice-comparison copy (tools/voices/compare.py): same visuals as <episode>
export const baseId = (id: string) => id.replace(/^vc_(.+)_[a-z0-9]+$/, '$1').replace(/_(hi|en)$/, '');

/** Shared wrapper: visual track + word captions + VO + music bed + topic ambience + SFX. */
export const EpisodeView: React.FC<{mod: EpisodeModule; tl: Timeline}> = ({mod, tl}) => {
  useCurrentFrame();
  const total = Math.round(tl.duration * FPS);
  // ambience: known episodes from the table, new ones from script.json "ambience" (a bed in public/amb/)
  const tAmb = (tl as any).ambience as string | undefined;
  const amb = AMBIENCE[baseId(tl.id)] ?? (tAmb ? {amb: tAmb, vol: tAmb === 'medieval' || tAmb === 'somber' ? 0.18 : 0.15, music: tAmb === 'medieval' || tAmb === 'somber' ? 0 : 0.07} : undefined);
  // Light background music on every video, every channel (owner's request 2026-12-12, the bed heard in 'ashtray').
  // With a topic ambience the music sits a touch lower and the ambience is trimmed so the two don't crowd the voice.
  const music = {file: mod.music?.file ?? 'music/curious_100bpm.wav', vol: mod.music?.vol ? mod.music.vol : amb ? 0.11 : 0.13};
  const ambVol = amb ? amb.vol * 0.75 : 0;
  const env = (f: number) => interpolate(f, [0, 10, total - 25, total], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <TextCtx.Provider value={(tl as any).text ?? {}}>
      <AbsoluteFill style={{background: '#000'}}>
        <mod.Visual tl={tl} />
        <Captions tl={tl} y={mod.captionY ?? 0.7} style={mod.captionStyle} />
        {mod.EndCard && <mod.EndCard tl={tl} />}
        <Audio src={staticFile(`episodes/${tl.id}/vo.mp3`)} />
        {music.vol > 0 && <Audio src={staticFile(music.file)} volume={(f) => music.vol * env(f)} />}
        {amb && <Audio src={staticFile(`amb/${amb.amb}.wav`)} volume={(f) => ambVol * env(f)} />}
        {mod.sfx(tl).map((s, i) => (
          <Sequence key={i} from={Math.max(0, Math.round(s.at * FPS))} durationInFrames={Math.round(2 * FPS)}>
            <Audio src={staticFile(`sfx/${s.name}.wav`)} volume={s.vol ?? 0.5} />
          </Sequence>
        ))}
      </AbsoluteFill>
    </TextCtx.Provider>
  );
};
