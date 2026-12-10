/* "Option B" look: a still background plate (AI-generated, no people) that slowly pushes in, with
   anything placed inside <PlateShot> (doodles, props) moving with it as one picture.
   Plates live in public/plates/<set>/<id>.jpg (tools/plates/cf_image.py makes them). */
import React from 'react';
import {Img, staticFile} from 'remotion';
import {clamp, easeInOut} from './kit';

/** zoom: [start, end] scale; focus: point (0..1 of the frame) the push-in heads toward; pan: extra drift in px. */
export const PlateShot: React.FC<{src: string; t: number; t0: number; t1: number; zoom?: [number, number]; focus?: [number, number]; pan?: [number, number]; grade?: string; children?: React.ReactNode}> = ({src, t, t0, t1, zoom = [1.04, 1.12], focus = [0.5, 0.5], pan = [0, 0], grade, children}) => {
  const k = easeInOut(clamp((t - t0) / Math.max(0.3, t1 - t0)));
  const z = zoom[0] + (zoom[1] - zoom[0]) * k;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%`, transform: `translate(${pan[0] * k}px, ${pan[1] * k}px) scale(${z})`}}>
        <Img src={staticFile(src)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill'}} />
        {grade && <div style={{position: 'absolute', inset: 0, background: grade, mixBlendMode: 'multiply'}} />}
        {children}
      </div>
      {/* soft vignette like the 3D look, outside the push-in */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)', pointerEvents: 'none'}} />
    </div>
  );
};

/** Position a child in plate coordinates (fractions of the frame). */
export const At: React.FC<{x: number; y: number; w: number; h: number; rot?: number; skewX?: number; o?: number; children?: React.ReactNode}> = ({x, y, w, h, rot = 0, skewX = 0, o = 1, children}) => (
  <div style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, transform: `rotate(${rot}deg) skewX(${skewX}deg)`, transformOrigin: '50% 50%', opacity: o}}>{children}</div>
);
