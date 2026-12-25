"""Artemis, the anti-air carrier: six silver arrows in a ring of quivers."""
from federation import *
from ld_mars import pod

if __name__ == '__main__':
    group('body')
    for s in both:
        for z in (-.6, .6):
            pod(s * .82, z, .53, .36, face=s)
        box(s * .82, .44, 0, .26, .24, .18, graphite, .02)
        box(s * .955, .45, 0, .02, .1, .1, cyan)
        cyl((s * .34, .58, 1.1), (s * .34, .575, 1.17), .058, dark, n=10)
        cyl((s * .34, .576, 1.16), (s * .34, .575, 1.175), .044, lamp, n=10)
        panel([(s * .05, .69, .98), (s * .46, .69, .98), (s * .42, .85, .72), (s * .05, .85, .72)], glass, .035)
        solid([(s * a, y, z) for a, y, z in ((.56, .74, .5), (.68, .68, .5), (.56, .86, .3), (.66, .82, .3), (.56, .86, -.86), (.66, .82, -.86), (.56, .68, -1.06), (.68, .64, -1.06))], blue, .012)
    solid([(s * x, y, z) for s in both for x, y, z in ((.56, .24, .92), (.58, .24, -1.0), (.64, .54, 1.18), (.66, .54, -1.16), (.56, .84, .62), (.56, .84, -1.0))], white, .028)
    box(0, .84, -.84, .8, .04, .28, dark, .01)
    for i in range(5):
        box(0, .865, -.93 + i * .056, .7, .022, .028, steel, pitch=.5)
    cyl((0, .8, -.06), (0, .9, -.06), .58, dark, n=22)

    group('part')
    cyl((0, .88, 0), (0, 1.0, 0), .6, graphite, n=20, bevel=.02)
    # Pedestal core with a lit spine.
    octa(0, 0, .3, .3, .1, 1.0, 1.96, white, .74, .02)
    for k in range(4):
        with placed(yaw=k * math.pi / 2 + math.pi / 4):
            box(0, 1.4, .27, .06, .56, .03, cyan, pitch=-.08)
    for k in range(6):
        with placed(yaw=(k + .5) * TAU / 6):
            # Each quiver leans outwards slightly; arrows show at the top.
            with placed(0, 1.0, .5, pitch=.1):
                octa(0, .02, .17, .17, .055, 0, .98, white, .94, .015)
                box(0, .5, .19, .18, .5, .03, blue, .01)
                cyl((0, .96, .02), (0, 1.04, .02), .165, graphite, .15, n=12)
                cyl((0, 1.02, .02), (0, 1.12, .02), .1, steel, n=10)
                cyl((0, 1.12, .02), (0, 1.4, .02), .1, blue, .012, n=10)
                for j in range(3):
                    with placed(0, 0, .02, yaw=j * TAU / 3):
                        solid([(x, y, z) for x in (-.008, .008) for y, z in ((1.02, .09), (1.02, .15), (1.16, .09))], cyan)
            box(0, 1.1, .32, .1, .1, .22, graphite, .015)
            box(0, 1.76, .34, .08, .08, .24, graphite, .012)
    # Crescent-moon radar on the crown.
    cyl((0, 1.94, 0), (0, 2.2, 0), .07, graphite, .05, n=10)
    outer = [(.44 * math.cos(a), 2.42 + .44 * math.sin(a)) for a in np.linspace(math.pi * .92, TAU + math.pi * .08, 15)]
    inner = [(.4 * math.cos(a), 2.55 + .42 * math.sin(a)) for a in np.linspace(math.pi * 1.0, TAU, 15)]
    surface([[(ox, oy, -.02), (ox, oy, .05), (ix, iy, .05), (ix, iy, -.02)] for (ox, oy), (ix, iy) in zip(outer, inner)], blue, closed=True)
    ball(0, 2.46, .02, .1, .1, .06, cyan, 12, 6)
    models = bake('ld-artemis', 1024)
    portrait('ld-artemis', models, yaw=.62, pitch=.4)
