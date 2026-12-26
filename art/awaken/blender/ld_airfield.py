"""Air works: a wing-roofed hangar, control spire and hex landing pads."""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 4.42, 4.42, .62, 0, .1, deck, 1, .03)
    cx, cz = -1.2, -2.35
    # Hangar block under two swept wing roofs.
    octa(cx, cz, 2.85, 1.6, .4, .08, .4, frame, 1, .03)
    octa(cx, cz - .1, 2.75, 1.45, .38, .38, 1.7, shell, .98, .02)
    octa(cx, cz - .1, 2.7, 1.4, .36, 1.68, 1.95, pane, 1)
    for s in both:
        solid([(cx + s * x, y, cz + z) for x, y, z in ((.0, 2.0, 1.9), (.0, 2.36, 1.5), (.0, 2.0, -1.65), (.0, 2.4, -1.5), (3.1, 1.86, 1.3), (3.1, 2.0, 1.2), (3.1, 1.86, -1.75), (3.1, 2.0, -1.7))], shell, .03)
        solid([(cx + s * x, y, cz + z) for x, y, z in ((.5, 2.33, 1.4), (2.9, 2.045, 1.08), (.5, 2.34, 1.0), (2.9, 2.06, .8), (.5, 2.38, 1.36), (2.9, 2.09, 1.06), (.5, 2.39, 1.02), (2.9, 2.1, .82))], trim, .008)
        box(cx + s * 1.6, 1.9, cz + 1.62, 2.7, .05, .05, cyan, yaw=s * .19)
        for i in range(3):
            box(cx + s * (.75 + i * .75), 2.33 - i * .07, cz - .5, .5, .07, 1.2, pane, .015, roll=-s * .1)
        # Hangar mouths with a jet nose behind each.
        x = cx + s * 1.35
        box(x, .92, cz + 1.36, 2.2, 1.44, .12, hole)
        for t in both:
            box(x + t * 1.14, .92, cz + 1.44, .12, 1.5, .14, shell, .02)
            box(x + t * 1.02, .92, cz + 1.44, .05, 1.3, .04, cyan)
        box(x, 1.7, cz + 1.46, 2.4, .16, .16, trim, .02)
        for i in range(3):
            box(x, 1.55 - i * .11, cz + 1.46, 2.0, .09, .05, steel if i % 2 else shell, .008)
        loft([(cz + 2.0, x, .56, .02, .02), (cz + 1.75, x, .58, .13, .1), (cz + 1.3, x, .62, .26, .22), (cz + .9, x, .64, .3, .26)], white if s < 0 else raw, 14, 2.4)
        loft([(cz + 1.66, x, .72, .05, .04), (cz + 1.4, x, .8, .15, .12), (cz + 1.0, x, .86, .17, .14)], glass, 12, 2.1)
        cyl((x, .2, cz + 1.5), (x, .5, cz + 1.5), .03, steel, n=6)
        cyl((x - .04, .17, cz + 1.5), (x + .04, .17, cz + 1.5), .08, rubber, n=10)
        box(x, .115, cz + 2.35, 2.2, .03, 1.7, frame)
        for t in both:
            box(x + t * 1.06, .135, cz + 2.35, .07, .02, 1.7, hazard)
    # Exhaust stacks of the test bench behind the hangar.
    for i, h in enumerate((3.15, 2.8)):
        x, z = cx + .9 + i * .56, cz - 1.86
        octa(x, z, .19, .19, .06, .1, h, shell if i else frame, .86, .015)
        octa(x, z, .2, .2, .06, h - .32, h - .1, trim, 1, .01)
        cyl((x, h, z), (x, h + .03, z), .11, hole, n=10)
    # Control spire: stem, glazed disc, sensor ring.
    tx, tz = 2.95, -2.6
    octa(tx, tz, .72, .72, .22, .08, .5, frame, .92, .03)
    octa(tx, tz, .48, .48, .15, .48, 2.5, shell, .74, .025)
    for k in range(4):
        with placed(tx, 0, tz, yaw=k * math.pi / 2):
            box(0, 1.45, .42, .09, 1.6, .03, cyan, pitch=-.06)
    cyl((tx, 2.42, tz), (tx, 2.62, tz), .5, shell, .92, n=24)
    cyl((tx, 2.6, tz), (tx, 2.96, tz), .88, pane, .96, n=24)
    cyl((tx, 2.95, tz), (tx, 3.08, tz), 1.02, trim, .98, n=24, bevel=.02)
    cyl((tx, 3.07, tz), (tx, 3.24, tz), .9, shell, .4, n=24)
    cyl((tx, 3.22, tz), (tx, 3.34, tz), .16, cyan, .1, n=12)
    cyl((tx + .4, 3.15, tz - .3), (tx + .42, 4.3, tz - .32), .02, graphite, .008, n=5)
    # Two hexagonal pads with rings of light.
    for px, pz, r in ((1.95, 1.95, 1.75), (-2.3, 2.45, 1.35)):
        hexa = lambda q, y: [(px + q * math.sin(k * TAU / 6), y, pz + q * math.cos(k * TAU / 6)) for k in range(6)]
        solid(hexa(r + .12, .1) + hexa(r + .04, .22), frame, .02)
        solid(hexa(r - .1, .21) + hexa(r - .1, .235), navy, .005)
        for k in range(6):
            a, b = k * TAU / 6, (k + 1) * TAU / 6
            solid([(px + q * math.sin(t), y, pz + q * math.cos(t)) for q in (r * .8, r * .86) for t in (a + .04, b - .04) for y in (.23, .25)], cyan if k % 2 else white)
            cyl((px + r * math.sin(a), .22, pz + r * math.cos(a)), (px + r * math.sin(a), .34, pz + r * math.cos(a)), .06, cyan, .03, n=8)
        for s in both:
            solid([(px + s * a * r, y, pz + z * r) for a, z in ((0, .42), (0, .16), (.42, -.12), (.42, -.38)) for y in (.232, .25)], white)
    # Rotor on a stand, missiles, fuel and cargo.
    with placed(.1, .1, .35, yaw=.5):
        cyl((0, 0, 0), (0, .5, 0), .1, frame, .06, n=10)
        cyl((0, .5, 0), (0, .58, 0), .13, trim, n=12)
        for k in range(3):
            with placed(yaw=k * TAU / 3):
                box(.55, .54, 0, .9, .03, .12, dark, .006)
    for i in range(3):
        canister(3.85, .1, -.9 + i * .5, .19, .8, trim if i == 1 else None)
    for i in range(3):
        cyl((3.3 + i * .2, .2, .0), (3.3 + i * .2, .2, .7), .065, white, n=9)
        cyl((3.3 + i * .2, .2, .7), (3.3 + i * .2, .2, .88), .065, blue, .01, n=9)
    cargo(-4.0, .1, .6, .5, .36, .6, 0)
    cargo(.0, .1, 3.9, .6, .4, .44, .1)
    cargo(.02, .5, 3.9, .4, .28, .34, -.12, navy)
    pylon(-4.02, 4.02, 1.2, .62)
    pylon(4.02, 4.02, 1.2, .62)

    group('tier2')
    # Rooftop service pod between the wings.
    octa(cx, cz - .2, .8, .8, .24, 2.2, 2.75, pane, .95)
    octa(cx, cz - .2, .88, .88, .27, 2.73, 2.92, shell, .86, .025)
    fan(cx, 2.9, cz - .2, .34)
    group('tier3')
    # Swept tail fins and a long-range sensor on the spire.
    for s in both:
        solid([(cx + s * (2.7 + d), y, cz + z) for d in (-.05, .05) for y, z in ((1.9, .2), (1.9, -1.6), (3.3, -1.1), (3.3, -1.85))], shell, .02)
        solid([(cx + s * (2.7 + d), y, cz + z) for d in (-.06, .06) for y, z in ((2.8, -.62), (2.8, -1.76), (3.31, -1.1), (3.31, -1.86))], trim)
        flag(cx + s * 2.62, 1.66, cz + 1.56, .3, .7)
    with placed(tx, 3.62, tz, pitch=-.4):
        cloth_sheet([[(.6 * t * math.cos(TAU * i / 16), .6 * t * math.sin(TAU * i / 16), .22 * t * t) for i in range(17)] for t in (.02, .5, 1)], shell, (0, 0, -.04))
        cyl((0, 0, 0), (0, 0, .42), .022, graphite, n=5)
        ball(0, 0, .44, .05, .05, .05, cyan, 8, 5)
    models = bake('ld-airfield', 1024)
    portrait('ld-airfield', models, yaw=.5, pitch=.6)
