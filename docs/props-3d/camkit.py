# 카메라 버튼: 몸체와 같은 재질로 찍어 낸 것. 평평한 몸체와의 밝기 차이만 남겨서 어떤 몸체 색에도 얹을 수 있음
import sys; sys.path.insert(0,'/tmp/b')
from lib import *
from PIL import Image
def rev(p,m,n=200):
    k=len(p)-1; X=[a for a,_ in p]; Z=[b for _,b in p]
    grid('r',lambda u,v:(math.cos(u*2*pi)*np.interp(v*k,range(k+1),X),math.sin(u*2*pi)*np.interp(v*k,range(k+1),X),np.interp(v*k,range(k+1),Z)),n,k*3,m)
arc=lambda x0,z0,r,a,b,n=10:[(x0+r*math.cos(a+(b-a)*i/n),z0+r*math.sin(a+(b-a)*i/n)) for i in range(n+1)]
body=lambda: mat('body',(.74,.74,.74),.36,0,coat=.25)
def key():       # 둥근 단추. r=2
    m=body(); rev([(9,0),(2.5,0)]+arc(2.42,-.14,.14,pi/2,pi,6)+[(2.27,-.5)],m); rev([(2.1,-.5)]+arc(1.86,.12,.24,0,pi/2,10)+[(1.2,.30),(.6,.26),(.001,.25)],m)
def shut():      # 셔터: 금속 고리 안에 볼록한 단추
    m=body(); rev([(12,0),(4.5,0)]+arc(4.4,-.14,.14,pi/2,pi,6)+[(4.2,-.5)],m)
    rev([(4.12,-.4)]+arc(3.86,.2,.24,0,pi,16)+[(3.6,-.4)],mat('ch',(.86,.86,.88),.12,0,metal=1))
    rev([(3.46,-.4)]+arc(3.1,.18,.34,0,pi/2,10)+[(3.1*(1-t),.52+.34*(1-(1-t)**2)) for t in np.linspace(.05,.9997,16)],m)
def dial():      # 옆면이 깎인 조절 고리
    m=body(); rev([(12,0),(4.5,0)]+arc(4.4,-.14,.14,pi/2,pi,6)+[(4.2,-.5)],m)
    P=[(4.1,-.4)]+arc(3.8,.26,.28,0,pi/2,8)+[(3.0,.54)]+arc(3.0,.36,.18,pi/2,pi,6)+[(2.75,-.3)]
    k=len(P)-1; X=[a for a,_ in P]; Z=[b for _,b in P]
    def f(u,v): r=np.interp(v*k,range(k+1),X); r-=.07*max(0,math.sin(u*2*pi*60))*(r>3.75); return(math.cos(u*2*pi)*r,math.sin(u*2*pi)*r,np.interp(v*k,range(k+1),Z))
    grid('d',f,720,k*3,m); rev([(2.62,-.4)]+arc(2.3,.02,.3,0,pi/2,10)+[(1.2,.28),(.001,.22)],m)
J={'key':(key,6.4),'shut':(shut,10.6),'dial':(dial,10.6)}
for k,(f,s) in J.items():
    reset(s,s,spp=96,res=420); lights(.8); f(); render('cam_'+k)
    a=np.asarray(Image.open(f'out/cam_{k}.png').convert('RGB')).astype('f4').mean(-1)/255
    n=a.shape[0]; y,x=np.mgrid[0:n,0:n]; r=np.hypot(x-n/2+.5,y-n/2+.5)/(n/2)
    e=r>.985; A=np.c_[x[e],y[e],np.ones(e.sum())]; c,*_=np.linalg.lstsq(A,a[e],rcond=None); ref=c[0]*x+c[1]*y+c[2]   # 몸체의 원래 밝기
    d=a<ref; al=np.where(d,1-a/ref,(a-ref)/(1-ref))*np.clip((1-r)/.04,0,1); al=np.where(al<.012,0,al)
    al=np.where(d,(1-np.exp(-al*1.5))*(.72 if k=='dial' else .45),al*.9)   # 홈이 새까맣지 않게
    o=np.zeros((n,n,4),'f4'); o[...,:3]=np.where(d,0,1)[...,None]*1; o[...,3]=al.clip(0,1)
    Image.fromarray((o*255).astype('u1')).resize((300,300),Image.LANCZOS).save(f'/home/claude/r/apps/web/public/ui/cam-{k}.webp',quality=92); print(k,ref.mean())
