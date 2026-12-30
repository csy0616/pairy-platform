from lib import *
import sys; O=sys.modules["__main__"] if hasattr(sys.modules["__main__"],"puff") else __import__("obj")
PK=(.86,.56,.63); DP=(.78,.22,.36); BK=(.015,.013,.015); WH=(.88,.86,.86)
def chrome(): return mat('ch',(.84,.84,.86),.09,0,metal=1)
def vine():
    O.sparkle_world(); g=O.gemmat(); pg=O.gemmat((.95,.66,.76)); pm=pearlmat(); rd=random.Random(4); put=[]
    def ok(x,y,r): return all(math.dist((x,y),p[:2])>(r+p[2])*.93 for p in put)
    def st(x,y,r,m=None):
        if ok(x,y,r):
            put.append((x,y,r)); (ball(x,y,.1,r*.9,pm,20) if m=='p' else gem(x,y,0,r,m or g,rz=rd.random()*3,tilt=((rd.random()-.5)*.5,(rd.random()-.5)*.5)))
    def path(f,r0,r1,m=None):
        q=None;run=9
        for i in range(2400):
            t=i/2399; p=f(t); r=r0+(r1-r0)*t
            if q: run+=math.dist(p,q)
            if run>r*2.12: st(*p,r,m); run=0
            q=p
    main=lambda t:(-3.6+7.2*t+.2*math.sin(t*9),1.7*math.sin(t*5.1-.6)*(1-.25*t)-.1)
    path(main,.3,.18)
    def sp(t0,ang,R,turn,s,m=None,r=(.2,.11)):
        x0,y0=main(t0)
        def f(t):
            k=(1-t)**1.0*R+.16; a=ang+s*t*turn; cx=x0+math.cos(ang+pi/2*s)*0+math.cos(ang)*0; 
            ox=x0-math.cos(ang)*(R+.16); oy=y0-math.sin(ang)*(R+.16); return ox+math.cos(a)*k,oy+math.sin(a)*k
        path(f,*r,m)
    sp(.08,pi*.1,1.05,8,1,pg); sp(.27,-pi*.55,1.25,8.5,-1); sp(.47,pi*.42,1.15,8,1,pg); sp(.66,pi*1.45,.95,7.5,-1); sp(.84,-pi*.35,1.0,8,-1,pg); sp(.99,pi*.95,.75,7,1)
    for x,y,r in((-3.0,-2.6,.34),(1.2,2.75,.36),(3.75,-1.95,.3)):
        st(x,y,r); 
        for i in range(10): a=i*.628; st(x+math.cos(a)*r*1.45,y+math.sin(a)*r*1.45,.09,pg)
def drop():
    O.sparkle_world(); g=O.gemmat(); pg=O.gemmat((.95,.66,.76)); c=chrome(); y=4.9
    O.curve([(math.sin(a)*.36,y+math.cos(a)*.36,0) for a in np.linspace(0,2*pi,40)],.06,c); y-=.36
    for r,m in((.26,g),(.42,pg),(.3,g),(.62,g),(.3,pg),(.24,g),(.2,g)):
        O.curve([(0,y,0),(0,y-.18,0)],.05,c); y-=.14+r; O.frame(2*r+.16,2*r+.16,r*.98+.07,.12,-.1,.26,c,0,y); gem(0,y,.02,r,m,n=10,rz=y,tilt=(.12,.1)); y-=r+.04
    O.curve([(0,y,0),(0,y-.2,0)],.05,c); y-=.15; h=2.7
    # 물방울 크리스털
    V=[];F=[];n=12
    prof=[(0,.02,.0),(.12,.2,.1),(.45,.62,.25),(.7,.86,.3),(.88,.55,.2),(1,.02,0)]
    P=[(math.sin(a)*(.95 if math.cos(a)<0 else .95*(1-math.cos(a)*.75)),math.cos(a)) for a in np.linspace(0,2*pi,17)[:-1]]
    rings=[[(p[0]*k,y-h*.55+p[1]*h*.5*k-(1-k)*.12,z) for p in P] for k,z in((1,0),(.97,.12),(.72,.38),(.45,.5))]
    K=len(P); V=[q for R in rings for q in R]
    for j in range(3):
        for i in range(K): a,b=j*K+i,j*K+(i+1)%K; F+=[(a,a+K,b),(b,a+K,b+K)] if i%2 else [(a,a+K,b+K),(a,b+K,b)]
    F.append(tuple(3*K+i for i in range(K))[::-1]); o=mesh('dr',V,F,g,smooth=False)
def starcharm():
    c=chrome(); O.puff(O.star(3.0,.5),0,-.8,0,.95,c); O.sparkle_world(.7); gem(0,-.8,.75,.62,O.gemmat((.95,.6,.72)),n=10,tilt=(.12,.08))
    ring=lambda y,r: O.curve([(math.sin(a)*r,y+math.cos(a)*r,.1) for a in np.linspace(0,2*pi,60)],.09,c)
    ring(2.45,.32); ring(3.2,.55)
def jelly():
    m=mat('j',(1,.35,.55),.03,0,trans=1,ior=1.38,coat=1); O.puff(O.heart(3.1),0,.1,.9,1.2,m)
    im=mat('g',(1,.62,.74),.6); O.puff(O.heart(2.7),0,.1,.35,.25,im); gl=chrome()
    rd=random.Random(3)
    for i in range(60):
        x,y=(rd.random()-.5)*4.4,(rd.random()-.45)*4; 
        if abs(x)<2.1-max(0,-y)*.9 and y<1.5: gem(x,y,.75,.05+.05*rd.random(),gl,n=6,rz=rd.random()*3)
def snap():
    m=mat('sn',(.9,.52,.64),.12,0,coat=1); O.sparkle_world(.55); g=O.gemmat()
    def tri(k,off=0): 
        P=[]
        for i in range(120):
            a=i/120*2*pi; c,s=math.cos(a),math.sin(a); wide=1.35*(1-.42*(c+1)/2); P.append((c*(4.2-off),(wide-off)*math.copysign(abs(s)**.8,s)))
        return P
    A=tri(1);z=lambda p:.5*(1-(p[0]/4.3)**2)
    def ring(o,dz): return [(x,y,z((x,y))+dz) for x,y in tri(1,o)]
    V=[ring(0,0),ring(0,.1),ring(.07,.17),ring(.42,.2),ring(.5,.12),ring(.5,0)]; O.loft(V,m,cap=False)
    T=[[(x*.93-.2,y*.42,z((x,y))-.02+d) for x,y in tri(1,o)] for o,d in((0,0),(.05,.12),(.3,.16))]; O.loft(T,m)
    for sg in(1,-1):
        for i in range(9): x=-3.3+i*.76; w=1.35*(1-.42*(x/4.2+1)/2)*(1-(abs(x)/4.2)**2)**.4-.22; gem(x,sg*w,z((x,0))+.2,.19,g,rz=i,tilt=(.1,.05*i))
def claw():
    m=mat('cl',(.88,.5,.62),.1,0,coat=1); O.sparkle_world(.5); g=O.gemmat()
    f=lambda t:(4.3*math.cos(pi-t*pi)*1.0,1.25*math.sin(t*pi)+.0)
    # 등판
    def body(u,v):
        x,y=f(.03+.94*v); h=1.55*(math.sin(pi*(.06+.88*v))**.5); return (x,y+.9-h*u+.15*math.sin(u*pi),.75*math.sin(u*pi*.8+.4)+.3*math.sin(v*pi))
    grid('b',body,16,60,m,thick=.18)
    for i in range(8):
        t=.08+.84*i/7; x,y=f(t); y0=y+.95-1.5*(math.sin(pi*(.06+.88*(t-.03)/.94))**.5); L=1.25+.35*math.sin(t*pi)
        def tooth(u,v,x=x,y0=y0,L=L,t=t): 
            w=.24*(1-v**2.2*.75); return (x+math.cos(u*2*pi)*w+(t-.5)*-.5*v,y0+.15-L*v,.5-.25*v+math.sin(u*2*pi)*w*.8+.35*math.sin(v*pi))
        grid('t',tooth,16,20,m); xx,yy,zz=tooth(0,1); ball(xx-.06,yy,zz,.09,m,14)
    # 손잡이 두 개
    for sg in(-1,1): O.puff([(math.cos(a)*.85,math.sin(a)*.62*(1.15 if math.sin(a)>0 else .8)) for a in np.linspace(0,2*pi,80)[:-1]],sg*1.0,2.55,.2,.3,m)
    O.slab(1.3,.5,.2,.6,.35,.12,chrome(),0,2.02)
    for hx,s in((-2.2,.5),(0,.62),(2.2,.5)):
        yy=f((hx/4.3+1)/2)[1]*.95+.12
        for i in range(1,15): 
            a=i/15*2*pi; p=O.heart(s*1.1,a); gem(hx+p[0],yy+p[1],1.12+.1*(1-abs(hx)/4),.125,g,rz=a,tilt=(.1,.1))
def gloss():
    gl=mat('gl',(.98,.6,.7),.04,0,trans=.55,coat=1); ck=mat('ck',(.95,.62,.7),.2,0,coat=1); c=chrome(); cap=mat('cap',(.9,.88,.88),.12,0,coat=1)
    def tube(x0,x1,r,m,nm='t',e=.12):
        prof=[(x0,0)]+[(x0+e*(1-math.cos(a)),r-e+e*math.sin(a)) for a in np.linspace(0,pi/2,8)]+[(x1-e*(1-math.cos(a)),r-e+e*math.sin(a)) for a in np.linspace(pi/2,0,8)]+[(x1,0)]
        V=[];F=[];K=64
        for y,rr_ in prof:
            for i in range(K): a=i/K*2*pi; V.append((math.cos(a)*rr_,y,math.sin(a)*rr_))
        for j in range(len(prof)-1):
            for i in range(K): F.append((j*K+i,j*K+(i+1)%K,(j+1)*K+(i+1)%K,(j+1)*K+i))
        mesh(nm,V,F,m)
    tube(-4.6,.55,.95,gl,e=.25); tube(-4.3,.4,.62,ck,e=.3); tube(.5,.85,.98,c); tube(.85,4.6,.93,cap,e=.2)
    bow(0,1.0,1.0,.95,satin('b',BK,0),seed=2,tails=False)
def keyheart():
    O.key(4,4,mat('pl',(.88,.86,.855),.42,0,bump='38',coat=.12)); hot=mat('hot',(.72,.05,.2),.5)
    rows=["0110110","1001001","1000001","0100010","0010100","0001000"]
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch=='1': O.slab(.205,.205,.012,1.1,.115,.005,hot,(i-3)*.2,.6-j*.2)
def mini():
    m=dict(sat=satin('s',PK,0),bk=cloth('blackdot'),p=satin('p',(.88,.835,.81),0)); 
    for i in range(9): loopribbon(i*2*pi/9,3.6,1.9,.02*(i%3),.7,m['sat'],seed=i)
    pleats(20,.9,2.35,.8,m['bk'],H=.26,seed=2); pleats(16,.6,1.5,1.15,m['p'],H=.2,seed=3); O.sparkle_world(.5); gem(0,0,1.65,.72,O.gemmat(),n=10,tilt=(.13,.1))
    for i in range(16): a=i*2*pi/16; ball(math.cos(a)*.9,math.sin(a)*.9,1.55,.13,pearlmat(),16)
    for o in bpy.context.scene.objects:
        if o.type=='MESH': o.location.y+=1.3
    tailribbon(-.6,-.6,-.25,3.9,1.4,-.4,m['bk'],3); tailribbon(.7,-.6,.27,3.7,1.4,-.45,m['sat'],6)
def blackbow():
    v=mat('v',(.012,.01,.012),.75,0,sheen=.35,bump='60'); bow(0,2.2,0,2.7,v,seed=7,tl=2.2,ta=.22,w=.7); O.sparkle_world(.5)
    O.frame(1.0,1.0,.49,.13,1.1,.2,chrome(),0,2.2); ball(0,2.2,1.15,.36,pearlmat(),32)
def dotbow(): bow(0,.9,0,2.6,cloth('dot'),seed=14,tl=1.4,ta=.45,double=True)
def pinkstars():
    f=mat('f',(.88,.6,.67),.8,0,sheen=.8,bump='30'); w=mat('w',(.9,.88,.87),.8,0,sheen=.8,bump='30'); th=mat('th',(.95,.93,.93),.6)
    for x,y,s,m,a in((-1.35,.9,2.2,f,.2),(1.75,-1.3,1.5,w,-.25)):
        P=[rot(p[0],p[1],a) for p in O.star(s,.56)]; O.puff(P,x,y,0,.8*s/2.2,m,wr=.02*s,seed=3)
        Q=[(x+p[0]*.9,y+p[1]*.9,.36*s/2.2) for p in P]
        for i in range(0,200,5): O.curve([Q[i],Q[(i+2)%200]],.035,th)
STI=dict(cubicvine=(vine,11.4,8.6),crystaldrop=(drop,3.2,11.4),starcharm=(starcharm,6.4,8.2),jellyheart=(jelly,6.8,6.2),snapclip=(snap,9,3.4),clawclip=(claw,9.4,6.8),lipgloss=(gloss,3.4,9.6),keyheart=(keyheart,4,4),minirosette=(mini,7.8,10.2),velvetbow=(blackbow,6.8,8.8),dotbow=(dotbow,6.8,6.4),fabricstars=(pinkstars,7,6.6))
