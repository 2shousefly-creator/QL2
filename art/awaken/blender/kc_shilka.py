"""ZSU-23-4, the flak tank: a square hull, a wide box of a turret with four
water-cooled barrels in front and a radar dish that folds up behind."""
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
# A turret nearly as wide as the hull: slab sides, sloped face, square stern.
slab([(.52, .87, .56), (.7, .87, .4), (.72, .87, -.58), (.6, .87, -.78), (.46, 1.2, .42), (.62, 1.2, .3), (.64, 1.22, -.56), (.54, 1.22, -.74)], paint, .025)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.7, .9, .36), (.72, .9, -.56), (.675, 1.0, .33), (.695, 1.0, -.56), (.725, .9, .36), (.745, .9, -.56), (.7, 1.0, .33), (.72, 1.0, -.56))], red, .005)
    # Ammunition doors, coolers and lifting eyes.
    for z in (.12, -.24):
        solid([(s * a, y, z + d) for a, y in ((.675, 1.02), (.645, 1.17), (.695, 1.025), (.665, 1.175)) for d in (-.15, .15)], plain, .008)
        box(s * .69, 1.09, z, .03, .03, .06, dark)
    for z in (.26, -.5):
        wire([(s * .54, 1.22, z - .04), (s * .54, 1.27, z), (s * .54, 1.22, z + .04)], .012, steel, 5)
    box(s * .4, 1.24, -.6, .26, .05, .2, dark, .008)
    for i in range(4):
        box(s * .4 - .09 + i * .06, 1.275, -.6, .02, .02, .18, plain)
hatch(-.28, 1.21, -.1, .13)
hatch(.3, 1.21, .06, .11, plain)
badge(-.05, 1.22, -.16, .1)
crate(.4, 1.22, -.28, .24, .12, .2, .1)
bedroll(0, 1.06, -.85, .8, .07)
net([(.5, 1.24, .2), (-.52, 1.22, -.4), (.2, 1.1, -.84)], 9, .14)
aerial(0, .56, 1.2, -.68, 1.0, 'turret')
pennant(1, -.56, 1.2, -.68, .95, parent='turret')
# Dish of the gun radar on its folding arm.
box(0, 1.26, -.5, .3, .09, .26, dark, .012)
bone('dish', (0, 1.32, -.5), 'turret')
cyl((0, 1.28, -.5), (0, 1.36, -.5), .11, dark, .09, n=16)
for s in both:
    solid([(s * a, y, z) for a in (.12, .155) for y, z in ((1.34, -.57), (1.34, -.44), (1.86, -.55), (1.86, -.48))], plain, .008)
box(0, 1.36, -.5, .3, .05, .12, plain, .01)
with placed(0, 1.86, -.5, pitch=-.3):
    rows = []
    for k, d in ((.0, -.05), (.12, -.04), (.24, -.01), (.33, .045), (.345, .06), (.335, .03), (.24, -.035), (.1, -.075), (.0, -.085)):
        k *= 1.5
        rows.append([(k * math.cos(TAU * i / 26), k * math.sin(TAU * i / 26), d) for i in range(26)])
    surface(rows, cream)
    surface([[(k * 1.5 * math.cos(TAU * i / 26), k * 1.5 * math.sin(TAU * i / 26), d) for i in range(26)] for k, d in ((.31, .05), (.352, .066), (.356, .045), (.33, .03), (.31, .05))], red, caps=False)
    for i in range(3):
        a = TAU * i / 3 + .5
        cyl((.36 * math.cos(a), .36 * math.sin(a), .0), (0, 0, .3), .008, dark, n=5)
    cyl((0, 0, .26), (0, 0, .35), .05, red, .02, n=10)
    box(0, 0, -.13, .16, .14, .1, dark, .015)
bone('gun', (0, 1.03, .36), 'turret')
# Quad mount in a trough, jackets full of water, flared muzzles.
box(0, 1.03, .42, .44, .27, .26, dark, .03)
for s in both:
    solid([(s * a, y, z) for a in (.22, .3) for y, z in ((.9, .3), (.9, .54), (1.16, .3), (1.14, .5))], plain, .012)
    wire([(s * .2, 1.13, .54), (s * .17, 1.16, .7), (s * .13, 1.1, .76)], .014, rubber, 5)
for i, (x, y) in enumerate(((-.14, .955), (.14, 1.105), (.14, .955), (-.14, 1.105))):
    bone(f'barrel{i}', (x, y, .54), 'gun', k=.09)
    cyl((x, y, .5), (x, y, 1.24), .058, dark, n=12, bevel=.006)
    for z in (.62, .84, 1.06, 1.2):
        cyl((x, y, z), (x, y, z + .02), .064, steel, n=12)
    cyl((x, y, 1.22), (x, y, 1.6), .028, dark, n=9)
    cyl((x, y, 1.56), (x, y, 1.72), .03, red, .062, n=11)
    cyl((x, y, 1.719), (x, y, 1.723), .044, hole, n=10)
    mark(0, i, x, y, 1.73)
    bone('gun')
box(0, 1.03, .92, .3, .19, .025, dark, .006)
finish('kc-shilka', scale=1.02)
