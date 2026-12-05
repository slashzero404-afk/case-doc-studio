import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Halftone} from './Halftone';
import {C, cl, eio, lerp, Grain, Vignette, ColdHaze} from './theme';
import {Photo, Clip, Word, Pair, Collage} from './kit';
import {MapT, Carton, Poster, Profile, Grooming, Distance, Calendar, Timeline} from './gfx';
import {House, Tally, Rename, Board, Charges, Bars, Title, CTA, Next, Disclaimer} from './gfx2';
import EDL from '../case/shots.json';

export const FPS = 60;
type Shot = {at: number; end: number; kind: string; tr: string; p: Record<string, unknown>};
const E = EDL as unknown as {voOff: number; total: number; shots: Shot[]};
export const DOC_FRAMES = Math.round(E.total * FPS);
const OV: Record<string, number> = {cut: 0, dissolve: 0.8, focus: 0.9, push: 1.1, dip: 1.2, vhs: 0.55, glide: 1.3, rise: 1.0};

const KINDS: Record<string, React.FC<any>> = {photo: Photo, clip: Clip, word: Word, pair: Pair, collage: Collage, map: MapT, carton: Carton, poster: Poster, profile: Profile, grooming: Grooming, distance: Distance, calendar: Calendar, timeline: Timeline, house: House, tally: Tally, rename: Rename, board: Board, charges: Charges, bars: Bars, title: Title, cta: CTA, next: Next};

/** entrance/exit treatment, subtle and smooth. Times in seconds relative to the sequence. */
const Wrap: React.FC<{shot: Shot; next?: Shot; children: React.ReactNode; inOv: number}> = ({shot, next, children, inOv}) => {
  const f = useCurrentFrame();
  const t = f / FPS; // 0 = start of overlap-in
  const pin = inOv > 0 ? cl(t / inOv) : 1;
  const e = eio(pin);
  const dur = shot.end - shot.at + inOv;
  const outOv = next ? OV[next.tr] ?? 0 : 0;
  const pout = outOv > 0 ? cl((t - (dur - outOv)) / outOv) : 0;
  const eOut = eio(pout);
  let st: React.CSSProperties = {};
  const tr = shot.tr;
  if (tr === 'dissolve') st = {opacity: e, filter: `brightness(${lerp(1.5, 1, e)})`};
  else if (tr === 'focus') st = {opacity: e, filter: `blur(${(1 - e) * 16}px)`, transform: `scale(${lerp(1.035, 1, e)})`};
  else if (tr === 'push') st = {transform: `translateX(${(1 - e) * 100}%)`, filter: `blur(${Math.sin(Math.PI * pin) * 3}px)`};
  else if (tr === 'glide') st = {transform: `translateX(${(1 - e) * 100}%) scale(${lerp(1.06, 1, e)})`, filter: `brightness(${lerp(0.55, 1, e)})`};
  else if (tr === 'rise') st = {opacity: e, transform: `translateY(${(1 - e) * 6}%) scale(${lerp(1.05, 1, e)})`, filter: `blur(${(1 - e) * 8}px)`};
  else if (tr === 'dip') st = {opacity: cl((t - inOv * 0.5) / (inOv * 0.5))};
  else if (tr === 'vhs') st = {opacity: e, filter: `contrast(${lerp(1.6, 1, e)}) saturate(${lerp(0.2, 1, e)})`, transform: `translateX(${Math.sin(t * 90) * 8 * (1 - e)}px)`};
  // exit (pairs with the next shot's entrance)
  if (next && pout > 0) {
    if (next.tr === 'push') st = {...st, transform: `translateX(${-eOut * 35}%)`, filter: `brightness(${1 - eOut * 0.5})`};
    else if (next.tr === 'glide') st = {...st, transform: `translateX(${-eOut * 100}%) scale(${lerp(1, 0.94, eOut)})`, filter: `brightness(${1 - eOut * 0.45})`};
    else if (next.tr === 'dip') st = {...st, opacity: 1 - cl(pout * 2)};
    else if (next.tr === 'focus') st = {...st, filter: `blur(${eOut * 10}px)`};
  }
  return <AbsoluteFill style={{...st, willChange: 'transform'}}>{children}</AbsoluteFill>;
};

const VHSBand: React.FC<{shots: Shot[]}> = ({shots}) => {
  const f = useCurrentFrame();
  const T = f / FPS - E.voOff;
  const s = shots.find((x) => x.tr === 'vhs' && T >= x.at - OV.vhs && T < x.at);
  if (!s) return null;
  const p = cl((T - (s.at - OV.vhs)) / OV.vhs);
  return <AbsoluteFill style={{pointerEvents: 'none'}}><div style={{position: 'absolute', left: 0, right: 0, top: `${lerp(-10, 105, p)}%`, height: 70, background: 'linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.12), rgba(0,0,0,0.35), rgba(255,255,255,0))', mixBlendMode: 'screen'}} /></AbsoluteFill>;
};

export const Documentary: React.FC = () => {
  const S = E.shots;
  const off = E.voOff;
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <Sequence durationInFrames={Math.round((off + 0.6) * FPS)}>
        <Disclaimer d={off + 0.6} />
      </Sequence>
      {S.map((s, i) => {
        const next = S[i + 1];
        const inOv = OV[s.tr] ?? 0;
        const start = off + s.at - inOv;
        const endT = off + s.end + (next ? 0 : 0);
        const dur = endT - start;
        const K = KINDS[s.kind];
        if (!K) throw new Error('unknown kind ' + s.kind);
        return (
          <Sequence key={i} from={Math.round(start * FPS)} durationInFrames={Math.max(1, Math.round(dur * FPS))}>
            <Wrap shot={s} next={next} inOv={inOv}>
              <K T0={s.at - inOv} d={dur} {...s.p} />
            </Wrap>
          </Sequence>
        );
      })}
      <VHSBand shots={S} />
      <ColdHaze s={0.06} />
      <Vignette k={0.45} />
      <Grain amount={0.07} />
      <Halftone />
    </AbsoluteFill>
  );
};
