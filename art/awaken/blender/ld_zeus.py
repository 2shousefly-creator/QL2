"""Zeus, the siege tank: a hulk on two broad tracks under slabs of armour,
built around one electromagnetic cannon. Two rails as thick as a man run far
past the bow, clamped by coils, with the charge held in banks on the turret."""
from ld_fleet import *


def cleat(pitch, width):
    """Steel link with a deep grouser across it and a guide horn inside."""
    box(0, 0, 0, width, .05, pitch * .94, band, 0)
    box(0, -.04, 0, width * .98, .05, pitch * .32, steel, 0)
    solid([(a * .05, 0, z) for a in both for z in (-.045, .045)] + [(a * .02, .1, 0) for a in both], band, 0)


# ---------------------------------------------------------------- tracks
X, W = 1.17, .78
wheels(X, .345, [1.3, .78, .26, -.26, -.78, -1.3], .255, disc(W * .66), 0)
wheels(X, .62, [-1.87], .27, hubdrive(W * .74, 13), 12)
wheels(X, .68, [1.84], .24, disc(W * .62), 14)
path = []
for i in range(8):
    a = .62 + (math.pi - .62) * i / 7
    path.append((1.84 + .275 * math.sin(a), .68 - .275 * math.cos(a)))
for i in range(8):
    a = math.pi + (math.pi - .58) * i / 7
    path.append((-1.87 + .305 * math.sin(a), .62 - .305 * math.cos(a)))
path += [(-1.36, .064), (0, .064), (1.36, .064)]
with mirrored():
    belt(1, X, path, W, 48, cleat)

# ---------------------------------------------------------------- hull
bone('body')
# The hull is broader and longer than it was drawn at first, to look fit for
# the load on its back.
state['matrix'] = Matrix.Diagonal((1.17, 1.22, 1.12, 1))
slab([(.64, .26, 1.24), (.64, .26, -1.5), (.64, .6, 1.62), (.64, .98, 1.0), (.64, .98, -1.56), (.64, .56, -1.72)], graphite, .02)
# A ram of a bow: two thick plates meet in a ridge.
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.02, .66, 1.98), (.02, .5, 1.94), (.02, .3, 1.56), (.02, 1.06, .96), (.7, .64, 1.72), (.7, .46, 1.68), (.68, .3, 1.4), (.72, 1.06, .94))], hull_, .025)
    solid([(s * a, y, z) for a, y, z in ((.12, .73, 1.9), (.12, .97, 1.2), (.58, .7, 1.71), (.6, .96, 1.18), (.12, .76, 1.92), (.12, 1.0, 1.22), (.58, .73, 1.73), (.6, .99, 1.2))], cobalt, .008)
    solid([(s * a, y, z) for a, y, z in ((.1, .48, 1.95), (.6, .45, 1.74), (.1, .36, 1.82), (.6, .34, 1.6), (.1, .5, 2.02), (.62, .47, 1.81), (.1, .38, 1.9), (.62, .36, 1.68))], graphite, .01)
    for i in range(3):
        box(s * (.2 + i * .16), .43 - i * .006, 1.945 - i * .07, .07, .1, .03, hazard if i == 1 else steel, .006, yaw=s * .4)
solid([(s * a, y, z) for s in both for a, y, z in ((.05, .7, 2.03), (.05, .44, 1.99), (.03, 1.1, .95), (.05, .62, 1.9))], graphite, .01)
slab([(.7, .96, .98), (.72, 1.08, .92), (.72, 1.08, -1.5), (.7, .96, -1.66)], hull_, .02)

for s in both:
    # The guard over the track leaves its outer half bare, so that the links
    # are seen running from above. A beak hangs over the idler.
    solid([(s * a, y, z) for a, y, z in ((.66, .92, 1.34), (1.12, .92, 1.3), (.66, 1.12, 1.02), (1.08, 1.1, 1.0), (.66, 1.12, -1.44), (1.08, 1.1, -1.44), (.66, .92, -1.66), (1.12, .92, -1.62))], hull_, .025)
    solid([(s * a, y, z) for a, y, z in ((.7, .94, 1.4), (1.12, .94, 1.36), (.7, 1.09, 1.16), (1.1, 1.07, 1.14), (.74, .74, 1.96), (1.08, .74, 1.93), (.72, .88, 1.92), (1.1, .87, 1.89))], hull_, .02)
    solid([(s * a, y, z) for a, y, z in ((.78, .92, 1.84), (1.04, .915, 1.82), (.78, 1.06, 1.36), (1.04, 1.05, 1.34), (.78, .95, 1.86), (1.04, .945, 1.84), (.78, 1.09, 1.38), (1.04, 1.08, 1.36))], cobalt, .006)
    lightbar(s * .91, .81, 1.95, .28, yaw=s * .06, h=.035)
    # Armoured brackets reach over the track and carry short side plates.
    for i in range(4):
        z = .92 - i * .64
        solid([(s * a, y, z + c * w) for a, y, w in ((1.06, 1.1, .2), (1.4, 1.02, .16), (1.06, .98, .2), (1.4, .94, .16)) for c in both], hull_ if i % 2 else grey, .012)
        solid([(s * a, y, z + c * w) for a, y, w in ((1.36, 1.03, .24), (1.43, .99, .24), (1.45, .7, .2), (1.4, .7, .2)) for c in both], cobalt if i % 2 == 0 else hull_, .015)
        cyl((s * 1.43, .84, z), (s * 1.47, .84, z), .045, steel, n=8)
    wire([(s * 1.125, 1.06, 1.16), (s * 1.125, 1.06, -1.5)], .02, glow, 4)
    # Intakes and stowage along the sponson.
    vent(s * .9, 1.12, -1.2, .3, .44, 6)
    box(s * .9, 1.15, .74, .26, .07, .4, grey, .015)
    box(s * .9, 1.19, .74, .17, .02, .26, graphite, .006)
    # Reactor exhausts glow at the stern.
    cyl((s * .34, .74, -1.62), (s * .34, .74, -1.86), .2, graphite, .23, n=12, bevel=.015)
    cyl((s * .34, .74, -1.85), (s * .34, .74, -1.865), .17, hot, n=12)
    for q in (-.08, 0, .08):
        box(s * .34, .74 + q, -1.87, .36, .022, .02, steel)
    solid([(s * a, y, z) for a, y, z in ((.66, .8, -1.6), (1.12, .8, -1.6), (.66, 1.0, -1.84), (1.1, 1.0, -1.82), (.66, 1.08, -1.6), (1.1, 1.06, -1.6), (.66, .84, -1.86), (1.12, .84, -1.84))], graphite, .015)
    box(s * .88, .93, -1.86, .28, .06, .02, hot, .004)
    lens(s * .46, .82, 1.6, .05, amber, pitch=-.4)
vent(0, 1.09, -1.32, .86, .34, 6)
cyl((0, 1.06, -.22), (0, 1.16, -.22), .92, graphite, n=30)
cyl((0, 1.1, -.22), (0, 1.13, -.22), .95, blue, n=30)

# ---------------------------------------------------------------- turret
K, RING = .9, (0, 1.3, -.3)


def lifted(y, z):
    return 0, RING[1] + (y - 1.16) * K, RING[2] + (z + .22) * K


state['matrix'] = Matrix.Translation(P(*lifted(0, 0))) @ Matrix.Scale(K, 4)
bone('turret', RING)
slab([(.6, 1.18, .8), (.98, 1.18, .34), (1.02, 1.18, -1.1), (.7, 1.18, -1.46), (.62, 1.36, .84), (1.1, 1.38, .3), (1.12, 1.38, -1.1), (.74, 1.38, -1.5), (.6, 1.84, .1), (.78, 1.84, -1.0), (.6, 1.8, -1.3)], hull_, .03)
for s in both:
    # Cheeks: a second skin standing off the first with light in the gap.
    solid([(s * a, y, z) for a, y, z in ((.4, 1.2, 1.12), (1.1, 1.2, .5), (.4, 1.2, 1.0), (1.04, 1.2, .4), (.4, 1.74, .6), (.86, 1.74, .22), (.4, 1.74, .48), (.8, 1.74, .12), (.4, 1.42, 1.1), (1.13, 1.42, .46))], hull_, .02)
    solid([(s * a, y, z) for a, y, z in ((.5, 1.46, 1.04), (1.02, 1.46, .575), (.5, 1.69, .72), (.86, 1.69, .37), (.5, 1.48, 1.07), (1.02, 1.48, .605), (.5, 1.71, .75), (.86, 1.71, .4))], cobalt, .008)
    wire([(s * 1.1, 1.37, .28), (s * 1.12, 1.37, -1.09), (s * .75, 1.37, -1.49)], .022, glow, 4)
    box(s * .76, 1.3, .84, .2, .07, .04, visor, .01, yaw=s * .72)
    # Banks that hold the charge, bare and glowing between their clamps.
    solid([(s * a, y, z) for a, y, z in ((1.0, 1.26, -1.06), (1.32, 1.28, -1.0), (.96, 1.72, -1.06), (1.24, 1.68, -1.0), (1.0, 1.26, .2), (1.32, 1.28, .1), (.96, 1.72, .08), (1.24, 1.68, .02))], graphite, .025)
    for i in range(4):
        z = -.06 - i * .27
        cyl((s * 1.22, 1.5, z - .09), (s * 1.22, 1.5, z + .09), .18, blue, n=16)
        for d in (-.115, .115):
            cyl((s * 1.22, 1.5, z + d - .028), (s * 1.22, 1.5, z + d + .028), .215, hull_ if i % 2 else steel, n=16, bevel=.008)
    solid([(s * a, y, z) for a, y, z in ((.86, 1.74, .04), (1.24, 1.72, -.04), (.86, 1.74, -1.06), (1.24, 1.72, -1.02), (.88, 1.86, -.1), (1.12, 1.83, -.12), (.88, 1.86, -.96), (1.12, 1.83, -.96))], cobalt, .015)
    tubes(s * .86, 1.8, .2, s, 4, .8)
    # Heat sinks stand up behind like the back of a crown.
    for i in range(5):
        x, h = s * (.16 + i * .15), 2.36 - i * .1
        solid([(x + d, y, z) for d in (-.028, .028) for y, z in ((1.7, -.86), (1.6, -1.44), (h, -1.16), (h - .04, -1.5))], graphite if i % 2 else hull_, .008)
        box(x, h - .12, -1.47, .04, .2, .025, hot)
        box(x, h - .02, -1.32, .06, .03, .3, cobalt if i % 2 == 0 else steel, .005)
slab([(.68, 1.22, -1.44), (.68, 1.64, -1.38), (.56, 1.26, -1.74), (.56, 1.56, -1.72)], graphite, .02)
for i in range(4):
    box(-.39 + i * .26, 1.41, -1.75, .2, .26, .025, grey, .005)
    box(-.39 + i * .26, 1.41, -1.766, .1, .16, .01, blue)
optic(-.62, 1.85, -.3, 1.5)
hatch(.6, 1.84, -.36, .17)
emblem(.62, 1.88, -.74, .13)

# ---------------------------------------------------------------- cannon
H = 1.56
bone('gun', lifted(H, .1), 'turret')
# Breech block taller than a man, lit from inside.
slab([(.36, H - .3, -.96), (.36, H + .28, -.96), (.28, H + .46, -.8), (.28, H + .48, .34), (.36, H + .3, .62), (.36, H - .3, .62)], hull_, .03)
slab([(.25, H + .47, .24), (.25, H + .47, -.7), (.18, H + .53, .16), (.18, H + .53, -.62)], cobalt, .01)
for i in range(6):
    box(0, H + .538, -.52 + i * .13, .26, .02, .06, glow, .004)
solid([(s * a, y, z) for s in both for a, y, z in ((.46, H - .34, .52), (.46, H + .34, .42), (.4, H - .32, 1.0), (.4, H + .32, 1.0), (.5, H, .5))], graphite, .03)
for s in both:
    box(s * .43, H, .8, .05, .3, .22, cobalt, .012)
    cyl((s * .3, H + .36, .5), (s * .3, H + .22, 1.06), .05, steel, n=10)
bone('barrel0', lifted(H, .96), 'gun', k=.56)
E = 3.72
for s in both:
    # Each rail is a girder: white armour outside, dark conductor inside.
    solid([(s * a, H + b, z) for a, b, z in ((.09, -.26, .8), (.09, .26, .8), (.37, -.18, .8), (.37, .18, .8), (.09, -.21, E - .42), (.09, .21, E - .42), (.3, -.14, E - .42), (.3, .14, E - .42))], hull_, .016)
    solid([(s * a, H + b, z) for a, b, z in ((.065, -.17, .8), (.065, .17, .8), (.14, -.17, .8), (.14, .17, .8), (.065, -.15, E), (.065, .15, E), (.14, -.15, E), (.14, .15, E))], graphite, .008)
    # Claws at the muzzle.
    solid([(s * a, H + b, z) for a, b, z in ((.1, -.27, E - .56), (.1, .27, E - .56), (.44, -.2, E - .5), (.44, .2, E - .5), (.13, -.19, E + .02), (.13, .19, E + .02), (.28, -.1, E + .06), (.28, .1, E + .06))], graphite, .018)
    solid([(s * a, H + b, z) for a, b, z in ((.445, -.11, E - .46), (.445, .11, E - .46), (.3, -.06, E), (.3, .06, E), (.46, -.11, E - .46), (.46, .11, E - .46), (.315, -.06, E), (.315, .06, E))], blue, .004)
    wire([(s * .375, H, 1.1), (s * .31, H, E - .55)], .02, glow, 4)
    for q in both:
        solid([(s * a, H + q * b, z) for a, b, z in ((.12, .25, 1.3), (.2, .25, 1.3), (.12, .21, E - .6), (.18, .21, E - .6), (.12, .29, 1.34), (.2, .29, 1.34), (.12, .24, E - .62), (.18, .24, E - .62))], cobalt, .006)
box(0, H, (E + .7) / 2 + .05, .11, .08, E - .95, glow, .005)
for i, z in enumerate((1.22, 1.66, 2.1, 2.54, 2.98)):
    # Coils clamp the rails together and shrink towards the muzzle.
    r = .53 - i * .03
    cyl((0, H, z - .11), (0, H, z + .11), r, cobalt if i % 2 else hull_, n=8, bevel=.02)
    cyl((0, H, z - .042), (0, H, z + .042), r * 1.05, blue, n=8)
    cyl((0, H, z + .11), (0, H, z + .16), r * .87, graphite, n=8)
state['matrix'] = Matrix()
for i, h in enumerate((.95, .7)):
    aerial(i, (i * 2 - 1) * .77, 1.91, -.98, h, 'turret')
finish('ld-zeus')
