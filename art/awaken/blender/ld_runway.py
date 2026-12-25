"""Jet base: twin magnetic catapults at x +-1.55 with energy arrestors.

Jets park over the lit boxes, so nothing tall stands there.
"""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 4.42, 4.42, .62, 0, .1, deck, 1, .03)
    for s in both:
        x = s * 1.6
        box(x, .13, .1, 2.6, .08, 8.2, navy, .012)
        for t in both:
            box(x + t * 1.2, .175, .1, .09, .03, 8.0, cyan)
            box(x + t * .32, .175, .1, .1, .03, 7.6, steel)
        box(x, .17, .1, .12, .015, 7.6, hole)
        for i in range(6):
            for t in both:
                solid([(x + t * a, y, 3.0 - i * 1.15 + z) for a, z in ((.4, .28), (.4, .1), (1.0, -.1), (1.0, -.28)) for y in (.17, .182)], white if i % 2 else blue)
        for i in range(5):
            box(x - .8 + i * .4, .175, 3.82, .22, .015, .36, white)
        # Shuttle block and raised deflector plate.
        box(x, .22, -2.9, .3, .1, .5, yellow, .02)
        solid([(x + t * 1.15, y, z) for t in both for y, z in ((.12, -4.25), (.12, -4.05), (.78, -4.36), (.78, -4.28))], shell, .015)
        solid([(x + t * .9, y, z) for t in both for y, z in ((.3, -4.085), (.3, -4.06), (.62, -4.215), (.62, -4.19))], hazard)
        for t in both:
            cyl((x + t * .7, .16, -4.3), (x + t * .7, .6, -4.38), .04, steel, n=6)
        # Outer wall of shield emitters and glazing.
        for i in range(5):
            z = -3.2 + i * 1.45
            octa(s * 3.72, z, .26, .26, .08, .08, .62, shell, .84, .02)
            octa(s * 3.72, z, .23, .23, .07, .6, .72, trim, .9, .012)
            cyl((s * 3.72, .72, z), (s * 3.72, .84, z), .08, cyan, .04, n=8)
            if i < 4:
                box(s * 3.72, .3, z + .72, .18, .36, .96, frame, .02)
                box(s * 3.72, .6, z + .72, .035, .32, .94, pane)
    # Centre island: ops block at the rear, energy cells, arming cart.
    box(0, .15, .1, .5, .12, 7.7, frame, .02)
    octa(0, -3.2, .4, .75, .12, .1, .95, shell, .94, .02)
    octa(0, -3.2, .38, .72, .11, .94, 1.3, pane, 1.12)
    octa(0, -3.2, .5, .88, .15, 1.29, 1.46, trim, .9, .02)
    octa(0, -3.2, .36, .7, .1, 1.45, 1.6, shell, .7, .02)
    cyl((0, 1.55, -3.5), (.02, 2.6, -3.55), .02, graphite, .008, n=5)
    ball(0, 1.75, -3.0, .16, .16, .16, shell, 14, 7)
    box(0, 1.76, -2.85, .16, .05, .03, cyan)
    for i in range(3):
        canister(0, .2, -1.75 + i * .55, .2, .55, trim if i == 1 else None)
    box(0, .42, .35, .32, .42, .5, frame, .03)
    box(0, .52, .61, .2, .1, .02, cyan)
    wire([(.1, .3, .6), (.34, .22, .8), (.62, .2, .82)], .03, dark, 6)
    for i in range(3):
        cyl((-.16 + i * .16, .32, 1.1), (-.16 + i * .16, .32, 1.85), .06, white, n=9)
        cyl((-.16 + i * .16, .32, 1.85), (-.16 + i * .16, .32, 2.04), .06, blue, .01, n=9)
    box(0, .23, 1.45, .5, .05, .8, yellow, .01)
    cargo(0, .21, 2.7, .4, .3, .5)
    octa(0, 3.6, .2, .2, .06, .2, 1.3, shell, .7, .015)
    cyl((0, 1.3, 3.6), (0, 1.42, 3.6), .1, cyan, .05, n=10)
    models = bake('ld-runway', 1024)
    portrait('ld-runway', models, yaw=.5, pitch=.65)
