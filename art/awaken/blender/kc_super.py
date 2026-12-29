"""Missile silo. `part` is the complete rocket and leaves the shaft; its nose
stands at y 9.1, see NOSE in arsenal.ts, so the falling copy meets the ground."""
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
            solid([(d, y, z) for d in (-.045, .045) for y, z in ((.98, .9), (.92, 1.62), (1.35, 1.66), (2.25, .92))], crimson, .015)
            box(0, 1.12, 1.62, .12, .5, .08, dark, .01)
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


if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], slab, .03)
    ring = lambda r, y, n=12: [(r * math.sin(a), y, r * math.cos(a)) for a in (TAU / n / 2 + k * TAU / n for k in range(n))]
    # Stepped collar built as segments so that the shaft stays open.
    for k in range(12):
        a, b = (k - .5) * TAU / 12, (k + .5) * TAU / 12
        solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((3.5, .08), (3.05, .75), (1.5, .08), (1.5, .75))], concrete, .02)
        solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((2.6, .74), (2.4, 1.15), (1.45, .74), (1.45, 1.15))], panels if k % 3 else red, .02)
        solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((1.74, 1.14), (1.7, 1.3), (1.4, 1.14), (1.4, 1.3))], hazard, .01)
    cyl((0, .5, 0), (0, .55, 0), 1.48, hole, n=28)
    for k in range(6):
        a = k * TAU / 6 + .3
        cyl((1.4 * math.sin(a), .6, 1.4 * math.cos(a)), (1.4 * math.sin(a), 1.25, 1.4 * math.cos(a)), .045, KC.amber() if k % 2 else steel, n=6)
        with placed(yaw=a):
            box(0, .97, 2.56, .5, .3, .1, hole, pitch=-.42)
            floodlight(0, 1.25, 2.2, math.pi)
    # Split blast doors, raised on rams.
    for s in both:
        with placed(s * 2.38, 1.2, 0, roll=-s * 1.02):
            solid([(s * x, y, z) for x, z in ((-.05, -1.75), (-.05, 1.75), (1.35, -1.3), (1.35, 1.3), (1.6, -.45), (1.6, .45)) for y in (-.12, .14)], panels, .04)
            for i in range(-2, 3):
                box(s * .55, .16, i * .5, 1.1, .06, .1, hazard if i % 2 else steel, .01)
            box(s * .55, -.15, 0, .8, .08, 1.6, dark, .02)
        for z in (-.8, .8):
            cyl((s * 3.1, .7, z), (s * 2.75, 1.6, z), .09, steel, n=8)
            cyl((s * 3.2, .55, z), (s * 3.05, .95, z), .14, dark, n=8)
    # Service gantry behind the rocket, with an umbilical arm.
    for s in both:
        for z in (-3.2, -2.55):
            cyl((s * .42, .1, z), (s * .42, 7.2, z), .07, red, n=6)
    for i in range(10):
        y = .5 + i * .72
        for z in (-3.2, -2.55):
            cyl((-.42, y, z), (.42, y + .5, z), .026, red, n=4)
        for s in both:
            box(s * .42, y, -2.875, .06, .06, .7, red)
        box(0, y, -2.875, .8, .035, .62, steel)
    for y in (2.9, 4.6, 6.3):
        box(0, y, -1.85, .34, .14, 1.5, steel, .02)
        box(0, y + .02, -1.16, .9, .22, .14, red, .02)
        wire([(.16, y + .1, -2.4), (.16, y - .22, -1.7), (.16, y + .05, -1.1)], .045, dark, 6)
    box(0, 7.26, -2.875, 1.1, .1, .85, plain, .02)
    cyl((.3, 7.3, -2.9), (.3, 8.4, -2.95), .025, dark, .008, n=5)
    box(-.3, 7.4, -2.9, .14, .2, .14, KC.amber())
    # Command bunker, fuel spheres, pipes and yard clutter.
    solid([(s * .95, y, z) for s in both for y, z in ((.1, 3.1), (.1, 4.2), (1.0, 3.2), (.92, 4.05))], concrete, .04)
    box(0, .72, 4.12, 1.2, .16, .08, window, pitch=-.16)
    box(0, 1.0, 3.62, 2.05, .1, 1.0, red, .02)
    dish(-.5, 1.45, 3.6, .34, yaw=.4, pitch=.5)
    for x, z in ((-3.45, -3.2), (3.45, -3.2)):
        ball(x, 1.0, z, .72, .72, .72, shell, 20, 12)
        for k in range(4):
            a = k * TAU / 4 + .78
            cyl((x + .6 * math.sin(a), .1, z + .6 * math.cos(a)), (x + .55 * math.sin(a), 1.0, z + .55 * math.cos(a)), .05, steel, n=6)
        cyl((x, .96, z), (x, 1.04, z), .735, red, n=24)
        wire([(x, 1.7, z), (x, 1.85, z), (x * .75, 1.85, z + .3), (x * .6, .9, z + .9), (x * .55, .5, z + 1.2)], .06, steel, 7)
    sandbags([(-4.1, 2.4), (-3.9, 3.8), (-2.5, 4.05)], 3, seed=4)
    sandbags([(2.5, 4.05), (3.9, 3.8), (4.1, 2.4)], 3, seed=7)
    crate(-3.9, .1, 1.2, .6, .44, .5, .1)
    barrel(3.9, .1, 1.2, red)
    barrel(3.92, .1, 1.55, plain)

    group('part')
    missile()
    models = bake('kc-super', 1024)
    portrait('kc-super', models, yaw=.5, pitch=.5)
