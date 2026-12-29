"""XCB-01, the infantry fighting vehicle: a long low hull with a bow like a
ship, a flat cone of a turret and a missile on the rail above its gun."""
import forge
forge.state['tone'] = 'forest'
from kc_fleet import *

missile_ = material('missile', 0xf0e6c8, .55, wear=.4, dust=.15, grime=.3, edge=.008, noise_scale=9)

runninggear(.57, .215, [.86, .54, .22, -.1, -.42, -.74], .145, (1.17, .36, .11), (-1.08, .34, .12), 52, low=.028, returns=([.5, -.14, -.66], .43, .04))
bone('body')
# Boat hull: a sharp ribbed glacis that runs far back, sponsons over the tracks.
slab([(.44, .2, .92), (.44, .2, -1.14), (.46, .44, 1.42), (.46, .52, 1.4), (.46, .52, -1.26), (.44, .3, -1.22)], paint, .018)
slab([(.66, .46, 1.02), (.68, .46, -1.18), (.46, .47, 1.44), (.46, .53, 1.42), (.66, .56, 1.0), (.56, .76, .42), (.58, .78, -1.12), (.68, .56, -1.2), (.4, .78, .38)], paint, .02)
# Ribbed plate over the engine and the trim vane folded beneath.
for i in range(6):
    z, y = 1.24 - i * .125, .585 + i * .0325
    box(0, y, z, .84 - i * .01, .02, .035, plain, .004, pitch=.255)
solid([(s * a, y, z) for s in both for a, y, z in ((.44, .54, 1.425), (.44, .42, 1.445), (.44, .54, 1.45), (.44, .42, 1.47))], red, .006)
for s in both:
    # Mudguards with a chamfered skirt that streams water off the tracks.
    solid([(s * a, y, z) for a, y, z in ((.66, .5, 1.04), (.7, .5, 1.04), (.66, .5, -1.18), (.7, .5, -1.18), (.67, .33, .8), (.71, .33, .8), (.67, .33, -1.0), (.71, .33, -1.0))], plain, .008)
    for i in range(5):
        z = .62 - i * .36
        solid([(s * a, y, z + d) for a in (.708, .724) for y, d in ((.35, -.12), (.35, .05), (.48, -.05), (.48, .12))], paint if i % 2 else dark, .004)
    solid([(s * a, y, z) for a, y, z in ((.675, .5, 1.02), (.705, .5, 1.02), (.675, .56, .98), (.705, .555, .98), (.69, .5, -1.18), (.72, .5, -1.18), (.69, .56, -1.18), (.715, .56, -1.18))], red, .004)
    solid([(s * a, y, z) for a in (.46, .72) for y, z in ((.5, 1.02), (.52, 1.02), (.36, 1.33), (.38, 1.34))], paint, .008)
    headlight(s * .38, .6, 1.26, .05)
    # Firing ports with their periscopes, two hatches over the troops.
    for i in range(3):
        z = -.26 - i * .28
        cyl((s * .625, .66, z), (s * .665, .67, z), .035, steel, n=9)
        box(s * .56, .775, z, .06, .035, .08, glass, .006)
    solid([(s * a, y, z) for a, y, z in ((.06, .782, -.5), (.44, .782, -.5), (.06, .782, -1.0), (.44, .782, -1.0), (.08, .81, -.52), (.42, .81, -.52), (.08, .81, -.98), (.42, .81, -.98))], plain, .008)
    box(s * .25, .82, -.75, .12, .018, .025, dark)
    # Bulging rear doors hold fuel.
    solid([(s * a, y, z) for a, y, z in ((.04, .34, -1.22), (.4, .34, -1.22), (.04, .72, -1.22), (.4, .72, -1.22), (.08, .4, -1.33), (.36, .4, -1.33), (.08, .66, -1.33), (.36, .66, -1.33))], paint, .02)
    box(s * .1, .54, -1.34, .03, .1, .03, dark)
    box(s * .56, .62, -1.2, .1, .06, .03, ruby, .004)
    solid([(s * a, y, z) for a in (.2, .25) for y, z in ((.32, 1.24), (.42, 1.4), (.36, 1.44), (.27, 1.3))], dark, .005)
grille(-.3, .735, .6, .34, .26, 5)
hatch(-.27, .775, .32, .11)
hatch(.32, .74, .5, .1, plain)
log(0, .82, -1.08, 1.06, .045)
shovel(.6, .7, .1, .5)
cable([(-.6, .77, .3), (-.62, .75, -.3), (-.6, .76, -.9)])
cyl((0, .76, .0), (0, .8, .0), .46, dark, n=28)
net([(.5, .78, .2), (-.5, .78, -.28), (.1, .8, -1.06), (-.46, .66, .84)], 7, .13)
pennant(1, -.52, .78, -1.0, .95)
# Cut branches all round the deck: from afar the carrier is a moving thicket.
for i, (x, z) in enumerate(((.6, .5), (.62, .1), (.62, -.34), (.6, -.76), (.5, -1.12), (.14, -1.2), (-.2, -1.2), (-.52, -1.1), (-.62, -.7), (-.62, -.28), (-.62, .14), (-.58, .54), (.4, .84), (-.4, .86))):
    branch(x, .78 if z < .4 else .66, z, .34 + .06 * (i % 3), math.atan2(x, z * .7), i)

bone('turret', (0, .8, 0))
# Truncated cone, its rows of welds, and a rim of stowed kit.
rows = []
for y, w, f, b in ((.8, .44, .48, .42), (.83, .45, .5, .43), (.98, .335, .34, .33), (1.055, .24, .22, .25), (1.07, .19, .16, .2)):
    rows.append([(w * math.cos(q), y, (f if math.sin(q) > 0 else b) * math.sin(q)) for q in (TAU * i / 26 for i in range(26))])
surface(rows, paint)
for s in both:
    # Three smoke tubes a side and a red band on the flank.
    dischargers(s * .36, .93, -.12, s, 3, .032)
    rows = []
    for y, w, d in ((.85, .446, .432), (.853, .458, .446), (.915, .404, .394), (.912, .392, .38)):
        rows.append([(s * w * math.cos(q), y, d * math.sin(q)) for q in (-.95 + 1.5 * i / 9 for i in range(10))])
    surface([*rows, rows[0]], red, caps=False)
hatch(-.13, 1.055, -.04, .12)
hatch(.17, 1.045, -.08, .09, plain)
box(-.16, 1.13, .13, .1, .1, .1, dark, .012)
cyl((-.16, 1.14, .18), (-.16, 1.14, .19), .034, glass, n=10)
# Infrared lamp beside the gun.
cyl((.25, 1.08, .14), (.25, 1.08, .24), .062, dark, n=14, bevel=.008)
cyl((.25, 1.08, .238), (.25, 1.08, .246), .05, ruby, n=14)
bedroll(0, .94, -.42, .5, .055)
crate(.24, .82, -.46, .16, .1, .12, .3, green)
badge(.02, 1.074, -.17, .07)
aerial(0, .22, 1.02, -.26, .9, 'turret')
bone('gun', (0, .94, .36), 'turret')
box(0, .94, .4, .17, .15, .16, dark, .025)
cyl((.095, .93, .4), (.095, .93, .72), .013, dark, n=8)
cyl((.095, .93, .72), (.095, .93, .76), .018, dark, n=8)
bone('barrel0', (0, .94, .46), 'gun', k=.2)
cyl((0, .94, .42), (0, .94, .62), .072, green, .066, n=16)
cyl((0, .94, .62), (0, .94, 1.3), .05, green, .047, n=16)
cyl((0, .94, .8), (0, .94, .87), .054, red, n=16)
cyl((0, .94, 1.22), (0, .94, 1.3), .06, dark, n=14)
cyl((0, .94, 1.3), (0, .94, 1.303), .04, hole, n=12)
mark(0, 0, 0, .94, 1.31)
# Rail over the gun with the next B72 on it.
bone('tilt1', (0, 1.1, .1), 'turret')
box(0, 1.13, .14, .035, .05, .5, dark, .006)
box(0, 1.09, .02, .05, .1, .08, dark, .008)
mark(1, 0, 0, 1.2, .52)
load(1, 0, 0, 1.2, -.1)
cyl((0, 1.2, -.24), (0, 1.2, .34), .06, missile_, n=12)
cyl((0, 1.2, .34), (0, 1.2, .4), .06, missile_, .074, n=12)
cyl((0, 1.2, .4), (0, 1.2, .56), .074, red, .014, n=12)
for k in range(2):
    with placed(0, 1.2, -.06, roll=math.pi / 4 + k * math.pi / 2):
        box(0, 0, 0, .4, .01, .16, red, .002)
finish('kc-xcb01', scale=1.06)
