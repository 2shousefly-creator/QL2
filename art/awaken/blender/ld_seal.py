"""SEAL: midnight blue from head to foot, four-tube night vision with lit eyes,
a slim breathing set on the back and a short carbine with a long suppressor."""
from ld_troops import *

wet = material('wetcloth', 0x16233a, .8, camo=0x0f1826, camo2=0x23344f, camo_scale=10, grime=.25, dust=.05, dust_top=.1, noise_scale=16, occlusion=1.4, reach=.14)
neo = material('neoprene', 0x10161f, .55, grime=.25, dust=.05, noise_scale=20, occlusion=1.4, reach=.08)
skeleton((.026, -.045, .2), (-.02, -.055, -.085), [('mine', (0, .06, .5), 'root')])
torso(wet, wide=1.02)
arms(wet, black, cuff=black, thick=1.02)
legs(wet, neo, tyresole, pad=black, thick=1.0, gaiter=neo)
head(fair, beard=True)
highcut(neo, 4, visor, bands=neo)
platecarrier(neo, wide=.98)
bone('head')
# Infrared strobe on the crown.
box(0, 1.565, -.04, .03, .016, .036, black, .004)
box(0, 1.575, -.04, .018, .006, .022, material('strobe', 0x3a8dff, .3, glow=True))
for s in (1, -1):
    shoulderpatch(side=s)
bone('chest')
# Closed-circuit breathing set: two short bottles and a lit gauge between
# them, seen from above as two bright bars.
box(0, 1.06, -.17, .2, .27, .06, neo, .018)
for s in both:
    cyl((s * .062, .95, -.225), (s * .062, 1.17, -.225), .046, cobalt, n=14)
    ball(s * .062, 1.17, -.225, .046, .04, .046, cobalt, 14, 6)
    cyl((s * .062, 1.03, -.225), (s * .062, 1.075, -.225), .0475, patch, n=14)
    cyl((s * .062, 1.2, -.225), (s * .062, 1.225, -.225), .016, black, n=8)
box(0, 1.1, -.24, .03, .2, .03, glowline, .004)
wire([(.05, 1.18, -.17), (.09, 1.25, -.06), (.095, 1.2, .1), (.08, 1.08, .15)], .008, black, 5)
box(-.09, 1.1, -.17, .05, .12, .05, black, .006)
wire([(-.09, 1.16, -.17), (-.1, 1.3, -.15), (-.12, 1.42, -.08)], .005, black, 4)
box(-.095, 1.12, .15, .03, .12, .016, black, .004)
bone('hips')
waistbelt(neo, black)
# Mine detector on the left hip: a flat coil and a lit read-out.
with placed(.165, .8, .0, 1.57):
    box(0, .02, 0, .1, .1, .05, black, .01)
    box(0, .035, .027, .05, .034, .006, glowline, .002)
    surface([[((.075 + r * math.cos(q)) * math.cos(a), -.085 + (.075 + r * math.cos(q)) * math.sin(a), r * math.sin(q)) for q in (TAU * j / 6 for j in range(6))] for r in (.014,) for a in (TAU * i / 16 for i in range(17))], black, caps=False)
pouch(-.135, .82, -.05, .06, .1, .05, neo, yaw=-1.6)
with placed(0, .84, -.14):
    for x in (-.034, .034):
        box(x, 0, 0, .06, .1, .05, patch, .006)
    box(0, 0, -.026, .1, .03, .01, black, .003)
    box(0, 0, -.033, .03, .012, .004, amberline)
bone('mine')
with placed(0, .055, .5):
    for x in (-.055, .055):
        box(x, 0, 0, .1, .08, .2, patch, .01)
    for z in (-.055, .055):
        box(0, 0, z, .225, .09, .026, black, .004)
    box(0, .05, 0, .1, .03, .08, black, .006)
    box(0, .067, 0, .06, .006, .03, amberline)
    wire([(.04, .06, .02), (.07, .1, .05), (.08, .045, .08)], .005, cobalt, 4)
bone('weapon')
with placed(*GUN, scale=1.12):
    # Mk18: black receiver, tan guard with the laser box in front.
    solid([(a * .017, y, z) for a in both for y, z in ((.012, -.075), (.058, -.075), (.066, -.055), (.066, .1), (.056, .13), (.012, .13))], black, .004)
    solid([(a * .021, y, z) for a in both for y, z in ((.016, .13), (.064, .13), (.062, .28), (.018, .28))], tan_, .005)
    for i in range(12):
        box(0, .071, -.05 + i * .028, .02, .008, .015, black)
    solid([(a * .013, y, z) for a in both for y, z in ((.014, -.04), (.014, .002), (-.072, -.062), (-.072, -.026))], tan_, .005)
    for i in range(4):
        with placed(0, -.008 - i * .032, .066 + i * i * .0045, pitch=.06 + i * .09):
            box(0, 0, 0, .023, .04, .05, black, .003)
    cyl((0, .046, -.075), (0, .046, -.2), .014, black, n=9)
    solid([(a * .016, y, z) for a in both for y, z in ((.066, -.14), (.066, -.25), (-.03, -.245), (.02, -.14), (-.03, -.225))], tan_, .006)
    solid([(a * .012, y, z) for a in both for y, z in ((.018, .19), (.018, .222), (-.066, .196), (-.066, .226))], black, .006)
    cyl((0, .04, .27), (0, .04, .33), .011, frame_, n=9)
    cyl((0, .04, .31), (0, .04, .52), .0225, tan_, n=14, bevel=.004)
    for z in (.33, .49):
        cyl((0, .04, z), (0, .04, z + .01), .024, black, n=14)
    cyl((0, .04, .519), (0, .04, .522), .008, hole, n=8)
    box(0, .088, .235, .046, .026, .06, black, .005)
    for s in both:
        cyl((s * .012, .088, .264), (s * .012, .088, .268), .007, glowline, n=7)
    solid([(a * .02, y, z) for a in both for y, z in ((.076, -.03), (.076, .05), (.13, -.02), (.13, .045))], black, .006)
    box(0, .106, .05, .028, .034, .004, visor, .002)
finish('ld-seal', 768)
