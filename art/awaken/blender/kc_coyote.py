"""Coyote, the technical: a beaten pickup with a heavy machine gun in the bed."""
from kc_fleet import *

tan = material('truck', OXIDE, .55, wear=.8, dust=.45, grime=.45, noise_scale=6, camo=UMBER, camo2=SOOT, camo_scale=2.1, edge=.012)


def tyre(x, y, z, r):
    w = .1
    turned(x, y, z, [(-w * .8, r * .62), (-w, r * .74), (-w * .96, r * .92), (-w * .7, r), (w * .7, r), (w * .96, r * .92), (w, r * .74), (w * .8, r * .62)], rubber, 20)
    for q in both:
        around(x + q * w * .52, y, z, r * .985, 14, lambda a, b, c, t: box(a, b, c, w * .8, .036, .045, rubber, pitch=t), 0 if q > 0 else .22)
    turned(x, y, z, [(w * .5, r * .64), (w * .95, r * .64), (w * .8, r * .55), (w * .4, r * .4), (w * .55, r * .24), (w * .95, r * .2), (w * .98, .004)], cream, 16)
    turned(x, y, z, [(-w * .9, .004), (-w * .9, r * .64)], dark, 12)
    around(x + w * .5, y, z, r * .32, 6, lambda a, b, c, t: cyl((a, b, c), (a + .03, b, c), .012, dark, n=5))


wheels(.6, .265, [.66, -.6], .265, tyre, steer=1)
bone('body')
# Ladder frame and axles.
for s in both:
    box(s * .3, .36, 0, .08, .1, 1.8, dark, .01)
for z in (.66, -.6):
    cyl((-.52, .27, z), (.52, .27, z), .035, dark, n=8)
    ball(0, .27, z, .09, .09, .09, dark, 10, 7)
# Bonnet, wings and cab.
solid([(s * a, y, z) for s in both for a, y, z in ((.44, .44, .95), (.46, .44, .3), (.42, .78, .9), (.46, .84, .34))], tan, .035)
for s in both:
    solid([(s * a, y, z) for a in (.42, .72) for y, z in ((.62, .96), (.6, .98), (.76, .86), (.78, .5), (.6, .36), (.5, .34))], tan, .03)
    solid([(s * a, y, z) for a in (.44, .725) for y, z in ((.5, .97), (.62, .97), (.62, .93), (.5, .93))], dark, .005)
    headlight(s * .54, .66, .94, .062, guard=False)
    cyl((s * .54, .54, .95), (s * .54, .54, .97), .026, amber, n=8)
box(0, .62, .945, .56, .2, .03, dark, .008)
for i in range(6):
    box(-.22 + i * .088, .62, .965, .02, .18, .015, tan)
# Bull bar and winch.
for y in (.48, .62, .76):
    cyl((-.5, y, 1.04), (.5, y, 1.04), .02, dark, n=7)
for s in both:
    cyl((s * .34, .4, 1.04), (s * .34, .8, 1.03), .022, dark, n=7)
box(0, .43, 1.0, .5, .1, .1, dark, .012)
solid([(s * a, y, z) for s in both for a, y, z in ((.66, .42, .36), (.66, .42, -.18), (.68, .82, .36), (.68, .84, -.18), (.6, .84, .34))], tan, .03)
# Roof on pillars with a cracked windscreen.
solid([(s * a, y, z) for s in both for a, y, z in ((.6, 1.24, .12), (.62, 1.27, -.18), (.58, 1.28, .08), (.6, 1.3, -.16), (.62, 1.22, .13))], tan, .012)
for s in both:
    cyl((s * .63, .84, .36), (s * .59, 1.26, .1), .022, tan, n=6)
    cyl((s * .65, .84, -.16), (s * .61, 1.27, -.16), .024, tan, n=6)
    solid([(s * a, y, z) for a, y, z in ((.645, .86, .3), (.6, 1.22, .08), (.645, .86, -.14), (.605, 1.24, -.14), (.652, .86, .3), (.607, 1.22, .08), (.652, .86, -.14), (.612, 1.24, -.14))], glass)
    box(s * .69, .66, .08, .012, .04, .1, dark)
    box(s * .74, .92, .3, .08, .12, .03, dark, .008)
solid([(s * a, y, z) for s in both for a, y, z in ((.58, .86, .35), (.54, 1.23, .12), (.58, .86, .36), (.54, 1.235, .13))], glass)
box(0, .73, .72, .3, .06, .22, tan, .015)
redstar(0, .81, .6, .1, pitch=.12)
# Bed with a roll of tarpaulin, drums and ammunition boxes.
solid([(s * a, .46, z) for s in both for a in (.68,) for z in (-.22, -.98)] + [(s * .68, .54, z) for s in both for z in (-.22, -.98)], dark, .01)
for s in both:
    solid([(s * a, y, z) for a in (.66, .72) for y in (.5, .82) for z in (-.22, -.98)], tan if s > 0 else green, .012)
    for z in (-.36, -.6, -.84):
        box(s * .73, .66, z, .02, .3, .03, dark)
    solid([(s * a, y, z) for a in (.6, .78) for y, z in ((.62, -.26), (.62, -.94), (.56, -.24), (.56, -.96), (.66, -.4), (.66, -.8))], tan, .015)
solid([(s * .7, y, z) for s in both for y in (.48, .8) for z in (-.97, -1.02)], red, .012)
jerrycan(.56, .66, -.88)
jerrycan(.56, .66, -.7)
crate(-.52, .54, -.84, .24, .18, .24)
crate(-.52, .72, -.84, .22, .13, .22, .2, green)
bedroll(0, 1.34, .0, .9, .06)
net([(-.4, 1.32, .02), (.42, 1.32, -.06), (.3, .86, .5), (-.36, .85, .44), (-.6, .84, -.5)], 12, .17)
aerial(0, .6, .84, .3, 1.0, 'body')
pennant(1, -.66, .84, -.3, 1.05)

bone('turret', (0, .56, -.56))
cyl((0, .54, -.56), (0, .62, -.56), .2, dark, n=16)
cyl((0, .6, -.56), (0, 1.3, -.56), .05, steel, .04, n=10)
for i in range(3):
    a = TAU * i / 3
    cyl((.17 * math.sin(a), .6, -.56 + .17 * math.cos(a)), (0, .98, -.56), .022, dark, n=6)
crewman(0, 1.34, -.86, helmet=canvas, arms=((.02, -.26), (.02, -.26)))
for s in both:
    wire([(s * .07, 1.22, -.86), (s * .09, .92, -.83), (s * .1, .58, -.86)], .06, material('crewcloth', 0), 7)
    box(s * .1, .57, -.83, .08, .06, .17, dark, .01)
bone('gun', (0, 1.38, -.54), 'turret')
box(0, 1.38, -.46, .1, .13, .5, dark, .012)
box(0, 1.47, -.5, .07, .05, .34, steel, .008)
for s in both:
    box(s * .1, 1.34, -.52, .05, .1, .1, dark, .008)
    solid([(s * a, y, z) for a, y, z in ((.07, 1.14, -.2), (.36, 1.2, -.28), (.38, 1.5, -.32), (.3, 1.66, -.32), (.07, 1.62, -.24), (.07, 1.14, -.185), (.36, 1.2, -.265), (.38, 1.5, -.305), (.3, 1.66, -.305), (.07, 1.62, -.225))], green if s > 0 else red, .005)
    cyl((s * .05, 1.38, -.7), (s * .06, 1.38, -.8), .02, wood, n=6)
box(.17, 1.36, -.42, .14, .18, .24, green, .015)
bone('barrel0', (0, 1.38, -.2), 'gun', k=.1)
cyl((0, 1.38, -.24), (0, 1.38, .5), .03, dark, .026, n=10)
for i in range(8):
    cyl((0, 1.38, -.14 + i * .055), (0, 1.38, -.12 + i * .055), .05, dark, n=11)
cyl((0, 1.38, .48), (0, 1.38, .62), .03, dark, .062, n=12)
cyl((0, 1.38, .618), (0, 1.38, .622), .045, hole, n=11)
finish('kc-coyote', scale=.86)
