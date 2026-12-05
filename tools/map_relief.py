"""Real-place map base for the 3D map shot (MapT): terrain relief + rivers/roads + named points.
  terrain: AWS Terrain Tiles (USGS 3DEP and other sources; see https://registry.opendata.aws/terrain-tiles/ for credits)
  roads, rivers, water: OpenStreetMap via Overpass (ODbL: credit "(c) OpenStreetMap contributors")
  points: OpenStreetMap Nominatim geocoder
Writes studio/public/case/map/relief.jpg and studio/src/case/map.json (SVG paths + points in the same pixel space).

usage:
  python tools/map_relief.py --bbox S W N E --point town="Springfield, Illinois" --point city="Chicago, Illinois" [--streets-around town] [--zoom 14]

Set MAP_USER_AGENT to something that identifies you (OSM usage policy), e.g. "my-doc-maps/1.0 (you@example.com)",
and keep requests light: the public Overpass and Nominatim servers are shared and rate-limited.
"""
import argparse, json, math, os, time, urllib.request
from pathlib import Path
import numpy as np
import requests
from PIL import Image
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument('--bbox', nargs=4, type=float, required=True, metavar=('S', 'W', 'N', 'E'))
ap.add_argument('--point', action='append', default=[], help='key="Place name" (repeatable)')
ap.add_argument('--streets-around', help='point key: also fetch small streets within ~3 km of it')
ap.add_argument('--zoom', type=int, default=14)
A = ap.parse_args()

ROOT = Path(__file__).resolve().parents[1]
OUTI = ROOT / 'studio' / 'public' / 'case' / 'map'; OUTI.mkdir(parents=True, exist_ok=True)
OUTJ = ROOT / 'studio' / 'src' / 'case' / 'map.json'
UA = {'User-Agent': os.environ.get('MAP_USER_AGENT', 'case-doc-studio-map/1.0')}
S, W, N, E = A.bbox
Z = A.zoom


def tile_xy(lon, lat, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


# ---- terrain ---------------------------------------------------------------------------
x0, y0 = tile_xy(W, N, Z); x1, y1 = tile_xy(E, S, Z)
tx0, ty0, tx1, ty1 = int(x0), int(y0), int(x1), int(y1)
cache = ROOT / '.cache' / 'terrain'; cache.mkdir(parents=True, exist_ok=True)
H = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256), np.float32)
for ty in range(ty0, ty1 + 1):
    for tx in range(tx0, tx1 + 1):
        f = cache / f'{Z}_{tx}_{ty}.png'
        if not f.exists():
            for k in range(4):
                try:
                    url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png'
                    f.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()); break
                except Exception as e:
                    print('retry', tx, ty, e); time.sleep(3)
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
        H[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
cx0, cy0 = int((x0 - tx0) * 256), int((y0 - ty0) * 256); cx1, cy1 = int((x1 - tx0) * 256), int((y1 - ty0) * 256)
H = H[cy0:cy1, cx0:cx1]
mpp = 40075016 * math.cos(math.radians((S + N) / 2)) / (256 * 2 ** Z)
gy, gx = np.gradient(ndimage.gaussian_filter(H, 0.8), mpp)
slope = np.arctan(np.hypot(gx, gy) * 1.6); aspect = np.arctan2(-gx, gy)
az, alt = math.radians(315), math.radians(38)
hs = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)
hn = (H - np.percentile(H, 2)) / (np.percentile(H, 98) - np.percentile(H, 2) + 1e-6)
v = 0.05 + 0.30 * hs ** 1.25 + 0.06 * np.clip(hn, 0, 1)
rgb = np.stack([v * 0.95, v * 0.96, v * 1.0], -1)
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(OUTI / 'relief.jpg', quality=92)
Hh, Ww = rgb.shape[:2]
print('relief', Ww, Hh, 'm/px', round(mpp, 1))


def px(lon, lat):
    x, y = tile_xy(lon, lat, Z)
    return round((x - tx0) * 256 - cx0, 1), round((y - ty0) * 256 - cy0, 1)


def overpass(q):
    for u in ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'] * 3:
        try:
            r = requests.post(u, data={'data': q}, headers=UA, timeout=300); r.raise_for_status(); return r.json()['elements']
        except Exception as e:
            print('overpass fail', u, str(e)[:80]); time.sleep(12)
    raise RuntimeError('overpass unavailable, try again later')


def geocode(q):
    r = requests.get('https://nominatim.openstreetmap.org/search', params={'q': q, 'format': 'json', 'limit': 1}, headers=UA, timeout=60)
    time.sleep(1.2)  # Nominatim policy: max 1 request per second
    j = r.json(); return (float(j[0]['lon']), float(j[0]['lat'])) if j else None


# ---- vectors + points -----------------------------------------------------------------
bb = f'{S},{W},{N},{E}'
els = overpass(f'[out:json][timeout:240];(way["natural"="water"]({bb});relation["natural"="water"]({bb});way["waterway"~"river|riverbank"]({bb}););out geom;')
els += overpass(f'[out:json][timeout:240];way["highway"~"^(motorway|trunk|primary|secondary)$"]({bb});out geom;')
pts = {}
for spec in A.point:
    k, q = spec.split('=', 1)
    g = geocode(q.strip('"')); print(k, g)
    if g: pts[k] = g
if A.streets_around and A.streets_around in pts:
    lo, la = pts[A.streets_around]; dl = 0.03
    els += overpass(f'[out:json][timeout:240];way["highway"~"^(tertiary|residential|unclassified)$"]({la - dl},{lo - dl * 1.3},{la + dl},{lo + dl * 1.3});out geom;')

d_of = lambda g, close=False: 'M' + 'L'.join('%s,%s' % px(p['lon'], p['lat']) for p in g) + ('Z' if close else '')
out = {'w': Ww, 'h': Hh, 'mpp': mpp, 'water': [], 'rivers': [], 'major': [], 'primary': [], 'minor': [], 'pts': {},
       'credit': 'TERRAIN: AWS TERRAIN TILES · MAP DATA: © OPENSTREETMAP'}
for e in els:
    t = e.get('tags', {})
    if e['type'] == 'way' and 'geometry' in e:
        h = t.get('highway')
        if h in ('motorway', 'trunk'): out['major'].append(d_of(e['geometry']))
        elif h in ('primary', 'secondary'): out['primary'].append(d_of(e['geometry']))
        elif h: out['minor'].append(d_of(e['geometry']))
        elif t.get('natural') == 'water': out['water'].append(d_of(e['geometry'], True))
        elif t.get('waterway'): out['rivers'].append(d_of(e['geometry']))
    elif e['type'] == 'relation' and t.get('natural') == 'water':
        for m in e.get('members', []):
            if m.get('role') == 'outer' and 'geometry' in m: out['water'].append(d_of(m['geometry']))
for k, g in pts.items():
    out['pts'][k] = px(*g)
OUTJ.write_text(json.dumps(out))
print({k: len(v) for k, v in out.items() if isinstance(v, (list, dict))})
