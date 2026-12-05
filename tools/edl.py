"""Helpers for writing an edit decision list (EDL) in Python.

A case script imports this module, calls sh(...) once per shot, then save(...).
That writes:
  studio/src/case/shots.json      -> read by the Remotion video (studio/src/doc/Documentary.tsx)
  studio/src/case/sfx_cues.json   -> read by tools/build_stems.py (sound-effect track)

All times are VOICEOVER seconds (0 = first word). The video adds `vo_off` seconds of
disclaimer in front, so video time = vo_off + voiceover time.
See tools/make_demo.py for a complete example.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASE = ROOT / 'studio' / 'src' / 'case'

S = []        # the shots, in order
WORDS = []    # optional word timings from tools/transcribe.py


def load_words(path=CASE / 'words.json'):
    """Load word timings so W() can find spoken words."""
    global WORDS
    WORDS = json.load(open(path, encoding='utf-8'))


def W(word, after):
    """Start time of the first spoken `word` at or after `after` seconds (6 s search window)."""
    n = lambda s: ''.join(c for c in s.lower() if c.isalnum())
    for o in WORDS:
        if after - 0.05 <= o['s'] <= after + 6 and (n(o['w']) == n(word) or n(o['w']).startswith(n(word))):
            return o['s']
    print(f'  ! word not found {word!r} @{after} -> using {after}')
    return after


def L(s, at, red=False, big=False, out=None):
    """One on-screen text line. `out` = when it leaves (defaults to just before the shot ends)."""
    d = {'s': s, 'at': round(at, 2)}
    if red: d['red'] = True
    if big: d['big'] = True
    if out is not None: d['out'] = round(out, 2)
    return d


def sh(at, kind, tr='dissolve', **p):
    """Add a shot starting at `at`. kind = a component name in Documentary.tsx KINDS; tr = transition in."""
    S.append({'at': round(at, 2), 'kind': kind, 'tr': tr, 'p': p})


def key(t, x, y, z, tilt=None):
    """Camera key for map / board / house / poster shots."""
    k = {'t': t, 'cx' if tilt is not None else 'x': x, 'cy' if tilt is not None else 'y': y, 'z': z}
    if tilt is not None: k['tilt'] = tilt
    return k


OVL = {'cut': 0, 'dissolve': 0.8, 'focus': 0.9, 'push': 1.1, 'dip': 1.2, 'vhs': 0.55, 'glide': 1.3, 'rise': 1.0}
# transition -> (sound file in studio/public/case/sfx without .wav, volume)
TR_SFX = {'glide': ('trans_slide', 0.2), 'push': ('trans_slide', 0.18), 'focus': ('cam_focus', 0.2), 'vhs': ('glitch', 0.14), 'rise': ('paper_slide', 0.16)}


def cues_for(shots, vo_off, have=lambda name: True):
    """Subtle sound cues placed from the shots: transitions, map moves, text, data reveals.
    `have(name)` filters to sounds that exist in your kit."""
    cues = []

    def cue(t, name, vol, align='onset'):
        if have(name): cues.append([round(vo_off + t, 3), name, vol, align])

    last_text = -9
    for s in shots:
        p = s['p']
        if s['tr'] in TR_SFX:
            n, v = TR_SFX[s['tr']]
            cue(s['at'] - OVL[s['tr']], n, v, 'start')
        for l in p.get('lines', []):
            if l['at'] - last_text > 1.2:
                cue(l['at'], 'type_soft', 0.10); last_text = l['at']
        k = s['kind']
        if k == 'map':
            for a in p['keys'][:-1]: cue(a['t'], 'zoom_move', 0.2, 'start')
            if 'ring' in p: cue(p['ring'], 'data_in', 0.18)
            for lb in p.get('labels', []): cue(lb['at'], 'type_hit', 0.1)
        elif k == 'grooming':
            for nd in p['nodes']: cue(nd['at'], 'data_in', 0.16)
        elif k == 'calendar':
            cue(p['gone'], 'type_hit', 0.14)
            for st in p['strikes']: cue(st['at'], 'sign', 0.2)
            cue(p['report'], 'type_hit', 0.14)
        elif k == 'rename':
            cue(p['strike'], 'sign', 0.24)
        elif k == 'board':
            for c in p['cards']:
                if s['at'] <= c['at'] <= s['end']: cue(c['at'], 'paper_move', 0.16)
            for l in p['links']: cue(l['at'], 'paper_slide', 0.12)
        elif k == 'charges':
            for r in p['rows']: cue(r['at'], 'type_return', 0.12)
        elif k in ('bars',):
            for b in p['bars']: cue(b['at'], 'data_in', 0.15)
        elif k == 'profile':
            for r in p['rows']: cue(r['at'], 'data_in', 0.13)
        elif k == 'collage':
            for j in range(4): cue(s['at'] + 0.36 * j, 'cam_click', 0.12)
        elif k == 'title':
            cue(p['a'], 'tech_hit', 0.22)
    return cues


def save(vo_end, vo_off=4.0, tail=6.0):
    """Close the last shot, write shots.json and sfx_cues.json. vo_end = when the voiceover ends."""
    for i, s in enumerate(S):
        s['end'] = S[i + 1]['at'] if i + 1 < len(S) else round(vo_end + tail, 2)
        for l in s['p'].get('lines', []):
            l.setdefault('out', round(s['end'] - 0.35, 2))
    total = round(vo_off + S[-1]['end'], 2)
    CASE.mkdir(parents=True, exist_ok=True)
    (CASE / 'shots.json').write_text(json.dumps({'voOff': vo_off, 'total': total, 'shots': S}, indent=0))
    sfx_dir = ROOT / 'studio' / 'public' / 'case' / 'sfx'
    have = (lambda n: (sfx_dir / f'{n}.wav').exists()) if any(sfx_dir.glob('*.wav')) else (lambda n: True)
    cues = cues_for(S, vo_off, have)
    (CASE / 'sfx_cues.json').write_text(json.dumps(cues))
    print(f'shots {len(S)}  cues {len(cues)}  total {total}s')
    return total
