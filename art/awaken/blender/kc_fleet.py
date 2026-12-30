"""Running gear, armour and stowage of the Kháng Chiến vehicles.

Welded and cast steel in three-tone field paint, logs, drums, nets and leaves,
with broad deep red bands to tell them from afar.
"""
from forge import *

GREEN = 0x4d5f2f
# Every type of vehicle wears field paint of its own, so that each is known by
# its colour long before its outline can be made out. A model names its tone in
# `state` before it imports this file: field, two patches, fittings, boxes.
TONES = {
    'jungle': (GREEN, 0x5e4327, 0x23271d, 0x5a5933, 0x434a28),
    'sand': (0xa39577, 0x6a583d, 0x6f7355, 0x7c7053, 0x5f5b41),
    'forest': (0x2c3b26, 0x40512b, 0x171d16, 0x36402a, 0x2a3322),
    'ash': (0x8b9079, 0x6a6e5a, 0x55604a, 0x6f745f, 0x595f4c),
    'autumn': (0x745b40, 0x4a5633, 0x33271b, 0x5f4c33, 0x494630),
    'slate': (0x39403f, 0x4a5150, 0x2a302f, 0x505856, 0x2f3534),
    'steppe': (0x6b7348, 0x857347, 0x39422a, 0x676a48, 0x4b5432),
}
tone_ = TONES[state.get('tone', 'jungle')]
paint = material('paint', tone_[0], .6, wear=.55, bare=0x8b8a74, dust=.32, camo=tone_[1], camo2=tone_[2], camo_scale=1.7, grime=.35, noise_scale=7, edge=.014, plates=(.46, .009))
plain = material('plain', tone_[3], .62, wear=.7, dust=.3, grime=.4, noise_scale=8, edge=.012)
green = material('green', tone_[4], .62, wear=.7, dust=.3, grime=.4, noise_scale=8, edge=.012)
red = material('red', 0xc3261a, .46, wear=.5, dust=.12, grime=.25, edge=.01)
steel = material('steel', 0x666b6d, .36, wear=.7, bare=0xcfccc0, dust=.2, grime=.45, edge=.01)
dark = material('dark', 0x2b2d2f, .48, wear=.6, bare=0x9b9a92, dust=.25, edge=.01)
rubber = material('rubber', 0x2c2a28, .92, dust=.6, dust_top=.8)
track = material('track', 0x55504a, .55, wear=.8, bare=0xb0a898, dust=.55, dust_top=.7, grime=.5, edge=.008, reach=.12)
canvas = material('canvas', 0x7d6a42, .95, dust=.2, grime=.55, noise_scale=9, reach=.25)
tarp = material('tarp', 0x4c5230, .95, dust=.2, grime=.55, noise_scale=8, reach=.25)
wood = material('wood', 0x8f6a42, .9, dust=.25, grime=.6, noise_scale=9)
glass = material('glass', 0x23525e, .1, dust=.06, grime=.5, noise_scale=1.6)
hole = material('hole', 0x101213, .9, dust=.05)
lamp = material('lamp', 0xfff0c4, .3, glow=True)
amber = material('amber', 0xffa52e, .4, glow=True)
ruby = material('ruby', 0xff4a30, .3, glow=True)
yellow = material('yellow', 0xe0a62c, .6, wear=.6, dust=.25, edge=.01)
gilt = material('gilt', 0xf6bf26, .42, dust=.05, reach=.1, depth=.2)
cream = material('cream', 0xe9dcba, .58, wear=.4, dust=.12, edge=.01, depth=.3)
leaf = material('leaf', 0x668f36, .85, dust=.05, reach=.14, occlusion=1.1, noise_scale=12)
dry = material('dryleaf', 0x9da24f, .88, dust=.05, reach=.14, occlusion=1.1, noise_scale=12)
rope = material('rope', 0xb89a62, .95, dust=.2, grime=.5, noise_scale=14)
skin = material('skin', 0xa9714c, .62, grime=.22, dust=.1, occlusion=1.1, reach=.12, noise_scale=9)


def turned(x, y, z, profile, mat, n=18, side=1, cap=True):
    """Solid of revolution about the axle. Profile points are (out, radius)."""
    rows = [[(x + side * d, y + r * math.cos(TAU * i / n), z + r * math.sin(TAU * i / n)) for i in range(n)] for d, r in profile]
    return surface(rows, mat, caps=cap)


def around(x, y, z, r, n, draw, phase=0):
    for i in range(n):
        a = phase + TAU * i / n
        draw(x, y + r * math.cos(a), z + r * math.sin(a), a)


def wheels(x, y, zs, r, draw, first=0, steer=0, names=None):
    """The same wheel at each z on both sides, every one a bone of its own."""
    n = len(zs)
    names = names or [f'w{first + i}' for i in range(2 * n)]
    for i, name in enumerate(names):
        k = steer if steer and i % n in ((0,) if n < 4 else (0, 1)) else None
        twin(name, (x if i < n else -x, y, zs[i % n]), 'root', r, k)
    moves = [(shift(z=zs[i] - zs[0]), {names[0]: names[i]}) for i in range(1, n)]
    moves += [(shift(z=zs[i] - zs[0]) @ MIRROR, {names[0]: names[n + i]}) for i in range(n)]
    with copied(*moves):
        bone(names[0])
        draw(x, y, zs[0], r)


def roadwheel(width=.13, holes=8, dish=None):
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w, r * .72), (-w, r * .97), (-w * .8, r), (w * .8, r), (w, r * .97), (w, r * .72)], rubber, 16)
        turned(x, y, z, [(w * .5, r * .76), (w * 1.02, r * .76), (w * .9, r * .66), (w * .3, r * .5), (w * .5, r * .3), (w * 1.15, r * .27), (w * 1.3, r * .16), (w * 1.3, .004)], dish or plain, 16)
        turned(x, y, z, [(-w * 1.02, .004), (-w * 1.02, r * .76), (-w * .4, r * .76)], dark, 14)
        around(x + w * .52, y, z, r * .55, holes, lambda a, b, c, t: cyl((a, b, c), (a + w * .2, b, c), r * .075, hole, n=6))
        around(x + w * 1.3, y, z, r * .17, 5, lambda a, b, c, t: cyl((a, b, c), (a + w * .16, b, c), r * .04, steel, n=5))
    return draw


def sprocket(width=.16, teeth=13):
    def draw(x, y, z, r):
        w = width / 2
        for d in (-w * .7, w * .7):
            turned(x + d, y, z, [(-.016, r * .5), (-.016, r * .86), (.016, r * .86), (.016, r * .5)], dark, 16)
            around(x + d, y, z, r * .9, teeth, lambda a, b, c, t: box(a, b, c, .028, r * .17, r * .15, track, pitch=t))
        turned(x, y, z, [(-w * .7, r * .5), (w * .72, r * .5), (w * 1.0, r * .34), (w * 1.3, r * .3), (w * 1.35, .004)], plain, 14)
        around(x + w * .9, y, z, r * .4, 8, lambda a, b, c, t: cyl((a, b, c), (a + w * .3, b, c), r * .045, steel, n=5))
    return draw


def idler(width=.14):
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w, r * .6), (-w, r), (w, r), (w, r * .78), (w * .5, r * .7), (w * .5, r * .34), (w * 1.2, r * .28), (w * 1.25, .004)], dark, 16)
        around(x + w * .52, y, z, r * .53, 6, lambda a, b, c, t: box(a, b, c, w * .6, r * .4, r * .1, plain, pitch=t))
    return draw


def shoe(pitch, width):
    """Cast link with a guide horn, a raised tread and end connectors."""
    box(0, 0, 0, width, .034, pitch * .78, track)
    box(0, -.022, 0, width * .94, .022, pitch * .28, track)
    box(0, .004, pitch * .5, width * 1.08, .03, pitch * .3, steel)
    solid([(a * .016, 0, z) for a in both for z in (-.02, .02)] + [(0, .062, 0)], track)


def runninggear(x, width, zs, r, front, back, links=44, wheel=None, low=.03, returns=()):
    """Tracks, road wheels, drive sprocket behind and idler in front.
    `front` and `back` are (z, y, radius)."""
    n = len(zs)
    wheels(x, low + .017 + r, zs, r, wheel or roadwheel(width * .62))
    wheels(x, back[1], [back[0]], back[2], sprocket(width * .7), 2 * n)
    wheels(x, front[1], [front[0]], front[2], idler(width * .6), 2 * n + 2)
    if returns:
        wheels(x, returns[1], returns[0], returns[2], idler(width * .5), 2 * n + 4)
    path = []
    for i in range(8):
        a = .55 + (math.pi - .55) * i / 7
        path.append((front[0] + (front[2] + .02) * math.sin(a), front[1] - (front[2] + .02) * math.cos(a)))
    top = low + .017 + 2 * r + .03
    m = max(1, len(zs) - 1)
    for i in range(m):
        z = front[0] + (back[0] - front[0]) * (i + 1) / (m + 1)
        path.append((z, min(front[1] + front[2], top) - (.015 if i % 2 else 0)))
    for i in range(8):
        a = math.pi + (math.pi - .55) * i / 7
        path.append((back[0] + (back[2] + .02) * math.sin(a), back[1] - (back[2] + .02) * math.cos(a)))
    path += [(min(zs) - r * .35, low), (0, low), (max(zs) + r * .35, low)]
    with mirrored():
        belt(1, x, path, width, links, shoe)


# ---------------------------------------------------------------- fittings
def headlight(x, y, z, r=.05, guard=True, mat=None):
    cyl((x, y, z), (x, y, z + .07), r, dark, n=12)
    cyl((x, y, z + .066), (x, y, z + .078), r * .8, mat or lamp, n=12)
    if guard:
        for s in both:
            wire([(x + s * r * 1.25, y - r, z - .02), (x + s * r * 1.25, y + r * 1.3, z + .05), (x, y + r * 1.75, z + .085)], .007, dark, 4)


def dischargers(x, y, z, side, n=4, r=.03):
    box(x + side * .03, y - .01, z - .03, .05, .05, .06 * n, dark, .006, yaw=side * .3)
    for i in range(n):
        a = .5 + i * .24
        o = Vector((side * math.sin(a), .55, math.cos(a))).normalized()
        p = Vector((x + side * .04, y, z + .05 - i * .058))
        cyl(tuple(p), tuple(p + o * .13), r, dark, n=8)
        cyl(tuple(p + o * .128), tuple(p + o * .134), r * .7, hole, n=8)


def hatch(x, y, z, r=.13, mat=None, open_=0):
    cyl((x, y, z), (x, y + .05, z), r, mat or paint, r * .95, n=16)
    around_flat(x, y + .03, z, r * .97, 7, lambda a, b, c, t: box(a, b, c, .055, .036, .024, glass, yaw=t))
    if open_:
        with placed(x, y + .06, z - r * .8, pitch=-1.2):
            cyl((0, 0, r * .8), (0, .025, r * .8), r * .82, mat or paint, n=14)
    else:
        cyl((x, y + .05, z), (x, y + .075, z), r * .82, mat or plain, r * .7, n=14)
        box(x, y + .085, z, r * .5, .014, .02, dark)


def around_flat(x, y, z, r, n, draw, phase=.3):
    for i in range(n):
        a = phase + TAU * i / n
        draw(x + r * math.sin(a), y, z + r * math.cos(a), a)


def machinegun(x, y, z, s=1.0, yaw=0, pitch=0, shield=False):
    """Heavy machine gun on a pintle with its ammunition box."""
    with placed(x, y, z, yaw, s, pitch):
        cyl((0, -.13, 0), (0, -.03, 0), .022, dark, n=7)
        box(0, 0, .0, .055, .075, .3, dark, .008)
        box(0, .045, -.02, .04, .02, .2, steel)
        cyl((0, .005, .14), (0, .005, .62), .016, dark, n=8)
        for i in range(6):
            cyl((0, .005, .17 + i * .05), (0, .005, .185 + i * .05), .03, dark, n=9)
        cyl((0, .005, .6), (0, .005, .68), .026, dark, .018, n=9)
        box(.075, -.01, .02, .08, .1, .14, green, .008)
        for q in both:
            cyl((q * .03, -.0, -.14), (q * .035, .0, -.22), .012, wood, n=6)
        if shield:
            for q in both:
                solid([(q * a, h, d) for a, h, d in ((.03, -.12, .1), (.2, -.1, .04), (.2, .14, .02), (.03, .2, .08), (.03, -.12, .115), (.2, -.1, .055), (.2, .14, .035), (.03, .2, .095))], paint, .004)


def aerial(n, x, y, z, h, parent='body', lean=.06):
    here = state['group']
    bone(f'aerial{n}', (x, y, z), parent)
    cyl((x, y - .03, z), (x, y + .06, z), .024, dark, n=7)
    cyl((x, y + .05, z), (x, y + h * .5, z - lean * .4), .009, dark, .007, n=4)
    cyl((x, y + h * .5, z - lean * .4), (x, y + h, z - lean), .007, dark, .003, n=4)
    group(here)


def pennant(n, x, y, z, h, w=.32, parent='body'):
    """Aerial with the flag of the rebels."""
    aerial(n, x, y, z, h, parent)
    here = state['group']
    group(f'aerial{n}')
    ensign(lambda t, v: (x + .012 * math.sin(t * 9), y + h * (.97 - .24 * v), z - .06 - w * t), red, cream, (.008, 0, 0), cream, size=.36, cols=6)
    group(here)


def cable(points, mat=None, r=.013):
    wire(points, r, mat or steel, 5)


def log(x, y, z, length, r=.075, axis='x', mat=None):
    a, b = ((x - length / 2, y, z), (x + length / 2, y, z)) if axis == 'x' else ((x, y, z - length / 2), (x, y, z + length / 2))
    cyl(a, b, r, mat or wood, r * .94, n=10, bevel=.008)
    for t in (.22, .78):
        p = Vector(a).lerp(Vector(b), t)
        d = (Vector(b) - Vector(a)).normalized() * .018
        cyl(tuple(p - d), tuple(p + d), r * 1.09, dark, n=10)


def fueldrum(x, y, z, length, r=.105, axis='x', mat=None):
    a, b = ((x - length / 2, y, z), (x + length / 2, y, z)) if axis == 'x' else ((x, y, z - length / 2), (x, y, z + length / 2))
    cyl(a, b, r, mat or green, n=14, bevel=.014)
    d = (Vector(b) - Vector(a)).normalized() * .01
    for t in (.3, .7):
        p = Vector(a).lerp(Vector(b), t)
        cyl(tuple(p - d), tuple(p + d), r * 1.07, dark, n=14)


def jerrycan(x, y, z, yaw=0, mat=None):
    with placed(x, y, z, yaw):
        box(0, 0, 0, .06, .2, .15, mat or green, .012)
        box(0, .11, -.02, .02, .02, .1, dark)
        cyl((0, .1, .055), (0, .125, .065), .015, dark, n=6)
        for s in both:
            box(s * .031, 0, 0, .004, .13, .02, plain, pitch=.8)
            box(s * .031, 0, 0, .004, .13, .02, plain, pitch=-.8)


def crate(x, y, z, w, h, d, yaw=0, mat=None):
    with placed(x, y, z, yaw):
        box(0, h / 2, 0, w, h, d, mat or wood, .006)
        for s in both:
            box(s * w * .36, h / 2, 0, .03, h * 1.04, d * 1.04, dark)
        box(0, h * .6, d / 2 + .004, w * .3, .02, .01, rope)


def bedroll(x, y, z, length, r=.065, axis='x', mat=None):
    a, b = ((x - length / 2, y, z), (x + length / 2, y, z)) if axis == 'x' else ((x, y, z - length / 2), (x, y, z + length / 2))
    cyl(a, b, r, mat or canvas, n=10, bevel=.016)
    d = (Vector(b) - Vector(a)).normalized() * .012
    for t in (.2, .8):
        p = Vector(a).lerp(Vector(b), t)
        cyl(tuple(p - d), tuple(p + d), r * 1.06, rope, n=10)


def tarpaulin(x, y, z, w, h, d, mat=None, seed=1):
    """Lumpy load under a cover, roped down."""
    g = np.random.default_rng(seed)
    rows = []
    for i, (t, k) in enumerate(((-.5, .86), (-.42, 1), (-.15, 1.04), (.15, .98), (.42, 1), (.5, .84))):
        row = []
        for j in range(11):
            q = math.pi * j / 10
            c, s = math.cos(q), math.sin(q)
            row.append((x + w / 2 * math.copysign(abs(c) ** .5, c) * (1.03 if j in (0, 10) else 1) * k, y + h * s ** .45 * k * g.uniform(.9, 1.08), z + d * t))
        rows.append(row)
    surface(rows, mat or tarp)
    for t in (-.24, .24):
        wire([(x + w * .53 * math.copysign(abs(math.cos(q)) ** .5, math.cos(q)), y + h * 1.05 * math.sin(q) ** .45, z + d * t) for q in (math.pi * j / 8 for j in range(9))], .011, rope, 4)


def net(spots, seed=1, size=.17, n=4):
    """Bunches of cut leaves tied over armour. Spots are (x, y, z)."""
    g = np.random.default_rng(seed)
    for p in spots:
        for _ in range(n):
            a = Vector(p) + Vector((g.uniform(-.05, .05), 0, g.uniform(-.05, .05)))
            d = Vector((g.uniform(-1, 1), g.uniform(.12, .7), g.uniform(-1, 1))).normalized()
            w = d.cross(Vector((0, 1, 0)))
            w = (w.normalized() if w.length > .1 else Vector((1, 0, 0))) * size * .2
            l = size * g.uniform(.75, 1.25)
            tip = a + d * l + Vector((0, -l * .35, 0))
            mid = a + d * l * .55 + Vector((0, l * .06, 0))
            solid([tuple(v) for v in (a, mid + w, mid - w, tip, mid + Vector((0, .012, 0)))], leaf if g.random() < .66 else dry)


def branch(x, y, z, length, yaw, seed=0):
    """A cut branch stuck into the kit, leaning out, leaves on both sides."""
    rng = np.random.default_rng(seed + 40)
    lean = .75 + rng.random() * .35
    d = Vector((math.sin(yaw) * math.sin(lean), math.cos(lean), math.cos(yaw) * math.sin(lean)))
    wide = Vector((math.cos(yaw), 0, -math.sin(yaw)))
    a = Vector((x, y, z))
    cyl(tuple(a), tuple(a + d * length), .012, wood, .005, n=5)
    for i in range(7):
        t = .2 + .8 * i / 6
        c = a + d * length * t
        for s in both if i < 6 else (0,):
            tip = c + wide * s * (.17 - .07 * t) + d * (.12 if s == 0 else .07) + Vector((0, .02 - .05 * rng.random(), 0))
            m = (c + tip) / 2
            n = d.cross(wide).normalized() * .012
            w = d * .045 if s else wide * .04
            solid([tuple(c), tuple(tip), tuple(m + w + n), tuple(m - w + n), tuple(m - n)], leaf if (i + seed) % 3 else dry)


def bricks(rows, mat=None, size=(.17, .06, .13), marked=()):
    """Reactive armour. Rows are lists of (x, y, z, yaw, pitch)."""
    i = 0
    for x, y, z, yaw, pitch in rows:
        with placed(x, y, z, yaw, pitch=pitch):
            box(0, 0, 0, *size, red if i in marked else mat or (paint if i % 3 else plain), .008)
            for s in both:
                cyl((s * size[0] * .32, size[1] * .5, 0), (s * size[0] * .32, size[1] * .62, 0), .012, dark, n=5)
        i += 1


def badge(x, y, z, r, yaw=0, pitch=0, roll=0, mat=None, ring_=True):
    """Their emblem on a pale disc, in the plane that faces up at rest."""
    with placed(x, y, z, yaw, pitch=pitch, roll=roll):
        if ring_:
            cyl((0, -.03, 0), (0, .012, 0), r * 1.3, dark, r * 1.24, n=22)
            cyl((0, 0, 0), (0, .017, 0), r * 1.16, cream, n=22)
        crest(lambda u, v, k: (u, (.016 if ring_ else .004) + k, v), r * (1.02 if ring_ else 1.1), mat or red, cream if ring_ else None, max(.008, r * .09), r > .1)


def grille(x, y, z, w, d, n=6, mat=None):
    box(x, y, z, w, .03, d, dark, .006)
    for i in range(n):
        box(x, y + .022, z - d / 2 + (i + .5) * d / n, w * .92, .02, d / n * .5, mat or paint, pitch=.5)


def shovel(x, y, z, length=.5, yaw=0):
    with placed(x, y, z, yaw):
        cyl((0, 0, -length * .5), (0, 0, length * .25), .014, wood, n=6)
        solid([(a * w, h, d) for a in both for w, h, d in ((.045, .0, length * .22), (.05, .0, length * .4), (.02, .0, length * .5), (.045, .014, length * .22), (.05, .014, length * .4), (.02, .012, length * .5))], steel)


def mudguard(x0, x1, y, z0, z1, thick=.025, mat=None, nose=.12, drop=.1):
    """Track cover with a drooping front and rear lip, on both sides."""
    m = mat or paint
    for s in both:
        solid([(s * x, h, z) for x in (x0, x1) for h, z in ((y, z0), (y + thick, z0), (y, z1), (y + thick, z1))], m, .006)
        solid([(s * x, h, z) for x in (x0, x1) for h, z in ((y, z1 - .01), (y + thick, z1 - .01), (y - drop, z1 + nose), (y - drop + thick, z1 + nose + .008))], m, .006)
        solid([(s * x, h, z) for x in (x0, x1) for h, z in ((y, z0 + .01), (y + thick, z0 + .01), (y - drop, z0 - nose * .7), (y - drop + thick, z0 - nose * .7 - .008))], m, .006)


def cannon(name, x, y, z, length, r, mat=None, brake=False, extractor=.55, parent='gun', k=.26, wraps=True):
    """Main gun as its own bone, so it can recoil through the mantlet."""
    here = state['group']
    bone(name, (x, y, z), parent, k=k)
    m = mat or green
    cyl((x, y, z - .1), (x, y, z + length * .3), r * 1.18, m, n=14)
    cyl((x, y, z + length * .3), (x, y, z + length), r, m, r * .94, n=14)
    if wraps:
        for t in (.3, .46, .72, .86):
            cyl((x, y, z + length * t), (x, y, z + length * t + .022), r * 1.2, dark, n=14)
    if extractor:
        t = length * extractor
        cyl((x, y, z + t), (x, y, z + t + .03), r * 1.1, m, r * 1.7, n=14)
        cyl((x, y, z + t + .03), (x, y, z + t + .22), r * 1.7, m, n=14)
        cyl((x, y, z + t + .22), (x, y, z + t + .25), r * 1.7, m, r * 1.1, n=14)
    end = z + length
    if brake:
        for i in range(3):
            cyl((x, y, end - .04 + i * .075), (x, y, end + .0 + i * .075), r * 1.9, dark, n=14)
        cyl((x, y, end - .04), (x, y, end + .15), r * 1.25, dark, n=12)
        end += .15
    else:
        cyl((x, y, end - .05), (x, y, end + .01), r * 1.22, dark, n=14)
        end += .01
    cyl((x, y, end), (x, y, end + .003), r * .72, hole, n=12)
    group(here)


def crewman(x, y, z, seat=True, helmet=None, arms=((.11, -.2), (.11, -.2)), yaw=0):
    """Half figure in a hatch or behind a gun. `arms` reach (up, forward)."""
    cloth_ = material('crewcloth', 0x7a3324, .95, camo=0x4b472a, camo2=0x2c251d, camo_scale=9, grime=.35, dust=.2, reach=.12, occlusion=1.4)
    with placed(x, y, z, yaw):
        rows = []
        for h, w, d in ((-.16, .1, .08), (0, .115, .09), (.14, .145, .095), (.2, .12, .08), (.235, .05, .05)):
            rows.append([(w * math.cos(TAU * i / 12), h, d * math.sin(TAU * i / 12)) for i in range(12)])
        surface(rows, cloth_)
        cyl((0, .22, 0), (0, .3, .005), .045, skin, n=9)
        ball(0, .35, .008, .062, .08, .075, skin, 11, 8)
        solid([(0, .36, .08), (-.008, .335, .08), (.008, .335, .08), (0, .338, .1)], skin)
        rows = []
        for h, w, d in ((.352, .083, .098), (.36, .086, .102), (.395, .08, .094), (.43, .058, .07), (.45, .02, .024), (.452, .002, .002)):
            rows.append([(w * math.cos(TAU * i / 14), h, d * math.sin(TAU * i / 14) - .004) for i in range(14)])
        surface(rows, helmet or tarp)
        for s in both:
            box(s * .08, .35, .0, .03, .06, .05, dark, .008)
        for s, (up, forward) in zip(both, arms):
            shoulder, hand = Vector((s * .14, .16, 0)), Vector((s * .05, up, -forward))
            elbow = shoulder.lerp(hand, .5) + Vector((s * .07, -.06, 0))
            wire([tuple(shoulder), tuple(elbow), tuple(hand)], .038, cloth_, 7)
            ball(hand.x, hand.y, hand.z, .032, .032, .036, skin, 7, 5)
        solid([(s * a, h, d) for s in both for a, h, d in ((.07, .22, .05), (.03, .1, .1), (.05, .24, .07), (.01, .08, .112))], red)


def trucktyre(width=.24, hub=None, lugs=14):
    """Balloon tyre of the heavy trucks, a deep dish and a bolted hub."""
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w * .8, r * .58), (-w, r * .7), (-w * .98, r * .9), (-w * .74, r), (w * .74, r), (w * .98, r * .9), (w, r * .7), (w * .8, r * .58)], rubber, 22)
        for q in both:
            around(x + q * w * .5, y, z, r * .99, lugs, lambda a, b, c, t: box(a, b, c, w * .84, .04, .055, rubber, pitch=t), 0 if q > 0 else TAU / lugs / 2)
        turned(x, y, z, [(w * .56, r * .6), (w * .96, r * .6), (w * .8, r * .5), (w * .3, r * .42), (w * .34, r * .26), (w * .9, r * .22), (w * .98, .004)], hub or plain, 18)
        turned(x, y, z, [(-w * .9, .004), (-w * .9, r * .6)], dark, 12)
        around(x + w * .32, y, z, r * .34, 10, lambda a, b, c, t: cyl((a, b, c), (a + .03, b, c), .011, steel, n=5))
    return draw


def spare(x, y, z, r=.27, w=.2, axis='z'):
    """Spare wheel bolted upright, facing back."""
    with placed(x, y, z, yaw=math.pi / 2 if axis == 'z' else 0):
        trucktyre(w)(0, 0, 0, r)
