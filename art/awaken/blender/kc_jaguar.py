"""Jaguar, the heavy tank: a toothed plough, blocks of reactive armour, missile
boxes on the cheeks and a pair of heavy guns that fire one after the other."""
from kc_fleet import *

white = material('white', 0xeee9da, .55, wear=.5, dust=.1, edge=.008)

runninggear(.79, .33, [.78, .44, .1, -.24, -.58, -.9], .165, (1.1, .33, .14), (-1.18, .34, .15), 50, low=.03)
bone('body')
# Hull tub, sloped glacis, engine deck.
solid([(s * .6, y, z) for s in both for y, z in ((.24, .95), (.24, -1.16), (.52, 1.27), (.74, .72), (.74, -.92), (.7, -1.27), (.46, -1.3))], paint, .02)
mudguard(.6, 1.0, .64, -1.14, 1.12)
for s in both:
    # Stowage bins and flexible side skirts with a repaired panel.
    box(s * .82, .73, -.28, .3, .15, .62, plain, .018)
    box(s * .82, .73, .38, .3, .13, .5, paint, .018)
    for z in (-.5, -.08, .22, .54):
        box(s * .975, .73, z, .012, .05, .03, dark)
    for i in range(6):
        z = -.98 + i * .39
        solid([(s * x, y, z + d) for x, y in ((1.005, .67), (1.035, .67), (1.05, .36), (1.02, .36)) for d in (-.185, .185)], (red if i == 1 and s > 0 else paint if i % 2 else plain), .006)
        for d in (-.13, .13):
            cyl((s * 1.03, .62, z + d), (s * 1.05, .62, z + d), .014, steel, n=6)
    headlight(s * .42, .66, .98, .05)
    cable([(s * .56, .73, .84), (s * .57, .76, .3), (s * .56, .76, -.4), (s * .5, .78, -.86)])
    solid([(s * a, y, z) for a in (.47, .56) for y, z in ((.44, 1.26), (.54, 1.24), (.5, 1.33), (.44, 1.32))], dark, .006)
    fueldrum(s * .27, .74, -1.36, .5, .115)
bricks([(x, .6 + .075 * r, 1.13 - .165 * r, 0, .42) for r in range(3) for x in (-.4, -.2, 0, .2, .4)], marked=(4, 12))
grille(0, .755, -.72, .86, .4, 7)
box(0, .75, -1.02, .8, .02, .1, dark)
log(0, .6, -1.36, 1.3, .07)
box(.0, .4, 1.27, .3, .14, .03, plain, .008)
shovel(.62, .765, .1, .55)
cyl((0, .73, .02), (0, .8, .02), .52, dark, n=26)
aerial(0, -.45, .74, -.95, .85, 'body')

# Tusks welded to the skirts and twin exhaust stacks at the back.
for s in both:
    for i in range(5):
        z = -.79 + i * .39
        cyl((s * 1.03, .52, z), (s * 1.24, .47, z + .07), .055, steel, .006, n=7)
        cyl((s * 1.02, .52, z), (s * 1.06, .515, z + .01), .075, dark, n=8)
    cyl((s * .5, .74, -1.12), (s * .5, 1.12, -1.2), .075, dark, n=12)
    cyl((s * .5, 1.12, -1.2), (s * .5, 1.24, -1.3), .08, dark, .09, n=12)
    cyl((s * .5, 1.238, -1.299), (s * .5, 1.242, -1.302), .07, hole, n=12)
    for i in range(3):
        cyl((s * .5, .82 + i * .1, -1.14 - i * .02), (s * .5, .85 + i * .1, -1.146 - i * .02), .09, red if i == 1 else steel, n=12)
    # Second skin of plate over the bow.
    solid([(s * a, y, z) for a, y, z in ((.5, .78, .78), (.98, .76, .7), (.5, .6, 1.24), (.98, .52, 1.26), (.5, .83, .8), (.98, .81, .72), (.5, .65, 1.28), (.98, .57, 1.3))], paint, .01)
# Plough with a jaguar's jaw painted on it.
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.44, .3, 1.2), (.56, .3, 1.2), (.44, .42, 1.2), (.56, .42, 1.2), (.44, .24, 1.52), (.56, .24, 1.52), (.44, .38, 1.5), (.56, .38, 1.5))], dark, .012)
    solid([(s * a, y, z) for a, y, z in ((0, .06, 1.72), (0, .56, 1.52), (0, .06, 1.66), (0, .56, 1.46), (1.1, .06, 1.42), (1.1, .5, 1.3), (1.1, .06, 1.36), (1.1, .5, 1.24))], red, .014)
    solid([(s * a, y, z) for a, y, z in ((0, .52, 1.55), (0, .6, 1.52), (0, .52, 1.46), (0, .6, 1.44), (1.12, .46, 1.33), (1.12, .54, 1.3), (1.12, .46, 1.22), (1.12, .54, 1.2))], dark, .012)
    for i in range(5):
        x, z = s * (.12 + i * .21), 1.71 - (.12 + i * .21) * .272
        solid([(x + q * .085, y, z + d) for q, y, d in ((-1, .45, -.16), (1, .45, -.16), (0, .2, -.045), (-1, .45, -.12), (1, .45, -.12), (0, .2, -.02))], white, .004)
        solid([(x + q * .06, y, z + d) for q in both for y, d in ((.13, -.04), (.13, .02), (.02, .02), (.02, .07))], steel, .006)

bone('turret', (0, .8, .02))
rows = []
for y, w, f, b in ((.8, .5, .6, .46), (.84, .58, .72, .52), (.95, .6, .7, .54), (1.06, .52, .52, .48), (1.13, .38, .3, .36), (1.155, .2, .12, .2)):
    rows.append([(w * math.copysign(abs(math.cos(q)) ** .9, math.cos(q)), y, .02 + (f if math.sin(q) > 0 else b) * math.sin(q)) for q in (TAU * i / 24 for i in range(24))])
surface(rows, paint, bevel=0)
# Wedges of reactive blocks fan out from the gun.
blocks = []
for s in both:
    for i in range(4):
        a = .34 + i * .32
        for r in range(2):
            blocks.append((s * (.6 - .1 * r) * math.sin(a), .94 + .11 * r, .06 + (.72 - .14 * r) * math.cos(a), s * a, .75 - .3 * r))
bricks(blocks, size=(.21, .055, .15), marked=(6, 9))
for s in both:
    # Jammer lamps beside the gun.
    box(s * .27, 1.02, .67, .16, .14, .1, dark, .012, yaw=s * .2)
    cyl((s * .28, 1.02, .71), (s * .285, 1.02, .73), .052, ruby, n=12)
    dischargers(s * .53, 1.02, .22, s, 4)
    box(s * .5, .97, -.3, .16, .17, .42, plain, .02, yaw=-s * .35)
    # Two missiles in a box on each cheek.
    solid([(s * a, y, z) for a in (.66, .92) for y, z in ((.96, -.42), (1.2, -.46), (.96, .42), (1.2, .38))], green, .02)
    box(s * .64, 1.05, -.02, .1, .1, .4, dark, .01)
    for q in both:
        cyl((s * .79 + q * .064, 1.08, .38), (s * .79 + q * .064, 1.08, .425), .054, dark, n=14)
        cyl((s * .79 + q * .064, 1.08, .42), (s * .79 + q * .064, 1.08, .47), .046, red, .015, n=12)
    box(s * .79, 1.0, .1, .27, .05, .06, red, .005)
for x, z in ((-.2, -.52), (.2, -.52)):
    box(x, .97, z, .34, .19, .17, canvas, .03)
bedroll(0, 1.1, -.55, .62, .06)
log(0, .9, -.68, .9, .05, mat=green)
# Cage of bars around the back of the turret.
cage = [(math.sin(q) * .98, .02 - math.cos(q) * .92) for q in (-1.25 + 2.5 * i / 12 for i in range(13))]
for y in (.88, .97, 1.06, 1.15, 1.24):
    wire([(x, y, z) for x, z in cage], .015, dark, 5)
for x, z in cage[::2]:
    cyl((x, .86, z), (x, 1.27, z), .014, steel, n=5)
    cyl((x * .62, .95, z * .62), (x, 1.0, z), .012, steel, n=4)
hatch(.2, 1.12, -.06, .14)
hatch(-.22, 1.1, -.08, .125, open_=1)
machinegun(.2, 1.31, .1, .82, .16)
box(-.18, 1.17, .3, .13, .12, .16, dark, .014)
cyl((-.18, 1.18, .38), (-.18, 1.18, .39), .038, glass, n=10)
redstar(.0, 1.158, -.22, .1)
net([(.42, 1.1, -.2), (-.44, 1.08, .05), (.0, 1.02, -.62), (-.4, .99, -.45), (.45, 1.05, .22)], 3, .16)
pennant(1, -.36, 1.05, -.42, 1.0, parent='turret')
bone('gun', (0, .985, .56), 'turret')
# One wide mantlet for both guns, each with its own sleeve.
solid([(s * a, y, z) for s in both for a, y, z in ((.33, .85, .48), (.33, 1.11, .48), (.29, .88, .76), (.29, 1.085, .76))], dark, .03)
box(0, 1.11, .56, .46, .05, .16, canvas, .016)
box(0, .985, .8, .1, .15, .1, paint, .012)
for i, s in enumerate(both):
    bone('gun')
    x = s * .165
    cyl((x, .985, .6), (x, .985, .88), .148, dark, .122, n=18, bevel=.02)
    cannon(f'barrel{i}', x, .985, .72, 1.9, .084, extractor=.5, k=.42)
    for q in both:
        box(x + q * .088, .985, 2.55, .06, .12, .2, dark, .015)
    bone(f'barrel{i}')
    cyl((x, .985, 1.36), (x, .985, 1.41), .108, red, n=16)
finish('kc-jaguar', scale=1.2)
