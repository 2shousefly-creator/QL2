"""Scorpion, the tank hunter: rocket launcher on the shoulder, spare rounds
and mines on the back."""
from kc_troops import *

skeleton((.03, -.075, .15), (-.02, -.07, -.075), [('mine', (0, .06, .5), 'root'), ('round', (0, .97, 1.48), 'weapon')])
torso(cloth, wide=1.05, deep=1.04)
arms(cloth, skin, cuff=cloth, thick=1.05, bare=skin)
legs(cloth, leather, sole, pad=sack, thick=1.05, gaiter=web)
head()
steelpot()
bone('head')
# Red cloth tied around the helmet.
surface([[(w * math.cos(TAU * i / 18), 1.44 + h, d * math.sin(TAU * i / 18) - .008) for i in range(18)] for h, w, d in ((.0, .088, .11), (.001, .096, .118), (.036, .09, .112), (.037, .084, .105))], signal, caps=False)
solid([(-.09, 1.46, -.03), (-.1, 1.45, -.05), (-.15, 1.36, -.09), (-.12, 1.35, -.1), (-.13, 1.37, -.08)], signal)
solid([(-.09, 1.46, -.035), (-.1, 1.45, -.05), (-.17, 1.42, -.1), (-.16, 1.4, -.11), (-.14, 1.42, -.08)], signal)
leaves(0, 1.47, -.006, [(.07, .05, -.03), (-.05, .08, -.02), (.02, .09, -.06), (.05, .07, .05)], leaf, .075, 6)
neckerchief(scarf, tail=False)
bone('chest')
harness(leather)
box(0, 1.0, .108, .22, .15, .034, sack, .012)
for x in (-.06, .06):
    pouch(x, .985, .138, .09, .13, .04, sack, yaw=x * 1.4, strap=leather)
# Quiver with three spare rockets, warheads up.
box(0, 1.03, -.165, .25, .34, .1, sack, .025)
for i, x in enumerate((-.085, 0, .085)):
    cyl((x, .98, -.225), (x, 1.3, -.225), .03, olive, n=9)
    c = (x, 1.3, -.225)
    for y0, y1, r0, r1, m in ((1.3, 1.34, .022, .045, olive), (1.34, 1.43, .045, .04, signal if i == 1 else olive), (1.43, 1.5, .04, .012, signal if i != 1 else olive), (1.5, 1.525, .012, .006, gunmetal)):
        cyl((x, y0, -.225), (x, y1, -.225), r0, m, r1, n=10)
for y in (.98, 1.14):
    box(0, y, -.225, .27, .035, .08, leather, .006)
bone('hips')
waistbelt(leather, gunmetal)
canteen(.14, .82, -.02, 1.7)
# Two mines on the belt behind the hips.
for s in both:
    with placed(s * .1, .82, -.125, pitch=1.35):
        cyl((0, -.018, 0), (0, .018, 0), .062, olive, n=14, bevel=.006)
        cyl((0, .018, 0), (0, .03, 0), .03, signal, n=10)
bone('mine')
cyl((0, .03, .5), (0, .085, .5), .15, olive, .14, n=18, bevel=.012)
cyl((0, .085, .5), (0, .1, .5), .085, gunmetal, .075, n=14)
cyl((0, .1, .5), (0, .115, .5), .035, signal, .03, n=10)
bone('weapon')
with placed(*GUN):
    # Tube with a flared vent behind and wooden heat guards.
    cyl((0, .035, -.34), (0, .035, .44), .026, gunmetal, n=12)
    cyl((0, .035, -.34), (0, .035, -.4), .026, gunmetal, .034, n=12)
    cyl((0, .035, -.4), (0, .035, -.5), .034, gunmetal, .062, n=14)
    cyl((0, .035, -.5), (0, .035, -.502), .052, hole, n=14)
    cyl((0, .035, -.24), (0, .035, .04), .037, furniture, n=12, bevel=.006)
    cyl((0, .035, .2), (0, .035, .33), .034, furniture, n=12, bevel=.006)
    cyl((0, .035, .43), (0, .035, .46), .03, gunmetal, n=12)
    solid([(a * .013, y, z) for a in both for y, z in ((.012, -.02), (.012, .02), (-.085, -.035), (-.085, .005))], furniture, .005)
    solid([(a * .012, y, z) for a in both for y, z in ((.012, .13), (.012, .165), (-.08, .12), (-.08, .152))], furniture, .005)
    box(0, -.005, .06, .012, .012, .1, gunmetal)
    box(.03, .08, .04, .03, .05, .1, gunmetal, .006)
    cyl((.03, .11, -.02), (.03, .11, .13), .02, gunmetal, n=9)
    cyl((.03, .11, .13), (.03, .11, .134), .015, glass, n=9)
    box(0, .078, .25, .008, .05, .02, gunmetal)
bone('round')
with placed(GUN[0], GUN[1] + .035, GUN[2]):
    for z0, z1, r0, r1, m in ((.42, .49, .022, .03, olive), (.49, .55, .03, .056, olive), (.55, .62, .056, .054, olive), (.62, .66, .054, .051, signal), (.66, .79, .051, .016, olive), (.79, .82, .016, .008, gunmetal)):
        cyl((0, 0, z0), (0, 0, z1), r0, m, r1, n=12)
finish('kc-scorpion', 768)
