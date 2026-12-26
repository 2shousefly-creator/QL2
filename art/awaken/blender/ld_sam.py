"""Air-defence array: two armoured cell banks around a phased radar.

Missiles leave at y 3.04, z 1.61, x +-1. `gun` is the pair of cell banks;
it tips about y 2, z -.08.
"""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 2.93, 2.93, .5, 0, .1, deck, 1, .03)
    octa(0, 0, 1.95, 1.95, .6, .08, .36, frame, 1, .03)
    octa(0, 0, 1.85, 1.85, .57, .34, .82, shell, .84, .03)
    octa(0, 0, 1.52, 1.52, .47, .8, .96, trim, .96, .02)
    cyl((0, .94, 0), (0, 1.1, 0), 1.15, graphite, n=28)
    cyl((0, 1.095, 0), (0, 1.12, 0), .98, cyan, n=28)
    for k in range(4):
        with placed(yaw=k * math.pi / 2):
            box(0, .58, 1.76, 1.1, .1, .04, cyan, pitch=-.55)
            for s in both:
                solid([(s * a, y, z) for a in (.72, .9) for y, z in ((.1, 1.9), (.1, 2.12), (.82, 1.5), (.82, 1.68))], shell, .02)
        with placed(yaw=k * math.pi / 2 + math.pi / 4):
            # Corner sensor posts joined by conduit.
            octa(0, 3.25, .22, .22, .07, .1, .95, shell, .8, .02)
            octa(0, 3.25, .2, .2, .06, .94, 1.06, trim, .9, .012)
            cyl((0, 1.06, 3.25), (0, 1.2, 3.25), .08, cyan, .04, n=8)
            wire([(0, .4, 3.05), (0, .2, 2.75), (0, .25, 2.2)], .05, graphite, 6)
    for i in range(3):
        cyl((2.25 + i * .2, .22, -.6), (2.25 + i * .2, .22, .35), .075, white, n=9)
        cyl((2.25 + i * .2, .22, .35), (2.25 + i * .2, .22, .58), .075, blue, .01, n=9)
    cargo(-2.45, .1, .0, .44, .36, .6)
    cargo(0, .1, -2.45, .7, .34, .44, 0, navy)

    group('part')
    cyl((0, 1.12, 0), (0, 1.36, 0), .86, shell, .76, n=24, bevel=.03)
    octa(0, -.1, .5, .62, .16, 1.34, 2.3, white, .84, .03)
    box(0, 1.84, .5, .5, .4, .06, graphite, .02, pitch=-.1)
    box(0, 1.86, .54, .34, .08, .03, cyan, pitch=-.1)
    group('gun')
    for s in both:
        cyl((s * .4, 2.0, -.08), (s * .7, 2.0, -.08), .22, graphite, n=16)
        # Bank of six cells, tilted .72 rad, doors open at the front.
        with placed(s * 1.02, 2.0, -.08, pitch=-.72):
            octa(0, 0, .42, .98, .12, -.34, .34, white, 1, .035)
            box(s * .43, 0, -.05, .03, .36, 1.3, blue, .012)
            box(0, .35, -.2, .5, .04, 1.0, trim, .012)
            box(0, .375, -.2, .08, .02, .8, cyan)
            box(0, 0, .98, .8, .68, .12, graphite, .03)
            box(0, 0, -1.0, .8, .68, .12, graphite, .03)
            for i in (-1, 0, 1):
                for j in both:
                    x, y = i * .24, j * .155
                    cyl((x, y, 1.02), (x, y, 1.07), .115, steel, n=12)
                    cyl((x, y, 1.06), (x, y, 1.2), .085, white, n=10)
                    cyl((x, y, 1.2), (x, y, 1.42), .085, blue, .01, n=10)
                    cyl((x, y, -1.06), (x, y, -1.1), .09, hole, n=10)
    group('part')
    # Phased-array mast.
    cyl((0, 2.28, -.2), (0, 2.6, -.2), .14, graphite, .1, n=12)
    with placed(0, 2.98, -.14, pitch=-.2):
        octa(0, 0, .52, .06, .02, -.36, .4, white, .8, .02)
        for i in range(3):
            for j in range(4):
                box(-.27 + j * .18, -.2 + i * .19, .075, .13, .13, .02, blue if (i + j) % 2 else cyan, .004)
    models = bake('ld-sam', 1024)
    portrait('ld-sam', models, yaw=.6, pitch=.38)
