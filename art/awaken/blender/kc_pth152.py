"""PTH-152, the wheeled howitzer: an armoured cab, a spare wheel and, over the
two rear axles, a turret split in two. The barrel, as long as the truck, lies
on trunnions between the halves, so that it is free to rise through the gap.
Two rams under the cradle lift it, and a clamp behind the cab holds it on the
march."""
import forge
forge.state['tone'] = 'autumn'
from kc_fleet import *

wheels(.6, .29, [1.62, 1.0, -.62, -1.24], .29, trucktyre(.25), steer=.5)
bone('body')
# Frame, fuel tanks and lockers between the axles.
for s in both:
    box(s * .3, .5, -.1, .1, .16, 3.9, dark, .012)
    fueldrum(s * .56, .46, .2, .6, .16, 'z', green)
    box(s * .56, .47, -.24, .3, .28, .2, plain, .016)
    box(s * .66, .7, -.93, .16, .03, 1.5, plain, .006)
    solid([(s * a, y, z) for a in (.44, .76) for y, z in ((.64, 2.0), (.68, 1.94), (.68, .66), (.62, .6), (.72, 1.9), (.72, .7))], plain, .01)
for z in (1.62, 1.0, -.62, -1.24):
    cyl((-.5, .29, z), (.5, .29, z), .05, dark, n=8)
    ball(0, .3, z, .11, .1, .11, dark, 10, 7)
# Square armoured cab, low enough for the barrel to lie over it.
low = placed(0, 0, 0)
low.m = Matrix.Diagonal((1, 1, .9, 1))
low.__enter__()
# Square armoured cab.
slab([(.7, .62, 2.06), (.72, .62, .92), (.72, 1.0, 2.1), (.74, 1.0, .92), (.62, 1.42, 1.86), (.64, 1.44, .96)], paint, .025)
solid([(s * a, y, z) for s in both for a, y, z in ((.62, 1.05, 2.095), (.555, 1.34, 1.93), (.62, 1.05, 2.12), (.555, 1.34, 1.955))], dark, .006)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.05, 1.07, 2.115), (.57, 1.07, 2.115), (.05, 1.32, 1.97), (.52, 1.32, 1.97), (.05, 1.08, 2.13), (.57, 1.08, 2.13), (.05, 1.33, 1.985), (.52, 1.33, 1.985))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.73, 1.06, 1.84), (.675, 1.32, 1.76), (.73, 1.06, 1.44), (.675, 1.32, 1.44), (.75, 1.06, 1.84), (.695, 1.32, 1.76), (.75, 1.06, 1.44), (.695, 1.32, 1.44))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.725, .66, 1.9), (.745, 1.02, 1.9), (.725, .66, 1.34), (.745, 1.02, 1.34), (.745, .66, 1.9), (.765, 1.02, 1.9), (.745, .66, 1.34), (.765, 1.02, 1.34))], plain, .008)
    solid([(s * a, y, z) for a, y, z in ((.735, .7, 1.26), (.755, .98, 1.26), (.735, .7, .94), (.755, .98, .94), (.755, .7, 1.26), (.775, .98, 1.26), (.755, .7, .94), (.775, .98, .94))], red, .005)
    box(s * .78, .9, 1.42, .02, .025, .1, dark)
    wire([(s * .6, 1.3, 1.9), (s * .86, 1.32, 2.06), (s * .86, 1.12, 2.06), (s * .7, 1.08, 2.0)], .014, dark, 5)
    box(s * .865, 1.2, 2.06, .06, .2, .03, dark, .008)
    headlight(s * .54, .76, 2.08, .062)
    cyl((s * .4, .75, 2.09), (s * .4, .75, 2.11), .03, amber, n=9)
    box(s * .6, .42, 1.98, .24, .04, .16, dark, .006)
    solid([(s * a, y, z) for a in (.26, .33) for y, z in ((.44, 2.08), (.56, 2.16), (.5, 2.22), (.4, 2.14))], dark, .006)
solid([(s * a, y, z) for s in both for a, y, z in ((.74, .46, 2.06), (.74, .62, 2.12), (.72, .46, 2.16), (.72, .62, 2.17))], dark, .014)
box(0, .54, 2.165, .5, .08, .02, red, .004)
for i in range(6):
    box(-.24 + i * .096, .82, 2.105, .03, .2, .02, dark, .004)
hatch(-.32, 1.43, 1.36, .14)
machinegun(-.42, 1.62, 1.3, .8)
badge(.3, 1.445, 1.4, .13)
box(0, 1.46, 1.8, .9, .035, .07, dark, .008)
for x in (-.3, 0, .3):
    cyl((x, 1.47, 1.83), (x, 1.47, 1.85), .034, amber, n=9)
aerial(0, .56, 1.42, 1.02, 1.0)
pennant(1, -.56, 1.42, 1.02, .95)
low.__exit__()
# Behind the cab: a spare wheel, an air filter, the exhaust and a tool chest.
spare(-.3, .96, .74, .27, .19)
box(.34, .96, .74, .5, .56, .24, plain, .02)
grille(.34, 1.25, .74, .4, .2, 4)
cyl((.66, .7, .74), (.66, 1.5, .7), .05, dark, n=10)
for z in (.5, .34):
    crate(0, .62, z, .7, .16, .14)
cable([(-.3, .74, .5), (-.32, .74, .0), (-.3, .74, -.2)])
# Turntable and a stern plate with ammunition ports.
box(0, .68, -.95, 1.1, .14, 1.9, plain, .016)
cyl((0, .74, -.86), (0, .82, -.86), .62, dark, n=32)
box(0, .62, -1.94, 1.3, .3, .06, dark, .012)
for s in both:
    box(s * .5, .68, -1.98, .12, .07, .02, ruby, .004)
    box(s * .2, .62, -1.98, .24, .2, .02, plain, .006)
# Hydraulic legs, two abreast of the turret and two at the stern.
for i, z in enumerate((-.27, -1.74)):
    bone(f'jack{i}', (0, .5, z), 'body', k=.22)
    for s in both:
        cyl((s * .66, .3, z), (s * .66, .74, z), .045, steel, n=10)
        cyl((s * .66, .27, z), (s * .66, .32, z), .14, dark, n=16)
        cyl((s * .66, .32, z), (s * .66, .35, z), .08, red, n=12)
    bone('body')
    for s in both:
        box(s * .62, .62, z, .22, .24, .14, plain, .014)
        cyl((s * .66, .5, z), (s * .66, .8, z), .066, dark, n=12)
# The clamp that holds the barrel on the march folds back before it rises.
for s in both:
    cyl((s * .4, .62, .56), (s * .3, 1.24, .56), .026, dark)
cyl((-.34, 1.24, .56), (.34, 1.24, .56), .03, dark)
bone('lock', (0, 1.24, .56), 'body')
for s in both:
    cyl((s * .24, 1.24, .56), (s * .12, 1.46, .56), .022, plain)
    solid([(s * a, y, .56 + d) for a, y in ((.1, 1.4), (.13, 1.38), (.15, 1.56), (.12, 1.58)) for d in (-.03, .03)], plain, .004)
solid([(s * a, y, .56 + d) for s in both for a, y in ((.13, 1.38), (.08, 1.41), (.13, 1.42), (.08, 1.45)) for d in (-.03, .03)], plain, .004)

bone('turret', (0, .82, -.86))
# Floor, a low bridge across the rear and the two crew cabins on top of it.
slab([(.6, .82, .1), (.66, .82, -.1), (.66, .82, -1.7), (.58, .82, -1.88), (.6, .93, .1), (.66, .93, -.1), (.66, .93, -1.7), (.58, .93, -1.88)], paint, .02)
for s in both:
    solid([(s * a, y, z) for a, y, z in (
        (.22, .92, .1), (.58, .92, .1), (.67, .92, -.1), (.67, .92, -1.66), (.58, .92, -1.86), (.22, .92, -1.86),
        (.22, 1.3, .06), (.56, 1.28, .04), (.69, 1.26, -.12), (.69, 1.28, -1.68), (.56, 1.3, -1.86), (.22, 1.3, -1.86),
        (.22, 1.72, -.22), (.45, 1.7, -.24), (.53, 1.68, -.34), (.55, 1.74, -1.5), (.48, 1.74, -1.72), (.22, 1.74, -1.74))], paint, .028)
    # Cheek of the gap, with the bearing the gun hangs on.
    solid([(s * a, y, z) for a in (.196, .226) for y, z in ((.94, .06), (1.3, .02), (1.68, -.24), (1.7, -.9), (.94, -.98))], plain, .006)
    cyl((s * .172, 1.54, -.42), (s * .23, 1.54, -.42), .17, dark, n=26)
    for i in range(8):
        a = i * math.pi / 4 + .2
        ball(s * .172, 1.54 + .135 * math.sin(a), -.42 + .135 * math.cos(a), .016, .016, .016, steel, 6, 4)
    # A deep red band along the flank, doors, sight glasses, smoke launchers.
    solid([(s * a, y, z) for a, y, z in ((.668, 1.34, -.36), (.672, 1.36, -1.6), (.61, 1.5, -.38), (.622, 1.54, -1.58), (.69, 1.34, -.36), (.694, 1.36, -1.6), (.632, 1.5, -.38), (.644, 1.54, -1.58))], red, .006)
    solid([(s * a, y, z) for a, y, z in ((.672, .96, -.5), (.672, .96, -.98), (.684, 1.24, -.5), (.684, 1.24, -.98), (.692, .96, -.5), (.692, .96, -.98), (.704, 1.24, -.5), (.704, 1.24, -.98))], plain, .008)
    box(s * .706, 1.1, -.6, .02, .03, .1, dark)
    box(s * .71, 1.06, -1.34, .08, .24, .32, plain, .014)
    solid([(s * a, y, z) for a, y, z in ((.32, 1.42, -.0), (.5, 1.41, -.01), (.34, 1.54, -.085), (.47, 1.53, -.095), (.32, 1.42, .02), (.5, 1.41, .01), (.34, 1.54, -.065), (.47, 1.53, -.075))], glass, .004)
    dischargers(s * .56, 1.64, -.34, s, 4)
    wire([(s * .53, 1.76, -.8), (s * .62, 1.78, -.8), (s * .62, 1.78, -1.4), (s * .53, 1.76, -1.4)], .012, dark, 5)
    solid([(s * a, y, z) for a, y, z in ((.26, 1.0, -1.86), (.52, 1.0, -1.86), (.26, 1.56, -1.8), (.44, 1.56, -1.8), (.26, 1.0, -1.885), (.52, 1.0, -1.885), (.26, 1.56, -1.825), (.44, 1.56, -1.825))], plain, .01)
hatch(-.38, 1.72, -.66, .13)
hatch(.38, 1.72, -.6, .12, plain)
box(.36, 1.79, -.3, .16, .13, .18, dark, .016)
cyl((.36, 1.8, -.21), (.36, 1.8, -.198), .044, glass, n=12)
grille(.38, 1.745, -1.22, .24, .4, 7)
badge(-.38, 1.735, -1.2, .1)
# Magazine at the rear of the gap: the next rounds lie ready behind the breech.
box(0, 1.08, -1.62, .4, .32, .44, dark, .014)
for x in (-.12, 0, .12):
    cyl((x, 1.27, -1.82), (x, 1.27, -1.5), .05, green, n=12)
    cyl((x, 1.27, -1.5), (x, 1.27, -1.38), .05, yellow, .014, n=12)
bedroll(0, 1.8, -1.66, .84, .07)
net([(.46, 1.72, -1.52), (-.5, 1.72, -1.5), (.46, 1.7, -.36), (-.42, 1.7, -.34), (.3, 1.86, -1.66)], 8, .2, 5)
box(0, .97, .06, .38, .1, .06, plain, .01)
# Cradle on its trunnions, with the brake and the recuperator above the barrel.
bone('gun', (0, 1.54, -.42), 'turret')
cyl((-.18, 1.54, -.42), (.18, 1.54, -.42), .125, steel, n=22)
for s in both:
    solid([(s * a, y, z) for a in (.128, .158) for y, z in ((1.4, -.72), (1.62, -.72), (1.4, .44), (1.6, .44), (1.36, -.2), (1.7, -.42))], plain, .008)
    cyl((s * .072, 1.71, -.62), (s * .072, 1.71, .5), .05, steel, n=12)
    cyl((s * .072, 1.71, .5), (s * .072, 1.71, .56), .036, dark, n=12)
solid([(s * a, y, z) for s in both for a, y, z in ((.15, 1.38, -.72), (.15, 1.42, -.72), (.15, 1.38, .46), (.15, 1.42, .46), (.1, 1.35, -.6), (.1, 1.35, .36))], plain, .01)
for z in (-.6, -.05, .42):
    slab([(.13, 1.64, z - .03), (.13, 1.78, z - .03), (.13, 1.64, z + .03), (.13, 1.78, z + .03)], dark, .01)
for s in both:
    box(s * .1, 1.36, .06, .03, .1, .1, dark, .008)
ram(0, (1.0, -.04), (1.35, .06), .042, green, steel, (-.1, .1))
bone('barrel0', (0, 1.54, -.1), 'gun', k=.3)
Y = 1.54
box(0, Y, -.84, .23, .25, .2, dark, .024)
cyl((0, Y, -.96), (0, Y, -.93), .066, steel, n=14)
box(.13, Y + .04, -.86, .04, .05, .1, steel, .008)
cyl((0, Y, -.74), (0, Y, .9), .11, green, .104, n=20)
cyl((0, Y, .9), (0, Y, 3.1), .088, green, .078, n=20)
for z in (.52, .88, 1.4, 1.9, 2.4):
    cyl((0, Y, z), (0, Y, z + .04), .12 if z < 1 else .1, dark, n=20)
cyl((0, Y, 2.0), (0, Y, 2.16), .094, red, n=20)
# Two-chamber brake like a box.
for i in range(2):
    z = 3.08 + i * .2
    solid([(s * a, Y + q * h, z + d) for s in both for q in both for a, h, d in ((.17, .08, .0), (.17, .08, .07), (.1, .12, .0), (.1, .12, .07))], dark, .01)
    for s in both:
        box(s * .1, Y + .085, z + .13, .1, .03, .14, dark, .006)
        box(s * .1, Y - .085, z + .13, .1, .03, .14, dark, .006)
solid([(s * a, Y + q * h, z) for s in both for q in both for a, h, z in ((.16, .08, 3.48), (.16, .08, 3.54), (.09, .115, 3.48), (.09, .115, 3.54))], dark, .01)
cyl((0, Y, 3.0), (0, Y, 3.5), .074, dark, n=14)
cyl((0, Y, 3.54), (0, Y, 3.544), .066, hole, n=14)
mark(0, 0, 0, Y, 3.56)
finish('kc-pth152', scale=1.16)
