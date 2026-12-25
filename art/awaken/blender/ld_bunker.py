"""Anti-tank bastion: hexagonal citadel with a twin rail turret.

`tubes` holds one rail on its own axis; the game mirrors it at +-.77.
"""
from federation import *

if __name__ == '__main__':
    group('body')
    octa(0, 0, 4.42, 4.42, .85, 0, .1, deck, 1, .03)
    octa(0, 0, 3.7, 3.7, 1.2, .08, .4, frame, 1, .04)
    octa(0, 0, 3.55, 3.55, 1.15, .38, 1.02, shell, .9, .04)
    octa(0, 0, 3.1, 3.1, 1.0, 1.0, 1.2, trim, .97, .02)
    for k in range(4):
        with placed(yaw=k * math.pi / 2):
            box(0, .7, 3.4, 1.7, .34, .1, hole, pitch=-.5)
            box(0, .7, 3.44, 1.3, .07, .06, cyan, pitch=-.5)
            for s in both:
                solid([(s * a, y, z) for a in (1.0, 1.32) for y, z in ((.08, 3.75), (.08, 4.1), (1.05, 3.05), (1.05, 3.35))], shell, .03)
        with placed(yaw=k * math.pi / 2 + math.pi / 4):
            # Corner buttress with a shield coil.
            solid([(s * a, y, z) for s in both for a, y, z in ((.75, .08, 3.35), (.55, .08, 4.45), (.6, 1.35, 3.1), (.4, 1.2, 3.8))], shell, .05)
            solid([(s * a, y, z) for s in both for a, y, z in ((.52, 1.36, 3.16), (.34, 1.22, 3.72), (.46, 1.41, 3.18), (.3, 1.27, 3.68))], trim, .012)
            cyl((0, 1.3, 3.42), (0, 1.62, 3.42), .2, graphite, .15, n=14)
            for i in range(2):
                cyl((0, 1.38 + i * .11, 3.42), (0, 1.43 + i * .11, 3.42), .23, blue, n=14)
            ball(0, 1.7, 3.42, .14, .13, .14, cyan, 12, 6)
            box(0, .62, 4.12, .16, .5, .04, cyan, pitch=-.5)
    cyl((0, 1.18, 0), (0, 1.42, 0), 2.6, graphite, 2.5, n=36, bevel=.03)
    cyl((0, 1.415, 0), (0, 1.445, 0), 2.32, cyan, n=36)
    cargo(3.55, .1, -.2, .5, .4, .8, 0)
    cargo(-3.55, .1, .1, .5, .4, .8, 0, navy)

    group('part')
    cyl((0, 1.44, 0), (0, 1.62, 0), 2.18, graphite, n=36)
    solid([(s * x, y, z) for s in both for x, y, z in ((1.2, 1.6, 1.7), (2.05, 1.6, .7), (2.15, 1.62, -1.2), (1.35, 1.62, -2.05), (1.0, 2.6, 1.1), (1.55, 2.75, .3), (1.65, 2.82, -1.05), (1.1, 2.75, -1.7))], white, .08)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((1.98, 1.75, .6), (2.16, 1.75, .45), (2.26, 1.77, -1.1), (2.05, 1.77, -1.3), (1.58, 2.62, .2), (1.72, 2.6, .15), (1.8, 2.68, -.95), (1.66, 2.72, -1.05))], blue, .03)
        solid([(s * x, y, z) for x, y, z in ((1.35, 1.7, 1.75), (2.1, 1.7, .85), (1.15, 2.5, 1.25), (1.62, 2.62, .5), (1.4, 1.72, 1.9), (2.22, 1.72, .92), (1.18, 2.56, 1.36), (1.68, 2.7, .56))], white, .025)
        x = s * .77
        octa(x, 1.0, .46, .75, .12, 1.95, 2.72, white, .95, .04)
        box(x, 2.74, 1.0, .5, .06, .9, blue, .015)
        box(x, 2.78, 1.0, .1, .03, .7, cyan)
        cyl((x, 2.33, 1.65), (x, 2.33, 1.95), .38, graphite, .32, n=18)
        for i in range(3):
            cyl((s * 1.85, 2.3, -1.2 - i * .24), (s * 2.12, 2.56, -1.08 - i * .24), .09, dark, n=8)
        octa(s * 1.0, -1.15, .3, .42, .1, 2.72, 3.05, graphite, .9, .02)
        for i in range(3):
            box(s * 1.0, 3.06, -1.42 + i * .27, .4, .03, .1, cyan)
    cyl((0, 2.72, -.3), (0, 2.98, -.3), .52, white, .46, n=22, bevel=.03)
    cyl((0, 2.98, -.3), (0, 3.06, -.3), .34, blue, .28, n=18)
    box(0, 3.14, .02, .46, .24, .4, graphite, .04)
    box(0, 3.16, .23, .32, .1, .03, cyan)
    octa(0, -2.0, 1.1, .32, .12, 1.8, 2.5, graphite, .94, .03)
    for i in range(4):
        box(-.6 + i * .4, 2.15, -2.33, .24, .26, .03, cyan)
    cyl((-1.3, 2.78, -1.5), (-1.38, 4.3, -1.7), .024, dark, .01, n=5)

    group('tubes')
    # One split rail with a line of light and a squared emitter.
    y = 2.33
    cyl((0, y, 1.8), (0, y, 2.4), .25, graphite, .22, n=16)
    for s in both:
        solid([(s * x, y + h, z) for x in (.1, .26) for h, z in ((-.2, 2.1), (.22, 2.1), (-.16, 3.8), (.18, 3.8), (-.12, 4.7), (.15, 4.7))], white, .025)
        solid([(s * x, y + h, z) for x in (.25, .28) for h, z in ((-.06, 2.4), (.08, 2.4), (-.04, 4.3), (.07, 4.3))], blue)
    for z in (2.35, 3.0, 3.65):
        box(0, y, z, .58, .48, .16, graphite, .02)
    for i in range(8):
        box(0, y, 2.55 + i * .28, .16, .12, .16, cyan, .015)
    box(0, y, 4.72, .62, .5, .66, graphite, .05)
    box(0, y + .26, 4.72, .36, .04, .46, blue, .01)
    box(0, y, 5.055, .3, .2, .03, cyan)
    models = bake('ld-bunker', 1024)
    portrait('ld-bunker', models, place=[('tubes', -.77, 0, 0), ('tubes', .77, 0, 0)], yaw=.55, pitch=.42)
