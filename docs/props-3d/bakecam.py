# cam3.py 로 만든 그림을 앱에 넣을 webp 로.  python bakecam.py <apps/web/public>   보석 자리는 화면에 CSS 로 찍어 줌
import sys, cv2, numpy as np
from PIL import Image
OUT=sys.argv[1]+'/devices/'; rd=lambda n: np.asarray(Image.open(f'out/c3_{n}.png').convert('RGBA')).astype('f4')/255
def save(a,p,q=88): Image.fromarray((a.clip(0,1)*255+.5).astype('u1')).save(OUT+p,quality=q,method=6)
def tone(a,e=1.0,k=1.42,p=.66,s=1.15): c=1-(1-a[...,:3])**e; c=np.clip(p+(c-p)*k,0,1); m=c.mean(-1,keepdims=True); o=a.copy(); o[...,:3]=np.clip(m+(c-m)*s,0,1); return o
def under(a,b,dy,k): s=cv2.GaussianBlur(np.roll(a[...,3],int(dy),0),(0,0),b)*k; T=a[...,3]+s*(1-a[...,3]); o=a.copy(); o[...,:3]*=(a[...,3]/np.maximum(T,1e-4))[...,None]; o[...,3]=T; return o
K=7.8
for n,g in(('silver',{}),('pink',{}),('black',dict(e=1.02,k=1.36)),('aqua',{}),('white',dict(e=1.42,k=1.25))):
    a=tone(rd('body-'+n),**g)[:round(174*K)]; save(a,f'cam-{n}.webp',84)
for n in('silver','pink','aqua'): save(cv2.resize(under(tone(rd('btn-'+n)),7,8,.42),(216,216),interpolation=cv2.INTER_AREA),f'btn-{n}.webp')
for n in('silver','pink','aqua','blue'):
    a=rd('shut-'+n); save(cv2.resize(under(tone(a) if n=='silver' else tone(a,1.25,1.25,.6,1.35),8,9,.45),(400,400),interpolation=cv2.INTER_AREA),f'shut-{n}.webp')
for n,g in(('silver',{}),('pink',{}),('white',dict(e=1.42,k=1.25))):
    a=under(tone(rd('gems-'+n),**g),4,5,.5); al=a[...,3]>.02; h,w=al.shape; y,x=np.mgrid[0:h,0:w]; yb=142*K
    for q,m in(('tl',(x<w/2)&(y<h*.4)),('tr',(x>=w/2)&(y<h*.4)),('bl',(x<w/2)&(y>=h*.4)&(y<yb)),('br',(x>=w/2)&(y>=h*.4)&(y<yb)),('deck',y>=yb)):
        z=al&m
        if not z.any(): continue
        ys,xs=np.where(z); t,b,l,r=ys.min(),ys.max()+1,xs.min(),xs.max()+1; o=a[t:b,l:r].copy(); o[...,3]*=m[t:b,l:r]; save(o,f'gem-{n}-{q}.webp',90)
        print(n,q,'w',round((r-l)/2,1),'h',round((b-t)/2,1),'left' if 'l' in q else 'right',round((l if 'l' in q else w-r)/2,1),'top' if q[0]=='t' else 'bottom',round((t if q[0]=='t' else 174*K-b)/2,1))
