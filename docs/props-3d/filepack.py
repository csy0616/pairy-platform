# body 렌더에서 빛과 그늘만 뽑아 유리로. 뒤가 비치는 건 화면에서
import numpy as np
from PIL import Image
O='/home/claude/csy0616/pairy-platform/apps/web/public/props/'
b=np.asarray(Image.open('file/body.png')).astype(float)/255; f=Image.open('file/front.png'); L=b[...,:3].mean(2); A=b[...,3]
H,W=L.shape; base=np.median(L[H//3:H//2,W//3:W*2//3]); print('base',base,L[A>.9].min(),L[A>.9].max())
hi=np.clip((L-base-.015)/(1-base),0,1)**.8*.95; lo=np.clip((base-L-.015)/base,0,1)*.42
o=np.zeros((H,W,4)); o[...,:3]=np.where(hi>0,1.,.08)[...,None]; o[...,3]=(hi+lo)*A
g=Image.fromarray((o*255).astype('u1')); g.alpha_composite(f)
box=(16,20,1244,456); g.crop(box).resize((1050,373),Image.LANCZOS).save(O+'file-front.webp',quality=90,method=6)
k=Image.open('file/back.png').crop((16,20,1244,698)); k.resize((1050,580),Image.LANCZOS).save(O+'file-back.webp',quality=88,method=6)
z=Image.new('RGB',(1260,1000),(190,110,140)); z.paste(Image.open('file/back.png'),(0,0),Image.open('file/back.png')); z.paste((230,170,190),(20,520,1240,950)); z.paste(g,(0,500),g); z.save('file/s.png')
