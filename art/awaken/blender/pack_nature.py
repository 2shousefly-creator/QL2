"""Turn the renders of nature.py into the files the game loads.

    python pack_nature.py <render folder> <public/games/awaken/nature/biome>

Writes one colour atlas, one shadow atlas, three seamless ground tiles and
atlas.json, which says where every sprite sits: its rectangle in pixels, the
card in world units relative to the root (left, bottom, width, height), its
true height, and the matching square in the shadow sheet with half its size
in world units. The folder name selects the grade. Needs Pillow and numpy.
"""
import json, os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1:3]
BIOME = os.path.basename(os.path.normpath(OUT))
# Warmth of the grade, saturation, and how far highlights are held back.
WARM, VIVID, HOLD = {'snow': (0, .95, 1), 'desert': (.3, .94, .85), 'plains': (.7, .94, .78)}.get(BIOME, (1, .92, .72))
WIDTH, SHADE_WIDTH, SHADE_DENSITY, GAP = 3072, 1024, 12, 4
ORDER = ('palm', 'areca', 'banana', 'tree', 'shrub', 'fern', 'grass', 'reed', 'flower', 'boulder', 'pebble', 'log', 'cliff', 'outcrop')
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

# Snow drifts and sand ripples render faintly from above, so deepen them.
RELIEF = {'snow': (3.6, 1.35, 1.5), 'desert': (2.1, 1.1, 1.1)}.get(BIOME, (1, 1, 1))
for n, relief in zip(('field', 'track', 'grove'), RELIEF):
    image = Image.open(f'{SRC}/tile-{n}.png').convert('RGB')
    a = np.stack([np.asarray(Image.fromarray(np.asarray(c, np.float32)).resize((1024, 1024), Image.LANCZOS)) for c in image.split()], -1)
    a = grade(np.clip(a.mean((0, 1)) + (a - a.mean((0, 1))) * relief, 0, 255)).astype(np.float32)
    # Drop the broad light and dark patches that would betray the repeat.
    small = np.asarray(Image.fromarray(np.tile(a, (3, 3, 1)).astype(np.uint8)).resize((96, 96), Image.BOX).resize((3072, 3072), Image.BICUBIC), np.float32)[1024:2048, 1024:2048]
    a = a * (1 + .75 * (a.mean((0, 1)) / np.maximum(small, 8) - 1))
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=80 if relief == 1 else 90, method=6)

table = {}
for n in names:
    i, a, (x, y), (reach, s), (u, v) = info[n], art[n], spots[n], shade[n], places[n]
    table[n] = [x, y, a.shape[1], a.shape[0], *(round(i[k], 3) for k in ('x0', 'y0', 'w', 'h')), round(i['top'], 2), u, v, s.shape[0], round(reach, 2)]
json.dump({'width': WIDTH, 'height': height, 'sprites': table}, open(f'{OUT}/atlas.json', 'w'), separators=(',', ':'))
print(BIOME, len(names), 'sprites', WIDTH, height, 'shade', SHADE_WIDTH, deep)
