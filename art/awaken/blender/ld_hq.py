"""Liên Đoàn command centre: a stepped ceramic citadel with shield pylons.

The sensor crown is the `part` group and spins about the origin. Groups
tier2..tier5 are bolted on as the HQ is upgraded.
"""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 2.93, 2.93, .55, 0, .1, deck, 1, .03)
    # Battered base with recessed glazing between vertical ribs.
    octa(0, -.25, 2.3, 2.1, .6, .08, .42, frame, 1, .03)
    octa(0, -.25, 2.16, 1.96, .56, .4, 1.28, pane, .95)
    octa(0, -.25, 2.26, 2.06, .6, 1.24, 1.5, shell, .97, .03)
    for s in both:
        for z in (-1.25, -.6, .05, .7):
            solid([(s * x, y, z + d) for d in (-.07, .07) for x, y in ((2.12, .1), (2.42, .1), (2.05, 1.3), (2.24, 1.3))], shell, .02)
        for x in (-.5, .5, -1.25, 1.25):
            solid([(x + d, y, -.25 + -1 * w) for d in (-.07, .07) for w, y in ((1.92, .1), (2.22, .1), (1.85, 1.3), (2.04, 1.3))], shell, .02)
        solid([(s * x, y, z) for x, y, z in ((2.29, 1.3, -1.6), (2.29, 1.3, 1.1), (2.285, 1.42, -1.6), (2.285, 1.42, 1.1), (2.2, 1.3, 0), (2.2, 1.42, 0))], trim)
    # Grand entrance: ramp, blast doors and a lit portal.
    for s in both:
        solid([(s * x, y, z) for x in (.78, 1.16) for y, z in ((.08, 1.5), (.08, 2.3), (1.42, 1.5), (1.42, 1.86))], shell, .03)
        box(s * .97, .8, 2.07, .1, .74, .04, cyan, pitch=-.34)
        solid([(s * a, y, z) for a in (1.5, 1.86) for y, z in ((.62, 1.86), (.62, 1.93), (.98, 1.83), (.98, 1.9))], cyan)
    box(0, .72, 1.78, 1.56, 1.24, .12, hole)
    for s in both:
        solid([(s * a, y, z) for a, y in ((.02, .1), (.74, .1), (.02, 1.22), (.74, 1.22)) for z in (1.84, 1.92)], frame, .02)
        solid([(s * a, y, z) for a, y in ((.02, .5), (.02, .74), (.52, .92), (.52, 1.12)) for z in (1.92, 1.945)], trim)
    solid([(s * 1.2, y, z) for s in both for y, z in ((1.36, 1.5), (1.36, 2.0), (1.62, 1.5), (1.56, 1.9))], trim, .03)
    solid([(s * .76, y, z) for s in both for y, z in ((.08, 1.9), (.17, 1.96), (.09, 2.78))], frame, .01)
    for i in range(3):
        for s in both:
            solid([(s * a, .175 - .034 * i - t * .004, 2.1 + i * .2 + b) for a, b in ((0, .07), (0, .13), (.32, -.07), (.32, -.01)) for t in (0, 3)], cyan)
    # Second and third terraces.
    octa(0, -.25, 1.72, 1.6, .5, 1.48, 1.62, frame, 1, .02)
    octa(0, -.25, 1.62, 1.5, .46, 1.6, 2.1, pane, .96)
    octa(0, -.25, 1.74, 1.62, .5, 2.08, 2.3, shell, .96, .03)
    for a in range(8):
        t = a * TAU / 8 + TAU / 16
        x, z = 1.62 * math.sin(t), -.25 + 1.5 * math.cos(t)
        box(x, 1.85, z, .1, .52, .14, shell, .015, yaw=t)
    octa(0, -.1, 1.2, 1.15, .36, 2.28, 2.42, trim, 1, .02)
    octa(0, -.1, 1.08, 1.03, .32, 2.4, 2.86, pane, 1.05)
    octa(0, -.1, 1.26, 1.21, .38, 2.84, 3.02, shell, .9, .03)
    octa(0, 0, .8, .8, .24, 3.0, 3.14, frame, .94, .02)
    cyl((0, 3.12, 0), (0, 3.34, 0), .52, shell, .42, n=20, bevel=.03)
    cyl((0, 3.3, 0), (0, 3.4, 0), .3, graphite, n=16)
    # Terrace plant that breaks up the flat roofs, front and rear.
    for s in both:
        fan(s * 1.55, 1.5, -1.62, .24)
        box(s * 1.98, 1.6, -.4, .3, .2, .9, frame, .03)
        for i in range(4):
            box(s * 1.98, 1.71, -.7 + i * .2, .22, .02, .08, dark)
        box(s * 1.33, 2.36, -.95, .34, .16, .5, frame, .02)
        cyl((s * 1.35, 2.3, .72), (s * 1.35, 2.42, .72), .17, trim, .13, n=12)
        cyl((s * 1.35, 2.42, .72), (s * 1.35, 2.5, .72), .1, cyan, .05, n=10)
        wire([(s * .8, .1, -2.42), (s * .8, 1.2, -2.3), (s * .8, 1.6, -2.1)], .05, graphite, 6)
    box(0, .66, -2.32, .9, 1.06, .1, frame, .02)
    box(0, 1.04, -2.385, .56, .06, .02, cyan)
    # Four emitters at the corners. They hold the base shield.
    for s in both:
        for t in both:
            pylon(s * 2.42, t * 2.42, 2.3)
    cargo(-1.75, .1, 2.42, .42, .3, .34, .15)
    cargo(1.72, .1, 2.45, .42, .34, .34, -.1, navy)
    canister(2.35, .1, 1.62, .13, .44)
    canister(-2.4, .1, 1.62, .13, .44, trim)

    group('part')
    # Rotating sensor crown: a swept array, balance arm and beacon.
    cyl((0, 3.38, 0), (0, 3.56, 0), .2, steel, n=14)
    cyl((0, 3.54, 0), (0, 3.66, 0), .4, shell, .34, n=18, bevel=.02)
    cyl((0, 3.66, 0), (0, 3.7, 0), .24, cyan, n=16)
    cloth_sheet([[(1.0 * math.sin(a), y, .5 - .72 * math.cos(a) + (y - 3.9) * .22) for a in (-1.05 + i * .3 for i in range(8))] for y in (3.62, 3.86, 4.1)], shell, (0, 0, -.05))
    for y in (3.7, 3.86, 4.02):
        wire([(.985 * math.sin(a), y, .53 - .72 * math.cos(a) + (y - 3.9) * .22) for a in (-.98 + i * .28 for i in range(8))], .02, trim if y == 3.86 else frame, 4)
    for s in both:
        wire([(s * .24, 3.6, 0), (s * .7, 3.8, .0)], .03, graphite, 5)
    wire([(0, 3.66, .1), (0, 3.82, .52)], .026, graphite, 5)
    ball(0, 3.84, .54, .07, .07, .07, cyan, 9, 6)
    solid([(s * x, y, z) for s in both for x, y, z in ((.1, 3.56, -.3), (.1, 3.72, -.3), (.05, 3.58, -.95), (.05, 3.68, -.95))], trim, .012)

    group('tier2')
    # Armoured cheeks and a pair of point-defence domes.
    for s in both:
        solid([(s * x, y, z) for x, y in ((1.24, .1), (1.9, .1), (1.24, 1.2), (1.86, 1.2)) for z in (1.84 if y > 1 else 1.94, 2.02 if y > 1 else 2.2)], shell, .03)
        box(s * 1.56, .72, 2.15, .4, .12, .03, cyan, pitch=-.14)
        ball(s * 1.92, 1.5, .95, .22, .2, .22, shell, 14, 5, .01)
        cyl((s * 1.92, 1.58, 1.1), (s * 1.92, 1.66, 1.5), .035, graphite, n=8)
    group('tier3')
    # Tall relay spires at the rear of the citadel.
    for s in both:
        octa(s * 1.05, -1.5, .16, .16, .05, 2.26, 3.9, shell, .55, .015)
        octa(s * 1.05, -1.5, .12, .12, .04, 3.9, 4.0, trim, 1.2, .01)
        cyl((s * 1.05, 4.0, -1.5), (s * 1.05, 4.7, -1.5), .035, steel, .012, n=6)
        for i in range(3):
            box(s * 1.05, 2.8 + i * .34, -1.36 + i * .016, .06, .16, .02, cyan)
    group('tier4')
    # Shield conduits join the pylons, which gain a second stage.
    for s in both:
        for t in both:
            octa(s * 2.42, t * 2.42, .22, .22, .07, 2.3, 3.15, shell, .7, .015)
            octa(s * 2.42, t * 2.42, .2, .2, .06, 3.13, 3.26, trim, .8, .012)
            cyl((s * 2.42, 3.24, t * 2.42), (s * 2.42, 3.44, t * 2.42), .09, cyan, .03, n=8)
        box(s * 2.62, .3, -.1, .24, .34, 3.9, shell, .03)
        box(s * 2.62, .49, -.1, .1, .03, 3.7, cyan)
    group('tier5')
    # Cobalt buttresses, banners and an upper halo.
    for s in both:
        solid([(s * x, y, z) for x, y in ((1.3, 2.3), (1.72, 2.3), (1.14, 3.3), (1.3, 3.36)) for z in (-.5, .3)], trim, .03)
        box(s * 1.52, 2.8, -.1, .04, .5, .5, cyan, roll=s * .42)
        flag(s * .52, 2.86, 1.44, .5, .92)
        wire([(s * .52, 2.9, 1.0), (s * .52, 2.88, 1.44)], .025, steel, 5)
        solid([(s * x, y, z) for x, y in ((.5, 3.0), (.9, 3.0), (.62, 3.44), (.74, 3.44)) for z in (.62, .86)], shell, .02)
    models = bake('ld-hq', 1024)
    portrait('ld-hq', models, yaw=.55, pitch=.55)
