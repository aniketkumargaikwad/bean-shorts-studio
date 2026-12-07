/* "Someone Ruined It" cast: 2D doodle characters (round white heads, simple drawn faces, stick limbs,
   coloured shirts) standing inside a stylized 3D world. The 3D scene renders in a ThreeCanvas; the doodles
   are SVG drawn on top, each anchored to a 3D point that is projected with the same camera, so they stay
   glued to the set while the camera drifts. Our own designs, not any other channel's characters. */
import React from 'react';
import {V3} from './kit';

export const DINK = '#22201f';

export type DMood = 'neutral' | 'smug' | 'happy' | 'shock' | 'worried' | 'angry' | 'wince' | 'bored' | 'sly' | 'cry' | 'sweat';
export type DPose = 'idle' | 'walk' | 'carry' | 'point' | 'shrug' | 'write' | 'armsUp' | 'cuffed' | 'reach' | 'lean' | 'sit' | 'phone';
export type DHair = 'messy' | 'side' | 'bald' | 'curly' | 'bun' | 'kepi' | 'beret' | 'bowler' | 'cap' | 'none';

export type DoodleProps = {
  x: number; y: number; s?: number; t: number; mood?: DMood; pose?: DPose; hair?: DHair; hairColor?: string;
  shirt?: string; pants?: string; flip?: boolean; look?: number; mustache?: boolean; stripes?: boolean; smock?: boolean;
  glasses?: boolean; seed?: number; hold?: React.ReactNode; badge?: boolean;
};

const line = (a: [number, number], b: [number, number], c: [number, number]) => `M${a[0]},${a[1]} Q${b[0]},${b[1]} ${c[0]},${c[1]}`;

/** One doodle character. Origin at the feet; about 520 px tall at s = 1. */
export const Doodle: React.FC<DoodleProps> = ({x, y, s = 1, t, mood = 'neutral', pose = 'idle', hair = 'messy', hairColor = '#3a2a20',
  shirt = '#f2c230', pants = '#2c3550', flip, look = 0, mustache, stripes, smock, glasses, seed = 0, hold, badge}) => {
  const ph = t * 7 + seed;
  let bob = Math.sin(t * 2.6 + seed) * 3, lean = 0;
  // shoulders at (±46,-318); hips at (±20,-200)
  let lH: [number, number] = [-70, -190], rH: [number, number] = [70, -190];
  let lF: [number, number] = [-34, 0], rF: [number, number] = [34, 0];
  switch (pose) {
    case 'walk': { const a = Math.sin(ph); lF = [-12 + a * 42, -Math.max(0, a) * 16]; rF = [12 - a * 42, -Math.max(0, -a) * 16]; lH = [-62 - a * 26, -196]; rH = [62 + a * 26, -196]; bob = -Math.abs(a) * 7; break; }
    case 'carry': { const a = Math.sin(ph); lF = [-12 + a * 32, -Math.max(0, a) * 12]; rF = [12 - a * 32, -Math.max(0, -a) * 12]; lH = [-40, -250]; rH = [40, -250]; bob = -Math.abs(a) * 5; break; }
    case 'point': rH = [150, -300]; break;
    case 'shrug': lH = [-110, -300]; rH = [110, -300]; bob += Math.sin(t * 5) * 3; break;
    case 'write': lH = [-30, -235]; rH = [30 + Math.sin(t * 16) * 10, -228]; lean = 6; break;
    case 'armsUp': lH = [-90, -470 + Math.sin(ph) * 10]; rH = [90, -470 - Math.sin(ph) * 10]; break;
    case 'cuffed': lH = [-18, -205]; rH = [18, -205]; break;
    case 'reach': lH = [60, -420]; rH = [120, -410]; lean = -4; break;
    case 'lean': lH = [-40, -230]; rH = [90, -235]; lean = 10; break;
    case 'sit': lF = [-70, -70]; rF = [-10, -70]; bob = 0; break;
    case 'phone': rH = [64, -400]; break;
  }
  if (mood === 'shock' || mood === 'sweat') bob += Math.sin(t * 38) * 1.5;
  const hy = -412; // head centre
  const ex = 30, ey = hy - 4, lk = look * 9;
  const blink = Math.sin(t * 1.1 + seed * 2.3) > 0.988 && mood !== 'shock';
  const eyes = (() => {
    if (blink || mood === 'happy') return <g stroke={DINK} strokeWidth={5} fill="none" strokeLinecap="round">{[-ex, ex].map((c) => <path key={c} d={mood === 'happy' ? `M${c - 11},${ey + 3} q11,-13 22,0` : `M${c - 11},${ey} h22`} />)}</g>;
    if (mood === 'wince') return <g stroke={DINK} strokeWidth={5} fill="none" strokeLinecap="round"><path d={`M${-ex - 12},${ey - 8} l18,8 l-18,8`} /><path d={`M${ex + 12},${ey - 8} l-18,8 l18,8`} /></g>;
    if (mood === 'shock' || mood === 'sweat' || mood === 'worried') return <g>{[-ex, ex].map((c) => <g key={c}><circle cx={c} cy={ey} r={mood === 'shock' ? 18 : 14} fill="white" stroke={DINK} strokeWidth={4.5} /><circle cx={c + lk} cy={ey + 1} r={5} fill={DINK} /></g>)}</g>;
    if (mood === 'smug' || mood === 'bored' || mood === 'sly') return <g>{[-ex, ex].map((c) => <g key={c}><path d={`M${c - 14},${ey - 2} h28`} stroke={DINK} strokeWidth={5} strokeLinecap="round" /><circle cx={c + lk + (mood === 'sly' ? 6 : 0)} cy={ey + 5} r={5.5} fill={DINK} /></g>)}</g>;
    if (mood === 'cry') return <g>{[-ex, ex].map((c) => <g key={c}><path d={`M${c - 12},${ey} q12,-10 24,0`} stroke={DINK} strokeWidth={5} fill="none" strokeLinecap="round" /><path d={`M${c},${ey + 8} q-6,${18 + Math.sin(t * 9) * 4} 0,26 q6,-8 0,-26`} fill="#7cc8ff" /></g>)}</g>;
    return <g>{[-ex, ex].map((c) => <circle key={c} cx={c + lk} cy={ey} r={6.5} fill={DINK} />)}</g>;
  })();
  const browT: Record<DMood, number> = {neutral: 0, smug: -6, happy: 0, shock: 0, worried: 12, angry: -16, wince: -10, bored: 0, sly: -10, cry: 14, sweat: 10};
  const browY = ey - (mood === 'shock' ? 32 : 24);
  const mouthY = hy + 40;
  const mouth = {
    neutral: <path d={`M-12,${mouthY} h24`} />,
    smug: <path d={`M-18,${mouthY} q20,10 34,-8`} />,
    sly: <path d={`M-16,${mouthY + 2} q18,6 32,-6`} />,
    happy: <path d={`M-22,${mouthY - 6} q22,26 44,0 z`} fill="#7a2a2a" />,
    shock: <ellipse cx={0} cy={mouthY + 2} rx={11} ry={15} fill="#5a1f1f" />,
    worried: <path d={`M-16,${mouthY + 4} q8,-8 16,0 t16,0`} />,
    sweat: <path d={`M-16,${mouthY + 4} q8,-8 16,0 t16,0`} />,
    angry: <path d={`M-18,${mouthY + 6} q18,-14 36,0`} />,
    wince: <path d={`M-20,${mouthY} h40 M-20,${mouthY} l6,-6 l6,6 l6,-6 l6,6 l6,-6 l6,6`} />,
    bored: <path d={`M-14,${mouthY + 2} h20`} />,
    cry: <path d={`M-18,${mouthY + 8} q18,-16 36,0`} />,
  }[mood];
  const hc = hairColor;
  const hairEl = (() => {
    switch (hair) {
      case 'messy': return <path d={`M-84,${hy - 6} C-96,${hy - 92} -40,${hy - 110} 6,${hy - 102} C56,${hy - 112} 98,${hy - 80} 84,${hy - 10} C74,${hy - 52} 46,${hy - 62} 20,${hy - 58} C4,${hy - 72} -26,${hy - 74} -44,${hy - 56} C-62,${hy - 54} -78,${hy - 36} -84,${hy - 6} Z`} fill={hc} stroke={DINK} strokeWidth={4.5} strokeLinejoin="round" />;
      case 'side': return <path d={`M-82,${hy - 2} C-92,${hy - 96} 90,${hy - 108} 84,${hy - 8} C70,${hy - 60} 10,${hy - 70} -30,${hy - 46} C-56,${hy - 40} -74,${hy - 22} -82,${hy - 2} Z`} fill={hc} stroke={DINK} strokeWidth={4.5} strokeLinejoin="round" />;
      case 'curly': return <g fill={hc} stroke={DINK} strokeWidth={4}>{[-62, -32, 0, 32, 62].map((cx, i) => <circle key={i} cx={cx} cy={hy - 62 - (Math.abs(cx) < 40 ? 14 : 0)} r={30} />)}</g>;
      case 'bun': return <g fill={hc} stroke={DINK} strokeWidth={4.5}><circle cx={0} cy={hy - 98} r={30} /><path d={`M-84,${hy} C-90,${hy - 100} 90,${hy - 100} 84,${hy} C60,${hy - 56} -60,${hy - 56} -84,${hy} Z`} /></g>;
      case 'kepi': return <g stroke={DINK} strokeWidth={4.5} strokeLinejoin="round"><path d={`M-64,${hy - 50} L-56,${hy - 122} L56,${hy - 122} L64,${hy - 50} Z`} fill="#1f2b55" /><path d={`M-58,${hy - 112} h116`} stroke="#d63a3a" strokeWidth={10} /><path d={`M-70,${hy - 50} Q0,${hy - 30} 80,${hy - 46} L74,${hy - 36} Q0,${hy - 18} -66,${hy - 40} Z`} fill="#111" /></g>;
      case 'beret': return <g stroke={DINK} strokeWidth={4.5}><ellipse cx={-8} cy={hy - 70} rx={86} ry={30} fill="#2a2a2e" transform={`rotate(-8,-8,${hy - 70})`} /><circle cx={-8} cy={hy - 102} r={6} fill="#2a2a2e" /></g>;
      case 'bowler': return <g stroke={DINK} strokeWidth={4.5}><path d={`M-58,${hy - 52} C-60,${hy - 140} 60,${hy - 140} 58,${hy - 52} Z`} fill="#2a2522" /><ellipse cx={0} cy={hy - 52} rx={92} ry={14} fill="#2a2522" /></g>;
      case 'cap': return <g stroke={DINK} strokeWidth={4.5} strokeLinejoin="round"><path d={`M-80,${hy - 40} C-82,${hy - 126} 80,${hy - 126} 80,${hy - 40} Z`} fill={hc} /><path d={`M0,${hy - 44} L126,${hy - 44} Q132,${hy - 32} 116,${hy - 28} L0,${hy - 32} Z`} fill={hc} /></g>;
      default: return null;
    }
  })();
  const torso = smock ? '#f4f2ec' : shirt;
  return (
    <g transform={`translate(${x},${y + bob * s}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={2} rx={78} ry={12} fill="#000" opacity={0.22} transform={`translate(0,${-bob})`} />
      <g transform={`rotate(${lean},0,-200)`}>
        {/* legs */}
        {pose === 'sit'
          ? <g stroke={DINK} strokeWidth={6} fill="none" strokeLinecap="round"><path d="M-20,-200 L-70,-200 L-70,-70" /><path d="M20,-200 L-10,-200 L-10,-70" /></g>
          : <g stroke={DINK} strokeWidth={6} fill="none" strokeLinecap="round"><path d={`M-18,-200 L${lF[0]},${lF[1] - 8}`} /><path d={`M18,-200 L${rF[0]},${rF[1] - 8}`} /></g>}
        <path d={`M${lF[0] - 22},${lF[1]} q4,-14 24,-12 l4,12 z`} fill={DINK} />
        <path d={`M${rF[0] + 22},${rF[1]} q-4,-14 -24,-12 l-4,12 z`} fill={DINK} />
        {/* pants stub + shirt */}
        <path d="M-40,-232 L40,-232 L36,-196 L-36,-196 Z" fill={pants} stroke={DINK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d={smock ? 'M-50,-326 Q0,-340 50,-326 L60,-176 Q0,-166 -60,-176 Z' : 'M-48,-326 Q0,-338 48,-326 L46,-226 Q0,-218 -46,-226 Z'} fill={torso} stroke={DINK} strokeWidth={4.5} strokeLinejoin="round" />
        {stripes && [-300, -276, -252].map((yy) => <path key={yy} d={`M-46,${yy} h92`} stroke="#1f3f8f" strokeWidth={9} />)}
        {smock && <path d="M0,-330 V-176" stroke="#cfcac0" strokeWidth={3} />}
        {badge && <path d="M-30,-300 l8,-6 l8,6 l-2,10 h-12 z" fill="#f2c230" stroke={DINK} strokeWidth={2.5} />}
        {/* hand-held prop (drawn behind the arms) */}
        {hold && <g transform={`translate(${(lH[0] + rH[0]) / 2},${(lH[1] + rH[1]) / 2})`}>{hold}</g>}
        {/* arms */}
        <g stroke={DINK} strokeWidth={6} fill="none" strokeLinecap="round">
          <path d={line([-44, -318], [(-44 + lH[0]) / 2 - 14, (-318 + lH[1]) / 2 + 10], lH)} />
          <path d={line([44, -318], [(44 + rH[0]) / 2 + 14, (-318 + rH[1]) / 2 + 10], rH)} />
        </g>
        <circle cx={lH[0]} cy={lH[1]} r={9} fill={DINK} /><circle cx={rH[0]} cy={rH[1]} r={9} fill={DINK} />
        {pose === 'cuffed' && <g fill="none" stroke="#9aa4b2" strokeWidth={5}><circle cx={-18} cy={-205} r={11} /><circle cx={18} cy={-205} r={11} /><path d="M-7,-205 h14" /></g>}
        {/* neck + head */}
        <path d="M0,-338 V-332" stroke={DINK} strokeWidth={6} />
        <ellipse cx={0} cy={hy} rx={86} ry={80} fill="#fbfaf6" stroke={DINK} strokeWidth={5} />
        {hairEl}
        <g stroke={DINK} strokeWidth={5} strokeLinecap="round">
          <path d={`M${-ex - 14},${browY + browT[mood] * 0.5} L${-ex + 14},${browY - browT[mood] * 0.5}`} />
          <path d={`M${ex - 14},${browY - browT[mood] * 0.5} L${ex + 14},${browY + browT[mood] * 0.5}`} />
        </g>
        {eyes}
        {glasses && <g fill="none" stroke={DINK} strokeWidth={4}><circle cx={-ex} cy={ey} r={20} /><circle cx={ex} cy={ey} r={20} /><path d={`M${-ex + 20},${ey} h${2 * ex - 40}`} /></g>}
        <g stroke={DINK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">{mouth}</g>
        {mustache && <path d={`M-30,${mouthY - 12} q14,-14 30,-2 q16,-12 30,2 q-14,10 -30,2 q-16,8 -30,-2 z`} fill="#3a2a20" stroke={DINK} strokeWidth={3} />}
        {(mood === 'sweat' || mood === 'worried') && <path d={`M80,${hy - 52} q12,20 0,30 q-12,-10 0,-30`} fill="#8fd3ff" stroke={DINK} strokeWidth={3} />}
        {mood === 'angry' && <path d={`M62,${hy - 86} l10,-12 m4,16 l14,-6 m-8,18 l14,4`} stroke="#d63a3a" strokeWidth={5} strokeLinecap="round" />}
      </g>
    </g>
  );
};

/* ---------- projection: put a doodle at a 3D point ---------- */
export type Cam = {pos: V3; look: V3; fov: number};
const W = 1080, H = 1920;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Screen position (px) and pixels-per-metre of a world point, for the same camera as CameraRig. */
export const project = (cam: Cam, p: V3) => {
  const f = norm(sub(cam.look, cam.pos)); const r = norm(cross(f, [0, 1, 0])); const u = cross(r, f);
  const d = sub(p, cam.pos); const z = Math.max(0.05, dot(d, f));
  const k = Math.tan((cam.fov * Math.PI) / 360);
  const sx = W / 2 + (dot(d, r) / (z * k * (W / H))) * (W / 2);
  const sy = H / 2 - (dot(d, u) / (z * k)) * (H / 2);
  return {x: sx, y: sy, ppm: H / (2 * z * k), z};
};

export type Actor = Omit<DoodleProps, 'x' | 'y' | 's' | 't'> & {p: V3; h?: number; show?: boolean};

/** Draws actors over the 3D layer, far ones first. `h` = height in metres (default 1.7). */
export const Actors: React.FC<{cam: Cam; t: number; actors: Actor[]}> = ({cam, t, actors}) => {
  const list = actors.filter((a) => a.show !== false).map((a) => ({a, pr: project(cam, a.p)})).filter(({pr}) => pr.z > 0.3).sort((m, n) => n.pr.z - m.pr.z);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      {list.map(({a, pr}, i) => {
        const {p, h = 1.7, show, ...rest} = a;
        return <Doodle key={i} {...rest} x={pr.x} y={pr.y} s={(h * pr.ppm) / 520} t={t} />;
      })}
    </svg>
  );
};
