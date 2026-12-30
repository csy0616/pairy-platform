import cv2,numpy as np,os; from PIL import Image
os.chdir('/tmp/b'); D='/home/claude/r/apps/web/public/parts'; os.makedirs(D,exist_ok=True)
def rd(n): return cv2.cvtColor(cv2.imread(f'out/{n}.png',-1),cv2.COLOR_BGRA2RGBA).astype('f4')/255
def sv(a,n,w,crop=True):
    if crop: ys,xs=np.where(a[...,3]>.02); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    h=int(w*a.shape[0]/a.shape[1]); p=a.copy(); p[...,:3]*=p[...,3:]; p=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA); p[...,:3]/=np.maximum(p[...,3:],1e-3)
    Image.fromarray((p.clip(0,1)*255+.5).astype('u1')).save(f'{D}/{n}.webp',quality=88,method=6); print(n,os.path.getsize(f'{D}/{n}.webp'))
for n in('stone0','stone1','stone2','bead'): sv(rd(n),n,96)
sv(rd('fcorner'),'corner',640); sv(rd('fmid'),'mid',560)
a=rd('hib'); m=cv2.imread('out/hib_tm.png',0).astype('f4')/255; H,W=m.shape; y,x=np.mgrid[0:H,0:W]; r=np.hypot(x-W/2,y-H/2)/(W/2); L=a[...,:3].mean(-1)
hx=lambda c:np.array([int(c[i:i+2],16) for i in(1,3,5)])/255
k=np.clip(r/.85,0,1)[...,None]; base=np.where(k<.35,hx('#7a0540')+(hx('#d81f79')-hx('#7a0540'))*(k/.35),hx('#d81f79')+(hx('#ff9cc9')-hx('#d81f79'))*((k-.35)/.65))
l=np.clip(L/.9,0,1.6)[...,None]; col=base*np.minimum(l,1)**1.15; col=col+(1-col)*np.clip((l-1)*1.2,0,1); a[...,:3]=a[...,:3]*(1-m[...,None])+col*m[...,None]; sv(a,'flower',460)
