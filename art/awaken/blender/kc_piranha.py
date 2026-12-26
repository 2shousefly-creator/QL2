"""Piranha, the torpedo boat: a painted wooden skiff with two outboard motors
and a pair of torpedo tubes on a turntable."""
from kc_fleet import *
from hulls import *

bone('body')
S = [(-1.6, .5, .34, .44, .06, -.16), (-1.0, .56, .34, .5, .05, -.2), (-.3, .6, .35, .52, .06, -.22), (.4, .57, .38, .46, .09, -.22),
     (1.0, .43, .45, .3, .16, -.18), (1.4, .24, .53, .13, .26, -.06), (1.72, .03, .62, .012, .42, .2)]
hull(S, paint, red, wood, .07, foot=cream)
# Rubbing strake and planks.
for s in both:
    wire([(s * (w + .01), y, z) for z, w, y, *_ in S], .026, dark, 6)
    wire([(s * (cw + (w - cw) * .62 + .008), cy + (y - cy) * .62, z) for z, w, y, cw, cy, ky in S[:-1]], .011, plain, 4)
    # Eye and teeth.
    with placed(s * .335, .4, 1.09, yaw=s * .42, roll=s * 1.15):
        cyl((0, 0, 0), (0, .012, 0), .085, cream, n=16)
        cyl((0, .01, 0), (0, .02, 0), .05, ruby, n=14)
        cyl((0, .018, 0), (0, .026, 0), .02, hole, n=8)
    for i in range(7):
        t = i / 6
        z = 1.56 - t * .62
        w = .1 + t * .235
        y = .33 - t * .16
        solid([(s * w, y + .045, z), (s * (w + .036), y + .04, z - .085), (s * (w - .028), y - .06, z - .045), (s * (w + .03), y + .02, z - .04)], cream)
for z in (-1.1, -.7, .62, .9):
    box(0, .285, z, .9 if z < .8 else .66, .012, .015, dark)
# Twin outboards.
for i, s in enumerate(both):
    bone('body')
    box(s * .24, .42, -1.6, .2, .12, .1, dark, .015)
    solid([(s * .24 + a * w, y, z) for a in both for w, y, z in ((.09, .42, -1.6), (.1, .62, -1.6), (.07, .68, -1.66), (.09, .44, -1.82), (.08, .64, -1.8))], red if i else green, .02)
    box(s * .24, .5, -1.71, .19, .03, .22, cream)
    solid([(s * .24 + a * w, y, z) for a in both for w, y, z in ((.035, .42, -1.66), (.035, .42, -1.78), (.02, -.12, -1.68), (.02, -.12, -1.76))], dark)
    cyl((s * .24, -.08, -1.64), (s * .24, -.08, -1.82), .035, dark, .02, n=9)
    bone(f'prop{i}', (s * .24, -.08, -1.82), 'body')
    for q in range(3):
        with placed(s * .24, -.08, -1.82, roll=q * TAU / 3):
            box(0, .06, 0, .05, .1, .012, steel, yaw=.5)
bone('body')
# Helm behind a low screen, with the man at the wheel.
box(0, .42, -.92, .5, .26, .1, green, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.27, .54, -.86), (.22, .76, -.98), (.27, .54, -.88), (.22, .76, -1.0))], glass, .004)
crewman(0, .72, -1.2, arms=((.0, -.22), (.0, -.22)))
box(0, .42, -1.2, .24, .3, .16, canvas, .03)
cyl((0, .7, -.99), (0, .73, -1.03), .09, dark, n=12)
crate(-.36, .3, -1.28, .2, .14, .26, .1)
jerrycan(.4, .4, -1.3)
jerrycan(.4, .4, -1.13, mat=red)
bedroll(.36, .34, -.78, .42, .055, 'z')
ringbuoy(-.585, .3, -.9, .1, cream, red, roll=math.pi / 2)
# Machine gun on the bow behind a shield, a man's coil of rope.
machinegun(0, .66, .98, .72, shield=True)
cyl((0, .4, .96), (0, .6, .96), .03, dark, n=7)
for r in (.05, .075, .1):
    wire([(-.22 + r * math.sin(TAU * i / 10), .37, .82 + r * math.cos(TAU * i / 10)) for i in range(11)], .012, rope, 4)
cyl((0, .55, 1.45), (0, .64, 1.45), .025, dark, n=7)
for s in both:
    # Reed screens tied along the sides hide it by the bank.
    net([(s * .52, .36, z) for z in (-1.35, -.55, .1, .55)], 3 + s, .19, 4)
pennant(0, .2, .34, -1.42, 1.0, .3)

bone('turret', (0, .32, 0))
cyl((0, .27, 0), (0, .33, 0), .33, dark, n=22)
cyl((0, .33, 0), (0, .4, 0), .2, plain, n=16)
bone('gun', (0, .5, 0), 'turret')
box(0, .4, -.05, .7, .06, .34, dark, .012)
for i, s in enumerate(both):
    bone('gun')
    x = s * .36
    surface([[(x + r * math.cos(TAU * j / 14), .5 + r * math.sin(TAU * j / 14), z) for j in range(14)] for z, r in ((.98, .1), (1.04, .122), (1.04, .132), (.96, .13), (-.6, .125), (-.68, .09), (-.68, .004))], green, caps=False)
    for z in (-.5, -.08, .34, .74):
        cyl((x, .5, z), (x, .5, z + .035), .142, dark if z != .34 else red, n=16)
    cyl((x, .5, .7), (x, .5, .72), .1, hole, n=12)
    solid([(x + a * .05, y, z) for a in both for y, z in ((.38, -.2), (.38, .1), (.44, -.24), (.44, .14))], dark)
    bone(f'round{i}', (x, .5, .7), 'gun')
    cyl((x, .5, .3), (x, .5, .92), .085, steel, n=12)
    cyl((x, .5, .92), (x, .5, 1.14), .085, red, .03, n=12)
finish('kc-piranha')
