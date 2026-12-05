"""Labelled contact sheet of a folder of JPGs (handy for checking renders and stills).
usage: python tools/contact_sheet.py <folder> <out.jpg> [columns]
Tip: render frames with  npx remotion render src/index.ts Sampler out/samp --sequence --props=sampler_props.json --image-format jpeg --scale 0.5"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

fs = sorted(Path(sys.argv[1]).glob('*.jp*g')); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
font = ImageFont.load_default()
for f in ('DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Helvetica.ttc'):
    try: font = ImageFont.truetype(f, 16); break
    except OSError: pass
cw, chh = 320, 202
S = Image.new('RGB', (cols * cw, ((len(fs) + cols - 1) // cols) * chh), 'black')
for k, f in enumerate(fs):
    im = Image.open(f).convert('RGB'); im.thumbnail((cw - 4, chh - 22)); x, y = (k % cols) * cw, (k // cols) * chh
    S.paste(im, (x, y)); ImageDraw.Draw(S).text((x + 2, y + chh - 20), f.stem, fill='yellow', font=font)
S.save(sys.argv[2], quality=85); print('wrote', sys.argv[2], len(fs), 'images')
