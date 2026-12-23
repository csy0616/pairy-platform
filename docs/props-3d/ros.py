from lib import *
import time
def shift(cy,cx=0):
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH' and not o.get('k'): o.location.y+=cy; o.location.x+=cx; o['k']=1
def M():
    return dict(sat=satin(),pale=satin('pale',(.88,.835,.81),0),blk=satin('blk',(.02,.017,.019),0),dot=cloth('dot'),bd=cloth('blackdot'),pin=cloth('pin'),td=cloth('tintdot'),wd=cloth('whitedot'),gg=cloth('gingham'),st=cloth('stripe'),
      lace=mat('lace',(.92,.90,.88),.7,0,alpha='lace'),lw=mat('lw',(.92,.90,.88),.7,0,alpha='lacewide'),kl=mat('kl',(.012,.01,.012),.6,0,alpha='lace'),klw=mat('klw',(.012,.01,.012),.6,0,alpha='lacewide'),btn=mat('btn',(.87,.85,.845),.25,0,coat=1),pm=pearlmat(),chr=mat('chr',(.8,.8,.82),.12,0,metal=1),
      tulle=mat('tulle',(.9,.89,.88),.6,0,tex='pin',alphamul=.55))
def A(m):  # 고리 로제트: 넓은 고리 7 + 좁은 두 겹, 꼬리 다섯
    n=8
    for i in range(n): loopribbon(i*2*pi/n+.2,4.6,2.35,.03*(i%3),.9,m['sat'],seed=i,flare=.08)
    for i in range(n): loopribbon((i+.5)*2*pi/n+.2,4.35,.95,.72,.6,m['blk'] if i%2 else m['pale'],seed=40+i)
    for i in range(n): loopribbon(i*2*pi/n+.2,3.3,1.35,1.1,.6,m['dot'] if i%2 else m['st'],seed=60+i)
    for i in range(n): loopribbon((i+.5)*2*pi/n+.2,2.75,.8,1.6,.45,m['bd'] if i%2 else m['sat'],seed=80+i)
    dome(1.8,2.35,.34,m['btn']); shift(2.8)
    y=2.8-2.6
    for a,x,L,w,z,k,c in((-.3,-1.2,7.0,1.5,-.5,'bd','v'),(.27,1.15,6.6,1.6,-.45,'sat','v'),(-.13,-.55,7.9,1.35,-.2,'sat','v'),(.13,.7,8.1,1.1,-.1,'lace',None),(.01,.1,7.4,1.5,.15,'st','v')): tailribbon(x,y,a,L,w,z,m[k],int(x*9)+30,cut=c)
def B(m):  # 주름 로제트: 겹주름 세 줄, 짧은 꼬리 셋
    pleats(30,2.6,4.7,0,m['sat'],H=.34,seed=3); pleats(28,2.1,3.75,.45,m['dot'],H=.3,seed=5); gather(30,1.5,3.1,.85,m['lw'],H=.4,seed=2,uv=(1,6)); pleats(24,1.4,2.45,1.15,m['blk'],H=.22,seed=6)
    dome(1.85,1.4,.34,m['btn']); shift(2.7)
    for a,x,L,w,z,k in((-.32,-1.1,6.6,2.0,-.5,'gg'),(.3,1.2,6.2,2.0,-.45,'sat'),(0,.05,7.4,1.9,-.2,'dot')): tailribbon(x,-.3,a,L,w,z,m[k],int(x*9)+11)
def C(m):  # 리본 로제트: 왼쪽 위 겹리본에서 진주가 늘어짐
    n=11
    for i in range(n): loopribbon(i*2*pi/n+.1,4.5,1.75,.03*(i%3),.8,m['sat'] if i%3 else m['pale'],seed=i,flare=.1)
    pleats(26,1.8,3.35,.8,m['gg'],H=.3,seed=8); gather(28,1.4,2.95,1.1,m['lw'],H=.45,seed=4,uv=(1,6))
    dome(1.8,1.5,.36,m['btn'])
    shift(2.4,.2)
    tailribbon(-1.0,-.4,-.2,6.6,1.9,-.5,m['sat'],3); tailribbon(1.4,-.3,.2,5.9,1.3,-.4,m['bd'],8); tailribbon(.45,-.4,.05,7.2,1.7,-.15,m['gg'],5); tailribbon(-1.9,-.2,-.34,5.2,1.3,-.1,m['lace'],7,cut=None)
    bow(-2.75,5.35,2.0,2.0,m['sat'],seed=9,tl=1.35,ta=.4,angle=.5,double=True)
    # 진주 늘어짐
    for (x1,x2,y1,y2,d,rr) in((-2.7,3.1,5.2,1.5,4.9,.13),(-2.7,2.7,5.1,.7,4.3,.10)):
        pr=None; run=0
        for i in range(1500):
            t=i/1499; x=x1+(x2-x1)*t; y=y1+(y2-y1)*t-d*4*t*(1-t)*.62
            if pr:
                run+=math.dist(pr,(x,y))
                if run>rr*2.08: run=0; ball(x,y,2.62-.3*abs(t-.4),rr,m['pm'],20)
            pr=(x,y)
def D(m):  # 레이스 로제트: 도트 망사와 검은 레이스 프릴, 볼체인 고리
    gather(20,1.9,4.75,0,m['klw'],H=.8,seed=1,uv=(1,5)); gather(22,1.9,4.2,.3,cloth('pin'),H=.75,seed=5,uv=(1,7)); gather(24,1.6,3.5,.8,m['lw'],H=.5,seed=9,uv=(1,6)); pleats(30,1.7,2.5,1.25,m['sat'],H=.2,seed=2)
    dome(1.95,1.45,.34,m['btn']); shift(.55)
    y=.55-3
    for a,x,L,w,z,k,c in((-.3,-1.0,3.9,1.2,-.6,'lace',None),(.32,1.2,3.9,1.2,-.6,'kl',None),(-.12,-.4,4.4,1.3,-.4,'sat','v'),(.14,.55,4.2,1.2,-.3,'dot','v')): tailribbon(x,y,a,L,w,z,m[k],int(x*9)+10,cut=c)
    # 볼체인
    for i in range(54):
        t=i/54*2*pi; ball(math.sin(t)*.95*(1-.18*math.cos(t)),6.35+math.cos(t)*1.45,1.0+.15*math.sin(t),.13,m['chr'],18)
    ball(0,4.95,1.0,.24,m['chr'])
def E(m):  # 상장: 작은 로제트 + 글 쓰는 넓은 새틴 띠
    y=6.0
    for i in range(10): loopribbon(i*2*pi/10,3.7,1.7,.02*(i%3),.7,m['sat'] if i%2 else m['bd'],seed=i,flare=.08)
    pleats(26,1.4,2.9,1.15,m['pale'],H=.28,seed=4); dome(1.55,1.55,.32,m['btn'])
    shift(y)
    tailribbon(-1.4,y-2.4,-.16,9.6,1.7,-.6,m['gg'],3); tailribbon(1.45,y-2.4,.17,9.2,1.7,-.6,m['bd'],7); tailribbon(0,y-2.4,0,12.2,2.5,-.2,m['pale'],0,wave=.08)
R=dict(cockade=(A,10,15.4),rosette=(B,10,15.4),bowbadge=(C,10,15.8),lacebadge=(D,10.4,15.8),award=(E,8.4,20))
if __name__=='__main__':
    res=int(sys.argv[2]); spp=int(sys.argv[3])
    for k in sys.argv[1].split(','):
        f,w,h=R[k]; t=time.time(); reset(w,h,spp=spp,res=res); lights(); f(M()); render(k); print('T',k,round(time.time()-t))
