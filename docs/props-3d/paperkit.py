import cairo,cv2,numpy as np,math,os,sys
from PIL import Image
rs=np.random.RandomState(7); PUB='/home/claude/r/apps/web/public/'
hx=lambda c: np.array([int(c[i:i+2],16) for i in(1,3,5)],'f4')/255
B=lambda a,s,t=None: cv2.GaussianBlur(a,(0,0),s,sigmaY=t or s)
nz=lambda a:(a-a.mean())/a.std()
def rn(h,w): return rs.randn(h,w).astype('f4')
def surf(w,h): c=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); g=cairo.Context(c); return c,g
def arr(c): c.flush(); a=np.ndarray((c.get_height(),c.get_width(),4),'u1',bytes(c.get_data())).astype('f4')/255; a=a[...,[2,1,0,3]]; a[...,:3]/=np.maximum(a[...,3:],1e-4); return a
def draw(w,h,f): c,g=surf(w,h); f(g); return arr(c)
def mask(w,h,f): return draw(w,h,lambda g:(g.set_source_rgb(1,1,1),f(g),g.fill()))[...,3]
def tex(h,w,k=1):   # 종이 결
    f=nz(B(rn(h,w),2.2))*.0075+nz(B(rn(h,w),.9))*.005+nz(B(rn(h,w),5,3))*.004; return 1+(f*.5+(f-np.roll(f,(2,1),(0,1)))*1.5)*k
def over(a,b): A=b[...,3:]+a[...,3:]*(1-b[...,3:]); return np.dstack([(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(A,1e-4),A])
def solid(h,w,c): a=np.ones((h,w,4),'f4'); a[...,:3]=hx(c); return a
def cut(a,m): a=a.copy(); a[...,3]*=m; return a
def lit(a,m,w=2.5,k=.14): b=B(m,w); d=b-np.roll(b,(int(w*1.6),int(w)),(0,1)); a=a.copy(); a[...,:3]=(a[...,:3]*(1+d*k)[...,None]).clip(0,1); return a
def save(a,p,w=None,q=84):
    if w: h=int(round(w*a.shape[0]/a.shape[1])); x=a.copy(); x[...,:3]*=x[...,3:]; x=cv2.resize(x,(w,h),interpolation=cv2.INTER_AREA); x[...,:3]/=np.maximum(x[...,3:],1e-3); a=x
    im=Image.fromarray((a.clip(0,1)*255+.5).astype('u1')); im=im if a[...,3].min()<.999 else im.convert('RGB'); f=PUB+p; os.makedirs(os.path.dirname(f),exist_ok=True); im.save(f,quality=q,method=6); return os.path.getsize(f)
def trim(a,pad=4): ys,xs=np.where(a[...,3]>.03); return a[max(0,ys.min()-pad):ys.max()+pad,max(0,xs.min()-pad):xs.max()+pad]
def tear(w,h,sides,rough=1,m=26,seed=1):   # 손으로 찢은 변. sides: 글자 l t r b
    r=np.random.RandomState(seed)
    def wob(n): x=np.cumsum(r.randn(n)); x-=np.linspace(x[0],x[-1],n); x=x/(np.abs(x).max()+1e-6)*10; return x+B(r.randn(1,n).astype('f4'),1.6)[0]*5+r.randn(n)*1.0
    P=[]; n=lambda L:max(20,L//4)
    def side(a,b,nx,ny,t):
        k=n(int(math.dist(a,b))); o=wob(k)*rough if t else np.zeros(k)
        for i in range(k): u=i/k; P.append((a[0]+(b[0]-a[0])*u+nx*o[i],a[1]+(b[1]-a[1])*u+ny*o[i]))
    side((m,m),(w-m,m),0,1,'t' in sides); side((w-m,m),(w-m,h-m),1,0,'r' in sides); side((w-m,h-m),(m,h-m),0,1,'b' in sides); side((m,h-m),(m,m),1,0,'l' in sides)
    return lambda g:([g.line_to(*p) for p in P],g.close_path())
def torn(w,h,face,sides,seed=1,rough=1,core=7,k=1):   # 종이 + 찢긴 자리의 흰 속살
    out=mask(w,h,tear(w,h,sides,rough,seed=seed)); inn=out.copy()
    M=np.float32([[1,0,0],[0,1,0]]); e=cv2.erode(out,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(core*2+1,)*2)); jit=B(rn(h,w),7); e=np.clip((B(out,core*.8)+nz(jit)*.05-.72)*9,0,1)
    edge=np.zeros((h,w),'f4'); L=max(26,core*4)
    if 't' in sides: edge[:L+26]=1
    if 'b' in sides: edge[-L-26:]=1
    if 'l' in sides: edge[:,:L+26]=1
    if 'r' in sides: edge[:,-L-26:]=1
    keep=np.where(edge>0,e,out); t=tex(h,w,k)[...,None]
    base=solid(h,w,'#FFFFFF'); base[...,:3]*=(t*.985).clip(0,1.02); f=face.copy(); f[...,:3]=(f[...,:3]*t).clip(0,1); f[...,3]*=keep
    a=over(base,f); a[...,3]=out; return lit(a,out,2,.18)
