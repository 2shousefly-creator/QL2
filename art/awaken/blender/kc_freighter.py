"""Cargo junk: a broad wooden hull under a patched sail, decks full of rice."""
from kc_fleet import *
from hulls import *

bone('body')
S = [(-2.7, .62, 1.0, .5, .12, -.2), (-2.0, .82, .82, .68, .06, -.32), (-1.0, .92, .7, .76, .04, -.38), (.2, .92, .68, .76, .05, -.38),
     (1.3, .76, .76, .56, .1, -.3), (2.1, .48, .92, .28, .24, -.14), (2.75, .06, 1.12, .02, .6, .25)]
hull(S, wood, red, wood, .16, foot=paint)
for s in both:
    wire([(s * (w + .015), y, z) for z, w, y, *_ in S], .04, dark, 6)
    wire([(s * (cw + (w - cw) * .62 + .01), cy + (y - cy) * .62, z) for z, w, y, cw, cy, ky in S[:-1]], .018, red, 4)
    with placed(s * .42, .74, 2.02, yaw=s * .6, roll=s * 1.2):
        cyl((0, 0, 0), (0, .014, 0), .12, cream, n=16)
        cyl((0, .012, 0), (0, .024, 0), .07, ruby, n=14)
        cyl((0, .02, 0), (0, .03, 0), .03, hole, n=8)
    for z in (-1.4, -.4, .6):
        ringbuoy(s * .96, .5, z, .13, rubber, dark, roll=math.pi / 2)
# Hold full of sacks and crates before the mast.
box(0, .62, .55, 1.3, .1, 2.0, dark, .02)
g = np.random.default_rng(6)
for k in range(3):
    for i in range(4 - k):
        for j in range(3):
            ball((i - (3 - k) / 2) * .33, .76 + k * .16, 1.2 - j * .42 + g.uniform(-.03, .03), .18, .1, .22, canvas if (i + j + k) % 3 else rope, 9, 6)
crate(-.35, .66, -.15, .5, .42, .44, .08)
crate(.3, .66, -.18, .44, .34, .44, -.1, green)
crate(-.3, 1.08, -.17, .36, .26, .34, .2)
fueldrum(.5, .82, -.55, .5, .13, 'z', red)
# Deckhouse with a rounded mat roof.
solid([(s * a, y, z) for s in both for a, y, z in ((.62, .7, -.95), (.62, .8, -2.2), (.62, 1.4, -.95), (.62, 1.5, -2.2))], green, .02)
rows = [[(.74 * math.cos(q), 1.38 + (.1 if i > 1 else 0) + .36 * math.sin(q), z) for q in (math.pi * j / 10 for j in range(11))] for i, z in enumerate((-.8, -1.3, -1.8, -2.35))]
surface(rows, tarp, closed=False, caps=False)
solid([(s * a, y, z) for s in both for a, y, z in ((.5, 1.05, -.935), (.5, 1.34, -.935), (.5, 1.05, -.92), (.5, 1.34, -.92))], glass, .004)
box(0, 1.2, -.92, .05, .34, .03, dark)
crewman(0, 1.5, -2.5, arms=((.0, -.22), (.0, -.22)))
box(0, 1.1, -2.5, .3, .5, .2, wood, .02)
for s in both:
    box(s * .64, 1.14, -1.6, .03, .26, .5, glass)
cyl((.45, 1.6, -1.9), (.45, 2.15, -1.9), .07, dark, n=9)
# Battened sail on a raked mast.
cyl((0, .5, -.62), (0, 3.6, -.72), .06, wood, .035, n=8)
sail = material('sail', 0xa83c22, .95, grime=.5, dust=.1, noise_scale=4, reach=.3)
rows = []
for i in range(7):
    t = i / 6
    a, b = -.55 + .12 * t, .95 - .45 * t ** 2
    rows.append([(.08 + .2 * math.sin(math.pi * j / 6), 1.45 + 1.95 * t + .12 * j / 6 * (1 - t), -.66 - a - (b) * j / 6 * 1.35) for j in range(7)])
cloth_sheet(rows, sail, (-.02, 0, 0))
for i in range(0, 7):
    wire([(p[0] - .02, p[1], p[2]) for p in rows[i]], .02, bamboo_ if (bamboo_ := wood) else wood, 4)
pennant(0, 0, 3.5, -.72, .55, .5)
aerial(1, -.5, 1.8, -2.1, 1.0)
net([(-.6, 1.62, -1.2), (.6, 1.66, -1.6), (-.4, 1.8, -1.9), (.3, 1.84, -1.1)], 7, .2)
bone('prop0', (0, -.1, -2.72), 'body')
for q in range(3):
    with placed(0, -.1, -2.74, roll=q * TAU / 3):
        box(0, .09, 0, .07, .16, .016, steel, yaw=.5)
finish('kc-freighter')
