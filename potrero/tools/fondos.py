import sys, numpy as np
from PIL import Image
SRC, PH, OUT = sys.argv[1:4]
for name, q in (('near', 80), ('mid', 78), ('far', 78), ('south', 78)):
    try: im = Image.open(f'{SRC}/{name}.png').convert('RGBA').resize((2048, 860), Image.LANCZOS)
    except FileNotFoundError: print('falta', name); continue
    im.save(f'{OUT}/{name}.webp', quality=q, alpha_quality=88, method=6)
m = np.asarray(Image.open(f'{SRC}/mask.png').convert('RGB')).astype(float)[..., 0]; m = np.clip((m - 40) / 130, 0, 1); m = Image.fromarray((m * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS); m.save(f'{OUT}/sombra.png')

raw = open(f'{PH}/qwantani_sunset_puresky/qwantani_sunset_puresky.hdr', 'rb').read(); at = raw.index(b'\n\n') + 2; end = raw.index(b'\n', at); h, w = int(raw[at:end].split()[1]), int(raw[at:end].split()[3]); p = end + 1; img = np.zeros((h, w, 4), np.uint8)
for y in range(h):
    p += 4
    for c in range(4):
        x = 0
        while x < w:
            n = raw[p]; p += 1
            if n > 128: img[y, x:x + n - 128, c] = raw[p]; p += 1; x += n - 128
            else: img[y, x:x + n, c] = np.frombuffer(raw[p:p + n], np.uint8); p += n; x += n
rgb = img[..., :3].astype(float) * np.exp2(img[..., 3:4].astype(float) - 136)
lum = rgb.mean(2); top = lum[:h // 2 + 4]; y, x = np.unravel_index(np.argmax(top), top.shape); print('sol', x / w, y / h, lum.max(), np.median(top))
want = 0.0; rgb = np.roll(rgb, w // 2 - x, 1)
ldr = 1 - np.exp(-rgb * float(sys.argv[4])); ldr = np.where(ldr < 0.0031308, ldr * 12.92, 1.055 * np.power(np.clip(ldr, 0, 1), 1 / 2.4) - 0.055)
Image.fromarray((np.clip(ldr, 0, 1) * 255).astype(np.uint8)[:h // 2 + 24]).save(f'{OUT}/cielo.jpg', quality=88)
