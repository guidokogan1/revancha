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
    data[~real] = base
    if name.count('1001'):
        x, y = np.meshgrid((np.arange(size) - 512.5) / 51.5, np.arange(size) - 373.8)
        arc = np.clip(1 - x ** 2, 0, 1)
        lip = np.minimum(np.clip((y + 27 * arc ** 0.8) / 5 + 0.5, 0, 1), np.clip((21 * arc ** 0.9 - y) / 5 + 0.5, 0, 1)) * (arc > 0)
        rose = np.where(y[..., None] < 0, [0.84, 0.66, 0.63], [0.93, 0.74, 0.7]) * base
        data = data + (rose - data) * lip[..., None]
        u, v = np.meshgrid(np.arange(size), np.arange(size))
        hollow = np.maximum(*(np.exp(-(((u - side) / 75) ** 2 + ((v - 243) / 48) ** 2) ** 2) for side in (427, 597)))
        data = data + (base * 0.97 - data) * hollow[..., None] * 0.7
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
