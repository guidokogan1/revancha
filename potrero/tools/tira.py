import sys, glob
from PIL import Image
base, out, cols, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); skip = set(sys.argv[5].split(',')) if len(sys.argv) > 5 else set()
fs = [f for f in sorted(glob.glob(base + '-*.jpg')) if f.rsplit('-', 1)[1][:-4] not in skip]; ims = [Image.open(f) for f in fs]; h = round(ims[0].height * w / ims[0].width); rows = -(-len(ims) // cols)
s = Image.new('RGB', (cols * w, rows * h))
for i, im in enumerate(ims): s.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
s.save(out, quality=86); print(len(ims), s.size)
