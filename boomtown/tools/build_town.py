#!/usr/bin/env python3
"""Turns open map data into ../town-data.js.

Inputs (working directory): building/place/segment/water.json, extracted from the Overture Maps
2026-12-16 release for the Princeton area, and pts_<district>.npy, LiDAR points (x, y, z, class) in
metres from ORIGIN, from the USGS Delaware Valley HD 2015 survey. Needs numpy, scipy, shapely.
"""
import json, math, base64, sys, re
import numpy as np
from scipy import ndimage as nd
from shapely import wkb, contains_xy
from shapely.geometry import Point, box
import shapely

LON, LAT = -74.6595, 40.3503
KX, KY = 111320 * math.cos(math.radians(LAT)), 110990
def geom(h): return shapely.transform(wkb.loads(bytes.fromhex(h)), lambda a: np.c_[(a[:, 0] - LON) * KX, (a[:, 1] - LAT) * KY])
B = [(geom(b['geometry']), b) for b in json.load(open('building.json'))]
PL = [(geom(p['geometry']), (p['names'] or {}).get('primary') or '') for p in json.load(open('place.json'))]
SEG = [(geom(r['geometry']), r) for r in json.load(open('segment.json'))]
WAT = [geom(r['geometry']) for r in json.load(open('water.json'))]

# Building styles: (x, y) inside or beside the footprint, wall style, label, joke, options.
# Wall styles: brick, dark (brown brick), paint (white brick), clap (clapboard), stucco, stone (fieldstone),
# lime (limestone), tudor, conc (concrete), steel. Labelled entries become named landmarks.
D = {
 'nassau': dict(name='Nassau Street', blurb='Lower Pyne, the Gate, Record Exchange', c=(10, -28), size=(140, 128), ang=20, s=1, budget=2800, b=[
   (-12, -51, 'tudor', 'Lower Pyne', 'Tudor? More like two-door. Now no door.', dict(roof='slate')),
   (-40, -52, 'lime', '90 Nassau', 'Withdrawn.', {}),
   (39, 36, 'conc', 'Record Exchange', 'A smash hit. Straight off the charts.', {}), (55, -17, 'brick', 'Labyrinth Books', 'Plot twist: no more shelves.', {}),
   (-57, -19, 'brick', None, None, {}), (44, 23, 'clap', None, None, {}), (69, -29, 'paint', None, None, {}), (30, -37, 'dark', None, None, {}), (-5, 129, 'brick', None, None, {})],
   signs=['Hamilton Jewelers', 'Small World Coffee', 'Labyrinth Books', 'Princeton Record Exchange', 'PNC Bank', 'Starbucks', 'Tiger Pizza', 'Jules Thin Crust', 'Bank of America Financial Center', 'Agricola Eatery', "Mamoun's Falafel", 'Nassau diner', 'tacoria - Princeton', 'Princeton University Store', 'LUMI Princeton', 'Junbi Matcha & Tea', 'The Little Chef Pastry Shop', 'Olives Deli & Bakery', 'Fleet Feet', 'Diesel & Duke', 'Princeton Tour Company']),
 'palmer': dict(name='Palmer Square', blurb='Nassau Inn, the green, the tiger', c=(-160, -34), size=(124, 156), ang=20, s=1.1, budget=3400, b=[
   (-167, 29, 'stone', 'Nassau Inn', 'Late checkout: denied.', dict(roof='slate')), (-125, 27, 'stone', None, None, {}), (-129, -12, 'brick', 'Triumph Brewing', 'Last call.', {}),
   (-187, -112, 'brick', '40-42 Nassau', 'Everything must go. Everything went.', {}), (-112, -52, 'brick', 'One Palmer Square', 'Zero Palmer Square.', dict(roof='slate')),
   (-197, -48, 'paint', 'The Bent Spoon block', 'Now it really is bent.', {}), (-125, 97, 'clap', 'Halo Pub', 'Rocky road, literally.', {}), (-167, -67, 'lime', None, None, {}), (-161, -81, 'brick', None, None, {}), (-255, -14, 'brick', None, None, {})],
   signs=['The Bent Spoon', 'Lindt', 'Nassau Inn', 'Yankee Doodle Tap Room', "Rojo's Roastery", 'Thomas Sweet Chocolate', "Winberie's Restaurant & Bar", 'Urban Outfitters', 'Halo Pub', 'jaZams', 'Triumph Restaurant & Brewery', "Olsson's Fine Foods", 'Teresa Caffe Princeton', 'Lilly Pulitzer', 'Dandelion', 'Ralph Lauren', 'Botari', 'La La Lobster', 'Brooks Brothers', 'Ann Taylor', 'Hermès Princeton', 'Princeton Soup and Sandwich Company']),
 'garden': dict(name='Garden Theatre', blurb="The cinema, PJ's, Bainbridge House", c=(128, 18), size=(112, 84), ang=20, s=.8, budget=2000, b=[
   (164, 43, 'brick', 'Garden Theatre', 'Roll credits.', {}), (162, 20, 'brick', 'Bainbridge House', 'Standing since 1766. Was.', dict(roof='shingle', noshop=1)), (152, 8, 'stucco', "PJ's Pancake House", 'Flat as a...', {}),
   (122, 18, 'brick', '140 Nassau', 'Leafy greens, scattered.', {}), (101, 5, 'dark', '136 Nassau', 'Toasted.', {}), (134, 4, 'paint', None, None, {}), (86, 97, 'brick', None, None, {}), (209, 60, 'stone', None, None, dict(prop=1))],
   signs=['The Princeton Garden Theatre', "PJ's Pancake House", 'Bainbridge House', 'Alfalfa', 'Maruichi Japanese Food & Deli', 'Panera Bread', 'House of Cupcakes', 'Frutta Bowls', 'illy Coffee At Earth\'s End Princeton', 'Princeton Academy of Art']),
 'camera': dict(name='Camera Shop', blurb='New York Camera, Thomas Sweet', c=(290, 45), size=(100, 86), ang=203.5, s=.75, budget=2000, b=[
   (305, 33, 'brick', 'New York Camera', "Say cheese! That's a wrap on this exposure.", dict(camera=1)), (289, 29, 'clap', '169 Nassau', 'Survey says: rubble.', {}), (278, 20, 'clap', '163 Nassau', 'Sold as is.', {}),
   (327, 39, 'paint', 'Thomas Sweet', 'Total meltdown.', {}), (302, 73, 'brick', '180 Nassau', 'Extra spicy.', {}), (289, 62, 'brick', '174 Nassau', 'Handled without care.', {}), (258, 55, 'stucco', '172 Nassau', 'Refill denied.', {}),
   (247, -11, 'dark', None, None, {}), (312, 80, 'brick', None, None, {}), (369, 113, 'brick', None, None, {}), (209, 60, 'stone', None, None, dict(prop=1))],
   signs=['New York Camera Of Princeton', 'Thomas Sweet Ice Cream', 'The UPS Store', 'CVS Pharmacy', 'Thai Delight', 'Nassau Sushi', 'Say Cheez', 'Mehek', 'Madras Dosa Company', 'Cosmo Bleu Salon', 'Citizens', 'Porta Via', 'Hedy Shepard Ltd', 'The Mint', 'Fruity Yogurt']),
 'monument': dict(name='Monument Park', blurb='Battle Monument, Morven', c=(-585, -240), size=(156, 128), ang=20, s=1.1, budget=2000, b=[
   (-536, -226, 'brick', 'Monument Hall', 'Meeting adjourned.', dict(roof='slate', noshop=1)), (-633, -280, 'cream', 'Morven', 'Five governors lived here. Zero can now.', dict(roof='shingle', noshop=1)), (-613, -236, 'clap', None, None, dict(noshop=1)), (-553, -181, 'brick', None, None, dict(noshop=1))], signs=[]),
 'dinky': dict(name='Dinky Station', blurb='The train, the Wawa, the arts complex', c=(32, -902), size=(124, 132), ang=19.4, s=1, budget=2100, b=[
   (41, -911, 'steel', 'Princeton Station', "Mind the gap. It's all gap.", {}), (57, -945, 'conc', 'The Wawa', 'Extra everything, coming right up.', {}), (-17, -840, 'lime', 'Arts Tower', 'Deconstructivism.', dict(noshop=1)),
   (-27, -888, 'lime', 'Wallace Theater', 'Brought the house down.', dict(noshop=1)), (23, -856, 'lime', 'Effron Music Building', 'Ended on a bass drop.', dict(noshop=1)), (116, -955, 'conc', None, None, {})], signs=['Wawa']),
 'lake': dict(name='Lake Carnegie', blurb='Washington Road bridge, the boathouse', c=(850, -1187), size=(190, 216), ang=-52.5, s=1.75, budget=2600, b=[
   (739, -1209, 'brick', 'Class of 1887 Boathouse', "Way enough! That's rowing for stop.", dict(roof='slate', noshop=1))], signs=[]),
}
SIGNNAMES = {'New York Camera Of Princeton': 'New York Camera', 'Princeton Record Exchange': 'Record Exchange', 'Bank of America Financial Center': 'Bank of America', 'The Princeton Garden Theatre': 'Garden', 'tacoria - Princeton': 'Tacoria',
 "illy Coffee At Earth's End Princeton": 'illy', 'Maruichi Japanese Food & Deli': 'Maruichi', 'Hermès Princeton': 'Hermès', 'Triumph Restaurant & Brewery': 'Triumph', 'Princeton Soup and Sandwich Company': 'Soup & Sandwich', 'Nassau diner': 'Nassau Diner', 'Teresa Caffe Princeton': 'Teresa Caffe',
 "Winberie's Restaurant & Bar": "Winberie's", 'Princeton University Store': 'U-Store', 'Thomas Sweet Ice Cream': 'Thomas Sweet', 'Thomas Sweet Chocolate': 'Thomas Sweet', 'LUMI Princeton': 'Lumi', 'Madras Dosa Company': 'Madras Dosa'}
POS = {'The Princeton Garden Theatre': (172, 18), 'Hamilton Jewelers': (-12, -58), 'Wawa': (45, -938)}
# LiDAR patches that are trees, terraces or the bridge deck, not buildings.
FALSE = [(273, 31), (255, 40), (120, 45), (41, -79), (-1, -864), (917, -1144), (746, -1159), (-564, -168), (-173, -13)]
WIDTH = dict(primary=11, secondary=10, tertiary=8, residential=7, unclassified=7, service=4, living_street=6, pedestrian=5, footway=2, path=2, steps=2)
b64 = lambda a: base64.b64encode(a.astype(np.uint8).tobytes()).decode()

def build(key, d):
    s = d['s']; a = math.radians(d['ang']); ex = np.array([math.cos(a), math.sin(a)]); ez = np.array([ex[1], -ex[0]])
    nx, nz = int(d['size'][0] / s), int(d['size'][1] / s); c = np.array(d['c'])
    to = lambda p: np.c_[((p - c) @ ex) / s + nx / 2, ((p - c) @ ez) / s + nz / 2]
    G = lambda g: shapely.transform(g, to)
    frame = box(0, 0, nx, nz)
    P = np.load(f'pts_{key}.npy').astype(float); P = P[P[:, 3] != 7]; q = to(P[:, :2]); ok = (q[:, 0] >= 0) & (q[:, 1] >= 0) & (q[:, 0] < nx) & (q[:, 1] < nz); P, q = P[ok], q[ok]
    ix, iz = q[:, 0].astype(int), q[:, 1].astype(int)
    # Bare ground: coarse minimum of class 2, smoothed.
    g = P[:, 3] == 2; cs = 8; gg = np.full((nz // cs + 1, nx // cs + 1), np.nan)
    for i, j, z in zip(iz[g] // cs, ix[g] // cs, P[g, 2]):
        if not gg[i, j] <= z: gg[i, j] = z
    idx = nd.distance_transform_edt(np.isnan(gg), return_distances=False, return_indices=True); gg = nd.gaussian_filter(gg[tuple(idx)], 1)
    h = (P[:, 2] - gg[iz // cs, ix // cs]) / s
    X, Z = np.meshgrid(np.arange(nx) + .5, np.arange(nz) + .5)
    ID = np.zeros((nz, nx), int); H = np.zeros((nz, nx)); meta = []; covered = np.zeros((nz, nx), bool)
    fps = sorted([(G(f), f, b) for f, b in B if G(f).intersects(frame)], key=lambda t: -t[1].area)
    for gf, f, b in fps:
        m = contains_xy(gf, X, Z) & (ID == 0)
        if f.area < 22 or m.sum() < 12 or m.sum() * s * s < .3 * f.area: continue
        covered |= m
        sel = m[iz, ix]; hs = h[sel]; tall = hs[hs > 1.8 / s]
        over = b.get('height') or 6
        if len(tall) < 20 or np.median(tall) < 2: hh = np.where(m, over / s, 0)
        else:
            hh = np.full((nz, nx), np.nan); srt = np.argsort(h[sel]); hh[iz[sel][srt], ix[sel][srt]] = np.sort(h[sel])   # highest return per cell
            med = np.median(tall); hi = np.percentile(tall, 97)
            bad = np.isnan(hh) | (hh < med * .45) | (hh > hi + 1) | ~m
            if bad.all() or (~bad).sum() < 6: hh = np.where(m, med, 0)
            else:
                k = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); hh = hh[tuple(k)]; hh = nd.median_filter(hh, 5)
        v = hh[m]; flat = np.percentile(v, 88) - np.percentile(v, 25) < 1.9 / s
        if flat: hh = np.where(m, np.median(v), 0)
        meta.append(dict(f=f, flat=bool(flat), style=None)); n = len(meta); ID[m] = n; H[m] = np.maximum(3, np.round(hh[m]))
    # Roofs the footprint data lacks: smooth, raised patches in the LiDAR surface.
    T = np.zeros((nz, nx)); np.maximum.at(T, (iz, ix), np.clip(h, 0, 45 / s)); T = nd.grey_closing(T, 3)
    rough = np.sqrt(np.maximum(0, nd.uniform_filter(T ** 2, 3) - nd.uniform_filter(T, 3) ** 2)) * s
    free = ~nd.binary_dilation(ID > 0, iterations=1); high = T > 2.6 / s
    lab, n = nd.label(nd.binary_opening(high & free & (rough < .7), np.ones((3, 3)))); lone = lab.copy(); areas = np.bincount(lab.ravel())
    for i in range(1, n + 1):
        m = lab == i
        if areas[i] * s * s < 38 or np.median(rough[m]) > .33: lone[m] = 0
    dist, idx = nd.distance_transform_edt(lone == 0, return_indices=True); grown = np.where((dist <= 2.3) & high & (ID == 0), lone[tuple(idx)], 0)
    grown[contains_xy(shapely.union_all([G(f).buffer((WIDTH.get(r.get('class'), 5) / 2 + 3.2) / s) for f, r in SEG if r['subtype'] == 'road' and r.get('class') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified')]), X, Z)] = 0
    for i in np.unique(grown[grown > 0]):
        m = grown == i; v = T[m & (lone == i)]
        if len(v) < 20: continue
        flat = np.percentile(v, 90) - np.percentile(v, 15) < 1.9 / s
        zz, xx = np.nonzero(m); cxz = [xx.mean() + .5 - nx / 2, zz.mean() + .5 - nz / 2]
        cells = shapely.union_all([box(x - .5, z - .5, x + 1.5, z + 1.5) for z, x in zip(zz, xx)])
        f = shapely.transform(cells, lambda a: c + ((a[:, :1] - nx / 2) * ex + (a[:, 1:] - nz / 2) * ez) * s)
        if any(f.distance(Point(p)) < 6 for p in FALSE) or m.sum() < 25: continue
        k = nd.distance_transform_edt(~(m & (lone == i)), return_distances=False, return_indices=True); t = nd.median_filter(T[tuple(k)], 3)
        meta.append(dict(f=f, flat=bool(flat), style=None)); ID[m] = len(meta); H[m] = np.maximum(3, np.round(np.median(v) if flat else t[m])); print('  + roof', [int(u) for u in (f.centroid.x, f.centroid.y)], int(f.area))
    # Styles
    for x, y, st, name, line, o in d['b']:
        p = Point(x, y); best = min(range(len(meta)), key=lambda i: meta[i]['f'].distance(p) + (99 if meta[i]['style'] else 0), default=None)
        if best is None or meta[best]['f'].distance(p) > 9: print('  no building for', name, x, y); continue
        meta[best].update(style=st, name=name, line=line, **o)
    bl = []
    for i, m in enumerate(meta):
        r = (i * 7919 + int(m['f'].area)) % 100; big = m['f'].area > 230
        st = m['style'] or ('brick' if r < (55 if big else 30) else 'dark' if r < 62 and big else 'paint' if r < 74 else 'clap' if not big else 'stucco' if r < 88 else 'lime')
        e = dict(st=st, flat=int(m['flat']), n=int((ID == i + 1).sum()))
        for k in ('name', 'line', 'roof', 'noshop', 'camera', 'prop'):
            if m.get(k): e[k] = m[k]
        bl.append(e)
    # Trees: tall returns outside footprints, one per local crown peak.
    out = ~nd.binary_dilation(ID > 0, iterations=max(1, int(1.2 / s))); water = np.zeros((nz, nx), bool)
    wp = []
    for w in WAT:
        gw = G(w)
        if gw.geom_type in ('Polygon', 'MultiPolygon') and gw.intersects(frame):
            water |= contains_xy(gw, X, Z)
            for pg in getattr(gw.intersection(frame), 'geoms', [gw.intersection(frame)]):
                if pg.geom_type == 'Polygon': wp.append([[round(u, 1) for u in p] for p in pg.simplify(.3).exterior.coords])
    C = np.zeros((nz, nx)); t = (h > 3.2 / s) & (h < 32 / s) & (P[:, 3] == 1); np.maximum.at(C, (iz[t], ix[t]), h[t]); C[~out | water] = 0
    rails = []
    lines, mask = [], np.zeros((nz, nx), bool)
    for f, r in SEG:
        gl = G(f)
        if r['subtype'] == 'rail' and gl.intersects(frame):
            for l in getattr(gl.intersection(frame), 'geoms', [gl.intersection(frame)]): rails.append([[round(u, 1) for u in p] for p in l.coords])
        if r['subtype'] == 'road' and gl.intersects(frame.buffer(5)):
            cl = r.get('class') or 'service'; w = WIDTH.get(cl, 5) / s; nm = (r.get('names') or {}).get('primary') or ''
            if nm.startswith('Palmer Square') or nm in ('Hulfish Street', 'Witherspoon Street'): w = 7.5 / s
            foot = cl in ('footway', 'path', 'steps', 'pedestrian', 'cycleway')
            gi = gl.intersection(frame.buffer(6))
            for l in getattr(gi, 'geoms', [gi]):
                if l.geom_type == 'LineString': lines.append([int(foot), round(w, 1), int(cl == 'service'), [[round(u, 1) for u in p] for p in l.simplify(.15).coords], int(r.get('subclass') == 'crosswalk'), nm])
            if not foot: mask |= contains_xy(gl.buffer(w / 2 + .5), X, Z)
    C = nd.gaussian_filter(C, .9 / s); C[mask & (C < 6 / s)] = 0; R = int(3.6 / s); pk = (C == nd.maximum_filter(C, 2 * R + 1)) & (C > 2.6 / s) & ~mask & (ID == 0) & ~water
    trees = []
    for z, x in np.argwhere(pk):
        nb = C[max(0, z - 7):z + 8, max(0, x - 7):x + 8]; hh = float(C[z, x]); r = min(4.6 / s, max(1.6 / s, math.sqrt((nb > hh * .55).sum() / math.pi) * .8))
        trees.append([int(x), int(z), int(min(hh * 1.1, 17 / s)), round(r, 1)])
    trees.sort(key=lambda t: -t[2]); trees = trees[:{'monument': 42, 'lake': 60}.get(key, 34)]
    shop = np.zeros((nz, nx), bool)          # walls that look onto a street
    main = nd.distance_transform_edt(~contains_xy(shapely.union_all([G(f).buffer(3 / s) for f, r in SEG if r['subtype'] == 'road' and r.get('class') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified')] or [Point(-99, -99)]), X, Z)) * s
    for z, x in np.argwhere(ID > 0):
        for dx, dz in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            u, w = x + dx, z + dz
            if 0 <= u < nx and 0 <= w < nz and not ID[w, u] and main[w, u] < 9: shop[z, x] = True
    # Signs: nearest street-facing wall to each business.
    signs = []; used = np.zeros((nz, nx), bool)
    for nm in d['signs']:
        c0 = [p for p, n in PL if n == nm and frame.contains(G(p))]
        if not c0: print('  no place', nm); continue
        pz = G(Point(*POS[nm]) if nm in POS else c0[0]); best = None
        txt = SIGNNAMES.get(nm, nm); L = max(5, min(int(9 / s), round((len(txt) * .62 + 1.5) / s ** .5)))
        for z in range(1, nz - 1):
            for x in range(1, nx - 1):
                if not ID[z, x] or abs(x - pz.x) + abs(z - pz.y) > 26 / s: continue
                for f, (dx, dz) in enumerate([(0, 1), (1, 0), (0, -1), (-1, 0)]):
                    if ID[z + dz, x + dx]: continue
                    ln = [(x + (i if dz else 0), z + (i if dx else 0)) for i in range(-(L // 2), L - L // 2)]
                    if any(not (0 < u < nx - 1 and 0 < w < nz - 1) for u, w in ln): continue
                    okc = sum(1 for u, w in ln if ID[w, u] and not ID[w + dz, u + dx] and not used[w, u]) / L
                    if okc < .75 or any(used[w, u] for u, w in ln): continue
                    sc = math.hypot(x - pz.x, z - pz.y) * s + main[min(nz - 1, max(0, z + dz * 3)), min(nx - 1, max(0, x + dx * 3))] * 2 + (1 - okc) * 20
                    if best is None or sc < best[0]: best = (sc, x, z, f, ln)
        if best and best[0] < (200 if nm == 'Wawa' else 60):
            _, x, z, f, ln = best; signs.append([txt, x, z, f, L]); [used.__setitem__((w, u), True) for u, w in ln]
        else: print('  no wall for', nm, best and best[0])
    pt = lambda x, y: [round(float(v), 1) for v in to(np.array([[x, y]], float))[0]]
    ex2 = {k: pt(*v) for k, v in dict(gate=(-17, -84), monument=(-539, -277), stop=(27, -928), bridgeA=(858, -1063), bridgeB=(975, -1216), tiger=(-176, -8)).items() if frame.contains(G(Point(*v)))}
    print(key, 'rails', rails, nx, nz, 'buildings', len(bl), 'maxH', int(H.max()), 'trees', len(trees), 'signs', len(signs), 'water', len(wp), ex2)
    return dict(id=key, name=d['name'], blurb=d['blurb'], budget=d['budget'], s=s, nx=nx, nz=nz, h=b64(H), b=b64(ID), bl=bl, trees=trees, lines=lines, rails=rails, shop=b64(np.packbits(shop)), water=wp, wmask=b64(np.packbits(water)) if wp else 0, signs=signs, at=ex2), ID, H

if __name__ == '__main__':
    if sys.argv[1] == 'join':
        open(sys.argv[2], 'w').write('// Generated by tools/build_town.py. Map data: OpenStreetMap contributors and Overture Maps (ODbL); LiDAR: USGS.\nconst TOWN = [\n' + ',\n'.join(open(f'out_{k}.json').read() for k in D) + '\n];\n'); sys.exit()
    k = sys.argv[1]; o, ID, H = build(k, D[k]); json.dump(o, open(f'out_{k}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    np.savez(f'prev_{k}.npz', ID=ID, H=H)
