"""What a mission of the Liên Đoàn is about on the other side: works of the
Kháng Chiến that have to fall, and a field hospital that must not.

    python kc_objectives.py lab --out=<folder>
"""
from yard import *

brick = material('brick', 0xa3573a, .9, blocks=.3, grime=.5, noise_scale=4, dust=.35, reach=.4)
bamboo = material('bamboo', 0xa8894a, .85, grime=.6, dust=.3, noise_scale=9, reach=.3)
tent = material('tent', 0x6a6a42, .95, grime=.5, dust=.3, noise_scale=5, reach=.5)
linen = material('linen', 0xd8d0b8, .9, grime=.4, dust=.15, noise_scale=6)
green = material('aid', 0x1d8a45, .6, grime=.3, dust=.1)
melt = material('melt', 0xff7a28, .4, glow=True)
pale = panels_plain


def ground(half, mat=None):
    c = half - .5
    solid([(s * x, y, z) for s in both for x, z in ((half, -c), (c, -half), (half, c), (c, half)) for y in (0, .1)], mat or slab, .03)


def shed(x, z, w, h, d, wall=brick, roof=roofing, rise=.55, yaw=0):
    """House under a pitched roof, its ridge along x."""
    with placed(x, .1, z, yaw):
        box(0, h / 2, 0, w, h, d, wall, .02)
        solid([(s * w * .5, y, t * d * k) for s in both for t in both for y, k in ((h, .5), (h + rise, .01))], wall)
        for t in both:
            solid([(s * (w * .5 + .14), y + e, t * q) for s in both for y, q in ((h - .1, d * .5 + .16), (h + rise + .02, 0)) for e in (0, .07)], roof, .01)


def door(x, y, z, w, h, yaw=0, lit=True):
    with placed(x, y, z, yaw):
        box(0, h / 2, 0, w, h, .06, dark, .01)
        box(0, h + .07, .03, w * 1.2, .08, .1, red)
        if lit:
            box(0, h + .2, .06, .14, .09, .08, warm)


def pane(x, y, z, w, h, yaw=0):
    with placed(x, y, z, yaw):
        box(0, 0, 0, w + .08, h + .08, .04, dark)
        box(0, 0, .025, w, h, .03, warm)
        box(0, 0, .045, .03, h, .02, dark)


def cross(x, y, z, r, yaw=0, pitch=0):
    """White cross on green, the sign for first aid."""
    with placed(x, y, z, yaw, pitch=pitch):
        box(0, 0, 0, r * 2, r * 2, .05, green, .01)
        box(0, 0, .035, r * 1.3, r * .4, .02, linen)
        for s in both:
            box(0, s * r * .425, .035, r * .4, r * .45, .02, linen)


def lattice(x, z, y0, y1, half, top, mat=None, n=5):
    m = mat or steel
    for s in both:
        for t in both:
            cyl((x + s * half, y0, z + t * half), (x + s * top, y1, z + t * top), .045, m, n=5)
    for k in range(n):
        a, b = k / n, (k + 1) / n
        p, q = half + (top - half) * a, half + (top - half) * b
        ya, yb = y0 + (y1 - y0) * a, y0 + (y1 - y0) * b
        f = 1 if k % 2 else -1
        for s in both:
            cyl((x - f * p, ya, z + s * p), (x + f * q, yb, z + s * q), .02, m, n=4)
            cyl((x + s * p, ya, z - f * p), (x + s * q, yb, z + f * q), .02, m, n=4)
            box(x, yb, z + s * q, q * 2, .035, .035, m)
            box(x + s * q, yb, z, .035, .035, q * 2, m)


def lab():
    """Powder works: a brick hall with skylights, brewing vats and a stack."""
    ground(2.93)
    shed(-.55, -.9, 3.6, 1.35, 2.5, rise=.6)
    for i in range(3):
        for t in both:
            solid([(-1.7 + i * 1.15 + a, y + e, -.9 + t * q) for a in (-.34, .34) for y, q in ((1.72, .95), (1.98, .3)) for e in (.03, .09)], warm if t > 0 else window)
    door(-.55, .1, .39, .8, 1.0)
    for x in (-1.75, .65):
        pane(x, .95, .37, .55, .42)
    pane(1.27, .95, -.6, .5, .42, math.pi / 2)
    # Round stack with bands.
    cyl((-2.1, .1, -2.35), (-2.1, 3.7, -2.35), .3, brick, .2, n=14)
    for y in (1.6, 2.5, 3.4):
        cyl((-2.1, y, -2.35), (-2.1, y + .09, -2.35), .29 - y * .02, red if y > 3 else dark, n=14)
    cyl((-2.1, 3.7, -2.35), (-2.1, 3.73, -2.35), .15, hole, n=12)
    # Copper vats on legs, joined by pipes.
    for i, (x, z) in enumerate(((2.05, -1.9), (2.05, -.55))):
        for s in both:
            for t in both:
                cyl((x + s * .36, .1, z + t * .36), (x + s * .34, .7, z + t * .34), .05, dark, n=5)
        cyl((x, .45, z), (x, .8, z), .14, rust, .56, n=16)
        cyl((x, .8, z), (x, 1.75, z), .56, red if i else plain, n=18, bevel=.03)
        ball(x, 1.75, z, .56, .32, .56, plain if i else red, 16, 7)
        cyl((x, 1.95, z), (x, 2.3, z), .1, steel, n=8)
        cyl((x, 1.2, z), (x, 1.27, z), .59, steel, n=18)
    wire([(2.05, 2.25, -1.9), (2.05, 2.42, -1.6), (2.05, 2.42, -.85), (2.05, 2.25, -.55)], .07, steel, 7)
    wire([(2.05, 2.36, -1.2), (1.5, 2.5, -1.2), (.7, 2.3, -1.2), (.7, 1.95, -1.2)], .07, steel, 7)
    for s in both:
        sandbags([(s * 2.6, 1.0), (s * 2.6, 2.3), (s * 1.6, 2.62)], 2)
    for x, z, m in ((-1.9, 1.3, red), (-1.55, 1.45, plain), (-1.75, 1.75, red), (1.75, 1.2, rust)):
        barrel(x, .1, z, m)
    crate(.9, .1, 1.35, .6, .42, .5, .3)
    crate(1.0, .52, 1.32, .42, .32, .4, .1)
    box(-.55, .115, 1.3, 1.1, .02, 1.4, hazard)
    canopy(((-2.7, 2.1, .7), (-1.2, 2.15, .62), (-1.15, 1.75, 2.3), (-2.75, 1.7, 2.35)), .3)
    banner(1.1, 2.5, .44, .6, .9)


def radar():
    """The voice of the resistance: a radio hut under a mast with horns."""
    ground(2.93)
    shed(-1.35, -1.35, 2.2, 1.15, 1.7, brick, rise=.45)
    door(-1.7, .1, -.47, .6, .88)
    pane(-.8, .85, -.48, .5, .4)
    box(0, .2, 0, 1.7, .3, 1.7, concrete, .03)
    lattice(0, 0, .3, 4.3, .55, .2, red, 7)
    for y in (1.55, 3.0):
        box(0, y, 0, 1.0 - y * .14, .05, 1.0 - y * .14, dark, .01)
    for s in both:
        wire([(s * .25, 3.9, 0), (s * 2.6, .15, s * 1.9)], .014, steel, 4)
        wire([(0, 3.9, s * .25), (-s * 1.9, .15, s * 2.6)], .014, steel, 4)
    for a in range(4):
        with placed(0, 3.35, 0, yaw=a * math.pi / 2 + .4):
            cyl((0, 0, .24), (0, .03, .5), .06, dark, .1, n=10)
            cyl((0, .03, .5), (0, .06, .85), .1, pale, .3, n=14)
            cyl((0, .06, .85), (0, .062, .86), .27, hole, n=14)
    cyl((0, 4.3, 0), (0, 5.5, 0), .04, steel, .015, n=6)
    ball(0, 5.5, 0, .07, .07, .07, melt, 8, 5)
    dish(1.9, 1.35, -1.75, .7, yaw=.6)
    cyl((1.9, .1, -1.75), (1.9, .8, -1.75), .16, concrete, n=8)
    # Power cart, cables, desks of the crew.
    with placed(1.8, .1, 1.35, .35):
        box(0, .5, 0, 1.0, .62, .66, plain, .03)
        box(0, .84, 0, .8, .06, .5, dark)
        for q in both:
            cyl((q * .52, .2, 0), (q * .62, .2, 0), .2, rubber, n=12)
        fan(.0, .8, 0, .18)
        cyl((-.4, .8, -.2), (-.4, 1.25, -.2), .05, dark, n=7)
    wire([(1.3, .2, 1.1), (.9, .13, .9), (.6, .2, .6)], .03, dark, 5)
    sandbags([(-2.6, 1.2), (-2.6, 2.6), (-1.1, 2.62)], 3)
    crate(-1.4, .1, 1.5, .6, .45, .5, .2)
    barrel(.0, .1, 2.2, red)
    barrel(.34, .1, 2.35, plain)
    banner(-1.35, 1.6, -.36, .6, .62)


def depot():
    """Fuel dump: tanks on cradles, stacked drums and a pump."""
    ground(2.93, asphalt)
    for i, z in enumerate((-1.95, -.75)):
        for x in (-1.6, 0, 1.6):
            box(x, .35, z, .22, .5, .95, concrete, .02)
        cyl((-2.3, 1.02, z), (2.3, 1.02, z), .56, red if i else plain, n=20, bevel=.04)
        for s in both:
            ball(s * 2.3, 1.02, z, .2, .54, .54, red if i else plain, 14, 8)
        for x in (-1.6, -.5, .6, 1.6):
            cyl((x, 1.02, z), (x + .07, 1.02, z), .585, steel, n=20)
        cyl((.2, 1.5, z), (.2, 1.72, z), .16, dark, n=10)
        box(-.9, 1.02, z + .56, .9, .3, .03, hazard)
    ladder(1.1, -.12, .1, 1.6)
    wire([(-1.1, .8, -.2), (-1.1, .3, .1), (-1.1, .3, .9), (-.7, .3, 1.2)], .07, steel, 7)
    # Pump under a tin roof.
    box(-.2, .5, 1.2, .9, .8, .55, dark, .03)
    cyl((-.45, .6, 1.5), (-.45, .6, 1.56), .15, pale, n=12)
    box(.0, .6, 1.5, .3, .3, .05, warm)
    for s in both:
        for t in both:
            cyl((-.2 + s * .75, .1, 1.2 + t * .6), (-.2 + s * .75, 1.65, 1.2 + t * .6), .035, steel, n=5)
    solid([(-.2 + s * .9, y + e, 1.2 + t * .75) for s in both for t, y in ((-1, 1.72), (1, 1.55)) for e in (0, .05)], roofing)
    for i in range(3):
        for j in range(3):
            barrel(1.35 + i * .32, .1, .75 + j * .32, (red, rust, plain)[(i + j) % 3])
            if i < 2 and j < 2:
                barrel(1.5 + i * .32, .47, .9 + j * .32, (plain, red)[(i + j) % 2])
    sandbags([(-2.65, .3), (-2.65, 2.62), (-.9, 2.66)], 3)
    sandbags([(1.0, 2.66), (2.66, 2.62), (2.66, 2.0)], 2, seed=8)
    canopy(((-2.8, 2.3, -2.7), (.4, 2.45, -2.7), (.3, 2.4, -.1), (-2.8, 2.2, -.1)), .35)


def reactor():
    """Foundry: a blast furnace with its stoves, bridge and casting floor."""
    ground(4.4)
    # Furnace on a ring of columns.
    for i in range(8):
        a = TAU * i / 8
        cyl((-.4 + 1.25 * math.sin(a), .1, -1.3 + 1.25 * math.cos(a)), (-.4 + 1.1 * math.sin(a), 1.4, -1.3 + 1.1 * math.cos(a)), .11, steel, n=6)
    cyl((-.4, .1, -1.3), (-.4, 1.0, -1.3), .95, brick, n=20)
    cyl((-.4, .55, -1.3), (-.4, .8, -1.3), .99, melt, n=20)
    cyl((-.4, 1.0, -1.3), (-.4, 1.9, -1.3), 1.0, rust, 1.35, n=22)
    cyl((-.4, 1.9, -1.3), (-.4, 4.2, -1.3), 1.35, panels, .85, n=22)
    for y, r in ((1.95, 1.4), (2.7, 1.24), (3.45, 1.07)):
        cyl((-.4, y, -1.3), (-.4, y + .12, -1.3), r, red if y > 3 else dark, n=22)
    railing([(-.4 + 1.35 * math.sin(TAU * i / 10), 3.57, -1.3 + 1.35 * math.cos(TAU * i / 10)) for i in range(11)])
    cyl((-.4, 3.5, -1.3), (-.4, 3.57, -1.3), 1.42, steel, n=22)
    cyl((-.4, 4.2, -1.3), (-.4, 4.75, -1.3), .7, dark, .42, n=16)
    wire([(-.4, 4.7, -1.3), (-.4, 5.3, -1.3), (.6, 5.35, -1.6), (1.6, 4.4, -2.2), (2.1, 3.4, -2.6)], .2, rust, 10)
    # Hot blast stoves.
    for i, x in enumerate((1.7, 2.75, 3.8)):
        z = -3.1 + i * .12
        cyl((x, .1, z), (x, 3.0, z), .46, red if i == 1 else plain, n=16)
        ball(x, 3.0, z, .46, .4, .46, red if i == 1 else plain, 16, 7)
        for y in (.9, 1.9):
            cyl((x, y, z), (x, y + .07, z), .485, dark, n=16)
    wire([(1.7, .7, -2.6), (2.7, .7, -2.5), (3.8, .7, -2.4)], .14, steel, 8)
    # Skip bridge from the ore bunker to the throat.
    solid([(x + d, y + e, z) for d in (-.22, .22) for e in (0, .12) for x, y, z in ((-3.2, .6, 2.6), (-.7, 4.5, -.7))], steel)
    for t in (.3, .6):
        x, y, z = -3.2 + 2.5 * t, .6 + 3.9 * t, 2.6 - 3.3 * t
        for q in both:
            cyl((x + q * .2, .1, z), (x + q * .2, y, z), .05, steel, n=5)
    box(-3.2, .6, 3.0, 1.3, 1.0, 1.2, concrete, .03)
    box(-3.2, 1.12, 3.0, 1.0, .1, .9, hole)
    # Casting hall with an open front, a channel of iron on its floor.
    for x in (.6, 3.7):
        for z in (.4, 3.4):
            box(x, 1.0, z, .16, 1.9, .16, steel)
    solid([(2.15 + s * 1.8, y + e, 1.9 + t * q) for s in both for t in both for y, q in ((1.9, 1.85), (2.65, 0)) for e in (0, .08)], roofing, .01)
    box(2.15, 2.45, 1.9, 3.0, .5, .9, window, .02)
    solid([(2.15 + s * 1.3, 2.7 + e, 1.9 + t * .55) for s in both for t in both for e in (0, .07)], sheet)
    box(2.15, 1.0, .36, 3.1, 1.7, .1, brick)
    wire([(.4, .24, -.5), (.9, .2, .2), (1.5, .16, 1.2), (1.5, .16, 3.2)], .1, melt, 7)
    for i in range(4):
        box(2.5, .2, 1.0 + i * .6, 1.4, .16, .26, melt if i < 2 else rust, .02)
    for s in both:
        cyl((-3.4 + s * .5, .1, -3.2), (-3.4 + s * .5, 4.6, -3.2), .27, brick, .2, n=12)
        cyl((-3.4 + s * .5, 4.2, -3.2), (-3.4 + s * .5, 4.45, -3.2), .24, red, n=12)
        cyl((-3.4 + s * .5, 4.6, -3.2), (-3.4 + s * .5, 4.62, -3.2), .14, hole, n=10)
    shed(-3.2, -.6, 1.5, 1.1, 1.8, rise=.4)
    pane(-2.43, .85, -.6, .7, .4, math.pi / 2)
    sandbags([(-1.4, 4.0), (.4, 4.05)], 2)
    for x, z in ((-1.6, 3.2), (-1.25, 3.35)):
        barrel(x, .1, z, red)
    banner(2.15, 2.2, 3.62, 1.0, 1.1)


def prison():
    """Stockade: split bamboo walls, a guard tower and cages."""
    ground(2.93)
    rng = np.random.default_rng(4)
    q = 2.72
    for x0, z0, x1, z1 in ((-q, -q, q, -q), (q, -q, q, q), (-q, -q, -q, q), (-q, q, -.55, q), (.55, q, q, q)):
        n = round(math.dist((x0, z0), (x1, z1)) / .17)
        for i in range(n + 1):
            x, z = x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n
            h = 1.5 + rng.uniform(-.1, .14)
            cyl((x, .05, z), (x + rng.uniform(-.02, .02), h, z), .075, bamboo, n=6)
            cyl((x, h, z), (x, h + .16, z), .07, bamboo, .004, n=6)
        for y in (.5, 1.15):
            wire([(x0, y, z0), (x1, y, z1)], .05, wood, 5)
    for s in both:
        box(s * .55, .95, q, .16, 1.8, .16, wood, .02)
    box(0, 1.8, q, 1.5, .16, .2, wood, .02)
    box(-.27, .75, q + .02, .5, 1.2, .07, bamboo, .01)
    box(0, 1.98, q + .04, .8, .24, .05, red, .01)
    # Tower with a light.
    for s in both:
        for t in both:
            cyl((1.75 + s * .5, .1, -1.75 + t * .5), (1.75 + s * .36, 2.5, -1.75 + t * .36), .06, wood, n=6)
    box(1.75, 2.5, -1.75, 1.15, .1, 1.15, wood, .02)
    for s in both:
        box(1.75 + s * .54, 2.75, -1.75, .06, .42, 1.1, bamboo)
        box(1.75, 2.75, -1.75 + s * .54, 1.1, .42, .06, bamboo)
        for t in both:
            cyl((1.75 + s * .5, 2.5, -1.75 + t * .5), (1.75 + s * .5, 3.45, -1.75 + t * .5), .035, wood, n=5)
    solid([(1.75 + s * .8, 3.42, -1.75 + t * .8) for s in both for t in both] + [(1.75, 4.0, -1.75)], roofing, .02)
    floodlight(1.75, 2.95, -1.1, 0)
    floodlight(1.1, 2.95, -1.75, -math.pi / 2)
    ladder(1.2, -1.2, .1, 2.5)
    # Two cages and a hut.
    for x in (-1.75, -.35):
        for i in range(6):
            for t in both:
                cyl((x - .55 + i * .22, .1, -1.7 + t * .55), (x - .55 + i * .22, 1.1, -1.7 + t * .55), .028, bamboo, n=5)
                cyl((x + t * .55, .1, -2.25 + i * .22), (x + t * .55, 1.1, -2.25 + i * .22), .028, bamboo, n=5)
        box(x, 1.12, -1.7, 1.25, .06, 1.25, wood, .01)
        box(x, .2, -1.7, .5, .12, .8, canvas, .04)
    shed(-1.6, .75, 1.4, .95, 1.6, bamboo, tent, rise=.45, yaw=math.pi / 2)
    wire([(.9, .15, .6), (.9, .7, .6), (1.7, .7, .9), (1.7, .15, .9)], .05, wood, 5)
    barrel(1.9, .1, 1.9, rust)
    crate(1.35, .1, 1.95, .45, .35, .4, .4)


def clinic():
    """Field hospital: two long tents, stretchers and a sign for first aid."""
    ground(2.93)
    for x, w in ((-1.35, 1.25), (1.35, 1.25)):
        rows = []
        for i in range(8):
            z = -2.4 + i * .56
            sag = .06 * math.sin(i * math.pi)
            rows.append([(x + a, .1 + h - (.05 if i % 2 else 0) * (0 < h) - sag, z) for a, h in ((-w, 0), (-w, .85), (-w * .55, 1.32), (0, 1.75), (w * .55, 1.32), (w, .85), (w, 0))])
        surface(rows, tent if x < 0 else linen, closed=False, caps=False)
        for z in (-2.4, 1.52):
            solid([(x + a, .1 + h, z + d) for a, h in ((-w * .98, 0), (-w * .98, .84), (0, 1.72), (w * .98, .84), (w * .98, 0)) for d in (0, .03)], tent if x < 0 else linen)
        for z in (-2.2, -.45, 1.3):
            for s in both:
                wire([(x + s * w, .95, z), (x + s * (w + .32), .12, z)], .013, rope_, 4)
        box(x, .62, 1.57, .62, 1.0, .04, hole)
        solid([(x + a, y, 1.6 + d) for a, y in ((-.36, 1.14), (.36, 1.14), (.36, .1), (.24, .1)) for d in (0, .03)], linen)
        cross(x, 1.42, 1.6, .17)
    for x in (-1.35, 1.35):
        for s in both:
            with placed(x + s * .36, 1.67, -.45, yaw=0, roll=-s * .56):
                box(0, 0, 0, .6, .03, .9, green, .01)
                box(0, .022, 0, .42, .02, .15, linen)
                for t in both:
                    box(0, .022, t * .145, .15, .02, .14, linen)
    # Mast with the sign, stretchers and stores in front.
    cyl((0, .1, 2.2), (0, 3.0, 2.2), .05, bamboo, n=7)
    cross(0, 2.55, 2.27, .4)
    for x, z, yaw in ((-1.5, 2.2, .1), (1.2, 2.3, -.15)):
        with placed(x, .1, z, yaw):
            for s in both:
                cyl((-.75, .22, s * .2), (.75, .22, s * .2), .025, wood, n=5)
            box(0, .22, 0, 1.2, .03, .4, linen, .01)
            box(-.42, .27, 0, .22, .07, .3, linen, .02)
            for q in both:
                box(q * .5, .11, 0, .04, .2, .42, wood)
    crate(2.45, .1, 1.95, .42, .34, .4, .2, linen)
    crate(-2.5, .1, 2.0, .42, .34, .4, -.2, linen)
    for x in (-.2, .12):
        barrel(x, .1, -2.5, plain, .4, .15)
    floodlight(0, 2.0, 2.1, math.pi)


rope_ = material('guy', 0xb89a62, .95, dust=.2, grime=.5, noise_scale=14)


def ward():
    """Jammer: coils and dishes on a lattice that blind every guided weapon."""
    ground(2.93)
    box(0, .4, 0, 2.6, .7, 2.6, concrete, .06, top=.86)
    for a in range(4):
        with placed(0, .1, 0, yaw=a * math.pi / 2):
            solid([(s * .3, y, z) for s in both for y, z in ((0, 1.2), (0, 2.4), (.4, 2.3), (.95, 1.2))], concrete, .03)
            box(0, .5, 2.42, .5, .2, .08, hazard)
    lattice(0, 0, .75, 3.2, .75, .42, steel, 5)
    for i in range(4):
        y = 1.05 + i * .52
        cyl((0, y, 0), (0, y + .28, 0), .42 - i * .05, red if i % 2 else brass_, n=18, bevel=.03)
        cyl((0, y + .3, 0), (0, y + .36, 0), .3 - i * .04, melt, n=16)
    for s in both:
        box(s * 2.1, .55, s * 1.9, .8, .9, .7, plain, .03)
        fan(s * 2.1, .95, s * 1.9, .2)
        wire([(s * 1.9, .6, s * 1.6), (s * 1.4, .3, s * 1.2), (s * .7, .85, s * .7)], .06, dark, 6)
    sandbags([(-2.6, 1.0), (-2.6, 2.5), (-1.4, 2.62)], 2)
    banner(0, 1.05, 1.36, .7, .6)
    group('part')
    cyl((0, 3.2, 0), (0, 3.5, 0), .3, dark, .2, n=12)
    box(0, 3.55, 0, 2.2, .12, .2, steel, .02)
    for a in (0, math.pi):
        with placed(0, 0, 0, yaw=a):
            dish(1.0, 3.95, .1, .62, yaw=math.pi / 2, pitch=.2)
    cyl((0, 3.55, 0), (0, 4.9, 0), .05, red, .02, n=7)
    ball(0, 4.9, 0, .1, .1, .1, melt, 8, 6)


brass_ = material('coilwire', 0xb07a38, .5, grime=.4, dust=.2, wear=.4, bare=0xe0bd74)

if __name__ == '__main__':
    for kind in (lab, radar, depot, reactor, prison, clinic, ward):
        if kind.__name__ in sys.argv:
            group('body')
            kind()
            models = bake('kc-' + kind.__name__, 1024)
            portrait('kc-' + kind.__name__, models, yaw=.5, pitch=.5)
