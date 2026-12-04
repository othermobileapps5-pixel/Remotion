"""AQSh interstate yo'llari -> bot/yollar.json (qor xaritasi uchun). Manba: Natural Earth 10m roads (public domain)."""
import json, math, sys, urllib.request
URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_roads.geojson'
d = json.load(urllib.request.urlopen(URL, timeout=300))
f0 = d['features'][0]['properties']; print('MAYDONLAR', list(f0.keys()))

def dp(pts, eps):  # Douglas-Peucker
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1e-12
    i_max, d_max = 0, 0
    for i in range(1, len(pts)-1):
        p = pts[i]; dd = abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0]) / L
        if dd > d_max: i_max, d_max = i, dd
    if d_max <= eps: return [a, b]
    return dp(pts[:i_max+1], eps)[:-1] + dp(pts[i_max:], eps)

out = {}
for f in d['features']:
    p = f['properties']
    if p.get('sov_a3') != 'USA': continue
    lvl = str(p.get('level') or ''); pre = str(p.get('prefix') or '')
    if 'Interstate' not in lvl and pre != 'I': continue
    nom = str(p.get('name') or p.get('label') or '').strip()
    if not nom or 'BUS' in nom.upper() or nom.endswith('B'): continue
    nom = 'I-' + nom.replace('I-', '').replace('I', '').strip()
    g = f['geometry']; lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
    for ln in lines:
        s = [[round(x, 3), round(y, 3)] for x, y in dp([c[:2] for c in ln], 0.005)]
        if len(s) > 1: out.setdefault(nom, []).append(s)
print('YOLLAR', len(out), sorted(out, key=lambda k: -sum(len(x) for x in out[k]))[:30])
s = json.dumps(out, separators=(',', ':'))
open(sys.argv[1] if len(sys.argv) > 1 else 'yollar.json', 'w').write(s); print('HAJM', len(s))
