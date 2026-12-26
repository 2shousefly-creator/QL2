"""Orca, the attack submarine, painted with the white patches of the whale."""
from kc_fleet import *
from hulls import *

skinblack = material('hide', 0x2e4148, .5, wear=.35, bare=0x6d8086, dust=.05, grime=.5, noise_scale=5, edge=.01, dust_top=-9)
white = material('patch', 0xe9e7dc, .5, wear=.35, dust=.05, grime=.3, edge=.01)
bone('body')
# Pressure hull and flat casing.
loft([(3.05, 0, .06, .02, .02), (2.95, 0, .06, .2, .16), (2.7, 0, .04, .42, .32), (2.2, 0, .02, .62, .45), (1.5, 0, 0, .74, .53), (.3, 0, 0, .78, .56), (-1.0, 0, 0, .74, .53), (-1.8, 0, .01, .56, .42), (-2.5, 0, .04, .3, .25), (-2.95, 0, .06, .09, .09)], skinblack, 28)
solid([(s * a, y, z) for s in both for a, y, z in ((.3, .3, 2.55), (.36, .5, 2.1), (.4, .56, 1.0), (.4, .56, -1.0), (.26, .46, -1.9), (.12, .3, -2.4), (.44, .4, .6), (.44, .4, -.9))], skinblack, .02)
loft([(2.6, 0, -.13, .34, .2), (2.1, 0, -.18, .54, .3), (1.4, 0, -.22, .68, .34), (0, 0, -.24, .72, .35), (-1.1, 0, -.22, .66, .33), (-1.9, 0, -.14, .44, .27)], red, 24)
for s in both:
    # Pressure-proof torpedo tubes on the shoulders, and ribs of steel.
    cyl((s * .62, .36, -.75), (s * .62, .36, 1.2), .12, skinblack, .11, n=14, bevel=.012)
    cyl((s * .62, .36, 1.2), (s * .62, .36, 1.28), .135, red, n=14)
    cyl((s * .62, .36, 1.278), (s * .62, .36, 1.284), .095, hole, n=14)
    for z in (-.5, .2, .9):
        cyl((s * .62, .36, z), (s * .62, .36, z + .05), .14, dark, n=14)
    # Blades along the back quarter.
    for i in range(4):
        z = -.9 - i * .34
        solid([(s * (.46 - i * .06) + d, y, z + c) for d in (-.014, .014) for y, c in ((.4, .14), (.4, -.14), (.68 - i * .03, -.18))], red if i == 0 else skinblack, .004)
# Steel ram under the chin.
solid([(s * a, y, z) for s in both for a, y, z in ((.05, -.16, 2.7), (.05, -.3, 2.4), (.012, -.12, 3.36), (.03, -.02, 2.98))], steel, .006)
# Deck gun ahead of the sail.
cyl((0, .56, 1.42), (0, .66, 1.42), .2, dark, n=16)
solid([(s * a, y, z) for s in both for a, y, z in ((.17, .66, 1.6), (.17, .66, 1.24), (.13, .9, 1.5), (.13, .9, 1.28))], plain, .014)
cyl((0, .8, 1.52), (0, .86, 2.1), .04, dark, .034, n=10)
cyl((0, .857, 2.06), (0, .867, 2.18), .056, dark, n=10)
for i in range(26):
    # Limber slots along the casing.
    z = 1.9 - i * .14
    for s in both:
        box(s * (.4 if z < 1.3 else .385), .455, z, .08, .035, .07, hole)
for s in both:
    # Eye patch, saddle and belly flash of the whale.
    with placed(s * .628, .235, 1.86, yaw=s * .16, roll=s * 1.12):
        cyl((0, -.012, 0), (0, .012, 0), .15, white, n=16)
        solid([(.09 * math.cos(a) * 1.0, h, .12 + .17 * math.sin(a)) for a in (TAU * i / 12 for i in range(12)) for h in (-.012, .013)], white)
        cyl((0, .012, -.02), (0, .02, -.02), .05, ruby, n=12)
    solid([(s * a, y, z) for a, y, z in ((.12, .568, -.5), (.38, .564, -.62), (.34, .564, -1.0), (.12, .56, -.86), (.12, .574, -.5), (.38, .57, -.62), (.34, .57, -1.0), (.12, .566, -.86))], white)
    # Gums and two rows of teeth that follow the curve of the bow.
    side = lambda z: float(np.interp(z, (1.5, 2.2, 2.7, 2.95), (.74, .62, .42, .2)))
    wire([(s * (side(2.86 - i * .13) - .02), .07 - .02 * i, 2.86 - i * .13) for i in range(8)], .05, red, 6)
    for i in range(8):
        z = 2.82 - i * .12
        y, w, e = .065 - i * .0185, side(z), side(z - .06)
        for d in both:
            solid([(s * (w + .0), y + d * .085, z + .05), (s * (e + .005), y + d * .085, z - .055), (s * (w + .035), y + d * .012, z), (s * (w + .05), y + d * .075, z), (s * (w - .06), y + d * .07, z)], white)
    # Torpedo doors.
    for y in (.13, -.05):
        cyl((s * .15, y, 2.88), (s * .15, y, 2.97), .07, dark, n=12)
        cyl((s * .15, y, 2.968), (s * .15, y, 2.974), .052, hole, n=10)
    # Bow and stern planes, rudders.
    solid([(s * x, y, z) for x, y, z in ((.5, .16, 2.3), (.5, .22, 2.3), (.5, .16, 2.0), (.5, .22, 2.0), (.8, .18, 2.2), (.8, .21, 2.2), (.8, .18, 2.02), (.8, .21, 2.02))], skinblack, .006)
    solid([(s * x, y, z) for x, y, z in ((.12, .04, -2.3), (.12, .1, -2.3), (.12, .04, -2.75), (.12, .1, -2.75), (.62, .05, -2.5), (.62, .09, -2.5), (.62, .05, -2.8), (.62, .09, -2.8))], skinblack, .006)
    solid([(s * x, y, z) for x, y, z in ((.44, .045, -2.42), (.44, .097, -2.42), (.44, .045, -2.8), (.44, .097, -2.8), (.6, .046, -2.48), (.6, .094, -2.48), (.6, .046, -2.81), (.6, .094, -2.81))], red, .004)
solid([(a * .03, y, z) for a in both for y, z in ((.1, -2.3), (.1, -2.75), (.66, -2.62), (.66, -2.86))], skinblack, .008)
solid([(a * .034, y, z) for a in both for y, z in ((.48, -2.52), (.48, -2.83), (.64, -2.61), (.64, -2.86))], red, .005)
solid([(a * .03, y, z) for a in both for y, z in ((-.05, -2.3), (-.05, -2.75), (-.44, -2.55), (-.44, -2.8))], skinblack, .008)
# Sail with a glazed bridge, planes and a red star.
rows = []
for y, w, f, b in ((.5, .24, .96, -.52), (.62, .22, .9, -.5), (1.12, .19, .82, -.46), (1.2, .14, .74, -.4)):
    rows.append([(w * abs(math.cos(q)) ** .7 * math.copysign(1, math.cos(q)), y, (f + b) / 2 + (f - b) / 2 * math.sin(q)) for q in (TAU * i / 20 for i in range(20))])
surface(rows, skinblack)
for s in both:
    solid([(s * x, y, z) for x, y, z in ((.18, .88, .52), (.18, .93, .52), (.18, .88, .2), (.18, .93, .2), (.62, .89, .42), (.62, .92, .42), (.62, .89, .22), (.62, .92, .22))], skinblack, .006)
    solid([(s * x, y, z) for x, y, z in ((.48, .885, .46), (.48, .927, .46), (.48, .885, .2), (.48, .927, .2), (.63, .888, .42), (.63, .924, .42), (.63, .888, .21), (.63, .924, .21))], red, .004)
    with placed(s * .205, .84, -.12, roll=s * 1.49):
        redstar(0, 0, 0, .12)
    for i in range(4):
        box(s * .16, 1.06, .72 - i * .1, .05, .06, .06, glass, .004, yaw=s * .35)
solid([(d, y, z) for d in (-.035, .035) for y, z in ((.7, -.35), (.7, -1.0), (1.5, -.86), (1.42, -1.04), (1.2, -.56))], skinblack, .01)
solid([(d, y, z) for d in (-.04, .04) for y, z in ((1.2, -.66), (1.16, -1.03), (1.5, -.865), (1.42, -1.045))], red, .005)
box(0, 1.2, .52, .2, .02, .26, hole)
crewman(0, 1.2, .5, arms=((.06, -.16), (.06, -.16)))
rail([(.12, .57, 1.2), (.12, .57, 1.7), (.1, .53, 2.2)], .14, steel)
rail([(-.12, .57, 1.2), (-.12, .57, 1.7), (-.1, .53, 2.2)], .14, steel)
hatch(0, .55, 1.0, .11)
# Launch deck behind the sail: a low hump with four vertical missile cells.
solid([(sx * a, y, z) for sx in both for a, y, z in ((.3, .52, -1.0), (.33, .5, -1.08), (.27, .4, -1.98), (.2, .38, -2.1), (.24, .615, -1.06), (.23, .6, -1.9), (.14, .56, -2.0))], skinblack, .02)
CELLS = [(sx * .15, z) for z in (-1.22, -1.6) for sx in (-1, 1)]
for x, z in CELLS:
    cyl((x, .6, z), (x, .628, z), .138, steel, n=18, bevel=.006)
    cyl((x, .628, z), (x, .632, z), .108, hole, n=18)
    # The nose of the missile that waits inside.
    cyl((x, .56, z), (x, .634, z), .074, red, .03, n=12)
for sx in both:
    box(sx * .285, .575, -1.41, .02, .02, .74, red, .004)
wire([(0, 1.2, -.4), (0, .7, -2.7)], .007, dark, 4)
wire([(0, 1.18, .76), (0, .5, 2.5)], .007, dark, 4)
redstar(0, .562, -.78, .15, ring_=False)
for i, (x, z) in enumerate(CELLS):
    out = 1 if x > 0 else -1
    bone('lid%d' % i, (x + out * .13, .645, z), 'body')
    cyl((x, .632, z), (x, .665, z), .12, skinblack, .108, n=18, bevel=.006)
    cyl((x, .665, z), (x, .669, z), .058, white, n=14)
    box(x + out * .125, .652, z, .04, .03, .1, steel, .004)
bone('mast', (0, 1.2, .05), 'body')
cyl((.05, .9, .1), (.05, 1.62, .1), .022, steel, n=8)
box(.05, 1.64, .11, .05, .07, .07, dark, .01)
cyl((.05, 1.645, .14), (.05, 1.645, .155), .02, glass, n=8)
cyl((-.05, .9, -.1), (-.05, 1.5, -.1), .028, dark, n=8)
box(-.05, 1.54, -.1, .24, .06, .03, steel, .006)
cyl((0, .9, -.26), (0, 1.42, -.26), .012, dark, n=5)
bone('prop0', (0, .06, -2.95), 'body')
cyl((0, .06, -2.92), (0, .06, -3.08), .08, steel, .03, n=12)
for q in range(7):
    with placed(0, .06, -2.98, roll=q * TAU / 7):
        solid([(a, y, b) for a, y, b in ((-.03, .05, -.02), (.03, .05, .02), (.02, .3, -.04), (.1, .28, .02), (-.028, .05, -.012), (.032, .05, .028), (.022, .3, -.032), (.102, .28, .028))], yellow)
finish('kc-orca', scale=1.08)
