"""EcoBuddy toy Singapore: builds the scene from open geodata and renders it in headless Blender (bpy + Cycles).

  python island.py --base base.json --hdb hdb.json --out DIR --width 2400              one picture
  python island.py --base base.json --hdb hdb.json --out DIR --width 16384 --chunks    2048 px chunks (cC_rR.png)

World units are kilometres. X = east, Y = north, land surface at z = 0, so the contract formula
u=(lng-103.590)/0.510, v=(1.490-lat)/0.345 holds for every ground point.
"""
import argparse, json, math, os, random, sys, time
import bpy, bmesh
import numpy as np
import mapbox_earcut as earcut
import shapely
from shapely.geometry import shape, Polygon, MultiPolygon, LineString, MultiLineString, Point, box as sbox
from shapely.ops import unary_union
from shapely.prepared import prep
from scipy import ndimage
from PIL import Image, ImageDraw

LNG0, LNG1, LAT0, LAT1 = 103.590, 104.100, 1.145, 1.490
KW, KH = 56.756, 38.148
TILT = math.radians(35)
SEA_Z = -0.42
random.seed(7); rng = np.random.default_rng(7)

def X(lng): return (np.asarray(lng) - (LNG0 + LNG1) / 2) / (LNG1 - LNG0) * KW
def Y(lat): return (np.asarray(lat) - (LAT0 + LAT1) / 2) / (LAT1 - LAT0) * KH
def km(g): return shapely.transform(g, lambda a: np.column_stack([X(a[:, 0]), Y(a[:, 1])]))
def P(lat, lng, z=0.0): return (float(X(lng)), float(Y(lat)), z)
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lin(hexs):
    h = hexs.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)
def soft(g, r): return g.buffer(r).buffer(-2 * r).buffer(r)

# ------------------------------------------------------------------ materials
def mat(name, col, rough=.55, spec=.35, emit=0.0, coat=0.0, vcol=None, objcol=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(col), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    src = None
    if vcol:
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = vcol; src = a.outputs['Color']
    if objcol:
        a = nt.nodes.new('ShaderNodeObjectInfo'); src = a.outputs['Color']
    if src: nt.links.new(src, b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Strength'].default_value = emit
        if src: nt.links.new(src, b.inputs['Emission Color'])
        else: b.inputs['Emission Color'].default_value = (*lin(col), 1)
    return m

def ramp(nt, stops, interp='EASE'):
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = interp
    e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for el, (p, c) in zip(e, stops): el.position = p; el.color = (*lin(c), 1)
    return r

def math_node(nt, op, a, b=None, c=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if hasattr(v, 'links'): nt.links.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    return n.outputs[0]

def mix_rgb(nt, fac, a, b):
    n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'
    for sock, v in ((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b)):
        if hasattr(v, 'links'): nt.links.new(v, sock)
        else: sock.default_value = v
    return n.outputs[2]

# ------------------------------------------------------------------ geometry
COL = None
def add(ob):
    COL.objects.link(ob); return ob

def slab(name, geom, top, thick, bevel, material, res=5):
    """Rounded slab as one mesh. Outer edge stays on the outline; the top edge curves in by `bevel`."""
    geom = geom.simplify(.002).segmentize(.06); V, F = [], []; n = 0
    prof = [(0, top - thick)] + [(bevel * (1 - math.cos(t)), top - bevel + bevel * math.sin(t)) for t in np.linspace(0, math.pi / 2, res + 1)]
    for p in polys(geom):
        p = shapely.geometry.polygon.orient(p)
        for ring in (p.exterior, *p.interiors):
            c = np.asarray(ring.coords)[:-1, :2]; m = len(c)
            if m < 3: continue
            e = np.roll(c, -1, 0) - c; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); nr = np.column_stack([-e[:, 1], e[:, 0]])
            v = nr + np.roll(nr, 1, 0); l = np.linalg.norm(v, axis=1, keepdims=True); v = v / np.maximum(l, 1e-6) * np.minimum(2 / np.maximum(l, 1e-6), 1.25)
            i = np.arange(m); k = np.roll(i, -1)
            for lv, (d, z) in enumerate(prof):
                V.append(np.column_stack([c + v * d, np.full(m, z)]))
                if lv: a, b = n + (lv - 1) * m, n + lv * m; F += [np.column_stack([i + a, k + a, k + b]), np.column_stack([i + a, k + b, i + b])]
            n += m * len(prof)
    ob = mesh_from(name, np.vstack(V), np.vstack(F), material, smooth=True); cap = flat(name + '-top', geom.buffer(-bevel * .96), top - .0004, material)
    if cap: cap.parent = ob
    return ob

def prism_arrays(items):
    """items: (polygon, z0, z1, wall rgb, roof rgb) -> one merged mesh with corner colours."""
    V, F, C = [], [], []; n = 0
    for p, z0, z1, wc, rc in items:
        rings = [np.asarray(r.coords)[:-1, :2] for r in (shapely.geometry.polygon.orient(p).exterior, *shapely.geometry.polygon.orient(p).interiors)]
        rings = [r for r in rings if len(r) >= 3]
        if not rings: continue
        flat = np.vstack(rings); ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
        tri = earcut.triangulate_float64(flat, ends).reshape(-1, 3).astype(np.int64)
        if len(tri) == 0: continue
        m = len(flat)
        a, b, c = flat[tri[:, 0]], flat[tri[:, 1]], flat[tri[:, 2]]
        flip = ((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])) < 0
        tri[flip] = tri[flip][:, ::-1]
        V.append(np.column_stack([flat, np.full(m, z1)])); F.append(tri + n); C.append(np.tile(rc, (len(tri), 1)))
        if z0 is not None:
            V.append(np.column_stack([flat, np.full(m, z0)])); s = 0
            for r in rings:
                i = np.arange(len(r)) + s; j = np.roll(i, -1); s += len(r)
                w = np.vstack([np.column_stack([i + m, j + m, j]), np.column_stack([i + m, j, i])]) + n
                F.append(w); C.append(np.tile(wc, (len(w), 1)))
            n += m
        n += m
    return np.vstack(V), np.vstack(F), np.vstack(C)

def mesh_from(name, V, F, material, C=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, 'f').ravel())
    me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', np.asarray(F, 'i').ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F), dtype='i') * 3)
    if C is not None:
        at = me.attributes.new('col', 'FLOAT_COLOR', 'FACE')
        at.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).astype('f').ravel())
    me.materials.append(material); me.update(calc_edges=True); me.validate()
    if smooth: me.shade_smooth()
    return add(bpy.data.objects.new(name, me))

def tidy(geom):
    """drop slivers and stray points that make bad faces"""
    return MultiPolygon([p for p in polys(geom.buffer(0).buffer(-.0015).buffer(.0015).simplify(.0008)) if p.area > 2e-5])

def flat(name, geom, z, material, thick=None):
    if thick is None:   # big tops: constrained Delaunay, no holes or sliver overlaps
        T = [np.asarray(t.exterior.coords)[:3, :2] for p in tidy(geom).geoms for t in shapely.constrained_delaunay_triangles(p).geoms]
        if not T: return None
        T = np.array(T); a, b, c = T[:, 0], T[:, 1], T[:, 2]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
        T = np.where((cr < 0)[:, None, None], T[:, ::-1], T)[abs(cr) > 1e-9]; V = np.column_stack([T.reshape(-1, 2), np.full(len(T) * 3, z)])
        return mesh_from(name, V, np.arange(len(V)).reshape(-1, 3), material)
    it = [(p, None if thick is None else z - thick, z, (1, 1, 1), (1, 1, 1)) for p in polys(geom) if p.area > 1e-6]
    if it:
        V, F, _ = prism_arrays(it); return mesh_from(name, V, F, material)

# primitives for landmarks -------------------------------------------------
def bm_ob(name, bm, material, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(material)
    if smooth: me.shade_smooth()
    ob = add(bpy.data.objects.new(name, me)); ob.location = loc; ob.rotation_euler = rot; return ob
def block(w, d, h, loc, material, rot=(0, 0, 0), bev=.012):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co.x *= w; v.co.y *= d; v.co.z = (v.co.z + .5) * h
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, .45 * min(w, d, h)), segments=3, affect='EDGES', profile=.5)
    return bm_ob('block', bm, material, loc, rot, smooth=False)
def cone(r1, r2, h, loc, material, rot=(0, 0, 0), seg=32):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
    for v in bm.verts: v.co.z += h / 2
    ob = bm_ob('cone', bm, material, loc, rot, smooth=False)
    for p in ob.data.polygons: p.use_smooth = len(p.vertices) == 4
    return ob
def ball(r, loc, material, sc=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=r)
    ob = bm_ob('ball', bm, material, loc, rot); ob.scale = sc; return ob
def tube(pts, r, material, cyclic=False):
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = cyclic; s.use_smooth = True
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    cu.materials.append(material); return add(bpy.data.objects.new('tube', cu))

# ------------------------------------------------------------------ data
def load(a):
    if not a.base:   # stand-in outline until the real geodata is ready
        o = [(103.61,1.24),(103.64,1.20),(103.70,1.29),(103.78,1.27),(103.85,1.26),(103.93,1.30),(104.03,1.32),(104.03,1.36),(103.98,1.39),(103.90,1.42),(103.82,1.47),(103.77,1.45),(103.70,1.44),(103.64,1.34)]
        land = km(Polygon(o)); rnd = lambda la, ln, r: km(Point(ln, la).buffer(r))
        blocks = [(shapely.affinity.rotate(sbox(x, y, x + .11, y + .025), random.choice([0, 90, 30])), random.choice([4, 12, 16, 25, 40]))
                  for x, y in ((random.uniform(-10, 18), random.uniform(-3, 6)) for _ in range(2500))]
        return dict(land=land, other=None, water=rnd(1.38, 103.80, .012), forest=rnd(1.36, 103.80, .03), parks=rnd(1.31, 103.815, .008),
                    airport=rnd(1.35, 103.99, .02), runways=None, terminals=None, major=km(LineString([(103.65,1.32),(103.85,1.33),(103.99,1.34)])), minor=None, hdb=blocks)
    import geodata
    return geodata.load(a.base, a.hdb, a.extra, km)

# ------------------------------------------------------------------ scene
def distance_image(land, other, pad=6.0, px=.016):
    """Distance to the coast in km as a float image: R = Singapore, G = neighbours."""
    w, h = int((KW + 2 * pad) / px), int((KH + 2 * pad) / px)
    def field(g):
        im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
        for p in polys(g):
            for k, r in enumerate((p.exterior, *p.interiors)):
                c = np.asarray(r.coords)[:, :2]
                if len(c) > 2: d.polygon([tuple(q) for q in np.column_stack([(c[:, 0] + KW / 2 + pad) / px, (KH / 2 + pad - c[:, 1]) / px])], fill=0 if k else 255)
        if not im.getbbox(): return np.full((h, w), 99, 'f')
        return ndimage.gaussian_filter((ndimage.distance_transform_edt(np.asarray(im) == 0) * px).astype('f'), 1.5)
    d1 = field(land); d2 = field(other) if other is not None else np.full((h, w), 99, 'f')
    far = ndimage.gaussian_filter(np.minimum(d1, d2 + .6), .5 / px)
    buf = np.stack([d1, d2, far, np.ones_like(d1)], -1)[::-1].astype('f')
    img = bpy.data.images.new('coast', w, h, float_buffer=True, is_data=True); img.pixels.foreach_set(buf.ravel()); img.pack()
    return img, pad

def sea_material(img, pad):
    m = bpy.data.materials.new('sea'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    g = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping'); nt.links.new(g.outputs['Position'], mp.inputs['Vector'])
    mp.inputs['Scale'].default_value = (1 / (KW + 2 * pad), 1 / (KH + 2 * pad), 1); mp.inputs['Location'].default_value = (.5, .5, 0)
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; t.extension = 'EXTEND'; nt.links.new(mp.outputs[0], t.inputs['Vector'])
    s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs['Color'], s.inputs[0]); d1, d2, far = s.outputs[0], s.outputs[1], s.outputs[2]
    noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = .55; noise.inputs['Detail'].default_value = 1.0
    nt.links.new(g.outputs['Position'], noise.inputs['Vector']); nz = math_node(nt, 'SUBTRACT', noise.outputs[0], .5)
    depth = math_node(nt, 'DIVIDE', math_node(nt, 'MULTIPLY_ADD', nz, .9, far), 9.0)
    r = ramp(nt, [(0, '#43ccff'), (.08, '#2fb2ff'), (.26, '#2795fb'), (.58, '#2172f2'), (1, '#1f5ae8')]); nt.links.new(depth, r.inputs[0])
    # shallow-water glow and two soft toy ripples that follow the coast
    wob = math_node(nt, 'MULTIPLY_ADD', nz, .22, d1)
    glow = math_node(nt, 'POWER', 2.718, math_node(nt, 'MULTIPLY', math_node(nt, 'MAXIMUM', d1, 0.0), -5.5))
    c = mix_rgb(nt, math_node(nt, 'MULTIPLY', glow, .85), r.outputs[0], (*lin('#a9f6ff'), 1))
    def ring(at, w, amt):
        q = math_node(nt, 'DIVIDE', math_node(nt, 'SUBTRACT', wob, at), w)
        return math_node(nt, 'MULTIPLY', math_node(nt, 'POWER', 2.718, math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', q, q), -1.0)), amt)
    for at, w, amt in ((.40, .030, .34), (.78, .034, .16), (1.22, .040, .07)):
        c = mix_rgb(nt, ring(at, w, amt), c, (*lin('#dffcff'), 1))
    # long soft swells far from shore
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Y'; wv.inputs['Scale'].default_value = .22
    wv.inputs['Distortion'].default_value = 5; wv.inputs['Detail'].default_value = 1; wv.inputs['Detail Scale'].default_value = .5
    nt.links.new(g.outputs['Position'], wv.inputs['Vector'])
    c = mix_rgb(nt, math_node(nt, 'MULTIPLY', math_node(nt, 'POWER', wv.outputs[1], 4.0), .05), c, (*lin('#7fdcff'), 1))
    nt.links.new(c, b.inputs['Base Color']); nt.links.new(c, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .16
    b.inputs['Roughness'].default_value = .5; b.inputs['Specular IOR Level'].default_value = .2
    return m

def land_material(c1, c2, name, scale=.16, emit=.05):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    g = nt.nodes.new('ShaderNodeNewGeometry'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 1.5
    nt.links.new(g.outputs['Position'], n.inputs['Vector'])
    r = ramp(nt, [(.36, c1), (.64, c2)]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    b.inputs['Roughness'].default_value = .6; b.inputs['Specular IOR Level'].default_value = .25
    return m

def puff_mesh(name, balls, material):
    bm = bmesh.new()
    for x, y, z, r in balls:
        q = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
        for v in q['verts']: v.co.x += x; v.co.y += y; v.co.z += z
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(material); me.shade_smooth(); return me

def trees(area, spacing, size, avoid, colours, material):
    kinds = [puff_mesh('t1', [(0, 0, .8, 1), (.85, -.15, .55, .7), (-.7, -.3, .5, .72)], material),
             puff_mesh('t2', [(0, 0, .9, 1), (.3, -.75, .45, .66), (-.8, .1, .55, .75), (.75, .3, .6, .7)], material),
             puff_mesh('t3', [(0, 0, .95, 1.05)], material)]
    n = 0; pa = prep(area); pav = prep(avoid) if avoid is not None and not avoid.is_empty else None
    x0, y0, x1, y1 = area.bounds; j = 0; y = y0
    while y < y1:
        x = x0 + (spacing / 2 if j % 2 else 0)
        while x < x1:
            q = Point(x + random.uniform(-.3, .3) * spacing, y + random.uniform(-.3, .3) * spacing)
            if pa.contains(q) and not (pav and pav.intersects(q)):
                s = size * random.uniform(.72, 1.25); ob = bpy.data.objects.new('tree', random.choices(kinds, (3, 3, 2))[0])
                ob.location = (q.x, q.y, 0); ob.scale = (s, s, s * random.uniform(.85, 1.1)); ob.rotation_euler.z = random.uniform(0, 6.28)
                ob.color = (*lin(random.choice(colours)), 1); COL.objects.link(ob); n += 1
            x += spacing
        y += spacing * .866; j += 1
    return n

PASTEL = ['#fff0ba', '#ffd2a6', '#ffbfbf', '#b9deff', '#d3c6ff', '#ffe894', '#b9f2e2', '#ffc7a0']
def hdb_items(blocks, avoid):
    items = []; pav = prep(avoid) if avoid is not None else None
    for p, st in blocks:
        q = p.simplify(.004).buffer(.008, join_style='mitre', mitre_limit=2)
        c = q.centroid; cell = (int(c.x // .55), int(c.y // .55)); k = random.Random(hash(cell)); fam = [k.choice(PASTEL), k.choice(PASTEL), '#fffaf0']
        base = np.array(lin(random.Random(int(c.x * 4000) * 7919 + int(c.y * 4000)).choice(fam)))
        h = max(st, 2) * .0030 * 1.9
        for part in polys(q): items.append((part, -.01, h, tuple(base * .72), tuple(base * .95)))
    return items

def scaled(fn, lat, lng, k):
    """build something at its true place, then enlarge it around its foot"""
    before = set(COL.objects); fn(); root = bpy.data.objects.new('group', None); COL.objects.link(root); x, y, _ = P(lat, lng); root.location = (x, y, 0); root.scale = (k, k, k)
    for o in set(COL.objects) - before - {root}:
        o.parent = root; o.location.x -= x; o.location.y -= y
        if o.type == 'CURVE':
            for sp in o.data.splines:
                for q in sp.points: q.co = (q.co[0] - x, q.co[1] - y, q.co[2], 1)
            o.location = (0, 0, 0)

def landmarks(M):
    w, cr, blue, sky, coral, lime, mint, navy, yel, lil = (M[k] for k in ('white', 'cream', 'blue', 'sky', 'coral', 'lime', 'mint', 'navy', 'yellow', 'lilac'))
    # Marina Bay Sands: three towers and the sky boat
    x, y, _ = P(1.2836, 103.8607); a = math.radians(-24); S = 2.75; ca, sa = math.cos(a), math.sin(a)
    for t in (-.115, 0, .115):
        for off, lean in ((-.017, .10), (.017, -.10)):
            block(.062 * S, .026 * S, .20 * S, (x + (t * ca - off * sa) * S, y + (t * sa + off * ca) * S, 0), M['glass'] if off < 0 else w, (lean, 0, a), .008)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=16, radius=1)
    for v in bm.verts:
        v.co.x *= .20 * S; v.co.y *= .036 * S; v.co.z = max(min(v.co.z, .35), -1) * .022 * S
    bm_ob('skypark', bm, w, (x, y, .212 * S), (0, 0, a))
    for t in (-.13, -.05, .03, .11): ball(.012 * S, (x + t * ca * S, y + t * sa * S, .225 * S), mint)
    # Supertrees
    x, y, _ = P(1.2806, 103.8655); G = 1.45
    for dx, dy, h in ((-.10, .10, .34), (.10, .12, .30), (.0, -.05, .42), (.20, -.03, .34), (-.17, -.12, .28)):
        px, py = x + dx * G, y + dy * G; h *= 1.25; cone(.042, .022, h, (px, py, 0), M['magenta']); cone(.024, .060, .07, (px, py, h - .07), M['magenta'], seg=20)
        ring = [(px + .135 * math.cos(t), py + .135 * math.sin(t), h + .030) for t in np.linspace(0, 2 * math.pi, 33)[:-1]]; tube(ring, .015, lime, True)
        tube([(px + .092 * math.cos(t), py + .092 * math.sin(t), h + .018) for t in np.linspace(0, 2 * math.pi, 33)[:-1]], .008, lil, True)
        for t in np.linspace(0, 2 * math.pi, 17)[:-1]: tube([(px + q * math.cos(t), py + q * math.sin(t), h - .05 + .08 * (q / .135) ** .6) for q in (.02, .05, .09, .135)], .0075, M['magenta'])
    def merlion():
        # Merlion: body, tail, head with mane and a water spout
        x, y, _ = P(1.2868, 103.8545); cone(.12, .11, .03, (x, y, 0), sky); cone(.075, .045, .20, (x, y, .02), w); ball(.075, (x, y, .10), w, (1, .9, 1.2))
        ball(.082, (x, y, .27), M['mane'], (1.05, .9, 1.05)); ball(.062, (x + .02, y - .035, .275), w); ball(.03, (x + .05, y - .075, .262), w)
        for ex in (-.004, .042): ball(.010, (x + ex, y - .094, .292), navy)
        for ex in (-.055, .065): ball(.024, (x + ex, y - .01, .345), M['mane'])
        tube([(x - .03, y + .02, .05), (x - .11, y + .02, .06), (x - .15, y + .01, .12), (x - .13, y, .18)], .024, w); ball(.04, (x - .125, y, .20), sky, (1.2, .5, .8))
        tube([(x + .07 + .16 * t, y - .09 - .06 * t, .255 + .05 * t - .30 * t * t) for t in np.linspace(0, 1, 12)], .014, sky)
    scaled(merlion, 1.2868, 103.8545, 1.5)
    # Singapore Flyer
    x, y, _ = P(1.2894, 103.8631); R = .36; cz = R + .10; tilt = math.radians(12)
    pt = lambda r, t: (x + r * math.cos(t) * math.cos(tilt), y + r * math.cos(t) * math.sin(tilt), cz + r * math.sin(t))
    tube([pt(R, t) for t in np.linspace(0, 2 * math.pi, 65)[:-1]], .015, w, True); tube([pt(R * .88, t) for t in np.linspace(0, 2 * math.pi, 65)[:-1]], .007, sky, True)
    cols = [coral, yel, lime, sky, lil]
    for i, t in enumerate(np.linspace(0, 2 * math.pi, 15)[:-1]): ball(.027, pt(R + .02, t), cols[i % 5]); tube([pt(.02, t), pt(R, t)], .0045, w)
    ball(.034, (x, y, cz), coral)
    for dx in (-.13, .13): tube([(x + dx * 1.4, y - .05, 0), (x, y - .02, cz)], .016, w); tube([(x + dx * 1.4, y + .07, 0), (x, y + .02, cz)], .016, w)
    block(.46, .15, .04, (x, y, 0), cr)
    def tower():
        # Changi control tower
        x, y, _ = P(1.35917, 103.98933); cone(.10, .09, .04, (x, y, 0), cr); cone(.050, .034, .40, (x, y, .02), w)
        cone(.045, .105, .07, (x, y, .40), w); cone(.105, .105, .05, (x, y, .47), M['glass']); cone(.112, .085, .03, (x, y, .52), w); cone(.009, .006, .12, (x, y, .55), coral); ball(.016, (x, y, .67), coral)
    scaled(tower, 1.35917, 103.98933, 1.5)
    def port():
        # Jurong container port: stacks and quay cranes
        x, y, _ = P(1.3059, 103.7193); boxes = [coral, blue, yel, mint, sky, lil]
        for i in range(7):
            for j in range(4):
                for k in range(random.randint(1, 3)): block(.115, .052, .046, (x - .42 + i * .13, y + .05 + j * .078, k * .047), random.choice(boxes), bev=.005)
        for i in range(4):
            cx, cy = x - .36 + i * .24, y - .08
            for dx in (-.045, .045):
                for dy in (-.035, .035): block(.013, .013, .21, (cx + dx, cy + dy, 0), coral, bev=.003)
            block(.12, .10, .018, (cx, cy, .15), coral, bev=.004); block(.022, .40, .02, (cx, cy - .08, .21), coral, bev=.004); block(.05, .05, .035, (cx, cy + .06, .22), w, bev=.006)
            tube([(cx, cy + .02, .31), (cx, cy - .26, .23)], .005, w); block(.016, .016, .10, (cx, cy + .02, .21), coral, bev=.003)
    scaled(port, 1.3059, 103.7193, 1.35)

def plane(lat, lng, ang, M):
    x, y, _ = P(lat, lng); root = bpy.data.objects.new('plane', None); root.location = (x, y, .06); root.rotation_euler.z = math.radians(ang); root.scale = (1.5,) * 3; COL.objects.link(root); c = random.choice((M['coral'], M['blue'], M['yellow'], M['lilac']))
    made = [ball(.034, (0, 0, 0), M['white'], (4.2, 1, 1))]
    for sg in (-1, 1):
        for (a, b, w0, w1, m) in ((.03, -.045, .085, .035, M['white']), (-.105, -.13, .035, .02, c)):
            l = .16 if m is M['white'] else .055; q = Polygon([(a, 0), (a - w0, 0), (b - w1, sg * l), (b, sg * l)]); V, F, _ = prism_arrays([(q, -.006, .006, (1, 1, 1), (1, 1, 1))]); made.append(mesh_from('wing', V, F, m))
    fin = Polygon([(-.09, 0), (-.135, 0), (-.150, .075), (-.125, .075)]); V, F, _ = prism_arrays([(fin, -.006, .006, (1, 1, 1), (1, 1, 1))]); f = mesh_from('fin', V[:, [0, 2, 1]], F, c); made.append(f)
    for o in made: o.parent = root

def ship(lat, lng, ang, M, kind):
    x, y, _ = P(lat, lng, 0); z = SEA_Z; root = bpy.data.objects.new('ship', None); root.location = (x, y, z); root.rotation_euler.z = math.radians(ang); COL.objects.link(root); made = []
    def hull(L, W, H, m):
        p = Polygon([(-L / 2, -W / 2), (L * .3, -W / 2), (L / 2, 0), (L * .3, W / 2), (-L / 2, W / 2)]).buffer(W * .12)
        return slab('hull', p, H, H + .03, min(.02, W * .15), m)
    if kind == 'cargo':
        made.append(hull(.95, .19, .09, random.choice([M['coral'], M['navy'], M['blue']])))
        for i in range(5):
            for j in (-.045, .045):
                for k in range(random.randint(1, 2)): made.append(block(.11, .07, .05, (-.18 + i * .118, j, .09 + k * .05), random.choice([M['coral'], M['yellow'], M['mint'], M['sky'], M['lilac']]), bev=.006))
        made.append(block(.09, .15, .15, (-.36, 0, .09), M['white'])); made.append(cone(.022, .02, .07, (-.36, 0, .24), M['coral']))
    else:
        made.append(hull(.30, .10, .04, M['white'])); made.append(tube([(0, 0, .03), (0, 0, .33)], .006, M['cream']))
        for s, m in ((1, M['white']), (-1, M['coral'])):
            V = [(0.012 * s, 0, .07), (.13 * s, .0, .07), (.012 * s, 0, .32)]; made.append(mesh_from('sail', np.array(V), np.array([[0, 1, 2]]), m))
    for o in made: o.parent = root

def build(a):
    global COL
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; COL = sc.collection
    d = load(a); land = d['land']; other = d['other']
    M = {k: mat(k, c, .32, .5, .06, .35) for k, c in dict(white='#ffffff', cream='#fff4c4', blue='#2f6bff', sky='#7fdcff', coral='#ff7546', lime='#c8ff3d', mint='#49df72',
         navy='#101831', yellow='#ffd23f', lilac='#b79cff', magenta='#e36bb4', mane='#ffe9b8', glass='#58b7ff').items()}
    # sea
    img, pad = distance_image(land, other); me = bpy.data.meshes.new('sea'); s = 60
    me.from_pydata([(-s, -s, SEA_Z), (s, -s, SEA_Z), (s, s, SEA_Z), (-s, s, SEA_Z)], [], [(0, 1, 2, 3)]); me.materials.append(sea_material(img, pad)); add(bpy.data.objects.new('sea', me))
    # neighbours: quiet blue shapes, clearly not the play area
    if other is not None and not other.is_empty: slab('neighbours', soft(other, .10), -.14, .34, .09, mat('neighbour', '#74aaf5', .7, .15, .05))
    # land with a rounded sand edge, water cut out
    water = d['water']
    if water is not None: water = water.intersection(land.buffer(-.10))   # always keep a bank between lake and sea
    body = land.difference(water) if water is not None else land; body = soft(body.buffer(0), .032)
    ms = mat('sand', '#ffeeb8', .6, .3, .08); main = MultiPolygon([p for p in polys(body.buffer(-.046).buffer(.046)) if p.area > .15]); slab('sand', main, -.012, .50, .062, ms)
    small = MultiPolygon([p for p in polys(body.difference(main.buffer(.004)).buffer(-.03).buffer(.03)) if p.area > .008]); slab('sand-small', small, -.013, .50, .028, ms)
    grass = soft(unary_union([main.buffer(-.066), MultiPolygon([p for p in polys(small) if p.area > .03]).buffer(-.04)]), .012); slab('grass', grass, 0, .10, .030, land_material('#c4f06a', '#93e67c', 'grass'))
    if water is not None: flat('lakes', water.buffer(.03), -.045, mat('lake', '#38b9ff', .08, .6, .22, .6))
    gp = d['parks']; forest = d['forest']
    if forest is not None and not forest.is_empty: flat('forest', forest.intersection(grass), .003, land_material('#6fd97a', '#53cb78', 'forestm', .5))
    if gp is not None and not gp.is_empty: flat('parks', gp.intersection(grass), .004, land_material('#8be583', '#6bdb80', 'parkm', .5))
    # airfields and roads
    if d['airport'] is not None and not d['airport'].is_empty: flat('airport', d['airport'].intersection(grass), .005, mat('apron', '#dcecc0', .7, .2, .05))
    if d.get('runways') is not None and not d['runways'].is_empty: flat('runways', d['runways'].buffer(.045, cap_style='flat').intersection(grass), .009, mat('runway', '#9fb2cc', .7, .2, .05))
    if d.get('runways') is not None:
        dash = [shapely.line_interpolate_point(l, np.arange(.12, l.length - .1, .16)) for l in getattr(d['runways'], 'geoms', [d['runways']])]
        flat('dashes', unary_union([LineString([p, shapely.line_interpolate_point(l, l.project(p) + .07)]).buffer(.007, cap_style='flat') for l, D in zip(getattr(d['runways'], 'geoms', [d['runways']]), dash) for p in D]), .012, mat('dash', '#ffffff', .6, .2, .1))
    if d['terminals'] is not None:
        it = [(p.buffer(.012), 0, .075, (.72, .82, .95), (1, 1, 1)) for p in polys(d['terminals'])]; V, F, C = prism_arrays(it); mesh_from('terminals', V, F, mat('terminal', '#ffffff', .35, .4, .06, .3, vcol='col'), C)
    road = mat('road', '#fff3c9', .6, .25, .07); road2 = mat('road2', '#f4f2b4', .6, .25, .06); roads = []
    if d['minor'] is not None: g = d['minor'].buffer(.013); roads.append(g); flat('roads2', g, .008, road2, .03)
    if d['major'] is not None: g = d['major'].buffer(.032); roads.append(g); flat('roads', g, .013, road, .045)
    ru = unary_union(roads) if roads else None
    # HDB towns
    if d['hdb']:
        V, F, C = prism_arrays(hdb_items(d['hdb'], None)); mesh_from('hdb', V, F, mat('hdbm', '#ffffff', .45, .4, .07, .15, vcol='col'), C)
    # trees: never on roads or homes
    built = unary_union([p.buffer(.03) for p, _ in d['hdb']]) if d['hdb'] else None
    keep = unary_union([g for g in (ru.buffer(.045) if ru is not None else None, built, d['airport'].buffer(.02) if d['airport'] is not None else None) if g is not None])
    leaf = mat('leaf', '#46cf70', .55, .3, .07, .1, objcol=True); inner = grass.buffer(-.04); n = 0
    if forest is not None: n += trees(forest.intersection(inner), .118, .062, keep, ['#3fc56e', '#34b868', '#55d275', '#46cc70', '#2fae66'], leaf)
    if gp is not None: g = gp.intersection(inner); n += trees(g.difference(forest) if forest is not None else g, .15, .050, keep, ['#5bd876', '#49cf72', '#7be37e', '#3fc56e'], leaf)
    landmarks(M)
    for la, ln, ang in ((1.3665, 103.9815, 65), (1.3450, 103.9925, 245), (1.3500, 103.9812, 20), (1.3590, 103.9955, 110), (1.3705, 103.9945, 200)): plane(la, ln, ang, M)
    for q in d.get('ships', []): ship(*q, M, 'cargo')
    for q in d.get('boats', []): ship(*q, M, 'boat')
    # light: warm key from the west-south-west, blue-white sky fill
    su = bpy.data.lights.new('key', 'SUN'); su.energy = 2.45; su.angle = math.radians(9); su.color = (1, .965, .89)
    so = add(bpy.data.objects.new('key', su)); so.rotation_euler = (math.radians(24), math.radians(-38), 0)
    wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; bg = wo.node_tree.nodes['Background']; bg.inputs[0].default_value = (.80, .90, 1, 1); bg.inputs[1].default_value = .52
    # camera: orthographic, looking north, 35 degrees off vertical
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = KW; cam.clip_start = 1; cam.clip_end = 300
    co = add(bpy.data.objects.new('cam', cam)); D = 90; co.location = (0, -math.sin(TILT) * D, math.cos(TILT) * D); co.rotation_euler = (TILT, 0, 0); sc.camera = co
    print(f'scene: {len(d["hdb"])} HDB blocks, {n} trees, {len(sc.objects)} objects', flush=True)
    return sc

def setup(sc, w, samples):
    sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
    try:
        pr.compute_device_type = 'METAL'; pr.refresh_devices()
        for dv in pr.devices: dv.use = dv.type == 'METAL'
        sc.cycles.device = 'GPU'
    except TypeError: sc.cycles.device = 'CPU'
    c = sc.cycles; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 3; c.diffuse_bounces = 2; c.glossy_bounces = 1; c.transmission_bounces = 0; c.caustics_reflective = False; c.caustics_refractive = False
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; r = sc.render
    r.resolution_x = w; r.resolution_y = round(w * KH * math.cos(TILT) / KW); r.resolution_percentage = 100; r.use_persistent_data = True
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 15; r.filter_size = 1.3
    return r.resolution_x, r.resolution_y

def region(sc, W, H, x0, y0, x1, y1, path):
    r = sc.render; r.use_border = True; r.use_crop_to_border = True
    r.border_min_x = x0 / W; r.border_max_x = x1 / W; r.border_min_y = 1 - y1 / H; r.border_max_y = 1 - y0 / H
    r.filepath = path; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); A = ap.add_argument
    A('--base'); A('--hdb'); A('--extra'); A('--out', default='.'); A('--width', type=int, default=2400); A('--samples', type=int, default=48)
    A('--chunks', action='store_true'); A('--only', default=''); A('--crop', default=''); A('--blend', default=''); A('--name', default='view.png')
    a = ap.parse_args(); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.makedirs(a.out, exist_ok=True)
    t = time.time(); sc = build(a); W, H = setup(sc, a.width, a.samples); print(f'built in {time.time() - t:.0f}s, image {W}x{H}', flush=True)
    if a.blend: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.blend), compress=True)
    out = os.path.abspath(a.out)
    if a.chunks:
        setup(sc, 2400, 64); region(sc, 2400, 1321, 0, 0, 2400, 1321, f'{out}/overview.png'); print('overview done', flush=True); setup(sc, a.width, a.samples)
        S, PAD = 2048, 32
        for r in range(math.ceil(H / S)):
            for c in range(math.ceil(W / S)):
                f = f'{out}/c{c}_r{r}.png'
                if (a.only and f'{c}_{r}' not in a.only.split(',')) or os.path.exists(f): continue
                x0, y0, x1, y1 = c * S, r * S, min(W, c * S + S), min(H, r * S + S); X0, Y0, X1, Y1 = max(0, x0 - PAD), max(0, y0 - PAD), min(W, x1 + PAD), min(H, y1 + PAD)
                t = time.time(); region(sc, W, H, X0, Y0, X1, Y1, f'{out}/_tmp.png'); im = Image.open(f'{out}/_tmp.png')
                assert im.size == (X1 - X0, Y1 - Y0), (im.size, (X1 - X0, Y1 - Y0))
                im.crop((x0 - X0, y0 - Y0, x1 - X0, y1 - Y0)).save(f); print(f'chunk {c}_{r} {time.time() - t:.0f}s', flush=True)
    elif a.crop:
        x0, y0, x1, y1 = map(int, a.crop.split(',')); region(sc, W, H, x0, y0, x1, y1, f'{out}/{a.name}')
    else:
        t = time.time(); sc.render.filepath = f'{out}/{a.name}'; bpy.ops.render.render(write_still=True); print(f'render {time.time() - t:.0f}s', flush=True)
