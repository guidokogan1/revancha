import sys,glob
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1]; f=glob.glob('/usr/share/fonts/**/*Bold.ttf',recursive=True); f=next((q for q in f if 'DejaVuSans-Bold' in q or 'LiberationSans-Bold' in q),f[0]); F=ImageFont.truetype(f,46)
n=[('brawl','1  Brawl Stars'),('clash','2  Clash Royale'),('anime','3  Anime (Supercampeones, Blue Lock)'),('wonder','4  Wonderbox'),('bichos','5  Bad Piggies')]
o=Image.new('RGB',(2122+80,40+5*(900+110)),'#15151b'); d=ImageDraw.Draw(o)
for i,(m,t) in enumerate(n):
    y=20+i*1010; d.text((40,y+20),t,font=F,fill='#fff'); o.paste(Image.open(f'{S}/r-{m}.jpg'),(40,y+90))
o.save(f'{S}/revancha-5-estilos.jpg',quality=90); print(o.size)
