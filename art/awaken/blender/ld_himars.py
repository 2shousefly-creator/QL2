"""HIMARS: a light six-wheeled truck with a square armoured cab, an open
frame behind it and a box of six guided rockets on a turntable."""
from ld_fleet import *

podblack = material('podblack', 0x1d242c, .5, wear=.35, bare=0x7f8a92, dust=.12, grime=.3, edge=.009, plates=(.3, .009))
patch_ = material('tubewhite', 0xeaf0f4, .45, wear=.25, bare=0x8f989d, dust=.08, grime=.2, edge=.008)
wheels(.58, .29, [1.14, -.5, -1.12], .29, offroad(.21), steer=1)
bone('body')
# Ladder frame with tanks, bottles and drive shaft in plain sight.
for s in both:
    box(s * .24, .46, -.12, .08, .14, 3.1, graphite, .01)
    cyl((s * .46, .42, .34), (s * .46, .42, -.06), .13, steel, n=16, bevel=.02)
    for z in (.26, .02):
        cyl((s * .46, .42, z), (s * .46, .42, z + .03), .137, cobalt, n=16)
    for z in (1.14, -.5, -1.12):
        cyl((s * .1, .29, z), (s * .5, .29, z), .05, graphite, n=9)
    # Mudguards.
    solid([(s * x, y, z) for x in (.42, .72) for y, z in ((.62, -.16), (.68, -.24), (.68, -1.38), (.6, -1.5), (.6, -.16), (.65, -.24), (.65, -1.38), (.57, -1.5))], grey, .008)
    lightbar(s * .5, .52, -1.72, .14, yaw=math.pi, mat=hot)
cyl((0, .4, 1.0), (0, .36, -.4), .035, steel, n=8)
box(0, .47, -1.68, .9, .12, .06, graphite, .012)
# Cab: square nose, flat plates, two flat panes.
slab([(.62, .5, 1.62), (.64, .5, .64), (.66, .7, 1.7), (.66, .7, .62), (.66, .98, 1.66), (.66, .98, .62), (.58, 1.42, 1.3), (.6, 1.46, .64), (.57, 1.46, 1.24)], hull_, .02)
slab([(.6, .38, 1.66), (.64, .42, 1.6), (.6, .56, 1.78), (.64, .56, 1.66), (.6, .38, 1.5), (.64, .54, 1.46)], graphite, .016)
box(0, .82, 1.7, .74, .24, .03, carbon, .01, pitch=-.03)
for i in range(6):
    box(0, .73 + i * .036, 1.72, .68, .016, .02, grey)
emblem(0, .655, 1.735, .07, pitch=1.57)
for s in both:
    lamps(.5, .62, 1.725, s, .1, .034)
    solid([(s * a, y, z) for a, y, z in ((.03, 1.03, 1.632), (.56, 1.03, 1.632), (.03, 1.38, 1.345), (.51, 1.38, 1.345), (.03, 1.04, 1.65), (.56, 1.04, 1.65), (.03, 1.39, 1.362), (.51, 1.39, 1.362))], visor, .004)
    # Door with its armoured window, step and blue sash.
    solid([(s * a, y, z) for a in (.655, .685) for y, z in ((.56, 1.36), (.56, .74), (.98, 1.36), (.98, .74))], grey, .01)
    solid([(s * a, y, z) for a, y, z in ((.652, 1.03, 1.36), (.652, 1.03, .76), (.602, 1.34, 1.2), (.602, 1.34, .76), (.67, 1.035, 1.36), (.67, 1.035, .76), (.62, 1.345, 1.2), (.62, 1.345, .76))], visor, .004)
    solid([(s * a, y, z) for a in (.684, .694) for y, z in ((.7, 1.36), (.7, .74), (.77, 1.36), (.77, .74))], cobalt, .002)
    box(s * .69, .9, .84, .016, .03, .1, graphite)
    box(s * .6, .42, 1.05, .16, .03, .4, graphite, .008)
    mirror_(.78, 1.06, 1.5, s)
# Roof: hatch, light strip, air unit.
hatch(-.24, 1.46, .94, .13)
box(.22, 1.5, .9, .36, .08, .36, grey, .014)
vent(.22, 1.545, .9, .3, .3, 5)
for i in range(4):
    box(-.24 + i * .16, 1.49, 1.24, .06, .03, .03, amber, .004)
# Behind the cab: spare wheel, generator, pump and hoses on the open frame.
turned(-.3, .82, .42, [(-.09, .13), (-.1, .2), (-.1, .26), (-.08, .285), (.08, .285), (.1, .26), (.1, .2), (.09, .13)], tyre, 20)
turned(-.3, .82, .42, [(-.06, .004), (-.06, .15), (.06, .15), (.06, .004)], rim, 14)
box(.28, .74, .4, .4, .4, .28, hull_, .016)
vent(.28, .75, .55, .3, .28, 5, pitch=1.57)
box(.28, .955, .4, .3, .02, .2, cobalt, .004)
for q in (-.1, 0, .1):
    wire([(q, .6, .5), (q * .8, .74, .1), (q, .62, -.3)], .016, carbon, 5)
aerial(0, .5, 1.45, .7, .9)
aerial(1, -.5, 1.45, .7, .7)
cyl((0, .53, -.8), (0, .66, -.8), .4, graphite, n=26)
# Jacks at the tail.
for i, s in enumerate((1, -1)):
    bone(f'jack{i}', (s * .36, .5, -1.6), 'body')
    cyl((s * .36, .56, -1.6), (s * .36, .24, -1.6), .035, steel, n=9)
    cyl((s * .36, .24, -1.6), (s * .36, .21, -1.6), .09, graphite, n=12)

# Launcher: cradle on the turntable, a square pod with six cells.
bone('turret', (0, .66, -.8))
cyl((0, .64, -.8), (0, .72, -.8), .37, steel, n=26)
box(0, .75, -.84, .7, .08, .8, graphite, .014)
for s in both:
    solid([(s * a, y, z) for a in (.38, .46) for y, z in ((.72, -1.24), (.72, -.62), (1.0, -1.3), (1.0, -1.16))], hull_, .014)
    cyl((s * .3, .78, -.5), (s * .3, .94, -.62), .04, steel, n=10)
bone('gun', (0, .96, -1.22), 'turret')
box(0, .85, -.6, .68, .06, 1.44, graphite, .012)
cyl((-.48, .96, -1.22), (.48, .96, -1.22), .06, steel, n=14)
# A black box of rockets between yellow bands, against the white of the truck.
solid([(q * a, y, z) for q in both for a, y in ((.45, .9), (.45, 1.42)) for z in (-1.4, .2)], podblack, .02)
for z in (-1.3, -.88, -.32, .1):
    solid([(q * a, y, z + d) for q in both for a, y in ((.472, .88), (.472, 1.44)) for d in ((-.075, .075) if abs(z + .6) > .5 else (-.03, .03))], stripe if abs(z + .6) > .5 else grey, .01)
for s in both:
    solid([(s * a, y, z) for a in (.45, .46) for y, z in ((1.02, -.82), (1.02, -.38), (1.3, -.82), (1.3, -.38))], cobalt, .002)
    box(s * .462, 1.16, -1.1, .014, .02, .3, glow)
    box(s * .3, 1.45, -.6, .05, .04, 1.3, graphite, .006)
emblem(0, 1.432, -.6, .17)
for z, d in ((.2, 1), (-1.4, -1)):
    box(0, 1.16, z + d * .008, .82, .47, .016, graphite, .006)
n = 0
for y in (1.28, 1.04):
    for x in (.27, 0, -.27):
        for z, d in ((.216, 1), (-1.416, -1)):
            cyl((x, y, z), (x, y, z + d * .012), .112, patch_, n=18)
            cyl((x, y, z + d * .011), (x, y, z + d * .016), .09, cobalt if d > 0 else hole, n=18)
        cyl((x, y, .231), (x, y, .235), .03, glow, n=10)
        n += 1
for i, (x, y) in enumerate(((.27, 1.28), (-.27, 1.28), (0, 1.28), (.27, 1.04), (-.27, 1.04), (0, 1.04))):
    mark(0, i, x, y, .25)
finish('ld-himars', scale=1.37)
