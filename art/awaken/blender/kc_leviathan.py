"""Leviathan, the armoured gunship: whale-bellied hull and heavy sponsons."""
from convoy import *

belly = material('belly', 0x9a8c66, .6, wear=.5, dust=.1)

if __name__ == '__main__':
    group('body')
    # Deep armoured hull, pale grooved belly and a thick tail.
    loft([(2.0, 0, .62, .12, .1), (1.86, 0, .6, .36, .3), (1.5, 0, .66, .6, .48), (.8, 0, .74, .74, .62), (-.3, 0, .76, .76, .64), (-1.0, 0, .82, .64, .54),
          (-1.5, 0, .94, .4, .36), (-2.2, 0, 1.06, .2, .22), (-3.1, 0, 1.16, .13, .16)], paint, 22, 2.8)
    loft([(1.8, 0, .32, .2, .06), (1.4, 0, .24, .42, .1), (.6, 0, .17, .54, .11), (-.5, 0, .19, .54, .11), (-1.1, 0, .36, .38, .1)], belly, 16, 2.6)
    for i in range(7):
        x = -.36 + i * .12
        wire([(x, .2 + abs(x) * .06, 1.36), (x, .055 + abs(x) * .05, .6), (x, .075 + abs(x) * .05, -.5)], .013, dark, 4)
    # Stepped cockpit: nose gunner below, crew above.
    solid([(s * x, y, z) for s in both for x, y, z in ((.3, .74, 1.9), (.44, .74, 1.5), (.26, .98, 1.66), (.36, 1.02, 1.42))], glass, .03)
    solid([(s * x, y, z) for s in both for x, y, z in ((.4, 1.08, 1.32), (.5, 1.08, .8), (.3, 1.42, 1.0), (.36, 1.46, .66))], glass, .03)
    for s in both:
        for a, c in (((.4, 1.08, 1.33), (.3, 1.43, 1.01)), ((.02, 1.08, 1.35), (.02, 1.44, 1.02)), ((.44, .74, 1.51), (.36, 1.03, 1.43)), ((.02, .74, 1.92), (.02, .99, 1.67))):
            wire([(s * a[0], a[1], a[2]), (s * c[0], c[1], c[2])], .022, plain, 5)
    solid([(s * x, y, z) for s in both for x, y, z in ((.52, 1.06, .86), (.38, 1.47, .7), (.34, 1.52, .3), (.56, 1.12, .3), (.3, 1.48, -.9), (.44, 1.1, -1.0))], paint, .03)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.1, 1.51, .62), (.36, 1.485, .62), (.1, 1.55, .34), (.32, 1.55, .34), (.1, 1.52, .62), (.34, 1.5, .62))], red)
        # Armoured flanks with doors, slit windows and a red panel.
        solid([(s * x, y, z) for x, y, z in ((.74, .42, 1.0), (.8, .42, .9), (.74, 1.08, .8), (.78, 1.06, .74), (.74, .42, -.84), (.8, .42, -.8), (.7, 1.08, -.8), (.76, 1.06, -.76))], plain, .015)
        box(s * .805, .78, .2, .03, .5, .62, paint, .012)
        box(s * .815, .94, .2, .03, .12, .2, glass)
        box(s * .8, .78, -.42, .03, .42, .38, red, .012)
        # Sponson wing: miniguns, rocket drums and a tip missile box.
        solid([(s * x, y, z) for x, y, z in ((.7, .84, .4), (.7, .98, .34), (.7, .84, -.7), (.7, .98, -.64), (2.2, .72, .1), (2.2, .82, .08), (2.2, .72, -.56), (2.2, .82, -.54))], paint, .02)
        solid([(s * x, y, z) for x, y, z in ((1.3, .915, .2), (1.6, .892, .13), (1.3, .915, -.6), (1.6, .892, -.58), (1.3, .945, .18), (1.6, .92, .11), (1.3, .945, -.58), (1.6, .92, -.56))], red)
        for x, r, z in ((1.22, .21, 0), (1.72, .17, -.05)):
            box(s * x, .72, z - .2, .08, .16, .5, dark)
            cyl((s * x, .5, z - .72), (s * x, .5, z + .42), r, plain, n=16, bevel=.02)
            for d in (-.4, .16):
                cyl((s * x, .5, z + d), (s * x, .5, z + d + .06), r * 1.05, red if d < 0 else dark, n=16)
            cyl((s * x, .5, z + .41), (s * x, .5, z + .44), r * .86, dark, n=16)
            for k in range(7):
                a, q = k * TAU / 6, 0 if k == 6 else r * .56
                cyl((s * x + q * math.cos(a), .5 + q * math.sin(a), z + .43), (s * x + q * math.cos(a), .5 + q * math.sin(a), z + .5), r * .2, yellow, r * .05, n=6)
        for i in both:
            missile(s * (2.08 + i * .08), .6, -.6, .94, .055)
        box(s * 2.08, .7, -.2, .24, .05, .4, dark, .01)
        # Rotary cannon in the cheek, muzzle at 2.04.
        box(s * .73, .62, 1.02, .24, .28, .5, dark, .04)
        for k in range(6):
            a = k * TAU / 6
            cyl((s * .73 + .05 * math.cos(a), .61 + .05 * math.sin(a), 1.2), (s * .73 + .05 * math.cos(a), .61 + .05 * math.sin(a), 2.0), .02, steel, n=6)
        for z in (1.42, 1.94):
            cyl((s * .73, .61, z), (s * .73, .61, z + .06), .085, dark, n=12)
        # Self-defence launchers on the shoulders.
        cyl((s * .93, .98, -1.08), (s * .93, 1.36, -1.08), .24, plain, .22, n=14)
        cyl((s * .93, 1.34, -1.08), (s * .93, 1.42, -1.08), .24, dark, n=14)
        for k in range(4):
            a = k * TAU / 4 + .4
            cyl((s * .93 + .1 * math.cos(a), 1.36, -1.08 + .1 * math.sin(a)), (s * .93 + .1 * math.cos(a), 1.47, -1.08 + .1 * math.sin(a)), .05, red, .01, n=8)
        solid([(s * x, y, z) for x, y, z in ((.5, .86, -.8), (.94, .9, -.88), (.5, .86, -1.36), (.94, .9, -1.28), (.5, 1.02, -.86), (.9, 1.0, -.92), (.5, 1.02, -1.3), (.9, 1.0, -1.24))], paint, .02)
        # Engine nacelles beside the mast.
        loft([(.42, s * .34, 1.62, .13, .11), (.3, s * .35, 1.62, .2, .18), (-.5, s * .36, 1.6, .21, .19), (-1.0, s * .36, 1.54, .14, .13)], plain, 14, 2.8)
        cyl((s * .345, 1.62, .415), (s * .345, 1.62, .435), .12, hole, n=12)
        cyl((s * .37, 1.54, -.96), (s * .46, 1.56, -1.16), .11, dark, .14, n=12)
        # Main gear.
        wire([(s * .5, .3, -.1), (s * .78, .08, -.14)], .05, steel, 7)
        for d in (-.13, .13):
            cyl((s * .74, .06, -.14 + d), (s * .88, .06, -.14 + d), .15, rubber, n=12, bevel=.02)
        # Tailplane with red end plates.
        solid([(s * x, y, z) for x, y, z in ((.1, 1.14, -2.66), (.1, 1.19, -2.66), (.1, 1.14, -3.06), (.1, 1.19, -3.06), (.98, 1.14, -2.76), (.98, 1.18, -2.76), (.98, 1.14, -3.06), (.98, 1.18, -3.06))], paint, .01)
        box(s * .97, 1.2, -2.92, .045, .42, .4, red, .01)
    # Nose turret, sensor dome, gear and fluked tail fin.
    ball(0, .38, 1.78, .16, .15, .18, dark, 14, 7)
    for s in both:
        cyl((s * .05, .36, 1.86), (s * .05, .35, 2.3), .024, steel, n=7)
    ball(0, .66, 2.02, .1, .1, .1, dark, 12, 6)
    box(0, .66, 2.11, .09, .05, .02, glass)
    solid([(x, y, z) for x in (-.045, .045) for y, z in ((1.2, -2.5), (1.2, -3.14), (2.02, -3.1), (2.02, -3.42))], paint, .012)
    solid([(x, y, z) for x in (-.055, .055) for y, z in ((1.66, -2.86), (1.66, -3.3), (1.88, -3.02), (1.88, -3.375))], red)
    cyl((.05, 1.62, -3.1), (.15, 1.62, -3.1), .06, steel, n=8)
    for k in range(4):
        a = k * TAU / 4 + .6
        box(.14, 1.62 + .28 * math.sin(a), -3.1 + .28 * math.cos(a), .025, .09, .56, dark, pitch=-a)
    loft([(.5, 0, 1.6, .16, .08), (.1, 0, 1.7, .22, .16), (-.6, 0, 1.68, .2, .14), (-1.3, 0, 1.36, .1, .1)], paint, 12, 2.4)
    aerial(0, 1.44, -1.4, .5)

    group('part')
    cyl((0, 1.8, 0), (0, 2.04, 0), .08, steel, n=10)
    cyl((0, 1.94, 0), (0, 2.08, 0), .22, dark, .17, n=14)
    ball(0, 2.08, 0, .17, .09, .17, red, 12, 5, .01)
    for k in range(6):
        with placed(yaw=k * TAU / 6):
            box(.32, 2.02, 0, .34, .06, .1, steel, .01)
            solid([(x, 2.02 + y, z) for x, y, z in ((.46, 0, -.1), (.46, .034, 0), (.46, 0, .1), (3.0, -.05, -.12), (3.0, -.025, 0), (3.0, -.05, .08))], dark)
            solid([(x, 1.965 + y, z) for x, y, z in ((2.98, 0, -.125), (2.98, .03, 0), (2.98, 0, .085), (3.24, -.005, -.11), (3.24, .015, 0), (3.24, -.005, .05))], yellow)
    models = bake('kc-leviathan', 1024)
    portrait('kc-leviathan', models, yaw=.7, pitch=.4, fill=1.0)
