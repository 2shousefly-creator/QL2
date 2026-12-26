# What shells leave behind on the ground, as three grey sheets one under the
# other: height (mid grey is level), burnt ground and bare earth.
#   scars.py <out folder>
# Tiles run left to right and top to bottom, and rounds travel up the tile:
#   0-2 scorched ground, 3 trodden earth of a building site, 4-7 craters,
#   8-11 furrows, 12-13 bullet marks, 14-15 the pits of bombs.
import numpy as np, sys, os
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates

N, S = 256, 2            # finished tile, supersampling
n = N * S
g = (np.arange(n) + .5) / n * 2 - 1
X, Y = np.meshgrid(g, -g)
R, A = np.hypot(X, Y), np.arctan2(X, Y)


def noise(rng, cells, octaves=4, fall=.55, stretch=(1, 1)):
    out, power, total = np.zeros((n, n)), 1, 0
    for o in range(octaves):
        c = cells * 2 ** o
        grid = rng.random((int(c * stretch[1]) + 4, int(c * stretch[0]) + 4))
        yy, xx = np.meshgrid(np.linspace(1, grid.shape[0] - 3, n), np.linspace(1, grid.shape[1] - 3, n), indexing='ij')
        out += power * map_coordinates(grid, [yy, xx], order=3, mode='nearest')
        total += power
        power *= fall
    out /= total
    return (out - out.mean()) / out.std() * .18 + .5


def around(rng, waves, seed=0):
    """Random curve over the full circle, evaluated for every pixel."""
    out = np.zeros((n, n))
    for k, p in waves:
        out += p * np.sin(A * k + rng.random() * 6.283)
    return out


def rays(rng, count, sharp):
    """Streaks thrown outwards, of random length and width."""
    out = np.zeros((n, n))
    for _ in range(count):
        a, w, l = rng.random() * 6.283, rng.uniform(.04, .16) * sharp, rng.uniform(.5, 1)
        d = np.abs((A - a + np.pi) % (2 * np.pi) - np.pi)
        out = np.maximum(out, np.exp(-(d / w) ** 2) * l)
    return out


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def clods(rng, count, where, low=.008, high=.03):
    """Lumps of earth, thicker where `where` is high. Returns their height."""
    h = np.zeros((n, n))
    made = 0
    while made < count:
        x, y = rng.uniform(-.96, .96, 2)
        i, j = int((-y + 1) / 2 * n), int((x + 1) / 2 * n)
        if rng.random() > where[i, j]:
            made += .1
            continue
        made += 1
        r = rng.uniform(low, high) if rng.random() < .8 else rng.uniform(high, high * 1.7)
        k = int(r * n) + 2
        a, b, c, d = max(0, i - k), min(n, i + k), max(0, j - k), min(n, j + k)
        t, q = rng.random() * 6.283, rng.uniform(.6, 1)
        u, v = X[a:b, c:d] - x, Y[a:b, c:d] - y
        u, v = u * np.cos(t) - v * np.sin(t), (u * np.sin(t) + v * np.cos(t)) / q
        lump = np.sqrt(np.clip(1 - (u * u + v * v) / r ** 2, 0, None)) * r * 9
        h[a:b, c:d] = np.maximum(h[a:b, c:d], lump)
    return h


def frame(x, inner=.86):
    """Everything has faded before the edge of the tile."""
    return x * (1 - step(inner, .985, np.maximum(np.abs(X), np.abs(Y)))) * (1 - step(inner + .04, 1, R))


def scorch(rng):
    far = R * (1 + around(rng, ((2, .1), (3, .09), (5, .06))))
    ray, fine, wide = rays(rng, 34, 1), noise(rng, 9, 5), noise(rng, 3, 3)
    soft = blur(ray, 7) * .62 + ray * .16
    burn = np.clip(1.1 - far * (1.72 - .8 * soft) + (wide - .5) * 1.3 + (fine - .5) * .8, 0, 1) ** 1.25
    earth = np.clip(step(.52, .72, fine + (wide - .5) * .6) * (1 - far * 1.35), 0, 1)
    h = (fine - .5) * .5 * burn + clods(rng, 50, np.clip(.8 - far, 0, 1), .006, .016) * .5
    return h, burn * .95, earth * .75


def crater(rng, pit, depth, burnt, throw):
    edge = 1 + around(rng, ((2, .05), (3, .06), (5, .045), (9, .03), (14, .02)))
    r, fine, wide = R / pit / edge, noise(rng, 11, 5), noise(rng, 4, 4)
    ray = rays(rng, throw, .85)
    bowl = -(1 - np.clip(r, 0, 1) ** 2.3) * depth
    lip = np.where(r < 1, np.exp(-((r - 1) / .16) ** 2), np.exp(-(np.abs(r - 1) / (.24 + .3 * ray)) ** 1.5)) * .46 * (.7 + .6 * wide)
    out = np.clip((R / pit - 1) / (1 / pit - 1), 0, 1)
    spray = np.clip(1.1 - out * (2.3 - 1.75 * ray) + (fine - .5) * 1.1, 0, 1) * (r > .95)
    h = bowl + lip + (fine - .5) * (.35 * (r < 1.5) + .3 * spray)
    # Broken strata down the side of the pit.
    h += np.where(r < 1, np.sin(r * 19 + wide * 9) * .045 * step(.25, .6, r), 0)
    lumps = clods(rng, 230, np.clip((1.25 - out * 1.5) * (r > .8) * (.35 + ray), 0, 1), .008, .024)
    h += lumps
    earth = np.clip(np.maximum(step(1.32, 1.02, r), spray ** .8 * .95) + (lumps > .02) * .9, 0, 1)
    burn = np.clip((1.16 - r * .78 * (1.2 - .5 * ray)) * burnt + (wide - .5) * .8, 0, 1) * step(2.5, .7, r * (1.25 - .4 * ray))
    burn = burn * (1 - .55 * np.exp(-((r - 1.02) / .15) ** 2)) * (1 - .6 * (lumps > .02))
    return h, burn, earth


def furrow(rng, width, length):
    bend = .05 * np.sin(Y * 2.4 + rng.random() * 6.28) + .02 * np.sin(Y * 7 + rng.random() * 6.28)
    fine, wide = noise(rng, 11, 5), noise(rng, 5, 4)
    along = (Y + length) / (2 * length)          # 0 where it bites, 1 where it stops
    t = np.clip(along, 0, 1)
    w = width * np.clip(t * 7, 0, 1) ** .6 * (.72 + .5 * t) * np.clip((1.02 - t) * 9, 0, 1) ** .5 * (1 + (wide - .5) * .7) + 1e-4
    d = np.abs(X - bend) / w
    inside = (along > -.02) & (along < 1.03)
    trough = -np.clip(1 - d ** 2, 0, 1) * (.5 + .55 * t) * inside
    bank = np.exp(-((d - 1.22) / .42) ** 2) * .5 * (.6 + .8 * wide) * inside * np.clip(t * 5, 0, 1)
    # The earth it pushed ahead lies in a heap at the end, and more flew on.
    ey = Y - length * .98
    heap = np.exp(-(((X - bend) / (width * 1.7)) ** 2 + (ey / .13) ** 2)) * .75 * (.6 + .8 * wide)
    a = np.arctan2(X - bend, ey + .3)
    fan = np.clip(1 - np.abs(a) / .62, 0, 1) * step(-.1, .1, ey) * np.clip(1.1 - ey / (.9 - length) * .9, 0, 1)
    side = np.exp(-((d - 1.5) / .9) ** 2) * inside * np.clip(t * 4, 0, 1)
    lumps = clods(rng, 190, np.clip(fan * .9 + side * .55 + heap * .6, 0, 1), .007, .022)
    grooves = np.sin(d * 9 + wide * 4) * .06 * (d < 1) * inside
    h = trough + np.maximum(bank, heap) + grooves + (fine - .5) * .32 * np.clip(side + heap + (d < 1) * inside, 0, 1) + lumps
    earth = np.clip(step(1.75, 1.05, d + (fine - .5) * 1.5) * inside * np.clip(t * 9, 0, 1) + heap * 1.7 + np.clip(fan * 1.2 + (fine - .5) * 2.4 - .35, 0, 1) * .8 + (lumps > .02), 0, 1)
    mouth = np.hypot(X, (Y + length * .8) * .7)
    burn = np.clip(.95 - mouth * 2.5 + (wide - .5) * 1.2, 0, 1) * .8 + np.clip(1 - d, 0, 1) * inside * .3
    return h, np.clip(burn, 0, 1), earth


def pocks(rng, count):
    h, burn, earth = np.zeros((n, n)), np.zeros((n, n)), np.zeros((n, n))
    fine = noise(rng, 14, 4)
    spots = []
    while len(spots) < count:
        x, y = rng.normal(0, .3), rng.normal(0, .36)
        if np.hypot(x, y) < .66 and all(np.hypot(x - a, y - b) > .17 for a, b, _ in spots):
            spots.append((x, y, rng.uniform(.05, .1)))
    for x, y, r in spots:
        u, v = X - x, (Y - y) * .72
        a, d = np.arctan2(u, v), np.hypot(u, v) / r
        d = d * (1 + .1 * np.sin(a * 3 + rng.random() * 6) + .07 * np.sin(a * 7 + rng.random() * 6))
        h += -np.clip(1 - d ** 2, 0, 1) * .8 + np.exp(-((d - 1.15) / .3) ** 2) * .4
        earth = np.maximum(earth, np.clip(1.7 - d * .72 + (fine - .5) * 1.8, 0, 1))
        burn = np.maximum(burn, np.clip(1.1 - d, 0, 1) * .55)
        for _ in range(9):
            t, q = rng.normal(0, .8), r * rng.uniform(1.6, 3.4)
            c, s = x + np.sin(t) * q, y + np.cos(t) * q
            e = np.hypot(X - c, Y - s) / (r * rng.uniform(.1, .26))
            h += np.sqrt(np.clip(1 - e * e, 0, 1)) * .22
            earth = np.maximum(earth, (e < 1.1) * .9)
    return h + (fine - .5) * .2 * earth, burn, earth


def site(rng):
    fine, wide = noise(rng, 12, 5), noise(rng, 4, 4)
    box = np.maximum(np.abs(X), np.abs(Y)) * .75 + R * .25
    earth = np.clip(step(.93, .68, box + (wide - .5) * .7 + (fine - .5) * .35) * (.55 + .75 * fine), 0, 1)
    ruts = np.zeros((n, n))
    for _ in range(7):
        a, o = rng.random() * 3.14, rng.uniform(-.5, .5)
        for q in (-.055, .055):
            d = np.abs(X * np.cos(a) + Y * np.sin(a) - o - q + .03 * np.sin((X * np.sin(a) - Y * np.cos(a)) * 5))
            ruts = np.minimum(ruts, -np.exp(-(d / .022) ** 2) * .5)
    return ((fine - .5) * .6 + ruts + clods(rng, 90, earth * .5, .006, .016) * .6) * earth, np.zeros((n, n)), earth * .85


def great(rng):
    h, burn, earth = crater(rng, .5, 1.15, 1.25, 30)
    ray, wide = rays(rng, 44, .8), noise(rng, 5, 4)
    burn = np.clip(np.maximum(burn, np.clip(1.25 - R * (1.7 - .8 * (blur(ray, 5) * .7 + ray * .2)) + (wide - .5) * 1.1, 0, 1) * .95), 0, 1)
    return h, burn, earth


plan = [scorch, scorch, scorch, site] + [lambda r, p=p: crater(r, *p) for p in ((.42, .95, .85, 22), (.38, .9, .7, 26), (.45, 1, .95, 20), (.4, .95, .8, 30))] + \
    [lambda r, p=p: furrow(r, *p) for p in ((.12, .56), (.1, .6), (.14, .5), (.11, .55))] + [lambda r: pocks(r, 6), lambda r: pocks(r, 9), great, great]
sheet = np.zeros((N * 12, N * 4), np.uint8)
for i, draw in enumerate(plan):
    h, burn, earth = draw(np.random.default_rng(40 + i))
    h = blur(h, .9)
    for c, tile in enumerate((np.clip(.5 + frame(h) * .36, 0, 1), frame(np.clip(burn, 0, 1)), frame(np.clip(earth, 0, 1)))):
        tile = tile.reshape(N, S, N, S).mean((1, 3))
        y, x = c * 4 * N + i // 4 * N, i % 4 * N
        sheet[y:y + N, x:x + N] = (tile * 255 + .5).astype(np.uint8)
f = os.path.join(sys.argv[1], 'scars.webp')
Image.fromarray(sheet).save(f, quality=84, method=6)
print(sheet.shape, os.path.getsize(f))
