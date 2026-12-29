"""F-35A: one engine in a stout stealthy body of facets, a gold canopy in one
piece, wide trapezoid wings, fins that lean out and a saw-toothed nozzle."""
from kit import state
state['clean'] = True
from ld_fleet import *

ram = material('ram', 0x8a97a5, .36, wear=.2, bare=0xc4ced6, dust=0, grime=.3, edge=.008, noise_scale=6, plates=(.5, .006))
pale = material('edgegrey', 0xaebac6, .36, wear=.2, dust=0, grime=.25, edge=.006, noise_scale=6)
gold = material('goldglass', 0x8a6a2c, .1, dust=0, grime=.25, noise_scale=3)
burnt = material('burnt', 0x5d6066, .32, wear=.6, bare=0xb9b2a8, dust=0, grime=.6, noise_scale=9)


def shell(sections, mat):
    """Body with a chined cross-section: (z, y chine, half width, top, bottom)."""
    rows = []
    for z, y, w, t, b in sections:
        rows.append([(0, t, z), (w * .34, y + (t - y) * .88, z), (w * .66, y + (t - y) * .5, z), (w, y, z), (w * .78, y - (y - b) * .62, z), (w * .4, b, z),
                     (-w * .4, b, z), (-w * .78, y - (y - b) * .62, z), (-w, y, z), (-w * .66, y + (t - y) * .5, z), (-w * .34, y + (t - y) * .88, z)])
    return surface(rows, mat)


bone('body')
shell([(2.14, .0, .004, .006, -.006), (1.95, .0, .075, .05, -.05), (1.6, .01, .185, .13, -.12), (1.2, .02, .27, .2, -.18), (.8, .03, .33, .25, -.22), (.4, .03, .44, .28, -.25), (-.2, .02, .5, .27, -.26), (-.8, .02, .46, .23, -.24), (-1.3, .02, .36, .19, -.2), (-1.55, .02, .26, .17, -.16)], ram)
# Sawtooth seams of the radome and the light line along the chine.
for s in both:
    wire([(s * x, y, z) for x, y, z in ((.0, .118, 1.66), (.07, .115, 1.58), (.13, .085, 1.64), (.185, .012, 1.56))], .006, graphite, 4)
    wire([(s * x, y, z) for x, y, z in ((.19, .01, 1.6), (.275, .02, 1.2), (.335, .03, .8))], .009, blue, 4)
    # Intake: a bump instead of a splitter, lip raked forward.
    solid([(s * a, y, z) for a, y, z in ((.24, -.16, .86), (.46, -.12, .72), (.5, .1, .82), (.3, .17, .98), (.4, -.24, .2), (.56, -.1, .1), (.56, .1, .1), (.4, .2, .1))], ram, .016)
    solid([(s * a, y, z) for a, y, z in ((.285, -.11, .892), (.43, -.08, .79), (.46, .075, .855), (.32, .125, .965), (.285, -.11, .86), (.43, -.08, .76), (.46, .075, .82), (.32, .125, .93))], hole)
    ball(s * .27, .03, .93, .055, .1, .15, ram, 12, 8)
    # Wing: a wide trapezoid with its flaps and pale leading edge.
    solid([(s * x, y, z) for x, y, z in ((.42, .04, .52), (.42, -.04, .5), (.42, .05, -1.0), (.42, -.03, -1.0), (1.58, .015, -.42), (1.58, -.005, -.42), (1.58, .015, -.78), (1.58, -.005, -.78))], ram, .006)
    solid([(s * x, y, z) for x, y, z in ((.44, .03, .57), (.44, -.03, .55), (.44, .045, .47), (.44, -.045, .47), (1.59, .02, -.38), (1.59, -.01, -.38), (1.59, .02, -.45), (1.59, -.01, -.45))], pale, .003)
    for a, b in ((.5, .98), (1.02, 1.5)):
        t = lambda x: -1.0 + .22 * (x - .42) / 1.16
        solid([(s * x, .01 + d, t(x) + q) for x in (a, b) for q, d in ((.0, -.02), (.0, .02), (-.14, 0))], pale, .003)
    solid([(s * x, y, z) for x, y, z in ((1.26, .034, -.2), (1.26, .034, -.86), (1.4, .029, -.29), (1.4, .029, -.83), (1.26, .038, -.2), (1.26, .038, -.86), (1.4, .033, -.29), (1.4, .033, -.83))], cobalt)
    wire([(s * x, y, z) for x, y, z in ((.5, .05, -.86), (1.5, .025, -.7))], .006, blue, 4)
    # Booms on either side of the engine carry fins and tailplanes.
    solid([(s * a, y, z) for a, y, z in ((.3, -.08, -.9), (.54, -.04, -.9), (.3, .12, -.9), (.54, .06, -.9), (.4, -.03, -1.9), (.52, -.02, -1.9), (.4, .04, -1.9), (.52, .03, -1.9))], ram, .01)
    solid([(s * (x + d), y, z) for x, y, z in ((.44, .05, -.92), (.44, .05, -1.62), (.74, .72, -1.38), (.74, .72, -1.72)) for d in (-.016, .016)], ram, .005)
    solid([(s * (x + d), y, z) for x, y, z in ((.62, .455, -1.2), (.62, .455, -1.675), (.68, .588, -1.29), (.68, .588, -1.697)) for d in (-.02, .02)], cobalt, .003)
    solid([(s * x, y, z) for x, y, z in ((.5, .02, -1.42), (.5, -.02, -1.42), (.5, .02, -1.98), (.5, -.02, -1.98), (1.12, .01, -1.86), (1.12, -.01, -1.86), (1.12, .01, -2.16), (1.12, -.01, -2.16))], ram, .005)
    solid([(s * x, y, z) for x, y, z in ((1.0, .018, -1.77), (1.0, -.016, -1.77), (1.0, .018, -2.13), (1.0, -.016, -2.13), (1.13, .014, -1.86), (1.13, -.014, -1.86), (1.13, .014, -2.17), (1.13, -.014, -2.17))], pale, .003)
    emblem(s * .92, .042, -.42, .13)
# One-piece canopy, gold against the grey, over a pilot's helmet.
rows = []
for z, w, h, y in ((1.52, .03, .02, .13), (1.42, .1, .09, .14), (1.2, .14, .16, .16), (.95, .145, .17, .19), (.7, .1, .1, .235), (.5, .03, .02, .27)):
    rows.append([(w * math.cos(q), y + h * math.sin(q), z) for q in (math.pi * i / 12 for i in range(13))])
surface(rows, gold)
wire([(.145 * math.cos(q), .19 + .172 * math.sin(q), .98) for q in (math.pi * i / 10 for i in range(11))], .008, graphite, 4)
for s in both:
    wire([(s * x, y, z) for x, y, z in ((.03, .13, 1.52), (.103, .14, 1.42), (.143, .16, 1.2), (.148, .19, .95), (.103, .235, .7), (.03, .27, .5))], .009, graphite, 4)
slab([(.06, .25, .6), (.14, .26, -.1), (.1, .2, -1.2), (.02, .3, .4), (.05, .31, -.1), (.03, .24, -1.2)], ram, .012)
box(0, .318, .16, .12, .008, .34, graphite, .003)
# Optics under the nose behind facets of glass.
solid([(s * a, y, z) for s in both for a, y, z in ((.03, -.12, 1.62), (.05, -.12, 1.42), (.015, -.18, 1.58), (.03, -.19, 1.46))], visor, .003)
# Nozzle with teeth.
cyl((0, .0, -1.45), (0, .0, -1.75), .22, burnt, .2, n=26)
cyl((0, .0, -1.74), (0, .0, -1.76), .155, hole, n=24)
for i in range(15):
    a = TAU * i / 15
    solid([(r * math.cos(a + d), r * math.sin(a + d), z) for r, d, z in ((.196, -.17, -1.7), (.196, .17, -1.7), (.214, -.17, -1.7), (.214, .17, -1.7), (.176, 0, -1.87), (.184, 0, -1.87), (.186, -.1, -1.8), (.186, .1, -1.8), (.198, -.1, -1.8), (.198, .1, -1.8))], burnt)
bone('burner', (0, .0, -1.75), 'body')
cyl((0, .0, -1.762), (0, .0, -1.772), .15, hot, n=24)
bone('body')
# Weapon bays: dark wells, doors that swing, rounds inside.
for i, s in enumerate((1, -1)):
    bone('body')
    box(s * .16, -.225, .05, .2, .04, 1.1, hole)
    # Two of them side by side, one a little ahead of the other.
    for n, x, z in ((0, .135, .02), (2, .07, -.14)):
        load(0, n + i, s * x, -.21, z + .2)
        cyl((s * x, -.215, z - .3), (s * x, -.215, z + .42), .026, pale, n=10)
        cyl((s * x, -.215, z + .42), (s * x, -.215, z + .54), .026, pale, .006, n=10)
        for k in range(2):
            with placed(s * x, -.215, z, roll=math.pi / 4 + k * math.pi / 2):
                box(0, 0, -.26, .12, .006, .08, pale, .001)
                box(0, 0, .1, .1, .006, .06, pale, .001)
        bone('body')
        mark(0, n + i, s * x, -.3, z + .55)
    load(1, i, s * .215, -.2, -.1)
    cyl((s * .215, -.205, -.35), (s * .215, -.205, .1), .05, grey, n=12)
    ball(s * .215, -.205, .1, .05, .05, .11, grey, 12, 7)
    cyl((s * .215, -.205, .0), (s * .215, -.205, .03), .052, hazard, n=12)
    bone('body')
    mark(1, i, s * .215, -.32, .0, aim=(0, -1, .4))
    bone('bayL' if s > 0 else 'bayR', (s * .275, -.236, .05), 'body')
    solid([(s * a, y, z) for a, y in ((.02, -.262), (.275, -.244), (.02, -.252), (.275, -.232)) for z in (-.52, .62)] + [(s * .15, y, z) for y in (-.255, -.245) for z in (-.58, .7)], ram, .003)
bone('body')
bone('gear', (0, -.2, 0), 'body')
for s in both:
    cyl((s * .4, -.16, -.4), (s * .46, -.46, -.42), .026, steel, n=7)
    turned(s * .48, -.48, -.42, [(-.035, .05), (-.035, .1), (.035, .1), (.035, .05)], tyre, 14)
cyl((0, -.12, 1.2), (0, -.46, 1.24), .022, steel, n=7)
turned(0, -.48, 1.24, [(-.03, .03), (-.03, .08), (.03, .08), (.03, .03)], tyre, 14)
finish('ld-f35')
