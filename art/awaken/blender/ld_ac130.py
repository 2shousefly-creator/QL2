"""AC-130J Ghostrider: the stout body of a Hercules, a straight wing on its
back with four six-bladed engines, and two guns in turrets under its belly."""
from kit import state
state['clean'] = True
from ld_fleet import *

gull = material('gull', 0x7f8f9f, .5, wear=.25, bare=0xb7c2cb, dust=0, grime=.4, edge=.008, noise_scale=6, plates=(.5, .008), flank=0xb0c8e6)
blade = material('propblade', 0x20262c, .7, wear=.3, dust=0, grime=.3)
bone('body')
skin_ = lambda sections, mat, n=26, power=2.25: loft(sections, mat, n, power)
# Fuselage: blunt nose, round barrel, belly that sweeps up to the tail.
skin_([(2.42, 0, -.1, .1, .1), (2.36, 0, -.09, .2, .2), (2.2, 0, -.05, .31, .32), (1.95, 0, .0, .38, .41), (1.6, 0, .02, .42, .45), (.4, 0, .02, .43, .46), (-.7, 0, .03, .43, .46), (-1.1, 0, .12, .4, .39), (-1.6, 0, .25, .29, .27), (-2.1, 0, .37, .16, .16), (-2.42, 0, .43, .07, .08)], gull)
cyl((0, -.1, 2.41), (0, -.1, 2.44), .1, graphite, .05, n=18)
# Windscreen in a band of flat panes, more glass below it.
for s in both:
    nose = lambda z, q, k: (s * k * float(np.interp(z, (1.95, 2.2, 2.36), (.38, .31, .2))) * math.sin(q), float(np.interp(z, (1.95, 2.2, 2.36), (0, -.05, -.09))) + k * float(np.interp(z, (1.95, 2.2, 2.36), (.41, .32, .2))) * math.cos(q), z)
    for a, b, z0, z1 in ((.03, .3, 2.26, 2.06), (.35, .66, 2.25, 2.04), (.71, 1.02, 2.23, 2.0), (1.07, 1.36, 2.18, 1.96), (.72, 1.0, 2.3, 2.255), (1.06, 1.3, 2.28, 2.215)):
        solid([nose(z, q, k) for z in (z0, z1) for q in (a, b) for k in (1.0, 1.05)], visor, .004)
    # Wheel sponsons and a line of white and blue along the side.
    skin_([(.55, s * .4, -.3, .03, .05), (.35, s * .42, -.3, .13, .15), (-.55, s * .42, -.3, .13, .15), (-.85, s * .4, -.26, .03, .05)], gull, 14)
    solid([(s * a, y, z) for a, y, z in ((.428, .06, 1.5), (.438, .06, -.68), (.426, .13, 1.5), (.436, .13, -.68), (.436, .06, 1.5), (.446, .06, -.68), (.434, .13, 1.5), (.444, .13, -.68))], hull_, .002)
    solid([(s * a, y, z) for a, y, z in ((.43, -.01, 1.5), (.439, -.01, -.68), (.43, .05, 1.5), (.439, .05, -.68), (.438, -.01, 1.5), (.447, -.01, -.68), (.438, .05, 1.5), (.447, .05, -.68))], cobalt, .002)
# Straight wing across the back.
slab([(.3, .43, .62), (.3, .43, -.18), (.3, .53, .56), (.3, .52, -.14), (.2, .46, .8), (.2, .46, -.36)], gull, .02)
for s in both:
    solid([(s * x, y, z) for x, y, z in ((.0, .45, .6), (.0, .55, .5), (.0, .47, -.22), (.0, .52, -.22), (1.6, .47, .56), (1.6, .55, .48), (1.6, .49, -.2), (1.6, .52, -.2))], gull, .012)
    solid([(s * x, y, z) for x, y, z in ((1.6, .47, .56), (1.6, .55, .48), (1.6, .49, -.2), (1.6, .52, -.2), (3.12, .53, .34), (3.12, .56, .3), (3.12, .53, -.06), (3.12, .55, -.06))], gull, .01)
    solid([(s * x, y, z) for x, y, z in ((2.72, .515, .41), (2.72, .564, .36), (2.72, .52, -.105), (2.72, .554, -.105), (3.14, .527, .345), (3.14, .565, .3), (3.14, .527, -.065), (3.14, .555, -.065))], cobalt, .004)
    for a, b in ((.4, 1.55), (1.65, 2.95)):
        t = lambda x: -.2 if x <= 1.6 else -.2 + .14 * (x - 1.6) / 1.52
        solid([(s * x, .5 + (x > 1.6) * .02 + d, t(x) + q) for x in (a, b) for q, d in ((.0, -.02), (.0, .018), (-.13, .0))], grey, .003)
    emblem(s * 2.2, .568, .13, .16)
    # Drop tank between the engines.
    skin_([(.72, s * 1.55, .28, .01, .01), (.55, s * 1.55, .28, .075, .075), (.0, s * 1.55, .28, .085, .085), (-.35, s * 1.55, .28, .03, .03)], hull_, 14)
    box(s * 1.55, .39, .2, .03, .16, .3, grey, .005)
    # Tailplane and the tip of the fin.
    solid([(s * x, y, z) for x, y, z in ((.05, .46, -1.84), (.05, .54, -1.88), (.05, .47, -2.4), (.05, .51, -2.4), (1.2, .5, -2.06), (1.2, .53, -2.08), (1.2, .5, -2.38), (1.2, .52, -2.38))], gull, .008)
    solid([(s * x, y, z) for x, y, z in ((1.0, .49, -2.02), (1.0, .537, -2.04), (1.0, .495, -2.385), (1.0, .525, -2.385), (1.22, .495, -2.06), (1.22, .535, -2.08), (1.22, .495, -2.39), (1.22, .525, -2.39))], hull_, .004)
solid([(d, y, z) for d in (-.04, .04) for y, z in ((.5, -1.5), (.55, -2.42), (1.5, -2.16), (1.5, -2.56), (.72, -1.7))], gull, .012)
solid([(d, y, z) for d in (-.045, .045) for y, z in ((1.06, -1.95), (1.05, -2.5), (1.26, -2.045), (1.25, -2.53))], cobalt, .003)
solid([(d, y, z) for d in (-.046, .046) for y, z in ((1.29, -2.06), (1.28, -2.535), (1.35, -2.09), (1.34, -2.543))], hull_, .003)
# Rear ramp with its seams, belly fairing, aerials along the back.
box(0, .02, -1.32, .5, .012, .6, graphite, .003, pitch=.36)
for z in (1.3, -.9):
    solid([(d, y, z + c) for d in (-.006, .006) for y, c in ((.46, .06), (.46, -.06), (.6, -.07), (.6, -.02))], graphite)
ball(0, .5, 1.0, .1, .07, .2, hull_, 14, 8)
# Engines with six curved blades each.
for i, (s, x) in enumerate(((1, .98), (-1, .98), (1, 2.02), (-1, 2.02))):
    bone('body')
    y = .44 if x < 1.5 else .47
    skin_([(1.06, s * x, y, .085, .09), (.9, s * x, y, .125, .14), (.5, s * x, y, .13, .15), (-.1, s * x, y + .03, .09, .08), (-.3, s * x, y + .04, .03, .03)], gull, 16)
    solid([(s * x + q * a, y + b, z) for q in both for a, b, z in ((.06, -.16, 1.0), (.05, -.08, 1.04), (.06, -.16, .6), (.06, -.08, .6))], gull, .008)
    box(s * x, y - .118, 1.025, .09, .06, .02, hole)
    cyl((s * x + s * .1, y - .02, .1), (s * x + s * .15, y - .03, -.02), .04, graphite, n=10)
    cyl((s * x, y, .84), (s * x, y, .87), .133, cobalt, n=20)
    bone(f'prop{i}', (s * x, y, 1.1), 'body')
    loft([(1.05, s * x, y, .088, .088), (1.14, s * x, y, .07, .07), (1.22, s * x, y, .012, .012)], hull_, 14, 2)
    for k in range(6):
        with placed(s * x, y, 1.1, roll=k * TAU / 6):
            solid([(a, r, b) for a, r, b in ((-.03, .07, -.012), (.03, .07, .012), (-.02, .26, -.012), (.06, .26, .012), (.02, .47, -.006), (.075, .45, .008), (-.03, .07, -.004), (.03, .07, .02), (-.02, .26, -.004), (.06, .26, .02), (.02, .47, .001), (.075, .45, .015))], blade)
            solid([(a, r, b) for a, r, b in ((.012, .43, -.008), (.076, .42, .009), (.03, .49, -.006), (.078, .47, .007), (.012, .43, .002), (.076, .42, .018), (.03, .49, .003), (.078, .47, .016))], hull_)
bone('eye', (0, -.38, 2.14), 'body')
cyl((0, -.28, 2.14), (0, -.38, 2.14), .09, graphite, n=16)
ball(0, -.43, 2.14, .105, .105, .105, hull_, 18, 12)
cyl((0, -.43, 2.21), (0, -.43, 2.25), .05, glow, n=14)
bone('body')
# The 105 mm hangs in a turret under the belly, ahead of the wheels, and the
# 30 mm in a smaller one behind them. At rest both of them look ahead.
cyl((0, -.36, .66), (0, -.47, .66), .36, graphite, .33, n=30, bevel=.012)
bone('turret', (0, -.47, .66), 'body')
cyl((0, -.47, .66), (0, -.53, .66), .32, grey, .29, n=30, bevel=.01)
for s in both:
    solid([(s * a, y, z) for a in (.105, .19) for y, z in ((-.5, .44), (-.5, .9), (-.72, .56), (-.72, .8))], gull, .014)
    cyl((s * .185, -.635, .68), (s * .2, -.635, .68), .06, graphite, n=14)
bone('gun', (0, -.635, .68), 'turret')
box(0, -.635, .62, .2, .16, .42, graphite, .02)
for s in both:
    cyl((s * .06, -.56, .5), (s * .06, -.56, 1.0), .026, steel, n=10)
bone('barrel0', (0, -.635, .8), 'gun', k=.24)
cyl((0, -.635, .8), (0, -.635, 1.2), .066, grey, .055, n=16)
cyl((0, -.635, 1.18), (0, -.635, 1.66), .044, graphite, .04, n=16)
cyl((0, -.635, 1.6), (0, -.635, 1.74), .062, graphite, n=16, bevel=.006)
cyl((0, -.635, 1.739), (0, -.635, 1.743), .036, hole, n=12)
mark(0, 0, 0, -.635, 1.77)
bone('body')
cyl((0, -.36, -.52), (0, -.46, -.52), .22, graphite, .2, n=24, bevel=.008)
bone('ring1', (0, -.46, -.52), 'body')
ball(0, -.47, -.52, .17, .12, .17, gull, 18, 10)
for s in both:
    solid([(s * a, y, z) for a in (.055, .095) for y, z in ((-.48, -.62), (-.48, -.4), (-.63, -.56), (-.63, -.46))], graphite, .008)
bone('tilt1', (0, -.585, -.5), 'ring1')
box(0, -.585, -.52, .1, .1, .26, graphite, .012)
cyl((0, -.585, -.4), (0, -.585, .1), .024, graphite, .02, n=10)
for i in range(4):
    cyl((0, -.585, -.32 + i * .055), (0, -.585, -.3 + i * .055), .036, steel, n=10)
cyl((0, -.585, .06), (0, -.585, .17), .036, graphite, n=10)
cyl((0, -.585, .169), (0, -.585, .172), .02, hole, n=8)
mark(1, 0, 0, -.585, .2)
bone('gear', (0, -.36, 0), 'body')
for s in both:
    for z in (.1, -.38):
        turned(s * .44, -.6, z, [(-.05, .05), (-.05, .13), (.05, .13), (.05, .05)], tyre, 16)
        cyl((s * .42, -.36, z), (s * .42, -.6, z), .03, steel, n=7)
    turned(s * .05, -.62, 1.66, [(-.03, .04), (-.03, .11), (.03, .11), (.03, .04)], tyre, 14)
cyl((0, -.36, 1.66), (0, -.62, 1.66), .03, steel, n=7)
finish('ld-ac130', scale=1.04)
