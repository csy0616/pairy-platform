import cv2,numpy as np,os,sys; from PIL import Image
W='../../apps/web/public'; os.makedirs(W+'/props',exist_ok=True)
P="cockade rosette bowbadge lacebadge award calc player track knob basket key gem0 gem1 gem2 bowsoft".split(); T=set("cockade rosette bowbadge lacebadge award calc player track basket key bowsoft".split())
S="cubicvine crystaldrop starcharm jellyheart snapclip clawclip lipgloss keyheart minirosette velvetbow dotbow fabricstars".split()
def rd(n): return cv2.cvtColor(cv2.imread(f'out/{n}.png',-1),cv2.COLOR_BGRA2RGBA)
tot=0
for n in P:
    a=rd(n); Image.fromarray(a).save(f'{W}/props/{n}.webp',quality=88,method=6,alpha_quality=92)
    if n in T:
        m=cv2.imread(f'out/{n}_tm.png',0).astype('f4'); al=a[...,3].astype('f4'); b=a.copy(); b[...,3]=np.clip(np.minimum(m,al),0,255).astype('u1'); b[b[...,3]<3]=0
        Image.fromarray(b).save(f'{W}/props/{n}-t.webp',quality=88,method=6,alpha_quality=92)
for n in S:
    a=rd(n); ys,xs=np.where(a[...,3]>6); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; Image.fromarray(a).save(f'{W}/stickers/{n}.webp',quality=90,method=6)
l=cv2.imread('tex/lace.png',0); z=np.zeros((*l.shape,4),'u1'); z[...,3]=l; Image.fromarray(z).save(f'{W}/textures/lace.webp',quality=80,method=6)
for d in(W+'/props',): print(sum(os.path.getsize(f'{d}/{f}') for f in os.listdir(d))//1024,'KB')
print(sum(os.path.getsize(f'{W}/stickers/{n}.webp') for n in S)//1024,'KB',os.path.getsize(W+'/textures/lace.webp')//1024)
