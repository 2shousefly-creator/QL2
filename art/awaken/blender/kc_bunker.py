"""Anti-tank bunker: concrete drum, cast turret and two long guns.

`tubes` holds one barrel on its own axis; the game mirrors it at +-.85.
"""
from yard import *

cast = material('cast', OXIDE, .62, wear=.7, camo2=SOOT, camo=UMBER, camo_scale=.8, dust=.3, grime=.35, noise_scale=2.5, edge=.035, reach=.7)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.6), (3.6, 4.42)) for y in (0, .1)], slab, .03)
    # Battered octagonal redoubt, cut away for ammunition ramps.
    ring = lambda r, y: [(r * math.sin(a), y, r * math.cos(a)) for a in (TAU / 16 + k * TAU / 8 for k in range(8))]
    solid(ring(4.05, .08) + ring(3.45, .95), concrete, .05)
    solid(ring(3.35, .93) + ring(3.2, 1.2), concrete, .04)
    for k in range(8):
        a = k * TAU / 8
        with placed(yaw=a):
            if k % 2 == 0:
                box(0, .56, 3.5, 1.3, .34, .16, hole, pitch=-.6)
                box(0, .76, 3.42, 1.5, .1, .3, concrete, .02, pitch=-.6)
                box(0, 1.215, 3.0, 1.1, .05, .22, hazard)
            else:
                solid([(s * .34, y, z) for s in both for y, z in ((.08, 3.9), (.08, 4.3), (1.0, 3.3), (1.0, 3.55))], concrete, .03)
                box(0, 1.24, 3.0, .9, .08, .4, red, .015)
    for i, pts in enumerate(([(-4.1, 1.4), (-3.9, 3.0), (-2.9, 4.0)], [(2.9, 4.0), (3.9, 3.0), (4.1, 1.4)], [(4.0, -1.6), (3.8, -3.0), (3.0, -3.9)])):
        sandbags(pts, 3, 1.15, seed=i + 2)
    crate(-3.7, .1, -3.0, .7, .5, .56, .4)
    crate(-3.1, .1, -3.6, .6, .42, .5, .1)
    crate(-3.62, .6, -3.02, .5, .34, .4, .1, canvas)
    for i in range(6):
        cyl((-3.95 + i * .2, .1, -2.1 - i * .02), (-3.95 + i * .2, .5, -2.1 - i * .02), .08, canvas, n=9)
        cyl((-3.95 + i * .2, .5, -2.1 - i * .02), (-3.95 + i * .2, .74, -2.1 - i * .02), .08, red, .012, n=9)
    for s in both:
        cyl((s * 3.7, .1, -.2), (s * 3.7, 1.5, -.2), .03, steel, n=5)
        floodlight(s * 3.68, 1.52, -.16, s * .3)
    # Turret race with bolts.
    cyl((0, 1.18, 0), (0, 1.42, 0), 2.7, dark, 2.6, n=36)
    for k in range(18):
        a = k * TAU / 18
        cyl((2.62 * math.sin(a), 1.4, 2.62 * math.cos(a)), (2.62 * math.sin(a), 1.47, 2.62 * math.cos(a)), .07, steel, n=6)

    group('part')
    cyl((0, 1.4, 0), (0, 1.64, 0), 2.3, steel, 2.24, n=36)
    # Cast turret, broad cheeks and rear bustle.
    solid([(s * x, y, z) for s in both for x, y, z in ((1.3, 1.62, 1.85), (2.15, 1.62, .7), (2.2, 1.62, -1.2), (1.5, 1.62, -2.1), (1.1, 2.75, 1.05), (1.75, 2.85, .3), (1.8, 2.9, -1.1), (1.25, 2.8, -1.8))], cast, .1)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((1.45, 1.72, 1.9), (2.3, 1.72, .68), (1.3, 2.6, 1.32), (1.92, 2.7, .42), (1.62, 1.72, 2.05), (2.46, 1.72, .8), (1.4, 2.62, 1.48), (2.05, 2.72, .54))], plain, .03)
        solid([(s * x, y, z) for x, y, z in ((2.1, 1.85, .3), (2.27, 1.85, .2), (2.3, 1.85, -1.05), (2.1, 1.85, -1.2), (1.76, 2.7, .1), (1.9, 2.7, .05), (1.93, 2.72, -.95), (1.78, 2.74, -1.05))], red, .03)
        x = s * .85
        box(x, 2.42, 1.2, 1.0, .82, 1.3, cast, .08)
        cyl((x, 2.42, 1.7), (x, 2.42, 2.1), .42, dark, .36, n=20)
        box(x, 2.86, 1.05, .5, .08, 1.0, red, .02)
        for i in range(4):
            cyl((s * 2.0, 2.5, -.9 - i * .2), (s * 2.3, 2.85, -.75 - i * .2), .075, dark, n=8)
    # Roof: cupola, rangefinder, vents and bags.
    cyl((-.5, 2.86, -.5), (-.5, 3.1, -.5), .5, cast, .46, n=20, bevel=.03)
    cyl((-.5, 3.1, -.5), (-.5, 3.18, -.5), .34, steel, .28, n=16)
    for i in range(7):
        a = i * TAU / 7
        box(-.5 + .47 * math.sin(a), 3.0, -.5 + .47 * math.cos(a), .2, .1, .06, window, yaw=a)
    cyl((-1.55, 3.02, .1), (1.55, 3.02, .1), .09, dark, n=10)
    for s in both:
        box(s * 1.5, 3.02, .12, .26, .24, .26, plain, .03)
        cyl((s * 1.5, 3.02, .24), (s * 1.5, 3.02, .27), .08, window, n=10)
    fan(.62, 2.84, -.6, .28)
    box(0, 2.3, -2.12, 1.9, .7, .4, dark, .05)
    box(-.35, 2.72, -2.1, .9, .24, .42, canvas, .08)
    box(.55, 2.7, -2.1, .6, .22, .4, wood, .02)
    cyl((1.35, 2.85, -1.4), (1.45, 4.3, -1.6), .03, dark, .012, n=5)
    dish(1.0, 3.25, -1.3, .3, yaw=.5, pitch=.5)

    group('tubes')
    y = 2.42
    cyl((0, y, 1.9), (0, y, 3.0), .25, plain, .21, n=18)
    cyl((0, y, 2.3), (0, y, 2.42), .275, red, n=18)
    cyl((0, y, 2.95), (0, y, 3.55), .29, cast, n=18, bevel=.02)
    cyl((0, y, 3.5), (0, y, 4.7), .165, steel, .15, n=16)
    cyl((0, y, 4.55), (0, y, 5.22), .25, dark, n=16, bevel=.015)
    for z in (4.72, 4.94):
        box(0, y, z, .54, .16, .12, hole)
    cyl((0, y, 5.2), (0, y, 5.255), .15, hole, n=14)
    models = bake('kc-bunker', 1024)
    portrait('kc-bunker', models, place=[('tubes', -.85, 0, 0), ('tubes', .85, 0, 0)], yaw=.55, pitch=.42)
