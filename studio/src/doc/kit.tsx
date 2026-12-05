import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile} from 'remotion';
import {C, MONO, cl, eo, eio, lerp, useT, dotted, TextBlock, Line, TypeLine} from './theme';
import man from '../case/img.json';

type Man = Record<string, {w: number; h: number; fit: string}>;
const M = man as Man;
export const img = (n: string) => staticFile(`case/img/${n}.jpg`);
export type Base = {T0: number; d: number};
type Move = 'in' | 'out' | 'l' | 'r' | 'up' | 'down';

/** camera move over a shot: slow and subtle */
const camera = (p: number, move: Move, amt = 1) => {
  const e = eio(p);
  const s = move === 'out' ? lerp(1.13, 1.04, e) : lerp(1.04, 1.04 + 0.085 * amt, e);
  const x = move === 'l' ? lerp(25, -25, e) * amt : move === 'r' ? lerp(-25, 25, e) * amt : 0;
  const y = move === 'up' ? lerp(18, -18, e) * amt : move === 'down' ? lerp(-18, 18, e) * amt : 0;
  return {s, x, y};
};

/* ------------------------------------------------------------ PHOTO */
/** Still image. Full-screen when 16:9; framed print over its own blurred plate when not.
 *  par = 2.5D parallax (subject cut out, plate moves slower). ink = ink-bleed reveal. */
export const Photo: React.FC<Base & {src: string; move?: Move; focus?: [number, number]; lines?: Line[]; pos?: string; par?: boolean; ink?: boolean; dim?: number}> = ({T0, d, src, move = 'in', focus = [50, 40], lines = [], pos = 'bl', par, ink, dim = 0}) => {
  const t = useT();
  const p = cl(t / d);
  const m = M[src] ?? {w: 1920, h: 1080, fit: 'fill'};
  const framed = m.fit === 'keep';
  const {s, x, y} = camera(p, move);
  const inkMask: React.CSSProperties = ink
    ? {WebkitMaskImage: `radial-gradient(circle at ${focus[0]}% ${focus[1]}%, #000 ${eo(t / 1.6) * 95}%, transparent ${eo(t / 1.6) * 95 + 12}%)`, maskImage: `radial-gradient(circle at ${focus[0]}% ${focus[1]}%, #000 ${eo(t / 1.6) * 95}%, transparent ${eo(t / 1.6) * 95 + 12}%)`}
    : {};
  const shade = lines.length ? (pos.includes('l') ? 'linear-gradient(90deg, rgba(0,0,0,0.55), rgba(0,0,0,0) 48%)' : pos.includes('r') ? 'linear-gradient(270deg, rgba(0,0,0,0.55), rgba(0,0,0,0) 48%)' : 'linear-gradient(0deg, rgba(0,0,0,0.55), rgba(0,0,0,0) 45%)') : 'none';
  let body: React.ReactNode;
  if (framed) {
    const k = Math.min(1480 / m.w, 860 / m.h);
    const w = m.w * k, h = m.h * k;
    const side = lines.length ? (pos.includes('r') ? -260 : pos.includes('l') ? 260 : 0) : 0;
    body = (
      <AbsoluteFill>
        <Img src={img(src)} style={{position: 'absolute', width: 1920, height: 1080, objectFit: 'cover', filter: 'blur(38px) brightness(0.32) saturate(0.6)', transform: `scale(${1.25 + p * 0.05})`}} />
        <div style={{position: 'absolute', left: 960 - w / 2 + side + x * 0.5, top: 540 - h / 2 + y * 0.5, width: w, height: h, transform: `scale(${lerp(0.985, 1.03, eio(p))})`, boxShadow: '0 30px 80px rgba(0,0,0,0.8)', outline: `1px solid rgba(238,234,227,0.35)`, outlineOffset: 10}}>
          <Img src={img(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </div>
      </AbsoluteFill>
    );
  } else if (par) {
    body = (
      <AbsoluteFill style={{transformOrigin: `${focus[0]}% ${focus[1]}%`}}>
        <Img src={staticFile(`case/img/${src}_bg.jpg`)} style={{position: 'absolute', width: 1920, height: 1080, transform: `translate(${x * 0.5}px, ${y * 0.5}px) scale(${1 + (s - 1) * 0.55 + 0.02})`, transformOrigin: `${focus[0]}% ${focus[1]}%`, filter: 'blur(1.2px)'}} />
        <Img src={staticFile(`case/img/${src}_fg.png`)} style={{position: 'absolute', width: 1920, height: 1080, transform: `translate(${x * 1.5}px, ${y * 1.5}px) scale(${1 + (s - 1) * 1.6 + 0.02})`, transformOrigin: `${focus[0]}% ${focus[1] + 15}%`, filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.5))'}} />
      </AbsoluteFill>
    );
  } else {
    body = <Img src={img(src)} style={{position: 'absolute', width: 1920, height: 1080, transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: `${focus[0]}% ${focus[1]}%`}} />;
  }
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden', ...inkMask}}>
      {body}
      {dim ? <AbsoluteFill style={{background: `rgba(0,0,0,${dim})`}} /> : null}
      <AbsoluteFill style={{background: shade}} />
      <TextBlock lines={lines} t={T0 + t} pos={pos as 'bl'} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ CLIP */
export const Clip: React.FC<Base & {src: string; from?: number; lines?: Line[]; pos?: string; rate?: number; dim?: number}> = ({T0, d, src, from = 0, lines = [], pos = 'bl', rate = 0.85, dim = 0.15}) => {
  const t = useT();
  const s = lerp(1.03, 1.1, eio(cl(t / d)));
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <OffthreadVideo src={staticFile(`case/vid/${src}.mp4`)} muted startFrom={Math.round(from * 60)} playbackRate={rate} style={{width: 1920, height: 1080, objectFit: 'cover', transform: `scale(${s})`, filter: 'saturate(0.45) contrast(1.1) brightness(0.85)'}} />
      <AbsoluteFill style={{background: `rgba(6,8,12,${dim})`}} />
      <TextBlock lines={lines} t={T0 + t} pos={pos as 'bl'} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ WORD (text card over a blurred image/clip) */
export const Word: React.FC<Base & {lines: Line[]; bg?: string; video?: boolean}> = ({T0, d, lines, bg, video}) => {
  const t = useT();
  const s = lerp(1.08, 1.16, cl(t / d));
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      {bg ? (
        video ? (
          <OffthreadVideo src={staticFile(`case/vid/${bg}.mp4`)} muted playbackRate={0.7} style={{width: 1920, height: 1080, objectFit: 'cover', transform: `scale(${s})`, filter: 'blur(6px) brightness(0.32) saturate(0.3)'}} />
        ) : (
          <Img src={img(bg)} style={{width: 1920, height: 1080, transform: `scale(${s})`, filter: 'blur(8px) brightness(0.3) saturate(0.4)'}} />
        )
      ) : null}
      <TextBlock lines={lines} t={T0 + t} pos="c" />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ PAIR (then vs now) */
export const Pair: React.FC<Base & {a: string; b: string; la: Line; lb: Line}> = ({T0, d, a, b, la, lb}) => {
  const t = useT();
  const card = (src: string, i: number, l: Line) => {
    const m = M[src];
    const k = Math.min(620 / m.w, 720 / m.h);
    const e = eo((t - 0.15 - i * 0.35) / 1.0);
    return (
      <div style={{position: 'absolute', left: i === 0 ? 960 - 60 - m.w * k : 1020, top: 170, width: m.w * k, opacity: e, transform: `translateY(${(1 - e) * 30}px) scale(${lerp(1, 1.03, cl(t / d))})`}}>
        <div style={{height: m.h * k, boxShadow: '0 30px 70px rgba(0,0,0,0.8)', outline: '1px solid rgba(238,234,227,0.3)', outlineOffset: 8}}>
          <Img src={img(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </div>
        <div style={{marginTop: 34}}>
          <TypeLine l={l} t={T0 + t} size={34} align="left" />
        </div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, #1A1D22, ${C.ink} 70%)`}}>
      {card(a, 0, la)}
      {card(b, 1, lb)}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ COLLAGE */
export const Collage: React.FC<Base & {srcs: string[]; lines?: Line[]}> = ({T0, d, srcs, lines = []}) => {
  const t = useT();
  const cols = 3, w = 560, h = 315, gap = 26;
  const drift = lerp(0, -60, eio(cl(t / d)));
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 960 - (cols * w + (cols - 1) * gap) / 2, top: 540 - (Math.ceil(srcs.length / cols) * (h + gap)) / 2 + drift, transform: `scale(${lerp(1.0, 1.06, eio(cl(t / d)))})`}}>
        {srcs.map((s, i) => {
          const e = eo((t - 0.12 * i) / 0.9);
          return (
            <div key={i} style={{position: 'absolute', left: (i % cols) * (w + gap), top: Math.floor(i / cols) * (h + gap), width: w, height: h, opacity: e, transform: `translateY(${(1 - e) * 40}px)`, overflow: 'hidden', outline: '1px solid rgba(238,234,227,0.18)'}}>
              <Img src={img(s)} style={{width: w, height: h, objectFit: 'cover', filter: i % 4 === 1 ? 'grayscale(1) contrast(1.1)' : 'none'}} />
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.85) 100%)'}} />
      <TextBlock lines={lines} t={T0 + t} pos="bl" />
    </AbsoluteFill>
  );
};
