"""Liên Đoàn command centre: a citadel of ceramic terraces under a glass bridge.

Two galleries flank it, a landing pad and a coolant plant stand in front, and
four shield pylons mark the corners. The sensor crown is the `part` group and
spins about the origin. Groups tier2..tier5 are bolted on as the HQ is upgraded.
"""
from federation import *


def ringed(x, z, w, d, cut, y, mat, wide=.07, high=.03):
    """A thin band laid along the outline of an octagon."""
    p = [(x + a, z + b) for a, b in ((w, -d + cut), (w, d - cut), (w - cut, d), (-w + cut, d), (-w, d - cut), (-w, -d + cut), (-w + cut, -d), (w - cut, -d))]
    for (x0, z0), (x1, z1) in zip(p, p[1:] + p[:1]):
        box((x0 + x1) / 2, y, (z0 + z1) / 2, math.dist((x0, z0), (x1, z1)) + wide * .4, high, wide, mat, yaw=-math.atan2(z1 - z0, x1 - x0))


if __name__ == '__main__':
    group('body')
    octa(0, 0, 5.9, 5.9, 1.1, 0, .1, deck, 1, .03)
    ringed(0, 0, 5.55, 5.55, 1.0, .11, cyan, .06, .02)
    octa(0, -.4, 3.75, 3.6, 1.0, .08, .2, frame, 1, .02)

    # ---- three terraces with recessed glass between vertical ribs
    octa(0, -.4, 3.45, 3.3, .95, .16, .62, frame, 1, .03)
    octa(0, -.4, 3.25, 3.1, .9, .6, 1.66, pane, .97)
    octa(0, -.4, 3.42, 3.27, .95, 1.62, 1.96, shell, .97, .04)
    for s in both:
        for z in (-2.35, -1.55, -.75, .05, .85, 1.65):
            solid([(s * x, y, z - .05 + d) for d in (-.1, .1) for x, y in ((3.2, .16), (3.62, .16), (3.12, 1.68), (3.38, 1.68))], shell, .02)
        for x in (.8, 1.6, 2.35):
            solid([(s * x + d, y, -.4 - w) for d in (-.1, .1) for w, y in ((3.05, .16), (3.47, .16), (2.97, 1.68), (3.23, 1.68))], shell, .02)
        solid([(s * 2.35 + d, y, -.4 + w) for d in (-.1, .1) for w, y in ((3.05, .16), (3.47, .16), (2.97, 1.68), (3.23, 1.68))], shell, .02)
        box(s * 3.4, 1.8, -.35, .06, .16, 3.4, trim, .012)
    octa(0, -.3, 2.62, 2.5, .72, 1.94, 2.14, frame, 1, .02)
    octa(0, -.3, 2.48, 2.36, .68, 2.12, 2.82, pane, .97)
    octa(0, -.3, 2.66, 2.54, .73, 2.78, 3.08, shell, .96, .04)
    for a in range(16):
        t = a * TAU / 16 + TAU / 32
        k = 1 / max(abs(math.sin(t)), abs(math.cos(t)), .72 * (abs(math.sin(t)) + abs(math.cos(t))))
        box(2.45 * k * math.sin(t), 2.46, -.3 + 2.33 * k * math.cos(t), .12, .7, .18, shell, .015, yaw=t)
    ringed(0, -.3, 2.56, 2.44, .7, 3.09, trim, .16, .05)

    # ---- the bridge: glass that leans out under a cobalt brow
    octa(0, 0, 1.5, 1.5, .44, 3.06, 3.34, shell, .92, .03)
    octa(0, 0, 1.36, 1.36, .4, 3.32, 4.12, pane, 1.2)
    for k in range(8):
        with placed(yaw=k * TAU / 8):
            for i in ((-.44, .44) if k % 2 else (-.62, 0, .62)):
                solid([(i * (1 if y < 3.7 else 1.2) + d, y, z) for d in (-.035, .035) for y, z in ((3.32, 1.33), (3.32, 1.42), (4.12, 1.6), (4.12, 1.7))], shell)
    octa(0, 0, 1.78, 1.78, .52, 4.1, 4.3, trim, 1, .03)
    octa(0, 0, 1.68, 1.68, .5, 4.28, 4.5, shell, .8, .03)
    octa(0, 0, .95, .95, .28, 4.48, 4.62, frame, .94, .02)
    cyl((0, 4.6, 0), (0, 4.86, 0), .68, shell, .54, n=22, bevel=.03)
    cyl((0, 4.84, 0), (0, 4.94, 0), .38, graphite, n=16)
    for k in range(4):
        with placed(yaw=k * TAU / 4 + TAU / 8):
            box(0, 4.42, 1.32, .5, .05, .3, trim, .012, pitch=.42)

    # ---- grand entrance: ramp, blast doors and a lit portal
    for s in both:
        solid([(s * x, y, z) for x in (1.05, 1.62) for y, z in ((.1, 2.5), (.1, 3.95), (1.98, 2.5), (1.98, 3.3))], shell, .04)
        box(s * 1.34, 1.08, 3.64, .13, 1.1, .04, cyan, pitch=-.33)
        solid([(s * x, y, z) for x, y, z in ((1.6, .16, 2.7), (2.1, .16, 2.7), (1.6, .16, 3.5), (1.6, 1.5, 2.7), (1.75, 1.5, 2.7), (1.6, 1.5, 3.1))], trim, .03)
    box(0, .98, 2.96, 2.16, 1.8, .14, hole)
    for s in both:
        solid([(s * a, y, z) for a, y in ((.03, .16), (1.02, .16), (.03, 1.74), (1.02, 1.74)) for z in (3.04, 3.14)], frame, .02)
        solid([(s * a, y, z) for a, y in ((.03, .72), (.03, 1.04), (.74, 1.32), (.74, 1.6)) for z in (3.14, 3.17)], trim)
    solid([(s * x, y, z) for s in both for x, y, z in ((1.72, 1.94, 2.4), (1.72, 1.94, 3.5), (1.6, 2.34, 2.4), (1.6, 2.2, 3.36))], trim, .04)
    box(0, 2.1, 3.47, 1.9, .06, .03, cyan)
    solid([(s * 1.05, y, z) for s in both for y, z in ((.09, 3.1), (.2, 3.2), (.1, 5.0))], frame, .01)
    for i in range(4):
        for s in both:
            solid([(s * a, .2 - .017 * i * 3 - t * .006 + .01, 3.5 + i * .4 + b) for a, b in ((0, .1), (0, .19), (.46, -.1), (.46, -.01)) for t in (0, 3)], cyan)

    # ---- a gallery on each side, joined by glass corridors
    for s in both:
        octa(s * 4.55, -.7, .92, 2.75, .34, .08, .4, frame, 1, .03)
        octa(s * 4.55, -.7, .84, 2.62, .3, .38, .98, pane, .98)
        octa(s * 4.55, -.7, .94, 2.78, .35, .95, 1.4, shell, .82, .04)
        for i in range(6):
            solid([(s * (4.55 + e), y, -2.75 + i * .82 + d) for d in (-.07, .07) for e, y in ((.78, .1), (1.02, .1), (.76, 1.0), (.94, 1.0))], shell, .015)
        for i in range(3):
            box(s * 4.55, 1.42, -2.2 + i * 1.45, 1.1, .05, .95, trim, .015)
        box(s * 4.55, 1.45, -.7, .1, .05, 4.1, cyan)
        box(s * 4.55, .62, 2.1, .74, .72, .06, frame, .015)
        box(s * 4.55, .84, 2.14, .5, .07, .03, cyan)
        for z in (-1.9, .3):
            solid([(s * x, y, z + d) for x in (3.2, 3.95) for y, d in ((.1, -.42), (.1, .42), (.9, -.3), (.9, .3))], pane)
            box(s * 3.58, .96, z, .72, .1, .74, shell, .02)
    # Plant on the lower terrace.
    for s in both:
        fan(s * 2.45, 1.97, -2.75, .34)
        for i in range(3):
            box(s * 3.02, 2.04, -1.4 + i * .62, .42, .16, .42, frame, .02)
            box(s * 3.02, 2.13, -1.4 + i * .62, .3, .02, .08, dark)
        cyl((s * 2.9, 1.95, 1.6), (s * 2.9, 2.12, 1.6), .24, trim, .18, n=14)
        cyl((s * 2.9, 2.12, 1.6), (s * 2.9, 2.24, 1.6), .14, cyan, .07, n=10)
        wire([(s * 1.4, .1, -4.0), (s * 1.4, 1.7, -3.75), (s * 1.4, 2.1, -3.3)], .07, graphite, 6)
    box(0, .95, -3.72, 1.3, 1.5, .14, frame, .02)
    box(0, 1.5, -3.81, .8, .08, .02, cyan)

    # ---- landing pad, front left
    octa(-3.75, 4.05, 1.42, 1.42, .42, .08, .26, frame, .96, .03)
    octa(-3.75, 4.05, 1.26, 1.26, .37, .25, .285, deck, 1)
    ringed(-3.75, 4.05, 1.12, 1.12, .33, .295, trim, .13, .02)
    for s in both:
        box(-3.75 + s * .3, .3, 4.05, .13, .02, .9, white)
        for t in both:
            cyl((-3.75 + s * 1.02, .27, 4.05 + t * 1.02), (-3.75 + s * 1.02, .36, 4.05 + t * 1.02), .07, cyan, .04, n=8)
    box(-3.75, .3, 4.05, .6, .02, .13, white)
    # ---- coolant plant and stores, front right
    for i, (x, z) in enumerate(((3.1, 3.4), (4.05, 3.4), (3.58, 4.25))):
        cyl((x, .08, z), (x, .24, z), .46, frame, n=18, bevel=.02)
        cyl((x, .24, z), (x, 1.3, z), .38, shell, .34, n=18, bevel=.03)
        cyl((x, .62, z), (x, .8, z), .392, trim, .385, n=18)
        cyl((x, 1.28, z), (x, 1.4, z), .28, graphite, n=16)
        cyl((x, 1.39, z), (x, 1.42, z), .2, cyan, n=14)
    wire([(3.1, .34, 3.86), (3.3, .3, 4.1), (3.5, .34, 4.0)], .06, graphite, 6)
    wire([(4.05, .5, 2.95), (4.2, .5, 2.5), (4.4, .5, 2.15)], .07, graphite, 6)
    cargo(4.75, .1, 4.1, .62, .42, .48, .2)
    cargo(4.7, .1, 3.2, .5, .36, .46, -.1, navy)
    # Four emitters at the corners. They hold the base shield.
    for s in both:
        for t in both:
            pylon(s * 5.05, t * 5.05, 2.9, 1.35)

    group('part')
    # Rotating sensor crown: a swept array, balance arm and beacon.
    cyl((0, 4.92, 0), (0, 5.16, 0), .26, steel, n=14)
    cyl((0, 5.14, 0), (0, 5.32, 0), .54, shell, .46, n=20, bevel=.02)
    cyl((0, 5.32, 0), (0, 5.37, 0), .32, cyan, n=16)
    arc = [-1.05 + i * .3 for i in range(8)]
    cloth_sheet([[(1.45 * math.sin(a), y, .72 - 1.05 * math.cos(a) + (y - 5.7) * .22) for a in arc] for y in (5.26, 5.62, 5.98)], shell, (0, 0, -.07))
    for y in (5.38, 5.62, 5.86):
        wire([(1.43 * math.sin(a), y, .765 - 1.05 * math.cos(a) + (y - 5.7) * .22) for a in arc], .03, trim if y == 5.62 else frame, 4)
    for s in both:
        wire([(s * .34, 5.24, 0), (s * 1.0, 5.54, 0)], .042, graphite, 5)
    wire([(0, 5.32, .14), (0, 5.56, .76)], .036, graphite, 5)
    ball(0, 5.6, .8, .1, .1, .1, cyan, 10, 6)
    solid([(s * x, y, z) for s in both for x, y, z in ((.14, 5.18, -.42), (.14, 5.42, -.42), (.07, 5.22, -1.36), (.07, 5.36, -1.36))], trim, .012)

    group('tier2')
    # Armoured cheeks and four point-defence domes.
    for s in both:
        solid([(s * x, y, z) for x, y in ((2.0, .16), (3.0, .16), (2.05, 1.6), (2.8, 1.6)) for z in ((2.85, 3.05) if y > 1 else (3.0, 3.35))], shell, .04)
        box(s * 2.48, .92, 3.23, .6, .16, .03, cyan, pitch=-.17)
        for z in (1.0, -2.0):
            ball(s * 3.02, 1.96, z, .3, .3, .3, shell, 16, 6, .01)
            cyl((s * 3.02, 2.1, z), (s * 3.3, 2.2, z + (.62 if z > 0 else -.62)), .045, graphite, n=8)
    group('tier3')
    # Tall relay spires at the rear of the citadel.
    for s in both:
        octa(s * 1.75, -2.0, .24, .24, .07, 3.06, 5.5, shell, .55, .015)
        octa(s * 1.75, -2.0, .17, .17, .05, 5.5, 5.64, trim, 1.2, .01)
        cyl((s * 1.75, 5.64, -2.0), (s * 1.75, 6.8, -2.0), .045, steel, .014, n=6)
        for i in range(4):
            box(s * 1.75, 3.7 + i * .42, -1.79 - i * .02, .09, .22, .02, cyan)
    group('tier4')
    # Shield walls join the pylons, which gain a second stage.
    for s in both:
        for t in both:
            octa(s * 5.05, t * 5.05, .32, .32, .1, 2.9, 4.0, shell, .7, .015)
            octa(s * 5.05, t * 5.05, .28, .28, .08, 3.98, 4.16, trim, .8, .012)
            cyl((s * 5.05, 4.14, t * 5.05), (s * 5.05, 4.44, t * 5.05), .13, cyan, .04, n=8)
        box(s * 5.68, .36, 0, .26, .5, 8.6, shell, .03, top=.8, topz=1)
        box(s * 5.68, .63, 0, .1, .04, 8.4, cyan)
        box(s * 3.2, .36, 5.68, 2.6, .5, .26, shell, .03, topz=.8, top=1)
        box(s * 3.2, .63, 5.68, 2.5, .04, .1, cyan)
        box(s * 2.4, .36, -5.68, 4.2, .5, .26, shell, .03, topz=.8, top=1)
        box(s * 2.4, .63, -5.68, 4.1, .04, .1, cyan)
    group('tier5')
    # Cobalt buttresses, banners and a halo round the bridge.
    for s in both:
        solid([(s * x, y, z) for x, y in ((2.05, 3.06), (2.6, 3.06), (1.66, 4.5), (1.92, 4.62)) for z in (-.72, .42)], trim, .035)
        box(s * 2.16, 3.76, -.15, .05, .76, .7, cyan, roll=s * .5)
        flag(s * 1.2, 3.04, 2.36, .72, .98)
    for k in range(16):
        a = k * TAU / 16
        box(2.35 * math.sin(a), 4.86, 2.35 * math.cos(a), .84, .09, .16, shell if k % 2 else trim, .015, yaw=a)
        if k % 4 == 2:
            wire([(1.5 * math.sin(a), 4.4, 1.5 * math.cos(a)), (2.3 * math.sin(a), 4.82, 2.3 * math.cos(a))], .05, graphite, 6)
    cyl_ring = [(2.27 * math.sin(a * TAU / 24), 4.86, 2.27 * math.cos(a * TAU / 24)) for a in range(25)]
    wire(cyl_ring, .03, cyan, 4)
    models = bake('ld-hq', 1024)
    portrait('ld-hq', models, yaw=.55, pitch=.62)
