"""Villager: palm hat, dark blouse, checked scarf and all that is left in a bundle."""
from kc_troops import *

blouse = material('blouse', 0x4a3a30, .95, grime=.4, dust=.3, dust_top=.5, noise_scale=16, occlusion=1.5, reach=.14)
black = material('trousers', 0x25211f, .95, grime=.3, dust=.45, dust_top=.4, noise_scale=16, occlusion=1.4, reach=.14)
palm = material('palm', 0xdcc48a, .9, grime=.3, dust=.05, ribs=('Y', .016, .35), noise_scale=14, reach=.1)
bag = material('bag', 0x9a5a34, .95, grime=.45, dust=.15, noise_scale=14, occlusion=1.4, reach=.12)

skeleton((.1, -.04, .0), (-.1, -.04, .0))
torso(blouse, black, wide=1.04)
arms(blouse, skin, bare=skin, thick=1.12)
legs(black, skin, sole, thick=1.1, gaiter=black)
head()
bone('head')
# The cone comes down over the ears. Two bands of cloth tie it on.
rows = [[(r * math.cos(TAU * i / 22), y, r * math.sin(TAU * i / 22) - .008) for i in range(22)] for r, y in ((.05, 1.555), (.235, 1.45), (.245, 1.442), (.2, 1.475), (.14, 1.52), (.07, 1.578), (.006, 1.632))]
surface(rows, palm)
for s in both:
    strap([((s * .09, 1.47, .0), (s, 0, 0)), ((s * .07, 1.37, .03), (s, 0, .3)), ((s * .03, 1.3, .062), (s * .5, -.4, .6)), ((0, 1.29, .07), (0, -.7, .7))], .014, scarf, .005)
neckerchief()
bone('hips')
# The blouse hangs over the belt, open at the sides.
rows = []
for h, w, d in ((.9, .118, .1), (.8, .135, .112), (.68, .15, .12)):
    rows.append([(w * math.cos(TAU * i / 16), h, d * math.sin(TAU * i / 16)) for i in range(16)])
surface(rows, blouse, caps=False)
bone('weapon')
with placed(*GUN):
    ball(0, .03, .05, .15, .115, .13, bag, 12, 8)
    for q in range(3):
        a = TAU * q / 3
        solid([(.0, .12, .05), (.05 * math.cos(a), .17, .05 + .05 * math.sin(a)), (.12 * math.cos(a + .2), .2, .05 + .12 * math.sin(a + .2)), (.1 * math.cos(a - .3), .15, .05 + .1 * math.sin(a - .3)), (0, .14, .06)], check, .004)
    wire([(.15 * math.cos(TAU * i / 12), .045, .05 + .13 * math.sin(TAU * i / 12)) for i in range(13)], .009, web, 4)
finish('kc-captive', 512)
