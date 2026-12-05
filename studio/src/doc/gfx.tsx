import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, MONO, cl, eo, eio, lerp, useT, dotted, TypeLine, Line, TextBlock} from './theme';
import {img, Base} from './kit';
import mk from '../case/map.json';
import man from '../case/img.json';

const M = man as Record<string, {w: number; h: number}>;
type Key = {t: number; [k: string]: number};
/** interpolate camera keys (absolute times) with ease-in-out */
const keyAt = (keys: Key[], T: number, f: string) => {
  if (T <= keys[0].t) return keys[0][f];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (T <= b.t) return lerp(a[f], b[f], eio((T - a.t) / (b.t - a.t)));
  }
  return keys[keys.length - 1][f];
};
const label = (s: string, red = false, size = 24): React.ReactNode => (
  <span style={{fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 2.5, textTransform: 'uppercase', whiteSpace: 'nowrap', ...dotted(red ? C.red : C.white)}}>{s}</span>
);
const fadeIn = (T: number, at: number, dur = 0.6) => eo((T - at) / dur);

/* ================================================================ 3D RELIEF MAP */
type MK = {w: number; h: number; mpp: number; water: string[]; rivers: string[]; major: string[]; primary: string[]; minor: string[]; pts: Record<string, [number, number]>; credit?: string};
const MKD = mk as unknown as MK;
/** 3D tilted relief map. `center` = point key in map.json for the radius ring; ringMeters/ringLabel set its size and text. */
export const MapT: React.FC<Base & {keys: Key[]; labels?: {k: string; s: string; at: number; red?: boolean}[]; ring?: number; center?: string; ringMeters?: number; ringLabel?: string; credit?: string; lines?: Line[]; pos?: string}> = ({T0, d, keys, labels = [], ring, center = 'town', ringMeters = 3218.7, ringLabel = '2 MILES', credit = MKD.credit ?? 'TERRAIN: USGS 3DEP · ROADS: © OPENSTREETMAP', lines = [], pos = 'bl'}) => {
  const T = T0 + useT();
  const cx = keyAt(keys, T, 'cx'), cy = keyAt(keys, T, 'cy'), z = keyAt(keys, T, 'z'), tilt = keyAt(keys, T, 'tilt');
  const sw = (px: number) => px / z;
  const mc = MKD.pts[center] ?? [MKD.w / 2, MKD.h / 2];
  const R = ringMeters / MKD.mpp;
  const ringP = ring !== undefined ? eio((T - ring) / 1.6) : 0;
  return (
    <AbsoluteFill style={{background: '#050608', overflow: 'hidden', perspective: 1700, perspectiveOrigin: '50% 30%'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: MKD.w, height: MKD.h, transformOrigin: '0 0', transform: `translate(960px, 560px) rotateX(${tilt}deg) scale(${z}) translate(${-cx}px, ${-cy}px)`}}>
        <Img src={staticFile('case/map/relief.jpg')} style={{position: 'absolute', width: MKD.w, height: MKD.h}} />
        <svg width={MKD.w} height={MKD.h} style={{position: 'absolute', left: 0, top: 0}}>
          <defs>
            <filter id="mglow"><feGaussianBlur stdDeviation={sw(3)} /></filter>
          </defs>
          {MKD.water.map((p, i) => <path key={'w' + i} d={p} fill="#06090D" stroke="rgba(200,215,230,0.55)" strokeWidth={sw(1.4)} />)}
          {MKD.rivers.map((p, i) => <path key={'r' + i} d={p} fill="none" stroke="rgba(200,215,230,0.35)" strokeWidth={sw(1.2)} />)}
          {z > 0.55 ? MKD.minor.map((p, i) => <path key={'n' + i} d={p} fill="none" stroke="rgba(238,234,227,0.16)" strokeWidth={sw(0.9)} />) : null}
          {MKD.primary.map((p, i) => <path key={'p' + i} d={p} fill="none" stroke="rgba(238,234,227,0.32)" strokeWidth={sw(1.3)} />)}
          {MKD.major.map((p, i) => <path key={'m' + i} d={p} fill="none" stroke="rgba(238,234,227,0.6)" strokeWidth={sw(2.2)} />)}
          {ring !== undefined ? (
            <g opacity={ringP}>
              <circle cx={mc[0]} cy={mc[1]} r={R * ringP} fill="rgba(216,38,46,0.10)" stroke={C.red} strokeWidth={sw(2.4)} strokeDasharray={`${sw(14)} ${sw(9)}`} />
              <line x1={mc[0]} y1={mc[1]} x2={mc[0] + R * ringP} y2={mc[1]} stroke={C.red} strokeWidth={sw(2)} />
              <circle cx={mc[0]} cy={mc[1]} r={sw(7)} fill={C.red} />
            </g>
          ) : null}
          {labels.map((l, i) => {
            const p = MKD.pts[l.k];
            const a = fadeIn(T, l.at);
            return <circle key={'lp' + i} cx={p[0]} cy={p[1]} r={sw(6 + 10 * (1 - a))} fill={l.red ? C.red : C.white} opacity={a} />;
          })}
        </svg>
        {labels.map((l, i) => {
          const p = MKD.pts[l.k];
          const a = fadeIn(T, l.at);
          return (
            <div key={'l' + i} style={{position: 'absolute', left: p[0], top: p[1], transform: `scale(${1 / z}) translate(22px, -50%)`, transformOrigin: '0 0', opacity: a}}>
              {label(l.s, l.red, 30)}
            </div>
          );
        })}
        {ring !== undefined ? (
          <div style={{position: 'absolute', left: mc[0] + R * 0.5, top: mc[1], transform: `scale(${1 / z}) translate(-50%, 14px)`, transformOrigin: '0 0', opacity: cl((T - ring - 1.2) / 0.6)}}>{label(ringLabel, true, 28)}</div>
        ) : null}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.85) 100%)'}} />
      <div style={{position: 'absolute', right: 70, bottom: 54, opacity: 0.55}}>{label(credit, false, 14)}</div>
      <TextBlock lines={lines} t={T} pos={pos as 'bl'} />
    </AbsoluteFill>
  );
};

/* ================================================================ 3D MILK CARTON */
/** `info` = lines printed beside the photo (blank string = spacer); `details` = lines under it. */
export const Carton: React.FC<Base & {photo: string; info?: string[]; details?: string[]; yaw0?: number; yaw1?: number}> = ({T0, d, photo, info = ['FIRST NAME', 'LAST NAME', '', 'DOB', '01-01-1980', '', 'MISSING', '01-01-1995'], details = ['HOMETOWN, ST', 'HAIR: - · EYES: -'], yaw0 = -32, yaw1 = 18}) => {
  const t = useT();
  const p = eio(cl(t / d));
  const yaw = lerp(yaw0, yaw1, p);
  const W = 430, H = 640, D = 430;
  const light = (deg: number) => 0.55 + 0.45 * Math.max(0, Math.cos(((yaw + deg) * Math.PI) / 180));
  const face = (tr: string, w: number, h: number, deg: number, child: React.ReactNode, bg = '#E9E4DA') => (
    <div style={{position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, background: bg, transform: tr, backfaceVisibility: 'hidden', overflow: 'hidden', filter: `brightness(${light(deg)})`}}>{child}</div>
  );
  const ph = M[photo];
  const front = (
    <div style={{position: 'absolute', inset: 0, padding: 26, fontFamily: MONO, color: '#1A1A1A'}}>
      <div style={{background: C.red, color: '#F4F0EA', fontWeight: 700, fontSize: 52, letterSpacing: 8, textAlign: 'center', padding: '8px 0'}}>MISSING</div>
      <div style={{display: 'flex', gap: 18, marginTop: 22}}>
        <div style={{width: 170, height: 170 * (ph.h / ph.w), maxHeight: 250, overflow: 'hidden', border: '3px solid #1A1A1A'}}>
          <Img src={img(photo)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.15)'}} />
        </div>
        <div style={{fontSize: 19, fontWeight: 700, lineHeight: 1.45}}>
          {info.map((s, i) => <div key={i} style={{minHeight: '1.45em'}}>{s}</div>)}
        </div>
      </div>
      <div style={{marginTop: 22, fontSize: 18, fontWeight: 700, lineHeight: 1.5}}>{details.map((s, i) => <div key={i}>{s}</div>)}</div>
      <div style={{position: 'absolute', bottom: 28, left: 26, right: 26, borderTop: '3px solid #1A1A1A', paddingTop: 10, fontSize: 21, fontWeight: 700, textAlign: 'center'}}>HAVE YOU SEEN ME?</div>
    </div>
  );
  const sidePanel = <div style={{position: 'absolute', left: 0, right: 0, top: 120, height: 26, background: C.red, opacity: 0.85}} />;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #23272D, #07080A 70%)', perspective: 1500}}>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: 'linear-gradient(180deg, #0E0F12, #050506)'}} />
      <div style={{position: 'absolute', left: 960, top: 600, transformStyle: 'preserve-3d', transform: `translateZ(${lerp(-120, 60, p)}px) rotateX(-9deg) rotateY(${yaw}deg)`}}>
        {face(`translateZ(${D / 2}px)`, W, H, 0, front)}
        {face(`rotateY(180deg) translateZ(${D / 2}px)`, W, H, 180, sidePanel)}
        {face(`rotateY(90deg) translateZ(${W / 2}px)`, D, H, 90, sidePanel, '#DCD6CB')}
        {face(`rotateY(-90deg) translateZ(${W / 2}px)`, D, H, -90, sidePanel, '#DCD6CB')}
        {/* gable roof */}
        {face(`translateY(${-H / 2 - 108}px) translateZ(${D / 4}px) rotateX(45deg)`, W, D * 0.707, 0, null, '#E2DDD2')}
        {face(`translateY(${-H / 2 - 108}px) translateZ(${-D / 4}px) rotateX(-45deg) rotateY(180deg)`, W, D * 0.707, 180, null, '#CFC9BD')}
        {face(`translateY(${-H / 2 - 236}px)`, W, 44, 0, null, '#D9D3C8')}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 70% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.8) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ================================================================ POSTER / DOCUMENT, camera across it (image key 'poster') */
export const Poster: React.FC<Base & {keys: Key[]; src?: string; marks?: {at: number; b: [number, number, number, number]}[]}> = ({T0, d, keys, src = 'poster', marks = []}) => {
  const T = T0 + useT();
  const pw = M[src].w, ph = M[src].h;
  const x = keyAt(keys, T, 'x') * pw, y = keyAt(keys, T, 'y') * ph, z = keyAt(keys, T, 'z');
  return (
    <AbsoluteFill style={{background: '#0B0C0E', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: pw, height: ph, transformOrigin: '0 0', transform: `translate(960px, 540px) scale(${z}) translate(${-x}px, ${-y}px)`, boxShadow: '0 40px 120px rgba(0,0,0,0.9)'}}>
        <Img src={img(src)} style={{width: pw, height: ph, filter: 'contrast(1.05)'}} />
        {marks.map((m, i) => {
          const e = eio((T - m.at) / 0.7);
          return <div key={i} style={{position: 'absolute', left: m.b[0] * pw, top: m.b[1] * ph, width: (m.b[2] - m.b[0]) * pw * e, height: (m.b[3] - m.b[1]) * ph, background: 'rgba(216,38,46,0.28)', mixBlendMode: 'multiply'}} />;
        })}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.8) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ================================================================ CRIMINAL PROFILE OVERLAY */
export const Profile: React.FC<Base & {src: string; box: [number, number, number, number]; rows: {k: string; v: string; at: number; red?: boolean}[]; side?: 'l' | 'r'}> = ({T0, d, src, box, rows, side = 'r'}) => {
  const t = useT();
  const T = T0 + t;
  const s = lerp(1.04, 1.12, eio(cl(t / d)));
  const scan = ((t * 0.35) % 1.3) - 0.15;
  const bx = box.map((v, i) => (i % 2 === 0 ? v * 1920 : v * 1080));
  const tick = 34;
  const corner = (x: number, y: number, sx: number, sy: number) => <path d={`M${x},${y + sy * tick}L${x},${y}L${x + sx * tick},${y}`} stroke={C.red} strokeWidth={3} fill="none" />;
  const a = eo((t - 0.3) / 0.8);
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Img src={img(src)} style={{position: 'absolute', width: 1920, height: 1080, transform: `scale(${s})`, transformOrigin: `${((box[0] + box[2]) / 2) * 100}% ${((box[1] + box[3]) / 2) * 100}%`, filter: 'grayscale(0.6) contrast(1.15)'}} />
      <AbsoluteFill style={{background: side === 'r' ? 'linear-gradient(270deg, rgba(5,6,8,0.92) 0%, rgba(5,6,8,0.75) 34%, rgba(5,6,8,0) 60%)' : 'linear-gradient(90deg, rgba(5,6,8,0.92) 0%, rgba(5,6,8,0.75) 34%, rgba(5,6,8,0) 60%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: scan * 1080, height: 2, background: 'linear-gradient(90deg, rgba(216,38,46,0), rgba(216,38,46,0.5), rgba(216,38,46,0))', opacity: 0.6}} />
      <svg width={1920} height={1080} style={{position: 'absolute', opacity: a}}>
        <g transform={`translate(${(bx[0] + bx[2]) / 2},${(bx[1] + bx[3]) / 2}) scale(${s}) translate(${-(bx[0] + bx[2]) / 2},${-(bx[1] + bx[3]) / 2})`}>
          {corner(bx[0], bx[1], 1, 1)}
          {corner(bx[2], bx[1], -1, 1)}
          {corner(bx[0], bx[3], 1, -1)}
          {corner(bx[2], bx[3], -1, -1)}
        </g>
      </svg>
      <div style={{position: 'absolute', top: 250, [side === 'r' ? 'right' : 'left']: 120, width: 640}}>
        <div style={{opacity: a, marginBottom: 26}}>{label('SUBJECT PROFILE', true, 22)}</div>
        {rows.map((r, i) => (
          <div key={i} style={{borderTop: `1px solid ${C.line}`, padding: '14px 0', opacity: fadeIn(T, r.at, 0.4)}}>
            <div style={{fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: C.bone, opacity: 0.75}}>{r.k}</div>
            <TypeLine l={{s: r.v, at: r.at + 0.15, red: r.red}} t={T} size={32} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ VOX: GROOMING STAGES */
const GLYPH: Record<string, string> = {
  eye: 'M-26,0 Q0,-22 26,0 Q0,22 -26,0 Z M-7,0 A7,7 0 1,0 7,0 A7,7 0 1,0 -7,0',
  ear: 'M-10,22 Q-16,6 -8,-10 Q0,-26 14,-14 Q22,-4 10,8 Q4,14 6,22',
  link: 'M-24,0 L-6,0 M6,0 L24,0 M-6,-9 A9,9 0 0,0 -6,9 M6,-9 A9,9 0 0,1 6,9',
  split: 'M0,-22 L0,22 M-22,-12 L-8,-12 M8,12 L22,12',
  lock: 'M-16,-2 L16,-2 L16,22 L-16,22 Z M-10,-2 L-10,-12 A10,10 0 0,1 10,-12 L10,-2',
};
export const Grooming: React.FC<Base & {nodes: {s: string; g: string; at: number}[]; title?: string; lines?: Line[]}> = ({T0, d, nodes, title = 'HOW IT HAPPENED', lines = []}) => {
  const t = useT();
  const T = T0 + t;
  const n = nodes.length;
  const X = (i: number) => 300 + (i * 1320) / (n - 1);
  const Y = (i: number) => 560 + Math.sin((i / (n - 1)) * Math.PI) * -70;
  const lit = nodes.filter((nd) => T >= nd.at).length;
  const prog = n > 1 ? cl(nodes.reduce((acc, nd, i) => (T >= nd.at ? Math.max(0, i - 1 + cl((T - nd.at) / 0.9)) : acc), 0) / (n - 1)) : 0;
  const pathD = nodes.map((_, i) => `${i ? 'L' : 'M'}${X(i)},${Y(i)}`).join('');
  const camS = lerp(1.0, 1.05, eio(cl(t / d)));
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, #15181D, ${C.ink} 75%)`, transform: `scale(${camS})`}}>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        <path d={pathD} stroke="rgba(238,234,227,0.14)" strokeWidth={3} fill="none" strokeDasharray="10 10" />
        <path d={pathD} stroke={C.red} strokeWidth={3} fill="none" pathLength={1} strokeDasharray={`${prog} 1`} />
        {nodes.map((nd, i) => {
          const on = cl((T - nd.at) / 0.6);
          return (
            <g key={i} transform={`translate(${X(i)},${Y(i)})`} opacity={0.25 + 0.75 * on}>
              <circle r={62} fill="#0C0E11" stroke={on > 0 ? C.red : 'rgba(238,234,227,0.3)'} strokeWidth={2.5} />
              <circle r={62 + 26 * (1 - on)} fill="none" stroke={C.red} strokeWidth={1.5} opacity={on > 0 && on < 1 ? 1 - on : 0} />
              <path d={GLYPH[nd.g]} stroke={on > 0 ? C.white : 'rgba(238,234,227,0.5)'} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>
      {nodes.map((nd, i) => (
        <div key={i} style={{position: 'absolute', left: X(i), top: Y(i) + 92, transform: 'translateX(-50%)', opacity: 0.25 + 0.75 * cl((T - nd.at) / 0.6)}}>{label(nd.s, i === lit - 1, 24)}</div>
      ))}
      <div style={{position: 'absolute', left: 110, top: 100}}>{label(title, true, 24)}</div>
      <TextBlock lines={lines} t={T} pos="bl" />
    </AbsoluteFill>
  );
};

/* ================================================================ VOX: PULLED AWAY (child between family and predator) */
export const Distance: React.FC<Base & {steps: {at: number; p: number}[]; photoA: string; photoB: string; labelA?: string; labelB?: string; labelFamily?: string}> = ({T0, d, steps, photoA, photoB, labelA = 'VICTIM', labelB = 'SUSPECT', labelFamily = 'FAMILY'}) => {
  const t = useT();
  const T = T0 + t;
  let p = 0;
  steps.forEach((s, i) => {
    if (T >= s.at) p = lerp(i ? steps[i - 1].p : 0, s.p, eio((T - s.at) / 2.2));
  });
  const fam = [[360, 470], [300, 560], [400, 610], [330, 660], [440, 520]];
  const cx = lerp(560, 1290, p), cy = 560;
  const hx = 1500, hy = 560;
  const avatar = (src: string, x: number, y: number, r: number, red: boolean) => (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, overflow: 'hidden', border: `3px solid ${red ? C.red : C.white}`, boxShadow: '0 10px 40px rgba(0,0,0,0.8)'}}>
      <Img src={img(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 25%', filter: 'grayscale(0.7)'}} />
    </div>
  );
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 50%, #15181D, ${C.ink} 75%)`}}>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {fam.map(([x, y], i) => (
          <g key={i}>
            <line x1={x} y1={y} x2={cx} y2={cy} stroke={C.white} strokeWidth={2} opacity={0.5 * (1 - p)} strokeDasharray="6 8" />
            <circle cx={x} cy={y} r={20} fill="#2A2E35" stroke="rgba(238,234,227,0.6)" strokeWidth={2} />
          </g>
        ))}
        <line x1={cx} y1={cy} x2={hx} y2={hy} stroke={C.red} strokeWidth={2 + 6 * p} opacity={0.35 + 0.65 * p} />
      </svg>
      {avatar(photoA, cx, cy, 78, false)}
      {avatar(photoB, hx, hy, 92, true)}
      <div style={{position: 'absolute', left: 300, top: 720}}>{label(labelFamily, false, 22)}</div>
      <div style={{position: 'absolute', left: cx, top: cy + 100, transform: 'translateX(-50%)'}}>{label(labelA, false, 22)}</div>
      <div style={{position: 'absolute', left: hx, top: hy + 116, transform: 'translateX(-50%)'}}>{label(labelB, true, 22)}</div>
    </AbsoluteFill>
  );
};

/* ================================================================ MONTH CALENDAR */
/** firstDow: weekday of the 1st (0 = Sunday). goneDay/reportDay get marked at times `gone`/`report`. */
export const Calendar: React.FC<Base & {month: string; firstDow: number; days: number; goneDay: number; reportDay: number; strikes: {day: number; at: number}[]; gone: number; report: number; goneLabel?: string; reportLabel?: string}> = ({T0, d, month, firstDow, days, goneDay, reportDay, strikes, gone, report, goneLabel = 'GONE', reportLabel = 'REPORT FILED'}) => {
  const t = useT();
  const T = T0 + t;
  const cw = 190, chh = 128, x0 = 960 - (7 * cw) / 2, y0 = 300;
  const cell = (day: number) => {
    const i = day - 1 + firstDow;
    return [x0 + (i % 7) * cw, y0 + Math.floor(i / 7) * chh];
  };
  const camZ = lerp(1.0, 1.18, eio(cl(t / d)));
  const [fx, fy] = cell(Math.min(days, goneDay + 2));
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, #16191E, ${C.ink} 75%)`, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: `${fx + cw / 2}px ${fy + chh / 2}px`, transform: `scale(${camZ})`}}>
        <div style={{position: 'absolute', left: x0, top: 190}}>{label(month, true, 34)}</div>
        {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((w, i) => (
          <div key={w} style={{position: 'absolute', left: x0 + i * cw + 14, top: 254, fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: C.bone, opacity: 0.6}}>{w}</div>
        ))}
        {Array.from({length: days}, (_, k) => k + 1).map((day) => {
          const [x, y] = cell(day);
          const isGone = day === goneDay, isRep = day === reportDay;
          const gA = isGone ? fadeIn(T, gone, 0.8) : 0;
          const rA = isRep ? fadeIn(T, report, 0.8) : 0;
          const st = strikes.find((s) => s.day === day);
          const sA = st ? eio((T - st.at) / 0.5) : 0;
          return (
            <div key={day} style={{position: 'absolute', left: x, top: y, width: cw - 8, height: chh - 8, border: `1px solid ${isGone && gA ? C.red : 'rgba(238,234,227,0.14)'}`, background: isRep ? `rgba(216,38,46,${0.55 * rA})` : 'rgba(255,255,255,0.02)'}}>
              <div style={{position: 'absolute', left: 14, top: 10, fontFamily: MONO, fontWeight: 700, fontSize: 30, color: day < goneDay ? 'rgba(238,234,227,0.35)' : C.white}}>{day}</div>
              {sA > 0 ? <svg width={cw - 8} height={chh - 8} style={{position: 'absolute'}}><line x1={14} y1={chh - 24} x2={14 + (cw - 36) * sA} y2={16} stroke={C.red} strokeWidth={4} strokeLinecap="round" /></svg> : null}
              {isGone && gA ? <div style={{position: 'absolute', left: 14, bottom: 12, opacity: gA}}>{label(goneLabel, true, 18)}</div> : null}
              {isRep && rA ? <div style={{position: 'absolute', left: 14, bottom: 12, opacity: rA}}>{label(reportLabel, false, 16)}</div> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ PARALLAX WAR-STYLE TIMELINE */
export type TimelineEvent = {y: number; s: string; img?: string};
export const Timeline: React.FC<Base & {keys: {t: number; y: number}[]; events: TimelineEvent[]; lines?: Line[]}> = ({T0, d, keys, events, lines = []}) => {
  const t = useT();
  const T = T0 + t;
  const PX = 150;
  const yr = keyAt(keys as unknown as Key[], T, 'y');
  const X = (y: number, k = 1) => 960 + (y - yr) * PX * k;
  const y0 = Math.min(...events.map((e) => e.y)) - 2, y1 = Math.max(...events.map((e) => e.y)) + 4;
  const years = Array.from({length: y1 - y0}, (_, i) => y0 + i);
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, #0D0F12, ${C.ink})`, overflow: 'hidden'}}>
      {/* far layer: faint grid */}
      {years.map((y) => (
        <div key={'g' + y} style={{position: 'absolute', left: X(y, 0.45), top: 0, bottom: 0, width: 1, background: 'rgba(238,234,227,0.05)'}} />
      ))}
      {/* axis */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, height: 2, background: 'rgba(238,234,227,0.35)'}} />
      {years.map((y) => (
        <div key={y} style={{position: 'absolute', left: X(y), top: 640, transform: 'translateX(-50%)'}}>
          <div style={{width: 2, height: y % 5 === 0 ? 26 : 12, background: 'rgba(238,234,227,0.5)', margin: '0 auto'}} />
          {y % 5 === 0 ? <div style={{marginTop: 10, fontFamily: MONO, fontSize: 20, color: C.bone, opacity: 0.6}}>{y}</div> : null}
        </div>
      ))}
      {/* near layer: events */}
      {events.map((e, i) => {
        const x = X(e.y, 1.0);
        const vis = cl(1 - Math.abs(e.y - yr) / 9);
        const up = i % 2 === 0;
        const m = e.img ? M[e.img] : null;
        const ph = 210, pw = m ? (ph * m.w) / m.h : 0;
        return (
          <div key={i} style={{position: 'absolute', left: x + (e.y - yr) * PX * 0.25, top: up ? 250 : 680, opacity: 0.25 + 0.75 * vis, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
            {up && m ? <Img src={img(e.img!)} style={{height: ph, width: pw, objectFit: 'cover', outline: '1px solid rgba(238,234,227,0.35)', outlineOffset: 5, filter: 'grayscale(0.4)'}} /> : null}
            {label(String(e.y), Math.abs(e.y - yr) < 0.5, 26)}
            {label(e.s, false, 18)}
            {!up && m ? <Img src={img(e.img!)} style={{height: ph, width: pw, objectFit: 'cover', outline: '1px solid rgba(238,234,227,0.35)', outlineOffset: 5, filter: 'grayscale(0.4)'}} /> : null}
          </div>
        );
      })}
      {/* playhead */}
      <div style={{position: 'absolute', left: 959, top: 560, width: 3, height: 160, background: C.red, boxShadow: '0 0 18px rgba(216,38,46,0.8)'}} />
      <div style={{position: 'absolute', left: 960, top: 110, transform: 'translateX(-50%)'}}>{label(String(Math.round(yr)), true, 44)}</div>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(8,9,11,1) 0%, rgba(8,9,11,0) 18%, rgba(8,9,11,0) 82%, rgba(8,9,11,1) 100%)'}} />
      <TextBlock lines={lines} t={T} pos="bl" />
    </AbsoluteFill>
  );
};
