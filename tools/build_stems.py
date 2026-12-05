"""Build the three audio stems (48 kHz stereo WAV, exact video length) -> studio/out/case_{vo,music,sfx}.wav
then mix them onto the picture with tools/mix.py.

usage: python tools/build_stems.py [--vo path/to/voiceover.wav]

Inputs (all optional; a missing part becomes silence):
  voiceover   --vo, placed after the disclaimer (voOff seconds)
  music       studio/src/case/audio.json: {"beds": [["file.mp3", at_seconds, start_offset], ...]}
              files live in studio/public/case/music/ ; 4 s crossfades, then a slow leveler (no swells)
  sound fx    studio/src/case/sfx_cues.json (written by tools/edl.py) + WAV files in studio/public/case/sfx/
Only use music and sound effects whose licence allows use in your videos.
"""
import argparse, json, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d

ROOT = Path(__file__).resolve().parents[1]
ST = ROOT / 'studio'
ap = argparse.ArgumentParser(); ap.add_argument('--vo'); A = ap.parse_args()
E = json.load(open(ST / 'src/case/shots.json'))
TOTAL, OFF = E['total'], E['voOff']
SR = 48000
N = int(TOTAL * SR)
(ST / 'out').mkdir(exist_ok=True)


def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()


# VO
vo = np.zeros((N, 2), np.float32)
if A.vo:
    v = load(A.vo); a = int(OFF * SR); vo[a:a + len(v)] = v[:N - a]
sf.write(ST / 'out/case_vo.wav', vo, SR)

# MUSIC
mu = np.zeros((N, 2), np.float32)
cfg = ST / 'src/case/audio.json'
beds = json.load(open(cfg))['beds'] if cfg.exists() else []
X = 4.0
for i, (n, at, start) in enumerate(beds):
    x = load(ST / 'public/case/music' / n)[int(start * SR):]
    end = beds[i + 1][1] + X if i + 1 < len(beds) else TOTAL
    L = min(len(x), int((end - at) * SR)); x = x[:L].copy()
    f = int(X * SR)
    if i > 0: x[:f] *= np.linspace(0, 1, f)[:, None]
    fo = min(L, f if i + 1 < len(beds) else int(3 * SR))
    x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    s0 = int(at * SR); mu[s0:s0 + L] += x[:N - s0]
if beds:
    env = np.sqrt(uniform_filter1d((mu ** 2).mean(1), size=int(4 * SR)) + 1e-10)
    ref = np.median(env[int(5 * SR):max(int(5 * SR) + 1, int((TOTAL - 5) * SR))])
    g = uniform_filter1d(np.clip(ref / env, 0.35, 1.6), size=int(3 * SR))
    mu = mu * g[:, None]
    mu[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]
sf.write(ST / 'out/case_music.wav', mu, SR)

# SFX: align each sound's onset (first sample above 10% of peak) or peak to its cue time
fx = np.zeros((N, 2), np.float32)
cpath = ST / 'src/case/sfx_cues.json'
cues = json.load(open(cpath)) if cpath.exists() else []
cache, used = {}, 0
for t, name, vol, align in cues:
    p = ST / 'public/case/sfx' / f'{name}.wav'
    if not p.exists(): continue
    if name not in cache:
        x = load(p); amp = np.abs(x).max(1)
        pk = int(amp.argmax()); on = int(np.argmax(amp > amp.max() * 0.1))
        cache[name] = (x, on / SR, pk / SR)
    x, on, pk = cache[name]
    off = pk if align == 'peak' else on if align == 'onset' else 0
    s0 = int((t - off) * SR)
    if s0 < 0: x = x[-s0:]; s0 = 0
    L = min(len(x), N - s0)
    if L > 0: fx[s0:s0 + L] += x[:L] * vol; used += 1
sf.write(ST / 'out/case_sfx.wav', fx, SR)
print(f'stems ok  {TOTAL}s  music beds {len(beds)}  sfx placed {used}/{len(cues)}')
