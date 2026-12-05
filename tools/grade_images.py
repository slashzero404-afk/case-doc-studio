"""Prepare stills: crop, bleach-bypass grade, save to studio/public/case/img + the size manifest img.json.
usage: python tools/grade_images.py spec.json
spec: [{"name": "house", "src": "my_photos/house.jpg", "crop": [x0,y0,x1,y1], "fit": "fill"|"keep"},
       {"name": "frame1", "src": "my_clip.mp4", "t": 12.5, ...}]
  crop = fractions of the source (default whole image); fill -> 1920x1080 centre crop ("vy" = vertical bias 0-1);
  keep -> keep aspect (shown framed in the edit). Only use images you have the right to use."""
import io, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'studio' / 'public' / 'case' / 'img'; OUT.mkdir(parents=True, exist_ok=True)
MAN = ROOT / 'studio' / 'src' / 'case' / 'img.json'
rng = np.random.default_rng(11)


def load(g):
    if str(g['src']).lower().endswith(('.mp4', '.mov', '.mkv', '.webm')):
        p = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f"{g.get('t', 0):.2f}", '-i', g['src'], '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True)
        return Image.open(io.BytesIO(p.stdout)).convert('RGB')
    return Image.open(g['src']).convert('RGB')


def bleach(img, warm=0.0):
    a = np.asarray(img).astype(np.float32) / 255
    h, w = a.shape[:2]
    lum = (a * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    a = lum + (a - lum) * 0.52
    c = 3 * lum ** 2 - 2 * lum ** 3
    a = a * (0.55 + 0.45 * c / np.maximum(lum, 1e-3)).clip(0.6, 1.5)
    a = 0.035 + a * 0.92
    sh = np.clip(1 - lum * 2.2, 0, 1)
    a = a * (1 - sh * 0.06) + sh * np.array([0.0, 0.012, 0.03])
    a = a * np.array([1.0 + warm * 0.05, 1.0, 1.0 - warm * 0.05])
    y, x = np.mgrid[0:h, 0:w]
    r = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    a = a * (1 - 0.38 * np.clip(r - 0.5, 0, None) ** 1.6)[..., None]
    a = a + ndimage.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), 0.6)[..., None] * 0.022
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


man = json.loads(MAN.read_text()) if MAN.exists() else {}
for g in json.load(open(sys.argv[1], encoding='utf-8')):
    im = load(g)
    x0, y0, x1, y1 = g.get('crop', [0, 0, 1, 1])
    im = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
    if g.get('fit', 'fill') == 'fill':
        k = max(1920 / im.width, 1080 / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        ox = (im.width - 1920) // 2; oy = int((im.height - 1080) * g.get('vy', 0.5))
        im = im.crop((ox, oy, ox + 1920, oy + 1080))
    elif max(im.size) > 2000:
        im.thumbnail((2000, 2000), Image.LANCZOS)
    im = bleach(im, g.get('warm', 0.0))
    im.save(OUT / f"{g['name']}.jpg", quality=92)
    man[g['name']] = {'w': im.width, 'h': im.height, 'fit': g.get('fit', 'fill')}
    print('ok', g['name'], im.size)
MAN.write_text(json.dumps(man, indent=1))
