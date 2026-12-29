"""ZSU-23-4, the flak tank: a square hull, a wide open turret whose four long
water-cooled guns can stand upright, and a radar dish behind them."""
import forge
forge.state['tone'] = 'ash'
from kc_fleet import *

runninggear(.62, .23, [.86, .52, .18, -.16, -.5, -.84], .165, (1.18, .38, .125), (-1.14, .37, .135), 54, low=.028)
bone('body')
slab([(.48, .2, .96), (.48, .2, -1.16), (.48, .44, 1.32), (.48, .66, .86), (.48, .68, -1.22), (.48, .34, -1.28)], paint, .02)
slab([(.74, .56, 1.0), (.75, .56, -1.2), (.72, .8, .74), (.74, .82, -1.16), (.44, .58, 1.12), (.44, .82, .7)], paint, .022)
mudguard(.48, .76, .545, -1.16, 1.02, nose=.24, drop=.12)
for s in both:
    # Radiator meshes down both flanks.
    for z, d in ((.38, .44), (-.16, .44), (-.72, .5)):
        box(s * .75, .69, z, .02, .17, d, dark, .006)
        for i in range(6):
            box(s * .764, .69, z - d / 2 + d * (i + .5) / 6, .014, .15, .018, plain, .002)
        for h in (.64, .74):
            box(s * .77, h, z, .008, .012, d * .96, steel)
    solid([(s * a, y, z) for a in (.72, .77) for y in (.54, .6) for z in (1.0, -1.18)], red, .005)
    headlight(s * .55, .66, 1.03, .055)
    box(s * .6, .84, -1.0, .24, .06, .24, plain, .012)
    solid([(s * a, y, z) for a in (.24, .3) for y, z in ((.32, 1.14), (.44, 1.3), (.38, 1.36), (.27, 1.2))], dark, .005)
    box(s * .6, .6, -1.22, .1, .06, .02, ruby, .004)
hatch(-.3, .72, .86, .12)
grille(.26, .75, .84, .4, .24, 5)
grille(0, .84, -1.0, .66, .26, 5)
fueldrum(0, .52, -1.36, .9, .09)
cable([(-.7, .84, .6), (-.71, .85, .0), (-.7, .85, -.7)])
shovel(.68, .84, .4, .5)
cyl((0, .8, -.1), (0, .87, -.1), .62, dark, n=32)
net([(.66, .86, .66), (-.62, .86, -.92), (-.5, .62, 1.06)], 4, .15)

bone('turret', (0, .87, -.1))
# A low wide ring that carries two armoured cheeks. The cradle between them is
# open to the front and above, so the guns can rise until they stand upright.
slab([(.5, .87, .6), (.7, .87, .4), (.72, .87, -.62), (.58, .87, -.82), (.48, 1.02, .5), (.64, 1.02, .34), (.66, 1.02, -.6), (.54, 1.02, -.76)], paint, .022)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.34, 1.0, .56), (.56, 1.0, .5), (.67, 1.0, .3), (.68, 1.0, -.5), (.34, 1.0, -.6), (.34, 1.36, .2), (.46, 1.38, .16), (.54, 1.36, .02), (.56, 1.34, -.42), (.34, 1.36, -.5))], paint, .022)
    solid([(s * a, y, z) for a, y, z in ((.7, .9, .36), (.72, .9, -.6), (.675, 1.0, .33), (.695, 1.0, -.6), (.725, .9, .36), (.745, .9, -.6), (.7, 1.0, .33), (.72, 1.0, -.6))], red, .005)
    # Trunnion caps, ammunition doors, grab rails and coolers on the cheeks.
    cyl((s * .53, 1.25, -.04), (s * .6, 1.25, -.04), .085, dark, n=18)
    cyl((s * .59, 1.25, -.04), (s * .61, 1.25, -.04), .05, steel, n=12)
    solid([(s * a, y, z + d) for a, y in ((.655, 1.05), (.585, 1.26), (.675, 1.055), (.605, 1.265)) for z in (-.33,) for d in (-.13, .13)], plain, .008)
    box(s * .645, 1.16, -.33, .03, .03, .06, dark)
    wire([(s * .6, 1.05, .36), (s * .63, 1.1, .3), (s * .58, 1.22, .16)], .012, steel, 5)
    for i in range(4):
        box(s * .45, 1.385, -.34 + i * .055, .16, .02, .024, dark, .003)
    # Belts of shells run out of the cheeks into the breeches.
    wire([(s * .36, 1.12, -.16), (s * .3, 1.08, -.1), (s * .24, 1.14, -.02)], .04, yellow, 8)
# Stern with the crew hatches and the foot of the radar.
slab([(.5, 1.0, -.5), (.54, 1.0, -.76), (.46, 1.2, -.54), (.48, 1.2, -.72)], paint, .018)
hatch(-.33, 1.2, -.63, .1)
hatch(.33, 1.2, -.63, .1, plain)
bedroll(0, 1.02, -.88, .8, .065)
net([(.56, 1.38, .1), (-.58, 1.36, -.36), (.2, 1.12, -.84)], 9, .13)
aerial(0, .6, 1.02, -.72, 1.0, 'turret')
pennant(1, -.6, 1.02, -.72, .95, parent='turret')
box(0, 1.24, -.63, .26, .1, .2, dark, .012)
bone('dish', (0, 1.3, -.63), 'turret')
cyl((0, 1.26, -.63), (0, 1.34, -.63), .1, dark, .08, n=16)
for s in both:
    solid([(s * a, y, z) for a in (.1, .13) for y, z in ((1.32, -.7), (1.32, -.57), (1.72, -.69), (1.72, -.62))], plain, .008)
with placed(0, 1.72, -.65, pitch=-.3):
    rows = []
    for k, d in ((.0, -.05), (.12, -.04), (.24, -.01), (.33, .045), (.345, .06), (.335, .03), (.24, -.035), (.1, -.075), (.0, -.085)):
        k *= 1.12
        rows.append([(k * math.cos(TAU * i / 26), k * math.sin(TAU * i / 26), d) for i in range(26)])
    surface(rows, cream)
    surface([[(k * 1.12 * math.cos(TAU * i / 26), k * 1.12 * math.sin(TAU * i / 26), d) for i in range(26)] for k, d in ((.31, .05), (.352, .066), (.356, .045), (.33, .03), (.31, .05))], red, caps=False)
    for i in range(3):
        a = TAU * i / 3 + .5
        cyl((.27 * math.cos(a), .27 * math.sin(a), .0), (0, 0, .24), .008, dark, n=5)
    cyl((0, 0, .2), (0, 0, .28), .045, red, .02, n=10)
    box(0, 0, -.12, .15, .13, .09, dark, .015)
bone('gun', (0, 1.25, -.04), 'turret')
# Four long guns in pairs on one axle: water jackets, bare tubes with a
# spring round them and wide flash hiders.
cyl((-.34, 1.25, -.04), (.34, 1.25, -.04), .07, steel, n=14)
box(0, 1.25, -.02, .52, .3, .34, dark, .025)
box(0, 1.25, .17, .44, .24, .08, plain, .014)
box(0, 1.42, .02, .2, .05, .22, red, .01)
for s in both:
    box(s * .27, 1.25, .02, .03, .24, .3, plain, .008)
for i, (x, y) in enumerate(((-.16, 1.165), (.16, 1.335), (.16, 1.165), (-.16, 1.335))):
    bone(f'barrel{i}', (x, y, .2), 'gun', k=.12)
    cyl((x, y, .16), (x, y, .98), .062, dark, n=14, bevel=.006)
    for z in (.3, .52, .74, .94):
        cyl((x, y, z), (x, y, z + .024), .07, steel, n=14)
    cyl((x, y, .96), (x, y, 1.62), .031, dark, n=10)
    for q in range(5):
        cyl((x, y, 1.02 + q * .05), (x, y, 1.04 + q * .05), .04, steel, n=10)
    cyl((x, y, 1.56), (x, y, 1.78), .036, red, .068, n=13)
    cyl((x, y, 1.779), (x, y, 1.783), .05, hole, n=11)
    mark(0, i, x, y, 1.8)
    bone('gun')
box(0, 1.25, .8, .34, .035, .03, dark, .006)
for s in both:
    box(s * .16, 1.25, .8, .035, .2, .03, dark, .006)
finish('kc-shilka', scale=1.02)
