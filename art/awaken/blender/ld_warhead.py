"""Picture of the strike satellite that answers the uplink of the federation."""
from federation import *

foil = material('foil', 0xd9a441, .32, wear=.2, streaks=.1, grime=.2, noise_scale=9, dust=0)
cells = material('cells', 0x16336e, .25, wear=.05, grime=.1, noise_scale=6, dust=0)

if __name__ == '__main__':
    group('part')
    # The bus: eight sides wrapped in gold foil between two white frames.
    cyl((0, 2.2, 0), (0, 3.5, 0), .74, foil, n=8)
    for y in (2.16, 2.85, 3.5):
        cyl((0, y - .07, 0), (0, y + .07, 0), .82, shell, n=8, bevel=.02)
    cyl((0, 3.55, 0), (0, 3.95, 0), .6, trim, .42, n=8)
    cyl((0, 3.95, 0), (0, 4.1, 0), .3, graphite, n=16)
    for k in range(4):
        a = k * TAU / 4 + .4
        with placed(yaw=a):
            box(0, 3.15, .72, .34, .3, .12, graphite, .02)
            box(0, 3.15, .79, .24, .06, .03, cyan)
            cyl((0, 2.45, .74), (0, 2.45, .9), .1, graphite, .15, n=12)
    # The lance looks down: a white cone in rings, a blue throat at the end.
    cyl((0, 2.1, 0), (0, 1.55, 0), .5, graphite, .36, n=20)
    cyl((0, 1.6, 0), (0, .35, 0), .25, white, .2, n=20)
    for y, r in ((1.35, .4), (1.0, .37), (.65, .34)):
        cyl((0, y - .06, 0), (0, y + .06, 0), r, trim, n=20, bevel=.015)
        cyl((0, y - .02, 0), (0, y + .02, 0), r + .02, cyan, n=20)
    cyl((0, .4, 0), (0, .05, 0), .26, shell, .42, n=20)
    cyl((0, .1, 0), (0, .04, 0), .34, cyan, n=20)
    # A wing of solar cells on both sides, three panels each on a boom.
    for s in both:
        cyl((s * .8, 2.85, 0), (s * 4.6, 2.85, 0), .055, steel if 'steel' in globals() else graphite, n=8)
        for i in range(3):
            x = s * (1.75 + i * 1.12)
            box(x, 2.85, 0, 1.02, .05, 1.75, shell, .015)
            box(x, 2.88, 0, .94, .04, 1.66, cells)
            for k in range(-1, 2):
                box(x + k * .31, 2.905, 0, .02, .012, 1.66, white)
            for k in range(-2, 3):
                box(x, 2.905, k * .33, .94, .012, .02, white)
    # A dish to the ground and one mast.
    with placed(.0, 3.7, .75, pitch=.9):
        cyl((0, 0, 0), (0, .16, 0), .1, white, .48, n=24)
        cyl((0, .1, 0), (0, .5, 0), .025, graphite, n=6)
    cyl((-.35, 3.9, -.2), (-.5, 5.0, -.3), .025, graphite, .01, n=5)
    models = bake('ld-warhead', 1024)
    models['part'].matrix_world = Matrix.Rotation(.5, 4, Vector((0, 1, 0))) @ models['part'].matrix_world
    portrait('ld-warhead', models, yaw=.55, pitch=.5, fill=1.02)
