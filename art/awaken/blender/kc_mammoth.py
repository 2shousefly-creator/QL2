"""Mammoth, the self-propelled howitzer. Recoil cylinders curve like tusks.

The game scales the gun group along z while the crew lays the barrel, so the
mount stays compact and the tube carries most of the length.
"""
from convoy import *

if __name__ == '__main__':
    group('body')
    with placed(scale=1.08):
        tracks(.7, 1.17, .3, 6, 44)
    solid([(s * .55, .24, z) for s in both for z in (-1.14, .98)] + [(s * .55, .54, 1.26) for s in both] +
          [(s * .57, .8, .98) for s in both] + [(s * .57, .84, -1.18) for s in both] + [(s * .55, .5, -1.24) for s in both], paint, .03)
    for s in both:
        solid([(s * a, y, z) for a in (.55, .92) for y, z in ((.56, -1.26), (.66, -1.26), (.56, 1.0), (.66, .94), (.44, 1.26), (.5, 1.26))], paint, .012)
        headlight(s * .74, .7, .98)
        # Shell racks along both guards, brass noses outwards.
        box(s * .76, .73, -.16, .3, .08, .9, dark, .01)
        for i in range(6):
            z = -.54 + i * .15
            cyl((s * .64, .83, z), (s * .84, .83, z), .062, canvas if i % 3 else red, n=9)
            cyl((s * .84, .83, z), (s * .97, .83, z), .062, brass, .012, n=9)
        # Recoil spades dig in behind the hull.
        solid([(s * a, y, z) for a in (.34, .46) for y, z in ((.44, -1.2), (.56, -1.2), (.1, -1.72), (.24, -1.76))], steel, .012)
        solid([(s * a, y, z) for a in (.2, .62) for y, z in ((.0, -1.68), (.36, -1.76), (.02, -1.8), (.36, -1.82))], red, .012)
        cyl((s * .4, .7, -1.14), (s * .4, .3, -1.6), .035, steel, n=7)
    skirts(.93, -1.12, 1.12, 5, .47, .3, marked=(3,))
    # Driver's cab in the nose.
    solid([(s * x, y, z) for s in both for x, y, z in ((.5, .78, 1.02), (.5, .78, .5), (.42, 1.06, .84), (.42, 1.06, .5))], paint, .025)
    for s in both:
        panel([(s * .04, .84, 1.0), (s * .42, .84, 1.0), (s * .37, 1.02, .87), (s * .04, 1.02, .87)], glass, .03)
    grille(0, .85, -.98, .8, .3, 4)

    group('part')
    cyl((0, .84, -.12), (0, .96, -.12), .54, dark, n=22)
    # Open gun house: armoured cheeks, breech and crew seats.
    for s in both:
        solid([(s * a, y, z) for a in (.44, .53) for y, z in ((.94, .5), (.94, -.6), (1.62, .2), (1.72, -.3), (1.44, -.62))], paint, .015)
        solid([(s * a, y, z) for a in (.53, .56) for y, z in ((1.04, .24), (1.04, -.4), (1.4, .1), (1.48, -.36))], red)
        box(s * .3, 1.08, -.56, .2, .1, .22, canvas, .02)
    box(0, 1.0, -.1, .9, .1, 1.0, dark, .01)
    # Sloped shield split around the tube.
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.15, .98, .56), (.6, .98, .5), (.15, 1.6, .26), (.52, 1.62, .2), (.15, .98, .61), (.6, .98, .55), (.15, 1.62, .3), (.52, 1.64, .24))], plain, .012)
        box(s * .36, 1.4, .38, .16, .05, .03, hole, pitch=-.44)
    with placed(0, 1.3, .1, pitch=-.57):
        box(0, 0, -.32, .3, .32, .42, steel, .03)
        box(0, .02, -.56, .22, .22, .14, dark, .02)
        cyl((0, 0, -.1), (0, 0, 1.0), .15, plain, .13, n=16)
        cyl((0, 0, .95), (0, 0, 1.12), .165, red, n=16)
        cyl((0, 0, 1.1), (0, 0, 2.72), .1, steel, .088, n=14)
        cyl((0, 0, 1.72), (0, 0, 1.8), .11, dark, n=14)
        cyl((0, 0, 2.62), (0, 0, 2.86), .165, dark, n=14)
        cyl((0, 0, 2.94), (0, 0, 3.12), .165, dark, .15, n=14)
        cyl((0, 0, 2.8), (0, 0, 3.0), .1, steel, n=12)
        cyl((0, 0, 3.12), (0, 0, 3.135), .09, hole, n=12)
        for s in both:
            cyl((s * .15, -.12, -.1), (s * .15, -.12, .95), .055, dark, n=9)
            # Tusks.
            wire([(s * .2, .06, .1), (s * .3, .06, .6), (s * .33, .12, 1.1), (s * .24, .26, 1.5)], .055, brass, 8)
    machinegun(-.42, 1.8, -.2, .36)
    aerial(.46, 1.6, -.5, .8)
    models = bake('kc-mammoth', 1024)
    portrait('kc-mammoth', models, yaw=.66, pitch=.36)
