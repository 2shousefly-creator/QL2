"""Vulcan, the flame trooper: a blast suit with fuel on its back."""
from ld_troops import *

skeleton((.02, .035, .24), (-.02, -.055, -.085))
apron = material('apron', 0x7a4a2c, .8, grime=.5, dust=.3, wear=.3, noise_scale=14, reach=.1)
exotorso(accent=hazard, wide=1.24, deep=1.18)
exoarms(accent=hazard, thick=1.28, pad=1.36)
exolegs(accent=hazard, thick=1.24)
hot = material('hotglass', 0xff8d2e, .15, glow=True)
exohelmet(accent=hazard, slit=hot, crest=False)
bone('head')
# Hood and breathing filters.
armour((0, 1.28, 0), (0, 1.54, 0), [(.0, .1, -.02), (.3, .108, -.012), (.75, .104, -.012), (1.02, .07, -.012)], math.pi + .1, TAU - .1, apron, .014, 9, 1.0, 1.1)
for s in both:
    cyl((s * .05, 1.325, .1), (s * .085, 1.31, .14), .026, black, .024, n=10)
    cyl((s * .085, 1.31, .14), (s * .09, 1.308, .146), .019, frame_, n=10)
bone('chest')
# Collar of plate around the hood, and a furnace glowing in the breastplate.
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.05, 1.22, .135), (.16, 1.24, .09), (.19, 1.25, -.06), (.05, 1.31, .15), (.17, 1.34, .1), (.21, 1.35, -.08), (.13, 1.24, .06), (.15, 1.33, .06), (.17, 1.25, -.08), (.18, 1.33, -.09))], plate, .008)
    solid([(s * a, y, z) for a, y, z in ((.06, 1.29, .155), (.172, 1.32, .108), (.06, 1.315, .158), (.172, 1.345, .11), (.06, 1.29, .14), (.172, 1.32, .09))], hazard, .003)
cyl((0, 1.1, .1), (0, 1.1, .15), .052, black, .046, n=12)
cyl((0, 1.1, .149), (0, 1.1, .154), .034, hot, n=12)
bone('hips')
solid([(s * a, y, z) for s in both for a, y, z in ((.1, .86, .12), (.095, .56, .135), (.07, .52, .135), (.1, .86, .132), (.095, .56, .15), (.07, .52, .15))], apron, .005)
bone('chest')
for s in both:
    # Fuel bottles with domed ends, straps and a gauge.
    cyl((s * .115, .86, -.22), (s * .115, 1.36, -.22), .1, hazard, n=16, bevel=.03)
    for y in (.94, 1.11, 1.28):
        cyl((s * .115, y - .014, -.22), (s * .115, y + .014, -.22), .105, black, n=16)
    cyl((s * .115, 1.36, -.22), (s * .115, 1.41, -.22), .034, frame_, n=9)
    wire([(s * .115, 1.41, -.22), (s * .07, 1.45, -.22), (0, 1.455, -.22)], .015, frame_, 6)
cyl((0, .94, -.27), (0, 1.17, -.27), .042, plate, n=12, bevel=.01)
ball(0, 1.17, -.27, .042, .03, .042, plate, 10, 5, .01)
cyl((0, 1.455, -.2), (0, 1.455, -.25), .03, black, n=9)
cyl((0, 1.455, -.25), (0, 1.455, -.254), .022, amberline, n=9)
wire([(-.085, .93, -.2), (-.17, .9, -.12), (-.19, .93, .02), (-.17, 1.0, .1)], .015, black, 6)
bone('weapon')
with placed(*GUN, scale=1.2):
    solid([(a * .024, y, z) for a in both for y, z in ((-.005, -.16), (.07, -.16), (.08, -.1), (.08, .1), (.05, .14), (-.005, .14))], plate, .008)
    solid([(a * .028, y, z) for a in both for y, z in ((.025, -.12), (.055, -.12), (.055, .08), (.025, .08))], hazard, .004)
    solid([(a * .015, y, z) for a in both for y, z in ((.005, -.03), (.005, .015), (-.08, -.045), (-.08, -.01))], black, .005)
    cyl((0, .035, .13), (0, .035, .5), .022, frame_, n=10)
    for i in range(6):
        cyl((0, .035, .2 + i * .045), (0, .035, .222 + i * .045), .034, black, n=12)
    for q in both:
        # Burners either side of the main nozzle.
        cyl((q * .042, .035, .2), (q * .042, .035, .56), .013, black, n=8)
        cyl((q * .042, .035, .55), (q * .042, .035, .6), .016, frame_, .022, n=8)
    cyl((0, .035, .5), (0, .035, .6), .03, black, .048, n=14)
    cyl((0, .035, .598), (0, .035, .602), .038, amberline, n=14)
    cyl((0, -.012, .16), (0, -.012, .58), .009, hazard, n=7)
    cyl((0, -.012, .57), (0, .012, .61), .009, hazard, n=7)
    cyl((.0, -.06, .06), (.0, -.06, .17), .03, hazard, n=10, bevel=.006)
    cyl((0, .085, .22), (0, .12, .22), .01, black, n=6)
    cyl((0, .12, .15), (0, .12, .3), .015, black, n=7)
    wire([(-.02, .02, -.15), (-.05, -.03, -.24), (-.06, -.05, -.34)], .015, black, 6)
finish('ld-vulcan', 768)
