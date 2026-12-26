"""Armadillo, the light tank: a narrow boat of a hull that swims as well as it
drives, one small dome with a slim gun and a low back of overlapping plates."""
from kc_fleet import *

runninggear(.55, .19, [.8, .43, .06, -.31, -.68], .158, (1.12, .35, .105), (-1.04, .35, .115), 50)
bone('body')
# Keel and flared sides. The bow rises like that of a boat.
solid([(s * a, y, z) for s in both for a, y, z in ((.42, .2, .92), (.42, .2, -1.0), (.43, .47, 1.3), (.16, .5, 1.5), (.43, .47, -1.2), (.42, .3, -1.18))], paint, .03)
solid([(s * a, y, z) for s in both for a, y, z in ((.6, .5, .98), (.62, .5, -1.12), (.2, .5, 1.5), (.12, .56, 1.47), (.46, .7, .66), (.5, .7, -1.02), (.44, .5, -1.24), (.42, .62, -1.22))], paint, .03)
mudguard(.43, .67, .515, -1.02, .98, nose=.14, drop=.1)
# A splash board lies folded on the bow.
solid([(s * a, y, z) for s in both for a, y, z in ((.4, .625, .97), (.24, .575, 1.36), (.4, .65, .98), (.24, .6, 1.37))], red, .008)
for x in (-.18, 0, .18):
    box(x, .637, 1.13, .03, .02, .38, dark, pitch=.12)
# The shell: four low plates, each lapped over the next.
for i in range(4):
    z1 = -.22 - i * .2
    z0, w, h = z1 - .25, .5 - i * .018, .25 - i * .028
    solid([(k * w * math.cos(math.pi * j / 10), .62 + k * h * math.sin(math.pi * j / 10) ** .8, z) for z, k in ((z1, 1.0), (z0, 1.07)) for j in range(11)], paint if i % 2 == 0 else plain, .012)
    solid([(1.085 * w * math.cos(math.pi * j / 10), .62 + 1.09 * h * math.sin(math.pi * j / 10) ** .8, z) for z in (z0, z0 + .03) for j in range(11)], dark if i != 1 else red, .006)
for s in both:
    headlight(s * .4, .62, 1.13, .045)
    solid([(s * a, y, z) for a in (.24, .3) for y, z in ((.4, 1.2), (.5, 1.3), (.46, 1.38), (.36, 1.28))], dark, .005)
    # Water jets under the stern.
    cyl((s * .24, .38, -1.18), (s * .24, .38, -1.27), .1, dark, n=16, bevel=.01)
    cyl((s * .24, .38, -1.268), (s * .24, .38, -1.275), .075, hole, n=14)
    solid([(s * .24 + q * .012, y, z) for q in both for y, z in ((.3, -1.275), (.46, -1.275), (.3, -1.285), (.46, -1.285))], steel)
    for i in range(5):
        box(s * .674, .455, .72 - i * .37, .02, .1, .3, red if i == 1 else plain if i % 2 else paint, .005)
log(.6, .575, -.32, .8, .05, 'z')
jerrycan(-.58, .6, .52, 0, plain)
bedroll(-.58, .575, -.1, .5, .05, 'z')
shovel(.6, .56, .5, .4)
cyl((0, .69, .24), (0, .745, .24), .37, dark, n=26)
aerial(1, -.38, .84, -.36, .75, 'body')

bone('turret', (0, .745, .24))
# Shallow cone with a rounded roof.
rows = []
for y, w, d in ((.745, .4, .42), (.79, .405, .425), (.95, .29, .31), (1.0, .2, .22), (1.012, .004, .004)):
    rows.append([(w * math.cos(q), y, .24 + d * math.sin(q)) for q in (TAU * i / 24 for i in range(24))])
surface(rows, paint)
surface([[(w * math.cos(TAU * i / 24), y, .24 + (w + .02) * math.sin(TAU * i / 24)) for i in range(24)] for y, w in ((.83, .372), (.835, .394), (.875, .362), (.87, .34))], red, caps=False)
for s in both:
    wire([(s * .38, .81, .34), (s * .43, .86, .3), (s * .43, .86, .06), (s * .38, .81, .02)], .012, steel, 5)
    dischargers(s * .31, .87, .42, s, 3, .026)
hatch(-.11, .99, .2, .105, open_=1)
hatch(.13, .985, .22, .085)
machinegun(-.02, 1.1, .3, .62)
box(0, .86, -.2, .4, .13, .13, canvas, .03)
redstar(0, .925, .03, .07, pitch=-.5)
net([(.26, .92, .1), (-.3, .9, .3)], 7, .12)
bone('gun', (0, .86, .56), 'turret')
cyl((0, .86, .52), (0, .86, .74), .11, dark, .08, n=18, bevel=.015)
cannon('barrel0', 0, .86, .68, 1.12, .052, extractor=.5, brake=True, k=.24, wraps=False)
finish('kc-armadillo', scale=1.04)
