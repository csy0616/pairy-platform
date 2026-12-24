# fr2 의 각도별 그림 -> 앱에 넣을 시트. python3 pack.py
import json,cv2,numpy as np,math,re
from PIL import Image,ImageDraw,ImageFont
OUT='/home/claude/csy0616/pairy-platform/apps/web/public/keyring/'; import os; os.makedirs(OUT,exist_ok=True)
src=open('y2k.py').read(); ns=dict(Image=Image,ImageDraw=ImageDraw,np=np)
# 날개, 날개 빛, 머리, 머리 그늘, 피부, 옷, 옷 그늘, 눈, 볼, 꽃 가운데
PALS=dict(pink=((255,206,232),(255,250,255),(255,150,196),(214,96,150),(255,232,218),(150,120,255),(98,72,214),(84,28,78),(255,150,170),(255,226,110)),
 aqua=((206,240,255),(255,255,255),(130,200,250),(76,148,216),(255,234,222),(255,130,176),(214,72,124),(38,48,104),(255,150,170),(255,232,120)),
 night=((180,214,255),(255,255,255),(236,232,255),(172,164,224),(255,232,224),(255,120,196),(196,52,150),(40,24,92),(255,150,180),(255,236,130)),
 peach=((255,220,206),(255,252,248),(176,112,92),(126,72,60),(255,232,216),(92,206,180),(44,150,130),(84,34,50),(255,150,160),(255,226,110)))
A=list(range(-28,29,4)); S=.1; CX,CY=75,100; k=.86
def grade(im):      # 대비와 채도. 알파는 그대로
    a=im[...,3:]/255; f=im[...,:3].astype('f4')/255; f=f-.050*np.sin(f*2*math.pi); m=f.mean(-1,keepdims=True); f=np.clip(m+(f-m)*1.12,0,1)*255; return np.dstack([f,a*255]).astype('u1')
def load(n,t,a):
    im=np.asarray(Image.open(f'fr2/{n}_{t}{a:+05.1f}.png').convert('RGBA')).copy(); im[int(im.shape[0]*.905):]=0; return grade(im)
def pm(im): f=im.astype('f4'); f[...,:3]*=f[...,3:]/255; return f
def mid(a,b):       # 두 각도 사이를 움직임으로 이어 한 장 더
    A_,B_=pm(a),pm(b); ga,gb=[cv2.cvtColor((q[...,:3]*.8+q[...,3:]*.2).astype('u1'),cv2.COLOR_RGB2GRAY) for q in(A_,B_)]; d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f1,f2=d.calc(ga,gb,None),d.calc(gb,ga,None); h,w=ga.shape; y,x=np.mgrid[0:h,0:w].astype('f4')
    r=lambda I,f:cv2.remap(I,x-f[...,0]*.5,y-f[...,1]*.5,cv2.INTER_CUBIC); m=np.clip((r(A_,f1)+r(B_,f2))/2,0,255); al=m[...,3:]; m[...,:3]=np.where(al>1,m[...,:3]*255/np.maximum(al,1),0).clip(0,255); return m.astype('u1')
def proj(p,yaw):    # spin.py 의 카메라와 같은 투영 -> 0..1
    x,y,z=(p[0]-CX)*S*k,(CY+(90-CY)*1-p[1]+0)*S*k,p[2]*S*k; return x,y,z
def sheet(L,cols,w,q,fn):
    h=round(L[0].shape[0]*w/L[0].shape[1]); s=Image.new('RGBA',(w*cols,h*math.ceil(len(L)/cols)))
    for i,im in enumerate(L): s.paste(Image.fromarray(im).resize((w,h),Image.LANCZOS),(w*(i%cols),h*(i//cols)))
    s.save(OUT+fn,quality=q,alpha_quality=88,method=6); print(fn,s.size,os.path.getsize(OUT+fn)//1024,'KB'); return h
def glints(im,cx,cy):   # 그 각도에서 실제로 하얗게 빛나는 자리 다섯 (액정과 진주는 뺌)
    h,w=im.shape[:2]; f=im.astype('f4')/255; v=np.clip((f[...,:3].min(-1)-.86)/.14,0,1)*(f[...,3]>.9); v=cv2.GaussianBlur(v,(0,0),w*.0035); e=lambda c,u,q:c@np.array([1,u,q,u*q,u*u,q*q,u*u*q,u*q*q])
    P=np.array([(e(cx,u,q),e(cy,u,q)) for u,q in((-.12,-.12),(1.12,-.12),(1.12,1.12),(-.12,1.12))]).astype('i4'); cv2.fillPoly(v,[P],0); v[int(h*.86):]=0; v[:int(h*.17)]=0; o=[]
    for _ in range(5):
        y,x=np.unravel_index(v.argmax(),v.shape); q=float(v[y,x])
        if q<.12: break
        o.append([round(x/w,4),round(y/h,4),round(min(1,q*1.5),2)]); cv2.circle(v,(int(x),int(y)),int(w*.11),0,-1)
    return o
if __name__=='__main__':
    META={}
    for n,name,pal,lcd in(('heartc','heart','rose',(72,59)),('orb','orb','star',(72,60)),('compact','compact','pink',(72,63)),('jelly','jelly','aqua',(72,63)),('chrome','moon','night',(72,72)),('perfume','perfume','peach',(72,63))):
        M=json.load(open(f'fr2/{n}.json')); B=[load(n,'b',a) for a in A]; W=[load(n,'w',a) for a in A]; H,Wd=B[0].shape[:2]
        u=np.max([b[...,3] for b in B+W],0)>8; ys,xs=np.where(u.any(1))[0],np.where(u.any(0))[0]; hx=max(Wd/2-xs[0],xs[-1]-Wd/2)+4; x0,x1=int(Wd/2-hx),int(Wd/2+hx); y0,y1=ys[0]-4,ys[-1]+5; print(name,x0,x1,y0,y1); cut=lambda L:[q[y0:y1,x0:x1] for q in L]
        B2=[]; 
        for i,b in enumerate(B): B2.append(b); B2+= [mid(b,B[i+1])] if i<14 else []
        w=560; h=sheet(cut(B2),6,w,80,f'{name}.webp'); sheet(cut(W),4,w,80,f'{name}-wing.webp')
        c=Image.new('RGBA',(x1-x0,y1-y0)); [c.alpha_composite(Image.fromarray(q)) for q in cut([W[7],B[7]])]; c.resize((w,h),Image.LANCZOS).save(OUT+f'{name}-still.webp',quality=82,method=6)
        a=cv2.GaussianBlur(np.pad(np.asarray(c.resize((160,round(160*h/w))))[...,3],20),(0,0),4.5); Image.fromarray(np.dstack([np.full(a.shape,v,'u1') for v in(58,30,60)]+[a])).save(OUT+f'{name}-shadow.webp',quality=70)
        F=[]
        for i_,a_ in enumerate(A):
            m=M['%+05.1f'%a_]; cx,cy=[np.array(q) for q in m['uv']]; cx=cx*Wd; cx[0]-=x0; cy=cy*H; cy[0]-=y0; g=lambda v,q:round(float(v)/(q),5)
            F.append(dict(x=[g(v,x1-x0) for v in cx],y=[g(v,y1-y0) for v in cy],h=[[g(p[0]*Wd-x0,x1-x0),g((1-p[1])*H-y0,y1-y0)] for p in m['hinge']],g=glints(cut([B[i_]])[0],cx,cy)))
        META[name]=dict(w=w,h=h,lcd=lcd,f=F)
        ex=re.search(r'def fairy2.*?(?=\nPAL\[)',src,re.S).group(0); exec(ex,ns); ps=dict(re.findall(r"PAL\['(\w+)'\]=(\(\(.*?\)\));",src)); p=PALS[pal] if pal in PALS else eval(ps[pal]); META[name].update(ink='#%02x%02x%02x'%p[7],heart='#%02x%02x%02x'%p[5]); f0=ns['fairy2'](p)
        half=re.sub(r"\(14,22\),\(10,11\),\(4,5\),\(0,6\),\(1,14\),\(5,20\),\(12,24\)","(14,22),(11,12),(7,8),(4,9),(4,15),(7,20),(12,24)",ex).replace("(13,24),(6,24),(3,28),(4,32),(8,31),(13,27)","(13,24),(8,24),(5,27),(6,31),(9,30),(13,27)").replace("(12,20),(8,12),(3,8)","(12,20),(9,14),(6,11)"); exec(half,ns); f1=ns['fairy2'](p)
        blink=re.sub(r"    for x in\(12,19\):.*\n","    for x in(12,19): d.line((x,17,x+2,17),fill=ey)\n",ex); exec(blink,ns); f2=ns['fairy2'](p); s=Image.new('RGBA',(108,36)); [s.paste(q,(36*i,0)) for i,q in enumerate((f0,f1,f2))]; s.save(OUT+f'{name}-fairy.png')
    ft=ImageFont.truetype('galmuri11.ttf',12); G=[]; s=Image.new('RGBA',(110,12)); 
    for i,ch in enumerate('0123456789,'):
        L=Image.new('L',(12,16),0); ImageDraw.Draw(L).text((1,1),ch,font=ft,fill=255); L=L.point(lambda v:255 if v>110 else 0); G.append(L)
    top=min(L.getbbox()[1] for L in G[:10]); wid=[]
    for i,L in enumerate(G): b=L.getbbox(); q=L.crop((b[0],top,b[2],top+12)); s.paste(Image.new('RGBA',q.size,(255,255,255,255)),(10*i,0),q); wid.append(b[2]-b[0])
    s.save(OUT+'digits.png'); print('digit widths',wid,'height',max(L.getbbox()[3] for L in G[:10])-top)
    json.dump(META,open('/home/claude/csy0616/pairy-platform/apps/web/src/lib/keyring-frames.json','w'),separators=(',',':'))
