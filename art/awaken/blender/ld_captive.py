"""Engineer: white hard hat, high-visibility vest and a case of instruments."""
from ld_troops import *

skin = material('skin', 0xc98f6d, .62, grime=.16, dust=.05, occlusion=1.1, reach=.12, noise_scale=9)
overall = material('overall', 0x2f4f7c, .9, grime=.35, dust=.25, dust_top=.4, noise_scale=18, occlusion=1.4, reach=.12)
vest = material('vest', 0xc6e02a, .8, grime=.2, dust=.1, noise_scale=18, reach=.1)
strip = material('reflect', 0xdfe6ea, .3, dust=.05)
hat = material('hardhat', 0xe4eaee, .35, grime=.15, dust=.05, wear=.2, edge=.006)

skeleton((.12, .0, .0), (-.12, .0, .0))
torso(overall)
arms(overall, skin, thick=1.06)
legs(overall, black, tyresole)
head(skin)
bone('head')
rows = [[(w * math.cos(TAU * i / 18), 1.44 + h, d * math.sin(TAU * i / 18) - .008 + (.03 if math.sin(TAU * i / 18) > .2 and h < .02 else 0)) for i in range(18)] for h, w, d in ((.0, .08, .1), (-.002, .112, .135), (.012, .112, .135), (.02, .094, .112), (.05, .09, .108), (.085, .072, .088), (.108, .04, .052), (.114, .004, .004))]
surface(rows, hat)
solid([(s * .012, y, z) for s in both for y, z in ((1.5, .092), (1.552, .03), (1.55, -.05), (1.5, -.1), (1.52, .09), (1.566, .03), (1.564, -.05))], cobalt, .004)
cyl((0, 1.475, .095), (0, 1.48, .106), .02, cobalt, n=10)
bone('chest')
rows = []
for h, w, d in ((.9, .112, .108), (1.0, .124, .114), (1.1, .146, .12), (1.17, .15, .1), (1.215, .11, .07)):
    rows.append([(w * math.cos(TAU * i / 18), h, d * math.sin(TAU * i / 18)) for i in range(18)])
surface(rows, vest, caps=False)
for h, w, d in ((.94, .121, .114), (1.05, .137, .121)):
    surface([[(k * w * math.cos(TAU * i / 18), h + e, k * d * math.sin(TAU * i / 18)) for i in range(18)] for k, e in ((1, 0), (1.03, 0), (1.03, .026), (1, .026))], strip, caps=False)
for s in both:
    strap([((s * .07, 1.0, .121), (0, 0, 1)), ((s * .078, 1.12, .12), (0, .1, 1)), ((s * .08, 1.21, .07), (0, .8, .6)), ((s * .08, 1.235, 0), (0, 1, 0)), ((s * .08, 1.2, -.075), (0, .8, -.6)), ((s * .07, 1.0, -.12), (0, 0, -1))], .026, strip, .008)
box(.06, 1.07, .132, .05, .06, .012, hat, .004)
bone('hips')
waistbelt(black, frame_)
pouch(-.13, .82, .02, .06, .1, .05, black, yaw=-1.6)
bone('weapon')
with placed(*GUN):
    box(0, .0, .05, .26, .18, .13, plate, .015)
    box(0, .0, .05, .265, .03, .136, cobalt)
    for s in both:
        box(s * .09, .095, .05, .02, .02, .1, black)
        box(s * .08, .0, .12, .03, .04, .01, black)
    box(0, .11, .05, .16, .014, .025, black, .004)
    box(0, .05, .118, .08, .03, .006, glowline)
finish('ld-captive', 512)
