"""Mammoth, the siege gun: one enormous tusk in the open over the stern of a
long, slender carriage, with eight road wheels a side to bear its weight."""
from kc_fleet import *

white = material('white', 0xeee9da, .55, wear=.5, dust=.1, edge=.008)

runninggear(.66, .3, [1.52, 1.1, .68, .26, -.16, -.58, -1.0, -1.42], .178, (1.96, .42, .15), (-1.84, .42, .16), 74, returns=([.9, -.4], .47, .06))
bone('body')
solid([(s * a, y, z) for s in both for a, y, z in ((.5, .24, 1.7), (.5, .24, -1.8), (.5, .5, 2.16), (.5, .64, 2.1), (.5, .76, 1.0), (.5, .76, -1.9), (.5, .5, -2.0))], paint, .02)
mudguard(.48, .84, .715, -1.86, 1.94)
# Low armoured cab at the very front, under the barrel.
solid([(s * a, y, z) for s in both for a, y, z in ((.6, .6, 2.16), (.66, .62, 1.16), (.6, .86, 1.92), (.46, 1.04, 1.64), (.5, 1.04, 1.16))], paint, .03)
for s in both:
    for x in (.14, .38):
        box(s * x, .955, 1.79, .18, .11, .02, glass, .004, pitch=-1.0)
        box(s * x, 1.02, 1.69, .21, .02, .1, green, .004, pitch=.4)
    headlight(s * .46, .77, 2.1, .06)
    solid([(s * a, y, z) for a in (.32, .42) for y, z in ((.4, 1.96), (.5, 2.14), (.46, 2.2), (.34, 2.02))], dark, .006)
    for i in range(9):
        solid([(s * x, y, -1.66 + i * .42 + d) for x, y in ((.85, .715), (.88, .715), (.89, .5), (.86, .5)) for d in (-.195, .195)], red if i in (2, 7) else paint if i % 2 else plain, .006)
    # Shells as tall as a man laid along the deck.
    x = s * .66
    cyl((x, .83, -.2), (x, .83, .6), .075, green, n=12)
    cyl((x, .83, .6), (x, .83, .94), .075, red if s > 0 else yellow, .014, n=12)
    for q in (-.08, .42):
        cyl((x, .83, q), (x, .83, q + .035), .081, rope, n=12)
    cable([(s * .45, .79, .95), (s * .47, .8, .4), (s * .45, .8, -.15)])
    # Struts brace the long frame under the mount.
    solid([(s * a, y, z) for a, y, z in ((.5, .74, -.2), (.8, .74, -.34), (.5, .74, -.3), (.8, .74, -.44), (.5, .84, -.36), (.62, .82, -.42))], dark, .01)
hatch(.28, 1.045, 1.38, .12)
redstar(-.27, 1.05, 1.36, .13)
grille(0, .775, .72, .74, .5, 7)
crate(0, .77, .28, .5, .14, .3)
cyl((0, .74, -1.02), (0, .82, -1.02), .62, dark, n=30)
pennant(0, -.52, 1.0, 1.24, 1.0)
# Recoil spade as wide as the hull, let down to fire.
AFT = -.5
bone('jack0', (0, .55, -1.5 + AFT), 'body', k=.34)
state['matrix'] = Matrix.Translation(P(0, 0, AFT - .04)) @ Matrix.Diagonal((.86, 1, 1, 1))
for s in both:
    box(s * .5, .58, -1.52, .12, .46, .09, dark, .012, pitch=-.12)
    cyl((s * .3, .84, -1.42), (s * .3, .5, -1.58), .045, steel, n=9)
solid([(s * a, y, z) for s in both for a, y, z in ((.86, .66, -1.56), (.86, .36, -1.68), (.86, .66, -1.61), (.86, .36, -1.73), (.7, .26, -1.66), (.7, .26, -1.72))], red, .012)
for i in range(8):
    box(-.7 + i * .2, .26, -1.7, .07, .13, .06, dark, top=.25)

bone('turret', (0, .82, -.52 + AFT))
state['matrix'] = Matrix.Translation(P(0, 0, AFT))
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
bone('gun', (0, 1.38, -.58 + AFT), 'turret')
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
bone('barrel0', (0, 1.38, .1 + AFT), 'gun', k=.62)
cyl((0, 1.38, -.1), (0, 1.38, 1.05), .165, green, .15, n=20)
cyl((0, 1.38, 1.05), (0, 1.38, 3.0), .125, green, .105, n=20)
for z in (.66, 1.04, 1.56, 2.1, 2.62):
    cyl((0, 1.38, z), (0, 1.38, z + .05), .175 if z < 1.1 else .148, dark, n=20)
cyl((0, 1.38, 1.72), (0, 1.38, 1.98), .165, red, n=20, bevel=.02)
for i in range(3):
    # Kills painted as rings, and a brake with three chambers.
    cyl((0, 1.38, 1.2 + i * .09), (0, 1.38, 1.24 + i * .09), .129, white, n=20)
    z = 3.0 + i * .16
    cyl((0, 1.38, z), (0, 1.38, z + .06), .2, dark, n=20)
    for s in both:
        box(s * .135, 1.38, z + .11, .08, .24, .09, dark, .01)
cyl((0, 1.38, 3.48), (0, 1.38, 3.56), .195, red, .16, n=20)
cyl((0, 1.38, 3.56), (0, 1.38, 3.563), .1, hole, n=16)
finish('kc-mammoth', scale=1.02)
