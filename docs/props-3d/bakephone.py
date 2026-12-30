# phone.py 로 만든 그림을 앱에 넣을 webp 로.  python bakephone.py <apps/web/public>
#   {이름}.webp 기계 (화면은 비고, 유리에 비친 빛만 조금) · {이름}-t.webp 색을 입힐 자리
import sys, os, cv2, numpy as np
from PIL import Image
OUT=sys.argv[1]+'/devices/'; os.makedirs(OUT,exist_ok=True)
rd=lambda n: np.asarray(Image.open(f'out/ph_{n}.png').convert('RGBA')).astype('f4')/255
def tint(n):
    import glob; return np.asarray(Image.open(glob.glob(f'out/ph_{n}_t*.png')[0]).convert('L')).astype('f4')/255
def save(a,p,q): Image.fromarray((a.clip(0,1)*255+.5).astype('u1')).save(OUT+p,quality=q,method=6); print(p,os.path.getsize(OUT+p)//1024,'KB')
def curve(c): return np.clip((c-.5)*1.14+.485,0,1)
for n in('dica','heart','bling'):
    for t in 'tw':
        a=rd(f'{n}_{t}'); m=tint(f'{n}_{t}'); h,w=m.shape; u=min(w,h)/100; al=a[...,3]; a[...,:3]=curve(a[...,:3])
        if n=='bling':   # 큐빅도 고른 색을 따라가게: 핑크를 빼고 밝기만 남김
            c=a[...,:3]; q=np.clip((c.max(-1)-c.min(-1)-.04)/.05,0,1)*(1-m); a[...,:3]=c*(1-q[...,None])+(np.clip(c.max(-1,keepdims=True)*1.06,0,1))*q[...,None]; m=np.maximum(m,q)
        lab,k=cv2.connectedComponents((al<.5).astype('u1'))[::-1]; win=(lab==lab[h//2-int(6*u),w//2]) if lab[h//2-int(6*u),w//2] else al<0
        win=cv2.GaussianBlur(win.astype('f4'),(0,0),.8)
        s=cv2.GaussianBlur(np.roll(1-win,(int(1.6*u),int(1.0*u)),(0,1)),(0,0),1.7*u)*.62                     # 테두리가 유리에 드리운 그늘
        y,x=np.mgrid[0:h,0:w].astype('f4')/u; d=x+y*.62; W=w/u
        band=lambda c,q: np.clip((q-abs(d-c))/.8+.5,0,1); fade=np.clip(1-y/62,0,1)**1.2
        g=(band(W*.98,9)*.13+band(W*1.16,2.4)*.10)*fade                                                      # 비스듬히 비친 빛
        A=s+g*(1-s); rgb=np.where(A>0,g*(1-s)/np.maximum(A,1e-4),0)
        o=np.zeros_like(a); T=al+A*(1-al)*win; o[...,3]=T; o[...,:3]=(a[...,:3]*al[...,None]+(rgb*A*(1-al)*win)[...,None])/np.maximum(T,1e-4)[...,None]
        save(o,f'{n}-{t}.webp',88)
        q=np.zeros_like(a); q[...,:3]=1; q[...,3]=m*al; q=cv2.resize(q,(w//2,h//2),interpolation=cv2.INTER_AREA); save(q,f'{n}-{t}-t.webp',70)
hx=lambda c: np.array([int(c[i:i+2],16) for i in(1,3,5)],'f4')/255
def paint(a,m,c,g=1.0):   # 은색 그림에 색 입히기
    L=curve(a[...,:3])**g; m=m[...,None]; o=a.copy(); o[...,:3]=np.clip(L*(1-m)+L*hx(c)*m,0,1); return o
def small(a,w): return cv2.resize(a,(w,round(w*a.shape[0]/a.shape[1])),interpolation=cv2.INTER_AREA)
def under(a,blur,dy,k):   # 몸체에 떨어진 그늘
    s=cv2.GaussianBlur(np.roll(a[...,3],int(dy),0),(0,0),blur)*k; T=a[...,3]+s*(1-a[...,3]); o=a.copy(); o[...,:3]=a[...,:3]*(a[...,3]/np.maximum(T,1e-4))[...,None]; o[...,3]=T; return o
def rosy(n):   # 핑크 큐빅을 맑게
    a=rd(n); t=tint(n)[...,None]; c=curve(a[...,:3])*(1-t)+curve(a[...,:3])*hx('#ffb3cb')*t; c=1-(1-c)**1.3; g=c.mean(-1,keepdims=True); a[...,:3]=np.clip(g+(c-g)*1.12,0,1); return a
def stoned(n,c):   # 같은 큐빅을 다른 색으로: 밝기만 남기고 그늘은 진하게, 반짝임은 희게
    a=rosy(n); l=a[...,:3].max(-1,keepdims=True); l=np.clip((l-.42)/.58,0,1); k=hx(c)
    if c=='#26232a': a[...,:3]=np.clip(k*(.35+1.5*l)+np.clip(l-.7,0,1)**1.2*1.5,0,1)
    else: a[...,:3]=np.clip(k**(2.1-1.35*l)*(.62+.42*l)+np.clip(l-.8,0,1)*1.6,0,1)
    return a
for n,c in(('',None),('-aqua','#8fd9f2')):
    o=stoned('pave_t',c) if c else rosy('pave_t'); o[...,3]=1; save(o,f'pave{n}.webp',86); save(small(stoned('ring_t',c) if c else rosy('ring_t'),340),f'ring{n}.webp',88)
