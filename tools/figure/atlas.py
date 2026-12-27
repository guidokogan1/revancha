import sys
import numpy as np
from PIL import Image, ImageFilter

BAKE, TEXTURES, INTO = sys.argv[1:4]
raw = np.load(BAKE)
SIDE = 1024
place, facing = raw['place'][..., :3] * 4 - 2, raw['facing'][..., :3] * 4 - 2
solid = raw['place'][..., 3] > 0.5
x, y, z = np.abs(place[..., 0]), place[..., 1], place[..., 2]
dice = np.random.default_rng(7)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mist(p, seed=0):
    low = np.floor(p).astype(np.int64)
    f = p - low
    f = f * f * (3 - 2 * f)
    total = 0
    for i in range(8):
        corner = [(i >> k) & 1 for k in range(3)]
        key = (low[..., 0] + corner[0]) * 73856093 ^ (low[..., 1] + corner[1]) * 19349663 ^ (low[..., 2] + corner[2]) * 83492791 ^ seed * 2654435761
        key = (key ^ (key >> 13)) * 1274126177 & 0xffffffff
        value = ((key ^ (key >> 16)) & 0xffff) / 65535
        share = 1
        for k in range(3):
            share = share * (f[..., k] if corner[k] else 1 - f[..., k])
        total = total + value * share
    return total


spots = np.stack([x, y, z], -1)
blob = lambda cx, cy, cz, r: np.exp(-(((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / r ** 2))
head = z > 1.43
mouth = 1.5032
arc = np.clip(1 - (x / 0.029) ** 2, 0, 1)
above = mouth + 0.0118 * arc ** 0.85 - 0.0016 * np.exp(-(x / 0.004) ** 2)
below = mouth - 0.0102 * arc ** 0.75
soft = 0.0018
lip = smooth(below - soft, below + soft, z) * smooth(above + soft, above - soft, z) * (arc > 0) * (y < -0.11)
seam = np.exp(-((z - mouth) / 0.0011) ** 2) * (x < 0.029) * (y < -0.11)
line = np.interp(x, [0.0, 0.012, 0.026, 0.042, 0.055], [1.588, 1.5895, 1.594, 1.5965, 1.59])
thick = np.interp(x, [0.0, 0.007, 0.014, 0.03, 0.045, 0.056], [0, 0, 0.0043, 0.0046, 0.0028, 0.0])
hairs = mist(np.stack([x * 260 + z * 420, z * 1500 - x * 900, y * 0], -1), 3)
inside = np.clip(1 - np.abs(z - line) / np.maximum(thick, 1e-5), 0, 1) * (thick > 0.0001) * (y < -0.08)
brow = np.clip(smooth(0.0, 0.45, inside) * (0.6 + 0.8 * smooth(0.25, 0.7, hairs)), 0, 1) * 0.92
eye = np.sqrt((x - 0.0329) ** 2 + (y + 0.1222) ** 2 + (z - 1.5737) ** 2)
lash = smooth(0.0142, 0.0128, eye) * (z > 1.5725) * (y < -0.12) * 0.85 + smooth(0.0136, 0.0126, eye) * (z <= 1.5725) * (y < -0.12) * 0.35
tired = blob(0.031, -0.128, 1.557, 0.011) + 0.7 * blob(0.019, -0.128, 1.567, 0.008)
red = 0.5 * blob(0.045, -0.115, 1.535, 0.022) + 0.75 * blob(0, -0.165, 1.536, 0.016) + 0.75 * smooth(0.077, 0.086, x) * (z > 1.53) * (z < 1.6) * head + 0.3 * blob(0, -0.14, 1.475, 0.02)
red += 0.45 * blob(0.295, 0.06, 1.085, 0.045) + 0.45 * blob(0.138, -0.06, 0.475, 0.06) + 0.5 * blob(0.4, -0.09, 0.79, 0.045)
patch = mist(spots * 45, 1) * 0.6 + mist(spots * 110, 2) * 0.4
pore = mist(spots * 900, 4) * 0.5 + mist(spots * 1700, 5) * 0.5
mole = smooth(0.9, 0.93, mist(spots * 150, 9)) * smooth(0.5, 0.7, mist(spots * 30, 11))
veins = np.abs(mist(spots * 60, 8) - 0.5)
light = 1 + 0.16 * (patch - 0.5) + 0.12 * (pore - 0.5) - 0.13 * tired - 0.3 * mole - 0.13 * lip - 0.42 * seam
red = red + 0.45 * (patch - 0.45) + 0.5 * lip + 0.12 * tired
hollow = raw['hollow'][..., 0]
light = light * (0.62 + 0.38 * smooth(0.2, 1.0, hollow))
sheet = np.stack([np.clip(light * 0.5, 0, 1), np.clip(red, 0, 1), np.clip(brow + lash, 0, 1)], -1)
sheet[~solid] = [0.5, 0.1, 0]


def spread(picture, known, times=10):
    picture, known = picture.copy(), known.copy()
    for _ in range(times):
        total, count = np.zeros_like(picture), np.zeros(known.shape)
        for axis, by in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(known, by, axis)
            total += np.roll(picture, by, axis) * near[..., None]
            count += near
        fresh = ~known & (count > 0)
        picture[fresh] = total[fresh] / count[fresh][:, None]
        known |= fresh
    return picture


sheet = spread(sheet, solid)
half = SIDE // 2
cloth = np.zeros((SIDE, SIDE), bool)
cloth[half:] = True
sheet[cloth] = np.stack([np.clip(0.3 + 0.2 * hollow[cloth] ** 0.8, 0, 1)] * 3, -1) * [1, 0, 0]
bump = raw['normal'][..., :3].copy()
calm = (smooth(0.0015, 0.007, x) + (1 - head * 1.0)).clip(0, 1)[..., None]
bump[head & solid] = (0.5 + (bump - 0.5) * calm)[head & solid]
bump = spread(bump, raw['normal'][..., 3] > 0.5)
bump[~solid & ~cloth & (np.abs(bump).sum(-1) < 0.2)] = [0.5, 0.5, 1]
gloss = np.where(cloth, hollow, np.clip(0.5 + 0.25 * (pore - 0.5) - 0.25 * lip - 0.18 * (blob(0, -0.15, 1.54, 0.02) + blob(0, -0.14, 1.62, 0.035)) + 0.1 * (patch - 0.5), 0, 1))
relief = np.stack([bump[..., 0] + 0.0 * pore, bump[..., 1], gloss], -1)


def shoe():
    size = SIDE // 4
    bumps = np.asarray(Image.open(f'{TEXTURES}/shoes_normal.png').convert('RGB').resize((size, size), Image.LANCZOS), 'f4') / 255
    tone = Image.open(f'{TEXTURES}/shoes_diffuse.png').convert('L').resize((size, size), Image.LANCZOS)
    dark = np.asarray(tone, 'f4') / 255 - np.asarray(tone.filter(ImageFilter.GaussianBlur(size / 40)), 'f4') / 255
    return bumps[::-1], np.clip(0.5 + dark * 1.2, 0, 1)[::-1]


bumps, dark = shoe()
at = (slice(SIDE // 4, SIDE // 2), slice(SIDE // 2, SIDE * 3 // 4))
relief[at] = np.dstack([bumps[..., 0], bumps[..., 1], np.full(dark.shape, 0.6)])
sheet[at] = np.dstack([dark, dark * 0, dark * 0])
for name, data, quality in (('tone', sheet, 90), ('relief', relief, 92)):
    Image.fromarray((np.clip(data[::-1], 0, 1) * 255 + 0.5).astype('u1')).save(f'{INTO}-{name}.webp', 'WEBP', quality=quality, method=6)
