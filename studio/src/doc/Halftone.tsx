import {AbsoluteFill, Img, staticFile} from 'remotion';

// 45° micro-dot screen texture (generate with tools/halftone.py). Always the top layer.
export const Halftone: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <Img src={staticFile('brand/halftone_overlay_1080p.png')} style={{width: 1920, height: 1080}} />
  </AbsoluteFill>
);
