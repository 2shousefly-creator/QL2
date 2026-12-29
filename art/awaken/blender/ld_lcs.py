"""Independence class: three hulls under one arrowhead of a deck. A long
sharp main hull, a slim outrigger on each side, a very wide flight deck astern
and a faceted island in the middle."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

silver = material('silver', 0xaab6c1, .4, wear=.2, bare=0xd5dde2, dust=0, grime=.35, edge=.008, noise_scale=6, plates=(.5, .008))
keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x4e5a66, .7, wear=.25, dust=0, grime=.4, noise_scale=6, plates=(.42, .012))
bone('body')
# Main hull: a blade that cuts the water far ahead of everything else.
solid([(s * a, y, z) for s in both for a, y, z in ((.012, .84, 2.72), (.012, .3, 2.95), (.12, .3, 2.2), (.3, .3, 1.0), (.36, .3, -.6), (.34, .3, -2.2), (.13, .84, 2.1), (.42, .8, 1.0), (.46, .78, -2.2))], silver, .01)
solid([(s * a, y, z) for s in both for a, y, z in ((.012, .3, 2.95), (.12, .3, 2.2), (.3, .3, 1.0), (.36, .3, -.6), (.34, .3, -2.2), (.012, -.06, 2.86), (.1, -.26, 1.2), (.14, -.32, -.4), (.14, -.24, -2.15))], keel, .01)
solid([(s * a, y, z) for s in both for a, y, z in ((.016, .2, 2.955), (.13, .2, 2.2), (.31, .2, 1.0), (.372, .2, -.6), (.352, .2, -2.21), (.016, .3, 2.975), (.13, .3, 2.2), (.312, .3, 1.0), (.374, .3, -.6), (.354, .3, -2.21))], graphite)
O = 1.18
for s in both:
    # Slim outriggers under the wide deck.
    solid([(s * (O + q * a), y, z) for q in both for a, y, z in ((.012, .42, .72), (.1, .42, -.1), (.13, .42, -2.24), (.012, .2, .86), (.1, .2, -.1), (.12, .2, -2.24))], silver, .008)
    solid([(s * (O + q * a), y, z) for q in both for a, y, z in ((.012, .2, .86), (.1, .2, -.1), (.12, .2, -2.24), (.012, -.08, .6), (.04, -.16, -.5), (.05, -.12, -2.1))], keel, .006)
    # Tunnel roof that joins the hulls.
    solid([(s * x, y, z) for x, y, z in ((.3, .5, .9), (.3, .74, 1.1), (1.06, .42, -.1), (1.3, .5, -.1), (1.3, .74, -.0), (1.08, .74, .2), (.3, .44, -2.24), (.3, .8, -2.24), (1.06, .42, -2.24), (1.32, .5, -2.24), (1.32, .8, -2.24))], silver, .012)
    # Sides above it lean in; a blue line runs along the knuckle.
    wire([(s * x, y, z) for x, y, z in ((.05, .62, 2.76), (.26, .62, 1.72), (.41, .6, 1.06), (1.07, .63, .24), (1.33, .63, -.02), (1.345, .65, -2.22))], .015, glow, 4)
    solid([(s * (1.315 + o), y, z) for o in (0, .02) for y, z in ((.54, -.4), (.54, -1.5), (.72, -.4), (.72, -1.5))], cobalt, .003)
    number(lambda a, b, h: (s * (.345 + h + b * .2), .56 + b, 1.36 - s * a * .98), '4', .2, cobalt)
    # Mission bay doors and flush panels.
    for z in (-1.72, -2.0):
        solid([(s * (1.315 + o), y, z + d) for o in (0, .016) for y in (.55, .74) for d in (-.1, .1)], grey, .003)
    # Water jets instead of screws.
    bone('prop0' if s > 0 else 'prop1', (s * .18, .06, -2.3), 'body')
    cyl((s * .18, .06, -2.16), (s * .18, .06, -2.3), .1, graphite, .11, n=16)
    cyl((s * .18, .06, -2.298), (s * .18, .06, -2.302), .085, hole, n=14)
    for q in range(4):
        with placed(s * .18, .06, -2.305, roll=q * math.pi / 2):
            box(0, .045, 0, .022, .07, .008, steel)
    bone('body')
# Deck in one sheet: knife bow, wide shoulders, square stern.
slab([(.012, .855, 2.7), (.13, .845, 2.1), (.4, .815, 1.05), (1.05, .8, .24), (1.3, .8, .0), (1.3, .82, -2.22), (.012, .83, 2.7), (.13, .81, 2.1), (.4, .78, 1.05), (1.05, .74, .24), (1.3, .74, .0), (1.3, .76, -2.22)], deckm)
for s in both:
    rail([(s * 1.28, .82, -2.2), (s * 1.28, .82, -1.3)], .1, steel, .008)
    rail([(s * .37, .83, 1.2), (s * .12, .86, 2.08)], .09, steel, .007)
    lightbar(s * .1, .87, 1.92, .1, yaw=s * .2)
rail([(1.28, .82, -2.2), (0, .82, -2.2), (-1.28, .82, -2.2)], .1, steel, .008)
# Flight deck: a ring, a second spot and dashed centre lines.
pad_deck(-1.62, .832, .5, hull_, glow)
for z in (-.98, -2.14):
    box(0, .834, z, .8, .008, .03, hull_)
for x in (-.86, .86):
    for i in range(5):
        box(x, .834, -1.14 - i * .22, .03, .008, .12, hazard)
# Island: broad base, hangar behind, a bridge whose glass leans forward.
slab([(.52, .8, .62), (.86, .8, .14), (.9, .8, -.86), (.4, 1.18, .44), (.7, 1.22, .04), (.74, 1.24, -.84)], silver, .02)
slab([(.34, 1.18, .4), (.52, 1.2, .16), (.54, 1.2, -.5), (.3, 1.44, .36), (.44, 1.46, .1), (.46, 1.46, -.46)], silver, .016)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.02, 1.25, .4), (.33, 1.25, .392), (.02, 1.38, .385), (.31, 1.38, .377), (.02, 1.25, .42), (.34, 1.25, .412), (.02, 1.38, .405), (.32, 1.38, .397))], visor, .003)
    solid([(s * a, y, z) for a, y, z in ((.35, 1.25, .378), (.51, 1.25, .165), (.325, 1.38, .362), (.47, 1.38, .135), (.365, 1.25, .392), (.525, 1.25, .175), (.34, 1.38, .377), (.485, 1.38, .145))], visor, .003)
    # Cobalt flank and radiators.
    solid([(s * a, y, z) for a, y, z in ((.865, .87, -.0), (.885, .87, -.7), (.74, 1.14, -.02), (.765, 1.14, -.7), (.88, .87, .0), (.9, .87, -.7), (.755, 1.145, -.02), (.78, 1.145, -.7))], cobalt, .003)
    vent(s * .6, 1.235, -.3, .22, .5, 6)
    solid([(s * a, y, z) for a, y, z in ((.38, 1.22, -.52), (.6, 1.22, -.5), (.4, 1.42, -.6), (.54, 1.42, -.58), (.38, 1.22, -.82), (.6, 1.22, -.8), (.4, 1.36, -.82), (.54, 1.36, -.8))], graphite, .01)
    cyl((s * .47, 1.38, -.7), (s * .47, 1.44, -.72), .05, carbon, n=12)
    cyl((s * .47, 1.439, -.72), (s * .47, 1.443, -.72), .036, hot, n=10)
    ball(s * .4, 1.52, -.3, .08, .08, .08, hull_, 14, 8)
    aerial(0 if s > 0 else 1, s * .44, 1.46, -.42, .6)
# Hangar doors look over the flight deck.
box(0, 1.0, -.87, 1.3, .34, .02, graphite, .004)
for s in both:
    box(s * .33, 1.0, -.885, .58, .3, .02, silver, .006)
    for i in range(4):
        box(s * .33, .89 + i * .075, -.897, .56, .01, .008, graphite)
box(0, 1.2, -.86, 1.2, .024, .02, glow)
emblem(0, 1.462, -.1, .14)
# Sloping mast with a flat rotating array.
slab([(.13, 1.44, .06), (.15, 1.44, -.26), (.06, 1.94, -.06), (.07, 1.94, -.2)], silver, .012)
for y, w in ((1.66, .52), (1.82, .34)):
    box(0, y, -.12, w, .025, .05, graphite, .005)
    for s in both:
        cyl((s * w * .46, y, -.12), (s * w * .46, y + .08, -.12), .014, steel, n=6)
for s in both:
    box(s * .1, 1.74, -.02, .03, .1, .012, glow, .002, pitch=-.2)
bone('dish', (0, 1.97, -.13), 'body')
cyl((0, 1.92, -.13), (0, 1.99, -.13), .045, steel, n=10)
slab([(.24, 1.99, -.09), (.24, 2.12, -.1), (.2, 1.98, -.17), (.2, 2.1, -.17)], hull_, .008)
box(0, 2.055, -.088, .42, .08, .012, cobalt, .002)
bone('body')
# Torpedo tubes on either side behind the island, looking ahead and a little
# outboard so that they clear the hull.
for i, s in enumerate((1, -1)):
    o = Vector((s * .4, 0, .917))
    for j in range(2):
        a = Vector((s * (.86 + j * .12), .88, -1.34 - j * .05))
        b = a + o * .56
        cyl(tuple(a), tuple(b), .05, hull_, n=12)
        cyl(tuple(a - o * .03), tuple(a), .035, graphite, .05, n=12)
        for t in (.12, .4):
            cyl(tuple(a + o * t), tuple(a + o * (t + .025)), .055, graphite, n=12)
        cyl(tuple(b - o * .02), tuple(b + o * .01), .056, cobalt, n=12)
        cyl(tuple(b + o * .009), tuple(b + o * .012), .04, hole, n=10)
        mark(1, 2 * j + i, *(b + o * .02), aim=o)
    with placed(s * 1.03, .835, -1.1, yaw=s * .41):
        box(0, 0, 0, .27, .05, .1, graphite, .006)
# Missile launcher on the hangar roof.
box(0, 1.32, -.66, .42, .1, .26, graphite, .012)
for i in range(4):
    cyl((-.15 + i * .1, 1.38, -.78), (-.15 + i * .1, 1.41, -.56), .042, hull_, n=10)
    cyl((-.15 + i * .1, 1.411, -.561), (-.15 + i * .1, 1.412, -.555), .032, hole, n=10)
# 57 mm gun in a house of flat facets.
bone('turret', (0, .84, 1.5))
cyl((0, .8, 1.5), (0, .87, 1.5), .23, graphite, n=22)
slab([(.09, .87, 1.76), (.2, .87, 1.56), (.18, .87, 1.28), (.05, 1.02, 1.68), (.13, 1.1, 1.48), (.12, 1.08, 1.32), (.215, .95, 1.48)], silver, .012)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.205, .93, 1.5), (.195, .93, 1.36), (.16, 1.04, 1.48), (.155, 1.04, 1.36), (.216, .93, 1.5), (.206, .93, 1.36), (.171, 1.04, 1.48), (.166, 1.04, 1.36))], cobalt, .002)
box(0, 1.1, 1.4, .1, .014, .1, cobalt, .003)
bone('gun', (0, .97, 1.62), 'turret')
box(0, .97, 1.64, .09, .1, .12, graphite, .014)
bone('barrel0', (0, .97, 1.68), 'gun', k=.1)
cyl((0, .97, 1.66), (0, .97, 1.82), .04, hull_, .03, n=12)
cyl((0, .97, 1.8), (0, .97, 2.12), .021, graphite, .019, n=12)
cyl((0, .97, 2.08), (0, .97, 2.15), .029, graphite, n=12)
cyl((0, .97, 2.149), (0, .97, 2.152), .015, hole, n=10)
mark(0, 0, 0, .97, 2.17)
finish('ld-lcs', scale=1.0)
