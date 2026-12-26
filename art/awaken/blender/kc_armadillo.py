"""Armadillo, the light tank: a round dome and one fat short gun ahead of a
back covered in overlapping shell plates."""
from kc_fleet import *

runninggear(.7, .27, [.7, .27, -.16, -.59], .2, (1.02, .36, .13), (-.98, .37, .14), 44)
bone('body')
# Tub with a round bow, and flat shelves over the bare wheels.
solid([(s * a, y, z) for s in both for a, y, z in ((.54, .24, .78), (.54, .24, -.9), (.56, .56, 1.1), (.4, .56, 1.24), (.5, .76, .84), (.56, .78, .5), (.56, .78, -.95), (.52, .52, -1.12))], paint, .03)
mudguard(.54, .87, .59, -1.0, .96, nose=.12, drop=.12)
solid([(s * a, y, z) for s in both for a, y, z in ((.3, .52, 1.25), (.3, .72, .95), (.3, .54, 1.29), (.3, .76, .97))], red, .008)
# The shell: five arched plates, each lapped over the next.
for i in range(5):
    z1 = -.14 - i * .2
    z0, w, h = z1 - .25, .87 - i * .035, .5 - i * .07
    rim = [(q, 1.0) for q in (z1,)] + [(z0, 1.07)]
    solid([(k * w * math.cos(math.pi * j / 12), .56 + k * h * math.sin(math.pi * j / 12) ** .8, z) for z, k in rim for j in range(13)], paint if i % 2 == 0 else plain, .014)
    solid([(1.085 * w * math.cos(math.pi * j / 12), .56 + 1.09 * h * math.sin(math.pi * j / 12) ** .8, z) for z in (z0, z0 + .035) for j in range(13)], dark if i != 2 else red, .006)
for s in both:
    headlight(s * .42, .76, .93, .055)
    solid([(s * a, y, z) for a in (.44, .53) for y, z in ((.38, 1.05), (.47, 1.17), (.43, 1.21), (.33, 1.09))], dark, .005)
    jerrycan(s * .74, .68, .62, 0, plain if s > 0 else None)
    cyl((s * .3, .5, -1.1), (s * .3, .5, -1.2), .075, dark, n=14)
    cyl((s * .3, .5, -1.195), (s * .3, .5, -1.205), .055, hole, n=12)
crate(-.72, .6, .24, .2, .13, .32)
bedroll(.72, .68, .22, .4, .06, 'z')
cyl((0, .76, .3), (0, .84, .3), .5, dark, n=26)
aerial(1, -.5, 1.0, -.3, .7, 'body')

bone('turret', (0, .84, .3))
# Cast dome like an upturned bowl.
rows = []
for y, w, d in ((.84, .52, .52), (.9, .52, .53), (1.02, .47, .48), (1.15, .36, .37), (1.24, .2, .21), (1.255, .004, .004)):
    rows.append([(w * math.cos(q), y, .3 + d * math.sin(q)) for q in (TAU * i / 24 for i in range(24))])
surface(rows, paint)
surface([[(w * math.cos(TAU * i / 24), y, .3 + w * math.sin(TAU * i / 24)) for i in range(24)] for y, w in ((.94, .505), (.94, .52), (1.0, .497), (1.0, .475))], red, caps=False)
for s in both:
    wire([(s * .5, .94, .42), (s * .56, 1.0, .38), (s * .56, 1.0, .1), (s * .5, .94, .06)], .014, steel, 5)
    dischargers(s * .42, 1.03, .52, s, 3, .034)
hatch(-.15, 1.21, .2, .13, open_=1)
hatch(.17, 1.2, .22, .11)
crewman(-.15, 1.33, .22, arms=((.1, -.2), (.1, -.2)))
machinegun(.04, 1.42, .44, .8)
box(0, .98, -.24, .5, .18, .16, canvas, .04)
net([(.34, 1.1, .1), (-.4, 1.05, .12)], 8, .15)
bone('gun', (0, .99, .7), 'turret')
cyl((0, .99, .66), (0, .99, .9), .16, dark, .115, n=18, bevel=.02)
cannon('barrel0', 0, .99, .84, 1.12, .078, extractor=.4, brake=True, k=.26, wraps=False)
finish('kc-armadillo')
