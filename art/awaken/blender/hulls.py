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
