"""Construction yard: a slewing tower crane over stores and a mixer plant.

The `part` group is the crane top and turns about the origin.
"""
from yard import *

brick = material('brick', 0xa3573a, .9, blocks=.3, grime=.5, noise_scale=4, dust=.35, reach=.4)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, z in ((2.93, -2.4), (2.4, -2.93), (2.93, 2.4), (2.4, 2.93)) for y in (0, .1)], slab, .03)
    # Lattice mast on a ballasted cross base.
    box(0, .2, 0, 2.0, .22, .42, concrete, .03)
    box(0, .2, 0, .42, .22, 2.0, concrete, .03)
    for s in both:
        box(s * .78, .42, 0, .34, .24, .5, concrete, .03)
        box(0, .42, s * .78, .5, .24, .34, concrete, .03)
        for t in both:
            cyl((s * .24, .3, t * .24), (s * .24, 3.1, t * .24), .045, yellow, n=5)
    for k in range(6):
        y0, y1 = .35 + k * .45, .8 + k * .45
        q = .24 if k % 2 else -.24
        for s in both:
            cyl((-q, y0, s * .24), (q, y1, s * .24), .02, yellow, n=4)
            cyl((s * .24, y0, q), (s * .24, y1, -q), .02, yellow, n=4)
    for y in (.35, 1.25, 2.15, 3.05):
        for s in both:
            box(0, y, s * .24, .5, .04, .04, yellow)
            box(s * .24, y, 0, .04, .04, .5, yellow)
    ladder(0, -.3, .3, 3.0, w=.2)
    # Workshop with a red shed roof, roller door and lit windows.
    box(-1.72, .72, -1.72, 1.9, 1.24, 1.8, brick, .02)
    solid([(-1.72 + s * 1.08, y, -1.72 + z) for s in both for y, z in ((1.28, 1.08), (1.36, 1.1), (1.72, -1.02), (1.8, -1.0))], roofing, .01)
    for i in range(4):
        solid([(-2.6 + i * .58 + d, y, -1.72 + z) for d in (-.03, .03) for y, z in ((1.35, 1.09), (1.4, 1.09), (1.79, -1.0), (1.84, -1.0))], red)
    box(-1.72, .62, -.8, .92, 1.02, .06, hole)
    for i in range(3):
        box(-1.72, 1.06 - i * .11, -.77, .92, .095, .05, steel if i % 2 else plain, .008)
    box(-1.72, 1.2, -.74, 1.1, .1, .1, hazard)
    box(-2.45, .82, -.8, .3, .3, .05, warm)
    box(-.99, .82, -.8, .3, .3, .05, warm)
    cyl((-2.3, 1.5, -2.3), (-2.3, 2.3, -2.3), .07, dark, n=8)
    # Batching plant: cement silo, hopper and mixer drum.
    for s in both:
        for t in both:
            cyl((1.95 + s * .28, .1, -1.95 + t * .28), (1.95 + s * .28, .85, -1.95 + t * .28), .04, steel, n=5)
    cyl((1.95, .55, -1.95), (1.95, .95, -1.95), .12, plain, .46, n=16)
    cyl((1.95, .95, -1.95), (1.95, 2.35, -1.95), .46, panels_plain, n=18, bevel=.03)
    for y in (1.2, 1.7, 2.2):
        cyl((1.95, y, -1.95), (1.95, y + .05, -1.95), .48, red if y == 1.7 else steel, n=18)
    cyl((1.95, 2.35, -1.95), (1.95, 2.55, -1.95), .46, plain, .1, n=18)
    ladder(1.95, -1.42, .2, 2.4, w=.2)
    with placed(1.7, .5, -.55, yaw=-.5):
        box(0, -.24, 0, .6, .1, .8, steel, .01)
        for s in both:
            cyl((s * .3, -.28, .28), (s * .38, -.28, .28), .13, rubber, n=12)
            box(s * .27, 0, 0, .06, .42, .12, yellow, .01)
        cyl((0, .02, -.36), (0, .12, .04), .19, red, .3, n=14)
        cyl((0, .12, .04), (0, .22, .42), .3, panels_plain, .14, n=14)
        cyl((0, .222, .41), (0, .226, .44), .11, hole, n=12)
    # Stockyard: beams, rebar, bricks, pipes, sand.
    for i in range(3):
        for j in range(3 - i):
            box(-2.1 + (j + i * .5) * .2, .17 + i * .13, 1.5, .15, .11, 1.7, rust if (i + j) % 2 else steel, .006)
    for i in range(5):
        cyl((-1.25 + i * .05, .15 + (i % 2) * .04, .75), (-1.2 + i * .05, .15 + (i % 2) * .04, 2.6), .018, rust, n=4)
    for i in range(2):
        crate(.0 + i * .52, .1, 2.35, .42, .3, .42, 0, brick)
    crate(.02, .4, 2.35, .4, .26, .4, .1, brick)
    for i, (x, y) in enumerate(((1.75, .24), (2.03, .24), (2.31, .24), (1.89, .48), (2.17, .48))):
        cyl((x, y, 1.0), (x, y, 2.4), .135, concrete, n=12)
        for z in (.995, 2.405):
            cyl((x, y, z - .002), (x, y, z + .002), .1, hole, n=10)
    solid([(1.35 + math.cos(a) * .5, .1, .65 + math.sin(a) * .4) for a in np.linspace(0, TAU, 9)] + [(1.35, .46, .65)], canvas, .02)
    for x, z in ((-2.6, 2.6), (2.6, 2.7), (.9, 2.75)):
        cyl((x, .1, z), (x, .38, z), .1, yellow, .02, n=8)
        box(x, .11, z, .22, .03, .22, dark)
    for s in both:
        floodlight(s * .24, 2.4, .3, 0)

    group('part')
    # Slewing ring, cab, jib with trolley and counterweight.
    cyl((0, 3.08, 0), (0, 3.26, 0), .38, dark, n=18)
    box(0, 3.38, 0, .5, .26, .56, yellow, .03)
    box(.4, 3.42, .2, .36, .42, .42, panels, .03)
    box(.42, 3.47, .4, .28, .22, .04, window)
    box(.585, 3.47, .2, .03, .22, .3, window)
    for t in both:
        cyl((t * .02, 4.5, -.05), (t * .2, 3.5, .1), .03, yellow, n=5)
        cyl((-.95, 3.62, t * .13), (3.0, 3.62, t * .13), .034, yellow, n=5)
    cyl((-.95, 3.86, 0), (2.9, 3.86, 0), .034, yellow, n=5)
    for i in range(11):
        x = -.8 + i * .36
        for t in both:
            cyl((x, 3.62, t * .13), (x + .18, 3.86, 0), .016, yellow, n=4)
            cyl((x + .18, 3.86, 0), (x + .36, 3.62, t * .13), .016, yellow, n=4)
    cyl((0, 4.5, -.02), (2.4, 3.88, 0), .014, dark, n=4)
    cyl((0, 4.5, -.02), (-.95, 3.88, 0), .014, dark, n=4)
    box(0, 4.52, -.02, .12, .1, .12, red, .01)
    for i in range(3):
        box(-1.12 + i * .2, 3.58, 0, .17, .5, .44, concrete, .02)
    box(-.92, 3.86, 0, .6, .05, .46, red, .01)
    box(2.2, 3.54, 0, .3, .1, .34, red, .012)
    cyl((2.2, 2.5, 0), (2.2, 3.5, 0), .016, dark, n=4)
    box(2.2, 2.46, 0, .15, .16, .12, yellow, .015)
    for s in both:
        cyl((2.2, 2.4, 0), (2.2 + s * .34, 2.16, 0), .01, dark, n=4)
        box(2.2, 2.1, s * .07, .84, .1, .1, rust, .006)
    models = bake('kc-yard', 1024)
    portrait('kc-yard', models, yaw=.5, pitch=.5)
