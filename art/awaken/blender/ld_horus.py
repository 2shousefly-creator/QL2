"""Horus, the hunter drone: no cockpit, one eye and four fans that lean."""
from kit import state
state['clean'] = True
from ld_fleet import *

bone('body')
# Manta-shaped centre body.
slab([(.05, -.02, 1.32), (.3, .02, .86), (.12, .2, .74), (.44, .06, .1), (.24, .32, .1), (.4, .06, -.62), (.2, .3, -.66), (.16, .1, -1.06), (.12, .18, -1.02)], hull_, .02)
slab([(.05, -.03, 1.28), (.26, .0, .8), (.38, .04, .08), (.34, .04, -.6), (.14, -.16, .6), (.2, -.2, -.1), (.16, -.14, -.6), (.12, .08, -1.0)], graphite, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.07, .23, .7), (.17, .335, .12), (.03, .06, 1.16), (.07, .245, .7), (.17, .35, .12), (.03, .075, 1.17))], cobalt, .004)
vent(0, .335, -.32, .3, .34, 5)
emblem(0, .348, .0, .001)
for s in both:
    wire([(s * .3, .05, .86), (s * .445, .085, .1), (s * .405, .085, -.62)], .012, glow, 4)
    lens(s * .17, .06, 1.02, .04, glow, yaw=s * .35)
    # Swept tail fins.
    solid([(s * (x + d), y, z) for d in (0, .022) for x, y, z in ((.13, .16, -.66), (.12, .14, -1.06), (.34, .56, -1.14), (.33, .55, -1.36))], hull_, .006)
    solid([(s * (x + d), y, z) for d in (-.006, .028) for x, y, z in ((.255, .4, -.98), (.25, .39, -1.27), (.34, .56, -1.14), (.33, .55, -1.36))], cobalt, .005)
    # Booms to the fans.
    for z, x in ((.62, .92), (-.52, .98)):
        solid([(s * a, y, c) for a, y, c in ((.3, .06, z * .72 - .14), (.3, .06, z * .72 + .14), (.3, .18, z * .72 - .1), (.3, .18, z * .72 + .1), (x - .3, .07, z - .08), (x - .3, .07, z + .08), (x - .3, .15, z - .06), (x - .3, .15, z + .06))], grey, .01)
i = 0
for z, x, r in ((.62, .98, .36), (-.52, 1.02, .4)):
    for s in both:
        c = (s * x, .12, z)
        bone(f'duct{i}', c, 'body', k=.7)
        shroud(c[0], c[1], c[2], r, .17, hull_ if z > 0 else grey, thick=.055)
        for q in range(3):
            a = TAU * q / 3 + .4
            cyl((c[0], .07, c[2]), (c[0] + r * math.sin(a), .07, c[2] + r * math.cos(a)), .016, graphite, n=5)
        cyl((c[0], .02, c[2]), (c[0], .1, c[2]), .07, graphite, .09, n=12)
        solid([(c[0] + s * (r + d), .12 + h, c[2] + q) for d in (.02, .075) for h in (-.05, .06) for q in (-.12, .12)], cobalt, .008)
        fan(f'rotor{i}', c[0], .15, c[2], r * .97, f'duct{i}', 7)
        i += 1
bone('eye', (0, -.18, .74), 'body')
cyl((0, -.12, .74), (0, -.2, .74), .07, graphite, n=12)
ball(0, -.25, .74, .115, .115, .115, hull_, 14, 9)
cyl((0, -.25, .82), (0, -.25, .865), .07, visor, n=14)
cyl((0, -.25, .862), (0, -.25, .87), .028, glow, n=10)
bone('gun', (0, -.12, .05), 'body')
n = 0
for s in both:
    bone('gun')
    # Launcher under each shoulder with a pair of tank killers.
    box(s * .4, .0, .0, .1, .09, .24, graphite, .01)
    solid([(s * .52 + q * a, y, z) for q in both for a, y, z in ((.12, -.2, -.42), (.14, -.12, -.44), (.12, .0, -.4), (.12, -.2, .26), (.14, -.12, .3), (.12, .0, .26))], hull_, .012)
    solid([(s * (.52 + d), y, z) for d in (.13, .146) for y, z in ((-.15, -.34), (-.15, .08), (-.07, -.34), (-.07, .16))], cobalt, .003)
    for q in both:
        x = s * .52 + q * .062
        bone('gun')
        cyl((x, -.11, .27), (x, -.11, .3), .054, graphite, n=12)
        bone(f'round{n}', (x, -.11, .2), 'gun')
        cyl((x, -.11, .1), (x, -.11, .4), .04, grey, n=10)
        cyl((x, -.11, .4), (x, -.11, .56), .04, amber, .008, n=10)
        for k in range(2):
            with placed(x, -.11, .33, roll=math.pi / 4 + k * math.pi / 2):
                box(0, 0, 0, .15, .006, .06, graphite)
        n += 1
bone('gear', (0, -.16, -.1), 'body')
for s in both:
    wire([(s * .22, -.1, .2), (s * .34, -.4, .3), (s * .34, -.42, -.5), (s * .22, -.1, -.4)], .02, graphite, 5)
finish('ld-horus')
