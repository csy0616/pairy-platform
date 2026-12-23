from lib import *
import sys; import obj as O, time
def chrome(): return mat('ch',(.84,.84,.86),.11,0,metal=1)
def U_key(): O.key(4,2,mat('pl',(.83,.82,.815),.42,1,bump='38',coat=.12))
def U_toggle():
    tr=mat('tr',(.8,.8,.8),.32,1,coat=.5); R=O.rr
    O.loft([R(5.2,2.6,1.24,.6),R(4.95,2.35,1.12,.42),R(4.85,2.25,1.07,.2),R(4.4,1.8,.85,.1),R(2.6,.1,.04,.08)],tr); O.frame(5.7,3.1,1.5,.3,0,.7,chrome(),b=.13)
def strip(k):
    def f():
        m=dict(hot=lambda:satin('h',(.80,.16,.34),0),pale=lambda:satin('p',(.86,.70,.73),0),white=lambda:satin('w',(.88,.86,.85),0),blk=lambda:satin('b',(.03,.025,.028),0),dot=lambda:cloth('dot'),bd=lambda:cloth('blackdot'),gg=lambda:cloth('gingham'),st=lambda:cloth('stripe'))[k](); tailribbon(0,6.4,0,12.6,1.9,0,m,seed=sum(map(ord,k)),wave=.2,thick=.02)
    return f
def U_step():
    """키링에 다는 만보기: 넓은 액정, 단추 셋, 볼체인과 별"""
    body=mat('body',(.8,.8,.8),.15,1,coat=1); bk=mat('bk',(.012,.011,.013),.1,0,coat=1); lcd=mat('lcd',(.60,.63,.56),.4,0); c=chrome(); wt=mat('wt',(.88,.86,.86),.22,0,coat=1); g=O.gemmat(); pm=pearlmat()
    cy=-1.35
    O.slab(17.4,8.6,2.3,0,1.3,.65,body,0,cy,crown=.14); O.frame(17.55,8.75,2.37,.12,.45,.2,c,0,cy)
    O.slab(12.3,6.5,.95,1.3,.16,.06,bk,-1.75,cy); O.slab(11.3,5.5,.4,1.38,.12,.03,lcd,-1.75,cy)
    for i,y in enumerate((1.95,0,-1.95)):
        if i==1: O.puff(O.heart(.72),6.5,cy+y,1.36,.45,mat('hh',(.80,.12,.32),.12,0,coat=1))
        else: O.slab(1.25,1.25,.61,1.3,.42,.18,wt,6.5,cy+y,crown=-.06)
    # 고리와 볼체인
    O.slab(1.5,1.1,.35,.2,.5,.15,c,-6.6,3.2)
    pr=None;run=0;k=0
    for i in range(4000):
        t=i/3999; a=t*2*pi; x=-6.6+1.0*math.sin(a)+4.6*(1-math.cos(a))*.5; y=3.5+1.75*(1-math.cos(a))*.5+.95*math.sin(a)*(1 if a<pi else 1.0)
        if pr:
            run+=math.dist(pr,(x,y))
            if run>.36:
                run=0;k+=1
                if k%9==4: gem(x,y,1.0,.23,g,rz=k,tilt=(.2,.1))
                else: ball(x,y,.95,.17,c if k%2 else pm,18)
        pr=(x,y)
R=dict(uikey=(U_key,4,2),toggle=(U_toggle,5.8,3.2),stepper=(U_step,18,12.4),**{'rb'+k:(strip(k),2.1,13.2) for k in('hot','pale','white','blk','dot','bd','gg','st')})
if __name__=='__main__':
    for k in sys.argv[1].split(','):
        f,w,h=R[k]; t=time.time(); reset(w,h,spp=int(sys.argv[3]),res=int(sys.argv[2])); lights(); f(); render(k); print('T',k,round(time.time()-t),flush=True)
