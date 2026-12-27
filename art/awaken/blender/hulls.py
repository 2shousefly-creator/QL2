"""Hull shapes shared by the ships."""
from forge import *


def hull(stations, mat, keel, deck=None, sheer=.05, line=0.0, foot=None, thick=.03):
    """Lofted boat hull. Stations are (z, deck half width, deck height, chine
    half width, chine height, keel height) from stern to bow. The bottom is
    painted `keel` up to the chine and `foot` colours a band above it."""
    top, band, low = [], [], []
    for z, w, y, cw, cy, ky in stations:
        m = lambda t: (cw + (w - cw) * t, cy + (y - cy) * t)
        a, b, c = m(0), m(.28), m(1)
        top.append((z, b, c))
        band.append((z, a, b))
        low.append((z, (0, ky), a))
    for s in both:
        for rows, paint_, n in ((top, mat, 3), (band, foot or mat, 1), (low, keel, 2)):
            grid = []
            for z, a, b in rows:
                grid.append([(s * (a[0] + (b[0] - a[0]) * i / n), a[1] + (b[1] - a[1]) * i / n, z) for i in range(n + 1)])
            skin_open(grid, paint_)
    first, last = stations[0], stations[-1]
    # Transom.
    z, w, y, cw, cy, ky = first
    solid([(s * a, h, z + d) for s in both for a, h in ((w, y), (cw, cy), (.001, ky)) for d in (0, .02)], mat)
    if deck:
        for (z0, w0, y0, *_), (z1, w1, y1, *_) in zip(stations, stations[1:]):
            solid([(s * w, y - sheer + d, z) for s in both for z, w, y in ((z0, w0, y0), (z1, w1, y1)) for d in (0, -.02)], deck)


def skin_open(rows, mat):
    """Open sheet seen from both sides, through a hair of thickness."""
    bm = bmesh.new()
    grid = [[bm.verts.new(P(*p)) for p in row] for row in rows]
    for a, b in zip(grid, grid[1:]):
        for i in range(len(a) - 1):
            try:
                bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.0005)
    middle = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    # Face away from the centre line of the boat.
    turn = sum(f.normal.dot(Vector((f.calc_center_median().x, 0, -.05))) * f.calc_area() for f in bm.faces if (f.normal_update() or True))
    if turn < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new('sheet')
    bm.to_mesh(mesh)
    bm.free()
    return add(mesh, mat)


def rail(points, height=.13, mat=None, r=.009, every=1):
    top = [(x, y + height, z) for x, y, z in points]
    wire(top, r, mat, 4)
    wire([(x, y + height * .5, z) for x, y, z in points], r * .7, mat, 4)
    for x, y, z in points[::every]:
        cyl((x, y - .01, z), (x, y + height, z), r, mat, n=4)


def ringbuoy(x, y, z, r, mat, band, yaw=0, pitch=0, roll=0):
    with placed(x, y, z, yaw, pitch=pitch, roll=roll):
        rows = []
        for i in range(17):
            a = TAU * i / 16
            c = Vector((math.sin(a) * r, 0, math.cos(a) * r))
            o = c.normalized()
            rows.append([tuple(c + o * .028 * math.cos(q) + Vector((0, .028 * math.sin(q), 0))) for q in (TAU * j / 7 for j in range(7))])
        surface(rows, mat, caps=False)
        for i in range(4):
            a = TAU * i / 4 + .4
            box(math.sin(a) * r, 0, math.cos(a) * r, .066, .066, .05, band, yaw=a + math.pi / 2)


SEGMENTS = dict(zip('0123456789', ('abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg')))


def number(put, text, k, mat, lift=.01):
    """Pennant number out of bars. `put(a, b, h)` maps a point of the face, `a`
    to the reader's right and `b` up, onto the hull."""
    t = .15
    bars = {'a': (0, 1 - t, .56, 1), 'g': (0, .5 - t / 2, .56, .5 + t / 2), 'd': (0, 0, .56, t), 'f': (0, .5, t, 1), 'e': (0, 0, t, .5), 'b': (.56 - t, .5, .56, 1), 'c': (.56 - t, 0, .56, .5)}
    wide = len(text) * .8 - .24
    for i, c in enumerate(text):
        for q in SEGMENTS[c]:
            x0, y0, x1, y1 = bars[q]
            solid([put((x + i * .8 - wide / 2 - (.2 if c == '1' else 0)) * k, (y - .5) * k, h) for x in (x0, x1) for y in (y0, y1) for h in (0, lift)], mat)


def pad_deck(z, y, r, mat, line):
    """Landing circle with its letter, painted on the deck."""
    surface([[(q * math.sin(TAU * i / 28), y + d, z + q * math.cos(TAU * i / 28)) for i in range(28)] for q, d in ((r * .9, 0), (r, 0), (r, .006), (r * .9, .006), (r * .9, 0))], line, caps=False)
    for s in both:
        box(s * r * .3, y + .004, z, r * .13, .008, r * .95, mat)
    box(0, y + .004, z, r * .6, .008, r * .13, mat)


def ciws(x, y, z, yaw, s, white, dark, metal, eye):
    """Close-in gun under the white dome of its own radar."""
    with placed(x, y, z, yaw, s):
        cyl((0, 0, 0), (0, .07, 0), .15, dark, .13, n=14)
        for q in both:
            solid([(q * a, h, d) for a, h, d in ((.07, .07, -.1), (.07, .07, .09), (.07, .3, -.06), (.07, .3, .05), (.12, .07, -.09), (.12, .07, .08), (.11, .29, -.05), (.11, .29, .04))], white, .006)
        box(0, .18, .02, .13, .13, .2, dark, .01)
        cyl((0, .19, .1), (0, .2, .2), .05, metal, n=8)
        for i in range(3):
            a = TAU * i / 3
            cyl((.022 * math.sin(a), .195 + .022 * math.cos(a), .16), (.022 * math.sin(a), .212 + .022 * math.cos(a), .42), .014, dark, n=6)
        cyl((0, .27, -.01), (0, .45, -.01), .105, white, n=14)
        ball(0, .45, -.01, .105, .1, .105, white, 14, 8)
        cyl((0, .295, -.01), (0, .315, -.01), .109, eye, n=14)


def cells(x, y, z, columns, rows, size, lid, other, dark, line):
    """Vertical launch cells: square lids in a low armoured coaming."""
    step = size * 1.16
    box(x, y + .02, z, columns * step + .05, .05, rows * step + .05, dark, .008)
    for i in range(columns):
        for j in range(rows):
            a, b = x + (i - (columns - 1) / 2) * step, z + (j - (rows - 1) / 2) * step
            box(a, y + .052, b, size, .024, size, other if (i + j) % 3 == 2 else lid, .006)
            box(a, y + .066, b, size * .62, .006, size * .1, line)
