"""Seraphim, the assault carrier: six fan wings around a halo reactor."""
from federation import *

if __name__ == '__main__':
    group('body')
    # Broad lifting hull with a raised spine and a visored bridge.
    solid([(s * x, y, z) for s in both for x, y, z in ((.3, .5, 1.9), (.7, .36, 1.3), (.86, .34, -1.1), (.6, .44, -1.84), (.5, .76, 2.02), (.98, .8, 1.2), (1.06, .82, -1.2), (.76, .8, -2.0), (.42, 1.06, 1.5), (.72, 1.3, .7), (.74, 1.32, -1.1), (.56, 1.16, -1.8))], white, .05)
    solid([(s * x, y, z) for s in both for x, y, z in ((.5, .18, 1.0), (.56, .16, -.9), (.66, .4, 1.3), (.76, .4, -1.2), (.3, .26, 1.3))], graphite, .03)
    solid([(s * x, y, z) for s in both for x, y, z in ((.4, .9, 1.84), (.62, .98, 1.3), (.3, 1.24, 1.36), (.44, 1.36, 1.0), (.42, 1.36, .72))], glass, .03)
    surface([[(-.66, .98, 1.22), (-.46, 1.38, .92), (.46, 1.38, .92), (.66, .98, 1.22)], [(-.66, .98, 1.12), (-.46, 1.38, .82), (.46, 1.38, .82), (.66, .98, 1.12)]], white, closed=False, caps=False)
    solid([(s * x, y, z) for s in both for x, y, z in ((.1, .8, 2.14), (.36, .78, 1.98), (.08, 1.02, 1.86), (.3, 1.0, 1.72), (.06, .66, 2.12))], blue, .015)
    for i in range(3):
        box(0, 1.335 - i * .02, -.72 - i * .28, .8, .05, .18, blue, .012)
        box(0, 1.37 - i * .02, -.72 - i * .28, .4, .02, .05, cyan)
    # Reactor well under the halo.
    cyl((0, 1.26, 0), (0, 1.44, 0), .54, graphite, .48, n=24, bevel=.02)
    cyl((0, 1.42, 0), (0, 1.5, 0), .36, cyan, .3, n=20)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.72, 1.26, .7), (1.0, .86, 1.12), (.76, 1.28, -1.1), (1.08, .88, -1.16), (.78, 1.31, .62), (1.05, .92, 1.0), (.82, 1.33, -1.0), (1.12, .94, -1.06))], blue, .015)
        box(s * .96, 1.02, 0, .03, .06, 1.3, cyan, roll=s * .7)
        # Six ducted lift fans, two rows of angelic wings.
        for z, x, r in ((1.02, 1.5, .4), (0, 1.76, .48), (-1.08, 1.56, .44)):
            solid([(s * a, y, z + d) for a in (.82, x - r * .6) for y in (.72, .86) for d in (-.2, .2)], graphite, .02)
            cyl((s * x, .64, z), (s * x, .98, z), r, white, r * 1.05, n=22, bevel=.03)
            cyl((s * x, .96, z), (s * x, 1.0, z), r * 1.0, blue, r * .95, n=22)
            cyl((s * x, .985, z), (s * x, 1.005, z), r * .86, hole, n=20)
            cyl((s * x, .62, z), (s * x, .65, z), r * .8, cyan, n=18)
            for k in range(7):
                with placed(s * x, 1.01, z, yaw=k * TAU / 7):
                    box(r * .46, 0, 0, r * .74, .014, r * .22, steel, pitch=.4)
            cyl((s * x, .98, z), (s * x, 1.05, z), r * .2, white, r * .12, n=10)
            # Feather fairings trail behind each fan.
            for j in range(3):
                a = .5 + j * .3
                u, v = s * (x + r * .92 * math.sin(a)), z - r * .92 * math.cos(a) + .1
                solid([(u + s * e * .03, y, v + f) for e in both for y, f in ((.7, .1), (.92, .1))] + [(u + s * (.16 - j * .02), y, v - .42 + j * .06) for y in (.84, .92)], blue if j % 2 else white, .006)
        # Plasma racks under the wings: three outlets a side.
        for i in range(3):
            x = (.68 + i * .42) * s
            loft([(1.76 - i * .22, x, .46, .06, .06), (1.6 - i * .22, x, .46, .1, .09), (.7, x, .46, .11, .1), (.4, x, .46, .06, .06)], white, 10, 3)
            cyl((x, .46, 1.74 - i * .22), (x, .46, 1.86 - i * .22), .07, graphite, .085, n=10)
            cyl((x, .46, 1.85 - i * .22), (x, .46, 1.87 - i * .22), .055, cyan, n=10)
            box(x, .58, .9, .07, .14, .3, graphite)
        # Chin cannon at the engine's muzzle point.
        box(s * .35, .6, 1.72, .2, .2, .3, graphite, .03)
        cyl((s * .35, .61, 1.8), (s * .35, .61, 2.12), .062, steel, n=10)
        cyl((s * .35, .61, 2.0), (s * .35, .61, 2.16), .088, graphite, n=12)
        # Vertical self-defence cells.
        octa(s * .83, -.96, .2, .22, .06, 1.1, 1.72, white, .96, .015)
        box(s * 1.03, 1.44, -.96, .02, .3, .24, blue)
        for i in both:
            cyl((s * .83, 1.7, -.96 + i * .1), (s * .83, 1.82, -.96 + i * .1), .07, cyan, .02, n=10)
        # Engines.
        cyl((s * .4, .84, -1.86), (s * .4, .86, -2.2), .2, graphite, .17, n=16)
        cyl((s * .4, .86, -2.18), (s * .4, .862, -2.205), .135, cyan, n=16)
        solid([(s * (x + d), y, z) for d in (-.025, .025) for x, y, z in ((.6, 1.12, -1.3), (.62, 1.1, -1.92), (.9, 1.86, -1.98), (.88, 1.84, -2.24))], white, .01)
        solid([(s * (x + d), y, z) for d in (-.033, .033) for x, y, z in ((.8, 1.6, -1.74), (.8, 1.6, -2.14), (.9, 1.865, -1.98), (.88, 1.845, -2.245))], blue)

    group('part')
    # Halo: broken ring with light bars, floating over the reactor.
    for k in range(3):
        a0 = k * TAU / 3
        rows = []
        for a in np.linspace(a0 + .14, a0 + TAU / 3 - .14, 8):
            u, v = math.sin(a), math.cos(a)
            rows.append([(u * .5, 1.66, v * .5), (u * .72, 1.62, v * .72), (u * .74, 1.7, v * .74), (u * .5, 1.76, v * .5)])
        surface(rows, white, closed=True)
        with placed(yaw=a0 + TAU / 6):
            box(0, 1.735, .62, .3, .03, .07, cyan)
            box(0, 1.64, .26, .05, .06, .5, graphite, .01)
        with placed(yaw=a0):
            solid([(s * x, y, z) for s in both for x, y, z in ((.07, 1.64, .54), (.07, 1.76, .54), (.03, 1.7, .92))], blue, .008)
    cyl((0, 1.5, 0), (0, 1.86, 0), .1, graphite, .07, n=12)
    ball(0, 1.9, 0, .11, .11, .11, cyan, 12, 6)
    models = bake('ld-seraphim', 1024)
    portrait('ld-seraphim', models, yaw=.7, pitch=.45, fill=1.0)
