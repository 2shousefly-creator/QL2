"""Orbital uplink: a star lance held over a reactor well by four horns.

The `part` group is the lance. It turns about the origin while the strike
itself arrives from orbit.
"""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 4.42, 4.42, .7, 0, .1, deck, 1, .03)
    # Open well built from segments, with glowing inner coils.
    for k in range(12):
        a, b = (k - .5) * TAU / 12, (k + .5) * TAU / 12
        seg = lambda rows, m, bev=0: solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in rows], m, bev)
        seg(((3.3, .08), (3.0, .6), (1.1, .08), (1.1, .6)), frame, .02)
        seg(((2.75, .58), (2.35, 1.1), (1.1, .58), (1.1, 1.1)), shell, .025)
        seg(((2.3, 1.09), (2.2, 1.2), (1.08, 1.09), (1.08, 1.2)), trim if k % 3 else shell, .01)
        seg(((1.28, 1.19), (1.22, 1.34), (1.0, 1.19), (1.0, 1.34)), graphite, .01)
        seg(((1.03, .7), (1.03, .82), (.99, .7), (.99, .82)), cyan)
        seg(((1.03, 1.0), (1.03, 1.08), (.99, 1.0), (.99, 1.08)), cyan)
    cyl((0, .5, 0), (0, .56, 0), 1.08, hole, n=28)
    cyl((0, .55, 0), (0, .575, 0), .7, cyan, n=24)
    # Four accelerator horns curve in over the well.
    for k in range(4):
        with placed(yaw=k * math.pi / 2 + math.pi / 4):
            octa(0, 2.9, .5, .62, .18, .08, .9, shell, .85, .035)
            path = [(2.95, .85, .34), (3.0, 1.7, .3), (2.8, 2.5, .25), (2.35, 3.2, .19), (1.75, 3.7, .12)]
            for (z0, y0, r0), (z1, y1, r1) in zip(path, path[1:]):
                solid([(s * r0 * .7, y0, z0 + t * r0) for s in both for t in both] + [(s * r1 * .7, y1, z1 + t * r1) for s in both for t in both], white, .02)
            for (z0, y0, r0), (z1, y1, r1) in zip(path[:-1], path[1:]):
                cyl((0, y0 + .1, z0 - r0 * .98), (0, y1 - .04, z1 - r1 * .98), .035, cyan, n=6)
            for z, y, r in path[1:4]:
                box(0, y, z, r * 1.7, .12, r * 2.2, trim, .015)
            ball(0, 3.74, 1.64, .11, .11, .11, cyan, 12, 6)
            box(0, .55, 3.5, .5, .12, .04, cyan, pitch=-.1)
        with placed(yaw=k * math.pi / 2):
            box(0, .88, 2.62, 1.1, .26, .1, hole, pitch=-.65)
            box(0, .88, 2.66, .8, .06, .05, cyan, pitch=-.65)
    # Power banks and control block outside the ring.
    octa(0, 3.75, 1.0, .45, .15, .08, .8, shell, .95, .025)
    octa(0, 3.75, .95, .4, .13, .78, 1.06, pane, 1)
    octa(0, 3.75, 1.05, .5, .17, 1.04, 1.2, trim, .9, .02)
    for s in both:
        for i in range(3):
            canister(s * 3.8, .1, -.6 + i * .6, .24, 1.0 if i != 1 else 1.25, trim if i == 1 else None)
        wire([(s * 3.8, .9, 0), (s * 3.4, 1.0, 0), (s * 3.0, .6, 0)], .08, graphite, 7)
        cargo(s * 1.6, .1, 3.9, .5, .36, .44, .1 * s)
    octa(0, -3.75, 1.2, .4, .14, .08, 1.3, frame, .95, .03)
    for i in range(5):
        box(-.8 + i * .4, .8, -4.16, .24, .6, .04, cyan if i % 2 else trim)
    fan(-.5, 1.28, -3.75, .26)
    fan(.5, 1.28, -3.75, .26)

    group('part')
    # Three nested fins around a light core, tapering to a needle.
    cyl((0, 1.0, 0), (0, 1.3, 0), .2, graphite, .38, n=20)
    cyl((0, .98, 0), (0, 1.01, 0), .17, cyan, n=18)
    cyl((0, 1.28, 0), (0, 2.5, 0), .4, white, .46, n=24)
    cyl((0, 1.42, 0), (0, 1.54, 0), .425, blue, n=24)
    cyl((0, 2.42, 0), (0, 2.56, 0), .49, graphite, n=24)
    cyl((0, 2.55, 0), (0, 2.95, 0), .36, cyan, .3, n=20)
    for k in range(6):
        with placed(yaw=k * TAU / 6):
            box(0, 2.75, .36, .09, .44, .08, white, .012)
            box(0, 1.95, .455, .07, .7, .03, cyan if k % 2 else blue)
    cyl((0, 2.93, 0), (0, 3.08, 0), .46, blue, .44, n=24)
    surface([[(r * math.cos(TAU * i / 24), y, r * math.sin(TAU * i / 24)) for i in range(24)] for y, r in ((3.07, .43), (3.35, .36), (3.7, .22), (4.02, .1), (4.26, .01))][::-1], white)
    for k in range(3):
        with placed(yaw=k * TAU / 3):
            solid([(d, y, z) for d in (-.035, .035) for y, z in ((1.05, .3), (1.0, .86), (1.55, .9), (2.3, .44))], blue, .012)
            solid([(d, y, z) for d in (-.042, .042) for y, z in ((1.12, .72), (1.08, .87), (1.54, .905), (1.62, .8))], cyan)
            solid([(d, y, z) for d in (-.02, .02) for y, z in ((3.1, .4), (3.1, .56), (3.9, .13), (3.7, .2))], blue, .006)
    models = bake('ld-super', 1024)
    portrait('ld-super', models, yaw=.5, pitch=.5)
