import sys
import numpy as np
from PIL import Image, ImageFilter
path = sys.argv[1]
wall = Image.open(path).convert('RGBA')
left, top, right, low = 850, 705, 1200, 806
patch = np.asarray(wall.crop((left, top, right, low))).astype(float)
rgb = patch[..., :3]
paint = (rgb[..., 0] < rgb[..., 2] * 1.42).astype(np.uint8) * 255
mask = np.asarray(Image.fromarray(paint).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
clean = 1 - mask
kernel = np.exp(-np.arange(-24, 25) ** 2 / 162.0)
kernel /= kernel.sum()
blur = lambda a, axis: np.apply_along_axis(lambda row: np.convolve(np.pad(row, 24, mode='edge'), kernel, 'valid'), axis, a)
near = lambda a: blur(blur(a, 0), 1)
fill = np.stack([near(rgb[..., i] * clean) / np.maximum(near(clean), 0.02) for i in range(3)], -1)
grain = rgb.mean(-1) - near(rgb.mean(-1))
noise = np.asarray(Image.fromarray((np.random.default_rng(3).random((14, 44)) * 255).astype(np.uint8)).resize((right - left, low - top), Image.BICUBIC)).astype(float) / 255
worn = (mask * (0.42 + 0.5 * noise))[..., None]
patch[..., :3] = np.clip(rgb * (1 - worn) + (fill + grain[..., None] * 0.25) * worn, 0, 255)
wall.paste(Image.fromarray(patch.astype(np.uint8), 'RGBA'), (left, top))
wall.save(path, quality=90, method=5, exact=True)
