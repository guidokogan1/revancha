import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

for source in map(Path, sys.argv[1:]):
    run = json.loads(source.read_text())
    cells = run["cells"]
    wide, high = Image.open(source.parent / cells[0]["file"]).size
    across = 3 if wide > high else 8
    down = 6 if wide > high else 2
    box = (660, round(660 * high / wide)) if wide > high else (round(860 * wide / high), 860)
    for page in range(0, len(cells), across * down):
        part = cells[page : page + across * down]
        sheet = Image.new("RGB", (across * box[0], -(-len(part) // across) * (box[1] + 18)), "#101014")
        pen = ImageDraw.Draw(sheet)
        for i, cell in enumerate(part):
            x, y = i % across * box[0], i // across * (box[1] + 18)
            sheet.paste(Image.open(source.parent / cell["file"]).resize(box), (x, y + 18))
            label = f"#{page + i} {cell['ms'] / 1000:.2f}s {cell['state']} x{cell['tempo']} {cell['score'][0]}-{cell['score'][1]} {' '.join(d for d in cell['did'] if d[0] != '[')}"
            pen.text((x + 4, y + 3), label[: box[0] // 6], fill="white")
        sheet.save(source.with_name(f"{source.stem}-sheet{page // (across * down)}.jpg"), quality=80)
