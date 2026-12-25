"""Heavy works: a vaulted assembly hall, foundry stacks and a gun gantry."""
from yard import *
from kc_armadillo import tracks

vault = material('vault', 0x7b7a55, .62, ribs=('Z', .24, .5), streaks=.5, wear=.35, camo=0x8f7d50, camo_scale=.5, dust=.45, grime=.5, noise_scale=1.6, reach=.7)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], slab, .03)
    # Main hall along z with battered concrete buttresses and vaulted roof.
    cx, B, F, w = -.7, -3.85, 1.2, 2.55
    box(cx, .95, (B + F) / 2, w * 2, 1.75, F - B, concrete, .03)
    n = 12
    arc = lambda q, z: [(cx + q * math.cos(math.pi * i / n), 1.75 + q * .56 * math.sin(math.pi * i / n), z) for i in range(n + 1)]
    surface([arc(w + .06, B - .05), arc(w + .06, F + .05), arc(w - .05, F + .05), arc(w - .05, B - .05)], vault)
    for z in (B + .05, F - .05):
        solid([(cx + (w - .1) * math.cos(math.pi * i / 10), 1.75 + (w - .1) * .54 * math.sin(math.pi * i / 10), z + d) for i in range(11) for d in (-.05, .05)], panels)
    for k in range(4):
        z = B + .35 + k * (F - B - .7) / 3
        for i in range(n):
            a, b = math.pi * i / n, math.pi * (i + 1) / n
            solid([(cx + q * math.cos(t), 1.75 + q * .56 * math.sin(t), z + d) for q in (w + .05, w + .13) for t in (a, b) for d in (-.07, .07)], red if k in (0, 3) else plain)
        for s in both:
            solid([(cx + s * x, y, z + d) for d in (-.16, .16) for x, y in ((w - .05, .08), (w + .42, .08), (w - .05, 1.8), (w + .12, 1.8))], concrete, .025)
    # Glazed roof lantern with vents.
    box(cx, 3.2, -1.35, .9, .3, 3.6, panels, .02)
    for s in both:
        for i in range(6):
            box(cx + s * .46, 3.22, -2.85 + i * .6, .03, .2, .46, window)
    solid([(cx + s * x, y, z) for s in both for x, y in ((.56, 3.34), (.56, 3.4), (.05, 3.54)) for z in (-3.2, .5)], red, .01)
    for i in range(3):
        fan(cx, 3.5, -2.6 + i * 1.25, .17)
    # Colossal gate with a hazard frame, rails and a lit bay.
    gw = 2.9
    box(cx, 1.12, F - .02, gw, 2.1, .2, hole)
    for i in range(4):
        box(cx - 1.05 + i * .7, 1.55, F + .09, .4, .08, .02, warm)
    for i in range(4):
        box(cx, 2.1 - i * .14, F + .13, gw, .12, .08, steel if i % 2 else plain, .01)
    for s in both:
        box(cx + s * (gw / 2 + .16), 1.12, F + .16, .3, 2.1, .36, hazard, .02)
        floodlight(cx + s * (gw / 2 + .16), 2.32, F + .34)
    box(cx, 2.28, F + .18, gw + .7, .22, .4, red, .02)
    box(cx, .12, F + 1.6, gw + .1, .04, 3.1, asphalt)
    for s in both:
        box(cx + s * .72, .16, F + 1.55, .09, .06, 3.0, steel)
        box(cx + s * (gw / 2), .145, F + 1.6, .12, .03, 3.1, hazard)
    # A howitzer chassis on the line, waiting for its barrel.
    with placed(cx, .16, F + 1.35, scale=1.12):
        tracks(.7, 1.15, .3, 5, 24)
        solid([(s * .55, .24, z) for s in both for z in (-1.1, .95)] + [(s * .55, .54, 1.2) for s in both] + [(s * .57, .8, .7) for s in both] + [(s * .57, .84, -1.14) for s in both], paint, .025)
        for s in both:
            solid([(s * a, y, z) for a in (.55, .9) for y, z in ((.56, -1.2), (.64, -1.2), (.56, .98), (.64, .9))], paint if s < 0 else rust)
            box(s * .92, .47, -.2, .035, .28, 1.4, plain if s < 0 else rust, .008)
        cyl((0, .82, -.12), (0, .9, -.12), .52, steel, n=18)
        cyl((0, .895, -.12), (0, .91, -.12), .42, hole, n=18)
    # Gun gantry on the right: legs, beam, hoist with a barrel in slings.
    for z in (-2.7, .9):
        for s in both:
            solid([(3.15 + s * x, y, z + q * t) for q in both for x, y, t in ((.8, .1, .13), (1.02, .1, .13), (.78, 2.75, .08), (.92, 2.75, .08))], yellow, .015)
        box(3.15, 2.84, z, 2.1, .24, .26, yellow, .02)
        box(3.15, 2.84, z + .14, 1.4, .1, .02, hazard)
    for s in both:
        box(3.15 + s * .84, 3.02, -.9, .16, .16, 4.0, steel, .01)
    box(3.15, 3.18, -.9, 1.94, .2, .4, yellow, .02)
    box(3.15, 3.32, -.9, .56, .26, .54, red, .03)
    for z in (-1.75, -.1):
        cyl((3.15, 1.75, z), (3.15, 3.1, -.9), .018, dark, n=4)
        cyl((3.15, 1.62, z - .04), (3.15, 1.62, z + .04), .2, canvas, n=12)
    cyl((3.15, 1.62, -2.6), (3.15, 1.62, .35), .125, steel, .1, n=14)
    cyl((3.15, 1.62, .3), (3.15, 1.62, .72), .17, dark, n=14)
    cyl((3.15, 1.62, -2.7), (3.15, 1.62, -2.1), .2, dark, n=14)
    # Shell stacks, turret waiting on trestles, fuel cells.
    for i in range(5):
        for j in range(2):
            cyl((2.35 + i * .22, .1, 2.35 + j * .24), (2.35 + i * .22, .46, 2.35 + j * .24), .085, canvas, n=9)
            cyl((2.35 + i * .22, .46, 2.35 + j * .24), (2.35 + i * .22, .66, 2.35 + j * .24), .085, red, .015, n=9)
    solid([(3.2 + s * x, y, -.6 + z) for s in both for x, y, z in ((.3, .34, .6), (.52, .34, .2), (.54, .34, -.5), (.24, .74, .36), (.4, .82, 0), (.42, .82, -.4))], rust, .025)
    for z in (-.85, -.2):
        box(3.2, .22, z, 1.2, .1, .12, wood)
        for s in both:
            box(3.2 + s * .5, .14, z, .1, .12, .4, wood)
    crate(3.75, .1, 1.75, .6, .42, .5, .1)
    crate(3.72, .52, 1.75, .42, .3, .36, -.15, canvas)
    for i in range(3):
        barrel(3.95, .1, 2.35 + i * .32, (red, plain, rust)[i])
    # Foundry stacks and a coal hopper behind the hall.
    for x, h in ((2.25, 4.5), (2.8, 4.0)):
        cyl((x, .1, -3.85), (x, h, -3.85), .24, concrete, .17, n=14, bevel=.015)
        for y in (h - .5, h - .16):
            cyl((x, y, -3.85), (x, y + .16, -3.85), .2, red, n=14)
        cyl((x, h, -3.85), (x, h + .02, -3.85), .13, hole, n=12)
    box(3.6, .6, -3.7, 1.0, 1.0, .8, rust, .02)
    wire([(2.25, 1.4, -3.6), (2.25, 1.6, -3.2), (1.8, 1.6, -3.1)], .09, dark, 8)
    sandbags([(-4.1, 1.8), (-4.0, 3.9), (-2.9, 4.05)], 3, seed=6)
    # Annexe with stairs on the left wall.
    ladder(-3.05, F + .06, .1, 1.7)

    group('tier2')
    # Side foundry wing and a second beam.
    solid([(-3.95 + s * .42, y, z) for s in both for y in (.1, 1.35) for z in (-3.4, .6)], panels, .03)
    solid([(-3.95 + x, y, z) for x, y in ((-.5, 1.35), (.45, 1.35), (.45, 1.72), (-.5, 1.42)) for z in (-3.5, .7)], roofing)
    for i in range(5):
        box(-4.38, .95, -2.95 + i * .74, .04, .34, .44, warm if i % 2 else window)
    box(3.15, 3.18, .3, 1.94, .2, .4, yellow, .02)
    box(3.15, 3.32, .3, .5, .24, .5, plain, .03)
    group('tier3')
    # Roof battery control: armoured cupola, dish and banners.
    solid([(cx + s * x, y, z) for s in both for x, y, z in ((.72, 3.3, .9), (.72, 3.3, -.35), (.56, 3.95, .72), (.56, 3.95, -.2))], panels, .03)
    for i in range(3):
        box(cx - .4 + i * .4, 3.7, .82, .3, .2, .05, window, pitch=-.25)
    solid([(cx + s * x, y, .28 + z) for s in both for x, y, z in ((.68, 3.93, .62), (.68, 3.93, -.62), (.5, 4.08, .45), (.5, 4.08, -.45))], red, .02)
    dish(cx, 4.5, .2, .42, yaw=.6, pitch=.5)
    banner(cx - 2.05, 1.75, F + .1, .56, 1.1)
    banner(cx + 2.05, 1.75, F + .1, .56, 1.1)
    models = bake('kc-special', 1024)
    portrait('kc-special', models, yaw=.5, pitch=.55)
