"""Hauler: a cab-over tractor of folded plates with two sealed containers."""
from ld_fleet import *

wheels(.66, .3, [1.15, -.45, -1.12], .3, airless(.22, 10), steer=1)
bone('body')
slab([(.42, .34, 1.35), (.46, .34, -1.6), (.46, .54, 1.5), (.48, .56, -1.62)], graphite, .02)
# Cab-over cabin with a wrap-round screen.
slab([(.72, .5, 1.62), (.76, .5, .62), (.74, .86, 1.72), (.78, .9, .6), (.6, 1.62, 1.3), (.64, 1.66, .62), (.76, 1.0, 1.66)], hull_, .03)
solid([(s * a, y, z) for s in both for a, y, z in ((.66, 1.04, 1.655), (.57, 1.52, 1.375), (.66, 1.05, 1.68), (.57, 1.53, 1.4))], visor, .004)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.765, 1.04, 1.5), (.665, 1.52, 1.27), (.78, 1.06, .8), (.68, 1.54, .8), (.78, 1.04, 1.5), (.68, 1.52, 1.27), (.795, 1.06, .8), (.695, 1.54, .8))], visor, .003)
    lightbar(s * .48, .72, 1.70, .32, yaw=s * .1)
    solid([(s * a, y, z) for a in (.74, .81) for y, z in ((.5, 1.5), (.5, .8), (.68, 1.5), (.72, .8))], cobalt, .01)
    box(s * .86, 1.12, 1.52, .1, .16, .05, graphite, .01)
    solid([(s * x, y, z) for x in (.5, .84) for y, z in ((.62, -.08), (.62, -1.5), (.68, -.12), (.68, -1.46))], grey, .012)
    canisters = [(s * .62, .44, .32)]
    for x, y, z in canisters:
        cyl((x, y, z - .28), (x, y, z + .2), .15, steel, n=14)
box(0, .56, 1.72, 1.2, .16, .06, graphite, .01)
for i in range(5):
    box(-.24 + i * .12, .56, 1.755, .05, .1, .02, grey)
slab([(.5, 1.62, 1.1), (.56, 1.66, .64), (.36, 1.78, .86), (.42, 1.86, .64)], hull_, .02)
vent(0, 1.72, .98, .5, .2, 3, pitch=.6)
# Two cargo modules clamped on the frame.
for i, z in enumerate((-.12, -1.12)):
    slab([(.74, .7, z + .45), (.74, .7, z - .45), (.78, .8, z + .47), (.78, .8, z - .47), (.78, 1.42, z + .47), (.78, 1.42, z - .47), (.68, 1.56, z + .44), (.68, 1.56, z - .44)], hull_ if i else grey, .02)
    box(0, 1.565, z, .8, .02, .5, cobalt, .004)
    emblem(0, 1.578, z, .2)
    for s in both:
        solid([(s * x, y, z + d) for x in (.775, .8) for y in (.86, 1.36) for d in (-.3, .3)], cobalt if i else graphite, .006)
        lightbar(s * .805, 1.1, z, .36, yaw=s * math.pi / 2)
        for d in both:
            box(s * .79, .74, z + d * .38, .06, .16, .1, hazard)
for s in both:
    lightbar(s * .55, .62, -1.64, .22, yaw=math.pi, mat=hot)
box(0, 1.1, -1.6, 1.0, .5, .03, graphite, .01)
aerial(0, -.45, 1.7, .7, .7)
aerial(1, .45, 1.7, .7, .5)
finish('ld-truck', scale=.86)
