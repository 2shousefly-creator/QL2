"""Supply lorry: six wheels, a patched cab and a covered load of stores."""
from kc_fleet import *

tan = material('truck', OXIDE, .55, wear=.8, dust=.45, grime=.45, noise_scale=6, camo=UMBER, camo2=SOOT, camo_scale=2.1, edge=.012)


def tyre(x, y, z, r):
    w = .1
    turned(x, y, z, [(-w * .8, r * .62), (-w, r * .74), (-w * .96, r * .92), (-w * .7, r), (w * .7, r), (w * .96, r * .92), (w, r * .74), (w * .8, r * .62)], rubber, 18)
    for q in both:
        around(x + q * w * .52, y, z, r * .985, 12, lambda a, b, c, t: box(a, b, c, w * .8, .036, .05, rubber, pitch=t), 0 if q > 0 else .26)
    turned(x, y, z, [(w * .5, r * .64), (w * .95, r * .64), (w * .8, r * .55), (w * .4, r * .4), (w * .55, r * .24), (w * .95, r * .2), (w * .98, .004)], plain, 14)
    around(x + w * .5, y, z, r * .32, 6, lambda a, b, c, t: cyl((a, b, c), (a + .03, b, c), .013, dark, n=5))


wheels(.6, .28, [1.12, -.42, -1.05], .28, tyre, steer=1)
bone('body')
for s in both:
    box(s * .3, .42, -.05, .09, .12, 2.9, dark, .01)
for z in (1.12, -.42, -1.05):
    cyl((-.52, .28, z), (.52, .28, z), .04, dark, n=8)
# Bonnet, wings and a cab with a split screen.
solid([(s * a, y, z) for s in both for a, y, z in ((.4, .48, 1.55), (.42, .48, .8), (.36, .92, 1.48), (.42, .98, .82))], tan, .05)
for s in both:
    solid([(s * a, y, z) for a in (.4, .74) for y, z in ((.62, 1.56), (.6, 1.58), (.74, 1.42), (.76, .98), (.5, .76), (.62, .78))], tan, .03)
    headlight(s * .58, .78, 1.42, .065)
    cyl((s * .62, .56, 1.57), (s * .62, .56, 1.6), .028, amber, n=8)
box(0, .7, 1.53, .56, .34, .04, dark, .008)
for i in range(6):
    box(-.225 + i * .09, .7, 1.555, .022, .32, .016, plain)
box(0, .46, 1.66, 1.36, .12, .09, dark, .012)
badge(0, .985, 1.15, .12, pitch=.08)
solid([(s * a, y, z) for s in both for a, y, z in ((.66, .5, .8), (.66, .5, .16), (.68, 1.0, .8), (.68, 1.02, .16), (.62, 1.02, .8))], tan, .03)
solid([(s * a, y, z) for s in both for a, y, z in ((.62, 1.44, .66), (.64, 1.44, .16), (.56, 1.52, .6), (.58, 1.53, .18))], tan, .02)
for s in both:
    for z0, z1, x in ((.8, .64, .63), (.17, .17, .64)):
        cyl((s * (x + .02), 1.0, z0), (s * (x - .01), 1.46, z1), .03, tan, n=6)
    solid([(s * a, y, z) for a, y, z in ((.655, 1.02, .74), (.63, 1.42, .6), (.655, 1.02, .22), (.63, 1.42, .22), (.665, 1.02, .74), (.64, 1.42, .6), (.665, 1.02, .22), (.64, 1.42, .22))], glass)
    solid([(s * a, y, z) for a, y, z in ((.03, 1.03, .81), (.58, 1.03, .81), (.03, 1.42, .67), (.55, 1.42, .67), (.03, 1.03, .825), (.58, 1.03, .825), (.03, 1.42, .685), (.55, 1.42, .685))], glass)
    box(s * .82, 1.14, .8, .1, .17, .03, dark, .008)
    box(s * .66, .44, .48, .2, .05, .5, dark, .01)
bedroll(0, 1.58, .38, 1.0, .075)
# Load bed with stakes, sacks and crates beneath a hooped cover.
box(0, .58, -.78, 1.5, .1, 1.78, dark, .012)
for s in both:
    solid([(s * a, y, z) for a in (.7, .77) for y in (.62, .96) for z in (.08, -1.66)], tan if s > 0 else green, .012)
    for z in (-.02, -.55, -1.08, -1.6):
        box(s * .78, .8, z, .03, .4, .06, dark)
    fueldrum(s * .66, .42, .0 - .1, .4, .13, 'z', red if s < 0 else plain)
solid([(s * .74, y, z) for s in both for y in (.62, .92) for z in (-1.64, -1.7)], red, .012)
rows = []
for i, (z, k) in enumerate(((.06, .97), (-.02, 1.0), (-.36, .97), (-.7, 1.0), (-1.04, .97), (-1.4, 1.0), (-1.46, .97))):
    rows.append([(.76 * k * math.copysign(abs(math.cos(q)) ** .45, math.cos(q)), .93 + .72 * k * math.sin(q) ** .6, z) for q in (math.pi * j / 12 for j in range(13))])
surface(rows, canvas, closed=False, caps=False)
solid([(.74 * math.copysign(abs(math.cos(q)) ** .45, math.cos(q)), .93 + .69 * math.sin(q) ** .6, .05 + d) for q in (math.pi * j / 12 for j in range(13)) for d in (0, .02)], canvas)
for z in (-.02, -.7, -1.4):
    wire([(.785 * math.copysign(abs(math.cos(q)) ** .45, math.cos(q)), .93 + .745 * math.sin(q) ** .6, z) for q in (math.pi * j / 10 for j in range(11))], .016, rope, 4)
crate(-.3, .63, -1.4, .5, .4, .36, .05)
crate(.3, .63, -1.42, .46, .34, .36, -.06, green)
crate(-.02, 1.0, -1.38, .42, .26, .32, .1)
net([(-.4, 1.58, -.2), (.35, 1.62, -.5), (-.2, 1.66, -.9), (.45, 1.55, -1.2), (.2, 1.0, 1.3), (-.35, .98, 1.0), (-.6, 1.5, -.7)], 12, .2)
pennant(0, -.62, 1.0, .1, 1.3)
aerial(1, .6, 1.5, .3, .8)
jerrycan(.83, .9, -.3)
finish('kc-truck', scale=.9)
