"""Command carrier: an old armoured cab with maps, aerials and a flag."""
from kc_fleet import *


def tyre(x, y, z, r):
    w = .12
    turned(x, y, z, [(-w * .8, r * .62), (-w, r * .74), (-w * .96, r * .92), (-w * .7, r), (w * .7, r), (w * .96, r * .92), (w, r * .74), (w * .8, r * .62)], rubber, 18)
    for q in both:
        around(x + q * w * .52, y, z, r * .985, 12, lambda a, b, c, t: box(a, b, c, w * .8, .036, .05, rubber, pitch=t), 0 if q > 0 else .26)
    turned(x, y, z, [(w * .5, r * .64), (w * .95, r * .64), (w * .8, r * .5), (w * .95, r * .2), (w * .98, .004)], red, 14)
    around(x + w * .7, y, z, r * .36, 6, lambda a, b, c, t: cyl((a, b, c), (a + .03, b, c), .014, dark, n=5))


wheels(.68, .3, [1.0, .33, -.34, -1.0], .3, tyre, steer=.7)
bone('body')
# Boat-shaped armoured hull.
solid([(s * a, y, z) for s in both for a, y, z in ((.5, .34, 1.1), (.52, .34, -1.3), (.6, .62, 1.52), (.72, .7, .9), (.74, .7, -1.3), (.66, .66, -1.52), (.5, .78, 1.42), (.56, 1.08, .72), (.6, 1.12, -1.36))], paint, .03)
solid([(s * a, y, z) for s in both for a, y, z in ((.56, 1.08, .5), (.6, 1.1, -1.32), (.44, 1.5, .2), (.48, 1.54, -1.2), (.5, 1.42, -1.34))], paint, .03)
for s in both:
    for z in (1.0, .33, -.34, -1.0):
        solid([(s * x, y, z + d) for x in (.7, .84) for y, d in ((.62, -.3), (.62, .3), (.7, -.2), (.7, .2))], plain, .012)
    headlight(s * .44, .72, 1.5, .06)
    solid([(s * a, y, z) for a, y, z in ((.09, .88, 1.235), (.4, .88, 1.225), (.09, 1.02, .96), (.42, 1.02, .95), (.09, .9, 1.26), (.4, .9, 1.25), (.09, 1.04, .98), (.42, 1.04, .97))], glass, .004)
    for z in (.1, -.4, -.9):
        box(s * .56, 1.3, z, .05, .1, .2, dark, .01, roll=s * .28)
        box(s * .585, 1.3, z, .02, .06, .15, glass, roll=s * .28)
    log(s * .8, .84, -.35, 1.3, .07, 'z')
    dischargers(s * .5, 1.28, .3, s, 4)
    jerrycan(s * .7, .98, -1.42, .1)
badge(0, 1.09, .62, .15, pitch=.3)
box(0, .95, -1.56, .8, .34, .08, plain, .012)
bricks([(x, .96, 1.18, 0, .55) for x in ()])
# Map table under a canvas awning on the roof, and its staff.
hatch(.18, 1.53, -.05, .17)
crewman(.18, 1.66, -.05, helmet=green, arms=((.05, -.2), (.14, -.24)))
tarpaulin(-.02, 1.52, -.95, .8, .2, .42, tarp, 3)
crate(-.26, 1.52, -.3, .26, .16, .34, .1)
bedroll(0, 1.2, -1.5, .9, .08)
for i, (x, z, h) in enumerate(((-.42, -1.15, 1.5), (.42, -1.15, 1.35), (-.42, .1, 1.1))):
    aerial(i, x, 1.5, z, h)
pennant(3, .44, 1.45, -.75, 1.5, .55)
net([(.5, 1.12, .6), (-.52, 1.1, .5), (-.62, 1.2, -.8), (.62, 1.2, -1.1), (.0, 1.54, -.65), (-.4, 1.54, .05)], 9, .2)
bone('dish', (-.2, 1.62, -.62), 'body')
cyl((-.2, 1.5, -.62), (-.2, 1.72, -.62), .03, dark, n=7)
surface([[(-.2 + r * math.cos(TAU * i / 16), 1.8 + r * math.sin(TAU * i / 16), -.62 + z) for i in range(16)] for r, z in ((.004, 0), (.12, .02), (.2, .07), (.21, .06), (.12, 0), (.004, -.02))], cream)
cyl((-.2, 1.8, -.62), (-.2, 1.8, -.44), .012, dark, n=5)
finish('kc-marshal', scale=.92)
