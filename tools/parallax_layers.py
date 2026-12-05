"""2.5D parallax layers: subject cutout (rembg) + background plate with the subject inpainted away.
usage: python tools/parallax_layers.py name name ...   (reads/writes studio/public/case/img/<name>.jpg -> <name>_fg.png + <name>_bg.jpg)"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
import cv2

D = Path(__file__).resolve().parents[1] / 'studio' / 'public' / 'case' / 'img'
sess = new_session('isnet-general-use')
for n in sys.argv[1:]:
    im = Image.open(D / f'{n}.jpg').convert('RGB')
    cut = remove(im, session=sess, post_process_mask=True)
    a = np.asarray(cut)[..., 3].astype(np.float32) / 255
    a = cv2.GaussianBlur(a, (0, 0), 1.2)
    rgba = np.dstack([np.asarray(im), (a * 255).astype(np.uint8)])
    Image.fromarray(rgba, 'RGBA').save(D / f'{n}_fg.png', optimize=True)
    m = (a > 0.08).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((31, 31), np.uint8))
    small = cv2.resize(np.asarray(im)[..., ::-1], (im.width // 3, im.height // 3))
    ms = cv2.resize(m, (im.width // 3, im.height // 3))
    inp = cv2.inpaint(small, ms, 9, cv2.INPAINT_TELEA)
    inp = cv2.resize(inp, (im.width, im.height), interpolation=cv2.INTER_CUBIC)
    inp = cv2.GaussianBlur(inp, (0, 0), 3)
    base = np.asarray(im)[..., ::-1].copy()
    mf = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 6)[..., None]
    bg = (base * (1 - mf) + inp * mf).astype(np.uint8)
    cv2.imwrite(str(D / f'{n}_bg.jpg'), bg, [cv2.IMWRITE_JPEG_QUALITY, 90])
    print('ok', n, f'subject {a.mean():.2f}')
