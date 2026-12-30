# 편지 봉투의 우표: 우리 스티커 그림을 동판화처럼 선으로 새겨 찍음. python3 stamp.py
import numpy as np,cv2,os,io,math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont
R='/home/claude/csy0616/pairy-platform/apps/web/'; NM='/home/claude/csy0616/pairy-platform/node_modules/@fontsource/'
def font(p,s):
    b=io.BytesIO(); f=TTFont(NM+p); f.flavor=None; f.save(b); b.seek(0); return ImageFont.truetype(b,s)
W,H=560,680; M=46
def make(env,src,ink,wash,scale=1,dy=0,val='25'):
    rng=np.random.default_rng(5); ink=np.array(ink)/255; wash=np.array(wash)/255
    im=Image.open(R+f'public/stickers/{src}.webp').convert('RGBA'); bw,bh=W-2*M-56,H-2*M-150; k=min(bw/im.width,bh/im.height)*scale; im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS)
    L=Image.new('RGBA',(W,H)); L.paste(im,((W-im.width)//2,int((H-im.height)/2+4+dy)),im); a=np.asarray(L).astype('f4')/255; al=a[...,3]; lum=(a[...,:3]*[.3,.59,.11]).sum(-1); lum=np.where(al>0,lum,1)
    m=al>.5; lo,hi=np.percentile(lum[m],[1,99]); t=np.clip((lum-lo)/(hi-lo),0,1); g=cv2.GaussianBlur(t,(0,0),6); t=np.clip(t+(t-g)*1.1,0,1)     # 형태를 또렷하게
    y,x=np.mgrid[0:H,0:W].astype('f4'); gy=cv2.GaussianBlur(t,(0,0),9)*16      # 선이 형태를 따라 휨
    def lines(ang,p,ph=0): u=(x*math.cos(ang)+y*math.sin(ang)+gy)/p+ph; return np.abs((u%1)-.5)*2
    d=1-t; l1=lines(1.12,5.2); l2=lines(-.55,5.2); l3=lines(.35,5.2)
    I=np.clip((d*1.15-l1+.06)*5,0,1); I=np.maximum(I,np.clip((d*1.5-.72-l2)*5,0,1)); I=np.maximum(I,np.clip((d*2.2-1.5-l3)*5,0,1)); e=cv2.Canny((np.dstack([t]*3)*255).astype('u1'),70,150)/255.; e=cv2.GaussianBlur(e,(0,0),.7)*1.5; sil=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_GRADIENT,np.ones((3,3)))
    I=np.clip(np.maximum(I,np.clip(e,0,1)*.85),0,1)*al; I=np.maximum(I,cv2.GaussianBlur(sil.astype('f4'),(0,0),.8)*1.1).clip(0,1)
    # 바탕: 가는 물결 무늬
    bgl=np.abs((((y+np.sin(x/17)*4.2+np.sin(x/61+1)*5)/6.4)%1)-.5)*2; box=np.zeros((H,W),'f4'); cv2.rectangle(box,(M,M),(W-M,H-M),1,-1); inn=np.zeros((H,W),'f4'); cv2.rectangle(inn,(M+13,M+13),(W-M-13,H-M-13),1,-1)
    halo=1-cv2.GaussianBlur(cv2.dilate(m.astype('f4'),np.ones((9,9))),(0,0),2.5); I=np.maximum(I,np.clip((.27-bgl)*5,0,1)*inn*halo*.75)
    T=Image.new('L',(W*2,H*2)); q=ImageDraw.Draw(T); f1=font('cinzel-decorative/files/cinzel-decorative-latin-400-normal.woff2',58); f2=font('abril-fatface/files/abril-fatface-latin-400-normal.woff2',104)
    q.rectangle((M*2,M*2,(W-M)*2-1,(H-M)*2-1),outline=255,width=5); q.rectangle((M*2+18,M*2+18,(W-M)*2-19,(H-M)*2-19),outline=255,width=2)
    P=Image.new('L',(W*2,H*2)); pq=ImageDraw.Draw(P); pq.rectangle((M*2+26,(H-M)*2-120,(W-M)*2-27,(H-M)*2-27),fill=255); pq.ellipse((M*2+34,M*2+34,M*2+214,M*2+214),fill=255)
    s='PAIRY POST'; w=q.textlength(s,font=f1)+9*len(s); xx=W-w/2
    for c in s: q.text((xx,(H-M)*2-112),c,font=f1,fill=255); xx+=q.textlength(c,font=f1)+9
    q.text((M*2+124,M*2+120),val,font=f2,fill=255,anchor='mm'); q.line((M*2+26,(H-M)*2-124,(W-M)*2-27,(H-M)*2-124),fill=255,width=3); q.ellipse((M*2+34,M*2+34,M*2+214,M*2+214),outline=255,width=3)
    tx=np.asarray(T.resize((W,H),Image.LANCZOS)).astype('f4')/255; pl=np.asarray(P.resize((W,H),Image.LANCZOS)).astype('f4')/255; I=np.maximum(I*(1-pl),tx)
    I*=np.clip(.86+cv2.GaussianBlur(rng.normal(size=(H,W)).astype('f4'),(0,0),1.1)*.5,.5,1)           # 고르지 않은 잉크
    pap=np.ones((H,W,3),'f4')*[.985,.968,.935]; n=cv2.GaussianBlur(rng.normal(size=(H,W)).astype('f4'),(0,0),1.3)*.02+cv2.GaussianBlur(rng.normal(size=(H,W)).astype('f4'),(0,0),14)*.25; pap=pap+n[...,None]*.6
    col=pap*(1-box[...,None]*(1-wash)*.55); shift=np.roll(a,(2,-2),(0,1)); ca=shift[...,3:]*.62; col=col*(1-ca)+(col*(.45+.55*shift[...,:3])*1.12).clip(0,1)*ca       # 색판은 살짝 어긋남
    col=col*(1-I[...,None])+ink*col*I[...,None]*.95
    # 톱니
    K=3; A=Image.new('L',(W*K,H*K),255); q=ImageDraw.Draw(A); r=9.2
    def holes(L_,fn):
        n_=round(L_/25); 
        for i in range(n_+1): c=i*L_/n_; X,Y=fn(c); rr_=(r+rng.uniform(-.5,.5))*K; q.ellipse((X*K-rr_,Y*K-rr_,X*K+rr_,Y*K+rr_),fill=0)
    holes(W-12,lambda c:(6+c,5)); holes(W-12,lambda c:(6+c,H-5)); holes(H-12,lambda c:(5,6+c)); holes(H-12,lambda c:(W-5,6+c)); q.rectangle((0,0,W*K,4*K),fill=0); q.rectangle((0,(H-4)*K,W*K,H*K),fill=0); q.rectangle((0,0,4*K,H*K),fill=0); q.rectangle(((W-4)*K,0,W*K,H*K),fill=0)
    A=np.asarray(A.resize((W,H),Image.LANCZOS)).astype('f4')/255; b=cv2.GaussianBlur(A,(0,0),1.6); rim=np.clip(np.roll(b,(-1,-1),(0,1))-np.roll(b,(1,1),(0,1)),-1,1); col=col+rim[...,None]*.5; col*=(1.02-.05*(x/W)-.03*(y/H))[...,None]
    o=(np.dstack([col.clip(0,1),A])*255).astype('u1'); O=Image.fromarray(o).resize((336,408),Image.LANCZOS); O.save(R+f'public/letter/{env}/stamp.webp',quality=92,method=6); return O
S=Image.new('RGB',(1100,860),(250,225,232)); d=[('clean','pearlbow',(168,44,92),(255,214,226),.88,10),('dream','fairybutterfly',(74,58,150),(222,212,250)),('fairy','pressedflower',(26,96,78),(206,240,226)),('gyaru','chromeheart',(176,12,92),(255,190,222)),('mono','crownwings',(34,30,36),(232,230,232)),('dark','rosemirror',(128,28,48),(240,220,206))]
for i,v in enumerate(d): q=make(*v); S.paste(q,(i%3*360,i//3*420),q); print(v[0],os.path.getsize(R+f'public/letter/{v[0]}/stamp.webp')//1024)
S.save('/tmp/st.jpg',quality=90)
