"""Air-defence site: a slewing four-rail launcher with a tracking radar.

Missiles leave at y 3.04, z 1.61, x +-1. `gun` is the cross-beam with the
rails; it tips about y 2, z -.08.
"""
from yard import *
from convoy import missile

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, z in ((2.93, -2.4), (2.4, -2.93), (2.93, 2.4), (2.4, 2.93)) for y in (0, .1)], slab, .03)
    ring = lambda r, y: [(r * math.sin(a), y, r * math.cos(a)) for a in (TAU / 16 + k * TAU / 8 for k in range(8))]
    solid(ring(2.1, .08) + ring(1.72, .78), concrete, .04)
    solid(ring(1.62, .76) + ring(1.5, .98), panels, .03)
    for k in range(8):
        with placed(yaw=k * TAU / 8):
            box(0, .5, 1.78, .7, .18, .08, red if k % 2 else hole, pitch=-.45)
    cyl((0, .96, 0), (0, 1.1, 0), 1.2, dark, n=28)
    # Radar van, spare rounds, generator and bags at the corners.
    sandbags([(-2.7, 1.2), (-2.6, 2.55), (-1.2, 2.68)], 3, seed=5)
    sandbags([(1.2, 2.68), (2.6, 2.55), (2.7, 1.2)], 3, seed=9)
    box(-2.25, .5, -2.2, .9, .8, .9, panels, .03)
    box(-2.25, .62, -1.73, .5, .3, .04, warm)
    dish(-2.25, 1.35, -2.25, .42, yaw=.7, pitch=.5)
    for i in range(3):
        missile(2.05 + i * .28, .24 + (i == 1) * .02, -2.5, 1.5, .1)
    box(2.33, .13, -2.2, .95, .05, .1, wood)
    box(2.33, .13, -1.4, .95, .05, .1, wood)
    barrel(-2.62, .1, -.9, red)
    barrel(-2.6, .1, -.55, plain)
    crate(2.55, .1, .1, .44, .34, .5, .1)
    ladder(0, -1.95, .1, .95)

    group('part')
    # Pedestal, trunnions and cross-beam.
    cyl((0, 1.08, 0), (0, 1.34, 0), .95, plain, .82, n=24, bevel=.03)
    box(0, 1.58, -.15, .9, .56, 1.0, panels, .05)
    for s in both:
        solid([(s * a, y, z) for a in (.42, .6) for y, z in ((1.3, -.6), (1.3, .5), (2.2, -.3), (2.2, .15))], plain, .03)
        cyl((s * .3, 1.5, .4), (s * .7, 2.1, .7), .05, steel, n=8)
    group('gun')
    for s in both:
        cyl((s * .55, 2.0, -.08), (s * 1.5, 2.0, -.08), .13, dark, n=12)
    # Four rails with finned missiles at .72 rad.
    for x in (-1.32, -.68, .68, 1.32):
        with placed(x, 2.0, -.08, pitch=-.72):
            box(0, 0, 0, .15, .16, 2.1, steel, .015)
            for z in (-.9, 0, .85):
                box(0, .02, z, .22, .22, .08, yellow, .01)
            cyl((0, .24, -1.15), (0, .24, 1.15), .14, canvas, n=14)
            cyl((0, .24, .55), (0, .24, .72), .145, red, n=14)
            cyl((0, .24, 1.15), (0, .24, 1.7), .14, red, .012, n=14)
            cyl((0, .24, -1.25), (0, .24, -1.14), .1, dark, .12, n=12)
            for k in range(4):
                with placed(0, .24, 0, roll=math.pi / 4 + k * math.pi / 2):
                    solid([(d, y, z) for d in (-.012, .012) for y, z in ((.12, -1.1), (.36, -1.1), (.12, -.55))], plain)
                    solid([(d, y, z) for d in (-.01, .01) for y, z in ((.12, .55), (.26, .5), (.12, .82))], plain)
    group('part')
    # Tracking radar and operator shield between the rails.
    box(0, 2.0, -.35, .5, .4, .5, dark, .04)
    cyl((0, 2.15, -.4), (0, 2.62, -.4), .08, steel, n=8)
    dish(0, 2.92, -.32, .5, pitch=.25)
    box(0, 1.75, .42, .74, .5, .06, red, .02, pitch=-.3)
    box(0, 1.82, .46, .4, .14, .03, window, pitch=-.3)
    models = bake('kc-sam', 1024)
    portrait('kc-sam', models, yaw=.6, pitch=.38)
