"""Readable list of what changed in timeline/edits.json (saved from the timeline page) vs the current edit."""
import json, sys
from pathlib import Path
R = Path(__file__).resolve().parents[1]
E = json.load(open(R / 'studio/src/case/shots.json', encoding='utf-8'))
C = json.load(open(R / 'studio/src/case/sfx_cues.json', encoding='utf-8'))
N = json.load(open(R / 'timeline/edits.json', encoding='utf-8'))
print('saved', N['savedAt'])
def walk(a, b, path):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            walk(a.get(k), b.get(k), path + [k])
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)): walk(x, y, path + [i])
    elif a != b:
        print(f'    {".".join(map(str, path))}: {json.dumps(a, ensure_ascii=False)} -> {json.dumps(b, ensure_ascii=False)}')
for i, (a, b) in enumerate(zip(E['shots'], N['shots'])):
    if a != b:
        print(f'shot {i+1} ({a["kind"]}, {E["voOff"]+a["at"]:.2f}s)'); walk(a, b, [])
oc = [{'t': c[0], 'name': c[1], 'vol': c[2], 'align': c[3]} for c in C]
if len(oc) != len(N['cues']): print(f'sounds: {len(oc)} -> {len(N["cues"])} (some deleted)')
for i, (a, b) in enumerate(zip(oc, N['cues'])):
    if a != {k: b.get(k) for k in a}: print(f'sound {i} {a} -> {b}')
for k, v in N.get('notes', {}).items():
    if v.strip(): print(f'NOTE shot {int(k)+1}: {v.strip()}')
