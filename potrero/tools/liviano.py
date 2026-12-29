import os, sys
from PIL import Image
for name in ('barro', 'cancha'):
    src, out = f'{sys.argv[1]}/{name}.png', f'{sys.argv[1]}/{name}.webp'
    if not os.path.exists(out) or os.path.getmtime(out) < os.path.getmtime(src): Image.open(src).save(out, quality=90, method=5, exact=True)
