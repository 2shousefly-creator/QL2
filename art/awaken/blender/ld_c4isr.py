"""C4ISR command truck: a six-wheeled carrier with an armoured cab, a closed
module, a flat radar that stands up on its roof and a scout drone that hovers
above its own small landing pad."""
from ld_fleet import *

dome_ = material('radome', 0xf4f7fa, .5, dust=.05, grime=.15, edge=.01, noise_scale=6)
wheels(.6, .3, [1.3, -.6, -1.26], .3, offroad(.22), steer=1)
bone('body')
for s in both:
    box(s * .24, .48, -.15, .08, .16, 3.4, graphite, .01)
    for z in (1.3, -.6, -1.26):
        cyl((s * .1, .3, z), (s * .5, .3, z), .05, graphite, n=9)
    cyl((s * .5, .42, .42), (s * .5, .42, -.08), .13, steel, n=16, bevel=.02)
    lightbar(s * .54, .5, -1.9, .14, yaw=math.pi, mat=hot)
    for z0, z1 in ((.0, -1.84),):
        solid([(s * x, y, z) for x in (.44, .75) for y, z in ((.66, -.22), (.72, -.3), (.72, -1.56), (.64, -1.68), (.63, -.22), (.69, -.3), (.69, -1.56), (.61, -1.68))], grey, .008)
box(0, .5, -1.87, 1.0, .12, .06, graphite, .012)
# Cab over the engine.
slab([(.64, .52, 1.8), (.66, .52, .8), (.68, .74, 1.88), (.68, .74, .78), (.68, 1.04, 1.84), (.68, 1.04, .78), (.6, 1.5, 1.52), (.62, 1.54, .8), (.59, 1.54, 1.46)], hull_, .02)
slab([(.62, .4, 1.86), (.66, .44, 1.8), (.62, .6, 1.97), (.66, .6, 1.84), (.62, .4, 1.66), (.66, .56, 1.6)], graphite, .016)
box(0, .86, 1.875, .7, .22, .03, carbon, .01, pitch=-.03)
for i in range(5):
    box(0, .78 + i * .04, 1.895, .64, .018, .02, grey)
box(0, .99, 1.868, .9, .02, .02, glow)
for s in both:
    lamps(.52, .68, 1.91, s, .1, .036)
    solid([(s * a, y, z) for a, y, z in ((.03, 1.09, 1.812), (.58, 1.09, 1.812), (.03, 1.45, 1.57), (.53, 1.45, 1.57), (.03, 1.1, 1.83), (.58, 1.1, 1.83), (.03, 1.46, 1.587), (.53, 1.46, 1.587))], visor, .004)
    solid([(s * a, y, z) for a in (.675, .705) for y, z in ((.58, 1.54), (.58, .9), (1.04, 1.54), (1.04, .9))], grey, .01)
    solid([(s * a, y, z) for a, y, z in ((.672, 1.09, 1.54), (.672, 1.09, .92), (.622, 1.42, 1.4), (.622, 1.42, .92), (.69, 1.095, 1.54), (.69, 1.095, .92), (.64, 1.425, 1.4), (.64, 1.425, .92))], visor, .004)
    solid([(s * a, y, z) for a in (.704, .714) for y, z in ((.74, 1.54), (.74, .9), (.81, 1.54), (.81, .9))], cobalt, .002)
    mirror_(.8, 1.12, 1.7, s)
    box(s * .62, .44, 1.2, .16, .03, .4, graphite, .008)
hatch(.26, 1.54, 1.12, .13)
vent(-.26, 1.55, 1.1, .4, .4, 5)
# Generator between cab and module.
box(0, .9, .56, 1.16, .6, .32, grey, .016)
for s in both:
    vent(s * .3, .92, .73, .46, .44, 5, pitch=1.57)
    vent(s * .3, 1.205, .56, .46, .24, 4)
cyl((.5, 1.18, .46), (.5, 1.46, .46), .04, steel, n=10)
# Module: a sealed box with cut corners, light strips and an access door.
slab([(.64, .66, .32), (.64, .66, -1.82), (.72, .74, .34), (.72, .74, -1.84), (.72, 1.44, .34), (.72, 1.44, -1.84), (.64, 1.54, .3), (.64, 1.54, -1.8)], hull_, .022)
for s in both:
    for y in (.86, 1.4):
        box(s * .724, y, -.75, .014, .022, 2.02, blue if y < 1 else glow)
    solid([(s * a, y, z) for a in (.715, .73) for y, z in ((.94, .16), (.94, -.5), (1.32, .16), (1.32, -.5))], cobalt, .004)
    for i in range(3):
        box(s * .728, 1.13, -.72 - i * .3, .02, .34, .24, grey, .008)
        box(s * .74, 1.2, -.72 - i * .3, .008, .06, .16, visor, .002)
    with placed(s * .732, 1.13, -.17, roll=-s * math.pi / 2):
        emblem(0, .002, 0, .15)
    for i in range(4):
        cyl((s * .72, .79, .1 - i * .07), (s * .74, .79, .1 - i * .07), .013, (glow, glow, blue, amber)[i], n=8)
box(0, 1.1, -1.85, .7, .66, .03, grey, .014)
box(0, 1.12, -1.87, .5, .54, .02, hull_, .01)
box(.18, 1.12, -1.885, .03, .12, .02, graphite)
box(0, .64, -1.9, .5, .03, .12, graphite, .006)
for i, (x, z, h) in enumerate(((.62, -1.7, 1.1), (-.62, -1.7, 1.1), (.62, .2, .8))):
    aerial(i, x, 1.5, z, h)
# White radome over the generator, the landmark of the type from any side.
cyl((0, 1.2, .54), (0, 1.5, .54), .2, grey, .26, n=22, bevel=.02)
cyl((0, 1.5, .54), (0, 1.55, .54), .385, cobalt, n=30, bevel=.01)
ball(0, 1.83, .54, .4, .4, .4, dome_, 30, 16)
for q in (0, math.pi / 3, -math.pi / 3):
    wire([(.403 * math.sin(a) * math.cos(q), 1.83 + .403 * math.cos(a), .54 + .403 * math.sin(a) * math.sin(q)) for a in (math.pi * (i / 10 - .5) * 1.3 for i in range(11))], .008, grey, 4)
# Landing pad for the drone, ringed with light.
cyl((0, 1.53, -.16), (0, 1.57, -.16), .36, graphite, n=28)
surface([[(r * math.cos(TAU * i / 28), y, -.16 + r * math.sin(TAU * i / 28)) for i in range(28)] for r, y in ((.29, 1.571), (.32, 1.571), (.32, 1.577), (.29, 1.577), (.29, 1.571))], glow, caps=False)
for q in (0, math.pi / 2):
    box(0, 1.573, -.16, .04, .006, .3, hull_, yaw=q)
# Flat array on a mast: folded forward to drive, upright to work.
bone('dish', (0, 1.6, -1.2), 'body')
cyl((0, 1.52, -1.2), (0, 1.64, -1.2), .2, graphite, n=22)
box(0, 1.68, -1.2, .16, .12, .16, graphite, .012)
bone('panel', (0, 1.72, -1.2), 'dish')
cyl((-.34, 1.72, -1.2), (.34, 1.72, -1.2), .035, steel, n=10)
solid([(s * a, y, z) for s in both for a, y, z in ((.68, 1.74, -1.16), (.68, 2.62, -1.16), (.6, 1.74, -1.26), (.6, 2.6, -1.26), (.62, 1.7, -1.16), (.62, 2.66, -1.16))], hull_, .014)
box(0, 2.18, -1.152, 1.22, .82, .016, graphite, .004)
for i in range(7):
    for j in range(5):
        box(-.51 + i * .17, 1.86 + j * .16, -1.142, .14, .13, .008, cobalt, .002)
box(0, 2.64, -1.155, 1.1, .02, .02, glow)
for s in both:
    box(s * .3, 2.15, -1.29, .06, .8, .06, graphite, .008)
# The scout drone: four fans on a cross.
bone('drone', (0, 2.0, -.16), 'body')
slab([(.07, 1.95, .02), (.09, 1.95, -.3), (.05, 2.05, .0), (.06, 2.05, -.28), (.1, 2.0, -.16)], hull_, .012)
box(0, 2.052, -.18, .07, .008, .12, cobalt, .002)
ball(0, 1.92, -.02, .05, .05, .05, graphite, 12, 8)
cyl((0, 1.915, .02), (0, 1.915, .035), .025, glow, n=10)
for i, (sx, sz) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
    bone('drone')
    x, z = sx * .27, -.16 + sz * .27
    wire([(sx * .06, 2.0, -.16 + sz * .06), (x, 2.02, z)], .017, graphite, 6)
    cyl((x, 1.99, z), (x, 2.05, z), .03, graphite, n=10)
    ball(x, 1.985, z, .014, .014, .014, glow if sz > 0 else hot, 8, 5)
    bone(f'spin{i}', (x, 2.06, z), 'drone')
    for q in both:
        solid([(x + q * a, y, z + q * b) for a, b in ((.01, -.012), (.01, .012), (.16, -.018), (.16, .012)) for y in (2.056, 2.062)], graphite)
finish('ld-c4isr', scale=1.0)
