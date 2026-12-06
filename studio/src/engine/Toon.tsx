/* 2D cartoon kit: bean characters, emu, backgrounds, props. All SVG in a 1080x1920 frame.
   Style: flat colour + soft shade, thick dark outline (reference 2D_1-3 look). */
import React from 'react';
import {FONT} from './Captions';
import {useT} from './text';

export const INK = '#1d1d22';
export const SW = 7; // outline width

/* ---------- characters ---------- */
export type Mood = 'neutral' | 'happy' | 'shock' | 'worried' | 'angry' | 'smug' | 'sick' | 'sleep' | 'sad' | 'scream';
export type Pose = 'idle' | 'wave' | 'point' | 'armsUp' | 'shrug' | 'dance' | 'walk' | 'hold' | 'facepalm' | 'salute' | 'run' | 'sit';
export type Hair = 'short' | 'bob' | 'cap' | 'helmet' | 'army' | 'pilot' | 'chef' | 'bald' | 'bun' | 'spiky';

export type BeanProps = {
  x: number; y: number; s?: number; t: number; mood?: Mood; pose?: Pose; hair?: Hair;
  body?: string; skin?: string; hairColor?: string; flip?: boolean; look?: number; blush?: boolean; tie?: string; seed?: number;
};

const arm = (sx: number, sy: number, hx: number, hy: number, bend = 1) => {
  const mx = (sx + hx) / 2 + bend * 18 * Math.sign(hx - sx || 1), my = (sy + hy) / 2 + 24;
  return `M${sx},${sy} Q${mx},${my} ${hx},${hy}`;
};

export const Bean: React.FC<BeanProps> = ({x, y, s = 1, t, mood = 'neutral', pose = 'idle', hair = 'short', body = '#2f6fd6', skin = '#ffe2c4', hairColor = '#1d1d22', flip, look = 0, blush, tie, seed = 0}) => {
  const ph = t * 6 + seed;
  let bob = Math.sin(t * 3 + seed) * 4, rot = 0, lHand: [number, number] = [-88, 250], rHand: [number, number] = [88, 250];
  let lFoot: [number, number] = [-38, 440], rFoot: [number, number] = [38, 440];
  switch (pose) {
    case 'wave': rHand = [130, -30 + Math.sin(t * 14) * 25]; break;
    case 'point': rHand = [185, 70]; break;
    case 'armsUp': lHand = [-130, -70 + Math.sin(ph) * 10]; rHand = [130, -70 - Math.sin(ph) * 10]; bob += Math.abs(Math.sin(ph)) * -8; break;
    case 'shrug': lHand = [-135, 60]; rHand = [135, 60]; break;
    case 'hold': lHand = [-55, 170]; rHand = [55, 170]; break;
    case 'facepalm': rHand = [25, -55]; break;
    case 'salute': rHand = [60, -110]; break;
    case 'dance': {
      const a = Math.sin(t * 9 + seed);
      lHand = [-125, -40 + a * 60]; rHand = [125, -40 - a * 60]; rot = a * 9; bob = -Math.abs(a) * 22;
      lFoot = [-45 - a * 25, 440 - Math.max(0, a) * 40]; rFoot = [45 - a * 25, 440 - Math.max(0, -a) * 40];
      break;
    }
    case 'walk': case 'run': {
      const k = pose === 'run' ? 2 : 1; const a = Math.sin(t * 8 * k + seed);
      lFoot = [-30 + a * 40 * k, 440 - Math.max(0, a) * 20 * k]; rFoot = [30 - a * 40 * k, 440 - Math.max(0, -a) * 20 * k];
      lHand = [-80 - a * 30 * k, 240]; rHand = [80 + a * 30 * k, 240]; bob = -Math.abs(a) * 8 * k; rot = pose === 'run' ? 8 : 0;
      break;
    }
    case 'sit': lFoot = [-60, 360]; rFoot = [60, 360]; break;
  }
  if (mood === 'scream' || mood === 'shock') bob += Math.sin(t * 40) * 2;
  const eyeY = -62, ex = 36, lk = look * 8;
  const blink = Math.sin(t * 1.3 + seed * 3) > 0.985;
  const eyes = (() => {
    if (mood === 'sleep' || blink) return <g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none"><path d={`M${-ex - 14},${eyeY} q14,10 28,0`} /><path d={`M${ex - 14},${eyeY} q14,10 28,0`} /></g>;
    if (mood === 'shock' || mood === 'scream') return <g>{[-ex, ex].map((cx) => <g key={cx}><circle cx={cx} cy={eyeY} r={24} fill="white" stroke={INK} strokeWidth={6} /><circle cx={cx + lk} cy={eyeY} r={8} fill={INK} /></g>)}</g>;
    if (mood === 'sick') return <g stroke={INK} strokeWidth={7} strokeLinecap="round">{[-ex, ex].map((cx) => <path key={cx} d={`M${cx - 12},${eyeY - 10} l24,20 M${cx + 12},${eyeY - 10} l-24,20`} />)}</g>;
    if (mood === 'happy') return <g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none"><path d={`M${-ex - 13},${eyeY + 4} q13,-16 26,0`} /><path d={`M${ex - 13},${eyeY + 4} q13,-16 26,0`} /></g>;
    return <g>{[-ex, ex].map((cx) => <ellipse key={cx} cx={cx + lk} cy={eyeY} rx={9} ry={mood === 'smug' ? 6 : 11} fill={INK} />)}</g>;
  })();
  const brow = {neutral: [0, 0], happy: [-6, 6], shock: [-14, 14], worried: [16, -16], angry: [-18, 18], smug: [-4, 14], sick: [12, -12], sleep: [0, 0], sad: [18, -18], scream: [-16, 16]}[mood];
  const browY = eyeY - (mood === 'shock' || mood === 'scream' ? 44 : 34);
  const mouth = {
    neutral: <path d="M-18,-12 h36" stroke={INK} strokeWidth={7} strokeLinecap="round" />,
    happy: <path d="M-26,-18 q26,30 52,0 z" fill="#8a2b2b" stroke={INK} strokeWidth={6} strokeLinejoin="round" />,
    shock: <ellipse cx={0} cy={-8} rx={14} ry={18} fill="#5a1f1f" stroke={INK} strokeWidth={6} />,
    scream: <ellipse cx={0} cy={-2} rx={24} ry={32 + Math.sin(t * 30) * 3} fill="#5a1f1f" stroke={INK} strokeWidth={6} />,
    worried: <path d="M-20,-6 q10,-10 20,0 t20,0" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />,
    angry: <path d="M-22,-4 q22,-16 44,0" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />,
    smug: <path d="M-20,-14 q24,12 40,-8" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />,
    sick: <path d="M-24,-8 q8,-10 16,0 t16,0 t16,0" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />,
    sleep: <ellipse cx={0} cy={-10} rx={9} ry={7} fill="#5a1f1f" />,
    sad: <path d="M-22,-2 q22,-18 44,0" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />,
  }[mood];
  const hairEl = (() => {
    const hc = hairColor;
    switch (hair) {
      case 'short': return <path d="M-106,-66 C-118,-150 -70,-178 0,-176 C70,-178 118,-150 106,-66 C96,-96 70,-112 30,-110 C10,-128 -20,-132 -40,-114 C-70,-112 -96,-96 -106,-66 Z" fill={hc} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
      case 'spiky': return <path d="M-104,-70 L-95,-150 L-60,-130 L-40,-185 L-5,-140 L25,-190 L45,-140 L85,-170 L80,-120 L104,-70 C70,-115 -70,-115 -104,-70 Z" fill={hc} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
      case 'bob': return <path d="M-118,10 C-140,-190 140,-190 118,10 L92,10 C96,-70 60,-110 0,-112 C-60,-110 -96,-70 -92,10 Z" fill={hc} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
      case 'bun': return <g fill={hc} stroke={INK} strokeWidth={SW}><circle cx={0} cy={-178} r={38} /><path d="M-104,-70 C-110,-175 110,-175 104,-70 C70,-118 -70,-118 -104,-70 Z" /></g>;
      case 'cap': return <g stroke={INK} strokeWidth={SW} strokeLinejoin="round" transform="translate(0,-20)"><path d="M-102,-80 C-100,-180 100,-180 102,-80 Z" fill={hc} /><path d="M-10,-86 L150,-86 Q160,-70 140,-66 L-10,-70 Z" fill={hc} /></g>;
      case 'helmet': return <g stroke={INK} strokeWidth={SW}><path d="M-112,-70 C-112,-190 112,-190 112,-70 Z" fill="#ffc83d" /><rect x={-125} y={-82} width={250} height={20} rx={10} fill="#ffc83d" /></g>;
      case 'army': return <g stroke={INK} strokeWidth={SW} strokeLinejoin="round" transform="translate(0,-34)"><path d="M-110,-75 C-115,-200 115,-200 110,-75 Z" fill="#6b6b3a" /><path d="M-130,-80 Q0,-60 130,-80 L120,-66 Q0,-46 -120,-66 Z" fill="#5a5a30" /></g>;
      case 'pilot': return <g stroke={INK} strokeWidth={SW} strokeLinejoin="round" transform="translate(0,-36)"><path d="M-100,-95 L-90,-165 L90,-165 L100,-95 Z" fill="#1f2a44" /><path d="M-120,-95 L120,-95 L105,-75 L-105,-75 Z" fill="#111" /><circle cx={0} cy={-130} r={14} fill="#ffc83d" /></g>;
      case 'chef': return <g stroke={INK} strokeWidth={SW}><rect x={-80} y={-150} width={160} height={70} fill="white" /><circle cx={-50} cy={-170} r={40} fill="white" /><circle cx={0} cy={-190} r={46} fill="white" /><circle cx={50} cy={-170} r={40} fill="white" /></g>;
      default: return null;
    }
  })();
  return (
    <g transform={`translate(${x},${y + bob * s}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={0} rx={90} ry={16} fill="#000" opacity={0.18} transform={`translate(0,${-bob})`} />
      <g transform={`translate(0,-440) rotate(${rot},0,300)`}>
        {/* legs */}
        <g stroke={INK} strokeWidth={13} strokeLinecap="round" fill="none">
          <path d={`M-30,290 L${lFoot[0]},${lFoot[1] - 10}`} /><path d={`M30,290 L${rFoot[0]},${rFoot[1] - 10}`} />
        </g>
        <ellipse cx={lFoot[0] - 6} cy={lFoot[1] - 6} rx={24} ry={12} fill={INK} /><ellipse cx={rFoot[0] + 6} cy={rFoot[1] - 6} rx={24} ry={12} fill={INK} />
        {/* body */}
        <ellipse cx={0} cy={165} rx={78} ry={140} fill={body} stroke={INK} strokeWidth={SW} />
        <ellipse cx={-22} cy={135} rx={30} ry={80} fill="white" opacity={0.12} />
        {tie && <path d="M0,40 l-14,22 l14,90 l14,-90 z" fill={tie} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
        {/* arms */}
        <g stroke={INK} strokeWidth={12} strokeLinecap="round" fill="none">
          <path d={arm(-62, 90, lHand[0], lHand[1])} /><path d={arm(62, 90, rHand[0], rHand[1])} />
        </g>
        <circle cx={lHand[0]} cy={lHand[1]} r={14} fill={INK} /><circle cx={rHand[0]} cy={rHand[1]} r={14} fill={INK} />
        {/* head */}
        <circle cx={0} cy={-62} r={108} fill={skin} stroke={INK} strokeWidth={SW} />
        <ellipse cx={-35} cy={-110} rx={36} ry={22} fill="white" opacity={0.25} />
        {mood === 'sick' && <circle cx={0} cy={-40} r={100} fill="#7fd36b" opacity={0.35} />}
        {(blush || mood === 'happy') && <g fill="#ff8a8a" opacity={0.45}><ellipse cx={-62} cy={-28} rx={18} ry={10} /><ellipse cx={62} cy={-28} rx={18} ry={10} /></g>}
        {hairEl}
        <g stroke={INK} strokeWidth={8} strokeLinecap="round">
          <line x1={-ex - 18} y1={browY + brow[0] * 0.5} x2={-ex + 18} y2={browY - brow[0] * 0.5} />
          <line x1={ex - 18} y1={browY - brow[1] * 0.5} x2={ex + 18} y2={browY + brow[1] * 0.5} />
        </g>
        {eyes}
        <g transform="translate(0,0)">{mouth}</g>
        {(mood === 'worried' || mood === 'shock') && <path d="M88,-120 q10,18 0,26 q-10,-8 0,-26" fill="#7fc8ff" stroke={INK} strokeWidth={4} />}
      </g>
    </g>
  );
};

/** Emu (for the Emu War). Origin at feet. */
export const Emu: React.FC<{x: number; y: number; s?: number; t: number; run?: boolean; flip?: boolean; seed?: number; peck?: boolean}> = ({x, y, s = 1, t, run, flip, seed = 0, peck}) => {
  const a = Math.sin(t * (run ? 16 : 3) + seed);
  const bob = run ? -Math.abs(a) * 14 : Math.sin(t * 2 + seed) * 3;
  const neckBend = peck ? Math.max(0, Math.sin(t * 5 + seed)) * 120 : run ? 30 : 0;
  const leg = (dx: number, phase: number) => {
    const k = run ? Math.sin(t * 16 + seed + phase) : 0;
    const kx = dx + 30 + k * 50, ky = -95; const fx = dx + k * 80, fy = run ? -Math.max(0, -k) * 30 : 0;
    return <g><path d={`M${dx},-170 L${kx},${ky} L${fx},${fy}`} stroke="#6e6a5c" strokeWidth={14} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M${fx - 22},${fy} h44`} stroke="#6e6a5c" strokeWidth={10} strokeLinecap="round" /></g>;
  };
  const shag = Array.from({length: 16}, (_, i) => {
    const ang = Math.PI + (i / 15) * Math.PI; const r1 = 115, r2 = 140 + (i % 2) * 12;
    return `${Math.cos(ang) * r1 * 1.05},${-250 + Math.sin(ang) * r1 * 0.75} ${Math.cos(ang + 0.1) * r2},${-250 + Math.sin(ang + 0.1) * r2 * 0.7}`;
  }).join(' ');
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={0} rx={80} ry={14} fill="#000" opacity={0.18} />
      <g transform={`translate(0,${bob})`}>
        {leg(-25, 0)}{leg(15, Math.PI)}
        <path d={`M-140,-240 L${shag} L140,-230 C150,-150 60,-150 0,-150 C-80,-150 -150,-160 -140,-240 Z`} fill="#5b4632" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <ellipse cx={-30} cy={-260} rx={70} ry={40} fill="#7a6146" opacity={0.6} />
        <g transform={`rotate(${neckBend * 0.45},90,-260)`}>
          <path d="M90,-270 C120,-340 105,-410 120,-470" stroke="#7d8aa0" strokeWidth={30} fill="none" strokeLinecap="round" />
          <path d="M90,-270 C120,-340 105,-410 120,-470" stroke={INK} strokeWidth={36} fill="none" strokeLinecap="round" opacity={0.0} />
          <ellipse cx={130} cy={-488} rx={36} ry={28} fill="#6f7d94" stroke={INK} strokeWidth={6} />
          <path d="M160,-494 L205,-484 L160,-474 Z" fill="#3a3a3a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <circle cx={138} cy={-496} r={9} fill="white" stroke={INK} strokeWidth={3} /><circle cx={141} cy={-496} r={4.5} fill={INK} />
          <path d="M118,-512 l26,6" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
};

/* ---------- backgrounds (full frame) ---------- */
const Frame: React.FC<{children: React.ReactNode; bg?: string}> = ({children, bg}) => (
  <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0, background: bg}}>{children}</svg>
);
export {Frame};

export const SkyBG: React.FC<{t: number; top?: string; bottom?: string; ground?: string; horizon?: number; sun?: boolean; hills?: string; clouds?: boolean}> = ({t, top = '#56b4f0', bottom = '#c9ecff', ground = '#8ccf5a', horizon = 1180, sun = true, hills = '#6fbf4a', clouds = true}) => (
  <g>
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient></defs>
    <rect width={1080} height={1920} fill="url(#sky)" />
    {sun && <circle cx={820} cy={330} r={95} fill="#fff3b0" opacity={0.9} />}
    {clouds && [0, 1, 2].map((i) => {
      const cx = ((i * 420 + t * 18) % 1500) - 200, cy = 250 + i * 150;
      return <g key={i} fill="white" opacity={0.92}><ellipse cx={cx} cy={cy} rx={120} ry={45} /><ellipse cx={cx + 70} cy={cy - 30} rx={80} ry={50} /><ellipse cx={cx - 70} cy={cy - 15} rx={60} ry={38} /></g>;
    })}
    <path d={`M0,${horizon} C200,${horizon - 120} 380,${horizon - 60} 560,${horizon - 110} C760,${horizon - 170} 900,${horizon - 70} 1080,${horizon - 100} L1080,1920 L0,1920 Z`} fill={hills} />
    <rect y={horizon} width={1080} height={1920 - horizon} fill={ground} />
    <rect y={horizon} width={1080} height={10} fill="#000" opacity={0.08} />
  </g>
);

export const RoomBG: React.FC<{wall?: string; floor?: string; window?: boolean; night?: boolean; floorY?: number; frame?: boolean}> = ({wall = '#f3d9a8', floor = '#b9824e', window = true, night, floorY = 1320, frame = true}) => (
  <g>
    <rect width={1080} height={1920} fill={wall} />
    <rect width={1080} height={70} y={floorY - 70} fill="#000" opacity={0.06} />
    <rect y={floorY} width={1080} height={1920 - floorY} fill={floor} />
    {Array.from({length: 7}, (_, i) => <line key={i} x1={i * 180} y1={floorY} x2={i * 180 - 140} y2={1920} stroke="#000" opacity={0.08} strokeWidth={6} />)}
    {window && <g><rect x={640} y={420} width={300} height={380} fill={night ? '#1b2a55' : '#a9dcff'} stroke={INK} strokeWidth={SW} /><line x1={790} y1={420} x2={790} y2={800} stroke={INK} strokeWidth={SW} /><line x1={640} y1={610} x2={940} y2={610} stroke={INK} strokeWidth={SW} />{night && <circle cx={880} cy={480} r={26} fill="#fff6c8" />}</g>}
    {frame && <g><rect x={150} y={480} width={220} height={170} fill="#fff" stroke={INK} strokeWidth={SW} /><path d="M170,630 L240,550 L290,600 L320,570 L350,630 Z" fill="#7cc457" /><circle cx={320} cy={530} r={18} fill="#ffc83d" /></g>}
    <rect width={1080} height={1920} fill="url(#vig)" />
  </g>
);

export const StreetBG: React.FC<{t: number; night?: boolean; old?: boolean; groundY?: number}> = ({t, night, old, groundY = 1350}) => {
  const pal = old ? ['#d9b98a', '#c9a374', '#e3c99e', '#b88f60'] : ['#e8d7c3', '#c9d6e3', '#f0c9a8', '#d3e0c8'];
  return (
    <g>
      <rect width={1080} height={1920} fill={night ? '#1d2550' : '#9fd6ff'} />
      {night && <circle cx={850} cy={300} r={70} fill="#fff6c8" />}
      {Array.from({length: 6}, (_, i) => {
        const w = 200, h = 520 + ((i * 137) % 260), x = i * 190 - 40;
        return <g key={i}>
          <rect x={x} y={groundY - h} width={w} height={h} fill={pal[i % 4]} stroke={INK} strokeWidth={6} />
          {old && <path d={`M${x - 10},${groundY - h} L${x + w / 2},${groundY - h - 90} L${x + w + 10},${groundY - h} Z`} fill="#8a4b3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
          {Array.from({length: 3}, (_, r) => Array.from({length: 2}, (_, c) => <rect key={r * 2 + c} x={x + 30 + c * 85} y={groundY - h + 50 + r * 140} width={55} height={80} fill={night ? '#ffd76a' : '#6fa8d6'} stroke={INK} strokeWidth={4} />))}
        </g>;
      })}
      <rect y={groundY} width={1080} height={1920 - groundY} fill={old ? '#9c8a74' : '#8a8f99'} />
      <rect y={groundY} width={1080} height={14} fill="#000" opacity={0.12} />
    </g>
  );
};

export const PlainBG: React.FC<{c1: string; c2: string; rays?: boolean; t?: number}> = ({c1, c2, rays, t = 0}) => (
  <g>
    <defs><radialGradient id="pbg" cx="0.5" cy="0.42" r="0.75"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient></defs>
    <rect width={1080} height={1920} fill="url(#pbg)" />
    {rays && <g transform={`translate(540,800) rotate(${t * 8})`} opacity={0.12}>{Array.from({length: 12}, (_, i) => <path key={i} d="M0,0 L-90,-1600 L90,-1600 Z" fill="white" transform={`rotate(${i * 30})`} />)}</g>}
  </g>
);

/** Global defs (vignette). Put once at top of every Frame. */
export const Defs: React.FC = () => (
  <defs>
    <radialGradient id="vig" cx="0.5" cy="0.45" r="0.8"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></radialGradient>
  </defs>
);
export const Vignette: React.FC = () => <rect width={1080} height={1920} fill="url(#vig)" pointerEvents="none" />;

/* ---------- props ---------- */
export const Label: React.FC<{x: number; y: number; text: string; size?: number; color?: string; anchor?: 'middle' | 'start' | 'end'; rot?: number}> = ({x, y, text, size = 60, color = INK, anchor = 'middle', rot = 0}) => {
  const T = useT();
  return <text x={x} y={y} fontFamily={FONT} fontWeight={900} fontSize={size} fill={color} textAnchor={anchor} transform={`rotate(${rot},${x},${y})`}>{T(text)}</text>;
};

export const Calendar: React.FC<{x: number; y: number; s?: number; top: string; big: string; color?: string}> = ({x, y, s = 1, top, big, color = '#E3262B'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-170} y={-200} width={340} height={380} rx={20} fill="white" stroke={INK} strokeWidth={SW} />
    <path d="M-170,-120 L-170,-180 Q-170,-200 -150,-200 L150,-200 Q170,-200 170,-180 L170,-120 Z" fill={color} stroke={INK} strokeWidth={SW} />
    <Label x={0} y={-140} text={top} size={50} color="white" />
    <Label x={0} y={80} text={big} size={150} />
    {[-90, 90].map((cx) => <rect key={cx} x={cx - 10} y={-225} width={20} height={50} rx={10} fill={INK} />)}
  </g>
);

export const Clock: React.FC<{x: number; y: number; s?: number; h: number; m: number; sec?: number}> = ({x, y, s = 1, h, m, sec}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={150} fill="white" stroke={INK} strokeWidth={SW + 3} />
    {Array.from({length: 12}, (_, i) => <line key={i} x1={0} y1={-125} x2={0} y2={-105} stroke={INK} strokeWidth={8} transform={`rotate(${i * 30})`} />)}
    <line x1={0} y1={0} x2={0} y2={-70} stroke={INK} strokeWidth={14} strokeLinecap="round" transform={`rotate(${(h % 12) * 30 + m * 0.5})`} />
    <line x1={0} y1={0} x2={0} y2={-105} stroke={INK} strokeWidth={9} strokeLinecap="round" transform={`rotate(${m * 6})`} />
    {sec !== undefined && <line x1={0} y1={18} x2={0} y2={-115} stroke="#E3262B" strokeWidth={5} strokeLinecap="round" transform={`rotate(${sec * 6})`} />}
    <circle r={12} fill={INK} />
  </g>
);

export const Paper: React.FC<{x: number; y: number; s?: number; title: string; lines?: number; stamp?: string; stampColor?: string; rot?: number; sub?: string}> = ({x, y, s = 1, title, lines = 5, stamp, stampColor = '#E3262B', rot = -3, sub}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-220} y={-290} width={440} height={580} fill="#fffdf6" stroke={INK} strokeWidth={SW} />
    <Label x={0} y={-200} text={title} size={52} />
    {sub && <Label x={0} y={-145} text={sub} size={30} color="#666" />}
    {Array.from({length: lines}, (_, i) => <rect key={i} x={-170} y={-100 + i * 55} width={i % 3 === 2 ? 220 : 340} height={16} rx={8} fill="#cfcabd" />)}
    {stamp && <g transform="translate(40,170) rotate(-14)"><rect x={-170} y={-60} width={340} height={120} rx={14} fill="none" stroke={stampColor} strokeWidth={12} /><Label x={0} y={24} text={stamp} size={68} color={stampColor} /></g>}
  </g>
);

export const Train: React.FC<{x: number; y: number; s?: number; color?: string; stripe?: string}> = ({x, y, s = 1, color = '#f2f4f7', stripe = '#E3262B'}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-600,-300 L420,-300 Q600,-300 640,-120 L660,0 L-600,0 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={-600} y={-110} width={1250} height={34} fill={stripe} />
    {Array.from({length: 5}, (_, i) => <rect key={i} x={-560 + i * 190} y={-250} width={130} height={110} rx={12} fill="#2b3f5c" stroke={INK} strokeWidth={5} />)}
    <path d="M450,-260 Q560,-250 600,-150 L450,-150 Z" fill="#2b3f5c" stroke={INK} strokeWidth={5} />
    <rect x={340} y={-250} width={80} height={240} fill="#d7dbe2" stroke={INK} strokeWidth={5} />
    {[-480, -300, 200, 420].map((wx) => <circle key={wx} cx={wx} cy={0} r={40} fill="#333" stroke={INK} strokeWidth={5} />)}
  </g>
);

export const Plane: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-420,-30 Q-300,-80 300,-70 Q430,-60 470,0 Q430,55 300,60 L-380,50 Q-440,40 -420,-30 Z" fill="white" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-380,-40 L-440,-200 L-360,-200 L-250,-60 Z" fill="#E3262B" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    <path d="M-40,20 L-160,190 L-60,190 L120,30 Z" fill="#d6dbe3" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    {Array.from({length: 8}, (_, i) => <circle key={i} cx={-250 + i * 60} cy={-25} r={13} fill="#2b3f5c" />)}
    <path d="M360,-55 Q420,-45 450,-10 L380,-12 Z" fill="#2b3f5c" />
    <rect x={-420} y={8} width={860} height={10} fill="#E3262B" opacity={0.85} />
  </g>
);

export const Plate: React.FC<{x: number; y: number; s?: number; food: 'omelette' | 'steak' | 'fish'; glow?: string}> = ({x, y, s = 1, food, glow}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {glow && <ellipse rx={240} ry={110} fill={glow} opacity={0.35} />}
    <ellipse rx={200} ry={80} fill="white" stroke={INK} strokeWidth={SW} />
    <ellipse rx={140} ry={52} fill="#eef0f2" />
    {food === 'omelette' && <g><path d="M-110,-5 Q0,-80 110,-5 Q0,40 -110,-5 Z" fill="#ffd34d" stroke={INK} strokeWidth={6} /><rect x={-60} y={-30} width={50} height={22} rx={6} fill="#f39a9a" stroke={INK} strokeWidth={4} transform="rotate(-10)" /><rect x={10} y={-34} width={50} height={22} rx={6} fill="#f39a9a" stroke={INK} strokeWidth={4} transform="rotate(8)" /></g>}
    {food === 'steak' && <g><path d="M-100,0 Q-90,-55 0,-50 Q100,-50 100,0 Q60,40 -40,35 Q-100,30 -100,0 Z" fill="#8a4a2a" stroke={INK} strokeWidth={6} />{[-40, 0, 40].map((k) => <line key={k} x1={k - 20} y1={-30} x2={k + 10} y2={20} stroke="#4a2410" strokeWidth={6} />)}</g>}
    {food === 'fish' && <g><path d="M-110,0 Q-20,-55 70,0 Q-20,55 -110,0 Z M70,0 L120,-35 L120,35 Z" fill="#e8a066" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><circle cx={-70} cy={-8} r={7} fill={INK} /></g>}
  </g>
);

export const Germ: React.FC<{x: number; y: number; s?: number; t: number; color?: string}> = ({x, y, s = 1, t, color = '#7bd36b'}) => (
  <g transform={`translate(${x},${y + Math.sin(t * 5 + x) * 8}) scale(${s}) rotate(${t * 40})`}>
    {Array.from({length: 8}, (_, i) => <line key={i} x1={0} y1={0} x2={0} y2={-62} stroke={INK} strokeWidth={8} strokeLinecap="round" transform={`rotate(${i * 45})`} />)}
    <circle r={44} fill={color} stroke={INK} strokeWidth={6} />
    <g transform={`rotate(${-t * 40})`}><circle cx={-14} cy={-8} r={7} fill={INK} /><circle cx={14} cy={-8} r={7} fill={INK} /><path d="M-14,14 q14,-10 28,0" stroke={INK} strokeWidth={5} fill="none" /></g>
  </g>
);

export const Note: React.FC<{x: number; y: number; t: number; s?: number}> = ({x, y, t, s = 1}) => (
  <g transform={`translate(${x},${y - ((t * 120) % 300)}) scale(${s})`} opacity={1 - ((t * 120) % 300) / 300}>
    <ellipse cx={0} cy={40} rx={22} ry={16} fill={INK} transform="rotate(-20,0,40)" /><line x1={18} y1={35} x2={18} y2={-40} stroke={INK} strokeWidth={7} /><path d="M18,-40 q30,10 30,40" stroke={INK} strokeWidth={7} fill="none" />
  </g>
);

export const Sign: React.FC<{x: number; y: number; s?: number; text: string; bg?: string; fg?: string; w?: number}> = ({x, y, s = 1, text, bg = '#ffc83d', fg = INK, w = 460}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-w / 2} y={-80} width={w} height={160} rx={18} fill={bg} stroke={INK} strokeWidth={SW} />
    <Label x={0} y={25} text={text} size={70} color={fg} />
  </g>
);
