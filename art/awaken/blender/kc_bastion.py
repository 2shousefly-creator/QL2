"""Sea bastion of the Kháng Chiến: an old steel caisson on a raft of oil drums,
with a ring of torpedo tubes round its waist and missiles on its crown."""
from kit import state
state['clean'] = True
from kc_fleet import *

plank = material('plank', 0x8d6f49, .9, planks=('X', .24), dust=0, grime=.6, noise_scale=6)
rust = material('rust', 0x8a4a2c, .9, wear=.7, bare=0x5a5550, dust=0, grime=.6, noise_scale=8)
white = material('white', 0xeee9da, .55, wear=.5, dust=0, edge=.008)
bone('body')
# Drums under a timber deck, lashed into a square with cut corners.
for s in both:
    for q in both:
        for k in range(4):
            a = .55 + k * .62
            with placed(s * 2.42, .02, q * a):
                cyl((0, 0, -.28), (0, 0, .28), .3, rust if k % 2 else green, n=14, bevel=.02)
                for z in (-.12, .12):
                    cyl((0, 0, z - .02), (0, 0, z + .02), .315, dark, n=14)
            if k < 3:
                cyl((q * a - .28, .02, s * 2.42), (q * a + .28, .02, s * 2.42), .3, green if k % 2 else rust, n=14, bevel=.02)
        cyl((s * 2.42, -.5, q * 2.5), (s * 2.42, 1.0, q * 2.5), .12, wood, .1, n=10)
        cyl((s * 2.42, .7, q * 2.5), (s * 2.42, .82, q * 2.5), .135, rope, n=10)
        # Tyres hang where boats come alongside.
        with placed(s * 2.76, .16, q * 1.1, roll=math.pi / 2):
            surface([[(r * math.sin(TAU * j / 14), h, r * math.cos(TAU * j / 14)) for j in range(14)] for r, h in ((.12, -.06), (.22, -.065), (.26, 0), (.22, .065), (.12, .06), (.11, 0), (.12, -.06))], rubber, caps=False)
solid([(s * x, y, q * z) for s in both for q in both for x, z in ((2.7, 2.3), (2.3, 2.7)) for y in (.3, .42)], plank, .02)
for s in both:
    box(s * 2.62, .46, 0, .12, .1, 4.6, wood, .01)
    box(0, .46, s * 2.62, 4.6, .1, .12, wood, .01)
# Caisson: riveted plates, a red band, a white stripe and their badge.
cyl((0, -.6, 0), (0, .3, 0), 1.35, rust, n=26)
cyl((0, .4, 0), (0, 1.62, 0), 1.02, paint, .94, n=26, bevel=.03)
cyl((0, 1.02, 0), (0, 1.2, 0), 1.0, red, .99, n=26)
for y in (.5, .98, 1.24, 1.56):
    for i in range(20):
        a = TAU * i / 20
        ball(1.0 * math.sin(a), y, 1.0 * math.cos(a), .03, .03, .03, steel, 6, 4)
cyl((0, 1.6, 0), (0, 1.72, 0), 1.3, dark, 1.36, n=26, bevel=.02)
for i in range(16):
    a = TAU * i / 16
    cyl((1.28 * math.sin(a), 1.72, 1.28 * math.cos(a)), (1.28 * math.sin(a), 2.0, 1.28 * math.cos(a)), .018, yellow, n=5)
wire([(1.28 * math.sin(TAU * i / 32), 2.0, 1.28 * math.cos(TAU * i / 32)) for i in range(33)], .02, yellow, 5)
for z in (-1.02, 1.02):
    badge(0, .78, z * 1.0, .2, pitch=math.copysign(math.pi / 2, z), mat=red)
# Crew hut, stores and a skiff's worth of clutter.
box(-1.75, .86, -1.75, 1.0, .88, .95, plank, .02)
solid([(-1.75 + q * .62, y, -1.75 + r * .58) for q in both for r, y in ((-1, 1.28), (1, 1.42), (-1, 1.34), (1, 1.48))], rust, .01)
box(-1.22, .86, -1.75, .03, .5, .3, hole)
box(-1.75, .92, -1.26, .4, .26, .03, amber, .004)
crate(1.9, .42, -1.8, .7, .4, .5, .15)
crate(1.85, .82, -1.82, .44, .26, .36, -.2, canvas)
fueldrum(1.7, .66, -1.1, .6, .2, 'x', red)
crate(-1.95, .42, 1.9, .5, .34, .6, -.1, plain)
for i in range(6):
    a = i * 1.05
    ball(1.95 + .2 * math.cos(a), .52, 1.95 + .22 * math.sin(a), .1, .1, .1, amber if i % 2 else red, 9, 6)
tarpaulin(-.2, .42, -2.15, 1.0, .3, .5, canvas, 4)
pennant(0, -2.1, 1.44, -2.0, 1.5, w=.6)
cable([(1.1, .5, -.5), (1.7, .5, -.4), (2.2, .5, .3), (2.5, .3, .9)], r=.03)
# Sonar cable reel.
cyl((-2.3, .7, .25), (-1.9, .7, .25), .3, rope, n=16)
for x in (-2.32, -1.88):
    cyl((x - .02, .7, .25), (x + .02, .7, .25), .4, wood, n=16)

# Torpedo ring, turned by hand round the caisson.
bone('ring', (0, .5, 0), 'body')
cyl((0, .46, 0), (0, .56, 0), 1.3, dark, n=28)
for i, s in enumerate(both):
    bone('ring')
    solid([(s * a, y, z) for a, y, z in ((1.0, .52, -.8), (1.75, .52, -.8), (1.0, .52, .8), (1.75, .52, .8), (1.02, .74, -.6), (1.7, .74, -.6), (1.02, .74, .6), (1.7, .74, .6))], plain, .02)
    for x in (1.22, 1.56):
        cyl((s * x, .92, -1.2), (s * x, .92, 1.45), .19, green, n=16)
        for z in (-1.1, -.45, .35, 1.2):
            cyl((s * x, .92, z), (s * x, .92, z + .07), .212, dark, n=16)
        cyl((s * x, .92, -1.26), (s * x, .92, -1.2), .15, steel, n=14)
        cyl((s * x, .92, 1.45), (s * x, .92, 1.47), .165, hole, n=16)
        cyl((s * x, .92, 1.3), (s * x, .92, 1.52), .13, plain, n=14)
        ball(s * x, .92, 1.52, .13, .13, .16, red, 14, 8)
    crewman(s * 1.38, 1.24, -.95, arms=((-.05, -.24), (-.05, -.24)))

# Quad missile launcher on the crown.
bone('part', (0, 1.72, 0), 'body')
cyl((0, 1.7, 0), (0, 1.8, 0), .62, plain, n=22)
for s in both:
    solid([(s * a, y, z) for a in (.16, .26) for y, z in ((1.8, -.42), (1.8, .36), (2.42, -.2), (2.42, .1))], paint, .015)
box(-.5, 2.0, -.1, .3, .4, .4, dark, .02)
cyl((-.5, 2.1, .1), (-.5, 2.1, .115), .1, glass, n=12)
cyl((.0, 2.4, -.34), (.0, 2.72, -.42), .035, dark, n=8)
bone('dish', (0, 2.72, -.42), 'part')
surface([[(.46 * math.sin(a), 2.86 + h, -.44 + .26 * (1 - math.cos(a)) + d) for h, d in ((-.14, .03), (.14, .03), (.14, 0), (-.14, 0))] for a in (-1.0 + 2.0 * i / 8 for i in range(9))], plain)
box(0, 2.86, -.22, .08, .07, .06, red, .008)
bone('gun', (0, 2.34, -.05), 'part')
box(0, 2.34, .0, .9, .1, .5, dark, .015)
n = 0
for r in range(2):
    for s in both:
        bone('gun')
        x, y = s * .38, 2.24 + r * .34
        box(x, y - .1, .1, .05, .06, 1.3, green, .008)
        bone(f'round{n}', (x, y, 0), 'gun')
        cyl((x, y + .03, -.5), (x, y + .03, .6), .075, white, n=14)
        cyl((x, y + .03, .6), (x, y + .03, .9), .075, red, .01, n=14)
        cyl((x, y + .03, .2), (x, y + .03, .26), .08, red, n=14)
        for k in range(2):
            with placed(x, y + .03, -.4, roll=k * math.pi / 2 + math.pi / 4):
                box(0, 0, 0, .36, .016, .18, dark)
                box(0, 0, .7, .24, .014, .1, dark)
        n += 1
finish('kc-bastion')
