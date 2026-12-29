import sys, numpy as np
from PIL import Image
src = open(__file__.replace('lineas', 'materia')).read()
part = src[src.index('def tiled'):src.index('def clay')] + src[src.index('W, H, X0, Z0'):src.index("leaf = field")]
rng = np.random.default_rng(5)
part = part.replace("near(0, 72, 17, 15)", "near(0, 52, 15, 13), 1.2 - near(0, 100, 13, 13)")
a, b = part.index('chalk = np'), part.index('chalk *=')
part = part[:a] + """e = np.minimum(z, 104 - z)
chalk = np.maximum.reduce([line(e) * between(x, -30.2, 30.2), line(np.abs(x) - 30) * between(z, -0.2, 104.2), line(np.abs(x) - 19) * between(e, 0, 21.2), line(e - 21) * between(x, -19.2, 19.2), line(np.hypot(x, z - 52) - 11), line(z - 52) * between(x, -30, 30), smooth(0.75, 0.55, np.hypot(x, e - 15.5)), smooth(0.8, 0.6, np.hypot(x, z - 52))])
""" + part[b:]
exec(part)
Image.fromarray((np.dstack([earth, chalk, n1 * 0.5 + n2 * 0.5]) * 255).astype(np.uint8), 'RGB').save(sys.argv[1])
