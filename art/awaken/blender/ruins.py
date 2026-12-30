"""What the war has left standing: cover for whoever gets there first.

`python ruins.py house|wall|wreck|crates|shed|hulk` bakes one of them. Their footprints
follow RUINS in fields.ts.
"""
import random
from yard import *

plaster = material('plaster', 0xc7b795, .94, blocks=1.9, streaks=.7, dust=.35, grime=.75, noise_scale=1.5, wear=.6, bare=0x9a5b42, edge=.05, reach=.8, occlusion=1.3)
brick = material('brick', 0x96583f, .95, blocks=.26, dust=.45, grime=.6, noise_scale=3, reach=.6, occlusion=1.4)
stone = material('stone', 0x9c9687, .95, blocks=.72, dust=.45, grime=.6, noise_scale=2.6, wear=.5, bare=0xb9b3a3, edge=.05, reach=.7)
rubble = material('rubble', 0xa3957f, .97, dust=.6, grime=.7, noise_scale=6, occlusion=1.7, reach=.4)
beam = material('beam', 0x4f3b2b, .92, dust=.25, grime=.8, noise_scale=5)
soot = material('soot', 0x37302b, .95, dust=.3, grime=.9, noise_scale=3, wear=.6, bare=0x7a4a30, edge=.05)
scorch = material('scorch', 0x5d4636, .9, dust=.35, grime=.9, noise_scale=2.4, wear=.8, bare=0x9a5a34, edge=.06, streaks=.5)
tiles = material('tiles', 0x9b4e35, .85, ribs=('X', .16, .5), dust=.35, grime=.7, noise_scale=2.2, reach=.5)
cans = [material(name, color, .62, ribs=('X', .2, .6), streaks=.75, wear=.7, bare=0x8a5030, dust=.35, grime=.55, noise_scale=1.6, reach=.6)
        for name, color in (('teal', 0x3f6e70), ('ochre', 0xb27a34), ('oxide', 0x8a3f2d))]
roll = random.Random(5)
jit = lambda s: (roll.random() - .5) * s


def chunk(x, y, z, s, mat):
    box(x, y, z, s * (.8 + roll.random() * .7), s * (.5 + roll.random() * .5), s * (.7 + roll.random() * .6), mat, s * .1,
        yaw=roll.random() * 3, pitch=jit(.9), roll=jit(.9), top=.75 + roll.random() * .2)


def heap(x, z, r, h, n, mats):
    ball(x, 0, z, r, h, r * .9, rubble, 14, 7)
    for _ in range(n):
        a, d = roll.random() * TAU, math.sqrt(roll.random())
        chunk(x + math.cos(a) * r * d, h * (1 - d * d) * .9 + .05, z + math.sin(a) * r * d * .9, .16 + roll.random() * .3, roll.choice(mats))


def wall(x, z, yaw, length, tops, thick, mat, core, openings=(), course=.42):
    """A wall in narrow piers, each as tall as `tops` says there."""
    n = round(length / course)
    with placed(x, 0, z, yaw):
        for i in range(n):
            u = (i + .5) / n
            k = u * (len(tops) - 1)
            j = min(int(k), len(tops) - 2)
            h = max(.18, tops[j] + (tops[j + 1] - tops[j]) * (k - j) + jit(.34))
            at = (u - .5) * length
            spans = [(0, h)]
            for a, b, low, high in openings:
                if a < u < b:
                    spans = [(0, min(low, h))] + ([(high, h)] if h > high + .15 else [])
            for low, high in spans:
                if high - low < .05:
                    continue
                box(at, (low + high) / 2, 0, length / n + .004, high - low, thick, mat, 0)
                if high == h:
                    # The break shows the masonry under the plaster.
                    box(at + jit(.06), h + .02, jit(.04), length / n * .92, .16 + roll.random() * .16, thick * .86, core, .02, roll=jit(.35))


def house():
    group('body')
    box(0, .06, 0, 6.3, .16, 5.1, slab, .03)
    t = .3
    wall(0, -2.3, 0, 5.9, [2.7, 2.9, 2.75, 2.2, 1.35, .8], t, plaster, brick, [(.12, .27, .95, 1.8), (.42, .57, .95, 1.8), (.74, .84, .7, 1.9)])
    wall(-2.8, 0, math.pi / 2, 4.6, [1.7, 2.3, 2.9, 2.8], t, plaster, brick, [(.4, .6, .95, 1.8)])
    wall(0, 2.3, 0, 5.9, [2.1, 1.6, 1.25, .5, .3, .9, 1.4], t, plaster, brick, [(.16, .3, .9, 1.75), (.52, .66, 0, 1.95)])
    wall(2.8, 0, math.pi / 2, 4.6, [1.5, 1.9, 1.1, .7], t, plaster, brick, [(.22, .4, .9, 1.75)])
    wall(.35, -1.2, math.pi / 2, 1.9, [2.3, 1.7, .7], .2, plaster, brick)
    # Half of the roof still hangs from the back corner.
    with placed(-1.55, 2.72, -.95, 0, 1, 0, 0):
        for i in range(5):
            box(-1.1 + i * .62, .05 - i * .06, .1, .13, .15, 2.9 - i * .28, beam, .01, pitch=.05 * i, roll=jit(.06))
        for i in range(4):
            box(-.05 - i * .1, .2 - i * .015, -1.05 + i * .56, 2.7 - i * .42, .07, .6, tiles, .01, pitch=-.06 + jit(.1), roll=-.05 + jit(.06))
    for x, z, yaw, l in ((1.2, .4, .5, 2.7), (1.7, -.9, -.35, 2.4), (.3, 1.3, 1.1, 2.2), (2.0, 1.2, 2.2, 1.9)):
        box(x, .72 + jit(.3), z, .15, .15, l, beam, .012, yaw=yaw, pitch=.34)
    heap(1.35, -.2, 1.5, .85, 26, [plaster, brick, stone, tiles])
    heap(-1.3, .9, 1.2, .5, 16, [plaster, brick, brick, tiles])
    heap(2.3, 2.35, .85, .45, 12, [plaster, brick, stone])
    heap(.15, 2.75, .7, .3, 9, [plaster, brick, stone])
    for _ in range(18):
        a = roll.random() * TAU
        chunk(math.cos(a) * 3.3, .1, math.sin(a) * 2.8, .14 + roll.random() * .2, roll.choice([plaster, brick, stone]))


def ruined_wall():
    group('body')
    box(0, .1, 0, 7.5, .2, .8, stone, .03)
    wall(-1.95, 0, 0, 3.5, [1.7, 2.35, 2.25, 1.5], .46, stone, stone, course=.36)
    wall(1.95, 0, 0, 3.5, [.9, 1.9, 2.3, 1.95, 1.0], .46, stone, stone, [(.3, .5, .8, 1.5)], course=.36)
    for x, h in ((-3.45, 2.3), (0, 1.35), (3.5, 1.6)):
        box(x, h / 2, 0, .62, h, .72, stone, .04)
        box(x + jit(.06), h + .07, 0, .74, .16, .84, concrete, .03, roll=jit(.2))
    heap(0, .55, 1.0, .5, 20, [stone, stone, brick, concrete])
    heap(-2.9, -.5, .75, .36, 10, [stone, stone, concrete])
    heap(2.9, .6, .8, .4, 12, [stone, stone, concrete])
    for x in (-1.2, 1.15, 2.4):
        wire([(x, 1.5, 0), (x + .1, 2.4, .05), (x + .28 + jit(.2), 2.75, .2)], .022, rust)
    for _ in range(16):
        chunk(jit(7.6), .09, roll.choice((-1, 1)) * (.55 + roll.random() * .5), .12 + roll.random() * .2, stone)


def wreck():
    """A burnt-out tank with its turret knocked askew."""
    group('body')
    ball(0, 0, 0, 1.5, .1, 2.35, rubble, 16, 6)
    solid([(s * x, y, z) for s in both for x, y, z in ((.78, .34, -1.75), (.78, .3, 1.55), (.92, .84, -1.85), (.92, .84, 1.25), (.8, 1.02, -1.7), (.74, 1.0, .85), (.7, .55, 1.95))], scorch, .03)
    for s in both:
        # One track has come off and lies in the dirt.
        for i in range(6):
            z = -1.5 + i * .58
            cyl((s * .8, .32, z), (s * 1.16, .32, z), .29, soot, n=14)
            cyl((s * 1.16, .32, z), (s * 1.19, .32, z), .13, rust, n=10)
        for i in range(13):
            drop = s > 0 and 4 < i < 11
            box(s * (1.0 if not drop else 1.32), .67 if not drop else .13, -1.75 + i * .29, .46, .06, .24, rust, .01, pitch=jit(.18), yaw=jit(.2 if drop else .05))
        box(s * 1.0, .82, -.35, .52, .05, 2.5, scorch, .012, roll=s * .08, pitch=jit(.06))
    for i in range(10):
        box(-1.0, .035, -1.6 + i * .33, .44, .06, .26, rust, .01, pitch=jit(.1))
    for i in range(4):
        box(-.36 + i * .24, 1.04, -1.25, .16, .03, .7, hole)
    with placed(.22, 1.08, .1, .62, 1, -.07, .1):
        cyl((0, -.05, 0), (0, .05, 0), .74, soot, n=20)
        solid([(s * x, y, z) for s in both for x, y, z in ((.62, .04, -.8), (.74, .06, .1), (.42, .06, .84), (.5, .5, -.66), (.56, .5, .05), (.3, .44, .6))], scorch, .04)
        cyl((0, .25, .7), (.04, .1, 2.2), .1, soot, .085, n=12)
        cyl((.04, .1, 2.12), (.045, .08, 2.42), .13, rust, n=12)
        cyl((-.2, .5, -.2), (-.2, .56, -.2), .22, hole, n=14)
        with placed(-.42, .62, -.22, 0, 1, 0, .9):
            cyl((0, 0, 0), (0, .06, 0), .23, scorch, n=14)
        box(.3, .56, -.4, .3, .13, .36, soot, .02, yaw=.3)
    for _ in range(16):
        a = roll.random() * TAU
        chunk(math.cos(a) * 1.55, .06, math.sin(a) * 2.3, .1 + roll.random() * .17, roll.choice([scorch, rust, soot, rubble]))


def container(x, y, z, yaw, mat, length=2.9, open_end=False, tilt=0):
    with placed(x, y, z, yaw, 1, tilt):
        w, h = 1.42, 1.42
        box(0, h / 2, 0, length, h, w, mat, .015)
        for s in both:
            for t in both:
                box(s * (length / 2 - .05), h / 2, t * (w / 2 - .04), .12, h + .04, .12, steel, .01)
            for y1 in (.05, h - .05):
                box(0, y1, s * (w / 2), length, .1, .06, mat, .01)
        for y1 in (.05, h - .03):
            box(length / 2, y1, 0, .06, .1, w, steel, .01)
        e = length / 2 + .012
        if open_end:
            box(e, h / 2, 0, .02, h - .2, w - .2, hole)
            box(e + .34, h / 2, w / 2 - .02, .7, h - .16, .05, mat, .01, yaw=-.35)
            box(e + .3, h / 2, -w / 2 - .1, .66, h - .16, .05, mat, .01, yaw=.5)
        else:
            for s in both:
                box(e, h / 2, s * .34, .03, h - .16, .62, mat, .01)
                cyl((e + .03, .12, s * .2), (e + .03, h - .12, s * .2), .022, steel, n=6)


def crates():
    group('body')
    box(0, .03, 0, 6.3, .08, 2.5, asphalt, .02)
    container(-1.62, .06, -.42, 0, cans[0])
    container(1.5, .06, -.3, .07, cans[1], open_end=True)
    container(-.2, 1.5, -.36, -.1, cans[2])
    crate(-2.4, .06, .95, .72, .66, .7, .25)
    crate(-1.55, .06, .98, .6, .56, .6, -.15)
    crate(-2.32, .72, .95, .5, .46, .5, .6)
    for x, z, m in ((.1, .92, rust), (.45, 1.02, plain), (.3, .66, red), (2.75, 1.05, rust)):
        barrel(x, .06, z, m, .52, .19)
    with placed(1.45, .26, 1.1, 1.2):
        cyl((0, 0, -.27), (0, 0, .27), .19, rust, n=12)
    solid([(x, y, z) for x, z in ((-1.1, .55), (-.3, .55), (-1.0, 1.25), (-.35, 1.2)) for y in (.05, .3)], canvas, .06)
    for _ in range(12):
        chunk(jit(6.2), .1, .6 + roll.random() * .75, .08 + roll.random() * .12, roll.choice([wood, rubble, rust]))


board = material('storeboard', 0x86663f, .92, ribs=('X', .24, .35), dust=.35, grime=.75, noise_scale=3, streaks=.6, wear=.5, bare=0xa58a63, edge=.05, reach=.6, occlusion=1.3)
tin = material('tinroof', 0x7d7468, .7, ribs=('X', .2, .7), streaks=.9, wear=.8, bare=0x8d4c2c, dust=.35, grime=.6, noise_scale=1.4, reach=.6)
hull = material('hulkplate', 0x6a4433, .85, streaks=1, wear=.8, bare=0x9a5631, dust=.2, grime=.8, noise_scale=1.5, edge=.05, reach=.7)
coaster = material('coaster', 0x5f7470, .8, streaks=.9, wear=.9, bare=0x8a4c2e, dust=.3, grime=.7, noise_scale=1.4, edge=.06, reach=.7)
weed = material('weed', 0x3d4a34, .95, grime=.9, noise_scale=4)


def shed():
    """A store of planks on short posts, still in use."""
    group('body')
    w, d, h = 5.3, 2.9, 1.9
    for x in (-2.4, -.8, .8, 2.4):
        for z in (-1.25, 1.25):
            box(x, .15, z, .3, .34, .3, stone, .03)
    box(0, .36, 0, w, .16, d, beam, .02)
    for s in both:
        box(0, .44 + h / 2, s * (d / 2 - .08), w - .1, h, .1, board, .01)
        # Boards that somebody nailed on later.
        for i in range(5):
            box(-2.1 + i * 1.05 + jit(.3), .44 + h * (.3 + roll.random() * .5), s * (d / 2 - .01), .9, .2, .05, wood, .01, roll=jit(.3))
    for s in both:
        solid([(s * (w / 2 - .06 + t), y, z) for t in (-.06, .06) for y, z in ((.44, -d / 2 + .1), (.44, d / 2 - .1), (.44 + h, -d / 2 + .1), (.44 + h, d / 2 - .1), (.44 + h + .78, 0))], board, .01)
    for x in (-w / 2 + .05, 0, w / 2 - .05):
        for s in both:
            box(x, .44 + h / 2, s * (d / 2 - .02), .16, h + .04, .16, beam, .015)
    # The roof: sheets of tin, one of them slipped.
    for s in both:
        for i in range(4):
            slip = .22 if s > 0 and i == 2 else 0
            with placed(-2.16 + i * 1.44 + jit(.06), .44 + h + .42 - slip * .5, s * (.86 + slip), 0, 1, s * .5, slip * .3):
                box(0, .07, 0, 1.5, .05, 2.1, tin, .008)
    cyl((-w / 2 - .25, .44 + h + .9, 0), (w / 2 + .25, .44 + h + .9, 0), .09, rust, n=8)
    # The door towards the road stands open.
    box(.5, .44 + .72, d / 2 + .0, 1.15, 1.44, .08, hole)
    box(1.62, .44 + .72, d / 2 + .42, .06, 1.42, 1.0, board, .01, yaw=.42)
    box(.5, .24, d / 2 + .45, 1.4, .1, .8, wood, .02, pitch=.32)
    crate(-1.6, 0, d / 2 + .5, .66, .6, .66, .2)
    crate(-2.3, 0, d / 2 + .42, .5, .46, .5, -.3)
    barrel(2.25, 0, d / 2 + .45, rust, .6, .21)
    for i in range(5):
        cyl((-w / 2 - .34 - .02 * (i % 2), .14 + i * .19, -1.1 + (i % 2) * .1), (-w / 2 - .34, .14 + i * .19, 1.0), .11, wood, n=8)
    for _ in range(10):
        a = roll.random() * TAU
        chunk(math.cos(a) * 2.9, .06, math.sin(a) * 1.9, .09 + roll.random() * .12, roll.choice([wood, stone, rubble]))


def hulk():
    """A coaster that broke its back on the rocks, listing to one side. The
    waterline is y = 0."""
    group('body')
    with placed(0, -.35, .1, 0, 1, .06, -.24):
        ribs = [(-5.3, .95, 1.5), (-4.2, 1.35, 1.35), (-2, 1.5, 1.2), (.5, 1.5, 1.15), (2.6, 1.32, 1.3), (4.3, .78, 1.6), (5.5, .08, 1.95)]
        for (z1, w1, h1), (z2, w2, h2) in zip(ribs, ribs[1:]):
            solid([(s * w, y, z) for s in both for z, w, h in ((z1, w1, h1), (z2, w2, h2)) for w, y in ((w, h), (w * .8, -.3))], hull, .03)
            for s in both:
                box(s * (w1 + w2) / 2, (h1 + h2) / 2 + .14, (z1 + z2) / 2, .07, .34, z2 - z1 + .02, coaster, .01, yaw=math.atan2(s * (w2 - w1), z2 - z1), pitch=-math.atan2(h2 - h1, z2 - z1))
        # Two holds, one without its hatch, with the deck rusted through.
        box(0, 1.26, -.55, 1.7, .22, 1.7, coaster, .03)
        box(0, 1.36, -.55, 1.44, .06, 1.44, hole)
        box(0, 1.28, 1.6, 1.6, .26, 1.6, coaster, .03)
        box(.12, 1.45, 1.62, 1.5, .08, 1.5, rust, .02, yaw=.1, roll=.05)
        # The bridge aft, burnt out.
        box(0, 1.95, -3.35, 2.1, 1.35, 1.9, coaster, .05)
        box(0, 2.9, -3.45, 1.7, .72, 1.4, coaster, .05)
        for i in range(4):
            box(-.63 + i * .42, 2.98, -2.74, .3, .34, .06, hole)
        for s in both:
            for z in (-3.9, -3.3, -2.8):
                box(s * 1.055, 2.1, z, .04, .3, .3, hole)
        box(0, 3.32, -3.4, 1.95, .1, 1.65, rust, .02, roll=.05)
        with placed(.2, 3.3, -4.3, 0, 1, -.25, .15):
            cyl((0, -.3, 0), (0, 1.1, 0), .32, soot, .28, n=16)
            cyl((0, 1.1, 0), (0, 1.12, 0), .24, hole, n=16)
        # The mast has come down across the bow.
        cyl((0, 1.3, .55), (0, 3.1, .5), .09, rust, .07, n=8)
        cyl((0, 3.05, .5), (1.3, 1.5, 3.4), .07, rust, .05, n=8)
        for t in (.3, .65):
            wire([(0, 3.05, .5), (-.5, 2.2, 1.6 + t), (-1.1, 1.6, 2.4 + t)], .018, rust)
        for s in both:
            cyl((s * .55, 1.72, 4.1), (s * .55, 1.95, 4.1), .13, rust, n=8)
        box(0, 1.78, 3.9, .5, .3, .4, rust, .04)
    for _ in range(26):
        s, z = roll.choice(both), (roll.random() - .5) * 10.4
        chunk(s * (1.55 - abs(z) * .1 + roll.random() * .3), -.02, z, .1 + roll.random() * .2, roll.choice([weed, rust, stone]))


if __name__ == '__main__':
    for name, build in (('house', house), ('wall', ruined_wall), ('wreck', wreck), ('crates', crates), ('shed', shed), ('hulk', hulk)):
        if name in sys.argv:
            roll.seed(len(name) * 7)
            build()
            portrait('ruin-' + name, bake('ruin-' + name, 1024 if name == 'house' else 768), yaw=.35, pitch=.9)
