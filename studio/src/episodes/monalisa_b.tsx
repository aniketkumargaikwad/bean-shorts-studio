/* Someone Ruined It #1, "Option B" look: same story, cast, timing and overlays as monalisa.tsx, but every
   set is an AI-generated stylized-3D background plate (Cloudflare Workers AI, FLUX.2 klein, no people in
   them) with a slow push-in. The doodle cast and the painting are drawn on top, in the same picture. */
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {FPS, Timeline, clamp, easeOut, prog, rng, shotOf} from '../engine/kit';
import {Actors} from '../engine/Doodle';
import {monaTex} from '../engine/Sets';
import {At, PlateShot} from '../engine/Plate';
import type {EpisodeModule} from '../engine/Episode';
import {FOV, MonaOverlays, camFor, sfx, stage} from './monalisa';

const PLATE: Record<string, string> = {
  hook: 'street', walkout: 'gallery', vincenzo: 'gallery', glass: 'gallery', monday: 'street_close', smock: 'gallery_side', nobody: 'gallery_side',
  lift: 'gallery', stairs: 'stairs', locked: 'stairs', plumber: 'stairs', gone: 'gallery_wall', guards: 'gallery_wall', police: 'flat', table: 'flat',
  under: 'flat_low', thumb: 'gallery', nocheck: 'gallery', picasso: 'police', trunk: 'flat', wall: 'gallery_wall', florence: 'shop', arrest: 'shop',
  before: 'gallery', end: 'today',
};
// push-in per shot: [zoom from, zoom to, focus x, focus y]
const KB: Record<string, [number, number, number, number]> = {
  hook: [1.0, 1.1, 0.5, 0.62], walkout: [1.05, 1.12, 0.5, 0.6], vincenzo: [1.2, 1.3, 0.5, 0.45], glass: [1.5, 1.68, 0.5, 0.46], monday: [1.0, 1.08, 0.5, 0.6],
  lift: [1.5, 1.66, 0.5, 0.45], gone: [1.0, 1.12, 0.5, 0.5], wall: [1.0, 1.1, 0.5, 0.5], thumb: [2.5, 2.75, 0.5, 0.45], nocheck: [2.75, 3.1, 0.5, 0.46],
  before: [1.25, 1.45, 0.5, 0.45], end: [1.0, 1.35, 0.5, 0.46], under: [1.0, 1.1, 0.45, 0.8], trunk: [1.15, 1.35, 0.8, 0.7],
};
// where the painting sits in each plate (fractions of the frame)
const GALLERY_FRAME = {x: 0.378, y: 0.352, w: 0.25, h: 0.222};
const TODAY_FRAME = {x: 0.441, y: 0.429, w: 0.12, h: 0.07};

const useMonaUrl = () => useMemo(() => (monaTex().image as HTMLCanvasElement).toDataURL('image/jpeg', 0.92), []);

const Mona: React.FC<{url: string; glass?: boolean; glow?: number}> = ({url, glass, glow = 0}) => (
  <div style={{position: 'absolute', inset: 0, boxShadow: glow ? `0 0 ${60 * glow}px ${30 * glow}px rgba(255,226,150,${0.8 * glow})` : 'inset 0 0 18px rgba(0,0,0,0.45)'}}>
    <img src={url} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />
    {glass && <div style={{position: 'absolute', inset: '-4%', border: '3px solid rgba(220,240,255,0.55)', background: 'linear-gradient(125deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.32) 42%, rgba(255,255,255,0) 52%, rgba(255,255,255,0.18) 64%, rgba(255,255,255,0) 72%)'}} />}
  </div>
);

/** Thumbprint left on the glass. */
const Thumb: React.FC = () => (
  <svg viewBox="0 0 100 100" style={{width: '100%', height: '100%'}}>
    {Array.from({length: 11}, (_, i) => <ellipse key={i} cx={50} cy={54} rx={4 + i * 3.4} ry={5 + i * 4.2} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.4} strokeDasharray={i % 3 === 0 ? '6 3' : undefined} transform="rotate(12 50 54)" />)}
  </svg>
);

/** Newspapers raining down ("the whole world read about it"). */
const Papers2D: React.FC<{t: number; t0: number}> = ({t, t0}) => {
  const r = rng(7);
  const heads = ['LA JOCONDE VOLÉE !', 'MONA LISA STOLEN!', 'WHERE IS SHE?', 'LA JOCONDE RETROUVÉE'];
  return <>{Array.from({length: 18}, (_, i) => {
    const x = r() * 0.85, sp = 0.18 + r() * 0.12, ph = r() * 6, delay = r() * 1.0;
    const y = -0.2 + (t - t0 - delay) * sp;
    if (t < t0 + delay || y > 1.05) return null;
    return <div key={i} style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: 170, height: 220, background: '#f3efe4', border: '3px solid #1e1e1e', borderRadius: 4,
      transform: `rotate(${Math.sin(t * 2 + ph) * 25}deg) scaleX(${Math.cos(t * 2.4 + ph)})`, padding: 10, boxShadow: '0 8px 16px rgba(0,0,0,0.35)'}}>
      <div style={{fontFamily: 'serif', fontWeight: 900, fontSize: 26, lineHeight: 1.05, color: '#1b1b1b'}}>{heads[i % 4]}</div>
      {[0, 1, 2, 3, 4].map((k) => <div key={k} style={{height: 8, background: '#bdb6a6', marginTop: 10, width: `${90 - k * 8}%`}} />)}
    </div>;
  })}</>;
};

const Visual: React.FC<{tl: Timeline}> = ({tl}) => {
  const t = useCurrentFrame() / FPS;
  const S = (k: string) => shotOf(tl, k).s;
  const url = useMonaUrl();
  const {id, cam, qT} = camFor(tl, t);
  const {actors, g} = stage(tl, id, t);
  const shot = shotOf(tl, id);
  const kb = KB[id] ?? [1.03, 1.12, 0.5, 0.55];
  const plate = PLATE[id] ?? 'gallery';
  const inGallery = plate === 'gallery';
  const lift = g.monaY !== undefined ? (g.monaY - 2.0) / 0.35 : 0;
  const shake = id === 'arrest' && t - S('arrest') < 0.35 ? Math.sin(t * 90) * 10 : 0;
  return (
    <AbsoluteFill style={{background: '#000', transform: `translateX(${shake}px)`}}>
      <PlateShot src={`plates/monalisa_b/${plate}.jpg`} t={t} t0={shot.s} t1={shot.e} zoom={[kb[0], kb[1]]} focus={[kb[2], kb[3]]}>
        {inGallery && g.mona ? <At x={GALLERY_FRAME.x} y={GALLERY_FRAME.y - 0.05 * lift} w={GALLERY_FRAME.w} h={GALLERY_FRAME.h} o={1}>
          <Mona url={url} glass={!!g.glass} />
          {g.thumb ? <div style={{position: 'absolute', left: '58%', top: '6%', width: '34%', height: '30%'}}><Thumb /></div> : null}
        </At> : null}
        {plate === 'today' && <At x={TODAY_FRAME.x} y={TODAY_FRAME.y} w={TODAY_FRAME.w} h={TODAY_FRAME.h}><Mona url={url} glow={0.15} /></At>}
        {id === 'under' && <At x={0.2} y={0.74} w={0.34} h={0.16} skewX={-28} rot={-6}><Mona url={url} glow={0.35 + 0.15 * Math.sin(t * 5)} /></At>}
        {id === 'trunk' && (g.trunk ?? 0) > 0.3 && <>
          <div style={{position: 'absolute', left: '62%', top: '58%', width: '36%', height: '22%', background: `radial-gradient(ellipse, rgba(255,214,120,${0.75 * g.trunk}) 0%, rgba(255,214,120,0) 70%)`}} />
          <At x={0.71} y={0.6 - 0.05 * clamp((g.trunk - 0.3) / 0.7)} w={0.16} h={0.12} rot={-8}><Mona url={url} glow={0.4} /></At>
        </>}
        <Actors cam={{pos: cam.pos, look: cam.look, fov: FOV}} t={t} actors={actors} />
        {g.papers !== undefined && <Papers2D t={t} t0={g.papers} />}
      </PlateShot>
      {/* quick white flash on each cut keeps the hard cuts snappy */}
      <AbsoluteFill style={{background: '#fff', opacity: 0.35 * (1 - easeOut(prog(t, shot.s, 0.12))), pointerEvents: 'none'}} />
      <MonaOverlays tl={tl} qT={qT} id={id} t={t} />
    </AbsoluteFill>
  );
};

export const monalisa_b: EpisodeModule = {Visual, sfx, captionStyle: 'word', captionY: 0.72};
