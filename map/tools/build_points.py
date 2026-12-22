"""Join the cleaned lists in a data folder into map/points.js and map/services.js.

Usage: python3 build_points.py <data folder> <map folder>
Rejects rows that are incomplete or outside Singapore, joins repeats, prints a report.
"""
import datetime, glob, json, math, os, re, sys
from collections import Counter, defaultdict

CATS = ['bluebin', 'return', 'ewaste', 'lights', 'clothes', 'giveaway', 'furniture', 'food', 'cash', 'special']
data, out = sys.argv[1:3]
clean = lambda s: re.sub(r'\s+', ' ', str(s or '').replace('\u2014', '-')).strip()
link = lambda s: s if re.match(r'https?://\S+$', str(s or '')) else ''
rows, bad, services = [], Counter(), []

for path in sorted(glob.glob(os.path.join(data, '*.json'))):
    name = os.path.basename(path)
    if name.endswith('.facts.json'):
        continue
    for r in json.load(open(path)):
        if r.get('cat') not in CATS:
            bad[name, 'unknown category'] += 1
            continue
        if name.endswith('.services.json'):
            services.append({k: clean(r.get(k)) for k in ('cat', 'name', 'what', 'how', 'url', 'phone', 'source')})
            continue
        try:
            lat, lng = float(r['lat']), float(r['lng'])
        except (KeyError, TypeError, ValueError):
            bad[name, 'no location'] += 1
            continue
        if not (1.145 <= lat <= 1.490 and 103.590 <= lng <= 104.100):
            bad[name, 'outside Singapore'] += 1
        elif not clean(r.get('name')) or not link(r.get('source')):
            bad[name, 'no name or source'] += 1
        elif r.get('access') == 'service':
            bad[name, 'collection only'] += 1
        elif re.search(r'residents only|recycler depot', clean(r.get('note')), re.I):
            bad[name, 'not for family visits'] += 1
        else:
            rows.append({**r, 'lat': lat, 'lng': lng})

# A bin that takes bulbs is also a place for lights.
rows += [{**r, 'cat': 'lights'} for r in rows
         if r['cat'] == 'ewaste' and any(re.search(r'bulb|lamp|tube', str(a), re.I) for a in r.get('accepts') or [])]

# Same kind of point, same name, within about 25 m: keep the fuller record.
# Light bulb bins come from two official lists with different names, so those join on distance alone.
fullness = lambda r: sum(bool(r.get(k)) for k in ('address', 'postal', 'hours', 'note', 'url', 'photo', 'accepts'))
seen, kept, repeats = defaultdict(list), [], 0
for r in sorted(rows, key=fullness, reverse=True):
    key = r['cat'], '' if r['cat'] == 'lights' else clean(r['name']).lower()
    near = lambda q: math.hypot((q['lat'] - r['lat']) * 110574, (q['lng'] - r['lng']) * 111289) < 25
    if any(near(q) for q in seen[key]):
        repeats += 1
        continue
    seen[key].append(r)
    kept.append(r)

kept.sort(key=lambda r: (CATS.index(r['cat']), -r['lat'], r['lng'], clean(r['name'])))
sources, points = {}, []
for r in kept:
    src = (r['source'], clean(r.get('sourceDate')))
    extra = {'h': clean(r.get('hours')), 'a': [clean(a) for a in r.get('accepts') or []],
             'u': link(r.get('url')), 'p': link(r.get('photo')), 'n': clean(r.get('note'))}
    if r['cat'] == 'cash' and '2000' < src[1][:4] < '2024':
        extra['n'] = 'Old listing from %s. A grown-up should check it still runs.' % src[1][:4]
    if r['cat'] != 'bluebin' and 'check' not in extra['n'].lower() and '2000' < src[1][:4] < '2026':
        extra['n'] = (extra['n'] + ' Check before you go.').strip()  # older listing
    if r.get('access') == 'staff':
        extra['s'] = 1
    extra = {k: v for k, v in extra.items() if v}
    postal = re.sub(r'\D', '', str(r.get('postal') or ''))
    points.append([round(r['lng'], 5), round(r['lat'], 5), CATS.index(r['cat']), clean(r['name']), clean(r.get('address')),
                   postal.zfill(6) if 5 <= len(postal) <= 6 else '', sources.setdefault(src, len(sources)), extra or 0])

dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
host = lambda u: re.sub(r'^www\.', '', u.split('/')[2])
with open(os.path.join(out, 'points.js'), 'w') as f:
    f.write('// Built by map/tools/build_points.py. Do not edit by hand.\nwindow.ECO_POINTS={generated:%s,sources:%s,cats:%s,points:[\n' % (
        dump(datetime.date.today().isoformat()), dump([{'name': host(u), 'url': u, 'date': d} for u, d in sources]), dump(CATS)))
    f.write(',\n'.join(map(dump, points)) + '\n]};\n')
with open(os.path.join(out, 'services.js'), 'w') as f:
    f.write('// Built by map/tools/build_points.py. Load after guides.js.\nwindow.ECO_GUIDES&&(window.ECO_GUIDES.services=%s);\n' % dump(services))

count = Counter(CATS[p[2]] for p in points)
print('points', len(points), dict(count), '| repeats joined', repeats, '| services', len(services), '| sources', len(sources))
print('missing postal', sum(not p[5] for p in points), '| with photo', sum(bool(p[7]) and 'p' in p[7] for p in points))
for k, n in bad.items():
    print('rejected', k, n)
