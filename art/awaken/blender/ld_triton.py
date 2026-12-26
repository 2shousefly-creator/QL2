"""Triton, the patrol craft: a twin-hulled dart with a gun and two launchers."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
bone('body')
# Two knife hulls joined by a raised deck.
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.42, .3, 1.86), (.7, .3, 1.0), (.3, .3, 1.0), (.74, .32, -1.8), (.3, .32, -1.8), (.5, -.12, 1.3), (.52, -.24, .4), (.52, -.24, -1.7), (.62, .0, -1.8), (.42, .0, -1.8), (.6, .02, .8), (.4, .02, .8))], keel, .012)
    solid([(s * a, y, z) for a, y, z in ((.42, .32, 1.92), (.42, .2, 1.8), (.74, .5, .9), (.72, .16, .9), (.78, .54, -1.78), (.75, .14, -1.8), (.26, .5, .9), (.26, .16, .9), (.26, .54, -1.78), (.26, .14, -1.8))], hull_, .015)
    wire([(s * .745, .36, .86), (s * .775, .36, -1.76)], .013, glow, 4)
    for i in range(4):
        z = .5 - i * .62
        solid([(s * x, y, c) for x, y, c in ((.735, .46, z - .2), (.735, .46, z + .2), (.75, .24, z - .2), (.75, .24, z + .2), (.755, .46, z - .2), (.755, .46, z + .2), (.77, .24, z - .2), (.77, .24, z + .2))], cobalt if i == 1 else grey, .005)
    bone('prop0' if s < 0 else 'prop1', (s * .52, .02, -1.82), 'body')
    cyl((s * .52, .02, -1.78), (s * .52, .02, -1.95), .09, graphite, .1, n=14)
    cyl((s * .52, .02, -1.945), (s * .52, .02, -1.952), .07, blue, n=12)
    for q in range(4):
        with placed(s * .52, .02, -1.956, roll=q * math.pi / 2):
            box(0, .04, 0, .02, .06, .008, steel)
    bone('body')
slab([(.3, .36, 1.2), (.3, .5, 1.1), (.3, .36, -1.76), (.3, .54, -1.76), (.12, .46, 1.36)], hull_, .015)
slab([(.72, .5, .5), (.76, .54, -1.7), (.5, .56, .8), (.7, .57, -1.7), (.4, .52, 1.02)], grey, .008)
# Wedge bridge with wrap-around glass.
slab([(.5, .55, .2), (.56, .55, -.9), (.36, .96, -.16), (.4, 1.0, -.82), (.3, .56, .42)], hull_, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.32, .7, .19), (.3, .9, -.06), (.32, .71, .215), (.3, .91, -.04))], visor, .004)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.47, .72, .06), (.4, .9, -.12), (.51, .72, -.5), (.43, .92, -.5), (.485, .725, .06), (.415, .905, -.12), (.525, .725, -.5), (.445, .925, -.5))], visor, .003)
    solid([(s * a, y, z) for a, y, z in ((.53, .6, -.6), (.44, .94, -.6), (.54, .6, -.84), (.45, .95, -.8), (.545, .605, -.6), (.455, .945, -.6), (.555, .605, -.84), (.465, .955, -.8))], cobalt, .003)
    lightbar(s * .34, .43, 1.3, .16, yaw=s * .9)
    # Missile cells angled outwards on the quarter deck.
    with placed(s * .46, .66, -1.28, yaw=s * .0, pitch=-.28):
        box(0, 0, 0, .3, .2, .6, hull_, .02)
        box(0, .105, 0, .2, .012, .4, cobalt, .003)
        for a in both:
            for b in both:
                cyl((a * .07, b * .045, .28), (a * .07, b * .045, .306), .036, graphite, n=9)
                cyl((a * .07, b * .045, .3), (a * .07, b * .045, .315), .022, amber, .006, n=7)
    rail([(s * .7, .55, -1.72), (s * .72, .55, -1.0)], .12, steel)
emblem(0, .575, -1.5, .001)
# Slender mast with radar and lights.
slab([(.09, 1.0, -.44), (.1, 1.0, -.74), (.04, 1.4, -.6), (.045, 1.42, -.74)], graphite, .012)
box(0, 1.26, -.62, .5, .03, .06, graphite, .006)
for s in both:
    box(s * .24, 1.28, -.62, .03, .03, .04, amber if s > 0 else blue)
bone('dish', (0, 1.44, -.66), 'body')
cyl((0, 1.4, -.66), (0, 1.47, -.66), .035, steel, n=9)
slab([(.24, 1.46, -.62), (.24, 1.54, -.62), (.2, 1.46, -.68), (.2, 1.53, -.7)], hull_, .008)
box(0, 1.5, -.612, .4, .04, .01, glow)
bone('body')
aerial(0, -.3, .98, -.76, .7)
aerial(1, .3, .98, -.76, .6)
bone('turret', (0, .56, .76))
cyl((0, .5, .76), (0, .6, .76), .24, graphite, n=20)
slab([(.14, .6, 1.02), (.22, .6, .8), (.2, .6, .54), (.1, .84, .84), (.14, .86, .6), (.22, .7, .78)], hull_, .012)
box(0, .865, .68, .16, .014, .12, cobalt, .003)
bone('gun', (0, .73, .92), 'turret')
box(0, .73, .94, .14, .12, .12, graphite, .01)
for i, s in enumerate(both):
    bone(f'barrel{i}', (s * .04, .73, 1.0), 'gun', k=.1)
    cyl((s * .04, .73, .96), (s * .04, .73, 1.44), .02, graphite, n=8)
    cyl((s * .04, .73, 1.38), (s * .04, .73, 1.5), .03, steel, n=8)
finish('ld-triton')
