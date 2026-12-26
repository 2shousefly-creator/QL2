"""Artemis, the air defence carrier: a short six-wheeled truck with a cab in
front and two pairs of interceptors on its back."""
from ld_fleet import *

wheels(.62, .235, [.78, -.14, -.68], .235, airless(.19, 9), steer=.8)
bone('body')
slab([(.44, .28, .98), (.48, .28, -.92), (.48, .5, 1.1), (.5, .56, -1.02), (.5, .62, .5), (.5, .66, -.98)], graphite, .02)
# Cab over the front axle: one folded shell with a wide windscreen.
slab([(.56, .5, 1.12), (.62, .56, 1.0), (.68, .62, .42), (.66, .54, .3), (.6, .78, 1.02), (.66, .82, .4), (.5, 1.16, .66), (.54, 1.18, .3)], hull_, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.53, .82, 1.0), (.45, 1.12, .7), (.53, .83, 1.02), (.45, 1.13, .72))], visor, .004)
# Flat bed with a coaming, cut away over the rear wheels.
slab([(.68, .62, .3), (.7, .62, -.98), (.66, .76, .26), (.68, .78, -.96), (.6, .56, -1.06)], hull_, .018)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.662, .84, .92), (.545, 1.12, .66), (.685, .86, .5), (.56, 1.13, .44), (.675, .845, .92), (.558, 1.125, .66), (.698, .865, .5), (.573, 1.135, .44))], visor, .003)
    for z, w in ((.78, .33), (-.41, .6)):
        solid([(s * x, y, z + d) for x, y, d in ((.5, .54, -w), (.5, .54, w), (.5, .64, -w * .7), (.5, .64, w * .7), (.76, .5, -w), (.76, .5, w), (.76, .6, -w * .7), (.76, .6, w * .7))], cobalt if z > 0 else grey, .012)
        box(s * .768, .55, z, .012, .02, w * 1.1, glow)
    solid([(s * a, y, z) for a in (.6, .7) for y, z in ((.34, .4), (.34, .16), (.6, .44), (.6, .12))], graphite, .012)
    lightbar(s * .4, .66, 1.09, .2, yaw=s * .3)
    lightbar(s * .46, .68, -1.055, .18, yaw=math.pi, mat=hot)
    box(s * .7, .98, .84, .06, .09, .03, graphite, .008)
    # Spare canisters strapped along the bed.
    cyl((s * .6, .84, -.86), (s * .6, .84, .1), .075, grey, n=12, bevel=.01)
    for z in (-.7, -.08):
        cyl((s * .6, .84, z), (s * .6, .84, z + .04), .083, graphite, n=12)
    cyl((s * .6, .84, .1), (s * .6, .84, .16), .075, amber, .03, n=12)
box(0, .46, 1.13, .7, .13, .06, graphite, .012)
for i in range(5):
    box(-.24 + i * .12, .46, 1.165, .05, .09, .02, grey)
solid([(s * a, y, z) for s in both for a, y, z in ((.16, .6, 1.115), (.15, .77, 1.045), (.16, .6, 1.13), (.15, .775, 1.06))], cobalt, .003)
panels([(0, 1.185, .46, .5, .2, 0, 0, 0)])
vent(0, .8, -.86, .6, .16, 3)
aerial(0, -.44, 1.17, .36, .7)
cyl((0, .76, -.36), (0, .88, -.36), .42, graphite, .38, n=22)

bone('turret', (0, .86, -.36))
slab([(.22, .88, .02), (.36, .88, -.14), (.34, .88, -.74), (.2, 1.14, -.1), (.26, 1.16, -.3), (.24, 1.16, -.66)], hull_, .018)
solid([(s * a, y, z) for s in both for a, y, z in ((.15, .93, .012), (.13, 1.09, -.07), (.15, .935, .03), (.13, 1.1, -.052))], visor, .004)
for s in both:
    wire([(s * .365, .9, -.16), (s * .345, .9, -.72)], .01, glow, 4)
    solid([(s * (x + d), y, z) for d in (0, .07) for x, y, z in ((.2, 1.08, -.6), (.2, 1.08, -.2), (.21, 1.5, -.5), (.21, 1.5, -.3))], graphite, .012)
# Radar plate that never stops turning, small enough to pass a gate.
bone('dish', (0, 1.2, -.62), 'turret')
cyl((0, 1.14, -.62), (0, 1.62, -.62), .035, graphite, .03, n=10)
solid([(s * a, y, z) for s in both for a, y, z in ((.24, 1.62, -.56), (.2, 1.86, -.6), (.24, 1.62, -.62), (.2, 1.86, -.64))], hull_, .01)
solid([(s * a, y, z) for s in both for a, y, z in ((.2, 1.65, -.555), (.17, 1.83, -.587), (.2, 1.65, -.54), (.17, 1.83, -.572))], visor, .003)
for i in range(3):
    box(0, 1.69 + i * .05, -.545 - i * .009, .32, .01, .012, glow, pitch=.17)
bone('gun', (0, 1.48, -.4), 'turret')
cyl((-.3, 1.48, -.4), (.3, 1.48, -.4), .045, graphite, n=10)
n = 0
for s in both:
    bone('gun')
    # Launch block with two cells, one over the other.
    solid([(s * .39 + q * a, y, z) for q in both for a, y, z in ((.11, 1.25, -.8), (.135, 1.34, -.82), (.135, 1.64, -.82), (.1, 1.72, -.8), (.11, 1.25, .16), (.135, 1.34, .18), (.135, 1.64, .18), (.1, 1.72, .16))], hull_, .014)
    solid([(s * (.39 + d), y, z) for d in (.132, .146) for y, z in ((1.38, -.7), (1.38, -.1), (1.58, -.62), (1.58, -.02))], cobalt, .004)
    box(s * .39, 1.485, .178, .2, .4, .02, graphite, .006)
    box(s * .39, 1.485, -.828, .2, .36, .03, carbon, .006)
    wire([(s * .53, 1.33, -.78), (s * .53, 1.33, .15)], .01, glow, 4)
    for r in both:
        x, y = s * .39, 1.485 + r * .098
        cyl((x, y, .18), (x, y, .196), .08, cobalt if r > 0 else grey, n=16)
        cyl((x, y, .194), (x, y, .2), .064, hole, n=16)
        bone(f'round{n}', (x, y, .1), 'gun')
        cyl((x, y, -.1), (x, y, .24), .05, hull_, n=12)
        cyl((x, y, .24), (x, y, .42), .05, amber if r > 0 else blue, .01, n=12)
        bone('gun')
        n += 1
finish('ld-artemis')
