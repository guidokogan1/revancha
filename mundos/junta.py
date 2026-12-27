import sys
from PIL import Image
S=sys.argv[1]
for m in sys.argv[2:]:
    a=Image.open(f'{S}/r-{m}.png').convert('RGB'); b=Image.open(f'{S}/r-{m}-menu.png').convert('RGB').resize((506,900),Image.LANCZOS)
    o=Image.new('RGB',(1600+16+506,900),'#fff'); o.paste(a,(0,0)); o.paste(b,(1616,0)); o.save(f'{S}/r-{m}.jpg',quality=92)
