"""Missile silo. `part` is the complete rocket and leaves the shaft; its nose
stands at y 9.1, see NOSE in arsenal.ts, so the falling copy meets the ground.
The game keeps it DEEP lower, so that only the head looks out of the shaft.

`lidL` and `lidR` are the blast doors, modelled shut. `boom` is the service
crane, `fan0`, `fan1`, `pump0` and `pump1` run while a warhead is being made."""
from forge import *
from yard import *

hull = material('hull', 0x3a3b36, .42, wear=.55, streaks=.45, grime=.4, noise_scale=3, dust=.08, edge=.03, reach=.5)
crimson = material('crimson', 0x8c1410, .34, wear=.32, streaks=.3, grime=.35, noise_scale=3, dust=.06, edge=.03, reach=.5)
shell = material('rocket', 0xc9c0a4, .45, wear=.4, streaks=.35, grime=.35, noise_scale=3, dust=.1, reach=.5)

def missile():
    # A heavy missile that fills its shaft: four bells under a skirt, two
    # stages in blackened steel with raceways down the sides, and a swollen
    # crimson head that carries the warheads.
    turn = lambda rows, m, n=32: surface([[(r * math.cos(TAU * i / n), y, r * math.sin(TAU * i / n)) for i in range(n)] for y, r in rows][::-1], m)
    for k in range(4):
        with placed(.42 * math.sin(k * TAU / 4 + .785), 0, .42 * math.cos(k * TAU / 4 + .785)):
            cyl((0, .86, 0), (0, 1.36, 0), .36, dark, .19, n=16)
            cyl((0, .85, 0), (0, .87, 0), .32, hole, n=16)
    turn(((1.2, .92), (1.3, 1.02), (1.75, .97), (1.8, .9)), dark)
    turn(((1.75, .93), (4.35, .93)), hull)
    for y in (2.02, 3.2, 4.2):
        turn(((y, .93), (y + .015, .965), (y + .085, .965), (y + .1, .93)), steel)
    turn(((2.4, .94), (2.405, .95), (2.72, .95), (2.725, .94)), crimson)
    for k in range(16):
        # Hazard blocks round the belt.
        with placed(yaw=k * TAU / 16):
            solid([(s * .1 + t * .06, 2.56 + t * .12, z) for s in both for t in both for z in (.9, .957)], yellow if k % 2 else dark)
    for k in range(4):
        with placed(yaw=k * TAU / 4 + TAU / 8):
            # Raceways, clamps and a grid fin on each side.
            solid([(x, y, z) for x in (-.09, .09) for y, z in ((1.8, .9), (1.9, 1.05), (6.0, 1.05), (6.15, .9))], steel, .02)
            for y in (2.15, 3.05, 3.95, 4.9, 5.7):
                box(0, y, 1.045, .26, .09, .05, dark, .01)
            # The fins stay within the shaft.
            solid([(d, y, z) for d in (-.045, .045) for y, z in ((.98, .9), (.92, 1.3), (1.5, 1.33), (2.45, .92))], crimson, .015)
            box(0, 1.2, 1.31, .11, .5, .06, dark, .01)
    # Between the stages the struts stand open.
    turn(((4.35, .8), (4.75, .8)), hole)
    for k in range(12):
        a, c = k * TAU / 12, (k + 1) * TAU / 12
        for p, q in ((a, c), (c, a)):
            cyl((.9 * math.sin(p), 4.33, .9 * math.cos(p)), (.9 * math.sin(q), 4.78, .9 * math.cos(q)), .032, steel, n=5)
    turn(((4.74, .93), (6.05, .93)), hull)
    for y in (4.74, 5.98):
        turn(((y, .93), (y + .015, .965), (y + .085, .965), (y + .1, .93)), steel)
    turn(((5.12, .94), (5.125, .95), (5.3, .95), (5.305, .94)), crimson)
    # The head is wider than what carries it.
    turn(((6.05, .93), (6.32, 1.12), (6.4, 1.14)), dark)
    turn(((6.4, 1.14), (7.05, 1.12), (7.45, 1.02), (7.85, .82), (8.2, .55), (8.45, .3)), crimson, 36)
    turn(((6.42, 1.145), (6.43, 1.165), (6.53, 1.165), (6.54, 1.145)), yellow, 36)
    turn(((7.42, 1.03), (7.44, 1.045), (7.5, 1.02), (7.52, .99)), steel, 36)
    turn(((8.4, .34), (8.5, .3), (8.72, .16), (8.9, .07), (9.1, .02)), dark, 24)
    for k in range(4):
        # Radiation signs all the way round, on a black disc.
        yaw, at = k * TAU / 4 + .35, 6.98
        sign = lambda r, q, depth: (((1.125 + depth) * math.sin(yaw + r * math.sin(q) / 1.12)), at + r * math.cos(q), (1.125 + depth) * math.cos(yaw + r * math.sin(q) / 1.12))
        for n in range(8):
            q0, q1 = n * TAU / 8, (n + 1) * TAU / 8
            solid([sign(r, q, d) for r in (0, .46) for q in (q0, (q0 + q1) / 2, q1) for d in (-.05, .012)], dark)
        for n in range(3):
            q = n * TAU / 3 + math.pi
            solid([sign(r, q + e, d) for r in (.13, .41) for e in (-.5, -.25, 0, .25, .5) for d in (-.03, .03)], yellow)
        solid([sign(.08, n * TAU / 8, d) for n in range(8) for d in (-.03, .032)], yellow)
    # Re-entry bodies show as ribs between the signs.
    for k in range(8):
        with placed(yaw=k * TAU / 8 + .35 + TAU / 16):
            solid([(x, y, z) for x in (-.045, .045) for y, z in ((6.55, 1.1), (7.05, 1.15), (7.45, 1.05), (7.85, .85), (8.15, .6), (7.4, .8), (6.6, .9))], dark, .012)


def half(s, r, n=14):
    """Outline of one half of a disc about the axis, from the seam round."""
    return [(s * r * math.sin(math.pi * k / n), r * math.cos(math.pi * k / n)) for k in range(n + 1)]


def door(s):
    """One leaf: a thick half disc with ribs, a striped seam and its share of
    the warning sign that the two of them make together."""
    # A dark plug that fills the mouth, and the armoured slab on top of it.
    solid([(x + s * .02, y, z) for x, z in half(s, 1.42) for y in (1.2, 1.36)], dark)
    solid([(x + s * .015, y, z) for x, z in half(s, 1.74) for y in (1.36, 1.46)] + [(x + s * .015, 1.56, z) for x, z in half(s, 1.6)], panels, .015)
    for t in both:
        with placed(s * .62, 1.565, t * 1.16, yaw=-s * t * .5):
            box(0, 0, 0, .1, .07, .56, steel, .012)
        box(s * 1.42, 1.56, t * .5, .34, .06, .1, steel, .01)
    # Stripes along the seam and a rim of bolts.
    for k in range(-5, 6):
        if abs(k) > 2:
            solid([(s * x, y, k * .28 + d + sk * x) for x in (.025, .2) for d in (-.07, .07) for sk in (.35,) for y in (1.5, 1.578)], yellow if k % 2 else dark)
    for x, z in half(s, 1.5, 9)[1:-1]:
        cyl((x, 1.55, z), (x, 1.6, z), .045, steel, n=7)
    solid([(x + s * .012, y, z) for x, z in half(s, .8) for y in (1.5, 1.585)], dark)
    sector = lambda a, b, r0, r1, n=6: [(s * .012 + r * math.cos(q), y, r * math.sin(q)) for q in (a + (b - a) * i / n for i in range(n + 1)) for r in (r0, r1) for y in (1.55, 1.605)]
    for a in (0,) if s > 0 else (TAU / 3, 2 * TAU / 3):
        for u, v in ((-.5, 0), (0, .5)):
            # Cut in two, because a wedge with a hollow back is not convex.
            solid(sector(a + u * TAU / 6, a + v * TAU / 6, .24, .7), yellow)
    solid([(x + s * .012, y, z) for x, z in half(s, .15, 6) for y in (1.55, 1.605)], yellow)
    # Hinge barrels and the arms that lift the leaf.
    for z in (-.95, .95):
        cyl((s * 1.86, 1.4, z - .2), (s * 1.86, 1.4, z + .2), .13, steel, n=12)
        solid([(s * x, y, z + d) for d in (-.12, .12) for x, y in ((1.86, 1.3), (1.9, 1.5), (1.2, 1.44), (1.15, 1.64))], red, .02)


bone('body')
solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], slab, .03)
# Stepped collar built as segments so that the shaft stays open.
for k in range(12):
    a, b = (k - .5) * TAU / 12, (k + .5) * TAU / 12
    solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((3.5, .08), (3.05, .75), (1.5, .08), (1.5, .75))], concrete, .02)
    solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((2.6, .74), (2.4, 1.1), (1.47, .74), (1.47, 1.1))], panels if k % 3 else red, .02)
    solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((1.74, 1.08), (1.72, 1.22), (1.44, 1.08), (1.44, 1.22))], hazard, .01)
cyl((0, .5, 0), (0, .55, 0), 1.5, hole, n=28)
for k in range(6):
    a = k * TAU / 6 + .3
    cyl((1.43 * math.sin(a), .56, 1.43 * math.cos(a)), (1.43 * math.sin(a), 1.12, 1.43 * math.cos(a)), .04, KC.amber() if k % 2 else steel, n=6)
    with placed(yaw=a):
        box(0, .97, 2.56, .5, .3, .1, hole, pitch=-.42)
# Pillow blocks of the hinges and the rams beside them.
for s in both:
    for z in (-.95, .95):
        solid([(s * x, y, z + d) for d in (-.3, .3) for x, y in ((1.74, 1.08), (2.2, 1.08), (1.78, 1.4), (1.98, 1.4))], steel, .02)
    for z in (-.42, .42):
        cyl((s * 2.95, .7, z), (s * 2.1, 1.34, z), .1, dark, n=10)
        cyl((s * 3.05, .62, z), (s * 2.6, .96, z), .15, red, n=10)
    # Beacons on posts, and lamps that light the doors.
    for t in both:
        cyl((s * 2.72, .5, t * 2.3), (s * 2.72, 1.72, t * 2.3), .05, steel, n=6)
        cyl((s * 2.72, 1.72, t * 2.3), (s * 2.72, 1.78, t * 2.3), .11, dark, n=10)
        cyl((s * 2.72, 1.78, t * 2.3), (s * 2.72, 1.95, t * 2.3), .085, KC.amber(), .06, n=10)
# Mast of the service crane.
for s in both:
    for z in (-3.3, -2.8):
        cyl((s * .28, .1, z), (s * .28, 4.1, z), .07, red, n=6)
for i in range(6):
    y = .5 + i * .6
    for z in (-3.3, -2.8):
        cyl((-.28, y, z), (.28, y + .45, z), .026, red, n=4)
    for s in both:
        cyl((s * .28, y + .45, -3.3), (s * .28, y, -2.8), .026, red, n=4)
box(0, 2.1, -3.05, .9, .05, .85, steel)
railing([(-.45, 2.12, -3.45), (.45, 2.12, -3.45)], .25)
cyl((0, 4.08, -3.05), (0, 4.22, -3.05), .42, dark, n=18)
# Command bunker, cooling towers, fuel spheres, pipes and yard clutter.
solid([(s * .95, y, z) for s in both for y, z in ((.1, 3.1), (.1, 4.2), (1.0, 3.2), (.92, 4.05))], concrete, .04)
box(0, .72, 4.12, 1.2, .16, .08, window, pitch=-.16)
box(0, 1.0, 3.62, 2.05, .1, 1.0, red, .02)
dish(-.5, 1.45, 3.6, .34, yaw=.4, pitch=.5)
for x, z in ((-3.45, -3.2), (3.45, -3.2)):
    ball(x, 1.0, z, .66, .66, .66, shell, 20, 12)
    for k in range(4):
        a = k * TAU / 4 + .78
        cyl((x + .55 * math.sin(a), .1, z + .55 * math.cos(a)), (x + .5 * math.sin(a), 1.0, z + .5 * math.cos(a)), .05, steel, n=6)
    cyl((x, .96, z), (x, 1.04, z), .675, red, n=24)
    wire([(x, 1.66, z), (x, 1.85, z), (x * .75, 1.85, z + .3), (x * .6, .9, z + .9), (x * .55, .5, z + 1.2)], .06, steel, 7)
for i, s in enumerate(both):
    x = s * 3.55
    solid([(x + a * .55, y, d * .62) for a in both for d in both for y in (.08, .5)], plain, .03)
    cyl((x, .48, 0), (x, 1.02, 0), .52, panels, .44, n=20)
    cyl((x, 1.0, 0), (x, 1.05, 0), .5, red, n=20)
    cyl((x, 1.02, 0), (x, 1.056, 0), .4, hole, n=20)
    wire([(x - s * .5, .4, .3), (x - s * .8, .4, .3), (x - s * .95, .7, .3)], .08, steel, 7)
    # Guides of the feed pumps.
    for z in (1.5,):
        box(x, .3, z, .5, .44, .5, plain, .02)
        cyl((x, .5, z), (x, .95, z), .17, steel, n=12)
sandbags([(-4.1, 2.6), (-3.9, 3.8), (-2.5, 4.05)], 3, seed=4)
sandbags([(2.5, 4.05), (3.9, 3.8), (4.1, 2.6)], 3, seed=7)
barrel(-3.9, .1, 2.15, red)
barrel(3.9, .1, 2.15, plain)

for i, s in enumerate(both):
    bone(f'fan{i}', (s * 3.55, 1.06, 0), 'body')
    for k in range(5):
        with placed(s * 3.55, 1.075, 0, yaw=k * TAU / 5):
            box(.2, 0, 0, .36, .016, .15, steel, pitch=.3)
    cyl((s * 3.55, 1.03, 0), (s * 3.55, 1.12, 0), .08, red, n=10)
    bone(f'pump{i}', (s * 3.55, .95, 1.5), 'body')
    cyl((s * 3.55, .7, 1.5), (s * 3.55, 1.3, 1.5), .11, plain, n=10)
    box(s * 3.55, 1.32, 1.5, .52, .12, .2, red, .02)

bone('boom', (0, 4.22, -3.05), 'body')
# The crane arm reaches over the middle of the doors with its tool head.
cyl((0, 4.2, -3.05), (0, 4.62, -3.05), .3, yellow, .24, n=16)
solid([(s * a, y, z) for s in both for a, y, z in ((.16, 4.35, -2.9), (.16, 4.66, -2.9), (.09, 4.5, .15), (.09, 4.64, .15))], yellow, .02)
for i in range(6):
    box(0, 4.5 + i * .015, -2.5 + i * .46, .37 - i * .028, .2 - i * .01, .06, dark, .005)
box(0, 4.45, -3.62, .5, .36, .44, dark, .03)
box(.32, 4.42, -2.72, .26, .34, .34, window, .02)
cyl((0, 4.55, 0), (0, 3.0, 0), .035, steel, n=6)
box(0, 4.44, 0, .26, .2, .3, red, .02)
cyl((0, 3.05, 0), (0, 2.78, 0), .16, dark, .1, n=12)
cyl((0, 2.79, 0), (0, 2.6, 0), .05, warm, .02, n=8)

bone('lidL', (1.86, 1.4, 0), 'body')
door(1)
bone('lidR', (-1.86, 1.4, 0), 'body')
door(-1)

bone('part', (0, 0, 0))
missile()
finish('kc-super')
