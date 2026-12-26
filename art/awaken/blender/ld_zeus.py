"""Zeus, the siege tank: a citadel on four track units with a cannon on each
shoulder."""
from ld_fleet import *

def pod(z, first):
    """One of four track units, each driven by its own hub."""
    wheels(.86, .19, [z + .27, z, z - .27], .155, disc(.24), first)
    wheels(.86, .4, [z - .46], .13, hubdrive(.26), first + 6)
    wheels(.86, .4, [z + .46], .13, disc(.22), first + 8)


pod(.86, 0)
pod(-.86, 10)
path = []
for i in range(7):
    a = .7 + (math.pi - .7) * i / 6
    path.append((1.32 + .146 * math.sin(a), .4 - .146 * math.cos(a)))
for i in range(7):
    a = math.pi + (math.pi - .7) * i / 6
    path.append((.4 + .146 * math.sin(a), .4 - .146 * math.cos(a)))
path += [(.52, .036), (.86, .036), (1.2, .036)]
with copied(shift(z=-1.72)):
    with mirrored():
        belt(1, .86, path, .38, 30, pad)
bone('body')
# A narrow keel carries the weight; armoured boots cover each track unit.
slab([(.62, .3, 1.2), (.62, .3, -1.3), (.62, .56, 1.5), (.6, .8, .9), (.6, .84, -1.3), (.6, .56, -1.5)], graphite, .02)
slab([(.7, .62, 1.3), (.42, .56, 1.6), (.72, .92, .4), (.44, .9, .8), (.72, .94, -1.3), (.72, .62, -1.46)], hull_, .025)
slab([(.34, .585, 1.605), (.24, .86, .98), (.34, .57, 1.605), (.24, .91, .94)], cobalt, .006)
for s in both:
    for q in both:
        z = q * .86
        solid([(s * x, y, z + c) for x, y, c in ((.62, .6, .66), (.62, .6, -.66), (1.12, .58, .62), (1.12, .58, -.62), (.66, .8, .46), (.66, .8, -.46), (1.04, .78, .42), (1.04, .78, -.42), (1.14, .42, .3), (1.14, .42, -.3), (.62, .52, .68), (.62, .52, -.68))], hull_, .022)
        solid([(s * x, y, z + c) for x, y, c in ((1.125, .57, .34), (1.125, .57, -.34), (1.15, .43, .2), (1.15, .43, -.2), (1.05, .76, .26), (1.05, .76, -.26), (1.14, .57, .34), (1.14, .57, -.34), (1.165, .43, .2), (1.165, .43, -.2), (1.065, .77, .26), (1.065, .77, -.26))], cobalt if q > 0 else grey, .006)
        wire([(s * 1.128, .6, z + .56), (s * 1.128, .6, z - .56)], .014, glow, 4)
        box(s * .86, .81, z, .22, .03, .5, graphite, .008)
        vent(s * .86, .83, z, .16, .4, 5)
    # Pistons and a sponson in the gap between the units.
    cyl((s * .66, .5, 0), (s * .98, .46, .3), .05, steel, n=9)
    cyl((s * .66, .5, 0), (s * .98, .46, -.3), .05, steel, n=9)
    solid([(s * a, y, z) for a, y, z in ((.66, .4, .2), (.66, .4, -.2), (.92, .5, .14), (.92, .5, -.14), (.66, .84, .18), (.66, .84, -.18), (.9, .72, .12), (.9, .72, -.12))], graphite, .015)
    box(s * .925, .61, 0, .02, .1, .16, blue)
    lightbar(s * .52, .66, 1.5, .24, yaw=s * .55)
    lens(s * .36, .64, 1.565, .045, amber, pitch=-.2)
    box(s * .42, .66, -1.475, .4, .13, .06, graphite, .01)
    box(s * .42, .66, -1.51, .32, .07, .02, hot, .004)
    vent(s * .42, .95, -1.06, .44, .4, 5)
box(0, .95, -1.06, .3, .07, .5, grey, .02)
for x in (-.12, 0, .12):
    box(x, .93, .62, .08, .035, .03, visor, .004)
cyl((0, .9, -.04), (0, .98, -.04), .68, graphite, n=28)

bone('turret', (0, .96, -.04))
# A citadel: wedge brow, high shoulders that hold the guns, a deep bustle.
slab([(.24, .98, .86), (.62, .98, .3), (.66, .98, -.8), (.24, 1.12, .96), (.7, 1.14, .3), (.7, 1.12, -.9), (.2, 1.5, .34), (.5, 1.54, .0), (.54, 1.54, -.74)], hull_, .025)
pair([(.06, 1.14, .955), (.06, 1.46, .43), (.24, 1.14, .95), (.2, 1.46, .4), (.06, 1.14, .985), (.06, 1.475, .46), (.25, 1.14, .98), (.21, 1.475, .43)], cobalt, .006)
slab([(.6, 1.04, -.82), (.6, 1.4, -.82), (.54, 1.06, -1.14), (.54, 1.36, -1.12)], graphite, .018)
for i in range(4):
    box(-.36 + i * .24, 1.21, -1.145, .19, .22, .02, grey, .004)
for s in both:
    # Shoulder sponsons around each cannon.
    solid([(s * a, y, z) for a, y, z in ((.56, 1.0, -.5), (1.0, 1.04, -.44), (.56, 1.44, -.5), (.94, 1.4, -.44), (.56, 1.02, .42), (.98, 1.06, .36), (.56, 1.4, .34), (.92, 1.36, .28))], hull_, .025)
    solid([(s * a, y, z) for a, y, z in ((1.0, 1.08, -.36), (.955, 1.36, -.36), (.99, 1.1, .28), (.945, 1.34, .2), (1.018, 1.08, -.36), (.973, 1.36, -.36), (1.008, 1.1, .28), (.963, 1.34, .2))], cobalt, .006)
    wire([(s * 1.005, 1.045, .34), (s * 1.02, 1.03, -.44)], .014, glow, 4)
    tubes(s * .8, 1.42, -.24, s, 3, 1.0)
    # Interceptors that catch rockets.
    cyl((s * .36, 1.54, -.56), (s * .36, 1.6, -.56), .12, graphite, n=14)
    solid([(s * .36 + q * a, y, z) for q in both for a, y, z in ((.09, 1.6, -.66), (.09, 1.6, -.46), (.06, 1.73, -.63), (.06, 1.75, -.49))], hull_, .01)
    box(s * .36, 1.67, -.455, .1, .06, .02, blue)
vent(0, 1.55, -.58, .3, .28, 4)
hatch(.2, 1.54, -.16, .13)
optic(-.2, 1.54, .02, 1.2)
aerial(0, -.48, 1.5, -.72, .7, 'turret')
aerial(1, .48, 1.5, -.72, .55, 'turret')
bone('sentry', (.2, 1.64, -.16), 'turret')
cyl((.2, 1.57, -.16), (.2, 1.66, -.16), .05, graphite, n=10)
solid([(.2 + q * a, y, z) for q in both for a, y, z in ((.06, 1.66, -.26), (.06, 1.66, .0), (.045, 1.79, -.24), (.05, 1.77, -.02))], hull_, .01)
for q in both:
    cyl((.2 + q * .03, 1.71, -.02), (.2 + q * .03, 1.71, .34), .018, graphite, n=8)
lens(.2, 1.76, -.0, .022)
bone('gun', (0, 1.21, .3), 'turret')
for i, s in enumerate(both):
    bone('gun')
    cyl((s * .76, 1.21, .24), (s * .76, 1.21, .62), .2, graphite, .15, n=10, bevel=.02)
    barrel(f'barrel{i}', s * .76, 1.21, .56, 1.86, .086, k=.36, square=True, coil=4)
finish('ld-zeus', scale=1.1)
