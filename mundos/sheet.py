import sys
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
S=sys.argv[1]+'/'
f=TTFont('/home/user/revancha/src/fonts/archivo-normal.woff2'); f.flavor=None; f.save(S+'archivo.ttf')
def font(size,w):
    x=ImageFont.truetype(S+'archivo.ttf',size)
    try: x.set_variation_by_axes([w,100] if len(x.get_variation_axes())>1 else [w])
    except Exception as e: print(e)
    return x
n=[('metegol','Metegol'),('papel','Papel recortado'),('siluetas','Siluetas'),('luz','Luz'),('chapitas','Chapitas'),('cubos','Cubos'),('facetas','Facetas'),('pixeles','Píxeles'),('tiza','Tiza'),('minimo','Mínimo')]
w,h,g,c=1120,630,40,78
im=Image.new('RGB',(w*2+g*3,(h+c+g)*5+g),'#f5f5f3');d=ImageDraw.Draw(im)
for i,(k,t) in enumerate(n):
    x=g+(i%2)*(w+g);y=g+(i//2)*(h+c+g)
    im.paste(Image.open(S+f'w-{k}.png').convert('RGB').resize((w,h),Image.LANCZOS),(x,y+c))
    d.text((x,y+8),f'{i+1}. {t}',fill='#111',font=font(46,800))
im.save(S+'revancha-10-esteticas.jpg',quality=90)
