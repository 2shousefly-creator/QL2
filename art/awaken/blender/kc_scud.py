"""The Scud-B launcher: a long eight-wheeled truck with a cab on either side of
its missile. The missile lies bare on a cradle that turns about the stern until
it stands upright on its launching table. Everything between the cradle and the
table is there to be seen: rams, saddles, clamps, bottles of compressed air."""
import forge
forge.state['tone'] = 'steppe'
from kc_fleet import *

shell_ = material('missile', 0xd3cfb6, .42, wear=.3, bare=0x9d9b8c, dust=.1, grime=.32, edge=.008, noise_scale=6, plates=(.62, .007))
AXLE, R = 1.27, .2            # the missile: height of its axis on the march, and half its width
FOOT, TIP = -1.96, 1.86
HINGE = (0, .72, -1.7)

wheels(.63, .3, [1.4, .74, -.76, -1.42], .3, trucktyre(.26), steer=.5)
bone('body')
# Ladder frame, axles and differentials.
for s in both:
    box(s * .28, .55, 0, .1, .17, 4.1, dark, .012)
for z in (1.4, .74, -.76, -1.42):
    cyl((-.5, .3, z), (.5, .3, z), .05, dark, n=8)
    ball(0, .31, z, .11, .1, .11, dark, 10, 7)
    for s in both:
        cyl((s * .34, .34, z - .13), (s * .34, .56, z - .05), .03, steel, n=8)
cyl((0, .36, 1.2), (0, .34, -1.3), .03, steel, n=8)
for z in (-1.08, -.2, .4, 1.06):
    box(0, .55, z, .5, .1, .07, dark, .008)

# Two narrow cabs, and between them a low cowl under the tip of the missile.
for s in both:
    solid([(s * x, y, z) for x in (.275, .785) for y, z in ((.6, 1.62), (.6, 2.18), (.72, 2.25), (.98, 2.27), (.98, 1.52), (.72, 1.54))], paint, .022)
    solid([(s * x, y, z) for x, y, z in ((.275, .97, 2.26), (.785, .97, 2.26), (.275, .97, 1.52), (.785, .97, 1.52), (.3, 1.42, 2.06), (.74, 1.42, 2.06), (.3, 1.42, 1.56), (.74, 1.42, 1.56), (.3, 1.45, 1.98), (.72, 1.45, 1.98), (.32, 1.45, 1.62), (.72, 1.45, 1.62))], paint, .02)
    # A windscreen in two panes with a bar between them, and the side window.
    pane = lambda x, y: (x, y, 2.262 - (y - .98) * .47)
    for a, b in ((.31, .505), (.535, .745)):
        solid([(s * x, y, z + d) for x, y, z in (pane(a, 1.04), pane(b, 1.04), pane(a, 1.36), pane(b - .02, 1.36)) for d in (.0, .022)], glass, .004)
    solid([(s * x, y, z) for x, y in ((.782, 1.02), (.748, 1.36)) for z in (1.64, 2.06) for x in (x, x + .02)], glass, .004)
    box(s * .8, 1.2, 1.83, .02, .36, .03, plain, .004)
    solid([(s * x, y, z) for x in (.784, .802) for y in (.66, .97) for z in (1.6, 2.1)], plain, .008)
    box(s * .808, .9, 1.68, .02, .03, .1, dark)
    # A deep red sash round the front corner and a step below the door.
    solid([(s * x, y, z) for x in (.784, .806) for y in (.76, .86) for z in (1.6, 2.12)], red, .004)
    box(s * .7, .46, 1.86, .2, .04, .3, dark, .006)
    for y in (.52, .6):
        box(s * .78, y, 1.86, .03, .02, .28, dark, .004)
    # Bumper, lamps, tow hook, mirror on two struts.
    solid([(s * x, y, z) for x in (.26, .8) for y, z in ((.46, 2.2), (.6, 2.24), (.6, 2.33), (.48, 2.33))], dark, .012)
    headlight(s * .58, .72, 2.26, .062)
    headlight(s * .4, .72, 2.26, .045)
    cyl((s * .72, .66, 2.25), (s * .72, .66, 2.275), .03, amber, n=9)
    solid([(s * x, y, z) for x in (.36, .43) for y, z in ((.47, 2.32), (.57, 2.38), (.52, 2.43), (.43, 2.38))], red, .006)
    wire([(s * .7, 1.36, 2.06), (s * .95, 1.36, 2.16), (s * .95, 1.12, 2.18), (s * .78, 1.02, 2.16)], .013, dark, 5)
    box(s * .955, 1.24, 2.17, .06, .22, .03, dark, .008)
    box(s * .955, 1.24, 2.15, .045, .18, .01, glass, .002)
    cyl((s * .52, 1.45, 1.96), (s * .52, 1.49, 1.96), .034, amber, n=9)
hatch(.52, 1.46, 1.74, .13)
badge(-.52, 1.462, 1.76, .14)
slab([(.27, .5, 2.2), (.27, .92, 2.16), (.27, .98, 2.04), (.27, .98, 1.5), (.27, .5, 1.5)], plain, .016)
for i in range(6):
    box(0, .58 + i * .055, 2.2 - i * .006, .44, .022, .03, dark, .004)
box(0, .5, 2.25, .5, .07, .05, dark, .008)
box(0, .5, 2.28, .4, .035, .02, red, .003)

# Engine deck behind the cabs with grilles, air filters and an exhaust drum.
slab([(.74, .62, 1.46), (.76, .62, .98), (.76, .92, 1.46), (.76, .92, .98)], paint, .02)
for s in both:
    grille(s * .53, .93, 1.22, .36, .4, 6)
    box(s * .775, .77, 1.22, .02, .2, .36, dark, .005)
    for i in range(5):
        box(s * .79, .69 + i * .04, 1.22, .02, .014, .33, plain, .002, roll=s * .4)
    # Guards over the front wheels.
    solid([(s * x, y, z) for x in (.44, .8) for y, z in ((.62, 1.6), (.66, 1.5), (.66, .5), (.6, .42), (.7, 1.46), (.7, .54))], plain, .01)
cyl((.72, .98, 1.4), (.72, .98, 1.02), .07, steel, n=14)
cyl((.72, .98, 1.02), (.72, 1.16, .96), .032, dark, n=9)
fueldrum(-.72, .99, 1.2, .36, .075, 'z', green)

# Cabins of the launching crew between the axles: doors, sight glasses, cables.
for s in both:
    solid([(s * x, y, z) for x, y in ((.38, .56), (.8, .56), (.8, 1.06), (.7, 1.16), (.38, 1.16)) for z in (-.42, .42)], paint, .02)
    solid([(s * x, y, z) for x in (.795, .815) for y in (.62, 1.02) for z in (.02, .36)], plain, .008)
    solid([(s * x, y, z) for x in (.795, .813) for y in (.62, 1.02) for z in (-.36, -.04)], plain, .008)
    solid([(s * x, y, z) for x in (.81, .824) for y in (.86, .98) for z in (.08, .3)], glass, .003)
    box(s * .822, .78, .08, .02, .03, .09, dark)
    for i in range(3):
        box(s * .818, .74 + i * .06, -.2, .012, .02, .24, dark, .002)
    solid([(s * x, y, z) for x in (.796, .818) for y in (1.03, 1.055) for z in (-.41, .41)], red, .003)
    hatch(s * .55, 1.17, .16, .11, plain)
    box(s * .55, 1.2, -.24, .24, .08, .22, green, .014)
    # Guards over the rear wheels and bottles of air on top of them.
    solid([(s * x, y, z) for x in (.44, .8) for y, z in ((.62, -.4), (.66, -.48), (.66, -1.7), (.6, -1.8), (.7, -.5), (.7, -1.68))], plain, .01)
    for j in range(2):
        cyl((s * (.52 + j * .16), .79, -.56), (s * (.52 + j * .16), .79, -1.3), .07, green if j else plain, n=14, bevel=.02)
        cyl((s * (.52 + j * .16), .79, -1.3), (s * (.52 + j * .16), .79, -1.36), .028, steel, n=8)
        for z in (-.7, -1.12):
            cyl((s * (.52 + j * .16), .79, z), (s * (.52 + j * .16), .79, z - .035), .078, dark, n=14)
    wire([(s * .52, .79, -1.36), (s * .56, .86, -1.42), (s * .68, .79, -1.36)], .012, steel, 5)
    crate(s * .6, .7, -1.56, .3, .18, .22)
cable([(.4, 1.12, -.36), (.34, 1.02, -.6), (.3, .86, -.9), (.26, .74, -1.2)])
cable([(-.4, 1.12, -.36), (-.35, 1.0, -.62), (-.31, .84, -.94), (-.26, .74, -1.2)])
jerrycan(.62, 1.2, -.02, .3)
aerial(0, .7, 1.45, 1.62, 1.15)
aerial(2, -.72, 1.17, -.36, .95)
pennant(1, -.7, 1.45, 1.6, 1.05)
net([(.46, 1.46, 1.66), (.7, 1.44, 1.86), (.5, 1.18, -.2)], 5, .14)
for x, z, yaw in ((.6, 1.62, .5), (-.6, 1.66, -.7), (-.5, 1.7, 2.6)):
    branch(x, 1.46, z, .26, yaw, 3)

# Stern: bearings of the cradle, the lamps and a plate that throws the fire aside.
for s in both:
    solid([(s * x, y, z) for x in (.3, .37) for y, z in ((.46, -1.5), (.46, -1.94), (.84, -1.62), (.84, -1.78))], plain, .012)
    cyl((s * .27, HINGE[1], HINGE[2]), (s * .41, HINGE[1], HINGE[2]), .085, steel, n=18)
    box(s * .62, .56, -1.92, .16, .08, .03, ruby, .004)
    box(s * .62, .64, -1.86, .3, .05, .1, dark, .008)
box(0, .5, -1.95, .9, .12, .07, dark, .01)

# Four hydraulic legs.
for i, z in enumerate((.56, -1.98)):
    bone(f'jack{i}', (0, .5, z), 'body', k=.24)
    for s in both:
        x = .87 if not i else .5
        cyl((s * x, .3, z), (s * x, .74, z), .045, steel, n=10)
        cyl((s * x, .27, z), (s * x, .31, z), .15, dark, n=16)
        cyl((s * x, .31, z), (s * x, .345, z), .08, red, n=12)
    bone('body')
    for s in both:
        x = .87 if not i else .5
        box(s * (x - .08), .62, z, .22, .16, .12, plain, .014)
        cyl((s * x, .5, z), (s * x, .84, z), .066, dark, n=12)

# The cradle: two beams, struts between them and saddles under the missile.
bone('gun', HINGE, 'body')


def saddle(z, w, low, high, mat, r0=R + .008, r1=R + .055, n=9):
    """Part of a ring round the missile, from one angle to another off straight up."""
    hoop(low, high, n, ((r0, z - w), (r1, z - w), (r1, z + w), (r0, z + w)), mat)


def hoop(low, high, n, section, mat):
    """A section of (radius, z) corners swept round the missile."""
    surface([[(r * math.sin(a), AXLE + r * math.cos(a), z) for r, z in section] for a in (low + (high - low) * i / n for i in range(n + 1))], mat)


for s in both:
    box(s * .27, .99, -.5, .075, .13, 2.9, plain, .012)
    box(s * .27, 1.062, -.5, .09, .016, 2.92, dark, .004)
    for i in range(9):
        box(s * .312, .99, -1.75 + i * .32, .012, .09, .16, dark, .004)
    solid([(s * x, y, z) for x in (.235, .3) for y, z in ((.66, -1.8), (.66, -1.6), (1.05, -1.95), (1.05, -1.3))], plain, .012)
    cyl((s * .2, HINGE[1], HINGE[2]), (s * .3, HINGE[1], HINGE[2]), .1, dark, n=18)
    solid([(s * x, y, z) for x in (.232, .245) for y in (.95, 1.03) for z in (-1.0, -.62)], red, .003)
for z in (-1.34, -.86, -.3, .28, .9):
    box(0, .95, z, .54, .06, .07, plain, .008)
for a, b in ((-1.34, -.86), (-.3, .28), (.28, .9)):
    cyl((-.24, .95, a), (.24, .95, b), .018, plain, n=6)
    cyl((.24, .95, a), (-.24, .95, b), .018, plain, n=6)
for z in (-1.2, -.1, .82):
    saddle(z, .055, 1.75, TAU - 1.75, dark)
    saddle(z, .03, 1.75, TAU - 1.75, red, R + .05, R + .07)
# A ladder along one flank for whoever has to reach the head once it stands.
for x in (.38, .5):
    cyl((x, 1.05, -1.3), (x, 1.05, .96), .013, steel, n=6)
for i in range(13):
    cyl((.38, 1.05, -1.22 + i * .175), (.5, 1.05, -1.22 + i * .175), .01, steel, n=5)
cable([(-.33, 1.04, .9), (-.35, 1.05, .2), (-.33, 1.04, -.5), (-.35, 1.03, -1.3)], rubber, .02)
# The launching table: a ring on four posts over a cone.
for r, m, d in ((.31, dark, 0), (.27, steel, .012)):
    hoop(0, TAU, 28, ((r - .07, -2.06 + d), (r, -2.06 + d), (r, -1.99 + d), (r - .07, -1.99 + d)), m)
for i in range(4):
    a = TAU * i / 4 + TAU / 8
    box(.27 * math.sin(a), AXLE + .27 * math.cos(a), -2.11, .06, .06, .16, plain, .008, roll=a)
box(0, AXLE, -2.2, .56, .56, .035, dark, .012)
surface([[(q * math.sin(TAU * i / 16), AXLE + q * math.cos(TAU * i / 16), z) for i in range(16)] for q, z in ((.2, -2.18), (.09, -2.12), (.01, -2.06))], steel)
for s in both:
    solid([(s * x, y, z) for x in (.24, .29) for y, z in ((1.02, -1.9), (1.02, -1.75), (1.36, -2.2), (1.1, -2.2))], plain, .008)
    # Air lines to the table.
    wire([(s * .26, 1.02, -1.5), (s * .33, 1.06, -1.8), (s * .3, 1.2, -2.08)], .014, dark, 5)

# Clamps that let go once it stands.
for name, s in (('clampL', 1), ('clampR', -1)):
    bone(name, (s * (R + .03), AXLE + .02, -.2), 'gun')
    for z in (-1.2, -.1, .82):
        saddle(z, .04, s * .12, s * 1.62, plain)
        cyl((s * (R + .035), AXLE, z - .07), (s * (R + .035), AXLE, z + .07), .03, steel, n=10)
        box(s * .035, AXLE + R + .035, z, .05, .05, .06, red, .006)
bone('gun')
ram(0, (.6, .34), (1.0, -.96), .052, green, steel, (-.17, .17), 'body')

# The missile, from the nozzle to the tip.
bone('load0-0', (0, AXLE, FOOT), 'gun')


def lathe(rows, mat, n=26):
    surface([[(r * math.sin(TAU * i / n), AXLE + r * math.cos(TAU * i / n), z) for i in range(n)] for z, r in rows], mat)


lathe(((FOOT - .02, .115), (FOOT + .05, .09), (FOOT + .1, .07)), dark, 18)
lathe(((FOOT - .021, .1), (FOOT - .019, .1)), hole, 18)
lathe(((FOOT, .172), (FOOT + .02, .182), (FOOT + .42, R), (.72, R)), shell_)
lathe(((.72, R), (1.0, .192), (1.28, .158), (1.52, .108), (1.7, .058), (1.76, .04)), green)
lathe(((1.76, .04), (1.8, .026), (TIP, .008)), steel, 12)
for z, w, m in ((.7, .035, red), (.755, .012, yellow), (.28, .02, dark), (-.42, .02, dark), (-1.02, .02, dark), (-1.5, .03, red)):
    lathe(((z - w, R), (z - w + .004, R + .006), (z + w - .004, R + .006), (z + w, R)), m)
# Black and white squares show from below how it rolls.
for i in range(8):
    z = -1.3 if i % 2 else -1.19
    hoop(TAU * i / 8, TAU * (i + 1) / 8, 3, ((R - .002, z), (R + .007, z), (R + .007, z + .11), (R - .002, z + .11)), dark)
for i in range(4):
    a = TAU * i / 4
    c, q = math.cos(a), math.sin(a)
    put = lambda out, side, z: (out * q + side * c, AXLE + out * c - side * q, z)
    # Fins with a red tip, vanes in the jet and a duct along the tanks.
    solid([put(o, d, z) for o, z, w in ((.17, FOOT + .02, .014), (.17, FOOT + .5, .014), (.34, FOOT + .02, .008), (.34, FOOT + .24, .008)) for d in (-w, w)], shell_, .004)
    solid([put(o, d, z) for o, z in ((.335, FOOT + .015), (.335, FOOT + .25), (.375, FOOT + .015), (.375, FOOT + .19)) for d in (-.01, .01)], red, .003)
    solid([put(o, d, z) for o in (.03, .09) for z in (FOOT - .055, FOOT + .02) for d in (-.006, .006)], dark, .002)
    a += TAU / 8
    c, q = math.cos(a), math.sin(a)
    put = lambda out, side, z: (out * q + side * c, AXLE + out * c - side * q, z)
    solid([put(o, d, z) for d in (-.02, .02) for o, z in ((R - .01, FOOT + .5), (R + .02, FOOT + .56), (R + .02, .55), (R - .01, .64))], shell_, .004)
    for z in (-.72, .02):
        solid([put(o, d, z + e) for d in (-.045, .045) for e in (-.06, .06) for o in (R - .02, R + .005)], plain, .003)
badge(0, AXLE + R + .004, .5, .1)
mark(0, 0, 0, AXLE, FOOT, (0, 0, -1))
finish('kc-scud', scale=1.2)
