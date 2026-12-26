"""Njord, the destroyer: walls that lean inwards, one gun, cells for the sky."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x6f7c88, .7, wear=.25, dust=0, grime=.4, noise_scale=6, plates=(.42, .012))
bone('body')
# Wave-piercing bow and tumblehome sides.
S = [(-3.0, .62, .62, .86, .16, -.1), (-2.2, .68, .64, .95, .14, -.26), (-1.0, .7, .66, .98, .12, -.32), (.4, .66, .7, .94, .12, -.32),
     (1.6, .48, .78, .7, .14, -.28), (2.4, .26, .86, .4, .18, -.22), (3.08, .03, .9, .06, .24, -.12)]
hull(S, hull_, keel, deckm, .05, foot=graphite)
for s in both:
    wire([(s * (cw + (w - cw) * .32 + .008), cy + (y - cy) * .32, z) for z, w, y, cw, cy, ky in S], .015, glow, 4)
    # Cobalt panel and pennant bars amidships.
    solid([(s * x, y, z) for x, y, z in ((.895, .3, -.9), (.895, .3, .1), (.77, .52, -.86), (.77, .52, .0), (.91, .305, -.9), (.91, .305, .1), (.785, .525, -.86), (.785, .525, .0))], cobalt, .004)
    lightbar(s * .28, .62, 2.62, .12, yaw=s * 1.2)
    rail([(s * .64, .62, -2.95), (s * .66, .62, -2.4), (s * .68, .63, -1.9)], .13, steel)
    bone('prop0' if s < 0 else 'prop1', (s * .4, -.16, -3.0), 'body')
    cyl((s * .4, -.16, -2.94), (s * .4, -.16, -3.06), .05, steel, .03, n=10)
    for q in range(5):
        with placed(s * .4, -.16, -3.02, roll=q * TAU / 5):
            box(0, .09, 0, .07, .13, .012, steel, yaw=.5)
    bone('body')
    solid([(s * .4 + d, y, z) for d in (-.02, .02) for y, z in ((.1, -2.95), (.1, -3.1), (-.3, -3.02), (-.3, -3.12))], graphite)
# Pyramid of flat faces with arrays set in them.
slab([(.58, .64, .7), (.62, .62, -1.5), (.34, 1.5, .02), (.36, 1.5, -.9), (.5, .66, .92)], hull_, .02)
slab([(.3, 1.48, -.02), (.32, 1.48, -.86), (.14, 2.05, -.3), (.15, 2.05, -.7)], grey, .015)
solid([(s * a, y, z) for s in both for a, y, z in ((.41, 1.12, .43), (.36, 1.3, .235), (.41, 1.13, .455), (.36, 1.31, .26))], visor, .004)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.47, 1.13, .36), (.42, 1.31, .16), (.505, 1.13, -.1), (.45, 1.31, -.1), (.485, 1.135, .36), (.435, 1.315, .16), (.52, 1.135, -.1), (.465, 1.315, -.1))], visor, .003)
    with placed(s * .46, 1.02, -.56, yaw=s * math.pi / 2, pitch=-.3):
        cyl((0, 0, .06), (0, 0, .1), .19, graphite, n=8)
        cyl((0, 0, .098), (0, 0, .108), .15, cobalt, n=8)
    wire([(s * .335, 1.505, .0), (s * .355, 1.505, -.88)], .012, glow, 4)
    # Close defence gun on each quarter.
    cyl((s * .46, .64, -1.72), (s * .46, .74, -1.72), .13, graphite, n=14)
    solid([(s * .46 + q * a, y, z) for q in both for a, y, z in ((.09, .74, -1.84), (.09, .74, -1.62), (.06, .94, -1.8), (.06, .92, -1.66))], hull_, .012)
    cyl((s * .46, .84, -1.64), (s * .46, .84, -1.34), .026, graphite, n=9)
    aerial(0 if s < 0 else 1, s * .3, 1.48, -.8, .7)
    # Boats in their bays.
    solid([(s * a, y, z) for a, y, z in ((.62, .7, -.75), (.62, .7, -1.3), (.55, .88, -.75), (.55, .88, -1.3), (.635, .705, -.75), (.635, .705, -1.3), (.565, .885, -.75), (.565, .885, -1.3))], graphite, .004)
box(0, 1.76, -.24, .12, .14, .02, graphite, pitch=-.44)
emblem(0, 1.505, .001, .001)
# Missile launcher on a ring abaft the funnel: two banks of four cells on
# trunnions, modelled level.
bone('body')
box(0, .68, -1.2, .98, .12, .74, hull_, .02, topz=.94)
cyl((0, .73, -1.2), (0, .775, -1.2), .33, graphite, n=26)
bone('ring', (0, .76, -1.2), 'body')
cyl((0, .765, -1.2), (0, .84, -1.2), .28, grey, .24, n=24)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.05, .82, -1.33), (.05, .82, -1.07), (.05, 1.24, -1.27), (.05, 1.24, -1.14), (.085, .82, -1.31), (.085, .82, -1.09), (.085, 1.22, -1.26), (.085, 1.22, -1.15))], hull_, .006)
box(0, .96, -1.3, .1, .22, .1, graphite, .01)
bone('rack', (0, 1.2, -1.2), 'ring')
cyl((-.13, 1.2, -1.2), (.13, 1.2, -1.2), .055, steel, n=14)
for s in both:
    # Bank with a chamfered shell, dark mouths and a cobalt stripe.
    solid([(s * .225 + q * x, y, z) for q in both for x, y, z in ((.13, 1.07, -1.6), (.13, 1.33, -1.6), (.1, 1.035, -1.6), (.1, 1.365, -1.6), (.13, 1.07, -.84), (.13, 1.33, -.84), (.1, 1.035, -.84), (.1, 1.365, -.84))], hull_, .01)
    box(s * .225, 1.2, -.838, .225, .29, .012, graphite, .003)
    box(s * .225, 1.2, -1.602, .2, .25, .012, graphite, .003)
    box(s * .358, 1.2, -1.2, .008, .07, .6, cobalt, .002)
    box(s * .225, 1.368, -1.2, .1, .008, .56, cobalt, .002)
    for i in both:
        for j in both:
            x, y = s * .225 + i * .055, 1.2 + j * .068
            cyl((x, y, -.84), (x, y, -.826), .047, steel, n=14)
            cyl((x, y, -.8265), (x, y, -.824), .038, hole, n=14)
            cyl((x, y, -.86), (x, y, -.815), .026, grey, .004, n=10)
    wire([(s * .1, 1.03, -.85), (s * .1, 1.03, -1.58)], .008, glow, 4)
bone('body')
# Helicopter deck.
cyl((0, .605, -2.42), (0, .612, -2.42), .4, grey, n=28)
surface([[(k * math.sin(TAU * i / 28), .612 + d, -2.42 + k * math.cos(TAU * i / 28)) for i in range(28)] for k, d in ((.32, 0), (.36, 0), (.36, .006), (.32, .006), (.32, 0))], glow, caps=False)
for a, b, w, d in ((-.1, 0, .04, .28), (.1, 0, .04, .28), (0, 0, .2, .04)):
    box(a, .615, -2.42 + b, w, .008, d, hull_)
bone('dish', (0, 2.1, -.5), 'body')
cyl((0, 2.03, -.5), (0, 2.12, -.5), .05, steel, n=10)
slab([(.34, 2.12, -.46), (.34, 2.24, -.46), (.28, 2.12, -.54), (.28, 2.23, -.55)], hull_, .008)
box(0, 2.18, -.452, .58, .06, .012, glow)
bone('body')
# Main gun in a faceted stealth house.
bone('turret', (0, .78, 1.34))
cyl((0, .72, 1.34), (0, .82, 1.34), .34, graphite, n=22)
slab([(.16, .82, 1.8), (.32, .82, 1.42), (.3, .82, .98), (.12, 1.14, 1.5), (.2, 1.18, 1.3), (.2, 1.18, 1.06), (.34, .96, 1.36)], hull_, .015)
pair([(.31, .88, 1.38), (.31, .88, 1.08), (.24, 1.1, 1.3), (.24, 1.1, 1.12), (.33, .885, 1.38), (.325, .885, 1.08), (.26, 1.105, 1.3), (.26, 1.105, 1.12)], cobalt, .003)
bone('gun', (0, 1.0, 1.56), 'turret')
solid([(s * a, y, z) for s in both for a, y, z in ((.09, .9, 1.54), (.09, 1.1, 1.5), (.06, .93, 1.8), (.06, 1.06, 1.78))], graphite, .01)
barrel('barrel0', 0, 1.0, 1.72, 1.02, .034, k=.2)
finish('ld-njord')
