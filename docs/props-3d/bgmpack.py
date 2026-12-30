# bgm/ 렌더 -> apps/web/public/bgm
import numpy as np,json,os
from PIL import Image,ImageDraw
O='/home/claude/csy0616/pairy-platform/apps/web/public/bgm/'; os.makedirs(O,exist_ok=True); ST=O+'../stickers/'
def sv(im,n,w=None,q=88): 
    if w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(O+n+'.webp',quality=q,method=6); print(n,im.size,os.path.getsize(O+n+'.webp')//1024)
B=Image.open('bgm/mp3-body.png'); W,H=B.size; bb=B.getbbox(); sv(B.crop(bb),'mp3'); bw,bh=bb[2]-bb[0],bb[3]-bb[1]; M={'ratio':round(bw/bh,4)}
pct=lambda x0,y0,x1,y1:[round(v,2) for v in((x0-bb[0])/bw*100,(y0-bb[1])/bh*100,(x1-x0)/bw*100,(y1-y0)/bh*100)]
X=lambda x:(x/16.6+.5)*W; Y=lambda y:(.5-y/4.3*(4.3/16.6*W/H))*H
M['lcd']=pct(X(-2.35-4.7),Y(1.175),X(-2.35+4.7),Y(-1.175))
for k in('heart','next','list'):
    q=Image.open(f'bgm/mp3-{k}.png'); a=q.getbbox(); sv(q.crop(a),'mp3-'+k); M[k]=pct(*a)
# CD: 흰 판 위에 무지개 빛을 입힘. 유리에 비친 빛은 그대로
c=np.asarray(Image.open('bgm/cd.png')).astype('f4')/255; t=Image.open('bgm/cdtex.png').resize((510,510),Image.LANCZOS); L=Image.new('RGBA',(720,720)); L.paste(t,(105,105)); t=np.asarray(L).astype('f4')/255; a=t[...,3:]; l=c[...,:3].mean(-1,keepdims=True)
disc=np.clip(t[...,:3]*l/.86,0,1); gl=np.clip((l-.93)/.07,0,1); disc=disc*(1-gl)+c[...,:3]*gl; c[...,:3]=c[...,:3]*(1-a)+disc*a; I=Image.fromarray((c*255).astype('u1')); b=I.getbbox(); I=I.crop(b); sv(I,'cd',360); M['cd']={'c':[round((360-b[0])/I.width*100,2),round((360-b[1])/I.height*100,2)],'d':round(510/I.width*100,2),'ratio':round(I.width/I.height,4)}
# CD 에 인쇄된 별과 글자 테두리 (이것만 돌아감)
P=Image.new('RGBA',(600,600)); d=ImageDraw.Draw(P)
def star(x,y,r,f): d.polygon([(x+math.cos(i*math.pi/5-math.pi/2)*(r if i%2==0 else r*.46),y+math.sin(i*math.pi/5-math.pi/2)*(r if i%2==0 else r*.46)) for i in range(10)],fill=f)
import math
for i,(an,rr_,r) in enumerate(((20,200,38),(75,215,20),(120,170,26),(170,215,32),(215,190,16),(250,210,24),(300,180,34),(340,235,14))): star(300+math.cos(math.radians(an))*rr_,300+math.sin(math.radians(an))*rr_,r,(255,79,150,235) if i%2==0 else (255,255,255,235))
d.ellipse((168,168,432,432),outline=(255,79,150,160),width=5); sv(P,'cd-print',240)
v=Image.open(ST+'vinyl.webp').convert('RGBA'); w=v.width; print('vinyl',v.size,v.getbbox()); al=np.asarray(v)[...,3]
A=Image.open('bgm/arm.png'); sv(A.crop(A.getbbox()),'arm',130)
k=Image.open(ST+'cassette.webp').convert('RGBA'); print('tape',k.size,k.getbbox()); print(json.dumps(M))
