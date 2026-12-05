"""Timeline review server: open the edit on a tablet/phone/laptop on your home network, adjust it, save.

    python tools/timeline_server.py [port]        (run tools/timeline_thumbs.py first)

Edits are written to timeline/edits.json (full edited shots + sfx cues + notes); every save also keeps a
timestamped copy in timeline/history/. Review them with tools/timeline_diff.py.
WARNING: there is no password. Anyone on the same network can open and edit. Use it only on a network you trust.
"""
import json, os, re, socket, sys, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path

R = Path(__file__).resolve().parents[1]
CASE = 'case'
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
TL = R / 'timeline'
PAGE = R / 'tools' / 'timeline_page.html'
EDITS = TL / 'edits.json'
(TL / 'history').mkdir(parents=True, exist_ok=True)

TYPES = {'.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.html': 'text/html; charset=utf-8',
         '.json': 'application/json'}


def original():
    E = json.load(open(R / f'studio/src/{CASE}/shots.json', encoding='utf-8'))
    cues = json.load(open(R / 'studio/src/case/sfx_cues.json', encoding='utf-8')) if (R / 'studio/src/case/sfx_cues.json').exists() else []
    wp = R / 'studio/src/case/words.json'
    words = json.load(open(wp, encoding='utf-8')) if wp.exists() else []
    kit = sorted(p.stem for p in (R / 'studio/public/case/sfx').glob('*.wav'))
    imgs = sorted(p.stem for p in (R / f'studio/public/{CASE}/img').glob('*.jpg'))
    clips = sorted(p.stem for p in (R / 'studio/public/case/vid').glob('*.mp4'))
    return {'case': CASE, 'voOff': E['voOff'], 'total': E['total'], 'shots': E['shots'],
            'cues': [{'t': c[0], 'name': c[1], 'vol': c[2], 'align': c[3]} for c in cues],
            'words': words, 'kit': kit, 'imgs': imgs, 'clips': clips, 'notes': {}, 'beds': beds(E['total'])}


def beds(total):
    cfg = R / 'studio/src/case/audio.json'
    if not cfg.exists():
        return []
    b = json.load(open(cfg, encoding='utf-8'))['beds']
    return [{'name': Path(n).stem, 'a': at, 'b': (b[i + 1][1] if i + 1 < len(b) else total)} for i, (n, at, _) in enumerate(b)]


class H(BaseHTTPRequestHandler):
    def log_message(self, fmt, *a):
        if 'save' in (a[0] if a else ''):
            sys.stdout.write('%s  %s\n' % (time.strftime('%H:%M:%S'), fmt % a))

    def send(self, code, body, ctype='application/json', extra=None):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def file(self, p):
        if not p.is_file():
            return self.send(404, b'not found', 'text/plain')
        size = p.stat().st_size
        ctype = TYPES.get(p.suffix.lower(), 'application/octet-stream')
        rng = self.headers.get('Range')
        m = re.match(r'bytes=(\d*)-(\d*)', rng or '')
        if m:
            a = int(m.group(1)) if m.group(1) else max(0, size - int(m.group(2)))
            b = int(m.group(2)) if m.group(1) and m.group(2) else size - 1
            b = min(b, size - 1, a + 8 * 1024 * 1024 - 1)
            self.send_response(206)
            self.send_header('Content-Range', f'bytes {a}-{b}/{size}')
            n = b - a + 1
        else:
            a, n = 0, size
            self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Length', str(n))
        self.send_header('Cache-Control', 'max-age=3600' if ctype.startswith('image') else 'no-store')
        self.end_headers()
        with open(p, 'rb') as f:
            f.seek(a)
            left = n
            try:
                while left > 0:
                    chunk = f.read(min(1 << 20, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
            except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
                pass

    def do_GET(self):
        u = self.path.split('?')[0]
        if u in ('/', '/index.html'):
            return self.file(PAGE)
        if u == '/data':
            d = original()
            d['original'] = {'shots': d['shots'], 'cues': d['cues']}
            if EDITS.exists():
                e = json.load(open(EDITS, encoding='utf-8'))
                d.update({k: e[k] for k in ('shots', 'cues', 'notes') if k in e})
                d['savedAt'] = e.get('savedAt')
            return self.send(200, json.dumps(d).encode())
        m = re.fullmatch(r'/(thumbs|media)/([\w.\-]+)', u)
        if m:
            return self.file(TL / m.group(1) / m.group(2))
        if u == '/video':
            return self.file(TL / 'proxy.mp4')
        self.send(404, b'not found', 'text/plain')

    def do_POST(self):
        if self.path != '/save':
            return self.send(404, b'not found', 'text/plain')
        n = int(self.headers.get('Content-Length', 0))
        if n > 20 * 1024 * 1024:
            return self.send(413, b'{"ok":false}')
        try:
            e = json.loads(self.rfile.read(n))
            out = {'savedAt': time.strftime('%Y-%m-%d %H:%M:%S'), 'shots': e['shots'], 'cues': e['cues'],
                   'notes': e.get('notes', {})}
        except Exception:
            return self.send(400, b'{"ok":false}')
        txt = json.dumps(out, indent=1, ensure_ascii=False)
        EDITS.write_text(txt, encoding='utf-8')
        (TL / 'history' / time.strftime('edits_%Y%m%d_%H%M%S.json')).write_text(txt, encoding='utf-8')
        print(time.strftime('%H:%M:%S'), 'saved edits ->', EDITS)
        self.send(200, json.dumps({'ok': True, 'savedAt': out['savedAt']}).encode())


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except Exception:
        return '127.0.0.1'
    finally:
        s.close()


if __name__ == '__main__':
    srv = ThreadingHTTPServer(('0.0.0.0', PORT), H)
    print(f'\n  Timeline for "{CASE}" is running.')
    print(f'  On your iPad (same Wi-Fi), open Safari and go to:  http://{lan_ip()}:{PORT}')
    print(f'  On this PC:  http://localhost:{PORT}')
    print('  Leave this window open while you edit. Ctrl+C stops it.\n')
    srv.serve_forever()
