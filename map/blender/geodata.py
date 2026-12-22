"""Turns raw open data into shapely shapes in kilometres for island.py.

Folder (--base DIR) holds, all (c) OpenStreetMap contributors (ODbL) from the Overpass API unless noted:
  coast-land.json  land and neighbours, polygonised from way[natural=coastline](1.10,103.50,1.53,104.20)
  water.json       natural=water and landuse=reservoir       parks.json  parks, nature reserves, forest, aerodromes
  roads.json       motorway, trunk, primary, secondary       air.json   aeroway=runway and terminal
  hdb.json         HDB building footprints with storeys (HDB via data.gov.sg)
"""
import json, os, re
import shapely
from shapely.geometry import shape, Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union, polygonize, linemerge

def osm(path): return json.load(open(path))['elements']
def pts(e): return [(p['lon'], p['lat']) for p in e.get('geometry') or [] if p]
def area(e):
    if e['type'] == 'way':
        c = pts(e); return Polygon(c).buffer(0) if len(c) > 3 and c[0] == c[-1] else None
    ring = lambda role: unary_union(list(polygonize(unary_union([LineString(pts(m)) for m in e['members'] if m['type'] == 'way' and m['role'] == role and len(pts(m)) > 1] or [LineString()]))) or [Polygon()])
    g = ring('outer').difference(ring('inner')); return None if g.is_empty else g
def big(g, km2): return MultiPolygon([p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > km2])

def load(base, hdb, extra, km):
    f = lambda n: os.path.join(base, n)
    c = json.load(open(f('coast-land.json'))); land = shape(c['land']); other = shape(c['other'])
    # new Changi reclaimed land is Singapore too
    ch = box(104.018, 1.315, 104.055, 1.350); mine = [p for p in other.geoms if ch.contains(p.centroid)]
    land = unary_union([land, *mine]); other = MultiPolygon([p for p in other.geoms if p not in mine])
    land = km(land); other = km(other).intersection(box(-34, -26, 34, 26)); land = land.simplify(.004); other = big(other.simplify(.02), .02)
    W = [area(e) for e in osm(f('water.json')) if e.get('tags', {}).get('water') not in ('pool', 'fountain', 'drain', 'stream', 'moat')]
    water = km(unary_union([w for w in W if w is not None])).simplify(.004); water = big(water.buffer(-.012).buffer(.016).intersection(land), .035)
    P = osm(f('parks.json')); tag = lambda e: e.get('tags', {}); parks, forest, air = [], [], []
    for e in P:
        t = tag(e); g = area(e)
        if g is None: continue
        if t.get('aeroway') == 'aerodrome' or t.get('landuse') == 'military' or t.get('military') == 'airfield': air.append(g)
        elif t.get('landuse') in ('forest', 'meadow') or t.get('natural') == 'wood' or t.get('leisure') == 'nature_reserve': forest.append(g)
        else: parks.append(g)
    clean = lambda L, a: big(km(unary_union(L)).simplify(.006).buffer(-.012).buffer(.02).intersection(land).difference(water), a)
    air = clean(air, .1); forest = clean(forest, .03).difference(air); parks = clean(parks, .012).difference(air).difference(forest)
    major, minor = [], []
    for e in osm(f('roads.json')):
        t = tag(e)
        if t.get('tunnel') in ('yes',) or len(pts(e)) < 2: continue
        (major if t['highway'] in ('motorway', 'trunk') else minor).append(LineString(pts(e)))
    line = lambda L: km(linemerge(unary_union(L))).simplify(.004)
    A = osm(f('air.json')); runs = km(unary_union([LineString(pts(e)) for e in A if tag(e)['aeroway'] == 'runway']))
    term = km(unary_union([area(e) for e in A if tag(e)['aeroway'] == 'terminal'])).simplify(.004)
    H = []
    if hdb:
        for r in json.load(open(hdb)): H.append(hdb_row(r, km))
        H = [h for h in H if h]
    ships = [(1.232, 103.905, 12), (1.262, 103.975, -8), (1.205, 103.955, 160), (1.170, 103.870, 25), (1.245, 104.050, 170), (1.262, 103.655 + .035, 60), (1.175, 103.665, 35), (1.287, 104.075, 10)]
    boats = [(1.281, 103.915, 20), (1.291, 103.945, -15), (1.245, 103.868, 10), (1.407, 104.0, 30), (1.215, 103.852, 0), (1.300, 104.005, 10)]
    return dict(land=land, other=other, water=water, forest=forest, parks=parks, airport=air, runways=runs, terminals=term, major=line(major), minor=line(minor), hdb=H, ships=ships, boats=boats)

def hdb_row(r, km):
    """accepts {ring|rings|poly|coords|geometry, storeys|s|h} rows, dicts or [storeys, ring] lists"""
    if isinstance(r, list): a, b = (r[0], r[1]) if isinstance(r[0], (int, float)) else (r[1], r[0]); st, ring = a, b
    else:
        st = next((r[k] for k in ('storeys', 'floors', 's', 'h', 'storey', 'levels') if k in r), 12); ring = next((r[k] for k in ('ring', 'poly', 'rings', 'coords', 'p', 'footprint') if k in r), None)
        if ring is None and 'geometry' in r: g = shape(r['geometry']); ring = list((g.geoms[0] if hasattr(g, 'geoms') else g).exterior.coords)
    while isinstance(ring[0][0], (list, tuple)): ring = ring[0]
    if len(ring) < 3: return None
    g = km(Polygon([(q[0], q[1]) for q in ring]).buffer(0)); g = max(g.geoms, key=lambda q: q.area) if hasattr(g, 'geoms') else g
    return None if g.is_empty else (g, int(st or 12))
