"""Container ship: a smooth white hull with a low bridge and a crane."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
bone('body')
S = [(-2.8, .82, .72, .74, .1, -.3), (-2.0, .94, .7, .84, .04, -.38), (-.6, .98, .7, .88, .03, -.4), (.8, .96, .72, .84, .05, -.4),
     (1.8, .72, .8, .54, .1, -.34), (2.5, .36, .92, .2, .2, -.2), (3.0, .04, 1.04, .02, .4, .1)]
hull(S, hull_, keel, grey, .1, foot=cobalt)
for s in both:
    wire([(s * (cw + (w - cw) * .5 + .012), cy + (y - cy) * .5, z) for z, w, y, cw, cy, ky in S[:-1]], .014, glow, 4)
    rail([(s * .9, .72, -2.7), (s * .96, .7, -1.95)], .16, steel)
    rail([(s * .7, .8, 1.8), (s * .35, .92, 2.5), (s * .03, 1.04, 2.95)], .16, steel)
# Containers in two layers.
tint = (cobalt, hull_, grey, graphite, cobalt, grey, hull_, cobalt, hull_, grey)
k = 0
for z in (1.15, .25, -.65):
    for x in (-.46, .46):
        for layer in range(2 if z < 1 else 1):
            m = tint[k % len(tint)]
            k += 1
            y = .64 + layer * .42
            slab_ = [(x + a * .42, y + b, z + c * .41) for a in both for b in (0, .4) for c in both]
            solid(slab_, m, .015)
            for c in range(4):
                box(x + (.425 if x > 0 else -.425), y + .2, z - .3 + c * .2, .012, .32, .05, m)
            box(x, y + .2, z + .415, .5, .06, .01, glow if k % 3 == 0 else graphite)
# Bridge aft with wings and glass.
slab([(.8, .66, -1.3), (.82, .66, -2.45), (.7, 1.25, -1.36), (.72, 1.25, -2.35)], hull_, .02)
slab([(.92, 1.25, -1.34), (.92, 1.25, -1.95), (.86, 1.34, -1.32), (.86, 1.34, -1.95)], grey, .012)
slab([(.62, 1.34, -1.38), (.66, 1.34, -2.2), (.52, 1.74, -1.5), (.56, 1.76, -2.1)], hull_, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.57, 1.42, -1.385), (.5, 1.66, -1.46), (.57, 1.43, -1.36), (.5, 1.67, -1.435))], visor, .003)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.645, 1.42, -1.46), (.575, 1.66, -1.54), (.66, 1.42, -2.0), (.585, 1.66, -2.0), (.66, 1.43, -1.46), (.59, 1.67, -1.54), (.675, 1.43, -2.0), (.6, 1.67, -2.0))], visor, .003)
    box(s * .78, .95, -1.9, .03, .16, .6, cobalt)
    lightbar(s * .89, 1.3, -1.64, .3, yaw=s * math.pi / 2)
slab([(.2, 1.7, -2.05), (.22, 1.7, -2.4), (.15, 2.2, -2.1), (.16, 2.2, -2.36)], cobalt, .015)
cyl((0, 2.2, -2.23), (0, 2.23, -2.23), .11, hole, n=12)
box(0, 1.9, -1.7, .7, .03, .05, graphite, .006)
bone('dish', (0, 1.84, -1.7), 'body')
cyl((0, 1.74, -1.7), (0, 1.96, -1.7), .03, steel, n=8)
slab([(.3, 1.94, -1.67), (.3, 2.03, -1.67), (.26, 1.94, -1.73), (.26, 2.02, -1.75)], hull_, .008)
bone('body')
# Travelling crane.
for s in both:
    solid([(s * x, y, .7 + d) for x in (.9, .97) for y, d in ((.66, -.09), (.66, .09), (1.72, -.06), (1.72, .06))], hazard, .01)
box(0, 1.76, .7, 2.0, .12, .16, hazard, .015)
box(.2, 1.66, .7, .24, .12, .22, graphite, .01)
cyl((.2, 1.6, .7), (.2, 1.3, .7), .012, steel, n=4)
aerial(0, -.4, 1.72, -1.9, .8)
aerial(1, .4, 1.72, -1.9, .6)
emblem(0, .93, 2.2, .001)
for i, s in enumerate(both):
    bone(f'prop{i}', (s * .4, -.12, -2.84), 'body')
    for q in range(4):
        with placed(s * .4, -.12, -2.86, roll=q * math.pi / 2):
            box(0, .08, 0, .06, .14, .014, steel, yaw=.5)
finish('ld-freighter')
