"""Word timings for a voiceover (faster-whisper). Writes [{"w","s","e"}, ...] used by tools/edl.py W().
usage: python tools/transcribe.py voiceover.wav studio/src/case/words.json [--model small.en]"""
import argparse, json
import soundfile as sf
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser(); ap.add_argument('audio'); ap.add_argument('out'); ap.add_argument('--model', default='small.en')
a = ap.parse_args()
m = WhisperModel(a.model, device='cpu', compute_type='int8')
audio, sr = sf.read(a.audio, dtype='float32', always_2d=True)
if sr != 16000:
    import numpy as np
    from scipy.signal import resample_poly
    audio = resample_poly(audio.mean(1), 16000, sr).astype('float32')
else:
    audio = audio.mean(1)
segs, _ = m.transcribe(audio, word_timestamps=True, vad_filter=False)
words = [{'w': w.word.strip(), 's': round(w.start, 2), 'e': round(w.end, 2)} for s in segs for w in s.words]
json.dump(words, open(a.out, 'w', encoding='utf-8'))
line, t0 = [], None
for w in words:
    t0 = w['s'] if t0 is None else t0; line.append(w['w'])
    if w['w'].endswith(('.', '?', '!')): print(f"{t0:7.2f}-{w['e']:7.2f} {' '.join(line)}"); line, t0 = [], None
if line: print(f"{t0:7.2f}- {' '.join(line)}")
