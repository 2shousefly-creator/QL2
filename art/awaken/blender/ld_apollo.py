"""Apollo, the rocket carrier: ten sun-tipped rockets on an eight-wheeler.

The rack turns about y 1.5 at the origin, where the trunnions stand.
"""
from federation import *

sun = material('sun', 0xf0a52c, .38, wear=.4, bare=0xf4dca0, dust=.08)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, y, z in ((.56, .34, 1.4), (.56, .34, -1.42), (.62, .62, 1.52), (.62, .66, -1.5), (.6, .84, .8), (.6, .84, -1.44))], graphite, .02)
    # Forward cab with a wide visor.
    solid([(s * x, y, z) for s in both for x, y, z in ((.6, .5, 1.6), (.86, .62, 1.3), (.9, .62, .66), (.7, .58, 1.66), (.6, 1.1, 1.22), (.7, 1.16, .92), (.7, 1.12, .64))], white, .035)
    solid([(s * x, y, z) for s in both for x, y, z in ((.62, .84, 1.5), (.56, 1.08, 1.27), (.63, .86, 1.54), (.57, 1.1, 1.3))], glass, .01)
    box(0, 1.165, .92, .9, .05, .4, blue, .015)
    box(0, .6, 1.68, 1.0, .1, .08, graphite, .015)
    for s in both:
        panel([(s * .885, .8, .7), (s * .885, .8, 1.1), (s * .75, 1.05, 1.0), (s * .74, 1.05, .7)], glass, .03)
        cyl((s * .56, .7, 1.58), (s * .56, .695, 1.66), .06, dark, n=10)
        cyl((s * .56, .695, 1.65), (s * .56, .694, 1.665), .046, lamp, n=10)
        for i in range(4):
            z = 1.16 - i * .77
            cyl((s * .68, .31, z), (s * 1.04, .31, z), .31, rubber, n=18, bevel=.045)
            cyl((s * 1.02, .31, z), (s * 1.06, .31, z), .18, white, .14, n=12)
            cyl((s * 1.05, .31, z), (s * 1.075, .31, z), .07, blue, n=8)
            arch = [(z + t * .19, .7 if abs(t) < 2 else .58) for t in (-2, -1, 1, 2)]
            for (z0, h0), (z1, h1) in zip(arch, arch[1:]):
                panel([(s * .64, h0, z0), (s * 1.07, h0 - .03, z0), (s * 1.07, h1 - .03, z1), (s * .64, h1, z1)], white, .035)
        solid([(s * a, y, z) for a in (.62, .92) for y, z in ((.72, .5), (.86, .5), (.72, -1.46), (.86, -1.46))], white, .02)
        box(s * .925, .8, -.5, .02, .07, 1.5, blue)
        # Trunnions that carry the rack.
        solid([(s * x, y, z) for x in (.95, 1.09) for y, z in ((.8, -.42), (.8, .42), (1.38, -.2), (1.38, .2), (1.66, -.1), (1.66, .1))], white, .025)
        cyl((s * .93, 1.5, 0), (s * 1.13, 1.5, 0), .17, blue, n=16, bevel=.02)
        cyl((s * 1.12, 1.5, 0), (s * 1.145, 1.5, 0), .09, cyan, n=12)
        cyl((s * .5, .84, -.6), (s * .5, 1.2, -.86), .05, steel, n=8)
        # Stabiliser legs.
        box(s * .8, .6, -1.56, .16, .3, .14, graphite, .02)
        cyl((s * .8, .5, -1.6), (s * .8, .1, -1.66), .05, steel, n=8)
        cyl((s * .8, .06, -1.66), (s * .8, .1, -1.66), .15, graphite, n=12)
        box(s * .5, .56, -1.52, .16, .07, .02, ember)
    box(0, .87, -.4, 1.1, .05, 1.9, graphite, .01)
    box(0, 1.0, .5, .9, .22, .2, frame, .02)

    group('part')
    # 5 by 2 rack with a light back plate and warheads in every tube.
    box(0, 1.5, 0, 1.84, .84, .5, graphite, .03)
    for z in (-.86, .84):
        box(0, 1.5, z, 1.88, .84, .16, white, .03)
    for s in both:
        solid([(s * a, y, z) for a in (.9, .95) for y, z in ((1.14, -.9), (1.86, -.9), (1.2, .86), (1.8, .86))], white, .012)
        solid([(s * a, y, z) for a in (.945, .965) for y, z in ((1.36, -.7), (1.66, -.7), (1.42, .7), (1.6, .7))], blue)
    for row in range(2):
        for j in range(-2, 3):
            x, y = j * .34, 1.33 + row * .34
            cyl((x, y, -.98), (x, y, 1.02), .152, white if (j + row) % 2 else steel, n=14)
            cyl((x, y, 1.0), (x, y, 1.05), .16, graphite, n=14)
            cyl((x, y, 1.04), (x, y, 1.1), .12, white, n=12)
            cyl((x, y, 1.1), (x, y, 1.3), .12, sun, .016, n=12)
            cyl((x, y, -1.02), (x, y, -.97), .11, hole, n=10)
    # Sunburst crest on the roof.
    box(0, 1.93, 0, 1.76, .04, 1.3, white, .012)
    for k in range(9):
        a = (k - 4) * .3
        with placed(0, 1.955, -.4, yaw=a):
            box(0, 0, .56, .07, .02, .5, blue if k % 2 else sun)
    cyl((0, 1.94, -.4), (0, 1.985, -.4), .22, sun, n=16)
    for s in both:
        box(s * .8, 1.99, 0, .06, .05, 1.2, cyan)
    models = bake('ld-apollo', 1024)
    portrait('ld-apollo', models, yaw=.62, pitch=.42)
