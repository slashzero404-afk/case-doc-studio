"""Creates placeholder assets for the fictional demo case, so the project renders with zero downloads.
Everything here is generated: silhouettes, a made-up terrain map, a noise clip, the halftone overlay.
usage: python tools/demo_assets.py     (needs ffmpeg on PATH for the clip)"""
import json, math, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / 'studio' / 'public' / 'case'
SRC = ROOT / 'studio' / 'src' / 'case'
for d in (PUB / 'img', PUB / 'vid', PUB / 'map', PUB / 'sfx', SRC): d.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(3)
man = {}


def font(size):
    for f in ('DejaVuSansMono-Bold.ttf', 'C:/Windows/Fonts/consolab.ttf', '/System/Library/Fonts/Menlo.ttc'):
        try: return ImageFont.truetype(f, size)
        except OSError: pass
    return ImageFont.load_default()


def plate(w, h, tint):
    y, x = np.mgrid[0:h, 0:w]
    r = np.hypot((x - w * 0.5) / w, (y - h * 0.38) / h)
    v = np.clip(0.30 - r * 0.42, 0.03, 1)[..., None] * np.array(tint)
    v = v + ndimage.gaussian_filter(rng.standard_normal((h, w)), 1.2)[..., None] * 0.012
    return Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8))


def silhouette(w, h, cx, scale=1.0, shade=(38, 41, 46)):
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    hr = int(h * 0.15 * scale); hy = int(h * 0.40)
    d.ellipse([cx - hr * 0.82, hy - hr, cx + hr * 0.82, hy + hr], fill=255)
    d.rectangle([cx - hr * 0.35, hy + hr * 0.8, cx + hr * 0.35, hy + hr * 1.4], fill=255)
    d.ellipse([cx - hr * 2.6, hy + hr * 1.25, cx + hr * 2.6, hy + hr * 5.5], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(1.5))
    fill = Image.new('RGB', (w, h), shade)
    rim = Image.new('RGB', (w, h), (120, 128, 138))
    edge = ImageChopsDiff(m)
    return fill, m, rim, edge


def ImageChopsDiff(m):
    a = np.asarray(m).astype(np.float32)
    e = np.clip(a - ndimage.shift(a, (3, 4), order=1), 0, 255)
    return Image.fromarray(e.astype(np.uint8))


def person(name, w, h, cx=None, tint=(0.75, 0.82, 0.95), fit='fill', label=None):
    im = plate(w, h, tint)
    fill, m, rim, edge = silhouette(w, h, cx or w // 2)
    im.paste(fill, (0, 0), m); im.paste(rim, (0, 0), edge)
    ImageDraw.Draw(im).text((24, h - 44), label or f'PLACEHOLDER · {name.upper()}', fill=(110, 110, 110), font=font(22))
    im.save(PUB / 'img' / f'{name}.jpg', quality=90)
    man[name] = {'w': w, 'h': h, 'fit': fit}
    return im, m


def scene(name, draw, tint=(0.8, 0.85, 0.9)):
    im = plate(1920, 1080, tint); d = ImageDraw.Draw(im); draw(d)
    d.text((24, 1036), f'PLACEHOLDER · {name.upper()}', fill=(110, 110, 110), font=font(22))
    im.save(PUB / 'img' / f'{name}.jpg', quality=90)
    man[name] = {'w': 1920, 'h': 1080, 'fit': 'fill'}


# people (fictional) -------------------------------------------------------------
person('victim', 900, 1200, fit='keep')
person('suspect', 1920, 1080, cx=1250, tint=(0.95, 0.8, 0.75))
person('friend', 900, 1200, fit='keep', tint=(0.85, 0.9, 0.8))
person('victim_now', 900, 1200, fit='keep', tint=(0.9, 0.85, 0.95))
im, m = person('victim_wide', 1920, 1080, cx=1350)
# 2.5D parallax layers for the title card (what tools/parallax_layers.py makes from real photos)
fg = im.convert('RGBA'); fg.putalpha(m); fg.save(PUB / 'img' / 'victim_wide_fg.png')
plate(1920, 1080, (0.75, 0.82, 0.95)).save(PUB / 'img' / 'victim_wide_bg.jpg', quality=90)

# places ---------------------------------------------------------------------------
def street(d):
    for i in range(9):
        x = 120 + i * 210; hgt = 300 + (i * 137) % 260
        d.rectangle([x, 760 - hgt, x + 170, 760], fill=(22, 24, 28), outline=(60, 64, 70))
        for wy in range(760 - hgt + 30, 740, 70):
            d.rectangle([x + 30, wy, x + 70, wy + 40], fill=(48, 50, 40) if (wy + i) % 3 else (110, 96, 60))
    d.rectangle([0, 760, 1920, 1080], fill=(14, 15, 17)); d.line([0, 900, 1920, 900], fill=(70, 70, 70), width=4)
scene('street', street)

def house(d):
    d.polygon([(560, 420), (960, 180), (1360, 420)], fill=(26, 28, 32), outline=(90, 94, 100))
    d.rectangle([600, 420, 1320, 900], fill=(30, 32, 36), outline=(90, 94, 100), width=3)
    for x, y in ((680, 480), (1120, 480), (680, 680)):
        d.rectangle([x, y, x + 120, y + 140], fill=(18, 20, 24), outline=(80, 84, 90), width=3)
    d.rectangle([1090, 680, 1190, 900], fill=(20, 22, 26), outline=(80, 84, 90), width=3)
    d.rectangle([0, 900, 1920, 1080], fill=(12, 13, 15))
scene('house', house)

# a document for the poster camera ----------------------------------------------------
doc = Image.new('RGB', (1275, 1650), (232, 228, 220)); d = ImageDraw.Draw(doc)
d.rectangle([60, 60, 1215, 200], fill=(170, 30, 36)); d.text((90, 95), 'MISSING PERSON (FICTIONAL)', fill=(245, 240, 232), font=font(64))
d.rectangle([90, 260, 590, 900], fill=(60, 62, 66))
for i, s in enumerate(['NAME: ELENA MARSH', 'AGE: 15', 'LAST SEEN: MARCH 8, 1994', 'HARROW FALLS', '', 'HAIR: BROWN', 'EYES: GREEN', 'HEIGHT: 5\'4"']):
    d.text((640, 280 + i * 70), s, fill=(30, 30, 30), font=font(40))
for i in range(9): d.line([90, 980 + i * 60, 1185, 980 + i * 60], fill=(150, 146, 140), width=6)
d.text((90, 1540), 'DEMO DOCUMENT · ALL DETAILS INVENTED', fill=(120, 116, 110), font=font(30))
doc.save(PUB / 'img' / 'poster.jpg', quality=90)
man['poster'] = {'w': 1275, 'h': 1650, 'fit': 'keep'}
(SRC / 'img.json').write_text(json.dumps(man, indent=1))

# made-up terrain map (same format tools/map_relief.py writes for real places) -------
W, H, MPP = 3000, 2400, 7.0
h = ndimage.gaussian_filter(rng.standard_normal((H // 4, W // 4)), 14) * 900 + ndimage.gaussian_filter(rng.standard_normal((H // 4, W // 4)), 4) * 120
h = ndimage.zoom(h, 4, order=1)[:H, :W]
yy, xx = np.mgrid[0:H, 0:W]
river_y = lambda x: 1200 + 260 * np.sin(x / 520) + 90 * np.sin(x / 170)
h -= 160 * np.exp(-((yy - river_y(xx)) / 120) ** 2)
gy, gx = np.gradient(ndimage.gaussian_filter(h, 1), MPP)
slope = np.arctan(np.hypot(gx, gy) * 1.6); aspect = np.arctan2(-gx, gy)
az, alt = math.radians(315), math.radians(38)
hs = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)
v = 0.05 + 0.30 * hs ** 1.25
Image.fromarray((np.clip(np.stack([v * .95, v * .96, v], -1), 0, 1) * 255).astype(np.uint8)).save(PUB / 'map' / 'relief.jpg', quality=90)
xs = np.arange(-50, W + 50, 25)
pathd = lambda pts: 'M' + 'L'.join(f'{x:.0f},{y:.0f}' for x, y in pts)
river = pathd([(x, river_y(x)) for x in xs])
roads = [pathd([(x, 400 + x * 0.55 + 60 * math.sin(x / 300)) for x in xs]), pathd([(1500 + 200 * math.sin(y / 400), y) for y in range(-50, H + 50, 25)])]
minor = [pathd([(1700 + i * 60 + j * 4, 1500 + j * 20) for j in range(18)]) for i in range(-4, 5)] + \
        [pathd([(1500 + j * 25, 1560 + i * 60) for j in range(20)]) for i in range(-3, 4)]
(SRC / 'map.json').write_text(json.dumps({'w': W, 'h': H, 'mpp': MPP, 'water': [], 'rivers': [river], 'major': roads[:1], 'primary': roads[1:],
    'minor': minor, 'pts': {'town': [1780, 1640], 'city': [700, 820]}, 'credit': 'DEMO MAP · INVENTED TERRAIN'}))

# a placeholder clip --------------------------------------------------------------------
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x15181c:s=1920x1080:r=30:d=12',
                '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest',  # silent audio track: Remotion's decoder expects one
                '-vf', 'noise=alls=38:allf=t,boxblur=2:1,eq=brightness=0.02', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-c:a', 'aac',
                str(PUB / 'vid' / 'rain.mp4')], check=True)

subprocess.run(['python', str(Path(__file__).with_name('halftone.py'))], check=True)
print('demo assets ready in', PUB)
