import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, MONO, cl, eo, eio, lerp, useT, dotted, TypeLine, Line, TextBlock} from './theme';
import {img, Base} from './kit';
import man from '../case/img.json';
import {BLOCKS} from '../case/disclaimer';

const M = man as Record<string, {w: number; h: number}>;
const label = (s: string, red = false, size = 24): React.ReactNode => (
  <span style={{fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 2.5, textTransform: 'uppercase', whiteSpace: 'nowrap', ...dotted(red ? C.red : C.white)}}>{s}</span>
);
const fi = (T: number, at: number, dur = 0.6) => eo((T - at) / dur);
type Key = {t: number; x: number; y: number; z: number};
const cam = (keys: Key[], T: number) => {
  if (T <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (T <= b.t) {
      const e = eio((T - a.t) / (b.t - a.t));
      return {t: T, x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e)};
    }
  }
  return keys[keys.length - 1];
};

/* ================================================================ HOUSE CROSS-SECTION (architectural line drawing) */
/** room labels: [upstairs-left, upstairs-right, downstairs, downstairs-right] */
export const House: React.FC<Base & {keys: Key[]; bed?: number; bath?: number; below?: number; rules?: {s: string; at: number}[]; family?: number; rooms?: string[]}> = ({T0, d, keys, bed, bath, below, rules = [], family, rooms = ['SECOND-FLOOR BEDROOM', 'BATHROOM', 'LIVING AREA', 'BACK ROOM']}) => {
  const t = useT();
  const T = T0 + t;
  const k = cam(keys, T);
  const L = 520, R = 1400, G = 860, F1 = 560, F2 = 270, RIDGE = 90;
  const bedA = bed !== undefined ? fi(T, bed, 1.0) : 0;
  const bathA = bath !== undefined ? fi(T, bath, 0.8) : 0;
  const famA = family !== undefined ? fi(T, family, 0.8) : 0;
  const pulse = 0.75 + 0.25 * Math.sin(T * 2.2);
  const wall = 'rgba(238,234,227,0.85)';
  const thin = 'rgba(238,234,227,0.35)';
  return (
    <AbsoluteFill style={{background: '#07090C', overflow: 'hidden'}}>
      <svg width={1920} height={1080} style={{position: 'absolute', transformOrigin: '0 0', transform: `translate(960px,540px) scale(${k.z}) translate(${-k.x}px,${-k.y}px)`}}>
        <defs>
          <pattern id="hgrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40,0L0,0L0,40" stroke="rgba(238,234,227,0.05)" fill="none" /></pattern>
          <pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="rgba(238,234,227,0.22)" strokeWidth="2" /></pattern>
          <radialGradient id="bedglow"><stop offset="0" stopColor="rgba(216,38,46,0.55)" /><stop offset="1" stopColor="rgba(216,38,46,0)" /></radialGradient>
        </defs>
        <rect x={-2000} y={-2000} width={6000} height={6000} fill="url(#hgrid)" />
        <rect x={0} y={G} width={1920} height={30} fill="url(#hatch)" />
        <line x1={0} y1={G} x2={1920} y2={G} stroke={wall} strokeWidth={3} />
        {/* bedroom glow */}
        <rect x={L + 10} y={F2 + 10} width={420} height={F1 - F2 - 20} fill="url(#bedglow)" opacity={bedA * pulse} />
        <rect x={L + 8} y={F2 + 8} width={424} height={F1 - F2 - 16} fill="none" stroke={C.red} strokeWidth={3} opacity={bedA} />
        {/* bathroom (off-limits) */}
        <rect x={R - 250} y={F2 + 8} width={242} height={F1 - F2 - 16} fill="rgba(216,38,46,0.06)" stroke={C.red} strokeWidth={2.5} strokeDasharray="12 8" opacity={bathA} />
        {/* downstairs family */}
        <rect x={L + 8} y={F1 + 18} width={R - L - 16} height={G - F1 - 26} fill={`rgba(238,234,227,${0.05 * famA})`} />
        {/* structure */}
        <path d={`M${L - 40},${F2} L${(L + R) / 2},${RIDGE} L${R + 40},${F2}`} stroke={wall} strokeWidth={4} fill="none" />
        <rect x={L} y={F2} width={R - L} height={G - F2} fill="none" stroke={wall} strokeWidth={5} />
        <rect x={L} y={F1} width={R - L} height={14} fill="url(#hatch)" stroke={wall} strokeWidth={2} />
        <line x1={L + 440} y1={F2} x2={L + 440} y2={F1} stroke={wall} strokeWidth={4} />
        <line x1={R - 250} y1={F2} x2={R - 250} y2={F1} stroke={wall} strokeWidth={4} />
        <line x1={(L + R) / 2 + 120} y1={F1 + 14} x2={(L + R) / 2 + 120} y2={G} stroke={wall} strokeWidth={4} />
        {/* stairs */}
        {Array.from({length: 9}, (_, i) => (
          <path key={i} d={`M${L + 470 + i * 26},${G - i * 32} l0,-32 l26,0`} stroke={thin} strokeWidth={2} fill="none" />
        ))}
        {/* doors & windows */}
        <rect x={L + 120} y={F2 + 70} width={110} height={120} fill="none" stroke={thin} strokeWidth={2} />
        <line x1={L + 175} y1={F2 + 70} x2={L + 175} y2={F2 + 190} stroke={thin} strokeWidth={1.5} />
        <rect x={R - 180} y={F2 + 70} width={90} height={100} fill="none" stroke={thin} strokeWidth={2} />
        <rect x={L + 120} y={F1 + 80} width={120} height={130} fill="none" stroke={thin} strokeWidth={2} />
        <rect x={R - 140} y={F1 + 110} width={70} height={G - F1 - 110} fill="none" stroke={thin} strokeWidth={2} />
        {/* the bucket (illustrative mark) & the bed */}
        <rect x={L + 250} y={F1 - 60} width={150} height={46} fill="none" stroke={bedA ? C.white : thin} strokeWidth={2} opacity={0.8} />
        {/* sound through the floor */}
        {below !== undefined
          ? [0, 1, 2].map((i) => {
              const ph = ((T - below) * 0.6 + i / 3) % 1;
              return T > below ? <path key={i} d={`M${L + 140},${F1 - 4 - ph * 120} q110,-24 220,0`} stroke={C.white} strokeWidth={2} fill="none" opacity={(1 - ph) * 0.6 * fi(T, below, 1)} /> : null;
            })
          : null}
      </svg>
      {/* labels in screen space, kept small */}
      {(() => {
        const S = (x: number, y: number) => [960 + (x - k.x) * k.z, 540 + (y - k.y) * k.z];
        const tag = (x: number, y: number, s: string, red: boolean, a: number) => {
          const [sx, sy] = S(x, y);
          return <div style={{position: 'absolute', left: sx, top: sy, opacity: a, transform: 'translate(-50%,-50%)'}}>{label(s, red, 20)}</div>;
        };
        return (
          <>
            {tag(L + 220, F2 + 230, rooms[0], true, Math.max(0.35, bedA))}
            {tag(R - 125, F2 + 230, rooms[1], bathA > 0, 0.35 + 0.65 * bathA)}
            {tag((L + R) / 2 - 120, F1 + 150, rooms[2], false, 0.35 + 0.65 * famA)}
            {tag(R - 230, F1 + 260, rooms[3], false, 0.35 + 0.65 * famA)}
          </>
        );
      })()}
      <div style={{position: 'absolute', right: 80, bottom: 60, opacity: 0.5}}>{label('ILLUSTRATION · LAYOUT SIMPLIFIED', false, 14)}</div>
      <div style={{position: 'absolute', left: 110, top: 120, display: 'flex', flexDirection: 'column', gap: 12}}>
        {rules.map((r, i) => (
          <TypeLine key={i} l={{s: r.s, at: r.at, red: i === rules.length - 1}} t={T} size={28} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ TALLY WALL (days counted) */
export const Tally: React.FC<Base & {days: number; lines?: Line[]}> = ({T0, d, days, lines = []}) => {
  const t = useT();
  const T = T0 + t;
  const p = eio(cl((t - 0.4) / (d - 1.2)));
  const groups = 32;
  const shown = p * groups * 5;
  const n = Math.round(lerp(1, days, p));
  return (
    <AbsoluteFill style={{background: '#0B0C0D', overflow: 'hidden'}}>
      <svg width={1920} height={1080} style={{position: 'absolute', transform: `scale(${lerp(1.02, 1.1, p)})`}}>
        <filter id="plaster"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves={4} seed={4} /><feColorMatrix values="0 0 0 0 0.16  0 0 0 0 0.16  0 0 0 0 0.17  0 0 0 0.9 0" /></filter>
        <rect width={1920} height={1080} filter="url(#plaster)" />
        <filter id="pencil"><feTurbulence baseFrequency="0.8" numOctaves={1} seed={2} /><feDisplacementMap in="SourceGraphic" scale={4} /></filter>
        <g filter="url(#pencil)" stroke="rgba(230,226,218,0.8)" strokeWidth={5} strokeLinecap="round">
          {Array.from({length: groups}, (_, g) => {
            const gx = 260 + (g % 8) * 180, gy = 230 + Math.floor(g / 8) * 170;
            return Array.from({length: 5}, (_, j) => {
              const idx = g * 5 + j;
              const a = cl(shown - idx);
              if (a <= 0) return null;
              if (j < 4) return <line key={idx} x1={gx + j * 26} y1={gy} x2={gx + j * 26 + 3} y2={gy + 110 * a} />;
              return <line key={idx} x1={gx - 14} y1={gy + 90} x2={gx - 14 + 132 * a} y2={gy + 90 - 70 * a} stroke={C.red} />;
            });
          })}
        </g>
      </svg>
      <div style={{position: 'absolute', right: 110, bottom: 110, textAlign: 'right'}}>
        <div>{label('DAY ' + n.toLocaleString('en-US'), true, 40)}</div>
      </div>
      <TextBlock lines={lines} t={T} pos="bl" />
    </AbsoluteFill>
  );
};

/* ================================================================ NAME CHANGE */
export const Rename: React.FC<Base & {photo: string; from: string; to: string; strike: number; type2: number}> = ({T0, d, photo, from, to, strike, type2}) => {
  const t = useT();
  const T = T0 + t;
  const a = eo(t / 0.9);
  const sA = eio((T - strike) / 0.7);
  const m = M[photo];
  const ph = 380, pw = (ph * m.w) / m.h;
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, #1A1D22, ${C.ink} 72%)`}}>
      <div style={{position: 'absolute', left: 960, top: 540, width: 1180, height: 560, transform: `translate(-50%,-50%) scale(${lerp(0.98, 1.03, cl(t / d))})`, opacity: a, background: 'linear-gradient(160deg, #1E2228, #121418)', border: '1px solid rgba(238,234,227,0.18)', boxShadow: '0 50px 120px rgba(0,0,0,0.8)'}}>
        <div style={{position: 'absolute', left: 60, top: 60, width: pw, height: ph, overflow: 'hidden', outline: '1px solid rgba(238,234,227,0.3)', outlineOffset: 6}}>
          <Img src={img(photo)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(0.5)'}} />
        </div>
        <div style={{position: 'absolute', left: 120 + pw, top: 70, right: 50}}>
          <div style={{fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: C.bone, opacity: 0.7}}>NAME</div>
          <div style={{position: 'relative', display: 'inline-block', marginTop: 8}}>
            <TypeLine l={{s: from, at: T0 + 0.5}} t={T} size={44} />
            <div style={{position: 'absolute', left: 0, top: '52%', height: 5, width: `${sA * 100}%`, background: C.red}} />
          </div>
          <div style={{marginTop: 60, fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: C.bone, opacity: fi(T, type2 - 0.4)}}>NEW NAME</div>
          <div style={{marginTop: 8}}>
            <TypeLine l={{s: to, at: type2, red: true}} t={T} size={44} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ CRIME BOARD (people & threads) */
type Card = {id: string; x: number; y: number; name: string; role: string; photo?: string; at: number};
export const Board: React.FC<Base & {keys: Key[]; cards: Card[]; links: {a: string; b: string; s: string; at: number}[]; redId?: string}> = ({T0, d, keys, cards, links, redId}) => {
  const t = useT();
  const T = T0 + t;
  const k = cam(keys, T);
  const pos = (id: string) => cards.find((c) => c.id === id)!;
  return (
    <AbsoluteFill style={{background: '#0A0B0D', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 3200, height: 2000, transformOrigin: '0 0', transform: `translate(960px,540px) scale(${k.z}) translate(${-k.x}px,${-k.y}px)`}}>
        <svg width={3200} height={2000} style={{position: 'absolute'}}>
          <filter id="felt"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={8} /><feColorMatrix values="0 0 0 0 0.09  0 0 0 0 0.09  0 0 0 0 0.1  0 0 0 0.6 0" /></filter>
          <rect width={3200} height={2000} filter="url(#felt)" />
          {links.map((l, i) => {
            const A = pos(l.a), B = pos(l.b);
            const e = eio((T - l.at) / 1.0);
            const x2 = lerp(A.x, B.x, e), y2 = lerp(A.y, B.y, e);
            return <line key={i} x1={A.x} y1={A.y} x2={x2} y2={y2} stroke={C.red} strokeWidth={3} opacity={e > 0 ? 0.9 : 0} />;
          })}
        </svg>
        {links.map((l, i) => {
          const A = pos(l.a), B = pos(l.b);
          return (
            <div key={'ll' + i} style={{position: 'absolute', left: (A.x + B.x) / 2, top: (A.y + B.y) / 2, transform: 'translate(-50%,-50%)', background: '#0A0B0D', padding: '6px 12px', opacity: fi(T, l.at + 0.8)}}>
              {label(l.s, false, 18)}
            </div>
          );
        })}
        {cards.map((c) => {
          const a = fi(T, c.at, 0.7);
          return (
            <div key={c.id} style={{position: 'absolute', left: c.x - 150, top: c.y - 190, width: 300, opacity: a, transform: `translateY(${(1 - a) * 20}px)`, background: '#16181C', padding: 14, border: '1px solid rgba(238,234,227,0.2)', boxShadow: '0 20px 50px rgba(0,0,0,0.7)'}}>
              <div style={{width: 272, height: 250, overflow: 'hidden', background: '#0D0E10', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                {c.photo ? <Img src={img(c.photo)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 25%', filter: 'grayscale(0.6) contrast(1.1)'}} /> : <span style={{fontFamily: MONO, fontSize: 16, letterSpacing: 3, color: 'rgba(238,234,227,0.35)'}}>NO PHOTO</span>}
              </div>
              <div style={{marginTop: 12}}>{label(c.name, c.id === redId, 22)}</div>
              <div style={{fontFamily: MONO, fontSize: 16, letterSpacing: 2, color: C.bone, opacity: 0.75, marginTop: 4}}>{c.role}</div>
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.85) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ================================================================ CHARGES PANEL */
export const Charges: React.FC<Base & {head: string; rows: {s: string; at: number; x?: boolean; red?: boolean}[]}> = ({T0, d, head, rows}) => {
  const t = useT();
  const T = T0 + t;
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 30% 30%, #1B1E23, ${C.ink} 70%)`}}>
      <div style={{position: 'absolute', left: 230, top: 170, right: 230, transform: `scale(${lerp(0.99, 1.03, cl(t / d))})`, transformOrigin: '30% 30%'}}>
        <div style={{opacity: fi(T, T0 + 0.2)}}>{label(head, true, 24)}</div>
        <div style={{height: 2, background: C.red, width: `${eio(t / 1.2) * 100}%`, margin: '18px 0 30px'}} />
        {rows.map((r, i) => {
          const sA = r.x ? eio((T - r.at - 1.2) / 0.6) : 0;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 28, padding: '18px 0', borderBottom: `1px solid ${C.line}`, opacity: fi(T, r.at, 0.5)}}>
              <div style={{fontFamily: MONO, fontSize: 20, color: C.bone, opacity: 0.6, width: 60}}>{String(i + 1).padStart(2, '0')}</div>
              <div style={{position: 'relative'}}>
                <TypeLine l={{s: r.s, at: r.at, red: r.red}} t={T} size={36} />
                {r.x ? <div style={{position: 'absolute', left: 0, top: '50%', height: 4, width: `${sA * 100}%`, background: C.red}} /> : null}
              </div>
              {r.x ? <div style={{marginLeft: 'auto', opacity: sA}}>{label('NOT CHARGED', true, 22)}</div> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ SENTENCE RANGE BARS */
export const Bars: React.FC<Base & {bars: {s: string; lo: number; hi: number; at: number; red?: boolean; note: string}[]; max: number}> = ({T0, d, bars, max}) => {
  const t = useT();
  const T = T0 + t;
  const X0 = 560, X1 = 1700, Y0 = 330;
  const x = (m: number) => X0 + ((X1 - X0) * m) / max;
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, #17191E, ${C.ink} 75%)`}}>
      <div style={{position: 'absolute', left: 110, top: 120}}>{label('TIME, IN YEARS', true, 22)}</div>
      {Array.from({length: max / 12 + 1}, (_, i) => i * 12).map((m) => (
        <div key={m} style={{position: 'absolute', left: x(m), top: 250, bottom: 220, width: 1, background: m % 60 === 0 ? 'rgba(238,234,227,0.2)' : 'rgba(238,234,227,0.06)'}}>
          {m % 36 === 0 || m === 60 || m === 180 ? <div style={{position: 'absolute', top: -34, transform: 'translateX(-50%)', fontFamily: MONO, fontSize: 18, color: C.bone, opacity: 0.6}}>{m / 12}</div> : null}
        </div>
      ))}
      {bars.map((b, i) => {
        const e = eio((T - b.at) / 1.3);
        const y = Y0 + i * 170;
        return (
          <div key={i} style={{opacity: fi(T, b.at - 0.1, 0.4)}}>
            <div style={{position: 'absolute', left: 110, top: y + 8, width: 420}}>{label(b.s, false, 22)}</div>
            <div style={{position: 'absolute', left: x(0), top: y, height: 56, width: (x(b.lo) - x(0)) * e, background: b.red ? 'rgba(216,38,46,0.9)' : 'rgba(238,234,227,0.85)'}} />
            {b.hi > b.lo ? <div style={{position: 'absolute', left: x(b.lo), top: y, height: 56, width: (x(b.hi) - x(b.lo)) * eio((T - b.at - 0.9) / 1.3), background: b.red ? 'repeating-linear-gradient(135deg, rgba(216,38,46,0.55) 0 10px, rgba(216,38,46,0.25) 10px 20px)' : 'rgba(238,234,227,0.3)'}} /> : null}
            <div style={{position: 'absolute', left: x(b.hi) + 24, top: y + 12, opacity: fi(T, b.at + 1.4)}}>{label(b.note, !!b.red, 22)}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ================================================================ TITLE / CTA / NEXT / DISCLAIMER / END */
export const Title: React.FC<Base & {bg: string; a: number; b: number; kicker?: string; name: string; channel?: string}> = ({T0, d, bg, a, b, kicker = 'THE TRUE CRIME STORY OF', name, channel = 'YOUR CHANNEL'}) => {
  const t = useT();
  const T = T0 + t;
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Img src={staticFile(`case/img/${bg}_bg.jpg`)} style={{position: 'absolute', width: 1920, height: 1080, transform: `scale(${lerp(1.06, 1.12, cl(t / d))})`, transformOrigin: '72% 40%', filter: 'brightness(0.55) saturate(0.4)'}} />
      <Img src={staticFile(`case/img/${bg}_fg.png`)} style={{position: 'absolute', width: 1920, height: 1080, transform: `translate(${lerp(30, -10, cl(t / d))}px,0) scale(${lerp(1.08, 1.2, cl(t / d))})`, transformOrigin: '72% 50%', filter: 'brightness(0.8) saturate(0.5)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(5,6,8,0.95) 0%, rgba(5,6,8,0.7) 40%, rgba(5,6,8,0) 62%)'}} />
      <div style={{position: 'absolute', left: 140, top: 390}}>
        <TypeLine l={{s: kicker, at: a - 0.2}} t={T} size={26} />
        <div style={{height: 10}} />
        <TypeLine l={{s: name, at: a + 0.4}} t={T} size={104} cps={14} />
        <div style={{height: 34}} />
        <TypeLine l={{s: channel, at: b, red: true}} t={T} size={34} />
      </div>
    </AbsoluteFill>
  );
};

export const CTA: React.FC<Base & {lines: Line[]}> = ({T0, d, lines}) => {
  const t = useT();
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <TextBlock lines={lines} t={T0 + t} pos="c" />
    </AbsoluteFill>
  );
};

export const Next: React.FC<Base & {show: number; photo: string; kicker?: string; name: string; blurb?: string}> = ({T0, d, show: at, photo, kicker = 'THE CASE OF', name, blurb = ''}) => {
  const t = useT();
  const T = T0 + t;
  const a = fi(T, at, 1.0);
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 40% 50%, #17191D, ${C.ink} 70%)`}}>
      <div style={{position: 'absolute', left: 140, top: 150, opacity: a}}>{label('WATCH NEXT', true, 24)}</div>
      <div style={{position: 'absolute', left: 140, top: 230, width: 960, height: 540, overflow: 'hidden', opacity: a, outline: '1px solid rgba(238,234,227,0.3)', outlineOffset: 8, boxShadow: '0 40px 100px rgba(0,0,0,0.8)'}}>
        <Img src={img(photo)} style={{width: 960, height: 540, objectFit: 'cover', transform: `scale(${lerp(1.02, 1.1, cl(t / d))})`, filter: 'saturate(0.5)'}} />
      </div>
      <div style={{position: 'absolute', left: 1180, top: 330, width: 620}}>
        <TypeLine l={{s: kicker, at: at + 0.6}} t={T} size={30} />
        <div style={{height: 8}} />
        <TypeLine l={{s: name, at: at + 1.2, red: true}} t={T} size={58} />
        <div style={{height: 30}} />
        <div style={{opacity: fi(T, at + 2.2), fontFamily: MONO, fontSize: 22, lineHeight: 1.5, color: C.bone}}>{blurb}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Disclaimer: wording lives in case/disclaimer.ts ({r:...} = red keyword, {y:...} = white keyword); a scan bar reveals it */
export const Disclaimer: React.FC<{d: number}> = ({d}) => {
  const t = useT();
  const scan = eio(t / 1.3);
  const out = cl((d - t) / 0.6);
  const part = (s: string, i: number) => {
    const m = s.match(/^\{([yr]):(.+)\}$/);
    if (!m) return <span key={i} style={{color: 'rgba(238,234,227,0.72)'}}>{s}</span>;
    return <span key={i} style={{...dotted(m[1] === 'r' ? C.red : C.white)}}>{m[2]}</span>;
  };
  return (
    <AbsoluteFill style={{background: '#050506', justifyContent: 'center', alignItems: 'center', opacity: out}}>
      <div style={{width: 1500, fontFamily: MONO, fontWeight: 700, fontSize: 25, lineHeight: 1.6, textAlign: 'center', letterSpacing: 0.5, WebkitMaskImage: `linear-gradient(180deg, #000 ${scan * 100}%, transparent ${scan * 100 + 6}%)`, maskImage: `linear-gradient(180deg, #000 ${scan * 100}%, transparent ${scan * 100 + 6}%)`}}>
        {BLOCKS.map((b, i) => (
          <div key={i} style={{marginBottom: 30}}>
            {b.map((ln, j) => (
              <div key={j}>{ln.split(/(\{[yr]:[^}]+\})/g).filter(Boolean).map(part)}</div>
            ))}
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: `${scan * 100}%`, height: 2, background: 'linear-gradient(90deg, rgba(216,38,46,0), rgba(216,38,46,0.9), rgba(216,38,46,0))', opacity: scan < 1 ? 1 : 0}} />
    </AbsoluteFill>
  );
};
