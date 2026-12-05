"""Fine 45-degree halftone / micro-dot overlay, laid over every frame by studio/src/doc/Halftone.tsx.
usage: python tools/halftone.py [--pitch 6] [--dark 0.16]
writes studio/public/brand/halftone_overlay_1080p.png (transparent PNG)."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--pitch', type=float, default=6.0, help='px between dots at 1080p')
ap.add_argument('--dot', type=float, default=0.42, help='dot radius as a fraction of pitch')
ap.add_argument('--dark', type=float, default=0.16, help='how much the dots darken (0-1)')
a = ap.parse_args()
W, H = 1920, 1080
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
u = (x + y) / np.sqrt(2) / a.pitch; v = (x - y) / np.sqrt(2) / a.pitch
d = np.hypot(u - np.round(u), v - np.round(v))
m = np.clip((a.dot - d) / 0.12 + 0.5, 0, 1)
rgba = np.zeros((H, W, 4), np.uint8); rgba[..., 3] = (m * a.dark * 255).astype(np.uint8)
out = Path(__file__).resolve().parents[1] / 'studio' / 'public' / 'brand'; out.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgba).save(out / 'halftone_overlay_1080p.png', optimize=True)
print('wrote', out / 'halftone_overlay_1080p.png')
