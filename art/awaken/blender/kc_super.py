"""Missile silo. `part` is the complete rocket and leaves the shaft; its nose
stays at y 4.26 so the falling copy meets the ground."""
from yard import *

shell = material('rocket', 0xc9c0a4, .45, wear=.4, streaks=.35, grime=.35, noise_scale=3, dust=.1, reach=.5)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], slab, .03)
    ring = lambda r, y, n=12: [(r * math.sin(a), y, r * math.cos(a)) for a in (TAU / n / 2 + k * TAU / n for k in range(n))]
    # Stepped collar built as segments so that the shaft stays open.
    for k in range(12):
        a, b = (k - .5) * TAU / 12, (k + .5) * TAU / 12
        solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((3.3, .08), (2.85, .75), (1.1, .08), (1.1, .75))], concrete, .02)
        solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((2.3, .74), (2.1, 1.2), (1.05, .74), (1.05, 1.2))], panels if k % 3 else red, .02)
        solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in ((1.32, 1.19), (1.28, 1.36), (1.0, 1.19), (1.0, 1.36))], hazard, .01)
    cyl((0, .5, 0), (0, .55, 0), 1.08, hole, n=28)
    for k in range(6):
        a = k * TAU / 6 + .3
        cyl((1.02 * math.sin(a), .6, 1.02 * math.cos(a)), (1.02 * math.sin(a), 1.3, 1.02 * math.cos(a)), .035, KC.amber() if k % 2 else steel, n=6)
        with placed(yaw=a):
            box(0, 1.0, 2.24, .5, .3, .1, hole, pitch=-.42)
            floodlight(0, 1.3, 1.9, math.pi)
    # Split blast doors, raised on rams.
    for s in both:
        with placed(s * 2.05, 1.25, 0, roll=-s * .92):
            solid([(s * x, y, z) for x, z in ((-.05, -1.5), (-.05, 1.5), (1.15, -1.1), (1.15, 1.1), (1.35, -.4), (1.35, .4)) for y in (-.12, .14)], panels, .04)
            for i in range(-2, 3):
                box(s * .55, .16, i * .5, 1.1, .06, .1, hazard if i % 2 else steel, .01)
            box(s * .55, -.15, 0, .8, .08, 1.6, dark, .02)
        for z in (-.8, .8):
            cyl((s * 2.75, .7, z), (s * 2.45, 1.55, z), .09, steel, n=8)
            cyl((s * 2.85, .55, z), (s * 2.7, .95, z), .14, dark, n=8)
    # Service gantry behind the rocket, with an umbilical arm.
    for s in both:
        for z in (-3.2, -2.55):
            cyl((s * .42, .1, z), (s * .42, 4.3, z), .06, red, n=6)
    for i in range(6):
        y = .5 + i * .72
        for z in (-3.2, -2.55):
            cyl((-.42, y, z), (.42, y + .5, z), .026, red, n=4)
        for s in both:
            box(s * .42, y, -2.875, .06, .06, .7, red)
        box(0, y, -2.875, .8, .035, .62, steel)
    box(0, 3.4, -1.75, .3, .12, 1.7, steel, .02)
    box(0, 2.3, -1.75, .3, .12, 1.7, steel, .02)
    wire([(.12, 3.45, -2.4), (.12, 3.2, -1.6), (.12, 3.4, -.95)], .035, dark, 6)
    box(0, 4.36, -2.875, 1.0, .1, .8, plain, .02)
    cyl((.3, 4.4, -2.9), (.3, 5.3, -2.95), .02, dark, .008, n=5)
    box(-.3, 4.48, -2.9, .1, .16, .1, KC.amber())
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
    # Three-stage rocket: bells, fins, bands and a red warhead.
    for k in range(3):
        a = k * TAU / 3
        cyl((.24 * math.sin(a), 1.0, .24 * math.cos(a)), (.24 * math.sin(a), 1.36, .24 * math.cos(a)), .24, dark, .13, n=12)
        cyl((.24 * math.sin(a), .995, .24 * math.cos(a)), (.24 * math.sin(a), 1.01, .24 * math.cos(a)), .2, hole, n=12)
    cyl((0, 1.32, 0), (0, 2.7, 0), .56, shell, n=26)
    cyl((0, 1.32, 0), (0, 1.5, 0), .575, steel, n=26)
    for i in range(4):
        with placed(yaw=i * TAU / 4 + TAU / 8):
            solid([(d, y, z) for d in (-.03, .03) for y, z in ((1.2, .5), (1.12, .92), (1.5, .92), (2.05, .5))], red, .01)
            box(0, 2.1, .57, .1, 1.1, .05, steel, .01)
    for i in range(8):
        a = i * TAU / 8
        with placed(yaw=a):
            box(0, 2.4, .562, .22, .28, .02, red if i % 2 else dark)
    cyl((0, 2.68, 0), (0, 2.78, 0), .58, dark, n=26)
    cyl((0, 2.78, 0), (0, 3.3, 0), .56, shell, .5, n=26)
    cyl((0, 3.28, 0), (0, 3.36, 0), .52, yellow, n=26)
    surface([[(r * math.cos(TAU * i / 24), y, r * math.sin(TAU * i / 24)) for i in range(24)] for y, r in ((3.36, .5), (3.6, .46), (3.85, .34), (4.06, .19), (4.2, .07), (4.26, .01))][::-1], red)
    models = bake('kc-super', 1024)
    portrait('kc-super', models, yaw=.5, pitch=.5)
