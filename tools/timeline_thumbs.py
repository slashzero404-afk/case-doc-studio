"""Thumbnails + a light 720p preview for the timeline page.
usage: python tools/timeline_thumbs.py path/to/your_render.mp4"""
import json, subprocess, sys
from pathlib import Path
R = Path(__file__).resolve().parents[1]
case = 'case'
E = json.load(open(R / 'studio/src/case/shots.json'))
src = sys.argv[1]
out = R / 'timeline/thumbs'; out.mkdir(parents=True, exist_ok=True)
for i, s in enumerate(E['shots']):
    t = E['voOff'] + (s['at'] + s['end']) / 2
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', src, '-frames:v', '1', '-vf', 'scale=320:-2', '-q:v', '5', str(out / f'{i}.jpg')])
m = R / 'timeline/media'; m.mkdir(exist_ok=True)
for p in (R / 'studio/public/case/img').glob('*.jpg'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(p), '-vf', 'scale=240:-2', '-q:v', '6', str(m / p.name)])
for p in (R / 'studio/public/case/vid').glob('*.mp4'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '3', '-i', str(p), '-frames:v', '1', '-vf', 'scale=240:-2', '-q:v', '6', str(m / (p.stem + '.vid.jpg'))])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', 'scale=1280:-2,fps=30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-g', '30',
                '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(R / 'timeline' / 'proxy.mp4')])
print('thumbs + preview ok')
