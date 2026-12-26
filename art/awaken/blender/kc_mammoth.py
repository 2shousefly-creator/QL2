"""Mammoth, the siege gun: one enormous tusk in the open on a long carriage."""
from kc_fleet import *

white = material('white', 0xeee9da, .55, wear=.5, dust=.1, edge=.008)

runninggear(.84, .34, [1.06, .68, .3, -.08, -.46, -.84], .175, (1.42, .37, .14), (-1.24, .38, .15), 58)
bone('body')
solid([(s * .66, y, z) for s in both for y, z in ((.24, 1.2), (.24, -1.24), (.54, 1.62), (.7, 1.6), (.74, .5), (.74, -1.36), (.5, -1.42))], paint, .02)
mudguard(.64, 1.06, .7, -1.26, 1.4)
# Low armoured cab at the very front, under the barrel.
solid([(s * a, y, z) for s in both for a, y, z in ((.78, .62, 1.62), (.82, .62, .82), (.8, .9, 1.4), (.6, 1.08, 1.16), (.66, 1.08, .82))], paint, .03)
for s in both:
    for x in (.2, .52):
        box(s * x, .985, 1.3, .24, .11, .02, glass, .004, pitch=-1.02)
        box(s * x, 1.05, 1.21, .28, .02, .1, green, .004, pitch=.4)
    headlight(s * .62, .82, 1.6, .065)
    solid([(s * a, y, z) for a in (.44, .54) for y, z in ((.4, 1.42), (.5, 1.6), (.46, 1.66), (.34, 1.48))], dark, .006)
    for i in range(7):
        solid([(s * x, y, -1.12 + i * .4 + d) for x, y in ((1.07, .7), (1.1, .7), (1.11, .46), (1.08, .46)) for d in (-.185, .185)], red if i == 5 else paint if i % 2 else plain, .006)
    # Shells as tall as a man laid along the deck.
    for i in range(2):
        z = .28 - i * .0
        x = s * (.78 + i * .17)
        cyl((x, .84, -.55), (x, .84, .28), .078, green, n=12)
        cyl((x, .84, .28), (x, .84, .62), .078, red if i else yellow, .014, n=12)
        for q in (-.4, .1):
            cyl((x, .84, q), (x, .84, q + .035), .084, rope, n=12)
    cable([(s * .6, .78, .7), (s * .62, .8, .2), (s * .6, .8, -.5)])
hatch(.4, 1.085, 1.0, .13)
redstar(-.4, 1.09, .98, .14)
grille(0, .755, .58, 1.0, .3, 5)
cyl((0, .74, -.52), (0, .82, -.52), .7, dark, n=30)
pennant(0, -.74, 1.05, .9, 1.0)
# Recoil spade as wide as the hull, let down to fire.
bone('jack0', (0, .55, -1.46), 'body', k=.34)
for s in both:
    box(s * .5, .58, -1.52, .12, .46, .09, dark, .012, pitch=-.12)
    cyl((s * .3, .84, -1.42), (s * .3, .5, -1.58), .045, steel, n=9)
solid([(s * a, y, z) for s in both for a, y, z in ((.86, .66, -1.56), (.86, .36, -1.68), (.86, .66, -1.61), (.86, .36, -1.73), (.7, .26, -1.66), (.7, .26, -1.72))], red, .012)
for i in range(8):
    box(-.7 + i * .2, .26, -1.7, .07, .13, .06, dark, top=.25)

bone('turret', (0, .82, -.52))
# Open turntable with trunnion cheeks; the crew stands beside the breech.
cyl((0, .82, -.52), (0, .88, -.52), .66, plain, n=28, bevel=.01)
for s in both:
    solid([(s * a, y, z) for a in (.26, .4) for y, z in ((.88, -1.02), (.88, -.06), (1.5, -.74), (1.5, -.42), (1.3, -.2))], paint, .02)
    solid([(s * a, y, z) for a, y, z in ((.404, 1.0, -.86), (.404, 1.0, -.3), (.404, 1.36, -.7), (.404, 1.36, -.44), (.42, 1.0, -.86), (.42, 1.0, -.3), (.42, 1.36, -.7), (.42, 1.36, -.44))], red, .006)
    cyl((s * .24, 1.38, -.58), (s * .46, 1.38, -.58), .13, dark, n=16, bevel=.012)
    # Blast shields for the gunners.
    solid([(s * a, y, z) for a, y, z in ((.42, .92, .0), (.72, .92, -.12), (.42, 1.46, -.12), (.68, 1.4, -.22), (.42, .92, .03), (.72, .92, -.09), (.42, 1.46, -.09), (.68, 1.4, -.19))], green, .006)
    box(s * .56, 1.0, -.62, .24, .04, .24, dark, .01)
    crewman(s * .56, 1.14, -.6, arms=((.02, -.24), (.02, -.24)))
box(-.5, 1.02, -1.0, .3, .2, .24, canvas, .03)
crate(.5, .9, -1.0, .3, .18, .22)
# Loading crane over the breech.
cyl((-.34, .9, -1.1), (-.34, 1.9, -1.1), .035, yellow, n=8)
wire([(-.34, 1.88, -1.1), (.06, 2.0, -1.16)], .03, yellow, 6)
wire([(.06, 2.0, -1.16), (.06, 1.62, -1.16)], .01, dark, 4)
bone('gun', (0, 1.38, -.58), 'turret')
box(0, 1.38, -.74, .42, .42, .5, dark, .04)
box(0, 1.38, -1.04, .34, .3, .16, steel, .03)
solid([(s * a, y, z) for s in both for a, y, z in ((.23, 1.17, -.5), (.23, 1.58, -.5), (.18, 1.2, .28), (.18, 1.55, .28))], green, .03)
# One heavy trough under the barrel takes up the recoil. Nothing sits on top
# that could pass for a second gun.
solid([(s * a, y, z) for s in both for a, y, z in ((.2, 1.3, .2), (.14, 1.1, .2), (.17, 1.32, 1.06), (.11, 1.16, 1.06), (.21, 1.3, -.4), (.15, 1.08, -.4))], paint, .02)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.2, 1.24, .1), (.235, 1.24, .1), (.17, 1.27, .98), (.2, 1.27, .98), (.2, 1.44, .1), (.235, 1.44, .1), (.17, 1.4, .98), (.2, 1.4, .98))], plain, .008)
    cyl((s * .2, 1.34, .5), (s * .235, 1.34, .5), .05, dark, n=10)
for z in (.22, .86):
    solid([(s * a, y, z + d) for s in both for a, y in ((.235, 1.12), (.25, 1.36), (.17, 1.56)) for d in (-.045, .045)], dark, .008)
net([(.2, 1.5, -.1), (-.2, 1.5, -.34)], 9, .2, 5)
bone('barrel0', (0, 1.38, .1), 'gun', k=.62)
cyl((0, 1.38, -.1), (0, 1.38, .95), .165, green, .15, n=20)
cyl((0, 1.38, .95), (0, 1.38, 2.5), .125, green, .105, n=20)
for z in (.6, .94, 1.38, 1.82, 2.2):
    cyl((0, 1.38, z), (0, 1.38, z + .05), .175 if z < 1 else .148, dark, n=20)
cyl((0, 1.38, 1.5), (0, 1.38, 1.76), .165, red, n=20, bevel=.02)
for i in range(3):
    # Kills painted as rings, and a brake with three chambers.
    cyl((0, 1.38, 1.05 + i * .09), (0, 1.38, 1.09 + i * .09), .129, white, n=20)
    z = 2.5 + i * .16
    cyl((0, 1.38, z), (0, 1.38, z + .06), .2, dark, n=20)
    for s in both:
        box(s * .135, 1.38, z + .11, .08, .24, .09, dark, .01)
cyl((0, 1.38, 2.98), (0, 1.38, 3.06), .195, red, .16, n=20)
cyl((0, 1.38, 3.06), (0, 1.38, 3.063), .1, hole, n=16)
finish('kc-mammoth', scale=1.06)
