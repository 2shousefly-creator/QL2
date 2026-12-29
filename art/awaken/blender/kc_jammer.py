"""The electronic warfare truck: a tall 8x8 with a boxed shelter and three big
dishes on a turntable that cook whatever they look at."""
import forge
forge.state['tone'] = 'slate'
from kc_fleet import *

hazard_ = material('hazardband', 0xf2b01e, .55, wear=.4, dust=.15, grime=.3, edge=.01, stripes=(0x1c1d1c, .13), noise_scale=8)
wheels(.6, .3, [1.5, .9, -.66, -1.26], .3, trucktyre(.25), steer=.5)
bone('body')
for s in both:
    box(s * .3, .52, 0, .1, .16, 3.7, dark, .012)
    box(s * .57, .5, .16, .32, .3, .54, plain, .018)
    box(s * .57, .5, -.26, .3, .28, .2, green, .016)
    solid([(s * a, y, z) for a in (.44, .77) for y, z in ((.62, 1.92), (.7, 1.86), (.7, .56), (.64, .48), (.74, 1.82), (.74, .6))], plain, .01)
    solid([(s * a, y, z) for a in (.44, .77) for y, z in ((.64, -.28), (.7, -.34), (.7, -1.6), (.64, -1.66), (.74, -.38), (.74, -1.56))], plain, .01)
for z in (1.5, .9, -.66, -1.26):
    cyl((-.5, .3, z), (.5, .3, z), .05, dark, n=8)
    ball(0, .31, z, .11, .1, .11, dark, 10, 7)
# Cab over the engine with a parted windscreen.
slab([(.7, .66, 1.98), (.72, .66, .84), (.71, 1.08, 2.0), (.73, 1.08, .84), (.66, 1.56, 1.88), (.68, 1.6, .9), (.64, 1.62, 1.76)], paint, .035)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.03, 1.12, 2.0), (.62, 1.12, 1.985), (.03, 1.5, 1.91), (.585, 1.49, 1.9), (.03, 1.12, 2.02), (.62, 1.12, 2.005), (.03, 1.5, 1.93), (.585, 1.49, 1.92))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.72, 1.14, 1.8), (.69, 1.48, 1.76), (.72, 1.14, 1.34), (.69, 1.48, 1.36), (.74, 1.14, 1.8), (.71, 1.48, 1.76), (.74, 1.14, 1.34), (.71, 1.48, 1.36))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.725, .72, 1.84), (.745, 1.1, 1.84), (.725, .72, 1.28), (.745, 1.1, 1.28), (.742, .72, 1.84), (.762, 1.1, 1.84), (.742, .72, 1.28), (.762, 1.1, 1.28))], plain, .008)
    box(s * .765, .98, 1.36, .02, .025, .1, dark)
    wire([(s * .6, 1.42, 1.84), (s * .86, 1.46, 1.98), (s * .86, 1.2, 1.98), (s * .68, 1.14, 1.9)], .014, dark, 5)
    box(s * .865, 1.3, 1.98, .06, .24, .03, dark, .008)
    headlight(s * .54, .8, 1.98, .062)
    box(s * .56, .46, 1.88, .24, .04, .16, dark, .006)
    box(s * .56, .62, -1.84, .12, .07, .02, ruby, .004)
box(0, 1.31, 1.98, .05, .4, .04, plain, .006, pitch=.22)
slab([(.72, .46, 1.94), (.72, .64, 2.02), (.7, .48, 2.06), (.7, .62, 2.07)], dark, .014)
box(0, .55, 2.065, .56, .08, .02, red, .004)
for i in range(4):
    box(0, .8 + i * .06, 2.0, .72, .022, .02, dark, .004)
badge(0, 1.0, 2.01, .07, pitch=math.pi / 2, ring_=False)
hatch(-.3, 1.61, 1.3, .14)
for x in (-.44, 0, .44):
    cyl((x, 1.64, 1.74), (x, 1.64, 1.77), .035, amber, n=9)
cyl((.62, .74, .68), (.62, 1.72, .66), .055, dark, n=10)
spare(-.36, 1.0, .66, .27, .18)
# Shelter: a steel box full of electronics, louvred, with a ladder and a door.
slab([(.7, .76, .44), (.7, .76, -1.8), (.74, .9, .46), (.74, .9, -1.82), (.74, 1.34, .46), (.74, 1.34, -1.82), (.66, 1.44, .4), (.66, 1.44, -1.76)], paint, .02)
for s in both:
    solid([(s * a, y, z) for a in (.735, .757) for y, z in ((.94, .42), (1.06, .42), (.94, -1.78), (1.06, -1.78))], red, .005)
    for z in (.08, -.34):
        box(s * .748, 1.21, z, .02, .2, .34, dark, .006)
        for i in range(5):
            box(s * .762, 1.13 + i * .04, z, .02, .016, .31, plain, .002, roll=s * .4)
    solid([(s * a, y, z) for a in (.74, .762) for y in (.8, 1.32) for z in (-.72, -1.1)], plain, .008)
    box(s * .77, 1.06, -.8, .02, .1, .03, dark)
    # Warning plates.
    for z in (-1.32, -1.6):
        solid([(s * a, y, z + d) for a in (.744, .764) for y, d in ((1.13, -.1), (1.13, .1), (1.3, 0))], yellow, .003)
# Black and yellow bands over the shelter: keep away from the beam.
for z in (.22, -1.52):
    solid([(s * a, y, z + d) for s in both for a, y in ((.748, .92), (.748, 1.345), (.668, 1.452)) for d in (-.12, .12)], hazard_, .004)
for x in (-.22, .22):
    cyl((x, .78, -1.86), (x, 1.42, -1.86), .014, dark, n=6)
for i in range(6):
    cyl((-.22, .84 + i * .1, -1.86), (.22, .84 + i * .1, -1.86), .011, dark, n=5)
box(.46, 1.06, -1.83, .3, .5, .03, plain, .008)
fueldrum(-.48, .92, -1.94, .34, .1, 'x', green)
grille(.36, 1.46, .16, .44, .34, 5)
box(-.4, 1.5, .18, .34, .14, .34, green, .016)
cable([(-.4, 1.56, .0), (-.2, 1.49, -.1), (-.1, 1.5, -.3)], rubber, .018)
aerial(0, .6, 1.44, .34, 1.35)
aerial(2, -.62, 1.44, -1.7, 1.2)
pennant(1, -.62, 1.44, .34, 1.2)
net([(.5, 1.46, -.0), (-.5, 1.46, -1.6), (.5, 1.46, -1.6), (-.4, 1.62, .98)], 5, .18)
cyl((0, 1.44, -.86), (0, 1.52, -.86), .5, dark, n=30)

bone('turret', (0, 1.52, -.86))
cyl((0, 1.52, -.86), (0, 1.6, -.86), .42, plain, .4, n=28)
box(0, 1.66, -1.02, .5, .16, .36, green, .02)
for i in range(3):
    box(-.14 + i * .14, 1.75, -1.02, .07, .03, .26, dark, .006)
for s in both:
    solid([(s * a, y, z) for a in (.1, .17) for y, z in ((1.58, -1.04), (1.58, -.66), (2.02, -.94), (2.02, -.76))], plain, .012)
    cyl((s * .2, 1.98, -.85), (s * .08, 1.98, -.85), .08, dark, n=14)
bone('gun', (0, 1.98, -.85), 'turret')
box(0, 1.98, -.85, .16, .2, .26, dark, .02)
box(0, 2.0, -.82, 1.7, .1, .11, plain, .014)
box(0, 2.34, -.82, .1, .72, .11, plain, .014)


def dish(x, y, z, r):
    with placed(x, y, z):
        rows = []
        for k, d in ((.0, 0), (.3, .012), (.6, .05), (.85, .1), (1, .145), (1.03, .14), (.88, .085), (.6, .02), (.3, -.025), (.0, -.035)):
            rows.append([(r * k * math.cos(TAU * i / 28), r * k * math.sin(TAU * i / 28), d * r / .36) for i in range(28)])
        surface(rows, cream)
        surface([[(r * k * math.cos(TAU * i / 28), r * k * math.sin(TAU * i / 28), d * r / .36) for i in range(28)] for k, d in ((.96, .134), (1.0, .152), (1.05, .146), (1.04, .125), (.96, .134))], red, caps=False)
        for i in range(8):
            a = TAU * i / 8
            solid([(k * r * math.cos(a) + q * .008 * math.sin(a), k * r * math.sin(a) - q * .008 * math.cos(a), d * r / .36) for q in both for k, d in ((.2, -.055), (.9, .075), (.2, -.03), (.9, .098))], plain)
        for i in range(3):
            a = TAU * i / 3 + .3
            cyl((.8 * r * math.cos(a), .8 * r * math.sin(a), .09 * r / .36), (0, 0, r * .92), .009, dark, n=5)
        cyl((0, 0, r * .78), (0, 0, r * .9), .05, dark, .034, n=12)
        cyl((0, 0, r * .9), (0, 0, r * 1.02), .034, amber, .008, n=12)
        cyl((0, 0, -.12), (0, 0, .0), .09, dark, n=14)


dish(-.56, 1.98, -.66, .5)
dish(.56, 1.98, -.66, .5)
dish(0, 2.72, -.66, .46)
mark(0, 0, 0, 2.2, -.2)
finish('kc-jammer', scale=1)
