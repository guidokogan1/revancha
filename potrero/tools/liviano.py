import sys
from PIL import Image
for name in ('barro', 'cancha'):
    im = Image.open(f'{sys.argv[1]}/{name}.png'); im.save(f'{sys.argv[1]}/{name}.webp', quality=90, method=5, exact=True)
