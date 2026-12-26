"""Turn the renders of nature.py into the files the game loads.

    python pack_nature.py <render folder> <public/games/awaken/nature/biome> [--tiles]

Writes one colour atlas, one shadow atlas, three seamless ground tiles and
atlas.json, which says where every sprite sits: its rectangle in pixels, the
card in world units relative to the root (left, bottom, width, height), its
true height, and the matching square in the shadow sheet with half its size
in world units. The folder name selects the grade. `--tiles` only replaces
the ground tiles. Needs Pillow and numpy.
"""
import json, os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1:3]
TILES_ONLY = '--tiles' in sys.argv
BIOME = os.path.basename(os.path.normpath(OUT))
# Warmth of the grade, saturation, and how far highlights are held back.
WARM, VIVID, HOLD = {'snow': (0, .95, 1), 'desert': (.3, .94, .85), 'plains': (.7, .94, .78)}.get(BIOME, (1, .92, .72))
WIDTH, SHADE_WIDTH, SHADE_DENSITY, GAP = 3072, 1024, 12, 4
ORDER = ('palm', 'areca', 'banana', 'tree', 'shrub', 'fern', 'grass', 'reed', 'flower', 'boulder', 'pebble', 'log', 'cliff', 'outcrop', 'elder')
os.makedirs(OUT, exist_ok=True)


def grade(rgb, warm=1.0):
    """Pull the greens towards olive and hold back the brightest leaves."""
    c = rgb.astype(np.float32) / 255
    warm *= WARM
    c = c * [1 + .07 * warm, 1 - .015 * warm, 1 - .12 * warm]
    grey = c @ [.3, .59, .11]
    c = grey[..., None] + (c - grey[..., None]) * VIVID
    c = np.where(c > .62, .62 + (c - .62) * HOLD, c)
    return (np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)


# Pale tropical leaves would glow beside the dark canopy, so hold them back.
GAIN = {'areca': .74, 'banana': .76, 'fern': .8, 'grass': .84, 'reed': .86, 'palm': .86, 'flower': .92, 'tree': 1.02, 'cliff': .95} if BIOME == 'jungle' else {}


def shrink(image, size):
    """Resize with colour weighted by coverage, so edges stay clean."""
    a = np.asarray(image.convert('RGBA'), np.float32) / 255
    a[..., :3] *= a[..., 3:]
    planes = [np.asarray(Image.fromarray(a[..., k]).resize(size, Image.LANCZOS)) for k in range(4)]
    alpha = np.clip(planes[3], 0, 1)
    rgb = np.stack(planes[:3], -1) / np.maximum(alpha, 1e-3)[..., None]
    alpha = np.where(alpha < .02, 0, alpha)
    return np.clip(rgb, 0, 1), alpha


def bleed(rgb, alpha, steps=6):
    """Spread leaf colour into empty pixels, so filtering finds no black."""
    known = (alpha > .02).astype(np.float32)
    out = rgb * known[..., None]
    for _ in range(steps):
        total, weight = np.zeros_like(out), np.zeros_like(known)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            total += np.roll(out * known[..., None], (dy, dx), (0, 1))
            weight += np.roll(known, (dy, dx), (0, 1))
        fill = (known == 0) & (weight > 0)
        out[fill] = total[fill] / weight[fill][:, None]
        known[fill] = 1
    return out


def shelves(boxes, width):
    """Place boxes on shelves, tallest first."""
    x = y = tall = 0
    spots = {}
    for name, (w, h) in sorted(boxes.items(), key=lambda b: -b[1][1]):
        if x + w + GAP > width:
            x, y, tall = 0, y + tall + GAP, 0
        spots[name] = (x, y)
        x, tall = x + w + GAP, max(tall, h)
    return spots, (y + tall + 3) // 4 * 4


# How far detail stands out from the tone of each ground tile, and that tone.
# The floor shader tints these, so every new render lands on the same one.
GROUND = {
    'jungle': ((.55, (95, 96, 27)), (1.35, (180, 149, 104)), (.75, (102, 79, 37))),
    'plains': ((.55, (137, 130, 47)), (1.35, (190, 160, 118)), (.75, (134, 109, 51))),
    'snow': ((3, (217, 222, 226)), (1.2, (190, 188, 184)), (1, (191, 189, 185))),
    'desert': ((1.7, (214, 192, 167)), (1.35, (200, 165, 131)), (1.3, (186, 150, 108))),
}[BIOME]


# Soft swells, fine grain, drift of the tone and wind ripples on bare ground:
# how strong each shows. Kept low, or it reads as pits from high above.
LOOSE = {
    'jungle': (None, (.024, .085, .03, 0), None),
    'plains': (None, (.024, .085, .03, 0), None),
    'snow': ((.008, .018, .006, .02), (.02, .08, .02, .006), (.014, .05, .014, .012)),
    'desert': ((.01, .036, .008, .036), (.02, .075, .025, .012), (.016, .055, .02, .02)),
}[BIOME]


def swell(seed, low, high, slope, size=1024):
    """Seamless noise between two wave counts, with unit spread."""
    f = np.fft.fftfreq(size) * size
    r = np.hypot(f[:, None], f[None])
    band = np.where(r > 0, np.maximum(r, 1) ** -slope, 0) * np.exp(-(low / np.maximum(r, .5)) ** 4 - (r / high) ** 4)
    n = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(size, size))) * band).real
    return n / n.std()


def relief_of(n):
    """Light from the upper left on a height field."""
    d = np.roll(n, (1, 1), (0, 1)) - np.roll(n, (-1, -1), (0, 1))
    return np.tanh(-d / d.std() * .7)


def ripples():
    """Low ridges the wind has drawn, bent and broken off in places."""
    y, x = np.mgrid[:1024, :1024] / 1024
    bend, total = swell(11, 2, 9, 1.6), 0
    for kx, ky, seed in ((4, 23, 13), (-3, 31, 17), (7, 38, 19)):
        phase = 2 * np.pi * (kx * x + ky * y) + bend * 2.3 + swell(seed, 4, 14, 1.4) * .9
        # A gentle windward side and a short steep lee.
        ridge = np.cos(phase + .55 * np.sin(phase))
        total = total + ridge * np.clip(swell(seed + 1, 2, 8, 1.2) * .6 + .35, 0, 1.4)
    return total / total.std()


def ground():
    for n, (relief, tone), loose in zip(('field', 'track', 'grove'), GROUND, LOOSE):
        image = Image.open(f'{SRC}/tile-{n}.png').convert('RGB')
        a = np.stack([np.asarray(Image.fromarray(np.asarray(c, np.float32)).resize((1024, 1024), Image.LANCZOS)) for c in image.split()], -1)
        a = grade(np.clip(a.mean((0, 1)) + (a - a.mean((0, 1))) * relief, 0, 255)).astype(np.float32)
        # Drop the broad light and dark patches that would betray the repeat.
        small = np.asarray(Image.fromarray(np.tile(a, (3, 3, 1)).astype(np.uint8)).resize((96, 96), Image.BOX).resize((3072, 3072), Image.BICUBIC), np.float32)[1024:2048, 1024:2048]
        a = a * (1 + .75 * (a.mean((0, 1)) / np.maximum(small, 8) - 1))
        if loose:
            broad, fine, drift, wind = loose
            lit = broad * relief_of(swell(3, 5, 40, 1.9)) + fine * relief_of(swell(5, 90, 420, .9)) + drift * swell(7, 3, 18, 1.2) + wind * ripples()
            a = a * (1 + lit[..., None])
        a = a * (np.array(tone) / a.mean((0, 1)))
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=88, method=6)


ground()
if TILES_ONLY:
    sys.exit()

names = sorted((f[:-5] for f in os.listdir(SRC) if f.endswith('.json')),
               key=lambda n: (ORDER.index(n.rstrip('0123456789')), n))
info = {n: json.load(open(f'{SRC}/{n}.json')) for n in names}
art = {}
for n in names:
    i, image = info[n], Image.open(f'{SRC}/{n}.png')
    size = round(image.width / i['fold']), round(image.height / i['fold'])
    rgb, alpha = shrink(image, size)
    rgb = grade((rgb * 255).astype(np.uint8), .5 if n.startswith(('cliff', 'outcrop', 'boulder', 'pebble')) else 1) / 255
    rgb = rgb * GAIN.get(n.rstrip('0123456789'), .95 if BIOME == 'jungle' else 1)
    art[n] = np.concatenate([bleed(rgb, alpha), alpha[..., None]], -1)
spots, height = shelves({n: (a.shape[1], a.shape[0]) for n, a in art.items()}, WIDTH)
sheet = np.zeros((height, WIDTH, 4), np.uint8)
for n, a in art.items():
    x, y = spots[n]
    sheet[y:y + a.shape[0], x:x + a.shape[1]] = (a * 255 + .5).astype(np.uint8)
Image.fromarray(sheet).save(f'{OUT}/plants.webp', quality=84, alpha_quality=88, method=6, exact=True)

shade = {}
for n in names:
    image = Image.open(f'{SRC}/{n}-shade.png').split()[-1]
    reach = image.width / 48
    side = round(reach * 2 * SHADE_DENSITY)
    shade[n] = reach, np.asarray(image.resize((side, side), Image.LANCZOS))
places, deep = shelves({n: a.shape[::-1] for n, (_, a) in shade.items()}, SHADE_WIDTH)
dark = np.zeros((deep, SHADE_WIDTH), np.uint8)
for n, (_, a) in shade.items():
    x, y = places[n]
    dark[y:y + a.shape[0], x:x + a.shape[1]] = a
Image.fromarray(dark).convert('RGB').save(f'{OUT}/shade.webp', quality=76, method=6)

table = {}
for n in names:
    i, a, (x, y), (reach, s), (u, v) = info[n], art[n], spots[n], shade[n], places[n]
    table[n] = [x, y, a.shape[1], a.shape[0], *(round(i[k], 3) for k in ('x0', 'y0', 'w', 'h')), round(i['top'], 2), u, v, s.shape[0], round(reach, 2)]
json.dump({'width': WIDTH, 'height': height, 'sprites': table}, open(f'{OUT}/atlas.json', 'w'), separators=(',', ':'))
print(BIOME, len(names), 'sprites', WIDTH, height, 'shade', SHADE_WIDTH, deep)
