"""Pillbox: a low armoured star fort with a six-barrelled gatling gun.

`part` is the turret and `gun` tips about z .95. The barrels are the group
`spin`, which turns about the axis at y 2.06. Its muzzle is at z 2.96.
"""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 2.93, 2.93, .55, 0, .1, deck, 1, .03)
    # Battered walls between four corner wedges.
    octa(0, 0, 2.5, 2.5, .75, .08, .34, frame, 1, .03)
    octa(0, 0, 2.36, 2.36, .7, .32, 1.02, shell, .84, .03)
    octa(0, 0, 1.94, 1.94, .58, 1.0, 1.26, hole, 1)
    octa(0, 0, 2.16, 2.16, .66, 1.24, 1.5, shell, .93, .04)
    for k in range(4):
        with placed(yaw=k * math.pi / 2):
            # Vision slits glow under the brow.
            for s in both:
                box(s * .66, 1.12, 1.95, .8, .07, .03, cyan)
                box(s * .08, 1.12, 1.96, .1, .26, .1, shell, .012)
                box(s * 1.2, 1.12, 1.95, .12, .26, .12, shell, .012)
            solid([(s * a, y, z) for s in both for a, y, z in ((.72, .34, 2.4), (.6, .86, 2.12), (.72, .34, 2.48), (.6, .88, 2.2))], trim, .015)
            box(0, 1.52, 1.62, 1.9, .05, .34, trim, .015)
        with placed(yaw=k * math.pi / 2 + math.pi / 4):
            solid([(s * a, y, z) for s in both for a, y, z in ((.62, .08, 2.3), (.4, .08, 3.0), (.5, .95, 2.05), (.26, .85, 2.5))], shell, .04)
            solid([(s * a, y, z) for s in both for a, y, z in ((.44, .955, 2.1), (.24, .87, 2.46), (.4, .985, 2.08), (.2, .9, 2.44))], trim, .01)
            box(0, .5, 2.86, .12, .4, .04, cyan, pitch=-.52)
            box(0, 1.53, 1.56, .5, .06, .3, frame, .015)
    cyl((0, 1.48, 0), (0, 1.66, 0), 1.22, graphite, 1.16, n=30, bevel=.02)
    cyl((0, 1.655, 0), (0, 1.68, 0), 1.0, cyan, n=30)

    group('part')
    cyl((0, 1.66, 0), (0, 1.76, 0), .94, graphite, n=28)
    # Wedge turret with a split brow and twin capacitors.
    solid([(s * x, y, z) for s in both for x, y, z in ((.42, 1.74, 1.0), (.92, 1.74, .45), (.98, 1.76, -.75), (.6, 1.76, -1.15), (.34, 2.3, .72), (.66, 2.42, .2), (.7, 2.46, -.7), (.46, 2.4, -1.0))], white, .04)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.88, 1.84, .4), (1.0, 1.84, .3), (1.04, 1.86, -.66), (.92, 1.86, -.78), (.69, 2.36, .16), (.77, 2.35, .12), (.8, 2.39, -.6), (.72, 2.42, -.66))], blue, .015)
        solid([(s * x, y, z) for x, y, z in ((.3, 1.8, 1.08), (.76, 1.8, .66), (.24, 2.26, .8), (.56, 2.34, .42), (.3, 1.82, 1.16), (.8, 1.82, .72), (.24, 2.32, .86), (.58, 2.4, .46))], white, .016)
        cyl((s * .4, 2.4, -.5), (s * .4, 2.62, -.5), .14, graphite, .12, n=14)
        ball(s * .4, 2.66, -.5, .11, .1, .11, cyan, 12, 6)
        for i in range(3):
            cyl((s * .82, 2.0, -.8 - i * .13), (s * .96, 2.14, -.74 - i * .13), .05, dark, n=8)
    group('gun')
    # Gatling gun: a fat receiver with its motor on top, fed from two drums.
    y = 2.06
    box(0, y, 1.06, .66, .56, .84, graphite, .06)
    box(0, y + .31, 1.02, .4, .09, .6, blue, .02)
    cyl((0, y + .42, .74), (0, y + .42, 1.36), .13, steel, n=14, bevel=.015)
    cyl((0, y + .42, 1.36), (0, y + .42, 1.44), .09, cyan, n=12)
    cyl((0, y, 1.44), (0, y, 1.66), .34, white, .31, n=20, bevel=.02)
    cyl((0, y, 1.655), (0, y, 1.69), .27, dark, n=20)
    for s in both:
        # Drums and the chutes that lead to the breech.
        cyl((s * .5, y + .02, .86), (s * .84, y + .02, .86), .36, white, n=20, bevel=.03)
        cyl((s * .84, y + .02, .86), (s * .88, y + .02, .86), .27, blue, .24, n=18)
        cyl((s * .88, y + .02, .86), (s * .905, y + .02, .86), .1, cyan, n=12)
        box(s * .4, y + .2, 1.2, .26, .14, .22, yellow, .02, roll=s * .3)
        # Two rails carry the front bearing past the turning barrels.
        box(s * .315, y, 2.08, .045, .1, .9, graphite, .012)
    cyl((0, y, 2.46), (0, y, 2.58), .345, graphite, n=20, bevel=.015)
    group('spin')
    # Six barrels that turn about their common axis.
    for k in range(6):
        a = k * TAU / 6
        x, h = .185 * math.cos(a), y + .185 * math.sin(a)
        cyl((x, h, 1.62), (x, h, 2.96), .07, steel if k % 2 else dark, n=10)
        cyl((x, h, 2.8), (x, h, 2.97), .088, graphite, n=10)
        cyl((x, h, 2.965), (x, h, 2.975), .045, hole, n=8)
    cyl((0, y, 1.62), (0, y, 2.9), .075, dark, n=10)
    for z in (1.86, 2.2, 2.66):
        cyl((0, y, z), (0, y, z + .07), .285, white if z > 2.5 else steel, n=18)
    group('part')
    cyl((0, 2.44, -.1), (0, 2.54, -.1), .2, white, n=16, bevel=.015)
    cyl((0, 2.54, -.1), (0, 2.56, -.1), .13, blue, n=14)
    cyl((-.5, 2.4, -.9), (-.54, 3.4, -1.0), .014, dark, .006, n=4)
    models = bake('ld-tower', 1024)
    portrait('ld-tower', models, yaw=.6, pitch=.42)
