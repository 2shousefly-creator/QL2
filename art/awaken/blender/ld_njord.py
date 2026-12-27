"""Njord, the destroyer. Flared bow, one sloping block that carries the faces
of its radar, and a mount of four torpedo tubes on the open deck."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x6f7c88, .7, wear=.25, dust=0, grime=.4, noise_scale=6, plates=(.42, .012))
bone('body')
S = [(-2.98, .8, .62, .66, .1, -.08), (-2.0, .94, .62, .78, .06, -.3), (-.6, 1.0, .65, .84, .05, -.36), (.6, .97, .71, .74, .06, -.36),
     (1.5, .8, .8, .5, .1, -.32), (2.3, .52, .91, .24, .18, -.24), (2.95, .21, 1.02, .05, .36, -.06), (3.3, .02, 1.08, .005, .62, .3)]
hull(S, hull_, keel, deckm, .04, foot=graphite)


def flank(z, t):
    """Point on the side of the hull, `t` of the way up from the chine."""
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            w, y, cw, cy = (a[i] + (b[i] - a[i]) * k for i in (1, 2, 3, 4))
            return cw + (w - cw) * t, cy + (y - cy) * t


for s in both:
    wire([(s * (flank(z, .32)[0] + .008), flank(z, .32)[1], z) for z in (-2.95, -2.0, -.6, .6, 1.5, 2.3, 2.9)], .015, glow, 4)
    number(lambda a, b, h: (s * (flank(2.2 - s * a, .66 + b * 1.5)[0] + .012 + h), flank(2.2 - s * a, .66 + b * 1.5)[1], 2.2 - s * a), '27', .27, cobalt)
    # Cobalt field amidships and flush doors.
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (-.95, .25) for t in (.45, .9) for o in (0, .016)], cobalt, .003)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (-1.75, -1.15) for t in (.5, .86) for o in (0, .014)], grey, .003)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (.5, .85) for t in (.5, .86) for o in (0, .014)], grey, .003)
    # Anchor in its pocket.
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (2.68, 2.84) for t in (.6, .8) for o in (0, .02)], graphite, .004)
    lightbar(s * .4, .93, 2.44, .12, yaw=s * 1.2)
    rail([(s * .78, .62, -2.94), (s * .9, .62, -2.2)], .13, steel)
    rail([(s * .68, .83, 1.82), (s * .5, .9, 2.32), (s * .2, 1.0, 2.94)], .12, steel)
    bone('prop0' if s < 0 else 'prop1', (s * .4, -.18, -2.98), 'body')
    cyl((s * .4, -.18, -2.9), (s * .4, -.18, -3.04), .05, steel, .03, n=10)
    for q in range(5):
        with placed(s * .4, -.18, -3.0, roll=q * TAU / 5):
            box(0, .09, 0, .07, .13, .012, steel, yaw=.5)
    bone('body')
    solid([(s * .4 + d, y, z) for d in (-.02, .02) for y, z in ((.1, -2.93), (.1, -3.08), (-.3, -3.0), (-.3, -3.1))], graphite)
# Breakwater and capstans on the bow.
slab([(.02, .84, 2.2), (.42, .84, 1.96), (.02, .97, 2.17), (.4, .95, 1.94), (.02, .84, 2.14), (.42, .84, 1.9)], hull_, .006)
for s in both:
    cyl((s * .13, .9, 2.52), (s * .13, .99, 2.52), .045, steel, .035, n=10)
cells(0, .7, .77, 6, 2, .1, hull_, cobalt, graphite, glow)
# The block: broad at the deck, corners cut for the radar.
slab([(.48, .64, .62), (.82, .64, .24), (.82, .64, -.3), (.56, .64, -.36), (.34, 1.3, .46), (.6, 1.3, .16), (.6, 1.3, -.16), (.4, 1.3, -.26)], hull_, .018)
for s in both:
    # Octagonal faces of the array look over both bows and both quarters.
    for x, y, z, yaw, r in ((.565, .98, .375, .87, .2), (.735, .98, -.09, 1.62, .16)):
        with placed(s * x, y, z, yaw=s * yaw, pitch=-.3):
            cyl((0, 0, -.02), (0, 0, .03), r, graphite, n=8)
            cyl((0, 0, .028), (0, 0, .04), r * .86, cobalt, n=8)
            cyl((0, 0, .038), (0, 0, .046), r * .3, glow, n=8)
    wire([(s * .02, 1.312, .478), (s * .35, 1.312, .475), (s * .615, 1.312, .165), (s * .615, 1.312, -.165)], .011, glow, 4)
    # Open wings of the bridge with their white screens.
    solid([(s * a, y, z) for a, y, z in ((.4, 1.32, .2), (.82, 1.34, .12), (.4, 1.32, -.08), (.82, 1.34, -.04), (.4, 1.38, .2), (.82, 1.37, .12), (.4, 1.38, -.08), (.82, 1.37, -.04))], hull_, .006)
    solid([(s * a, y, z) for a, y, z in ((.8, 1.36, .13), (.8, 1.36, -.05), (.82, 1.46, .13), (.82, 1.46, -.05), (.83, 1.36, .12), (.83, 1.36, -.04), (.85, 1.46, .12), (.85, 1.46, -.04))], cobalt, .003)
    # Two raked stacks with black caps.
    solid([(s * a, y, z) for a, y, z in ((.12, 1.28, -.1), (.42, 1.28, -.1), (.12, 1.28, -.33), (.42, 1.28, -.33), (.15, 1.74, -.2), (.38, 1.74, -.2), (.15, 1.7, -.42), (.38, 1.7, -.42))], hull_, .014)
    solid([(s * a, y, z) for a, y, z in ((.145, 1.7, -.19), (.39, 1.7, -.19), (.145, 1.66, -.42), (.39, 1.66, -.42), (.165, 1.86, -.24), (.365, 1.86, -.24), (.165, 1.81, -.44), (.365, 1.81, -.44))], graphite, .01)
    for q in both:
        cyl((s * .265 + q * .052, 1.82, -.33), (s * .265 + q * .052, 1.885, -.345), .042, carbon, n=10)
        cyl((s * .265 + q * .052, 1.88, -.345), (s * .265 + q * .052, 1.888, -.346), .03, hot, n=10)
    solid([(s * a, y, z) for a, y, z in ((.41, 1.4, -.14), (.395, 1.62, -.19), (.41, 1.4, -.3), (.395, 1.62, -.34), (.425, 1.4, -.14), (.41, 1.62, -.19), (.425, 1.4, -.3), (.41, 1.62, -.34))], cobalt, .003)
    aerial(0 if s < 0 else 1, s * .38, 1.62, -.06, .72)
    # Satellite domes on their posts.
    cyl((s * .52, 1.3, -.02), (s * .52, 1.5, -.02), .035, grey, n=8)
    ball(s * .52, 1.56, -.02, .085, .085, .085, hull_, 14, 8)
solid([(s * a, y, z) for s in both for a, y, z in ((.36, .72, -.352), (.3, 1.2, -.268), (.36, .72, -.372), (.3, 1.2, -.288))], graphite, .004)
box(0, .9, -.35, .26, .4, .02, grey, .004, pitch=.17)
box(0, 1.24, -.285, .5, .03, .02, glow)
# Bridge, glazed all the way round.
slab([(.34, 1.29, .27), (.5, 1.29, .1), (.5, 1.29, -.12), (.3, 1.6, .2), (.44, 1.6, .06), (.44, 1.6, -.1)], hull_, .012)
slab([(.33, 1.4, .27), (.485, 1.4, .1), (.485, 1.4, -.05), (.315, 1.52, .242), (.462, 1.52, .085), (.462, 1.52, -.05)], visor, .003)
slab([(.33, 1.58, .25), (.47, 1.58, .08), (.47, 1.58, -.12), (.3, 1.65, .2), (.43, 1.65, .05), (.43, 1.65, -.1)], cobalt, .008)
ciws(0, 1.3, .38, 0, .72, hull_, graphite, steel, cobalt)
# Raked mast with its yards.
slab([(.13, 1.63, .1), (.15, 1.63, -.1), (.055, 2.24, -.02), (.06, 2.24, -.13)], hull_, .01)
for y, w, z in ((1.94, .84, -.04), (2.12, .56, -.07)):
    solid([(s * a, y + d, z + e) for s in both for a, d, e in ((.05, 0, .03), (.05, .035, .03), (w / 2, .05, .015), (w / 2, .07, .015), (.05, 0, -.03), (.05, .035, -.03), (w / 2, .05, -.015), (w / 2, .07, -.015))], graphite, .004)
    for s in both:
        cyl((s * w * .47, y + .06, z), (s * w * .47, y + .13, z), .02, steel, .012, n=6)
        box(s * w * .3, y + .075, z, .05, .05, .05, hull_, .006)
for s in both:
    box(s * .415, 2.02, -.04, .03, .03, .034, amber if s > 0 else blue)
bone('dish', (0, 2.28, -.07), 'body')
cyl((0, 2.21, -.07), (0, 2.31, -.07), .05, steel, n=10)
slab([(.34, 2.31, -.02), (.34, 2.43, -.03), (.26, 2.3, -.11), (.26, 2.41, -.12)], hull_, .008)
box(0, 2.37, -.014, .6, .07, .012, glow, pitch=-.08)
box(0, 2.36, -.13, .2, .06, .05, graphite, .006)
bone('body')
# Four long tubes side by side on a turntable, modelled looking ahead.
Z = -1.24
cyl((0, .58, Z), (0, .65, Z), .8, graphite, n=30)
surface([[(k * math.sin(TAU * i / 30), .65 + d, Z + k * math.cos(TAU * i / 30)) for i in range(30)] for k, d in ((.735, 0), (.775, 0), (.775, .007), (.735, .007), (.735, 0))], glow, caps=False)
for i in range(12):
    a = TAU * i / 12
    box(.65 * math.sin(a), .655, Z + .65 * math.cos(a), .05, .012, .12, grey, .003, yaw=a)
bone('ring', (0, .66, Z), 'body')
cyl((0, .65, Z), (0, .78, Z), .38, grey, .33, n=24)
slab([(.42, .77, Z + .44), (.42, .77, Z - .44), (.36, .86, Z + .48), (.36, .86, Z - .48), (.45, .82, Z + .28), (.45, .82, Z - .28)], hull_, .014)
for x in (-.3, -.1, .3, .1):
    y = .96
    cyl((x, y, Z - .7), (x, y, Z + .72), .088, hull_, n=12)
    cyl((x, y, Z + .7), (x, y, Z + .8), .102, graphite, n=12)
    cyl((x, y, Z + .798), (x, y, Z + .802), .078, hole, n=12)
    # The nose of the torpedo waits in its tube.
    cyl((x, y, Z + .68), (x, y, Z + .795), .066, cobalt, .05, n=10)
    ball(x, y, Z + .795, .05, .05, .05, amber, 9, 5)
    # Air flask that is also the breech, and straps around the tube.
    cyl((x, y, Z - .8), (x, y, Z - .68), .07, graphite, .1, n=10)
    cyl((x, y, Z - .82), (x, y, Z - .8), .045, steel, n=8)
    for t, m in ((-.52, graphite), (-.18, cobalt), (.22, cobalt), (.5, graphite)):
        cyl((x, y, Z + t), (x, y, Z + t + .05), .097, m, n=12)
for t in (-.4, .38):
    slab([(.44, .84, Z + t - .05), (.44, .84, Z + t + .05), (.4, 1.07, Z + t - .035), (.4, 1.07, Z + t + .035)], hull_, .008)
# Shield of the crew, with a lit sight.
slab([(.2, 1.04, Z - .38), (.22, 1.04, Z + .1), (.12, 1.26, Z - .32), (.13, 1.28, Z - .04), (.17, 1.1, Z + .18)], hull_, .012)
solid([(s * a, y, z) for s in both for a, y, z in ((.135, 1.13, Z + .16), (.11, 1.24, Z + .035), (.135, 1.135, Z + .174), (.11, 1.245, Z + .049))], visor, .003)
box(0, 1.28, Z - .19, .16, .014, .15, cobalt, .003)
for s in both:
    wire([(s * .405, .97, Z - .66), (s * .405, .97, Z + .68)], .012, glow, 4)
bone('body')
# Flight deck astern, spare fish in cradles along the sides of it.
pad_deck(-2.5, .585, .4, hull_, glow)
for s in both:
    for i in range(2):
        x = s * (.62 + i * .15)
        cyl((x, .66, -2.42), (x, .66, -2.02), .058, cobalt if i else grey, n=10)
        ball(x, .66, -2.02, .058, .058, .09, amber, 9, 5)
    for z in (-2.36, -2.12):
        box(s * .695, .61, z, .34, .06, .05, graphite, .006)
# Main gun in a low house with sharp cheeks.
bone('turret', (0, .8, 1.34))
cyl((0, .72, 1.34), (0, .83, 1.34), .37, graphite, n=24)
slab([(.1, .83, 1.84), (.33, .83, 1.5), (.33, .83, .94), (.38, .95, 1.44), (.37, .95, .95), (.07, 1.06, 1.68), (.19, 1.24, 1.3), (.19, 1.24, 1.02)], hull_, .014)
pair([(.345, 1.0, 1.36), (.335, 1.0, 1.02), (.25, 1.15, 1.28), (.25, 1.15, 1.06), (.372, 1.005, 1.36), (.362, 1.005, 1.02), (.275, 1.155, 1.28), (.27, 1.155, 1.06)], cobalt, .003)
box(0, 1.245, 1.16, .16, .012, .2, cobalt, .003)
optic(0, 1.24, 1.06, .7)
bone('gun', (0, 1.02, 1.56), 'turret')
solid([(s * a, y, z) for s in both for a, y, z in ((.11, .9, 1.52), (.11, 1.14, 1.46), (.07, .94, 1.9), (.07, 1.1, 1.86))], graphite, .01)
barrel('barrel0', 0, 1.02, 1.8, 1.16, .042, k=.22)
finish('ld-njord')
