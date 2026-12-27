import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

FOLDER, OUT = Path(sys.argv[1]), sys.argv[2]
SIZE = 2048
sheet = np.full((SIZE, SIZE, 3), 128, 'u1')


def picture(name, size):
    return Image.open(FOLDER / name).convert('RGB').resize((size, size), Image.LANCZOS)


def place(image, u, v):
    data = np.asarray(image)
    h, w = data.shape[:2]
    x, y = int(u * SIZE), int((1 - v) * SIZE) - h
    sheet[y:y + h, x:x + w] = data


def skin(name, size):
    image = picture(name, size)
    data = (np.asarray(image).astype('f4') / 255) ** 2.2
    real = data.sum(2) > 0.02
    base = np.median(data[real], 0)
    ratio = data / base
    lips = np.clip((ratio[..., 2] / np.maximum(ratio[..., 1], 1e-3) - 1.06) / 0.22, 0, 1)[..., None] * (name.count('1001') > 0)
    data = data * (1 - lips * (1 - np.array([0.74, 0.6, 0.52])))
    data[~real] = base
    return Image.fromarray((np.clip(data / base * 0.5, 0, 1) ** (1 / 2.2) * 255).astype('u1'))


def relief(name, size, normal):
    bump = np.asarray(picture(normal, size)).copy()
    tone = np.asarray(picture(name, size).convert('L')).astype('f4')
    wide = np.asarray(Image.fromarray(tone.astype('u1')).filter(ImageFilter.GaussianBlur(size / 40))).astype('f4')
    bump[..., 2] = np.clip(128 + (tone - wide) * 1.4, 0, 255)
    return Image.fromarray(bump)


place(skin('skin_diffuse.1001.png', 1024), 0, 0)
place(skin('skin_diffuse.1002.png', 512), 0.5, 0)
place(skin('skin_diffuse.1003.png', 512), 0.75, 0)
place(relief('shirt_diffuse.png', 1024, 'shirt_normal.png'), 0.5, 0.5)
place(relief('pants_diffuse.png', 1024, 'pants_normal.png'), 0, 0.5)
place(relief('shoes_diffuse.png', 512, 'shoes_normal.png'), 0.5, 0.25)
Image.fromarray(sheet).save(OUT, 'WEBP', quality=80, method=6)
