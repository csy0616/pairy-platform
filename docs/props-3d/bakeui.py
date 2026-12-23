import cv2,numpy as np,os; from PIL import Image
W='/home/claude/r/apps/web/public/ui'; os.makedirs(W,exist_ok=True)
def rd(n): return cv2.cvtColor(cv2.imread(f'out/{n}.png',-1),cv2.COLOR_BGRA2RGBA).astype('f4')/255, cv2.imread(f'out/{n}_tm.png',0).astype('f4')/255
def shade(n,ref=None,gain=1.0):
    """색이 바뀌는 자리를 그늘(검정)과 빛(흰색)만 남긴 투명 그림으로. 밑에 어떤 색을 깔아도 됨"""
    a,m=rd(n); al=a[...,3]; L=a[...,:3].mean(2); k=(m/np.maximum(al,1e-3)).clip(0,1)
    if ref is None: ref=float(np.percentile(L[k>.95],62))
    d=((1-L/ref)*gain).clip(0,1); l=((L-ref)/(1-ref)).clip(0,1); sc=np.where(l>0,1.,0.); sa=np.maximum(d,l*.95)
    # 고정된 부분과 섞기 (알파 합성)
    oa=al*(1-k)+al*k*sa; rgb=(a[...,:3]*(al*(1-k))[...,None]+(sc*(al*k*sa))[...,None])/np.maximum(oa,1e-4)[...,None]
    return np.dstack([rgb,oa]), al*k
def sv(x,n,q=90): Image.fromarray((x.clip(0,1)*255+.5).astype('u1')).save(f'{W}/{n}.webp',quality=q,method=6,exact=False)
s,_=shade('uikey',gain=.82); sv(s,'key',92)
s,mk=shade('toggle'); sv(s,'toggle',92)
if os.path.exists('out/stepper.png'):
    s,mk=shade('stepper'); sv(s,'stepper',90); sv(np.dstack([np.zeros((*mk.shape,3)),mk]),'stepper-m',80)
for n in('hot','pale','white','blk','dot','bd','gg','st'):
    a,m=rd('rb'+n); c=np.array([236,196,206],'f4')/255; k=(m/np.maximum(a[...,3],1e-3)).clip(0,1)[...,None]; a[...,:3]*=(1-k)+k*c; sv(a,'ribbon-'+n,90)
print({f:os.path.getsize(f'{W}/{f}')//1024 for f in sorted(os.listdir(W))})
