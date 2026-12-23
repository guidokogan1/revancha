import base64
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image

LPC_ROOT = Path(sys.argv[1])
SHEETS = LPC_ROOT / 'spritesheets'
HERE = Path(__file__).resolve().parent
LPC_JS = HERE.parent / 'src' / 'lpc.js'

ANIMS = [('run', 8, 4), ('idle', 2, 4), ('emote', 3, 4), ('hurt', 6, 1)]
HAIR_STYLES = ['buzzcut', 'afro', 'messy1', 'parted', 'curly_short', 'spiked', 'long_messy', 'bedhead']
LAYERS = {
    'body': 'body/bodies/male',
    'head': 'head/heads/human/male',
    'eyes': 'eyes/human/adult/default',
    'shirt': 'torso/clothes/shortsleeve/tshirt/male',
    'shorts': 'legs/shorts/shorts/male',
    'socks': 'feet/socks/high/male',
    'shoes': 'feet/shoes/revised/male',
    **{f'hair_{style}': f'hair/{style}/adult' for style in HAIR_STYLES},
}


def atlas_for(layer_path):
    width = sum(frames * 64 for _, frames, _ in ANIMS)
    atlas = Image.new('RGBA', (width, 256), (0, 0, 0, 0))
    left = 0
    for anim, frames, rows in ANIMS:
        source = SHEETS / layer_path / f'{anim}.png'
        if source.exists():
            sheet = Image.open(source).convert('RGBA').crop((0, 0, frames * 64, rows * 64))
            atlas.alpha_composite(sheet, (left, 0))
        left += frames * 64
    buffer = io.BytesIO()
    atlas.save(buffer, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode()


def palettes():
    def load(name):
        return json.loads((LPC_ROOT / 'palette_definitions' / name).read_text())
    skins = load('body/body_ulpc.json')
    hairs = load('hair/hair_ulpc.json')
    return {
        'skin': {key: skins[key] for key in ['light', 'amber', 'olive', 'taupe', 'bronze', 'brown', 'black']},
        'hair': {key: hairs[key] for key in ['black', 'dark_brown', 'chestnut', 'light_brown', 'blonde', 'sandy', 'ginger', 'gray']},
    }


def credits(used_paths):
    rows = (LPC_ROOT / 'CREDITS.csv').read_text().splitlines()[1:]
    authors, licenses = set(), set()
    for row in rows:
        fields = re.findall(r'"((?:[^"]|"")*)"', row)
        if len(fields) < 4 or not any(fields[0].startswith(path + '/') for path in used_paths):
            continue
        authors.update(name.strip() for name in fields[2].split(',') if name.strip())
        licenses.update(name.strip() for name in fields[3].split(',') if name.strip())
    unique = {}
    for name in sorted(authors, key=lambda value: (-len(value), value)):
        handle = re.sub(r'.*\((.*)\)', r'\1', name).lower()
        if not any(handle == key or handle in key for key in unique):
            unique[name.lower()] = name
    return sorted(unique.values(), key=str.lower), sorted(licenses)


def main():
    offsets, left = {}, 0
    for anim, frames, rows in ANIMS:
        offsets[anim] = [left, frames, rows]
        left += frames * 64
    authors, licenses = credits(list(LAYERS.values()))
    payload = {
        'anims': offsets,
        'layers': {name: atlas_for(path) for name, path in LAYERS.items()},
        'hairStyles': HAIR_STYLES,
        'palettes': palettes(),
        'credits': {'authors': authors, 'licenses': licenses},
    }
    line = 'const LPC=' + json.dumps(payload, separators=(',', ':')) + ';'
    LPC_JS.write_text(line + '\n')
    (HERE / 'CREDITS.md').write_text(
        '# Sprite credits\n\n'
        'Player sprites are built from the Liberated Pixel Cup (LPC) character art, through the '
        'Universal LPC Spritesheet Character Generator '
        '(https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator). '
        'Layers used: ' + ', '.join(LAYERS.values()) + '. Colours are recoloured at runtime.\n\n'
        '## Licenses\n\n' + '\n'.join(f'- {name}' for name in licenses) + '\n\n'
        '## Authors\n\n' + '\n'.join(f'- {name}' for name in authors) + '\n'
    )
    print(f'{len(line) // 1024} KB, {len(authors)} authors, licenses: {", ".join(licenses)}')


main()
