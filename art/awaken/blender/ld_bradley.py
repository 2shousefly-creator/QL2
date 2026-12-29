"""M2A4 Bradley: a tall box on tracks with a flat raked bow under reactive
bricks, an off-centre turret with a long 25 mm gun and two Iron Fist
launchers on its corners."""
from ld_fleet import *

tile = material('eratile', 0xab8450, .6, wear=.4, bare=0x8f989d, dust=.2, grime=.35, edge=.009, noise_scale=7)
zs = [.98, .62, .26, -.1, -.46, -.82]
bandtrack(.64, .24, zs, .165, (1.36, .42, .13), (-1.2, .42, .15), 52)
bone('body')
slab([(.5, .22, 1.2), (.5, .22, -1.25), (.52, .52, 1.52), (.52, .56, -1.4)], graphite, .02)
# Upper hull: flat glacis, straight sides, flat roof.
slab([(.78, .52, 1.5), (.78, .52, -1.4), (.78, .64, 1.5), (.78, 1.05, .52), (.76, 1.12, .3), (.76, 1.12, -1.36), (.78, .96, -1.42)], hull_, .02)
# Reactive bricks over the bow.
for j in range(3):
    for i in range(6):
        t = .14 + j * .28
        box(-.6 + i * .24, .64 + .41 * t + .035, 1.5 - .98 * t + .015, .22, .05, .27, tile if (i + j) % 3 else sand, .01, pitch=.397)
for s in both:
    lamps(.6, .6, 1.52, s, .1, .034)
    # Appliqué blocks along both flanks, a blue line above them.
    for i in range(6):
        z = 1.08 - i * .46
        solid([(s * a, y, z + d) for a in (.77, .9) for y, d in ((.4, -.2), (.4, .2), (.84, -.21), (.84, .21))], hull_ if i % 2 else tile, .016)
        box(s * .905, .62, z, .012, .26, .28, grey, .006)
    box(s * .79, .92, -.05, .02, .03, 2.6, blue)
    for z in (.9, -.02, -.94):
        box(s * .785, 1.0, z, .02, .05, .1, graphite, .004)
    mirror_(.7, 1.02, .58, s, .1)
    lightbar(s * .62, .82, -1.43, .12, yaw=math.pi, mat=hot)
# Ramp with its door, stowage on both sides of it.
box(0, .7, -1.42, .9, .6, .06, hull_, .016)
box(-.16, .72, -1.455, .4, .46, .02, grey, .01)
for s in both:
    box(s * .62, .74, -1.46, .22, .3, .14, sand, .016)
hatch(.5, 1.12, .3, .13)
vent(-.46, 1.13, .42, .42, .34, 6)
panels([(.42, 1.13, -.98, .5, .5, 0, 0, 0), (-.42, 1.13, -.98, .5, .5, 0, 0, 0)])
emblem(-.42, 1.14, -.98, .16)
aerial(0, .66, 1.12, -1.25, .9)
box(0, 1.16, -1.22, .9, .08, .16, graphite, .012)

# Turret a hand to the right of the middle.
X = -.08
bone('turret', (X, 1.12, -.2))
cyl((X, 1.1, -.2), (X, 1.17, -.2), .47, graphite, n=30)
box_ = lambda pts, mat, bevel=.014: solid([(X + s * a, y, z) for s in both for a, y, z in pts], mat, bevel)
box_([(.3, 1.16, .34), (.5, 1.16, .06), (.5, 1.16, -.58), (.4, 1.16, -.74), (.24, 1.5, .1), (.38, 1.52, -.06), (.4, 1.52, -.56), (.32, 1.5, -.68)], hull_, .018)
for s in both:
    # Spaced side armour and its cobalt field.
    solid([(X + s * a, y, z) for a, y, z in ((.5, 1.2, .02), (.5, 1.2, -.54), (.42, 1.46, -.06), (.43, 1.46, -.52), (.55, 1.2, .0), (.55, 1.2, -.54), (.47, 1.46, -.07), (.48, 1.46, -.52))], sand, .012)
    solid([(X + s * a, y, z) for a, y, z in ((.545, 1.26, -.12), (.545, 1.26, -.42), (.5, 1.4, -.14), (.5, 1.4, -.42), (.562, 1.26, -.12), (.562, 1.26, -.42), (.516, 1.4, -.14), (.516, 1.4, -.42))], cobalt, .003)
    # Four flat radars of the active protection, one at each corner.
    for z, yaw in ((.16, .85), (-.66, 2.4)):
        with placed(X + s * (.37 if z > 0 else .36), 1.36, z, yaw=s * yaw, pitch=-.25):
            box(0, 0, 0, .15, .15, .03, graphite, .006)
            box(0, 0, .018, .115, .115, .01, grey, .002)
            box(0, 0, .024, .05, .05, .004, glow)
# Launchers of Iron Fist turn on the corners of the roof.
for i, s in enumerate((1, -1)):
    bone(f'fist{i}', (X + s * .3, 1.52, -.5), 'turret')
    cyl((X + s * .3, 1.5, -.5), (X + s * .3, 1.56, -.5), .075, graphite, n=14)
    with placed(X + s * .3, 1.62, -.5, yaw=s * .7, pitch=-.3):
        box(0, 0, 0, .15, .1, .16, hull_, .012)
        for q in both:
            cyl((q * .036, 0, .05), (q * .036, 0, .14), .03, graphite, n=12)
            cyl((q * .036, 0, .139), (q * .036, 0, .142), .022, glow, n=10)
bone('turret')
# Twin launcher for TOW missiles folded against the left side.
solid([(X + .56 + a, y, z) for a in (0, .15) for y, z in ((1.26, -.5), (1.26, .12), (1.5, -.5), (1.5, .12))], hull_, .014)
for y in (1.32, 1.44):
    cyl((X + .635, y, .1), (X + .635, y, .135), .05, graphite, n=12)
    cyl((X + .635, y, .134), (X + .635, y, .137), .04, hole, n=12)
optic(X - .14, 1.52, -.12)
hatch(X + .12, 1.52, -.24, .12)
box(X, 1.53, -.42, .2, .02, .12, cobalt, .004)
tubes(X + .36, 1.2, .24, 1, 4, .75)
tubes(X - .36, 1.2, .24, -1, 4, .75)
box(X, 1.32, -.78, .6, .24, .14, graphite, .014)
aerial(1, X - .34, 1.5, -.62, .8, 'turret')
bone('gun', (X, 1.32, .22), 'turret')
solid([(X + s * a, y, z) for s in both for a, y, z in ((.13, 1.22, .18), (.13, 1.43, .1), (.08, 1.25, .42), (.08, 1.39, .4))], graphite, .014)
cyl((X - .11, 1.3, .3), (X - .11, 1.3, .62), .014, graphite, n=8)
bone('barrel0', (X, 1.32, .4), 'gun', k=.1)
cyl((X, 1.32, .36), (X, 1.32, .56), .05, hull_, .04, n=12)
cyl((X, 1.32, .54), (X, 1.32, 1.56), .023, graphite, .02, n=12)
for i in range(18):
    # Spiral fluting that sheds the heat.
    z = .58 + i * .04
    cyl((X, 1.32, z), (X, 1.32, z + .018), .031, steel, n=10)
cyl((X, 1.32, 1.5), (X, 1.32, 1.64), .036, graphite, n=12, bevel=.004)
for i in range(3):
    for q in both:
        box(X + q * .032, 1.32, 1.53 + i * .036, .012, .034, .018, hole)
cyl((X, 1.32, 1.639), (X, 1.32, 1.642), .018, hole, n=10)
mark(0, 0, X, 1.32, 1.66)
finish('ld-bradley', scale=.94)
