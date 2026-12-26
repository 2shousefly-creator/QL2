"""Watchtower: a timber lattice with a slewing gun cabin on top.

`part` is the cabin. Its muzzle is at y 4.53, z 3.04.
"""
from yard import *

timber = material('timber', 0x8a6a45, .9, planks=('Y', .3), grime=.6, noise_scale=3, wear=.4, bare=0xb99a6c, dust=.3, reach=.5)
tin = material('tin', 0xb0382a, .6, ribs=('Z', .16, .5), streaks=.45, wear=.5, bare=0x8b8478, dust=.3, grime=.4, noise_scale=2, reach=.5)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, z in ((2.9, -2.4), (2.4, -2.9), (2.9, 2.4), (2.4, 2.9)) for y in (0, .1)], slab, .03)
    legs = [(s, t) for s in both for t in both]
    at = lambda y: 1.75 - .62 * (y - .3) / 3.0
    for s, t in legs:
        solid([(s * (1.75 + a), y, t * (1.75 + b)) for a, b, y in ((-.42, -.42, .08), (.42, -.42, .08), (.42, .42, .08), (-.42, .42, .08), (-.28, -.28, .52), (.28, -.28, .52), (.28, .28, .52), (-.28, .28, .52))], concrete, .025)
        cyl((s * at(.45), .45, t * at(.45)), (s * at(3.35), 3.35, t * at(3.35)), .13, timber, .1, n=8)
        cyl((s * at(.55), .52, t * at(.55)), (s * at(.75), .74, t * at(.75)), .165, steel, .16, n=8)
    for y0, y1 in ((.6, 1.75), (1.75, 2.9)):
        a, b = at(y0), at(y1)
        for s in both:
            for t in both:
                cyl((-t * a, y0, s * a), (t * b, y1, s * b), .05, timber, n=6)
                cyl((s * a, y0, -t * a), (s * b, y1, t * b), .05, timber, n=6)
        for s in both:
            box(0, y1, s * b, b * 2 + .2, .12, .1, timber, .012)
            box(s * b, y1, 0, .1, .12, b * 2 + .2, timber, .012)
    # Platform with planks, skirt and a rail.
    box(0, 3.3, 0, 3.2, .14, 3.2, timber, .02)
    for i in range(9):
        box(-1.44 + i * .36, 3.4, 0, .33, .07, 3.3, timber, .012)
    for k in range(4):
        with placed(yaw=k * math.pi / 2):
            box(0, 3.36, 1.68, 2.1, .24, .06, red, .012)
            for i in range(4):
                cyl((-1.5 + i, 3.4, 1.62), (-1.5 + i, 4.0, 1.62), .026, steel, n=5)
            for y in (3.7, 3.98):
                wire([(-1.6, y, 1.62), (1.6, y, 1.62)], .022, steel, 5)
    cyl((0, 3.42, 0), (0, 3.62, 0), 1.0, dark, n=26)
    # Ladder, supplies, bags and a generator at the foot.
    with placed(0, 0, -1.55):
        for s in both:
            cyl((s * .22, .1, -.75), (s * .22, 3.45, .0), .035, steel, n=5)
        for i in range(12):
            t = (i + .5) / 12
            cyl((-.22, .1 + 3.35 * t, -.75 + .75 * t), (.22, .1 + 3.35 * t, -.75 + .75 * t), .022, steel, n=4)
    sandbags([(-2.65, .9), (-2.55, 2.5), (-.9, 2.62)], 3, seed=4)
    sandbags([(.9, 2.62), (2.55, 2.5), (2.65, .9)], 3, seed=11)
    crate(-.9, .1, .2, .62, .44, .5, .2)
    crate(-.86, .54, .22, .42, .3, .36, -.2, canvas)
    crate(-.3, .1, .7, .44, .3, .4, -.3)
    box(.75, .36, -.35, .56, .5, .9, plain, .03)
    fan(.75, .56, -.35, .16)
    barrel(.5, .1, .7, red)
    barrel(.86, .1, .56, plain)
    wire([(.75, .6, -.7), (1.1, 1.2, -1.1), (1.0, 3.2, -1.05)], .03, dark, 6)

    group('part')
    # Armoured cabin with a pitched tin roof.
    solid([(s * x, y, z) for s in both for x, y, z in ((1.0, 3.62, 1.0), (1.08, 3.62, -1.16), (1.02, 4.25, 1.05), (1.08, 4.25, -1.18))], panels, .035)
    for s in both:
        box(s * 1.1, 3.95, -.1, .05, .36, 1.4, red, .012)
        for z in (.9, -1.06):
            box(s * .95, 4.6, z, .12, .85, .12, timber, .012)
        solid([(s * x, y, z) for x, y in ((.0, 5.4), (.0, 5.46), (1.42, 4.9), (1.42, 4.96)) for z in (-1.5, 1.42)], tin)
        solid([(s * x, y, z) for x, y in ((1.36, 4.86), (1.45, 4.86), (1.36, 5.0), (1.45, 5.0)) for z in (-1.52, 1.44)], plain)
        box(s * .62, 4.42, 1.06, .62, .34, .05, steel, .012)
        solid([(s * x, y, z) for x, y in ((.02, 4.92), (.02, 5.34), (.95, 4.98)) for z in (.98, 1.03)], timber)
        solid([(s * x, y, z) for x, y in ((.02, 4.92), (.02, 5.34), (.95, 4.98)) for z in (-1.18, -1.13)], timber)
    box(0, 5.46, -.04, .16, .1, 3.0, red, .02)
    box(0, 4.6, -1.12, 1.8, .7, .05, panels, .01)
    # Autocannon in a sleeve; muzzle ring at 3.04. It tips about z 1.
    group('gun')
    y = 4.53
    box(0, y - .02, .85, .46, .44, 1.0, dark, .04)
    box(0, y - .38, .7, .3, .4, .3, steel, .03)
    cyl((0, y, 1.3), (0, y, 1.8), .15, plain, .12, n=14)
    cyl((0, y, 1.7), (0, y, 2.8), .085, steel, .075, n=12)
    for i in range(4):
        cyl((0, y, 1.86 + i * .15), (0, y, 1.91 + i * .15), .11, dark, n=12)
    cyl((0, y, 2.72), (0, y, 3.02), .125, dark, n=12)
    cyl((0, y, 3.02), (0, y, 3.035), .07, hole, n=10)
    box(.32, y - .1, .75, .22, .3, .4, canvas, .02)
    group('part')
    # Searchlight, dish, aerial.
    cyl((-1.18, 4.1, .8), (-1.32, 4.42, .95), .04, dark, n=6)
    cyl((-1.34, 4.5, .84), (-1.34, 4.5, 1.14), .2, dark, .22, n=14)
    cyl((-1.34, 4.5, 1.13), (-1.34, 4.5, 1.16), .19, lamp, n=14)
    cyl((.8, 5.1, -1.1), (.86, 6.3, -1.2), .02, dark, .008, n=5)
    dish(-.75, 5.5, -.95, .28, yaw=.4, pitch=.6)
    models = bake('kc-tower', 1024)
    portrait('kc-tower', models, yaw=.6, pitch=.32)
