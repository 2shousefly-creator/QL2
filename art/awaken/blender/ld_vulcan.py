"""Vulcan, the flame trooper: a blast suit with fuel on its back."""
from ld_troops import *

skeleton((.02, .035, .24), (-.02, -.055, -.085))
apron = material('apron', 0x7a4a2c, .8, grime=.5, dust=.3, wear=.3, noise_scale=14, reach=.1)
exotorso(accent=hazard, wide=1.16, deep=1.12)
exoarms(accent=hazard, thick=1.18, pad=1.12)
exolegs(accent=hazard, thick=1.14)
hot = material('hotglass', 0xff8d2e, .15, glow=True)
exohelmet(accent=hazard, slit=hot, crest=False)
bone('head')
# Hood and breathing filters.
armour((0, 1.28, 0), (0, 1.54, 0), [(.0, .1, -.02), (.3, .108, -.012), (.75, .104, -.012), (1.02, .07, -.012)], math.pi + .1, TAU - .1, apron, .014, 9, 1.0, 1.1)
for s in both:
    cyl((s * .05, 1.325, .1), (s * .085, 1.31, .14), .026, black, .024, n=10)
    cyl((s * .085, 1.31, .14), (s * .09, 1.308, .146), .019, frame_, n=10)
bone('hips')
solid([(s * a, y, z) for s in both for a, y, z in ((.1, .86, .12), (.095, .56, .135), (.07, .52, .135), (.1, .86, .132), (.095, .56, .15), (.07, .52, .15))], apron, .005)
bone('chest')
for s in both:
    # Fuel bottles with domed ends, straps and a gauge.
    cyl((s * .085, .92, -.2), (s * .085, 1.27, -.2), .075, hazard, n=14, bevel=.02)
    for y in (.98, 1.19):
        cyl((s * .085, y - .012, -.2), (s * .085, y + .012, -.2), .079, black, n=14)
    cyl((s * .085, 1.27, -.2), (s * .085, 1.31, -.2), .024, frame_, n=9)
    wire([(s * .085, 1.31, -.2), (s * .06, 1.345, -.2), (0, 1.35, -.2)], .012, frame_, 6)
cyl((0, .94, -.27), (0, 1.17, -.27), .042, plate, n=12, bevel=.01)
ball(0, 1.17, -.27, .042, .03, .042, plate, 10, 5, .01)
cyl((0, 1.35, -.2), (0, 1.35, -.24), .024, black, n=9)
cyl((0, 1.35, -.24), (0, 1.35, -.244), .018, amberline, n=9)
wire([(-.085, .93, -.2), (-.17, .9, -.12), (-.19, .93, .02), (-.17, 1.0, .1)], .015, black, 6)
bone('weapon')
with placed(*GUN, scale=1.1):
    solid([(a * .024, y, z) for a in both for y, z in ((-.005, -.16), (.07, -.16), (.08, -.1), (.08, .1), (.05, .14), (-.005, .14))], plate, .008)
    solid([(a * .028, y, z) for a in both for y, z in ((.025, -.12), (.055, -.12), (.055, .08), (.025, .08))], hazard, .004)
    solid([(a * .015, y, z) for a in both for y, z in ((.005, -.03), (.005, .015), (-.08, -.045), (-.08, -.01))], black, .005)
    cyl((0, .035, .13), (0, .035, .5), .022, frame_, n=10)
    for i in range(6):
        cyl((0, .035, .2 + i * .045), (0, .035, .222 + i * .045), .034, black, n=12)
    cyl((0, .035, .5), (0, .035, .6), .03, black, .048, n=14)
    cyl((0, .035, .598), (0, .035, .602), .038, amberline, n=14)
    cyl((0, -.012, .16), (0, -.012, .58), .009, hazard, n=7)
    cyl((0, -.012, .57), (0, .012, .61), .009, hazard, n=7)
    cyl((.0, -.06, .06), (.0, -.06, .17), .03, hazard, n=10, bevel=.006)
    cyl((0, .085, .22), (0, .12, .22), .01, black, n=6)
    cyl((0, .12, .15), (0, .12, .3), .015, black, n=7)
    wire([(-.02, .02, -.15), (-.05, -.03, -.24), (-.06, -.05, -.34)], .015, black, 6)
finish('ld-vulcan', 768)
