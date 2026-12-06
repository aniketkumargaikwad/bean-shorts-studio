/* Channel brand assets rendered from the same character kit as the videos.
   Avatar 800x800 (circle-safe), Banner 2560x1440 (text in the 1546x423 mobile-safe area), Watermark 150x150. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Bean, Emu, INK, Plane, Train, Clock} from '../engine/Toon';
import {FONT} from '../engine/Captions';

export type BrandProps = {
  name: string; nameNative?: string; handle: string; tagline: string; subline: string; schedule: string;
  primary: string; secondary: string; accent: string; background: string; mascot: string; lang: string;
};

const Q: React.FC<{x: number; y: number; s?: number; c: string; rot?: number; o?: number}> = ({x, y, s = 1, c, rot = 0, o = 1}) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={900} fontSize={160 * s} fill={c} stroke={INK} strokeWidth={10 * s} paintOrder="stroke"
    textAnchor="middle" transform={`rotate(${rot},${x},${y})`} opacity={o}>?</text>
);

const Gear: React.FC<{x: number; y: number; s?: number; c: string; o?: number}> = ({x, y, s = 1, c, o = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    {Array.from({length: 8}, (_, i) => <rect key={i} x={-16} y={-92} width={32} height={40} rx={6} fill={c} stroke={INK} strokeWidth={6} transform={`rotate(${i * 45})`} />)}
    <circle r={64} fill={c} stroke={INK} strokeWidth={7} /><circle r={24} fill="#fff" stroke={INK} strokeWidth={6} />
  </g>
);

const Lock: React.FC<{x: number; y: number; s?: number; c: string; o?: number}> = ({x, y, s = 1, c, o = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <path d="M-50,-10 V-55 A50,50 0 0 1 50,-55 V-10" fill="none" stroke={INK} strokeWidth={22} />
    <path d="M-50,-10 V-55 A50,50 0 0 1 50,-55 V-10" fill="none" stroke="#cfd6de" strokeWidth={10} />
    <rect x={-75} y={-15} width={150} height={120} rx={18} fill={c} stroke={INK} strokeWidth={7} />
    <circle cy={35} r={14} fill={INK} /><rect x={-5} y={35} width={10} height={35} fill={INK} />
  </g>
);

const Bulb: React.FC<{x: number; y: number; s?: number; o?: number}> = ({x, y, s = 1, o = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <circle r={60} fill="#fff3a8" stroke={INK} strokeWidth={7} />
    <rect x={-28} y={50} width={56} height={40} rx={8} fill="#b9c0c8" stroke={INK} strokeWidth={6} />
    <path d="M-20,10 l12,-14 l8,14 l8,-14 l12,14" stroke="#e3a21a" strokeWidth={6} fill="none" />
  </g>
);

/** Profile picture: mascot head-and-shoulders, curious face, big question mark. */
export const Avatar: React.FC<BrandProps> = (p) => (
  <AbsoluteFill style={{background: p.primary}}>
    <svg viewBox="0 0 800 800" width={800} height={800}>
      <defs><radialGradient id="ag" cx="0.5" cy="0.42" r="0.6"><stop offset="0" stopColor="#ffffff" stopOpacity="0.55" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient></defs>
      <rect width={800} height={800} fill={p.primary} /><circle cx={400} cy={360} r={360} fill="url(#ag)" />
      <g transform={`rotate(14,640,260)`}><Q x={640} y={330} s={1.5} c="#ffffff" /></g>
      <Bean x={360} y={1150} s={1.55} t={0.4} mood="smug" body={p.mascot} hair="short" />
    </svg>
  </AbsoluteFill>
);

/** Transparent watermark for the YouTube "branding" setting (shows on every video). */
export const Watermark: React.FC<BrandProps> = (p) => (
  <AbsoluteFill style={{background: 'transparent'}}>
    <svg viewBox="0 0 150 150" width={150} height={150}>
      <circle cx={75} cy={75} r={70} fill={p.primary} stroke="#fff" strokeWidth={6} />
      <clipPath id="wc"><circle cx={75} cy={75} r={67} /></clipPath>
      <g clipPath="url(#wc)"><Bean x={72} y={232} s={0.36} t={0.4} mood="smug" body={p.mascot} hair="short" /></g>
    </svg>
  </AbsoluteFill>
);

/** Channel banner. Everything that matters sits inside the 1546x423 centred safe area. */
export const Banner: React.FC<BrandProps> = (p) => {
  const SX = (2560 - 1546) / 2, SY = (1440 - 423) / 2;
  const deco = [
    <Plane key="pl" x={330} y={330} s={0.55} rot={-12} />,
    <Train key="tr" x={2180} y={1250} s={0.38} />,
    <Gear key="g1" x={2300} y={300} s={1.1} c={p.accent} />,
    <Gear key="g2" x={2120} y={420} s={0.7} c="#ffffff" />,
    <Lock key="lk" x={260} y={1150} s={1.1} c={p.primary} />,
    <Emu key="emu" x={560} y={1390} s={0.55} t={0.2} />,
    <g key="ck" transform="translate(1990,1080) scale(0.75)"><Clock x={0} y={0} h={9} m={44} sec={20} /></g>,
    <Bulb key="bl" x={2420} y={760} s={1.1} />,
    <Q key="q1" x={120} y={760} s={0.9} c={p.primary} rot={-14} />,
    <Q key="q2" x={1520} y={240} s={0.6} c="#ffffff" rot={10} o={0.85} />,
  ];
  const native = p.nameNative && p.lang !== 'en';
  return (
    <AbsoluteFill style={{background: p.background}}>
      <svg viewBox="0 0 2560 1440" width={2560} height={1440}>
        <defs>
          <pattern id="dots" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="5" fill={p.secondary} opacity="0.07" /></pattern>
          <linearGradient id="band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={p.primary} /><stop offset="1" stopColor={p.primary} stopOpacity="0.85" /></linearGradient>
        </defs>
        <rect width={2560} height={1440} fill={p.background} />
        <rect width={2560} height={1440} fill="url(#dots)" />
        {deco}
        {/* safe-area band */}
        <rect x={SX - 60} y={SY - 30} width={1546 + 120} height={423 + 60} rx={60} fill="url(#band)" stroke={INK} strokeWidth={10} />
        <g clipPath="url(#safeclip)">
          <clipPath id="safeclip"><rect x={SX - 60} y={SY - 30} width={1546 + 120} height={423 + 60} rx={60} /></clipPath>
          <Bean x={SX + 175} y={SY + 800} s={1.3} t={0.4} mood="happy" pose="wave" body={p.mascot} hair="short" />
        </g>
        {/* text column: x from TX to SX+1546, every line fitted with textLength */}
        {(() => {
          const TX = SX + 400, TW = 1546 - 400 - 10;
          const fit = (s: string, px: number) => Math.min(TW, s.length * px);
          const nameW = fit(p.name.toUpperCase(), native ? 78 : 84);
          return <g>
            <text x={TX} y={SY + (native ? 120 : 140)} fontFamily={FONT} fontWeight={900} fontSize={native ? 108 : 122} fill="#ffffff" stroke={INK} strokeWidth={12} paintOrder="stroke" textLength={nameW} lengthAdjust="spacingAndGlyphs">{p.name.toUpperCase()}</text>
            {native && <text x={TX + 4} y={SY + 205} fontFamily={FONT} fontWeight={800} fontSize={66} fill={INK}>{p.nameNative}</text>}
            <text x={TX + 4} y={SY + (native ? 280 : 225)} fontFamily={FONT} fontWeight={800} fontSize={native ? 44 : 48} fill={INK} textLength={Math.min(TW - 10, p.tagline.length * (native ? 22 : 26))} lengthAdjust="spacingAndGlyphs">{p.tagline}</text>
            {!native && <text x={TX + 4} y={SY + 290} fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK} opacity={0.75}>{p.subline}</text>}
            {/* bottom row: schedule pill + handle */}
            <g transform={`translate(${TX},${SY + 345})`}>
              <rect x={0} y={0} width={440} height={66} rx={33} fill={p.secondary} />
              <text x={220} y={45} fontFamily={FONT} fontWeight={900} fontSize={32} fill={p.primary} textAnchor="middle">{p.schedule}</text>
            </g>
            <text x={SX + 1546 - 10} y={SY + 392} fontFamily={FONT} fontWeight={800} fontSize={42} fill={INK} textAnchor="end">{p.handle}</text>
          </g>;
        })()}
      </svg>
    </AbsoluteFill>
  );
};
