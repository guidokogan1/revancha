import base64, io, json, sys
import numpy as np
from PIL import Image

FROM, INTO = sys.argv[1:3]
LAYERS = {
    'plaster': ('painted_plaster_wall', 1.0), 'brick': ('brick_wall_10', 1.0), 'tile': ('clay_roof_tiles_02', 1.0), 'iron': ('corrugated_iron_02', 1.0),
    'stone': ('concrete_wall_008', 1.0), 'wood': ('wood_planks_grey', 1.0), 'asphalt': ('asphalt_02', 1.0), 'dirt': ('brown_mud_dry', 1.0), 'lawn': ('leafy_grass', 1.0), 'path': ('stony_dirt_path', 1.0),
}
SKIES = {'potrero': 'kloppenheim_06_puresky', 'barrio': 'table_mountain_1_puresky', 'municipal': 'belfast_sunset_puresky'}
TREES = ['island_tree_02', 'jacaranda_tree', 'tree_small_02', 'shrub_02']
SIDE = 512


def linear(v):
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def gamma(v):
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 0.0031308) ** (1 / 2.4) - 0.055)


def read(name, mode='RGB'):
    return np.asarray(Image.open(f'{FROM}/raw/{name}.jpg').convert(mode).resize((SIDE, SIDE), Image.LANCZOS), np.float32) / 255


def pack(image, kind, **options):
    out = io.BytesIO()
    image.save(out, kind, **options)
    return f'data:image/{kind.lower()};base64,' + base64.b64encode(out.getvalue()).decode()


def layer(source):
    color = linear(read(source + '_d')) * read(source + '_a', 'L')[..., None]
    even = color / color.mean((0, 1)) * 0.36
    slope, rough = read(source + '_n'), read(source + '_r', 'L')
    full = np.dstack([slope[..., 0], slope[..., 1], rough])
    picture = lambda v: Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8))
    return [pack(picture(gamma(np.clip(even, 0, 1))), 'JPEG', quality=80, subsampling=0), pack(picture(full), 'JPEG', quality=80, subsampling=0)]


def radiance(path):
    data = open(path, 'rb').read()
    at = data.index(b'\n\n') + 2
    end = data.index(b'\n', at)
    size = data[at:end].split()
    high, wide = int(size[1]), int(size[3])
    raw, at, rows = np.frombuffer(data, np.uint8), end + 1, np.zeros((high, wide, 4), np.uint8)
    for y in range(high):
        at += 4
        for c in range(4):
            x = 0
            while x < wide:
                run = int(raw[at])
                if run > 128:
                    rows[y, x:x + run - 128, c] = raw[at + 1]
                    x += run - 128
                    at += 2
                else:
                    rows[y, x:x + run, c] = raw[at + 1:at + 1 + run]
                    x += run
                    at += run + 1
    return rows[..., :3].astype(np.float32) * np.exp2(rows[..., 3:].astype(np.float32) - 136)


def sky(source):
    light = radiance(f'{FROM}/hdr/{source}_4k.hdr')
    top = light[:light.shape[0] // 2]
    glare = top.sum(2)
    spot = np.unravel_index(np.argmax(glare), glare.shape)
    ground = top[int(top.shape[0] * 0.55):].reshape(-1, 3)
    top = top / np.median(ground.max(1)) * 0.55
    half = top.reshape(top.shape[0] // 2, 2, top.shape[1] // 2, 2, 3).mean((1, 3))[int(top.shape[0] // 2 * 0.12):]
    tone = (half / (half + 1)) ** (1 / 2.2)
    horizon = top[-40:].mean((0, 1))
    return {'picture': pack(Image.fromarray((np.clip(tone, 0, 1) * 255 + 0.5).astype(np.uint8)), 'WEBP', quality=93, method=6), 'sun': round(spot[1] / top.shape[1], 4), 'rise': round(90 - 90 * spot[0] / top.shape[0], 1), 'cover': 0.88, 'horizon': [round(float(v), 3) for v in horizon]}


def plant(name):
    image = Image.open(f'{FROM}/out/{name}.png').convert('RGBA')
    image.thumbnail((384, 384), Image.LANCZOS)
    sheet = Image.new('RGBA', (384, 384))
    sheet.paste(image, ((384 - image.width) // 2, 384 - image.height))
    data = np.asarray(sheet).astype(np.float32)
    solid = data[..., 3:] / 255
    fill = (data[..., :3] * solid).sum((0, 1)) / solid.sum()
    data[..., :3] = np.where(solid > 0.05, data[..., :3], fill)
    return data.astype(np.uint8)


trees = np.concatenate([plant(name) for name in TREES], 1)
out = {'layers': {name: layer(source) for name, (source, _) in LAYERS.items()}, 'skies': {name: sky(source) for name, source in SKIES.items()}, 'trees': pack(Image.fromarray(trees), 'WEBP', quality=82, method=6, exact=True)}
for name, two in out['layers'].items():
    print(name, *[len(v) // 1024 for v in two])
for name, one in out['skies'].items():
    print(name, len(one['picture']) // 1024, one['sun'], one['rise'], one['horizon'])
print('trees', len(out['trees']) // 1024)
open(INTO, 'w').write('export const MATTER = ' + json.dumps(out, separators=(',', ':')) + ';\n')
