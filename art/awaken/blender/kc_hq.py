"""Kháng Chiến headquarters: a walled compound round a dug-in command bunker.

A signals wing with a big dish stands on the left, a corrugated power house on
the right, and a glazed command post under a turning radar rises from the
middle. The radar is the `part` group and spins about the origin, so the tower
is centred there. Groups tier2..tier5 are bolted on as the HQ is upgraded.
"""
from yard import *


def block(x0, x1, z0, z1, y0, y1, mat, lean=.0, bevel=.03):
    """Battered block given by its edges."""
    return solid([(x, y0, z) for x in (x0, x1) for z in (z0, z1)] +
                 [(x, y1, z) for x in (x0 + lean, x1 - lean) for z in (z0 + lean, z1 - lean)], mat, bevel)


def star(x, y, z, r, mat, lie=False):
    """Plain five-pointed star, standing up or lying on a roof."""
    tips = [((r if k % 2 == 0 else r * .42) * math.sin(k * TAU / 10), (r if k % 2 == 0 else r * .42) * math.cos(k * TAU / 10)) for k in range(10)]
    for k in range(10):
        corner = ((0, 0), tips[k], tips[(k + 1) % 10])
        solid([(x + a, y + t, z - b) if lie else (x + a, y + b, z + t) for a, b in corner for t in (0, .03)], mat)


if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((5.9, 5.1), (5.1, 5.9)) for y in (0, .1)], slab, .03)

    # ---- the command bunker
    block(-3.35, 3.35, -3.7, 2.35, .08, 1.95, concrete, .28, .05)
    block(-3.2, 3.2, -3.55, 2.2, 1.92, 2.14, concrete, 0, .03)
    for s in both:
        for z in (-2.9, -1.75, .55, 1.6):
            solid([(s * x, y, z + d) for d in (-.17, .17) for x, y in ((3.2, .08), (3.72, .08), (3.05, 1.86), (3.2, 1.86))], concrete, .025)
        solid([(s * x, y, z) for x in (1.12, 1.58) for y, z in ((.08, 2.2), (.08, 3.3), (1.95, 1.9), (1.8, 2.5))], concrete, .03)
        # Firing slits on both sides of the door.
        box(s * 2.35, 1.2, 2.2, .78, .17, .12, hole, pitch=-.15)
        box(s * 2.35, 1.34, 2.26, .94, .07, .22, concrete, .012)
        box(s * 2.35, 1.05, 2.27, .94, .06, .14, plain, .012)
        floodlight(s * 1.35, 2.12, 2.52)
    box(0, .92, 2.2, 2.3, 1.68, .2, hole)
    for s in both:
        box(s * .56, .9, 2.32, 1.08, 1.6, .1, panels, .02)
        box(s * .56, 1.3, 2.39, .78, .1, .04, steel, .01)
        box(s * .56, .56, 2.39, .78, .1, .04, steel, .01)
        box(s * .16, .9, 2.4, .06, .4, .05, yellow, .01)
    solid([(s * x, y, z) for s in both for x, y, z in ((1.75, 1.9, 1.9), (1.75, 1.9, 2.62), (1.65, 2.42, 1.9), (1.65, 2.36, 2.5))], red, .03)
    star(0, 2.14, 2.6, .22, panels_plain)
    box(0, 1.8, 2.5, 2.3, .09, .06, hazard)
    solid([(s * 1.1, y, z) for s in both for y, z in ((.08, 2.4), (.24, 2.5), (.09, 4.2))], asphalt, .01)
    for i in range(6):
        box(0, .115 + .022 * (5 - i) * .8, 2.86 + i * .24, 2.0, .035, .08, hazard, pitch=.09)
    # The road out of the gate.
    solid([(s * 1.2, y, z) for s in both for y in (.09, .115) for z in (4.1, 5.86)], asphalt)
    for i in range(3):
        box(0, .12, 4.4 + i * .52, .1, .014, .3, yellow)

    # ---- armoured operations deck, a window band on every side
    block(-2.55, 2.55, -2.75, 1.45, 2.12, 3.42, panels, .2, .045)
    for i in range(7):
        box(-1.77 + i * .59, 2.86, 1.35, .48, .4, .06, window, pitch=-.15)
        box(-1.77 + i * .59, 2.86, -2.65, .48, .34, .06, window, pitch=.15)
    for y, m, d in ((3.12, plain, .2), (2.6, plain, .12)):
        box(0, y, 1.35 + (2.86 - y) * .15, 4.3, .06, d, m, .01)
    for s in both:
        for i in range(5):
            box(s * 2.45, 2.86, -2.1 + i * .7, .06, .4, .54, window, roll=s * .15)
        box(s * 2.5, 3.13, -.7, .18, .06, 3.6, plain, .01)
        box(s * 2.56, 2.3, -.7, .1, .2, 3.3, red, .02)
    box(0, 3.48, -.65, 5.05, .13, 4.15, concrete, .02)
    railing([(-2.4, 3.54, 1.32), (-2.4, 3.54, -2.62), (2.4, 3.54, -2.62), (2.4, 3.54, 1.32)], .32, .62)
    # Plant on the roof of the deck.
    fan(-1.75, 3.54, -1.85, .32)
    fan(-.85, 3.54, -1.95, .22)
    box(1.7, 3.72, -1.85, .9, .36, .7, plain, .025)
    for i in range(5):
        box(1.42 + i * .14, 3.915, -1.85, .06, .02, .56, dark)
    for s in both:
        crate(s * 1.95, 3.54, .75, .4, .28, .3, s * .2, canvas)
        ladder(s * 3.0, -3.42, .1, 2.12)

    # ---- the command post: glass all round under a red crown
    block(-1.15, 1.15, -1.15, 1.15, 3.5, 4.2, concrete, .1, .03)
    solid([(s * a, y, t * a) for s in both for t in both for a, y in ((1.08, 4.18), (1.42, 4.86))], window)
    for k in range(4):
        with placed(yaw=k * math.pi / 2):
            for i in (-1, -.5, 0, .5, 1):
                solid([(x + i * (1.04 if y < 4.5 else 1.36), y, z) for x in (-.04, .04) for y, z in ((4.18, 1.04), (4.18, 1.12), (4.86, 1.36), (4.86, 1.46))], plain)
            box(0, 3.86, 1.1, 1.5, .34, .06, panels, .015, pitch=.14)
    solid([(s * a, y, t * a) for s in both for t in both for a, y in ((1.54, 4.86), (1.54, 5.0), (1.26, 5.16))], red, .035)
    for i in (-2, -1, 1, 2):
        box(i * .48, 5.165, 0, .045, .035, 2.46, red)
    for s in both:
        floodlight(s * 1.1, 5.2, 1.3, s * .3)
        box(s * .86, 5.24, -.75, .4, .13, .4, steel if s < 0 else plain, .015)
    cyl((0, 5.1, 0), (0, 5.48, 0), .46, steel, .3, n=16)

    # ---- signals wing on the left, with the big dish
    block(-5.55, -3.5, -4.7, .55, .08, 1.45, concrete, .14, .04)
    box(-4.52, 1.52, -2.07, 1.95, .14, 5.1, roofing, .02)
    for i in range(4):
        box(-5.5, .95, -3.9 + i * 1.15, .08, .36, .6, window, roll=.1)
    box(-4.52, .74, .5, .8, 1.16, .1, panels, .02)
    box(-4.52, 1.38, .62, 1.2, .1, .4, red, .02)
    cyl((-4.52, 1.56, -3.15), (-4.52, 1.78, -3.15), .62, dark, .5, n=16)
    cyl((-4.52, 1.7, -3.15), (-4.52, 2.3, -3.15), .2, steel, .15, n=10)
    dish(-4.52, 2.72, -3.0, 1.12, yaw=-.5, pitch=.85)
    dish(-4.85, 2.12, -.95, .42, yaw=-.9, pitch=.7)
    for x, z, h in ((-4.05, -1.35, 3.6), (-5.2, -.1, 3.1), (-3.95, -.25, 2.9)):
        cyl((x, 1.5, z), (x, h, z), .03, dark, .012, n=6)
        for k in range(4):
            box(x, h - .15 - k * .24, z, .5 - k * .07, .022, .022, steel)
    fan(-4.95, 1.58, -1.85, .2)
    wire([(-3.5, 1.2, -1.2), (-3.36, 1.35, -1.2), (-3.2, 1.3, -1.2)], .06, dark, 6)

    # ---- power house on the right under a corrugated vault
    vault = [(3.5 + 1.02 * (1 + math.cos(math.pi * (1 - i / 9))), .95 + .98 * math.sin(math.pi * i / 9)) for i in range(10)]
    solid([(x, y, z) for x, y in vault for z in (-4.6, 1.15)], roofing, .02)
    block(3.5, 5.54, -4.55, 1.1, .08, 1.0, concrete, 0, .03)
    for z in (-4.62, 1.17):
        solid([(4.52 + (x - 4.52) * 1.05, .95 + (y - .95) * 1.05, z + d) for x, y in vault for d in (-.05, .05)], concrete, .015)
    for i in range(4):
        z = -3.85 + i * 1.35
        solid([(4.52 + (x - 4.52) * 1.035, .95 + (y - .95) * 1.035, z + d) for x, y in vault for d in (-.05, .05)], steel)
        box(5.56, .62, z + .66, .06, .34, .7, hole)
        for k in range(4):
            box(5.6, .5 + k * .08, z + .66, .03, .022, .68, plain)
    box(4.52, .76, 1.2, 1.24, 1.28, .08, hole)
    for i in range(6):
        box(4.52, .2 + i * .2, 1.25, 1.2, .16, .05, plain, .01)
    box(4.52, 1.5, 1.32, 1.5, .1, .3, red, .02)
    for z in (-3.6, -2.75):
        cyl((4.95, 1.6, z), (4.95, 2.75, z), .15, rust, n=12)
        cyl((4.95, 2.7, z), (4.95, 2.86, z), .19, dark, .17, n=12)
    # Fuel tanks lie behind it.
    for x in (3.1, 4.5):
        cyl((x - .58, .52, -5.25), (x + .58, .52, -5.25), .38, plain if x < 4 else rust, n=16, bevel=.04)
        for q in (-.36, .36):
            box(x + q, .22, -5.25, .12, .28, .7, concrete, .01)
        cyl((x, .88, -5.25), (x, 1.0, -5.25), .09, yellow, n=8)
    wire([(3.7, .3, -5.25), (3.8, .3, -4.8), (3.9, .4, -4.6)], .045, yellow, 6)

    # ---- the wall round the yard, open at the gate
    for s in both:
        for a, b in (((s * 5.72, -4.9), (s * 5.72, -1.9)), ((s * 5.72, 1.7), (s * 5.72, 4.95)), ((s * 4.95, 5.72), (s * 2.1, 5.72)), ((s * 4.95, -5.74), (s * 1.0, -5.74))):
            n = max(1, round(math.dist(a, b) / 1.0))
            for i in range(n):
                t = (i + .5) / n
                x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                along = a[0] == b[0]
                box(x, .36, z, .2 if along else .94, .54, .94 if along else .2, concrete, .03, top=.86 if along else 1, topz=1 if along else .86)
        # Gate posts with a lamp each, and a sentry box.
        box(s * 1.75, .62, 5.68, .42, 1.06, .42, concrete, .03, top=.88)
        box(s * 1.75, 1.18, 5.68, .46, .08, .46, red, .015)
        box(s * 1.75, 1.28, 5.68, .16, .12, .16, lamp)
    box(-2.75, .6, 4.95, .66, 1.0, .66, panels, .02)
    box(-2.75, .74, 5.29, .4, .44, .03, window)
    box(-2.4, .74, 4.95, .03, .44, .4, window)
    box(-2.75, 1.14, 4.95, .86, .08, .86, red, .015)
    sandbags([(1.5, 4.9), (2.6, 4.9), (3.0, 4.4)], 3, seed=9)
    sandbags([(-1.5, 4.4), (-1.55, 3.6)], 2, seed=4)

    # ---- map table under a camouflage net
    canopy(((-5.35, 1.75, 1.2), (-3.0, 1.6, 1.35), (-2.95, 1.35, 3.95), (-5.4, 1.5, 4.1)), .22, 8)
    box(-4.2, .5, 2.6, 1.3, .07, .8, wood, .01)
    box(-4.2, .54, 2.6, 1.1, .02, .64, panels_plain)
    for a in both:
        for b in both:
            box(-4.2 + a * .55, .28, 2.6 + b * .3, .07, .4, .07, wood)
    crate(-5.0, .1, 1.75, .56, .38, .42, .12)
    crate(-5.0, .48, 1.75, .4, .28, .32, -.2, canvas)
    crate(-3.4, .1, 3.5, .5, .36, .4, .4)
    # ---- flag and stores by the power house
    cyl((3.45, .1, 3.7), (3.45, .34, 3.7), .34, concrete, .28, n=12)
    cyl((3.45, .3, 3.7), (3.45, 5.3, 3.7), .045, steel, .028, n=8)
    ball(3.45, 5.34, 3.7, .08, .08, .08, yellow, 10, 6)
    cloth_sheet([[(3.5 + 1.75 * t, 5.12 - v * 1.05 - .16 * t, 3.7 + .17 * math.sin(t * 6.2) * (.4 + t)) for t in (0, .14, .28, .42, .57, .71, .86, 1)] for v in (0, .33, .66, 1)], red, (0, 0, -.035))
    star(4.2, 4.5, 3.86, .24, panels_plain)
    star(4.2, 4.5, 3.66, .24, panels_plain)
    for i, m in enumerate((red, plain, rust, red, plain)):
        barrel(4.5 + (i % 3) * .36, .1, 2.2 + (i // 3) * .36, m, .42, .16)
    crate(5.0, .1, 3.5, .7, .42, .5, .1)
    crate(5.05, .1, 4.25, .56, .36, .44, -.2, canvas)
    crate(4.95, .52, 3.5, .46, .3, .36, -.15)

    group('part')
    # Lattice radar with a counterweight.
    cyl((0, 5.42, 0), (0, 5.74, 0), .2, dark, n=14)
    box(0, 5.8, 0, .7, .16, .42, steel, .02)
    cloth_sheet([[(1.6 * t, 6.45 + v * .56, .26 - .44 * (1 - t * t)) for t in np.linspace(-1, 1, 11)] for v in (-1, 0, 1)], panels_plain, (0, 0, -.06))
    for t in np.linspace(-1, 1, 9):
        z = .28 - .44 * (1 - t * t)
        box(1.6 * t, 6.45, z, .045, 1.18, .045, dark)
    for v in (-1, -.33, .33, 1):
        wire([(1.6 * t, 6.45 + v * .56, .28 - .44 * (1 - t * t)) for t in np.linspace(-1, 1, 9)], .028, dark, 4)
    wire([(0, 5.86, .08), (0, 6.0, .8)], .038, steel, 5)
    box(0, 6.06, .84, .22, .16, .14, red, .01)
    for s in both:
        wire([(s * .22, 5.86, -.06), (s * .86, 6.3, -.04)], .034, steel, 5)
    box(0, 5.88, -.48, .48, .3, .34, red, .02)

    group('tier2')
    # Bolt-on armour, roof nests and a second generator.
    for s in both:
        for z in (-1.15, 1.08):
            solid([(s * x, y, z + d) for x, y in ((3.42, .1), (3.66, .1), (3.14, 1.9), (3.32, 1.9)) for d in (-.4, .4)], panels, .02)
        with placed(0, 2.14, 0):
            sandbags([(s * 3.05, .2), (s * 3.05, 2.0), (s * 1.9, 2.05)], 2, .95, seed=2)
        cyl((s * 2.6, 2.2, 1.7), (s * 2.6, 2.62, 1.7), .05, steel, n=6)
        cyl((s * 2.6, 2.62, 1.5), (s * 2.6, 2.7, 2.5), .045, dark, n=8)
        box(s * 2.6, 2.6, 1.6, .16, .16, .42, dark, .015)
    group('tier3')
    # Tall lattice relay mast at the rear.
    with placed(-2.3, 0, -4.85):
        for a, b in ((-.3, -.3), (.3, -.3), (.3, .3), (-.3, .3)):
            cyl((a, .1, b), (a * .35, 7.0, b * .35), .04, steel, n=4)
        for k in range(10):
            y = .4 + k * .64
            q = .3 * (1 - .65 * y / 7)
            for t in both:
                wire([(-q, y, t * q), (q, y + .56, t * q)], .02, steel, 4)
                wire([(t * q, y, -q), (t * q, y + .56, q)], .02, steel, 4)
        dish(0, 6.0, .34, .55, yaw=-.4, pitch=.15)
        dish(.34, 4.9, 0, .42, yaw=1.2, pitch=.15)
        dish(-.3, 4.2, .1, .34, yaw=-1.3, pitch=.15)
        box(0, 7.1, 0, .14, .22, .14, KC.amber())
    group('tier4')
    # Watch bastions with firing slits at the four corners.
    for s in both:
        for z in (-5.05, 5.05):
            cyl((s * 5.05, .08, z), (s * 5.05, 2.3, z), .78, concrete, .66, n=14, bevel=.04)
            cyl((s * 5.05, 1.72, z), (s * 5.05, 1.9, z), .72, hole, n=14)
            cyl((s * 5.05, 2.26, z), (s * 5.05, 2.52, z), .84, panels, n=14, bevel=.03)
            cyl((s * 5.05, 2.52, z), (s * 5.05, 2.74, z), .62, red, .34, n=14)
            floodlight(s * 4.7, 2.62, z + .5)
    group('tier5')
    # Steel crown on the tower, long banners and a forest of aerials.
    for s in both:
        for t in both:
            solid([(s * x, y, t * z) for x, z in ((1.4, 1.4), (1.78, .95), (.95, 1.78), (1.62, 1.62)) for y in (4.0, 5.5)], panels, .035)
            box(s * 1.46, 5.58, t * 1.46, .26, .2, .26, lamp)
        banner(s * 1.75, 3.42, 1.72, .8, 1.5)
        cyl((s * .98, 5.1, -.98), (s * 1.06, 7.7, -1.08), .028, dark, .01, n=5)
        solid([(s * x, y, z) for x in (2.42, 2.8) for y, z in ((2.1, -2.6), (2.1, 1.3), (3.62, -2.35), (3.62, 1.05))], panels, .035)
        box(s * 2.82, 3.0, -.65, .06, .34, 2.4, red, .015)
    models = bake('kc-hq', 1024)
    portrait('kc-hq', models, yaw=.55, pitch=.62)
