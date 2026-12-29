"""AbramsX, the heaviest machine on the field: a broad hull on wide tracks,
armour bolted on in thick blocks and a turret as wide as the hull, with two
great cheeks that close round the gun."""
from ld_fleet import *

matte = material('matte', 0xbcc6cf, .5, wear=.28, bare=0x8f989d, dust=.12, dust_top=.8, grime=.32, edge=.011, noise_scale=6, plates=(.56, .012), under=(0x24364f, .46))
gun_ = material('gunmetal', 0x46525e, .46, wear=.45, bare=0xaab4bb, dust=.16, grime=.35, edge=.01, noise_scale=7, plates=(.4, .01))
zs = [1.24, .83, .42, .01, -.4, -.81, -1.22]
bandtrack(.87, .46, zs, .2, (1.72, .5, .18), (-1.66, .5, .2), 54)
bone('body')
slab([(.64, .22, 1.44), (.64, .22, -1.6), (.64, .56, 1.9), (.64, .6, -1.9)], graphite, .02)
# Bow: a thick lower plate, a knife edge and a broad glacis up to the deck.
slab([(.62, .32, 1.62), (.62, .58, 1.98), (.6, .68, 2.04), (.62, .76, 1.96), (.72, .97, 1.02), (.72, .97, .6), (.62, .34, .9)], matte, .024)
slab([(.5, .36, 1.69), (.5, .55, 1.965), (.5, .34, 1.73), (.5, .54, 2.0)], gun_, .014)
for s in both:
    # Shoulders over the tracks.
    solid([(s * a, y, z) for a, y, z in ((.6, .7, 1.78), (1.12, .68, 1.74), (.6, .8, 1.74), (1.1, .77, 1.7), (.6, .97, 1.04), (1.1, .95, 1.04), (.6, .7, -1.88), (1.12, .68, -1.86), (.6, .99, -1.8), (1.08, .97, -1.8))], matte, .02)
    # Add-on armour on the glacis: two raised plates with a slot between.
    solid([(s * a, y, z) for a, y, z in ((.07, .765, 1.93), (.56, .765, 1.93), (.07, .955, 1.1), (.6, .955, 1.1), (.09, .835, 1.9), (.54, .835, 1.9), (.09, 1.01, 1.12), (.57, 1.01, 1.12))], matte, .016)
    solid([(s * a, y, z) for a, y, z in ((.16, .855, 1.78), (.46, .855, 1.78), (.16, .945, 1.42), (.48, .945, 1.42), (.16, .863, 1.78), (.46, .863, 1.78), (.16, .953, 1.42), (.48, .953, 1.42))], cobalt, .004)
    for x, y, z in ((.13, .865, 1.86), (.5, .865, 1.86), (.13, 1.02, 1.17), (.53, 1.02, 1.17)):
        cyl((s * x, y - .02, z), (s * x, y + .012, z), .022, steel, n=6)
    # Skirts: five blocks a hand thick, proud of the tracks.
    for i in range(5):
        z0, z1 = 1.66 - i * .7, 1.66 - i * .7 - .66
        deep = .2 if i < 3 else .15
        low, cut = (.4, .06) if i else (.48, .12)
        solid([(s * a, y, z) for a, y, z in ((1.09, low - .04, z0 - cut), (1.09, low - .04, z1), (1.09, .95, z0), (1.09, .95, z1), (1.1 + deep, low + .06, z0 - .05 - cut), (1.1 + deep, low + .06, z1 + .04), (1.1 + deep, .8, z0 - .04), (1.1 + deep, .8, z1 + .04), (1.14, .97, z0 - .02), (1.14, .97, z1 + .02))], cobalt if i == 1 else matte if i != 3 else grey, .02)
        x = 1.1 + deep
        if i != 1:
            solid([(s * a, y, z) for a in (x - .005, x + .012) for y in (low + .12, .72) for z in (z0 - .14 - cut * .5, z1 + .12)], gun_ if i % 2 == 0 else graphite, .006)
        for z in (z0 - .085 - cut * .5, z1 + .075):
            for y in (low + .11, .75):
                cyl((s * (x - .01), y, z), (s * (x + .02), y, z), .02, steel, n=6)
        box(s * 1.185, .905, (z0 + z1) / 2, .016, .022, .42, blue, roll=-s * .55)
    # Headlights sunk in armoured housings.
    with placed(s * .86, .79, 1.7, s * .06, pitch=-.12):
        solid([(q * a, y, z) for q in both for a, y, z in ((.2, -.04, .08), (.2, .07, .06), (.2, -.04, -.12), (.17, .1, -.1))], gun_, .012)
        box(0, .015, .076, .3, .05, .02, glow, .004)
    # Tow eyes.
    solid([(s * a, y, z) for a in (.3, .4) for y, z in ((.4, 1.78), (.52, 1.95), (.42, 1.9), (.5, 2.06))], graphite, .012)
    turned(s * .35, .46, 2.04, [(-.022, .04), (-.022, .07), (.022, .07), (.022, .04)], hazard, 12, cap=False)
    # Stowage along the deck, engine grilles, tail lights.
    box(s * .92, 1.0, .2, .28, .1, .74, grey, .018)
    box(s * .92, 1.058, .2, .2, .012, .6, graphite, .004)
    lightbar(s * .86, .82, -1.89, .3, yaw=math.pi, mat=hot)
    with placed(s * .93, .5, -1.93):
        box(0, 0, 0, .2, .3, .03, tyre, .006)
    cyl((s * .36, .42, -1.88), (s * .36, .42, -1.98), .05, graphite, n=10)
# Raised engine house with two deep grilles.
slab([(.96, .96, -.98), (.88, 1.1, -1.12), (.88, 1.1, -1.82), (.94, .96, -1.93), (.86, .62, -1.94), (.9, .7, -1.1)], matte, .02)
for s in both:
    vent(s * .45, 1.11, -1.6, .74, .4, 6)
    solid([(s * a, y, z) for a, y, z in ((.1, .68, -1.95), (.8, .68, -1.95), (.1, .92, -1.95), (.8, .92, -1.95), (.12, .7, -1.99), (.78, .7, -1.99), (.12, .9, -1.99), (.78, .9, -1.99))], graphite, .008)
    for i in range(5):
        box(s * .45, .725 + i * .038, -1.995, .62, .018, .03, grey, pitch=.5)
box(0, .8, -1.97, .14, .26, .06, gun_, .012)

# Turret: as wide as the hull, tall, with a deep bustle.
bone('turret', (0, .98, -.08))
cyl((0, .94, -.08), (0, 1.05, -.08), .82, graphite, n=36)
slab([(.3, 1.03, .7), (.88, 1.03, .3), (.9, 1.03, -1.1), (.78, 1.1, -1.52), (.3, 1.56, .5), (.74, 1.6, .1), (.76, 1.6, -1.06), (.68, 1.54, -1.5)], matte, .024)
for s in both:
    # The cheeks: great wedges with their edge halfway up.
    solid([(s * a, y, z) for a, y, z in ((.27, 1.03, 1.16), (.96, 1.03, .58), (1.02, 1.03, .06), (.27, 1.03, .3), (.27, 1.22, 1.34), (1.04, 1.22, .7), (1.12, 1.22, .06), (.27, 1.6, .84), (.8, 1.63, .34), (.86, 1.64, -.04), (.27, 1.64, .2))], matte, .026)
    # Dark sensor field let into the sloping face, a thin eye along the edge.
    solid([(s * a, y, z) for a, y, z in ((.35, 1.3, 1.17), (.87, 1.3, .74), (.35, 1.54, .895), (.735, 1.55, .5), (.35, 1.325, 1.2), (.885, 1.325, .765), (.35, 1.56, .925), (.75, 1.57, .53))], carbon, .008)
    solid([(s * a, y, z) for a, y, z in ((.4, 1.35, 1.12), (.8, 1.35, .79), (.4, 1.39, 1.07), (.785, 1.39, .755), (.4, 1.365, 1.165), (.81, 1.365, .825), (.4, 1.405, 1.12), (.795, 1.405, .79))], blue, .004)
    with placed(s * .56, 1.475, .82, s * .7, pitch=-.72):
        box(0, 0, 0, .2, .1, .05, graphite, .008)
        box(0, 0, .024, .13, .05, .012, glow, .003)
    # Flank blocks, the middle one in cobalt.
    for i, (z0, z1, w) in enumerate(((.02, -.42, 1.13), (-.45, -.87, 1.12), (-.9, -1.3, 1.06))):
        solid([(s * a, y, z) for a, y, z in ((.84, 1.06, z0), (.84, 1.06, z1), (.76, 1.57, z0), (.76, 1.57, z1), (w - .05, 1.09, z0 - .01), (w - .05, 1.09, z1 + .01), (w, 1.24, z0 - .01), (w, 1.24, z1 + .01), (w - .16, 1.55, z0 - .02), (w - .16, 1.55, z1 + .02))], cobalt if i == 1 else matte, .018)
        for z in (z0 - .07, z1 + .07):
            cyl((s * (w - .06), 1.17, z), (s * (w - .005), 1.17, z), .02, steel, n=6)
    # Active protection: a launcher and a radar plate on each shoulder.
    with placed(s * .83, 1.68, -.26, roll=-s * .32):
        box(0, 0, 0, .2, .16, .42, gun_, .018)
        for z in (-.12, .0, .12):
            cyl((s * .09, .02, z), (s * .108, .02, z), .045, hole, n=10)
        box(0, .086, 0, .1, .012, .3, glow, .003)
    with placed(s * .7, 1.7, .3, s * .62, pitch=-.2):
        box(0, 0, 0, .22, .17, .05, graphite, .01)
        box(0, 0, .027, .16, .11, .01, visor, .002)
    tubes(s * .92, 1.5, -1.12, s, 4, 1.5)
    # Blow-out panels over the magazine.
    box(s * .33, 1.6, -1.2, .5, .035, .44, sand, .01)
    for x, z in ((.12, -1.02), (.54, -1.02), (.12, -1.38), (.54, -1.38)):
        cyl((s * x, 1.6, z), (s * x, 1.63, z), .02, steel, n=6)
# Bustle rack with its load.
for y in (1.14, 1.3, 1.46):
    wire([(.72, y, -1.46), (.72, y, -1.8), (-.72, y, -1.8), (-.72, y, -1.46)], .018, graphite, 6)
for x in (-.72, -.36, 0, .36, .72):
    cyl((x, 1.1, -1.8), (x, 1.5, -1.8), .016, graphite, n=6)
box(0, 1.12, -1.64, 1.42, .025, .32, graphite, .004)
box(-.46, 1.27, -1.64, .42, .26, .26, gun_, .016)
box(.03, 1.25, -1.64, .46, .22, .26, sand, .02)
box(.48, 1.28, -1.64, .36, .28, .26, matte, .016)
box(-.46, 1.405, -1.64, .3, .012, .16, cobalt, .003)
emblem(0, 1.605, -.62, .21)
hatch(.36, 1.6, -.5, .17, gun_)
aerial(0, .62, 1.56, -1.46, .95, 'turret')
aerial(1, -.62, 1.56, -1.46, .95, 'turret')
# Commander's panorama on an armoured drum.
cyl((.4, 1.6, .0), (.4, 1.7, .0), .15, graphite, .13, n=20)
solid([(.4 + q * a, y, z) for q in both for a, y, z in ((.13, 1.69, -.16), (.13, 1.69, .14), (.1, 1.86, -.14), (.1, 1.86, .07), (.13, 1.76, .17))], gun_, .014)
box(.4, 1.782, .152, .18, .07, .02, glow, .004, pitch=-.3)
box(.4, 1.866, -.04, .12, .014, .12, matte, .003)
# Mantlet and gun.
bone('gun', (0, 1.3, .64), 'turret')
slab([(.25, 1.06, .66), (.25, 1.55, .54), (.25, 1.1, 1.2), (.25, 1.5, 1.06), (.2, 1.13, 1.5), (.2, 1.46, 1.46)], gun_, .022)
box(.155, 1.42, 1.5, .07, .07, .03, glow, .004)
bone('barrel0', (0, 1.3, 1.3), 'gun', k=.38)
rows = []
for z, r in ((1.3, .21), (1.72, .2), (1.74, .172), (2.42, .158), (2.44, .14), (2.96, .13)):
    rows.append([(r * math.cos(TAU * (i + .5) / 8), 1.3 + r * math.sin(TAU * (i + .5) / 8), z) for i in range(8)])
surface(rows, matte, bevel=.006)
for z, r, w in ((1.73, .214, .03), (2.43, .173, .03)):
    cyl((0, 1.3, z - w), (0, 1.3, z + w), r, cobalt, n=8)
cyl((0, 1.3, 1.98), (0, 1.3, 2.2), .192, gun_, .186, n=8)
cyl((0, 1.3, 2.94), (0, 1.3, 3.12), .09, graphite, n=14)
solid([(q * a, 1.3 + p * b, z) for q in both for p in both for a, b, z in ((.182, .104, 3.08), (.126, .15, 3.08), (.172, .096, 3.48), (.118, .142, 3.48))], graphite, .012)
for i in range(3):
    for q in both:
        box(q * .17, 1.3, 3.16 + i * .115, .034, .136, .06, hole)
        box(0, 1.3 + q * .138, 3.16 + i * .115, .126, .034, .055, hole)
cyl((0, 1.3, 3.479), (0, 1.3, 3.484), .08, hole, n=14)
mark(0, 0, 0, 1.3, 3.52)
# Remote heavy machine gun behind a shield.
bone('ring1', (-.4, 1.62, -.16), 'turret')
cyl((-.4, 1.59, -.16), (-.4, 1.7, -.16), .17, graphite, .15, n=20)
solid([(-.4 + q * a, y, z) for q in both for a, y, z in ((.11, 1.7, -.3), (.11, 1.7, .0), (.08, 1.88, -.27), (.08, 1.88, -.04))], matte, .012)
solid([(-.4 + q * a, y, z) for q in both for a, y, z in ((.2, 1.72, .04), (.2, 1.72, .07), (.16, 1.98, -.02), (.16, 1.98, .01))], gun_, .008)
box(-.565, 1.86, -.12, .11, .13, .2, grey, .012)
box(-.565, 1.875, -.015, .07, .07, .012, glow, .002)
bone('tilt1', (-.4, 1.93, -.16), 'ring1')
machinegun(-.4, 1.94, -.12, .86)
mark(1, 0, -.4, 1.95, .8)
finish('ld-abrams', scale=1.06)
