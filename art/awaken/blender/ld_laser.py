"""DE M-SHORAD: a long low eight-wheeler with a sharp bow, big radiator
boxes along both flanks, a laser turret on the roof and four tilted radars."""
import forge
forge.state['tone'] = 'night'
from ld_fleet import *

wheels(.6, .26, [1.18, .48, -.36, -1.06], .26, offroad(.2), steer=1)
bone('body')
slab([(.36, .26, 1.3), (.36, .26, -1.35), (.42, .52, 1.6), (.42, .52, -1.5)], graphite, .02)
# Stryker hull: long wedge of a bow, straight belt, sides leaning in.
slab([(.44, .44, 1.62), (.3, .56, 1.84), (.66, .56, 1.42), (.7, .58, 1.2), (.7, .58, -1.46), (.56, .98, .78), (.55, 1.02, .5), (.55, 1.02, -1.5), (.62, .5, -1.56), (.4, .62, 1.74)], hull_, .02)
slab([(.26, .665, 1.7), (.44, .945, .92), (.22, .69, 1.69), (.4, .965, .9)], cobalt, .006)
for s in both:
    lamps(.42, .63, 1.66, s, .55, .034)
    # Wheel arches in one long fender, blue slit above.
    solid([(s * x, y, z) for x, y, z in ((.62, .56, 1.5), (.62, .62, 1.44), (.74, .55, 1.44), (.74, .6, 1.4), (.62, .56, -1.5), (.62, .62, -1.5), (.74, .55, -1.46), (.74, .6, -1.46))], grey, .01)
    for z in (.83, .06, -.71):
        solid([(s * x, y, z + d) for x in (.6, .72) for y, d in ((.58, -.09), (.58, .09), (.34, -.03), (.34, .03))], graphite, .01)
    # Radiator boxes: louvred, framed, with status lights.
    for z0, l in ((.34, .72), (-.66, 1.0)):
        c = z0 - (.0 if l < .8 else .22)
        solid([(s * a, y, c + d) for a, y in ((.58, .64), (.86, .64), (.86, 1.02), (.55, 1.08)) for d in (-l / 2, l / 2)], hull_, .016)
        n = 5 if l < .8 else 8
        for i in range(n):
            box(s * .866, .71 + i * (.28 / n), c, .022, .28 / n * .5, l * .84, carbon, .003, roll=s * .4)
        box(s * .87, 1.0, c, .014, .022, l * .84, glow)
        for q in both:
            box(s * .868, .83, c + q * l * .46, .018, .34, .03, cobalt, .003)
        vent(s * .72, 1.075, c, .2, l * .8, 7)
    for i in range(3):
        cyl((s * .8, .67, .75 - i * .06), (s * .87, .67, .75 - i * .06), .014, (glow, blue, amber)[i], n=8)
    mirror_(.62, 1.0, .84, s, .09)
    lightbar(s * .5, .74, -1.585, .14, yaw=math.pi, mat=hot)
box(0, .76, -1.58, .72, .42, .05, grey, .014)
box(0, .76, -1.612, .5, .3, .02, hull_, .01)
# Driver's hatch and screens ahead of the turret.
hatch(.26, .985, .68, .12)
for i in range(3):
    box(.16 + i * .1, .99, .83, .07, .05, .03, visor, .003, yaw=(i - 1) * .3)
aerial(0, .46, 1.02, -1.4, .95)
aerial(1, -.46, 1.02, -1.4, .7)
emblem(-.24, .99, .66, .12, pitch=.05)
# Four octagonal arrays look over the four corners of the roof.
for x, z, yaw in ((.34, .28, .78), (-.34, .28, -.78), (.34, -1.24, 2.36), (-.34, -1.24, -2.36)):
    cyl((x, 1.0, z), (x, 1.1, z), .06, graphite, n=10)
    with placed(x, 1.24, z, yaw=yaw, pitch=-.42):
        cyl((0, 0, -.05), (0, 0, .03), .19, hull_, .175, n=8)
        cyl((0, 0, .03), (0, 0, .04), .15, graphite, n=8)
        cyl((0, 0, .038), (0, 0, .046), .125, cobalt, n=8)
        for i in range(3):
            box(0, -.05 + i * .05, .05, .17 - abs(i - 1) * .04, .012, .006, glow)

# Turret: a box with a big cylindrical beam director between its arms.
bone('turret', (0, 1.02, -.46))
cyl((0, 1.0, -.46), (0, 1.1, -.46), .36, graphite, n=28)
cyl((0, 1.075, -.46), (0, 1.095, -.46), .365, glow, n=28)
slab([(.24, 1.1, -.18), (.32, 1.1, -.3), (.32, 1.1, -.8), (.22, 1.1, -.92), (.24, 1.24, -.26), (.28, 1.24, -.78), (.18, 1.24, -.88)], hull_, .014)
for s in both:
    solid([(s * a, y, z) for a in (.24, .34) for y, z in ((1.2, -.66), (1.2, -.2), (1.56, -.62), (1.62, -.48), (1.56, -.3))], hull_, .016)
    solid([(s * a, y, z) for a in (.335, .348) for y, z in ((1.28, -.58), (1.28, -.28), (1.5, -.56), (1.53, -.46), (1.5, -.34))], cobalt, .003)
    cyl((s * .345, 1.44, -.46), (s * .365, 1.44, -.46), .06, graphite, n=14)
box(0, 1.3, -.8, .4, .22, .16, grey, .014)
vent(0, 1.415, -.8, .34, .13, 3)
bone('gun', (0, 1.44, -.46), 'turret')
box(0, 1.44, -.52, .44, .3, .34, graphite, .02)
cyl((0, 1.44, -.4), (0, 1.44, -.06), .17, hull_, .165, n=28, bevel=.012)
cyl((0, 1.44, -.12), (0, 1.44, -.1), .176, cobalt, n=28)
cyl((0, 1.44, -.07), (0, 1.44, -.02), .185, graphite, .18, n=28)
cyl((0, 1.44, -.021), (0, 1.44, -.012), .14, visor, n=28)
cyl((0, 1.44, -.013), (0, 1.44, -.006), .06, glow, n=20)
surface([[(r * math.cos(TAU * i / 28), 1.44 + r * math.sin(TAU * i / 28), z) for i in range(28)] for r, z in ((.14, -.018), (.155, -.018), (.155, -.01), (.14, -.01), (.14, -.018))], glow, caps=False)
for x, y, r in ((.17, 1.6, .035), (-.17, 1.6, .028)):
    cyl((x, y, -.5), (x, y, -.24), r * 1.4, graphite, n=12)
    cyl((x, y, -.241), (x, y, -.235), r, glow if x > 0 else visor, n=12)
for i in range(4):
    box(0, 1.6, -.64 + i * .07, .2, .02, .03, grey)
mark(0, 0, 0, 1.44, .0)
finish('ld-laser', scale=.98)
