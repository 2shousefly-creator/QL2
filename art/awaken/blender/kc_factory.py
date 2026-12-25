"""Vehicle works: saw-tooth hall, open roller door and a gantry over the yard."""
from yard import *
from kc_armadillo import tracks

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], slab, .03)
    L, R, B, F = -3.9, 1.7, -3.7, 1.55
    # Hall on a concrete plinth, corrugated walls, four glazed saw teeth.
    box((L + R) / 2, .4, (B + F) / 2, R - L + .1, .66, F - B + .1, concrete, .03)
    box((L + R) / 2, 1.42, (B + F) / 2, R - L, 1.5, F - B, sheet)
    teeth = 4
    deep = (F - B) / teeth
    for i in range(teeth):
        z = F - i * deep
        solid([(x, y, w) for x in (L - .06, R + .06) for y, w in ((2.14, z + .05), (2.94, z - .02), (2.94, z - .12), (2.14, z - deep + .03))], roofing)
        for k in range(7):
            box(L + (k + .5) * (R - L) / 7, 2.53, z + .03, (R - L) / 7 - .1, .5, .05, window, pitch=-.09)
        box((L + R) / 2, 2.9, z + .02, R - L + .2, .09, .14, red if i % 2 == 0 else plain, .01)
        box((L + R) / 2, 2.2, z + .06, R - L + .16, .07, .09, plain, .01)
        for x in (L - .07, R + .07):
            solid([(x + d, y, w) for d in (-.03, .03) for y, w in ((2.12, z + .06), (2.99, z), (2.99, z - .16), (2.12, z - deep))], plain)
    # Main door, half raised, with a lit workshop behind it.
    cx, w = -1.35, 2.7
    box(cx, 1.02, F - .1, w, 1.86, .3, hole)
    box(cx, 1.0, F + .056, w - .2, .03, .02, warm)
    for i in range(3):
        box(cx - .85 + i * .85, 1.2, F + .055, .34, .1, .02, warm)
    for i in range(6):
        box(cx, 1.92 - i * .13, F + .1, w, .115, .07, steel if i % 2 else plain, .01)
    for s in both:
        box(cx + s * (w / 2 + .14), 1.02, F + .12, .26, 1.9, .3, hazard, .02)
        floodlight(cx + s * (w / 2 + .14), 2.12, F + .3)
    box(cx, 2.05, F + .14, w + .7, .2, .34, red, .02)
    box(cx, .12, F + 1.3, w + .1, .04, 2.6, asphalt)
    for s in both:
        box(cx + s * (w / 2 + .02), .145, F + 1.3, .12, .03, 2.6, hazard)
    # A half-finished hull rolls out on its own tracks.
    with placed(cx, .14, F + 1.15, scale=1.02):
        tracks(.66, 1.06, .27, 4, 22)
        solid([(s * .5, .22, z) for s in both for z in (-.95, .82)] + [(s * .5, .46, 1.07) for s in both] + [(s * .52, .68, .5) for s in both] + [(s * .52, .7, -1.02) for s in both], rust, .02)
        cyl((0, .7, -.05), (0, .74, -.05), .42, steel, n=16)
        cyl((0, .735, -.05), (0, .75, -.05), .35, hole, n=16)
        # Fresh paint on the guards, bare primer elsewhere, hatches still open.
        for s in both:
            solid([(s * a, y, z) for a in (.5, .83) for y, z in ((.53, -1.06), (.6, -1.06), (.53, .84), (.6, .78))], paint if s < 0 else rust)
            box(s * .67, .66, -.5, .22, .12, .5, plain if s < 0 else rust, .015)
            box(s * .24, .715, -.78, .36, .03, .34, dark, .01)
            for i in range(4):
                box(s * .24, .735, -.9 + i * .08, .32, .02, .035, steel)
            cyl((s * .34, .6, .86), (s * .34, .6, .93), .055, lamp, n=8)
            for i in range(3):
                box(s * .835, .43, -.65 + i * .55, .035, .25, .48, plain if s < 0 or i == 1 else rust, .008)
        for i in range(3):
            box(-.3 + i * .3, .62, .66, .24, .05, .2, plain if i != 1 else steel, .01, pitch=.36)
        cyl((-.2, .69, .42), (-.2, .72, .42), .12, dark, n=12)
        box(.24, .76, .36, .3, .14, .16, red, .02, yaw=.3)
        wire([(.45, .7, .2), (.75, .66, .5), (1.05, .05, .7), (1.35, .02, .4)], .022, dark, 5)
    # Foreman's office, side door and wall plant.
    box(.98, .82, F + .42, 1.36, 1.42, .84, panels, .03)
    box(.98, 1.57, F + .44, 1.5, .1, 1.0, concrete, .02)
    for i in range(3):
        box(.56 + i * .42, 1.02, F + .85, .33, .36, .03, window)
    box(1.42, .48, F + .85, .3, .72, .04, dark)
    fan(.7, 1.62, F + .4, .15)
    # Yard to the right: gantry crane, turret on the hook, stacks and stores.
    for z in (-2.5, .7):
        for s in both:
            cyl((3.05 + s * 1.02, .1, z), (3.05 + s * .92, 2.72, z), .075, yellow, n=6)
        box(3.05, 2.78, z, 2.3, .2, .22, yellow, .02)
        for s in both:
            wire([(3.05 + s * .95, 2.05, z), (3.05 + s * .35, 2.72, z)], .045, yellow, 5)
    for s in both:
        box(3.05 + s * .92, 2.94, -.9, .14, .16, 3.7, hazard, .01)
        box(3.05 + s * 1.02, .13, -.9, .16, .08, 3.9, steel)
    box(3.05, 3.05, -.35, 2.06, .2, .34, yellow, .02)
    box(2.75, 3.18, -.35, .5, .26, .5, red, .03)
    cyl((2.75, 1.62, -.35), (2.75, 3.05, -.35), .02, dark, n=4)
    box(2.75, 1.6, -.35, .16, .18, .12, yellow, .02)
    cyl((2.75, 1.05, -.35), (2.75, 1.32, -.35), .5, rust, .4, n=14, bevel=.03)
    cyl((2.75, 1.15, .05), (2.75, 1.2, .95), .055, steel, n=8)
    wire([(2.4, 1.3, -.35), (2.75, 1.56, -.35), (3.1, 1.3, -.35)], .014, dark, 4)
    for i in range(4):
        box(2.42 + (i % 2) * .72, .19, -1.95 + (i // 2) * .12, .62, .1, .95, steel, .01, yaw=.05 * (i - 1.5))
    for i in range(5):
        cyl((3.5 + (i % 3) * .2, .2 + (i // 3) * .17, -2.2), (3.5 + (i % 3) * .2, .2 + (i // 3) * .17, -.95), .09, rust if i % 2 else steel, n=8)
    # Exhaust stacks and an elevated fuel tank at the back.
    for i, h in enumerate((4.35, 3.95)):
        x = -3.3 + i * .72
        cyl((x, .1, -4.02), (x, h, -4.02), .2, rust if i else steel, .17, n=12)
        for y in (1.3, 2.5, h - .12):
            cyl((x, y, -4.02), (x, y + .09, -4.02), .235, red if y > 3 else dark, n=12)
        cyl((x, h - .02, -4.02), (x, h + .01, -4.02), .14, hole, n=10)
    cyl((-.9, .92, -4.0), (1.25, .92, -4.0), .4, plain, n=16, bevel=.06)
    for x in (-.5, .2, .9):
        cyl((x - .04, .92, -4.0), (x + .04, .92, -4.0), .415, red if x == .2 else dark, n=16)
        box(x, .35, -4.0, .12, .5, .6, concrete)
    for i in range(2):
        fan(-2.9 + i * 1.9, 2.45 - .05, B + .3, .18)
    # Defensive bags, barrels, tyres and crates around the apron.
    sandbags([(-4.15, 2.3), (-4.1, 4.0), (-3.15, 4.12)], 3, seed=6)
    sandbags([(.55, 4.12), (1.9, 4.08)], 3, seed=8)
    for i, m in enumerate((red, plain, rust, red, plain)):
        barrel(2.45 + (i % 3) * .31, .1, 2.75 + (i // 3) * .32, m)
    # Welding cart beside the hull.
    with placed(.62, .12, 3.2, yaw=.5):
        box(0, .16, 0, .34, .06, .5, yellow, .01)
        for s in both:
            cyl((s * .08, .19, .05), (s * .08, .68, .05), .075, red if s < 0 else steel, n=10, bevel=.015)
            cyl((s * .15, .08, -.12), (s * .2, .08, -.12), .08, rubber, n=10)
    for i in range(4):
        cyl((3.85, .12 + i * .15, 2.0), (3.85, .25 + i * .15, 2.0), .26, rubber, n=14, bevel=.03)
    crate(3.55, .1, 3.35, .78, .5, .6, .1)
    crate(3.6, .6, 3.35, .5, .34, .44, -.2, canvas)
    crate(2.7, .1, 3.85, .6, .36, .42, -.12)
    canopy([(-4.15, 1.75, 1.75), (-3.05, 1.95, 1.75), (-3.05, 1.6, 3.4), (-4.2, 1.5, 3.4)], .3)
    crate(-3.7, .1, 2.5, .6, .4, .45, .3)

    group('tier2')
    # Armoured door towers and a stores annex along the left wall.
    for s in both:
        solid([(cx + s * a, y, z) for a, z in ((1.68, F + .02), (2.08, F + .02), (1.68, F + .62), (2.02, F + .62)) for y in (.1, 2.75)], panels, .03)
        box(cx + s * 1.87, 2.84, F + .32, .52, .16, .72, red, .02)
        box(cx + s * 1.87, 1.9, F + .64, .24, .12, .04, hole)
    box(-4.1, .85, -2.2, .5, 1.5, 2.5, panels, .03)
    for i in range(3):
        box(-4.36, 1.1, -3.0 + i * .8, .03, .3, .5, window)
    group('tier3')
    # Second gantry hoist, roof extractors and works banners.
    for i in range(3):
        cyl((-3.2 + i * 1.9, 2.5, -2.95), (-3.2 + i * 1.9, 3.5, -2.95), .22, steel, .2, n=12)
        cyl((-3.2 + i * 1.9, 3.46, -2.95), (-3.2 + i * 1.9, 3.62, -2.95), .32, red, .2, n=12)
    box(3.05, 3.05, -1.75, 2.06, .2, .34, yellow, .02)
    box(3.35, 3.18, -1.75, .5, .26, .5, plain, .03)
    cyl((3.35, 1.9, -1.75), (3.35, 3.05, -1.75), .02, dark, n=4)
    banner(cx - .62, 3.02, F + .16, .62, .86)
    banner(cx + .62, 3.02, F + .16, .62, .86)
    cyl((1.5, 2.9, -.2), (1.5, 4.7, -.2), .03, dark, .012, n=6)
    dish(1.35, 3.35, -1.6, .4, yaw=.5, pitch=.7)
    models = bake('kc-factory', 1024)
    portrait('kc-factory', models, yaw=.5, pitch=.62)
