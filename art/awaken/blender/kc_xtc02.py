"""XTC-02, the armoured carrier: a welded 4x4 with the bow of a boat, water jets
under the stern and a heavy machine gun on a remote mount."""
import forge
forge.state['tone'] = 'sand'
from kc_fleet import *


def tyre(x, y, z, r):
    w = .115
    turned(x, y, z, [(-w * .8, r * .6), (-w, r * .72), (-w * .97, r * .92), (-w * .72, r), (w * .72, r), (w * .97, r * .92), (w, r * .72), (w * .8, r * .6)], rubber, 22)
    for q in both:
        around(x + q * w * .5, y, z, r * .99, 13, lambda a, b, c, t: box(a, b, c, w * .86, .034, .055, rubber, pitch=t), 0 if q > 0 else .24)
    turned(x, y, z, [(w * .5, r * .62), (w * .98, r * .62), (w * .84, r * .52), (w * .45, r * .42), (w * .5, r * .26), (w * 1.05, r * .22), (w * 1.12, .004)], plain, 18)
    turned(x, y, z, [(-w * .9, .004), (-w * .9, r * .62)], dark, 12)
    around(x + w * .52, y, z, r * .34, 8, lambda a, b, c, t: cyl((a, b, c), (a + .03, b, c), .012, steel, n=5))
    cyl((x + w * .84, y + r * .56, z), (x + w * 1.0, y + r * .56, z), .016, dark, n=6)


wheels(.53, .275, [.7, -.66], .275, tyre, steer=1)
bone('body')
# Keel between the wheels and sponsons over them, welded from flat plate.
slab([(.36, .24, .82), (.36, .24, -.96), (.4, .52, 1.12), (.4, .56, -1.2), (.38, .36, 1.02), (.38, .34, -1.18)], paint, .02)
slab([(.6, .56, .98), (.62, .56, -1.12), (.6, .7, 1.02), (.62, .72, -1.18), (.28, .58, 1.36), (.28, .68, 1.38), (.52, .86, .84), (.56, .88, -1.12)], paint, .022)
slab([(.52, .86, .8), (.56, .87, -1.1), (.44, 1.12, .34), (.47, 1.12, -.98), (.46, 1.1, .42)], paint, .02)
for s in both:
    # Eyebrows over the wheels.
    for z in (.7, -.66):
        rows = []
        for i in range(9):
            q = math.pi * (.04 + .92 * i / 8)
            rows.append([(s * a, .275 + r * math.sin(q), z + r * math.cos(q)) for a, r in ((.42, .335), (.665, .335), (.665, .36), (.42, .36))])
        surface(rows, dark)
    # Split windscreen of thick glass under lids that fold up.
    solid([(s * a, y, z) for a, y, z in ((.04, .89, .775), (.45, .885, .76), (.04, 1.07, .485), (.4, 1.065, .47), (.04, .9, .8), (.45, .895, .785), (.04, 1.08, .51), (.4, 1.075, .495))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.03, 1.1, .5), (.42, 1.095, .48), (.03, 1.17, .72), (.4, 1.165, .7), (.03, 1.115, .49), (.42, 1.11, .47), (.03, 1.185, .71), (.4, 1.18, .69))], plain, .004)
    box(s * .235, 1.045, .565, .02, .02, .1, dark, pitch=1.0)
    wire([(s * .1, .9, .8), (s * .24, 1.0, .64)], .008, dark, 4)
    # Side doors, a window in each, grab rails and a step.
    solid([(s * a, y, z) for a, y, z in ((.622, .6, .3), (.622, .6, -.14), (.575, .87, .28), (.578, .87, -.14), (.64, .6, .3), (.64, .6, -.14), (.594, .87, .28), (.597, .87, -.14))], plain, .008)
    for z in (.21, -.36, -.78):
        solid([(s * a, y, z + d) for a, y in ((.535, .92), (.487, 1.05), (.555, .925), (.507, 1.055)) for d in (-.1, .1)], glass if z > 0 else dark, .004)
    for z in (-.36, -.78):
        cyl((s * .505, .985, z), (s * .55, .995, z), .03, steel, n=9)
    wire([(s * .6, .9, .0), (s * .64, .91, -.02), (s * .64, .91, -.98), (s * .6, .9, -1.0)], .012, dark, 5)
    box(s * .6, .5, .08, .14, .025, .22, dark, .005)
    # The broad red band of the rebels along the sponson, and their emblem.
    solid([(s * a, y, z) for a, y, z in ((.616, .6, .96), (.626, .6, -.2), (.606, .69, .98), (.63, .7, -.2), (.632, .6, .95), (.642, .6, -.2), (.622, .69, .97), (.646, .7, -.2))], red, .004)
    solid([(s * a, y, z) for a, y, z in ((.632, .6, -.3), (.632, .6, -.86), (.632, .7, -.28), (.632, .7, -.88), (.648, .6, -.3), (.648, .6, -.86), (.648, .7, -.28), (.648, .7, -.88))], red, .004)
    headlight(s * .43, .73, 1.0, .055)
    cyl((s * .54, .66, 1.0), (s * .54, .66, 1.03), .024, amber, n=8)
    solid([(s * a, y, z) for a in (.2, .25) for y, z in ((.38, 1.08), (.5, 1.24), (.44, 1.3), (.32, 1.14))], dark, .005)
    # Water jets under the stern with their steering flaps, and lamps.
    cyl((s * .28, .42, -1.14), (s * .28, .42, -1.3), .115, dark, n=18, bevel=.01)
    cyl((s * .28, .42, -1.298), (s * .28, .42, -1.304), .092, hole, n=16)
    for q in both:
        box(s * .28 + q * .035, .42, -1.31, .012, .17, .05, steel)
    wire([(s * .28 + .1 * math.cos(q), .42 + .1 * math.sin(q), -1.31) for q in (TAU * i / 10 for i in range(11))], .01, steel, 4)
    box(s * .5, .66, -1.2, .1, .06, .02, ruby, .004)
    jerrycan(s * .42, .84, -1.18, math.pi / 2)
# Trim vane folded on the bow, painted red, with its struts.
solid([(s * a, y, z) for s in both for a, y, z in ((.46, .81, .96), (.25, .725, 1.31), (.46, .835, .965), (.25, .75, 1.32))], red, .008)
for x in (-.22, 0, .22):
    box(x, .8, 1.12, .03, .022, .3, dark, pitch=.26)
box(0, .64, 1.385, .4, .05, .03, dark, .008)
cable([(-.24, .78, 1.24), (-.1, .77, 1.33), (.1, .77, 1.33), (.24, .78, 1.24)])
# Roof: hatches, engine louvres, stowage.
hatch(-.24, 1.115, .16, .125)
hatch(.25, 1.115, -.62, .115, plain)
grille(-.18, 1.125, -.66, .34, .38, 6)
bedroll(0, 1.17, -.98, .74, .055)
crate(.32, 1.12, -.92, .2, .1, .18, .1, green)
box(0, .82, -1.185, .5, .2, .03, plain, .01)
box(0, .82, -1.205, .1, .025, .02, dark)
shovel(-.5, 1.0, -.5, .5)
badge(0, .845, .9, .085, pitch=.62)
net([(.4, 1.12, .34), (-.45, 1.1, -.4), (.42, 1.1, -1.0), (-.3, 1.14, -.96)], 12, .13)
aerial(0, .42, 1.12, -.86, .95)
pennant(1, -.42, 1.1, -.94, .95)

bone('turret', (0, 1.12, -.2))
cyl((0, 1.1, -.2), (0, 1.17, -.2), .2, dark, .18, n=22)
cyl((0, 1.16, -.2), (0, 1.26, -.2), .1, plain, .085, n=16)
for s in both:
    # Three smoke tubes on each side of the ring.
    dischargers(s * .15, 1.23, -.16, s, 3, .032)
    solid([(s * a, y, z) for a in (.075, .115) for y, z in ((1.22, -.3), (1.22, -.08), (1.42, -.26), (1.42, -.12))], plain, .008)
box(.2, 1.27, -.32, .16, .16, .24, green, .014)
box(.2, 1.36, -.32, .17, .025, .25, red, .005)
bone('gun', (0, 1.38, -.18), 'turret')
box(0, 1.38, -.2, .11, .13, .46, dark, .014)
box(0, 1.46, -.24, .08, .04, .32, steel, .008)
# Square day and night sight on the left with two eyes.
box(.18, 1.42, -.1, .16, .19, .24, plain, .018)
box(.18, 1.525, -.1, .17, .02, .27, dark, .005)
cyl((.15, 1.45, .02), (.15, 1.45, .03), .042, glass, n=14)
cyl((.215, 1.38, .02), (.215, 1.38, .03), .024, ruby, n=10)
box(-.13, 1.36, -.2, .13, .16, .22, green, .014)
wire([(-.13, 1.44, -.12), (-.08, 1.47, -.08), (-.04, 1.42, -.06)], .024, gilt, 5)
bone('barrel0', (0, 1.38, .04), 'gun', k=.1)
cyl((0, 1.38, -.02), (0, 1.38, .72), .026, dark, .022, n=10)
for i in range(7):
    cyl((0, 1.38, .05 + i * .05), (0, 1.38, .07 + i * .05), .043, dark, n=11)
cyl((0, 1.38, .7), (0, 1.38, .83), .028, dark, .05, n=12)
cyl((0, 1.38, .829), (0, 1.38, .832), .036, hole, n=11)
mark(0, 0, 0, 1.38, .84)
finish('kc-xtc02', scale=.96)
