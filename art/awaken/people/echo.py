"""ECHO is IRIS seen in a broken mirror: the same face the other way round, in
dying red light, torn into strips by a bad signal, with one eye that glows.

    python echo.py <people/iris.webp> <people/echo.webp>
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

im = Image.open(sys.argv[1]).convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)
a = np.asarray(im, np.float32) / 255
h, w = a.shape[:2]
light = a[..., :3] @ [.25, .5, .25]
light = np.clip((light - .28) / .62, 0, 1) ** 1.45
# From near black through blood red to a pale hot edge.
ramp = np.array([[.05, .01, .03], [.36, .03, .06], [.86, .13, .12], [1, .72, .6]])
x = light * 3
i = np.clip(x.astype(int), 0, 2)
rgb = ramp[i] + (ramp[i + 1] - ramp[i]) * (x - i)[..., None]
alpha = a[..., 3].copy()
# The eye, a little left of the middle once mirrored.
yy, xx = np.mgrid[:h, :w]
eye = np.exp(-(((xx - (w - 305)) / 12) ** 2 + ((yy - 231) / 9) ** 2))
halo = np.exp(-(((xx - (w - 305)) / 52) ** 2 + ((yy - 231) / 26) ** 2)) * .42
rgb = rgb + (eye * 1.1)[..., None] * [1, .82, .55] + halo[..., None] * [1, .16, .08]
out = np.dstack([np.clip(rgb, 0, 1), alpha])
# Strips that slipped sideways, wide ones calm and thin ones wild.
rng = np.random.default_rng(217)
y = 0
while y < h:
    band = int(rng.integers(5, 46))
    if rng.random() < .46:
        slip = int(rng.normal(0, 7 if band > 18 else 24))
        out[y:y + band] = np.roll(out[y:y + band], slip, 1)
        if rng.random() < .4:
            out[y:y + band, :, 3] *= .55
    y += band
# The colours of the signal come apart.
ghost = np.roll(out, 7, 1)
out[..., 0] = np.maximum(out[..., 0], ghost[..., 0] * ghost[..., 3] * .55)
out[..., 3] = np.maximum(out[..., 3], ghost[..., 3] * .3)
# Lost blocks.
for _ in range(26):
    bw, bh = int(rng.integers(14, 90)), int(rng.integers(2, 9))
    bx, by = int(rng.integers(20, w - 100)), int(rng.integers(40, h - 90))
    if abs(by - 231) < 24:
        continue
    out[by:by + bh, bx:bx + bw, 3] *= .12
out[1::4, :, :3] *= .72
Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)).save(sys.argv[2], quality=88, method=6)
