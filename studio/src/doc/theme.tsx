import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/CourierPrime';

/* House type: Courier Prime Bold, red + white, dotted (halftone) fill. Change C / MONO here to restyle everything. */
export const MONO = loadFont('normal', {weights: ['400', '700'], subsets: ['latin']}).fontFamily;
export const C = {red: '#D8262E', redDeep: '#8E1218', white: '#EEEAE3', bone: '#CFC8BC', ink: '#08090B', steel: '#20242A', line: 'rgba(238,234,227,0.22)'};

export const cl = (x: number) => Math.max(0, Math.min(1, x));
export const eo = (x: number) => 1 - Math.pow(1 - cl(x), 3);
export const eio = (x: number) => {
  const t = cl(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** seconds since the shot started (shots get t0 = absolute start, in seconds) */
export const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};

/** dotted fill: the halftone texture carried into the letters themselves */
export const dotted = (color: string): React.CSSProperties => ({
  color: 'transparent',
  backgroundImage: `radial-gradient(circle at 50% 50%, ${color} 0 58%, ${color}C2 66%, ${color}C2 100%)`,
  backgroundSize: '4px 4px',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  filter: `drop-shadow(0 0 1px rgba(0,0,0,0.9)) drop-shadow(0 2px 10px rgba(0,0,0,0.65))`,
});

export type Line = {s: string; at: number; red?: boolean; big?: boolean; out?: number};

/** One subtle text line: types on at a calm pace, holds, leaves before the narration moves on. */
export const TypeLine: React.FC<{l: Line; t: number; size?: number; align?: 'left' | 'right' | 'center'; cps?: number}> = ({l, t, size, align = 'left', cps = 26}) => {
  const fs = size ?? (l.big ? 64 : 34);
  const local = t - l.at;
  if (local < 0) return null;
  const n = Math.min(l.s.length, Math.floor(local * cps) + 1);
  const outA = l.out !== undefined ? cl((l.out - t) / 0.45) : 1;
  const blur = l.out !== undefined ? (1 - outA) * 6 : 0;
  const caret = n < l.s.length || (Math.floor(local * 2.2) % 2 === 0 && local < l.s.length / cps + 1.2);
  return (
    <div style={{fontFamily: MONO, fontWeight: 700, fontSize: fs, lineHeight: 1.18, letterSpacing: fs > 50 ? 1 : 2.2, textTransform: 'uppercase', textAlign: align, opacity: outA, filter: `blur(${blur}px)`, whiteSpace: 'pre'}}>
      <span style={dotted(l.red ? C.red : C.white)}>{l.s.slice(0, n)}</span>
      <span style={{color: l.red ? C.red : C.white, opacity: caret ? 0.85 : 0}}>▌</span>
    </div>
  );
};

/** stacked lines placed in negative space (never on a face) */
export const TextBlock: React.FC<{lines: Line[]; t: number; pos?: 'bl' | 'br' | 'tl' | 'tr' | 'c' | 'l' | 'r'; size?: number}> = ({lines, t, pos = 'bl', size}) => {
  const st: React.CSSProperties = {position: 'absolute', display: 'flex', flexDirection: 'column', gap: 8};
  const P: Record<string, React.CSSProperties> = {
    bl: {left: 110, bottom: 120},
    br: {right: 110, bottom: 120, alignItems: 'flex-end'},
    tl: {left: 110, top: 110},
    tr: {right: 110, top: 110, alignItems: 'flex-end'},
    c: {left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'center'},
    l: {left: 120, top: 0, bottom: 0, justifyContent: 'center'},
    r: {right: 120, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'flex-end'},
  };
  const align = pos === 'c' ? 'center' : pos.includes('r') ? 'right' : 'left';
  return (
    <div style={{...st, ...P[pos]}}>
      {lines.map((l, i) => (
        <TypeLine key={i} l={l} t={t} size={size} align={align as 'left'} />
      ))}
    </div>
  );
};

/** animated fine film grain */
export const Grain: React.FC<{amount?: number}> = ({amount = 0.09}) => {
  const f = useCurrentFrame();
  const k = Math.floor(f / 2);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: amount}}>
      <svg width="1920" height="1080">
        <filter id={`tg${k % 9}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={k % 89} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1920" height="1080" filter={`url(#tg${k % 9})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{k?: number}> = ({k = 0.75}) => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,${k}) 100%)`}} />
);

/** soft cold light drifting across the frame (bleach-bypass world) */
export const ColdHaze: React.FC<{s?: number}> = ({s = 0.1}) => {
  const t = useT();
  const x = 30 + Math.sin(t / 7) * 25;
  return <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity: s, background: `radial-gradient(ellipse 50% 70% at ${x}% 20%, rgba(190,205,220,0.7), rgba(0,0,0,0) 70%)`}} />;
};
