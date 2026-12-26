"""Zeus, the siege tank: a citadel on four track units built around one
electromagnetic cannon, two rails longer than the hull with the charge held
in banks on either side."""
from ld_fleet import *

def pod(z, first):
    """One of four track units, each driven by its own hub."""
    wheels(.86, .19, [z + .27, z, z - .27], .155, disc(.24), first)
    wheels(.86, .4, [z - .46], .13, hubdrive(.26), first + 6)
    wheels(.86, .4, [z + .46], .13, disc(.22), first + 8)


pod(.86, 0)
pod(-.86, 10)
path = []
for i in range(7):
    a = .7 + (math.pi - .7) * i / 6
    path.append((1.32 + .146 * math.sin(a), .4 - .146 * math.cos(a)))
for i in range(7):
    a = math.pi + (math.pi - .7) * i / 6
    path.append((.4 + .146 * math.sin(a), .4 - .146 * math.cos(a)))
path += [(.52, .036), (.86, .036), (1.2, .036)]
with copied(shift(z=-1.72)):
    with mirrored():
        belt(1, .86, path, .38, 30, pad)
bone('body')
# A narrow keel carries the weight; armoured boots cover each track unit.
slab([(.62, .3, 1.2), (.62, .3, -1.3), (.62, .56, 1.5), (.6, .8, .9), (.6, .84, -1.3), (.6, .56, -1.5)], graphite, .02)
slab([(.7, .62, 1.3), (.42, .56, 1.6), (.72, .92, .4), (.44, .9, .8), (.72, .94, -1.3), (.72, .62, -1.46)], hull_, .025)
slab([(.34, .585, 1.605), (.24, .86, .98), (.34, .57, 1.605), (.24, .91, .94)], cobalt, .006)
for s in both:
    for q in both:
        z = q * .86
        solid([(s * x, y, z + c) for x, y, c in ((.62, .6, .66), (.62, .6, -.66), (1.12, .58, .62), (1.12, .58, -.62), (.66, .8, .46), (.66, .8, -.46), (1.04, .78, .42), (1.04, .78, -.42), (1.14, .42, .3), (1.14, .42, -.3), (.62, .52, .68), (.62, .52, -.68))], hull_, .022)
        solid([(s * x, y, z + c) for x, y, c in ((1.125, .57, .34), (1.125, .57, -.34), (1.15, .43, .2), (1.15, .43, -.2), (1.05, .76, .26), (1.05, .76, -.26), (1.14, .57, .34), (1.14, .57, -.34), (1.165, .43, .2), (1.165, .43, -.2), (1.065, .77, .26), (1.065, .77, -.26))], cobalt if q > 0 else grey, .006)
        wire([(s * 1.128, .6, z + .56), (s * 1.128, .6, z - .56)], .014, glow, 4)
        box(s * .86, .81, z, .22, .03, .5, graphite, .008)
        vent(s * .86, .83, z, .16, .4, 5)
    # Pistons and a sponson in the gap between the units.
    cyl((s * .66, .5, 0), (s * .98, .46, .3), .05, steel, n=9)
    cyl((s * .66, .5, 0), (s * .98, .46, -.3), .05, steel, n=9)
    solid([(s * a, y, z) for a, y, z in ((.66, .4, .2), (.66, .4, -.2), (.92, .5, .14), (.92, .5, -.14), (.66, .84, .18), (.66, .84, -.18), (.9, .72, .12), (.9, .72, -.12))], graphite, .015)
    box(s * .925, .61, 0, .02, .1, .16, blue)
    lightbar(s * .52, .66, 1.5, .24, yaw=s * .55)
    lens(s * .36, .64, 1.565, .045, amber, pitch=-.2)
    box(s * .42, .66, -1.475, .4, .13, .06, graphite, .01)
    box(s * .42, .66, -1.51, .32, .07, .02, hot, .004)
    vent(s * .42, .95, -1.06, .44, .4, 5)
box(0, .95, -1.06, .3, .07, .5, grey, .02)
for x in (-.12, 0, .12):
    box(x, .93, .62, .08, .035, .03, visor, .004)
cyl((0, .9, -.2), (0, .98, -.2), .74, graphite, n=28)

bone('turret', (0, .96, -.2))
# A low broad keep split down the middle, where the breech of the gun lies.
slab([(.5, .98, .74), (.78, .98, .3), (.8, .98, -.82), (.46, 1.1, .84), (.88, 1.12, .3), (.88, 1.12, -.9), (.6, .98, -1.06)], hull_, .025)
for s in both:
    # Brow plates and cheeks beside the breech.
    solid([(s * a, y, z) for a, y, z in ((.3, 1.08, .8), (.86, 1.1, .3), (.3, 1.08, -.9), (.86, 1.1, -.86), (.3, 1.5, .3), (.62, 1.5, .06), (.3, 1.54, -.86), (.62, 1.5, -.82))], hull_, .025)
    solid([(s * a, y, z) for a, y, z in ((.36, 1.13, .775), (.36, 1.46, .37), (.6, 1.13, .56), (.52, 1.46, .2), (.37, 1.15, .8), (.37, 1.48, .395), (.615, 1.15, .585), (.535, 1.48, .225))], cobalt, .006)
    wire([(s * .885, 1.11, .28), (s * .885, 1.11, -.88)], .015, glow, 4)
    # Banks that hold the charge, bare and glowing between their clamps.
    solid([(s * a, y, z) for a, y, z in ((.8, 1.06, -.78), (1.02, 1.06, -.74), (.78, 1.36, -.78), (.98, 1.36, -.74), (.8, 1.06, .22), (1.02, 1.06, .16), (.78, 1.36, .14), (.98, 1.36, .1))], graphite, .02)
    for i in range(4):
        z = .02 - i * .22
        cyl((s * .98, 1.21, z - .075), (s * .98, 1.21, z + .075), .115, blue, n=14)
        for d in (-.09, .09):
            cyl((s * .98, 1.21, z + d - .02), (s * .98, 1.21, z + d + .02), .14, hull_, n=14, bevel=.006)
    solid([(s * a, y, z) for a, y, z in ((.74, 1.36, .12), (1.0, 1.36, .06), (.74, 1.36, -.76), (1.0, 1.36, -.74), (.76, 1.46, .02), (.92, 1.44, .0), (.76, 1.46, -.7), (.92, 1.44, -.68))], cobalt, .012)
    tubes(s * .7, 1.16, .5, s, 3, .9)
    # Heat sinks stand up behind like the back of a crown.
    for i in range(4):
        x = s * (.2 + i * .13)
        solid([(x + d, y, z) for d in (-.02, .02) for y, z in ((1.44, -.62), (1.44, -1.04), (1.82 - i * .07, -.86), (1.8 - i * .07, -1.08))], graphite if i % 2 else hull_, .006)
        box(x, 1.76 - i * .07, -1.06, .03, .1, .02, hot)
slab([(.56, 1.0, -1.02), (.56, 1.42, -.98), (.48, 1.04, -1.24), (.48, 1.36, -1.22)], graphite, .018)
for i in range(4):
    box(-.33 + i * .22, 1.2, -1.25, .17, .22, .02, grey, .004)
optic(-.44, 1.5, -.1, 1.25)
hatch(.44, 1.49, -.24, .13)
emblem(.45, 1.515, -.56, .1)
aerial(0, -.62, 1.5, -.72, .8, 'turret')
aerial(1, .62, 1.5, -.72, .6, 'turret')
bone('gun', (0, 1.34, .1), 'turret')
# Breech block as deep as a man, lit from inside.
slab([(.27, 1.14, -.72), (.27, 1.56, -.72), (.22, 1.68, -.6), (.22, 1.7, .3), (.27, 1.56, .52), (.27, 1.14, .52)], hull_, .025)
slab([(.2, 1.69, .22), (.2, 1.69, -.5), (.14, 1.735, .16), (.14, 1.735, -.44)], cobalt, .008)
for i in range(5):
    box(0, 1.742, -.36 + i * .11, .2, .016, .045, glow, .004)
solid([(s * a, y, z) for s in both for a, y, z in ((.33, 1.1, .46), (.33, 1.58, .4), (.29, 1.12, .84), (.29, 1.56, .84))], graphite, .025)
bone('barrel0', (0, 1.34, .8), 'gun', k=.46)
E = 3.05
for s in both:
    # Each rail is a girder: white armour outside, dark conductor inside.
    solid([(s * a, 1.34 + b, z) for a, b, z in ((.06, -.17, .6), (.06, .17, .6), (.25, -.12, .6), (.25, .12, .6), (.06, -.14, E - .3), (.06, .14, E - .3), (.2, -.09, E - .3), (.2, .09, E - .3))], hull_, .012)
    solid([(s * a, 1.34 + b, z) for a, b, z in ((.045, -.11, .6), (.045, .11, .6), (.09, -.11, .6), (.09, .11, .6), (.045, -.1, E), (.045, .1, E), (.09, -.1, E), (.09, .1, E))], graphite, .006)
    # Claws at the muzzle.
    solid([(s * a, 1.34 + b, z) for a, b, z in ((.07, -.15, E - .36), (.07, .15, E - .36), (.26, -.12, E - .3), (.26, .12, E - .3), (.09, -.11, E), (.09, .11, E), (.17, -.06, E + .02), (.17, .06, E + .02))], graphite, .012)
    solid([(s * a, 1.34 + b, z) for a, b, z in ((.262, -.07, E - .28), (.262, .07, E - .28), (.182, -.04, E - .02), (.182, .04, E - .02), (.272, -.07, E - .28), (.272, .07, E - .28), (.192, -.04, E - .02), (.192, .04, E - .02))], blue, .003)
    wire([(s * .252, 1.34, .9), (s * .212, 1.34, E - .4)], .014, glow, 4)
box(0, 1.34, (E + .5) / 2 + .05, .075, .05, E - .75, glow, .004)
for i, z in enumerate((.98, 1.34, 1.7, 2.06, 2.42)):
    # Coils clamp the rails together and shrink towards the muzzle.
    r = .33 - i * .021
    cyl((0, 1.34, z - .075), (0, 1.34, z + .075), r, cobalt if i % 2 else hull_, n=8, bevel=.012)
    cyl((0, 1.34, z - .03), (0, 1.34, z + .03), r * 1.045, blue, n=8)
    cyl((0, 1.34, z + .075), (0, 1.34, z + .11), r * .86, graphite, n=8)
finish('ld-zeus', scale=1.12)
