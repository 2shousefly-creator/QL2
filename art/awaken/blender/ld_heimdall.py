"""Heimdall, the armoured scout car: four big wheels and a remote station."""
from ld_fleet import *

wheels(.64, .27, [.62, -.6], .27, airless(.2, 10), steer=1)
bone('body')
slab([(.42, .3, .72), (.46, .3, -.78), (.46, .5, .95), (.48, .56, -.96), (.4, .7, .5), (.42, .74, -.9)], graphite, .02)
# Bonnet, cabin wedge and tail of one folded shell.
slab([(.62, .6, .9), (.4, .5, 1.02), (.6, .82, .42), (.4, .74, .92), (.74, .66, .2), (.76, .66, -.2), (.7, .64, -.94), (.6, .86, -.96)], hull_, .02)
slab([(.62, .8, .42), (.64, .84, -.62), (.44, 1.26, .0), (.46, 1.29, -.5), (.56, .96, -.8), (.36, 1.24, .06)], hull_, .016)
solid([(s * a, y, z) for s in both for a, y, z in ((.54, .86, .37), (.4, 1.19, .08), (.54, .87, .39), (.4, 1.2, .1))], visor, .004)
for s in both:
    # Fenders over each wheel.
    for z in (.62, -.6):
        solid([(s * x, y, z + d) for x, y, d in ((.5, .6, -.36), (.5, .6, .36), (.5, .68, -.2), (.5, .68, .2), (.8, .57, -.34), (.8, .57, .34), (.8, .64, -.2), (.8, .64, .2), (.8, .5, .38), (.8, .5, -.38), (.5, .5, .38), (.5, .5, -.38))], grey if z > 0 else hull_, .012)
        box(s * .812, .6, z, .012, .02, .34, glow)
    solid([(s * a, y, z) for a, y, z in ((.625, .9, .27), (.48, 1.2, .0), (.648, .9, -.12), (.5, 1.22, -.1), (.64, .905, .27), (.495, 1.205, .0), (.663, .905, -.12), (.515, 1.225, -.1))], visor, .003)
    solid([(s * a, y, z) for a, y, z in ((.65, .9, -.18), (.505, 1.22, -.16), (.652, .9, -.52), (.51, 1.24, -.46), (.665, .905, -.18), (.52, 1.225, -.16), (.667, .905, -.52), (.525, 1.245, -.46))], visor, .003)
    solid([(s * a, y, z) for a in (.72, .775) for y, z in ((.38, .2), (.38, -.18), (.62, .24), (.62, -.24))], cobalt, .01)
    box(s * .7, .74, .0, .04, .02, .12, graphite)
    lightbar(s * .4, .66, .985, .2, yaw=s * .3)
    lightbar(s * .46, .76, -.97, .18, yaw=math.pi, mat=hot)
    box(s * .7, .98, .28, .07, .09, .03, graphite, .008)
box(0, .5, 1.0, .5, .12, .05, graphite, .01)
for i in range(5):
    box(-.2 + i * .1, .5, 1.03, .04, .08, .02, grey)
solid([(s * a, y, z) for s in both for a, y, z in ((.2, .83, .5), (.14, .775, .88), (.2, .84, .5), (.14, .788, .88))], cobalt, .003)
box(0, .56, -.99, .8, .16, .04, grey, .012)
turned(0, 0, 0, [(0, .001), (0, .002)], graphite, 4)
vent(0, .99, -.78, .7, .18, 3, pitch=-.6)
emblem(0, 1.284, -.38, .001)
panels([(0, 1.29, -.34, .5, .2, 0, .03, 0)])
aerial(0, -.4, 1.24, -.5, .75)
aerial(1, .4, 1.24, -.5, .55)
cyl((0, 1.26, -.12), (0, 1.33, -.12), .2, graphite, n=18)

bone('turret', (0, 1.33, -.12))
slab([(.12, 1.32, .12), (.16, 1.32, -.3), (.1, 1.52, .04), (.12, 1.54, -.26), (.14, 1.42, .16)], hull_, .012)
box(0, 1.55, -.14, .12, .02, .16, cobalt, .004)
bone('screen', (0, 1.56, -.14), 'turret')
cyl((0, 1.55, -.14), (0, 1.62, -.14), .05, graphite, n=12)
surface([[(k * math.sin(TAU * i / 18), 1.62 + d, -.14 + k * math.cos(TAU * i / 18)) for i in range(18)] for k, d in ((.13, 0), (.17, 0), (.17, .035), (.13, .035), (.13, 0))], hull_, caps=False)
for i in range(3):
    a = TAU * i / 3
    box(.1 * math.sin(a), 1.63, -.14 + .1 * math.cos(a), .03, .02, .12, graphite, yaw=a)
    box(.17 * math.sin(a), 1.638, -.14 + .17 * math.cos(a), .08, .05, .04, glow, yaw=a)
bone('gun', (0, 1.46, .02), 'turret')
box(0, 1.46, .02, .7, .06, .08, graphite, .01)
for i, s in enumerate(both):
    bone('gun')
    # Rotary pulse guns on either side of the head.
    solid([(s * .3 + q * a, y, z) for q in both for a, y, z in ((.075, 1.38, -.26), (.075, 1.38, .24), (.05, 1.56, -.24), (.05, 1.54, .2), (.085, 1.46, .0))], hull_, .012)
    solid([(s * (.3 + d), y, z) for d in (.078, .09) for y, z in ((1.42, -.16), (1.42, .12), (1.5, -.14), (1.5, .08))], cobalt, .003)
    bone(f'barrel{i}', (s * .3, 1.46, .24), 'gun', k=.08)
    for q in range(3):
        a = TAU * q / 3
        cyl((s * .3 + .032 * math.cos(a), 1.46 + .032 * math.sin(a), .2), (s * .3 + .032 * math.cos(a), 1.46 + .032 * math.sin(a), 1.0), .014, graphite, n=7)
    for z in (.3, .62, .94):
        cyl((s * .3, 1.46, z), (s * .3, 1.46, z + .03), .056, steel if z != .62 else blue, n=12)
finish('ld-heimdall', scale=.86)
