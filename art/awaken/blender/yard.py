"""Materials and props shared by the Kháng Chiến buildings."""
from kit import *

both = (-1, 1)
concrete = material('concrete', 0x9b8f7b, .92, blocks=.92, streaks=.34, dust=.4, grime=.3, noise_scale=2.4, wear=.35, bare=0xbdb5a2, edge=.03, reach=.7, occlusion=1.15)
slab = material('slab', 0x84755f, .95, blocks=1.47, dust=.7, grime=.4, noise_scale=1.6, reach=.7, occlusion=1.0)
asphalt = material('asphalt', 0x4b4741, .95, dust=.55, grime=.5, noise_scale=1.5, reach=1.0, occlusion=1.5)
panels = material('panels', OXIDE, .6, wear=.7, blocks=.62, streaks=.4, camo=UMBER, camo2=SOOT, camo_scale=.8, dust=.3, grime=.35, noise_scale=2.5, edge=.03, reach=.7)
sheet = material('sheet', 0x51552f, .6, camo=0x7a2c1e, camo_scale=.62, ribs=('X', .17, .55), streaks=.5, wear=.3, dust=.4, grime=.5, noise_scale=1.8, reach=.7)
roofing = material('roofing', 0x7c2a1c, .7, ribs=('X', .2, .5), dust=.55, grime=.6, noise_scale=1.3, reach=.7)
rust = material('rust', 0x7d4629, .85, grime=.7, noise_scale=3, dust=.3, reach=.5)
hazard = material('hazard', 0xe0a72e, .7, stripes=(0x2b2c2d, .34), dust=.35, wear=.4)
hole = material('hole', 0x16181a, .9, dust=.12, reach=.9)
window = material('window', 0x1f4754, .14, dust=.12, grime=.5, noise_scale=1.1, reach=.35)
warm = material('warm', 0xffd48a, .5, glow=True)
paint, plain, red, steel, dark = KC.paint(), KC.plain(), KC.red(), KC.steel(), KC.dark()
rubber, canvas, lamp, yellow, wood = KC.rubber(), KC.canvas(), KC.lamp(), KC.yellow(), KC.wood()
net = material('net', 0x4c5230, .97, camo=0x7a3a26, camo_scale=3.2, grime=.8, noise_scale=9, dust=.2, reach=.4)


def barrel(x, y, z, mat, h=.36, r=.135):
    cyl((x, y, z), (x, y + h, z), r, mat, n=12)
    for t in (.33, .66):
        cyl((x, y + h * t - .012, z), (x, y + h * t + .012, z), r * 1.06, mat, n=12)
    cyl((x, y + h, z), (x, y + h + .012, z), r * .8, dark, n=10)


def crate(x, y, z, w, h, d, yaw=0, mat=None):
    with placed(x, y, z, yaw):
        box(0, h / 2, 0, w, h, d, mat or wood, .01)
        for s in both:
            box(s * w * .36, h / 2, 0, w * .12, h * 1.05, d * 1.05, mat or wood)


def floodlight(x, y, z, yaw=0):
    with placed(x, y, z, yaw):
        box(0, 0, 0, .26, .17, .11, dark, .012, pitch=.3)
        box(0, -.018, .062, .21, .12, .012, lamp, pitch=.3)


def fan(x, y, z, r):
    box(x, y + .11, z, r * 2.5, .22, r * 2.5, plain, .02)
    cyl((x, y + .22, z), (x, y + .27, z), r * 1.08, dark, n=16)
    cyl((x, y + .262, z), (x, y + .275, z), r * .93, hole, n=16)
    for k in range(4):
        box(x, y + .285, z, r * 1.8, .014, r * .24, steel, yaw=k * math.pi / 4)
    cyl((x, y + .27, z), (x, y + .31, z), r * .22, steel, n=8)


def railing(points, h=.3, step=.55):
    for (x0, y0, z0), (x1, y1, z1) in zip(points, points[1:]):
        n = max(1, round(math.dist((x0, z0), (x1, z1)) / step))
        for i in range(n + 1):
            t = i / n
            x, y, z = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t
            cyl((x, y, z), (x, y + h, z), .016, yellow, n=4)
        for q in (.55, 1):
            wire([(x0, y0 + h * q, z0), (x1, y1 + h * q, z1)], .016, yellow, 4)


def ladder(x, z, y0, y1, face=1, w=.26):
    for s in both:
        cyl((x + s * w / 2, y0, z), (x + s * w / 2, y1, z), .018, steel, n=4)
    n = int((y1 - y0) / .17)
    for i in range(n):
        y = y0 + (i + .5) * (y1 - y0) / n
        cyl((x - w / 2, y, z), (x + w / 2, y, z), .013, steel, n=4)


def dish(x, y, z, r, yaw=0, pitch=.7):
    cyl((x, y - r * .9, z), (x, y, z), r * .13, dark, n=8)
    with placed(x, y, z, yaw=yaw, pitch=pitch):
        rows = []
        for t in (.02, .35, .7, 1.0):
            rows.append([(r * t * math.cos(TAU * i / 18), r * t * math.sin(TAU * i / 18), r * .34 * t * t) for i in range(18)])
        rows += [[(p[0] * .97, p[1] * .97, p[2] - .03) for p in row] for row in reversed(rows)]
        surface(rows, panels_plain)
        cyl((0, 0, 0), (0, 0, r * .62), r * .03, dark, n=5)
        ball(0, 0, r * .62, r * .1, r * .1, r * .1, red, 8, 5)


panels_plain = material('dish', 0xb4ad93, .55, dust=.15, grime=.4, noise_scale=3, reach=.4)


def canopy(corners, sag, n=7, mat=None):
    """Draped camouflage net between four posts, with a ragged rim."""
    rng = np.random.default_rng(5)
    a, b, c, d = (np.array(p, float) for p in corners)
    rows = []
    for i in range(n):
        u = i / (n - 1)
        row = []
        for j in range(n):
            v = j / (n - 1)
            p = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
            p[1] -= sag * 16 * u * (1 - u) * v * (1 - v) * .8 + rng.uniform(0, .05)
            if i in (0, n - 1) or j in (0, n - 1):
                p[1] -= rng.uniform(.0, .16)
                p[0] += rng.uniform(-.06, .06)
                p[2] += rng.uniform(-.06, .06)
            row.append(tuple(p))
        rows.append(row)
    cloth_sheet(rows, mat or net, (0, -.03, 0))
    for p in corners:
        cyl((p[0], .1, p[2]), (p[0], p[1] + .04, p[2]), .03, steel, n=5)


def banner(x, y, z, w, h, yaw=0):
    rows = []
    with placed(x, y, z, yaw):
        for i in range(5):
            t = i / 4
            rows.append([(w * (s - .5), -h * t, .035 * math.sin(s * 7 + t * 2)) for s in (0, .25, .5, .75, 1)])
        cloth_sheet(rows, red, (0, 0, -.03))
        cyl((-w * .54, .01, 0), (w * .54, .01, 0), .022, dark, n=5)
        # Plain white star, the only emblem in the set.
        star = []
        for k in range(10):
            q = (.27 if k % 2 == 0 else .11) * w
            star.append((q * math.sin(k * TAU / 10), -h * .42 + q * math.cos(k * TAU / 10)))
        for k in range(10):
            (x0, y0), (x1, y1) = star[k], star[(k + 1) % 10]
            solid([(px, py, pz) for px, py in ((0, -h * .42), (x0, y0), (x1, y1)) for pz in (.045, .055)], panels_plain)


def tracks(half, length, width, wheels, links, y=.0):
    """Running gear for one tracked chassis. Returns nothing, adds to body."""
    top, r = .47, .125
    loop = [(.035, -length * .7), (.035, length * .7), (.16, length * .93), (.31, length), (.44, length * .93),
            (.47, length * .78), (.47, -length * .78), (.44, -length * .94), (.31, -length), (.16, -length * .93)]
    pts = [Vector((b, a, 0)) for a, b in loop]
    lens = [(pts[(i + 1) % len(pts)] - pts[i]).length for i in range(len(pts))]
    total = sum(lens)
    for s in both:
        x = s * half
        for i in range(wheels):
            z = -length * .66 + i * length * 1.32 / (wheels - 1)
            cyl((x - s * width * .4, .175, z), (x + s * width * .42, .175, z), r, rubber, n=12)
            cyl((x + s * width * .4, .175, z), (x + s * width * .52, .175, z), r * .62, plain, r * .42, n=10)
        for z in (-length * .9, length * .9):
            cyl((x - s * width * .4, .31, z), (x + s * width * .5, .31, z), .13, dark, n=9)
            cyl((x + s * width * .48, .31, z), (x + s * width * .56, .31, z), .07, plain, n=8)
        for k in range(links):
            d, i = total * k / links, 0
            while d > lens[i]:
                d -= lens[i]
                i += 1
            t = (pts[(i + 1) % len(pts)] - pts[i]).normalized()
            c = pts[i] + t * d
            box(x, c.y, c.x, width, .045, total / links * .74, rubber if k % 2 else dark, pitch=-math.atan2(t.y, t.x))
