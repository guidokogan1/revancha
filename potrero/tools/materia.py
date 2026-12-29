import sys, numpy as np
from PIL import Image, ImageFilter
PH, OUT = sys.argv[1:3]
rng = np.random.default_rng(5)

def tiled(n, cells, seed, octaves=5, fall=0.5, stretch=(1, 1)):
    total, amp, norm = np.zeros((n, n)), 1.0, 0.0
    r = np.random.default_rng(seed)
    for o in range(octaves):
        cy, cx = max(1, int(cells * stretch[0]) * 2 ** o), max(1, int(cells * stretch[1]) * 2 ** o)
        if max(cx, cy) > n // 2: break
        g = r.random((cy, cx)); y, x = np.arange(n) * cy / n, np.arange(n) * cx / n
        yi, xi = y.astype(int), x.astype(int); fy, fx = y - yi, x - xi; fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a = g[yi % cy][:, xi % cx]; b = g[yi % cy][:, (xi + 1) % cx]; c = g[(yi + 1) % cy][:, xi % cx]; d = g[(yi + 1) % cy][:, (xi + 1) % cx]
        total += amp * ((a * (1 - fx) + b * fx) * (1 - fy)[:, None] + (c * (1 - fx) + d * fx) * fy[:, None]); norm += amp; amp *= fall
    return total / norm
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

def clay(n=512):
    h = tiled(n, 5, 1, 4) * 0.5; yy, xx = np.mgrid[0:n, 0:n].astype(float)
    for _ in range(26):
        cx, cy, r, turn = rng.random() * n, rng.random() * n, rng.uniform(26, 46), rng.random() * 6.28
        dx, dy = (xx - cx + n / 2) % n - n / 2, (yy - cy + n / 2) % n - n / 2; u, v = dx * np.cos(turn) + dy * np.sin(turn), -dx * np.sin(turn) + dy * np.cos(turn)
        d = np.hypot(u, v * 0.72) / r; inside = smooth(1, 0.55, d); whorl = np.sin(np.hypot(u + 4 * np.sin(v / 13), v * 0.8 + r * 0.3) * 1.75)
        h += inside * (whorl * 0.055 - 0.09)
    for _ in range(320):
        cx, cy, r = rng.random() * n, rng.random() * n, rng.uniform(1.2, 3.6); dx, dy = (xx - cx + n / 2) % n - n / 2, (yy - cy + n / 2) % n - n / 2; h -= 0.16 * np.exp(-(dx * dx + dy * dy) / (r * r))
    h += (tiled(n, 90, 3, 2) - 0.5) * 0.16
    return (h - h.min()) / (h.max() - h.min())
def cloth(n=512):
    g = np.asarray(Image.open(f'{PH}/knitted_fleece/Diffuse.jpg').convert('L').resize((n, n), Image.LANCZOS)).astype(float); w = np.asarray(Image.open(f'{PH}/denim_fabric/Rough.jpg').convert('L').resize((n, n), Image.LANCZOS)).astype(float)
    a = (g - g.mean()) / (g.std() + 1e-6); yy, xx = np.mgrid[0:n, 0:n]; weave = np.sin(xx * 2 * np.pi * 64 / n) * np.sin(yy * 2 * np.pi * 64 / n + (xx * 64 // n % 2) * np.pi)
    h = 0.5 + 0.09 * a + 0.14 * weave + 0.16 * (tiled(n, 8, 12, 4) - 0.5); return np.clip(h, 0, 1)
grime = smooth(0.42, 0.72, tiled(512, 4, 21, 6, 0.62)); fine = tiled(512, 24, 31, 4, 0.7)
Image.fromarray((np.dstack([clay(), cloth(), grime, fine]) * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/barro.png')

W, H, X0, Z0, SPAN = 1024, 1536, -50.0, -32.0, 100.0
zz, xx = np.mgrid[0:H, 0:W]; x = X0 + (xx + 0.5) / W * SPAN; z = Z0 + (zz + 0.5) / W * SPAN
def field(size, seed, octaves=5, fall=0.55):
    big = tiled(1536, max(1, int(150 / size)), seed, octaves, fall); return big[:H, :W]
n1, n2, n3, n4 = field(26, 41), field(9, 42), field(3, 43, 4), field(60, 44, 3)
near = lambda px, pz, rx, rz: np.sqrt(((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2)
worn = np.maximum.reduce([1.25 - near(0, 4, 13, 13), 0.95 - near(0, 72, 17, 15), 0.75 - near(2, 34, 12, 22), 0.6 - near(-22, 50, 6, 46), (z < -10) * 0.1])
earth = smooth(0.38, 0.62, worn * 0.72 + (n1 - 0.5) * 1.1 + (n2 - 0.5) * 0.65 + (n3 - 0.5) * 0.42 + 0.14)
line = lambda d, w=0.24: smooth(w + 0.13, w - 0.05, np.abs(d) + (n3 - 0.5) * 0.22)
between = lambda v, a, b: ((v >= a) & (v <= b)).astype(float)
chalk = np.maximum.reduce([line(z) * between(x, -30.2, 30.2), line(np.abs(x) - 30) * between(z, -0.2, 96), line(np.abs(x) - 19) * between(z, 0, 21.2), line(z - 21) * between(x, -19.2, 19.2), line(np.hypot(x, z - 72) - 11), line(z - 72) * between(x, -30, 30), smooth(0.75, 0.55, np.hypot(x, z - 15.5))])
chalk *= smooth(0.36, 0.62, n2 * 0.55 + n3 * 0.45 + 0.05) * (0.35 + 0.65 * smooth(0.3, 0.6, n1))
pool = smooth(0.62, 0.45, near(-7.5, 27, 6.5, 3.6) + (n2 - 0.5) * 0.9 + (n3 - 0.5) * 0.2) * 0
leaf = field(1.1, 47, 2)
Image.fromarray((np.dstack([earth, chalk, n1 * 0.5 + n2 * 0.5]) * 255).astype(np.uint8), 'RGB').save(f'{OUT}/cancha.png')

def tile(name, folder, n, file='Diffuse', q=86): Image.open(f'{PH}/{folder}/{file}.jpg').convert('RGB').resize((n, n), Image.LANCZOS).save(f'{OUT}/{name}.jpg', quality=q)
tile('tierra', 'brown_mud_dry', 1024, q=80); tile('tierra_n', 'brown_mud_dry', 512, 'nor_gl', 88); tile('pasto', 'leafy_grass', 1024, q=78); tile('pasto_n', 'leafy_grass', 512, 'nor_gl', 86); tile('madera', 'damaged_plaster', 256)
