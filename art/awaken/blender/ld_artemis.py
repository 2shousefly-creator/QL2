"""Artemis, the air defence hovercraft: two launch blocks and a flat radar
riding on a cushion of air."""
from ld_fleet import *

bone('body')
# Rubber skirt around an air cushion, bulging between its ribs.
RIM = [(math.copysign(abs(math.cos(a)) ** .62, math.cos(a)) * 1.0, math.copysign(abs(math.sin(a)) ** .62, math.sin(a)) * 1.32) for a in (TAU * i / 40 for i in range(40))]
surface([[(x * k * (1 + .018 * (i % 2)), y, z * k * (1 + .014 * (i % 2)) - .02) for i, (x, z) in enumerate(RIM)] for k, y in ((.86, .05), (1.0, .09), (1.09, .2), (1.08, .34), (.98, .44))], band, caps=False)
surface([[(x * k, y, z * k - .02) for x, z in RIM] for k, y in ((1.02, .4), (1.05, .43), (1.05, .5), (.98, .53))], grey, caps=False)
surface([[(x * k, y, z * k - .02) for x, z in RIM] for k, y in ((1.053, .445), (1.062, .45), (1.062, .475), (1.053, .48))], glow, caps=False)
surface([[(x * k, y, z * k - .02) for x, z in RIM] for k, y in ((1.0, .5), (.97, .56), (.004, .58))], hull_)
# Wheelhouse in front, engine room behind, lift fans on the shoulders.
slab([(.44, .56, 1.16), (.56, .56, .5), (.36, .74, 1.0), (.4, .86, .74), (.44, .86, .48)], hull_, .025)
solid([(s * a, y, z) for s in both for a, y, z in ((.34, .73, 1.015), (.36, .835, .79), (.34, .745, 1.035), (.36, .85, .81))], visor, .004)
slab([(.52, .56, -.5), (.5, .56, -1.14), (.46, .8, -.62), (.44, .8, -1.08)], graphite, .02)
box(0, .57, .3, .5, .02, .2, cobalt, .004)
for s in both:
    cyl((s * .72, .54, .62), (s * .72, .66, .62), .22, hull_, .2, n=18, bevel=.01)
    cyl((s * .72, .655, .62), (s * .72, .665, .62), .165, hole, n=16)
    for q in range(3):
        box(s * .72, .672, .62, .33, .012, .03, steel, yaw=q * math.pi / 3)
    lightbar(s * .4, .62, 1.18, .2, yaw=s * .4)
    cyl((s * .74, .54, -.2), (s * .74, .62, -.2), .1, cobalt, n=14)
    # Two ducted propellers push it along.
    x, y, z, r = s * .52, 1.0, -1.16, .34
    surface([[(x + k * math.cos(TAU * i / 26), y + k * math.sin(TAU * i / 26), z + d) for i in range(26)] for k, d in ((r, .17), (r + .05, .15), (r + .06, -.02), (r + .03, -.17), (r, -.15), (r, .17))], hull_, caps=False)
    surface([[(x + k * math.cos(TAU * i / 26), y + k * math.sin(TAU * i / 26), z + d) for i in range(26)] for k, d in ((r + .056, .07), (r + .068, .06), (r + .068, .03), (r + .056, .02))], glow, caps=False)
    solid([(x + q * a, h, z + d) for q in both for a, h in ((.1, .56), (.05, 1.0)) for d in (-.08, .12)], graphite, .01)
    for q in both:
        solid([(x + q * .12 + a, h, z + d) for a in (-.012, .012) for h in (y - .3, y + .3) for d in (-.17, -.32)], cobalt if q * s > 0 else hull_, .004)
for n, s in enumerate(both):
    bone(f'prop{n}', (s * .52, 1.0, -1.12), 'body')
    cyl((s * .52, 1.0, -1.18), (s * .52, 1.0, -1.02), .07, graphite, .03, n=12)
    for q in range(5):
        with placed(s * .52, 1.0, -1.12, roll=q * TAU / 5):
            box(0, .19, 0, .09, .27, .014, grey, yaw=.45)
bone('body')
cyl((0, .57, -.12), (0, .87, -.12), .5, graphite, .44, n=26)

bone('turret', (0, .86, -.12))
slab([(.34, .88, .5), (.52, .88, .1), (.5, .88, -.56), (.3, 1.2, .3), (.38, 1.24, 0), (.36, 1.24, -.5), (.5, 1.02, .16)], hull_, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.24, .93, .5), (.22, 1.16, .35), (.24, .935, .52), (.22, 1.17, .37))], visor, .004)
for s in both:
    wire([(s * .525, .9, .06), (s * .505, .9, -.54)], .01, glow, 4)
    tubes(s * .42, 1.13, .12, s, 3, .9)
    solid([(s * (x + d), y, z) for d in (0, .1) for x, y, z in ((.3, 1.1, -.36), (.3, 1.1, .02), (.32, 1.72, -.26), (.32, 1.72, -.06))], graphite, .015)
aerial(0, .2, 1.24, -.5, .5, 'turret')
# Phased array that never stops turning.
bone('dish', (0, 1.3, -.3), 'turret')
cyl((0, 1.24, -.3), (0, 1.52, -.3), .07, graphite, .05, n=12)
solid([(s * a, y, z) for s in both for a, y, z in ((.24, 1.54, -.2), (.24, 2.06, -.32), (.2, 1.54, -.4), (.2, 2.02, -.44), (.26, 1.8, -.25))], hull_, .015)
solid([(s * a, y, z) for s in both for a, y, z in ((.2, 1.59, -.198), (.2, 2.0, -.294), (.2, 1.59, -.178), (.2, 2.0, -.276))], visor, .004)
for i in range(5):
    y = 1.64 + i * .08
    box(0, y, -.182 - (y - 1.59) * .236, .36, .012, .012, glow, pitch=.23)
solid([(s * a, y, z) for s in both for a, y, z in ((.12, 1.62, -.4), (.12, 1.92, -.44), (.1, 1.64, -.46), (.1, 1.9, -.49))], cobalt, .006)
bone('gun', (0, 1.72, -.16), 'turret')
cyl((-.5, 1.72, -.16), (.5, 1.72, -.16), .045, graphite, n=10)
n = 0
for s in both:
    bone('gun')
    # Angular launch block with two cells and frangible lids.
    solid([(s * .52 + q * a, y, z) for q in both for a, y, z in ((.2, 1.46, -.6), (.24, 1.62, -.64), (.24, 1.86, -.64), (.17, 1.98, -.6), (.2, 1.46, .42), (.24, 1.62, .46), (.24, 1.86, .46), (.17, 1.98, .42))], hull_, .015)
    solid([(s * (.52 + d), y, z) for d in (.236, .252) for y, z in ((1.64, -.5), (1.64, .1), (1.84, -.4), (1.84, .2))], cobalt, .004)
    box(s * .52, 1.72, .455, .4, .44, .02, graphite, .006)
    box(s * .52, 1.72, -.65, .36, .4, .03, carbon, .006)
    wire([(s * (.52 + .245), 1.6, -.6), (s * (.52 + .245), 1.6, .42)], .01, glow, 4)
    panels([(s * .52, 1.985, -.3, .2, .24, 0, 0, 0)])
    for r in both:
        x, y = s * .52, 1.72 + r * .105
        for a in both:
            solid([(x + a * w, y + p * h, z) for p in both for w, h in ((.155, .05), (.1, .095)) for z in (.45, .476)], cobalt if r > 0 else grey, .004)
        cyl((x, y, .47), (x, y, .482), .082, hole, n=16)
        bone(f'round{n}', (x, y, .3), 'gun')
        cyl((x, y, .1), (x, y, .5), .062, hull_, n=12)
        cyl((x, y, .5), (x, y, .72), .062, amber if r > 0 else blue, .012, n=12)
        bone('gun')
        n += 1
finish('ld-artemis')
