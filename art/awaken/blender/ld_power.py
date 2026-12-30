"""Solar power station: tilted arrays round a storage core."""
from federation import *

cell = material('cell', 0x14377a, .16, blocks=.31, dust=.08, grime=.2, noise_scale=1.2, reach=.3)

def array(x, z, w, d, tilt=.42, h=.62):
    """One table of panels on a tracker, leaning to the front."""
    with placed(x, 0, z):
        cyl((0, .1, 0), (0, h, 0), .07, graphite, .055, n=8)
        cyl((-w * .42, h, 0), (w * .42, h, 0), .045, steel, n=8)
        with placed(0, h + .04, 0, pitch=tilt):
            box(0, 0, 0, w, .05, d, shell, .012)
            n = max(2, round(w / .62))
            for i in range(n):
                for k in (-.25, .25):
                    box(-w / 2 + (i + .5) * w / n, .035, k * d, w / n - .05, .02, d / 2 - .05, cell)
            box(0, .03, d / 2 - .015, w * .98, .03, .03, cyan)

if __name__ == '__main__':
    group('body')
    octa(0, 0, 2.94, 2.94, .42, 0, .1, deck, 1, .02)
    # Three rows of tables, those in the middle row parted by the core.
    for z, tilt in ((-2.02, .42), (2.05, .42)):
        for s in both:
            array(s * 1.42, z, 2.5, 1.36, tilt)
    for s in both:
        array(s * 1.98, .06, 1.5, 1.36)
        box(s * 1.42, .12, -1.03, 2.4, .03, .1, navy)
        box(s * 1.42, .12, 1.06, 2.4, .03, .1, navy)
        box(s * .06, .125, 1.7, .03, .03, 1.7, cyan)
        box(s * .06, .125, -1.7, .03, .03, 1.7, cyan)
    # The core: a ring of cells, a glowing column, a crown.
    octa(0, .02, 1.02, .98, .3, .08, .36, frame, .96, .02)
    octa(0, .02, .78, .76, .24, .34, 1.2, shell, .9, .025)
    for k in range(4):
        with placed(0, 0, .02, yaw=k * math.pi / 2):
            box(0, .76, .74, .5, .56, .06, pane, .01)
            box(0, .44, .78, .62, .05, .05, trim, .01)
    octa(0, .02, .82, .8, .25, 1.18, 1.34, trim, .94, .015)
    for k in range(6):
        a = k * TAU / 6 + .26
        cyl((.5 * math.sin(a), 1.32, .02 + .5 * math.cos(a)), (.5 * math.sin(a), 1.84, .02 + .5 * math.cos(a)), .1, shell, .09, n=10, bevel=.012)
        cyl((.5 * math.sin(a), 1.84, .02 + .5 * math.cos(a)), (.5 * math.sin(a), 1.9, .02 + .5 * math.cos(a)), .06, cyan, .03, n=8)
    cyl((0, 1.3, .02), (0, 2.35, .02), .2, cyan, .15, n=14)
    for y in (1.55, 1.85, 2.15):
        cyl((0, y, .02), (0, y + .08, .02), .27, frame, n=16)
    cyl((0, 2.32, .02), (0, 2.46, .02), .34, trim, .26, n=18, bevel=.015)
    cyl((0, 2.45, .02), (0, 2.62, .02), .24, shell, .06, n=16)
    # Converters at the feet of the core and a cable run to the gate.
    for s in both:
        cargo(s * .52, .1, 1.24, .42, .4, .3, 0, navy)
        cargo(s * .52, .1, -1.16, .42, .4, .3, 0, navy)
    models = bake('ld-power', 1024)
    portrait('ld-power', models, yaw=.5, pitch=.5)
