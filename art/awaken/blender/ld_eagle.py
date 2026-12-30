"""Dark Eagle: an eight-wheeled tractor and, on its fifth wheel, a long trailer
with two square canisters side by side. The canisters turn about the stern
until they stand upright. Their lids spring open, and out of each comes a dart
on two rocket stages."""
import forge
forge.state['tone'] = 'storm'
from ld_fleet import *

case = material('canister', 0xe6ecf1, .4, wear=.25, bare=0x8f989d, dust=.1, grime=.3, edge=.009, noise_scale=6, plates=(.56, .01))
heat = material('heatshield', 0x20262e, .38, wear=.2, bare=0x77818a, dust=.06, grime=.25, edge=.006, plates=(.2, .006))
stage = material('stage', 0xe3e8ec, .36, wear=.2, bare=0x98a1a8, dust=.06, grime=.25, edge=.006, plates=(.5, .006))
AXLE, HALF_, X_ = 1.1, .245, .275       # canisters: height of the axis, half the width, off the middle
REAR, FRONT = -2.34, 1.2
HINGE = (0, .66, -2.2)

# ------------------------------------------------------------------ tractor
bone('tow', (0, .66, .72))
FRONT_AXLES = [2.16, 1.64, .94, .42]
wheels(.6, .285, FRONT_AXLES, .285, offroad(.22), steer=.5)
for b in rig:
    if b['name'][0] == 'w':
        b['parent'] = index('tow')
bone('tow')
for s in both:
    box(s * .24, .5, 1.32, .09, .15, 2.4, graphite, .01)
for z in FRONT_AXLES:
    cyl((-.46, .285, z), (.46, .285, z), .05, graphite, n=9)
    ball(0, .3, z, .1, .1, .1, graphite, 10, 7)
# Cab ahead of the first axle: a flat raked screen under a deep brow.
slab([(.62, .56, 2.56), (.66, .56, 1.96), (.68, .84, 2.64), (.7, .84, 1.94), (.69, .98, 2.62), (.7, .98, 1.94), (.6, 1.42, 2.3), (.62, 1.46, 1.96), (.58, 1.48, 2.2)], hull_, .024)
slab([(.6, .4, 2.6), (.64, .44, 2.5), (.62, .58, 2.7), (.66, .6, 2.56), (.6, .42, 2.34), (.64, .58, 2.34)], graphite, .016)
box(0, .73, 2.625, .62, .2, .03, carbon, .008, pitch=-.12)
for i in range(5):
    box(0, .665 + i * .034, 2.642 + i * .003, .56, .014, .02, grey)
emblem(0, .9, 2.65, .06, pitch=1.5)
slab([(.6, 1.42, 2.36), (.62, 1.42, 1.98), (.58, 1.5, 2.3), (.6, 1.52, 1.98)], grey, .012)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.03, 1.02, 2.615), (.6, 1.02, 2.605), (.03, 1.38, 2.36), (.54, 1.38, 2.35), (.03, 1.03, 2.635), (.6, 1.03, 2.625), (.03, 1.39, 2.38), (.54, 1.39, 2.37))], visor, .004)
    solid([(s * a, y, z) for a, y, z in ((.7, 1.02, 2.5), (.7, 1.02, 2.06), (.64, 1.36, 2.32), (.64, 1.36, 2.06), (.715, 1.025, 2.5), (.715, 1.025, 2.06), (.655, 1.365, 2.32), (.655, 1.365, 2.06))], visor, .004)
    solid([(s * a, y, z) for a in (.69, .714) for y, z in ((.6, 2.5), (.96, 2.52), (.6, 2.04), (.96, 2.04))], grey, .01)
    solid([(s * a, y, z) for a in (.712, .722) for y, z in ((.7, 2.5), (.8, 2.5), (.7, 2.04), (.8, 2.04))], cobalt, .002)
    box(s * .72, .9, 2.12, .016, .03, .1, graphite)
    lamps(.47, .64, 2.68, s, .1, .036)
    lightbar(s * .2, .5, 2.69, .16)
    mirror_(.8, 1.12, 2.46, s)
    box(s * .62, .42, 2.24, .16, .03, .36, graphite, .008)
    # Guards, tanks and lockers.
    solid([(s * a, y, z) for a in (.42, .72) for y, z in ((.6, 1.94), (.66, 1.86), (.66, 1.44), (.6, 1.36), (.7, 1.82), (.7, 1.46))], grey, .008)
    solid([(s * a, y, z) for a in (.42, .72) for y, z in ((.58, 1.22), (.64, 1.14), (.64, .22), (.58, .14), (.68, 1.1), (.68, .26))], grey, .008)
    cyl((s * .5, .42, 1.42), (s * .5, .42, 1.16), .13, steel, n=16, bevel=.02)
    lightbar(s * .5, .5, .1, .14, yaw=math.pi, mat=hot)
hatch(-.26, 1.53, 2.12, .12)
for i in range(5):
    box(-.28 + i * .14, 1.52, 2.3, .06, .03, .03, amber, .004)
# Behind the cab: engine under louvres, a spare wheel, an air filter.
slab([(.6, .66, 1.9), (.62, .66, 1.42), (.6, 1.16, 1.88), (.6, 1.16, 1.44), (.5, 1.24, 1.84), (.5, 1.24, 1.48)], hull_, .016)
vent(.22, 1.25, 1.66, .42, .28, 6)
fan('spin0', -.24, 1.25, 1.66, .14, 'tow', 5)
for s in both:
    vent(s * .61, .92, 1.66, .3, .34, 5, yaw=s * 1.57, pitch=1.57)
cyl((.58, .7, 1.5), (.58, 1.52, 1.47), .045, steel, n=12)
cyl((.58, 1.0, 1.485), (.58, 1.34, 1.475), .062, graphite, n=12)
# Fifth wheel.
cyl((0, .58, .72), (0, .66, .72), .3, graphite, n=26)
box(0, .56, .72, .62, .08, .5, graphite, .012)
aerial(0, .56, 1.48, 2.02, 1.0, 'tow')
aerial(1, -.56, 1.48, 2.02, .8, 'tow')

# ------------------------------------------------------------------ trailer
bone('body')
wheels(.6, .26, [-1.24, -1.76, -2.28], .26, offroad(.22), first=8)
bone('body')
# Goose neck over the fifth wheel, then a low deck of two beams.
slab([(.46, .68, 1.12), (.5, .68, .3), (.44, .8, 1.16), (.5, .8, .2), (.5, .56, .06), (.5, .72, -.06)], hull_, .016)
for s in both:
    solid([(s * a, y, z) for a in (.28, .46) for y, z in ((.46, .06), (.7, .16), (.46, -2.5), (.68, -2.5), (.68, .1))], grey, .012)
    # Outer beam with lamps, lockers between the legs and the wheels.
    solid([(s * a, y, z) for a in (.66, .7) for y, z in ((.6, .5), (.72, .5), (.56, -.9), (.72, -.9))], hull_, .006)
    solid([(s * a, y, z) for a in (.44, .7) for y in (.36, .62) for z in (-.24, -.86)], hull_, .018)
    solid([(s * a, y, z) for a in (.695, .712) for y in (.4, .58) for z in (-.28, -.52)], grey, .006)
    solid([(s * a, y, z) for a in (.695, .712) for y in (.4, .58) for z in (-.57, -.82)], grey, .006)
    solid([(s * a, y, z) for a in (.7, .712) for y in (.63, .69) for z in (.46, -.88)], cobalt, .002)
    for z in (.3, -.1, -.5):
        box(s * .712, .605, z, .012, .018, .16, glow)
    solid([(s * a, y, z) for a in (.44, .74) for y, z in ((.56, -.92), (.62, -1.02), (.62, -2.5), (.56, -2.56), (.66, -1.06), (.66, -2.48))], grey, .008)
    solid([(s * a, y, z) for a in (.735, .75) for y in (.56, .64) for z in (-1.02, -2.5)], stripe, .003)
    lightbar(s * .56, .52, -2.57, .2, yaw=math.pi, mat=hot)
    # Bearings of the canisters.
    solid([(s * a, y, z) for a in (.54, .61) for y, z in ((.6, -1.98), (.6, -2.44), (.78, -2.08), (.78, -2.32))], graphite, .012)
    cyl((s * .52, HINGE[1], HINGE[2]), (s * .64, HINGE[1], HINGE[2]), .08, steel, n=18)
for z in (-.1, -.6, -1.0, -1.5, -2.02, -2.46):
    box(0, .56, z, .6, .08, .09, graphite, .01)
for z in (-1.24, -1.76, -2.28):
    cyl((-.46, .26, z), (.46, .26, z), .05, graphite, n=9)
# Generator and the post that gives the target to the missiles.
slab([(.44, .8, 1.14), (.44, .8, .96), (.4, .84, 1.12), (.4, .84, .98)], graphite, .01)
for q in (-.12, 0, .12):
    wire([(q, .78, 1.12), (q * 1.4, .86, 1.3), (q, .74, 1.42)], .018, carbon, 5)

# Legs.
for i, z in enumerate((.02, -2.62)):
    bone(f'jack{i}', (0, .5, z), 'body', k=.23)
    for s in both:
        x = .8 if not i else .62
        cyl((s * x, .28, z), (s * x, .7, z), .042, steel, n=10)
        cyl((s * x, .26, z), (s * x, .295, z), .14, graphite, n=16)
        cyl((s * x, .295, z), (s * x, .32, z), .07, cobalt, n=12)
    bone('body')
    for s in both:
        x = .8 if not i else .62
        box(s * (x - .08), .6, z, .22, .15, .12, hull_, .014)
        cyl((s * x, .48, z), (s * x, .8, z), .06, graphite, n=12)

# ---------------------------------------------------------------- canisters
bone('gun', HINGE, 'body')
for s in both:
    solid([(s * a, y, z) for a in (.53, .56) for y, z in ((.6, -2.3), (.6, -2.1), (.94, -2.34), (.94, -1.7))], grey, .01)
    cyl((s * .5, HINGE[1], HINGE[2]), (s * .565, HINGE[1], HINGE[2]), .11, graphite, n=20)
    box(s * .3, .835, -.62, .1, .04, 3.3, graphite, .008)
box(0, .835, -1.9, .9, .05, .12, graphite, .01)
box(0, .835, -.95, .9, .05, .16, graphite, .01)
with copied(shift(x=-2 * X_)):
    x = X_
    octagon = lambda k, c=.055: [(x + a * k - math.copysign(c if q else 0, a), AXLE + b * k - math.copysign(0 if q else c, b)) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1)) for q in (0, 1)]
    solid([(a, b, z) for a, b in octagon(HALF_) for z in (REAR, FRONT)], case, .008)
    # Frames round the box, wider ones at both ends, corner rails.
    for z in (-1.86, -1.36, -.86, -.36, .14, .64):
        solid([(a, b, z + d) for a, b in octagon(HALF_ + .016, .06) for d in (-.026, .026)], grey, .006)
    for z, m in ((REAR + .09, cobalt), (FRONT - .08, cobalt)):
        solid([(a, b, z + d) for a, b in octagon(HALF_ + .024, .06) for d in (-.08, .08)], m, .008)
    solid([(a, b, z + d) for a, b in octagon(HALF_ + .019, .06) for d, z in ((-.05, .92), (.05, .92))], stripe, .004)
    # Panels, a strip of light and a duct on top.
    for z in (-1.61, -.61, .39):
        box(x, AXLE + HALF_ + .004, z, .3, .018, .3, grey, .004)
    for z in (-1.11, -.11):
        box(x, AXLE + HALF_ + .008, z, .035, .016, .34, glow, .003)
    emblem(x, AXLE + HALF_ + .015, .39, .12)
    # Gas generator that pushes the missile out.
    box(x, AXLE, REAR - .05, .4, .4, .1, graphite, .02)
    for a in (-.1, .1):
        cyl((x + a, AXLE - .08, REAR - .1), (x + a, AXLE - .08, REAR - .15), .055, steel, n=12)
    box(x, AXLE + .1, REAR - .11, .26, .08, .03, amber, .004)
for s in both:
    # Outer flanks: a field in cobalt, warning light, lugs and a cable run.
    solid([(s * (X_ + HALF_ + d), y, z) for d in (.002, .012) for y in (AXLE - .12, AXLE + .12) for z in (-1.3, -.92)], cobalt, .002)
    solid([(s * (X_ + HALF_ + d), y, z) for d in (.002, .012) for y in (AXLE - .1, AXLE + .1) for z in (.2, .58)], grey, .003)
    box(s * (X_ + HALF_ + .012), AXLE + .12, -.3, .014, .02, .9, glow)
    for z in (-1.6, -.6, .4):
        box(s * (X_ + HALF_ + .03), AXLE - .14, z, .05, .07, .1, graphite, .01)
wire([(0, AXLE + HALF_ + .02, 1.0), (0, AXLE + HALF_ + .02, -2.2), (0, AXLE, -2.44)], .028, carbon, 6)
ram(0, (.58, .12), (.8, -1.3), .055, grey, steel, (-.17, .17), 'body')

# Lids, hinged along the upper edge.
for i, s in enumerate((1, -1)):
    bone(f'cap{i}', (s * X_, AXLE + HALF_ + .01, FRONT), 'gun')
    solid([(s * X_ + a * k, AXLE + b * k, z) for a in both for b in both for k, z in ((HALF_ + .02, FRONT), (HALF_ + .02, FRONT + .03), (.14, FRONT + .1))], grey, .012)
    solid([(s * X_ + a, AXLE + b, FRONT + .1 + d) for a in (-.09, .09) for b in (-.09, .09) for d in (0, .012)], cobalt, .003)
    box(s * X_, AXLE + HALF_ + .015, FRONT + .01, .2, .04, .05, steel, .006)
    bone('gun')
    # The mouth behind the lid.
    box(s * X_, AXLE, FRONT + .001, .4, .4, .004, hole)

# ------------------------------------------------------------------ missiles
# Their noses stand in the mouths, so that they show as soon as the lids open.
FOOT = REAR + .2
twin('load0-1', (-X_, AXLE, FOOT), 'gun')
with copied((shift(x=-2 * X_), {'load0-0': 'load0-1'})):
    bone('load0-0', (X_, AXLE, FOOT), 'gun')

    def lathe(rows, mat, n=22, x=X_):
        surface([[(x + r * math.sin(TAU * i / n), AXLE + r * math.cos(TAU * i / n), z) for i in range(n)] for z, r in rows], mat)
    lathe(((FOOT, .125), (FOOT + .08, .09), (FOOT + .12, .07)), graphite, 16)
    lathe(((FOOT - .001, .11), (FOOT + .001, .11)), hole, 16)
    lathe(((FOOT + .06, .165), (FOOT + .08, .175), (-0.72, .175)), stage)
    lathe(((-0.72, .17), (-0.7, .16), (-0.6, .16), (-0.58, .17)), graphite)
    lathe(((-0.58, .175), (0.24, .175), (0.38, .15)), stage)
    for z, w, m in ((-1.92, .035, cobalt), (-1.36, .014, graphite), (-0.86, .03, cobalt), (-0.16, .014, graphite), (0.16, .03, cobalt)):
        lathe(((z - w, .175), (z - w + .004, .181), (z + w - .004, .181), (z + w, .175)), m)
    # The glide body: a black cone with a pale tip and four short fins.
    lathe(((0.38, .152), (0.4, .16), (0.48, .158), (1, .075), (1.16, .042)), heat)
    lathe(((1.16, .042), (1.22, .026), (1.28, .006)), steel, 12)
    lathe(((0.39, .156), (0.395, .166), (0.425, .166), (0.43, .158)), amber)
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        c, q = math.cos(a), math.sin(a)
        put = lambda out, side, z: (X_ + out * q + side * c, AXLE + out * c - side * q, z)
        solid([put(o, d, z) for o, z in ((.13, .41), (.13, .7), (.215, .41), (.215, .5)) for d in (-.01, .01)], heat, .003)
        solid([put(o, d, z) for o, z in ((.16, FOOT + .07), (.16, FOOT + .4), (.215, FOOT + .07), (.215, FOOT + .2)) for d in (-.01, .01)], graphite, .003)
        a += TAU / 8
        c, q = math.cos(a), math.sin(a)
        solid([put(o, d, z) for o, z in ((.165, FOOT + .3), (.19, FOOT + .36), (.19, -.81), (.165, -.76)) for d in (-.016, .016)], graphite, .003)
bone('gun')
mark(0, 0, X_, AXLE, FOOT, (0, 0, -1))
mark(0, 1, -X_, AXLE, FOOT, (0, 0, -1))
finish('ld-eagle', scale=1.15)
