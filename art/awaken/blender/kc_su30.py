"""Su-30MK2, the heavy fighter: a drooping cobra's nose, two seats under one
long canopy, a blended wing, two engines far apart and twin fins."""
from kc_air import *

coat = material('coat', 0x58713f, .5, wear=.4, dust=.05, dust_top=.2, camo=0xa9925a, camo2=0x33452f, camo_scale=1.25, grime=.35, edge=.01, noise_scale=6, plates=(.36, .007))
pale = material('pale', 0x9fb0b4, .55, wear=.4, dust=.05, dust_top=-9, grime=.4, noise_scale=6)
radome = material('radome', 0xd9dcd2, .5, wear=.3, dust=.05, grime=.35, edge=.01)
burnt = material('burnt', 0x7a6c60, .32, wear=.6, bare=0xb9a895, dust=0, grime=.6, noise_scale=9)
bone('body')
# Drooped radome, neck and the spine that melts into the wing.
skinned([(2.62, 0, -.1, .008, .008), (2.5, 0, -.095, .035, .035), (2.28, 0, -.07, .09, .088), (2.05, 0, -.035, .13, .13)], radome, 20)
skinned([(2.05, 0, -.035, .132, .132), (1.7, 0, .02, .17, .175), (1.3, 0, .07, .19, .2), (.9, 0, .1, .2, .2), (.4, 0, .12, .22, .17), (-.3, 0, .12, .24, .14), (-.9, 0, .1, .2, .11), (-1.5, 0, .07, .1, .08), (-1.95, 0, .06, .055, .055), (-2.12, 0, .06, .03, .035)], coat, 20)
cyl((0, -.1, 2.6), (0, -.115, 2.78), .008, dark, n=6)
# Blended centre section with its curved root in front of the wing.
slab([(.12, .06, 1.62), (.12, .1, 1.5), (.34, .04, .92), (.33, .1, .84), (.62, .03, .42), (.6, .12, .34), (.62, .02, -1.1), (.6, .11, -1.05), (.3, .0, -1.4), (.3, .12, -1.34)], coat, .012)
for s in both:
    # Box intakes slung below, long nacelles and bare metal nozzles.
    skinned([(.82, s * .36, -.16, .145, .125, 6), (.6, s * .36, -.15, .155, .145, 5), (-.2, s * .36, -.1, .17, .165, 4), (-1.0, s * .36, -.03, .165, .165), (-1.36, s * .36, .0, .15, .15)], pale, 20)
    solid([(s * .36 + a * .125, y, .838) for a in both for y in (-.27, -.05)] + [(s * .36 + a * .1, y, .8) for a in both for y in (-.25, -.07)], hole)
    solid([(s * .36 + a * .15, y, z) for a in both for y, z in ((-.03, .93), (-.055, .82), (-.03, .8), (-.01, .9))], coat, .005)
    cyl((s * .36, .0, -1.32), (s * .36, .0, -1.58), .148, burnt, .118, n=22)
    cyl((s * .36, .0, -1.56), (s * .36, .0, -1.585), .1, hole, n=18)
    for i in range(14):
        a = TAU * i / 14
        solid([(s * .36 + r * math.cos(a + d), r * math.sin(a + d), z) for d in (-.17, .17) for r, z in ((.15, -1.34), (.157, -1.34), (.121, -1.57), (.127, -1.57))], burnt)
    # Swept wing, flaps, slats, and the red band outside the pylons.
    wing_ = [(.5, .5), (.5, -.86), (1.52, -.98), (1.52, -.62)]
    solid([(s * x, y + d, z) for (x, z), y in zip(wing_, (.05, .05, .055, .055)) for d in ((-.032, .032) if x < 1 else (-.012, .012))], coat, .006)
    for a, b in ((.56, .98), (1.02, 1.46)):
        t = lambda x: -.86 - .12 * (x - .5) / 1.02
        solid([(s * x, .05 + d, t(x) + q) for x in (a, b) for q, d in ((.0, -.02), (.0, .02), (-.12, 0))], pale if a > 1 else coat, .003)
    solid([(s * x, .054 + d, z) for x, z in ((1.24, -.31), (1.24, -.95), (1.36, -.445), (1.36, -.965)) for d in (-.021, .021)], red, .003)
    # Missiles: short ones on the tips, long ones on the outer pylons.
    cyl((s * 1.545, .055, -1.02), (s * 1.545, .055, -.5), .016, dark, n=8)
    for n, x, y, z0, l, r in ((0, 1.585, .055, -1.04, .74, .034), (2, 1.12, -.06, -.84, .92, .042)):
        if n:
            box(s * x, .0, z0 + .42, .026, .08, .42, dark, .005)
        load(0, n + (s < 0), s * x, y, z0 + l / 2)
        missile(s * x, y, z0, l, r, radome, radome)
        for z in (.3, .72):
            cyl((s * x, y, z0 + l * z), (s * x, y, z0 + l * z + .02), r * 1.05, dark if z < .5 else yellow, n=9)
        bone('body')
        mark(0, n + (s < 0), s * x, y, z0 + l)
    # Kh-29 for the ground, fat and heavy, on the inner pylon and beneath the
    # intakes.
    for n, x, y, z in ((0, .76, -.13, 0), (2, .36, -.385, .1)):
        box(s * x, y + .13 if not n else -.27, z - .12, .035, .1, .5, dark, .006)
        load(1, n + (s < 0), s * x, y, z - .1)
        cyl((s * x, y, z - .58), (s * x, y, z + .24), .068, radome, n=14)
        ball(s * x, y, z + .24, .068, .068, .12, dark, 14, 8)
        cyl((s * x, y, z + .02), (s * x, y, z + .07), .071, red, n=14)
        for k in range(2):
            with placed(s * x, y, z, roll=math.pi / 4 + k * math.pi / 2):
                box(0, 0, -.46, .34 if not n else .26, .01, .22, plain, .002)
                box(0, 0, .12, .24, .01, .08, plain, .002)
        bone('body')
        mark(1, n + (s < 0), s * x, y, z + .36)
    # Upright fins far apart, their tops deep red, small keels below.
    solid([(s * (x + d), y, z) for x, y, z in ((.56, .08, -.78), (.58, .86, -1.36), (.58, .86, -1.66), (.56, .08, -1.52)) for d in (-.017, .017)], coat, .005)
    solid([(s * (x + d), y, z) for x, y, z in ((.573, .56, -1.135), (.58, .8, -1.315), (.58, .8, -1.645), (.573, .56, -1.6)) for d in (-.022, .022)], red, .003)
    solid([(s * (x + d), y, z) for x, y, z in ((.56, .04, -1.0), (.6, -.24, -1.3), (.6, -.24, -1.46), (.56, .04, -1.36)) for d in (-.01, .01)], pale, .003)
    with placed(s * .59, .36, -1.28, roll=s * 1.545):
        badge(0, 0, 0, .095, ring_=False)
    # Tailplane outside the engines.
    solid([(s * x, y, z) for x, y, z in ((.56, .0, -1.2), (.56, .035, -1.24), (1.12, .01, -1.72), (1.12, .025, -1.72), (1.12, .01, -1.92), (1.12, .025, -1.92), (.56, .0, -1.74), (.56, .035, -1.72))], coat, .005)
    solid([(s * x, y, z) for x, y, z in ((.98, .002, -1.6), (.98, .034, -1.6), (1.13, .005, -1.73), (1.13, .03, -1.73), (1.13, .005, -1.925), (1.13, .03, -1.925), (.98, .002, -1.875), (.98, .034, -1.875))], red, .003)
badge(-.9, .088, -.42, .15)
badge(.9, .088, -.42, .15)
# Long canopy for two, framed twice, and the infrared ball in front of it.
skinned([(1.86, 0, .12, .04, .03), (1.7, 0, .16, .1, .1), (1.45, 0, .2, .135, .16), (1.1, 0, .235, .14, .165), (.8, 0, .24, .12, .13), (.55, 0, .23, .07, .06)], glass, 18)
for z, y, w, h in ((1.62, .175, .122, .13), (1.24, .22, .147, .17), (.8, .24, .127, .135)):
    wire([(w * math.cos(q), y + h * math.sin(q), z) for q in (math.pi * i / 9 for i in range(10))], .011, coat, 5)
ball(.05, .175, 1.9, .034, .034, .034, dark, 10, 7)
for z, h in ((1.4, .28), (.98, .33)):
    ball(0, h, z, .05, .055, .05, cream, 10, 7)
slab([(.045, .22, .6), (.07, .2, -.6), (.015, .3, .5), (.025, .28, -.6), (.05, .16, -1.2)], coat, .01)
box(0, .3, .1, .1, .012, .42, pale, .004)
box(0, .34, -.26, .01, .1, .1, dark, pitch=-.4)
bone('burner', (0, .0, -1.57), 'body')
for s in both:
    cyl((s * .36, .0, -1.565), (s * .36, .0, -1.575), .1, amber, n=16)
bone('gear', (0, -.2, 0), 'body')
for s in both:
    cyl((s * .42, -.2, -.36), (s * .48, -.46, -.38), .028, steel, n=7)
    turned(s * .5, -.49, -.38, [(-.04, .05), (-.04, .11), (.04, .11), (.04, .05)], rubber, 14)
cyl((0, -.06, 1.3), (0, -.48, 1.34), .024, steel, n=7)
for s in both:
    turned(s * .035, -.51, 1.34, [(-.02, .03), (-.02, .08), (.02, .08), (.02, .03)], rubber, 12)
finish('kc-su30')
