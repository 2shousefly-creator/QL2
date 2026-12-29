"""Javelin gunner: slate cloth under white armour, a short fat launch tube with
rubber ends, the big black sight unit on its left and two rounds on the back."""
from ld_troops import *

slate = material('slatecloth', 0x4e5d70, .95, camo=0x3a4656, camo2=0x66778b, camo_scale=9, grime=.3, dust=.12, dust_top=.25, noise_scale=16, occlusion=1.5, reach=.14)
tubes = material('sparetube', 0x7c8a98, .5, wear=.4, bare=0xb7c1c8, dust=.1, edge=.005, reach=.08, noise_scale=14)
drabgreen = material('launchtube', 0x7c8a98, .55, wear=.4, bare=0x8d958c, dust=.1, edge=.005, reach=.08, noise_scale=14)
skeleton((.06, -.09, .16), (-.03, -.1, .02), [('round', (0, 1.02, 1.5), 'weapon')])
torso(slate, wide=1.18, deep=1.12)
arms(slate, black, cuff=black, thick=1.2)
legs(slate, black, tyresole, pad=plate, thick=1.18, gaiter=black)
head(fair)
highcut(slate, 2, visor, bands=patch)
platecarrier(plate, slate, wide=1.16)
bone('chest')
# Collar and hard shoulder armour.
surface([[(w * math.cos(TAU * i / 18), y, d * math.sin(TAU * i / 18) - .004) for i in range(18)] for y, w, d in ((1.2, .1, .1), (1.23, .104, .102), (1.275, .098, .098), (1.275, .086, .086), (1.22, .084, .082))], plate, caps=False)
for s in both:
    bone('upL' if s > 0 else 'upR')
    a, b = Vector((s * SHOULDER[0], *SHOULDER[1:])), Vector((s * ELBOW[0], *ELBOW[1:]))
    q = (-1.6, 1.9) if s > 0 else (math.pi - 1.9, math.pi + 1.6)
    armour(a, b, [(-.34, .055), (-.2, .102), (.1, .112), (.44, .098)], *q, plate, .018, 9)
    armour(a, b, [(-.1, .13), (.12, .131), (.2, .129)], *q, patch, .006, 9, bevel=.002)
    armour(a, b, [(.0, .137), (.1, .138)], *q, cobalt, .005, 9, bevel=.002)
    bone('foL' if s > 0 else 'foR')
    a, b = b, Vector((s * WRIST[0], *WRIST[1:]))
    armour(a, b, [(-.08, .05), (.0, .062), (.2, .058)], *q, black, .012, 8)
# Two spare rounds in short fat tubes across the back, white ends out: from
# above the gunner reads as a wide bar where the others are a dot.
bone('chest')
box(0, 1.05, -.2, .28, .3, .11, slate, .025)
for y, z in ((1.215, -.285), (1.045, -.31)):
    cyl((-.25, y, z), (.25, y, z), .078, tubes, n=18)
    for s in both:
        cyl((s * .25, y, z), (s * .345, y, z), .098, black, n=18, bevel=.012)
        cyl((s * .345, y, z), (s * .349, y, z), .066, patch, n=16)
        cyl((s * .12, y, z), (s * .165, y, z), .0805, patch, n=18)
    cyl((-.06, y, z), (.06, y, z), .0805, cobalt, n=18)
box(0, 1.13, -.3, .05, .34, .19, black, .01)
bone('hips')
waistbelt(ranger, black)
pouch(.15, .82, -.02, .08, .11, .06, kit_, yaw=1.6)
pouch(-.15, .82, -.02, .08, .11, .06, kit_, yaw=-1.6)
solid([(s * a, y, z) for s in both for a, y, z in ((.06, .85, .115), (.05, .74, .11), (.06, .85, .135), (.045, .74, .13))], ranger, .008)
bone('weapon')
with placed(*GUN):
    # Launch tube with thick rubber bumpers.
    cyl((0, .07, -.4), (0, .07, .36), .058, drabgreen, n=18)
    for z0, z1 in ((-.48, -.38), (.34, .43)):
        cyl((0, .07, z0), (0, .07, z1), .088, black, n=20, bevel=.014)
    cyl((0, .07, -.482), (0, .07, -.484), .05, hole, n=16)
    for z in (-.28, -.05, .2):
        cyl((0, .07, z), (0, .07, z + .022), .061, black, n=18)
    cyl((0, .07, .1), (0, .07, .15), .0605, patch, n=18)
    cyl((0, .07, .155), (0, .07, .175), .0605, cobalt, n=18)
    box(0, .0, -.22, .05, .02, .16, black, .008)
    wire([(.0, .015, -.36), (.03, -.08, -.2), (.03, -.08, .0), (.0, .015, .28)], .008, black, 4)
    # Command launch unit: a big box on the left with two lenses.
    solid([(x, y, z) for x in (.045, .19) for y, z in ((-.02, -.06), (.15, -.06), (.165, -.02), (.165, .14), (-.02, .14))], black, .012)
    box(.115, .172, .04, .1, .014, .12, frame_, .004)
    cyl((.12, .11, .13), (.12, .11, .2), .044, black, .048, n=16)
    cyl((.12, .11, .2), (.12, .11, .204), .038, glowline, n=16)
    cyl((.12, .11, .203), (.12, .11, .207), .031, visor, n=16)
    cyl((.12, .022, .135), (.12, .022, .15), .02, visor, n=10)
    cyl((.1, .1, -.06), (.1, .1, -.12), .03, black, .036, n=12)
    for s, x in ((1, .2), (-1, .03)):
        solid([(x + a * .013, y, z) for a in both for y, z in ((-.01, .02), (-.01, .06), (-.12, .0), (-.12, .038))], black, .005)
bone('round')
with placed(GUN[0], GUN[1] + .07, GUN[2]):
    cyl((0, 0, .36), (0, 0, .47), .05, drabgreen, n=14)
    ball(0, 0, .47, .05, .05, .045, visor, 14, 8)
finish('ld-javelin', 768)
