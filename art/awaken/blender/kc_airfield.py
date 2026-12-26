"""Air works: camouflaged hangar, control tower and a marked helipad."""
from yard import *

arched = material('arched', 0x7f8559, .6, ribs=('Z', .2, .5), streaks=.4, wear=.4, camo=0x958455, camo_scale=.6, dust=.35, grime=.4, noise_scale=2, reach=.7)
apron = material('apron', 0x77726a, .93, blocks=1.1, dust=.5, grime=.45, noise_scale=1.7, reach=.8)
belly = material('belly', 0x9a8c66, .6, wear=.5, dust=.1)
glass = KC.glass()

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], apron, .03)
    # Hangar arch across the rear.
    cx, B, F, r = -1.35, -4.05, -.55, 2.55
    n = 14
    arc = lambda q, z: [(cx + q * math.cos(math.pi * i / n), .12 + q * .98 * math.sin(math.pi * i / n), z) for i in range(n + 1)]
    surface([arc(r, B), arc(r, F), arc(r - .1, F), arc(r - .1, B)], arched)
    for k, z in enumerate((B, (B + F) / 2 - .6, (B + F) / 2 + .6, F)):
        for i in range(n):
            a, b = math.pi * i / n, math.pi * (i + 1) / n
            solid([(cx + q * math.cos(t), .12 + q * .98 * math.sin(t), z + d) for q in (r - .02, r + .08) for t in (a, b) for d in (-.08, .08)], red if k in (0, 3) else plain)
    solid([(cx + (r - .1) * math.cos(math.pi * i / 12), .12 + (r - .1) * .96 * math.sin(math.pi * i / 12), B + .1 + d) for i in range(13) for d in (-.05, .05)], concrete)
    solid([(cx + (r - .14) * math.cos(math.pi * i / 12), .12 + (r - .14) * .96 * math.sin(math.pi * i / 12), F - .9 + d) for i in range(13) for d in (-.03, .03)], hole)
    for s in both:
        # Sliding doors parked at the sides, lamps inside.
        solid([(cx + s * x, y, F + d) for d in (.1, .18) for x, y in ((1.35, .1), (2.45, .1), (1.35, 2.05), (2.3, 1.1))], panels, .015)
        solid([(cx + s * x, y, F + d) for d in (.18, .21) for x, y in ((1.42, .5), (2.2, .5), (1.42, .72), (2.16, .72))], hazard)
        box(cx + s * .7, 1.95, F - .5, .5, .06, .08, warm)
        floodlight(cx + s * 1.5, 2.5, F + .16)
    box(cx, .11, F + .3, 4.6, .03, .5, hazard)
    # A gunship under repair, nose out of the hangar.
    with placed(cx, .28, F - .1, scale=.92):
        loft([(1.62, 0, .5, .05, .05), (1.52, 0, .5, .15, .13), (1.25, 0, .52, .24, .21), (.85, 0, .57, .29, .29), (.3, 0, .64, .33, .38), (-.35, 0, .69, .33, .4), (-.8, 0, .74, .26, .32)], paint, 14, 2.6)
        loft([(1.34, 0, .62, .06, .05), (1.1, 0, .72, .235, .19), (.72, 0, .78, .13, .15)], glass, 12, 2.1)
        loft([(.76, 0, .86, .08, .08), (.46, 0, .92, .245, .2), (.12, 0, .93, .12, .14)], glass, 12, 2.1)
        for s in both:
            loft([(.32, s * .26, 1.0, .1, .1), (.2, s * .27, 1.0, .15, .15), (-.6, s * .27, .98, .12, .12)], plain if s < 0 else rust, 10, 2.6)
            solid([(s * x, y, z) for x, y, z in ((.28, .66, .22), (.28, .72, .22), (.28, .66, -.32), (.28, .72, -.32), (1.14, .57, .08), (1.14, .61, .08), (1.14, .57, -.26), (1.14, .61, -.26))], paint)
            cyl((s * .4, .0, .34), (s * .49, .0, .34), .13, rubber, n=12)
        cyl((0, 1.1, 0), (0, 1.5, 0), .06, steel, n=8)
        box(0, 1.5, 0, .3, .08, .3, dark, .02)
    for s in both:
        with placed(cx + s * 1.1, .1, F + .2):
            for x in (-.2, .2):
                for z in (-.24, .24):
                    cyl((x, 0, z), (x, .75, z), .022, yellow, n=4)
            box(0, .77, 0, .5, .04, .6, wood, .008)
    # Control tower at the right rear.
    tx, tz = 2.85, -2.7
    solid([(tx + s * x, y, tz + t * x) for s in both for t in both for x, y in ((.78, .1), (.62, 2.2))], concrete, .04)
    box(tx, .62, tz + .72, .5, .95, .1, panels, .015)
    for i in range(3):
        box(tx, 1.2 + i * .42, tz + .7 - i * .045, .3, .18, .05, warm if i == 1 else window)
    box(tx, 2.24, tz, 1.75, .12, 1.75, concrete, .03)
    railing([(tx - .82, 2.3, tz + .82), (tx + .82, 2.3, tz + .82), (tx + .82, 2.3, tz - .82)], .24, .4)
    solid([(tx + s * x, y, tz + t * x) for s in both for t in both for x, y in ((.5, 2.28), (.64, 2.86))], window)
    for s in both:
        for t in both:
            solid([(tx + s * (x + d), y, tz + t * (x + d)) for d in (0, .05) for x, y in ((.49, 2.28), (.63, 2.86))] + [(tx + s * (x - .07), y, tz + t * (x + .03)) for x, y in ((.5, 2.28), (.64, 2.86))], plain)
    solid([(tx + s * x, y, tz + t * x) for s in both for t in both for x, y in ((.82, 2.86), (.82, 2.96), (.6, 3.08))], red, .02)
    cyl((tx + .4, 3.05, tz - .3), (tx + .42, 4.3, tz - .34), .02, dark, .008, n=5)
    dish(tx - .28, 3.42, tz - .2, .3, yaw=.5, pitch=.5)
    ladder(tx + .5, tz - .84, .1, 2.2)
    # Two workshop stacks behind the hangar.
    for x, h in ((1.62, 3.3), (2.1, 2.85)):
        cyl((x, .1, -3.95), (x, h, -3.95), .17, rust if h < 3 else steel, .14, n=12)
        for y in (1.2, h - .5, h - .14):
            cyl((x, y, -3.95), (x, y + .1, -3.95), .2, red if y > 2 else dark, n=12)
        cyl((x, h - .02, -3.95), (x, h + .01, -3.95), .115, hole, n=10)
    # Helipad: raised disc, ring and H, edge lights.
    px, pz, R = .95, 2.15, 1.95
    cyl((px, .1, pz), (px, .19, pz), R + .1, asphalt, R + .02, n=32)
    for k in range(32):
        a, b = k * TAU / 32, (k + 1) * TAU / 32
        solid([(px + q * math.sin(t), y, pz + q * math.cos(t)) for q in (R - .34, R - .2) for t in (a, b) for y in (.185, .2)], yellow)
    for s in both:
        box(px + s * .46, .196, pz, .2, .014, 1.7, panels_plain)
    box(px, .196, pz, .8, .014, .22, panels_plain)
    for k in range(8):
        a = k * TAU / 8 + .2
        cyl((px + (R + .02) * math.sin(a), .19, pz + (R + .02) * math.cos(a)), (px + (R + .02) * math.sin(a), .29, pz + (R + .02) * math.cos(a)), .055, lamp if k % 2 else KC.amber(), .03, n=8)
    # Fuel bowser, rockets on a dolly, windsock, bags.
    with placed(-2.7, .1, 2.6, yaw=.35):
        box(0, .3, 0, .62, .14, 1.7, dark, .02)
        cyl((0, .66, -.72), (0, .66, .28), .33, panels_plain, n=16, bevel=.03)
        for z in (-.5, .05):
            cyl((0, .66, z - .03), (0, .66, z + .03), .345, red, n=16)
        solid([(s * .32, y, z) for s in both for y, z in ((.3, .36), (.3, .92), (.7, .9), (.95, .7), (.95, .36))], paint, .025)
        panel([(-.27, .7, .905), (.27, .7, .905), (.25, .92, .73), (-.25, .92, .73)], glass, .02)
        for s in both:
            for z in (-.58, -.2, .62):
                cyl((s * .24, .19, z), (s * .38, .19, z), .19, rubber, n=12, bevel=.02)
    with placed(3.6, .1, .1, yaw=-.2):
        box(0, .2, 0, .6, .06, 1.1, yellow, .01)
        for s in both:
            for z in (-.36, .36):
                cyl((s * .28, .1, z), (s * .34, .1, z), .1, rubber, n=10)
        for i in range(3):
            x = -.2 + i * .2
            cyl((x, .3, -.55), (x, .3, .4), .075, canvas, n=9)
            cyl((x, .3, .4), (x, .3, .62), .075, red, .01, n=9)
    cyl((-4.0, .1, .5), (-4.0, 1.9, .5), .03, steel, n=6)
    cyl((-4.0, 1.82, .5), (-3.35, 1.72, .62), .16, red, .07, n=10)
    sandbags([(-4.1, 2.9), (-4.05, 4.0), (-3.0, 4.1)], 3, seed=5)
    crate(-3.9, .1, 1.5, .5, .36, .46, .1)
    barrel(-3.95, .1, 2.05, red)
    barrel(-3.62, .1, 1.95, plain)

    group('tier2')
    # Workshop lean-to and a floodlight mast over the pad.
    solid([(cx - 2.62 + x, y, z) for x, y in ((-.42, .1), (.3, .1), (.3, 1.5), (-.42, 1.15)) for z in (-3.8, -1.0)], sheet, .02)
    solid([(cx - 2.62 + x, y, z) for x, y in ((-.5, 1.13), (-.5, 1.2), (.35, 1.6), (.35, 1.53)) for z in (-3.9, -.9)], red)
    cyl((3.9, .1, 3.9), (3.9, 2.8, 3.9), .06, steel, .04, n=8)
    box(3.8, 2.8, 3.8, .7, .1, .1, dark, .01, yaw=.78)
    for s in both:
        floodlight(3.8 + s * .2, 2.68, 3.8 - s * .2, math.pi * 1.25)
    group('tier3')
    # Roof radar on the hangar and long banners.
    solid([(cx + s * x, y, -2.3 + z) for s in both for x, y in ((.7, 2.5), (.6, 2.85)) for z in (-.6, .6)], panels, .03)
    cyl((cx, 2.85, -2.3), (cx, 3.15, -2.3), .1, dark, n=10)
    cloth_sheet([[(cx + 1.0 * t, 3.45 + v * .28, -2.3 - .1 + .2 * t * t) for t in np.linspace(-1, 1, 9)] for v in (-1, 0, 1)], panels_plain, (0, 0, -.05))
    for t in np.linspace(-1, 1, 6):
        box(cx + 1.0 * t, 3.45, -2.38 + .2 * t * t, .03, .6, .03, dark)
    banner(tx - .4, 2.1, tz + .74, .3, .9)
    banner(tx + .4, 2.1, tz + .74, .3, .9)
    models = bake('kc-airfield', 1024)
    portrait('kc-airfield', models, yaw=.5, pitch=.6)
