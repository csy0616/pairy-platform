from lib import *
import obj as O, sys, time
def chrome(): return mat('ch',(.86,.86,.88),.07,0,metal=1)
def tcurve(P,R,m):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=6; s=c.splines.new('POLY'); s.points.add(len(P)-1)
    for q,p,r in zip(s.points,P,R): q.co=(*p,1); q.radius=r
    o=bpy.data.objects.new('c',c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); s.use_smooth=True
def bez(p,n=90):
    P=[]
    for k in range(0,len(p)-3,3):
        a,b,c,d=[Vector(q) for q in p[k:k+4]]
        for i in range(n+(k+4>=len(p))): t=i/n; P.append(a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3)
    return P
def pen(p,w,m,z=0,ends=(.12,.12)):   # 붓글씨처럼 가운데가 굵은 선
    P=bez(p); n=len(P); R=[]; 
    for i,q in enumerate(P):
        t=i/(n-1); d=(P[min(n-1,i+1)]-P[max(0,i-1)]); a=abs(math.sin(math.atan2(d.y,d.x)-.7)) if d.length else 1
        e=min(1,ends[0]+t*5,ends[1]+(1-t)*5); R.append(w*(.42+.58*a)*e)
    tcurve([(q.x,q.y,z+.12*math.sin(i/n*9)) for i,q in enumerate(P)],R,m)
def spiral(x,y,r,a0,turn,w,m,s=1):
    P=[];R=[]
    for i in range(140): t=i/139; k=r*(1-t)**1.15+.05; a=a0+s*t*turn; P.append((x+math.cos(a)*k,y+math.sin(a)*k,.1*t)); R.append(w*(.95-.5*t))
    tcurve(P,R,m); ball(P[-1][0],P[-1][1],.12,w*1.5,m,18)
def corner():  # 왼쪽 위 모서리. (−5,5) 가 바깥
    m=chrome()
    pen([(-4.4,-4.9),(-4.9,-2.5),(-3.3,-1.2),(-3.9,.9),(-4.5,2.9),(-3.0,4.4),(-.9,3.9),(1.3,3.3),(2.4,4.9),(4.9,4.4)],.17,m)
    pen([(-4.75,3.0),(-5.0,5.4),(-1.9,5.3),(-2.2,3.3),(-2.5,1.6),(-4.4,2.0),(-3.9,3.4)],.15,m,.3)
    spiral(-1.3,2.1,1.25,pi*.62,8.6,.15,m,-1); spiral(-2.0,.1,1.0,pi*.95,8.2,.14,m,1)
    pen([(-1.6,3.3),(-.2,3.2),(.8,2.2),(2.6,2.9)],.13,m,.1); pen([(-2.9,1.0),(-3.0,-.6),(-2.0,-1.3),(-2.8,-3.0)],.13,m,.1)
    pen([(.9,3.75),(1.8,2.9),(3.0,3.0),(3.9,3.7)],.11,m,.2); pen([(-3.75,-.9),(-2.9,-1.9),(-3.0,-3.1),(-3.7,-3.9)],.11,m,.2)
    O.sparkle_world(); g=O.gemmat(); 
def mid():
    m=chrome()
    for s in(-1,1):
        pen([(s*4.9,.3),(s*3.4,1.0),(s*2.4,-.9),(0,-.1)],.15,m); spiral(s*1.45,.55,.8,pi*(1.5),8,.13,m,s); pen([(s*3.6,.45),(s*2.9,-.5),(s*1.9,-.9),(s*.9,-.75)],.1,m,.2)
    ball(0,-.1,.2,.22,m)
def petal(a,m,sd):
    rd=random.Random(sd); ph=rd.random()*6
    def f(u,v):
        L=4.3; r=.25+L*v; w=2.25*math.sin(min(1,v*1.08+.05)*pi*.62)**.9*(1-.32*max(0,v-.75)/.25*abs(u*2-1)**1.6); x=(u*2-1)*w; e=v**3
        z=.95*v-.75*v*v*1.1+.24*e*math.sin(u*13+ph)+.12*e*math.sin(u*27+ph*2)-.35*abs(u*2-1)**2*v+.05*math.cos((u*2-1)*22)*(1-v)*math.sin(v*pi)+.16*math.exp(-((u-.5)/.03)**2)*(1-v)
        if v>.8: r+= .16*math.sin(u*9+ph)*(v-.8)/.2
        X,Y=rot(r,x,a); return (X,Y,z+u*.35)
    grid('pt',f,60,60,m,thick=.03)
def hib():
    m=mat('pet',(.8,.8,.8),.3,1,coat=.35,sss=.25); 
    for i in range(5): petal(pi/2+i*2*pi/5,m,i)
    y=mat('st',(.95,.86,.55),.35,0,coat=.3); P=bez([(0,0,.3),(.4,.5,1.4),(1.0,1.2,2.0),(1.9,2.1,2.3)],60); tcurve([tuple(q) for q in P],[.17-.08*i/60 for i in range(61)],y)
    rd=random.Random(3)
    for i in range(34): q=P[22+i]; ball(q.x+rd.uniform(-.34,.34),q.y+rd.uniform(-.34,.34),q.z+rd.uniform(0,.4),.1,y,14)
    pk=mat('pt2',(.8,.2,.3),.3,0,coat=.5)
    for i in range(5): a=i*1.257; ball(1.95+math.cos(a)*.2,2.15+math.sin(a)*.2,2.5,.11,pk,14)
def stone(i):
    O.sparkle_world(1.15); gem(0,0,0,.95,O.gemmat(),n=12,rz=i*.7,tilt=(.1+.22*i,.28-.2*i),table=.42,h=.7)
def bead(): O.sparkle_world(.9); m=mat('bd',(.8,.8,.8),.05,1,coat=1,metal=.55); gem(0,0,0,.95,m,n=8,rz=.3,tilt=(.3,.2),table=.6,h=.8)
def cream():   # 짤주머니 생크림: 별깍지로 감아 올린 모양
    m=mat('cr',(.9,.89,.875),.34,1,coat=.25,sss=.35); n=9
    def f(u,v):
        a=u*2*pi; t=v*3.05; rr=4.0*(1-v)**.72*(1+.055*math.sin(t*2*pi+1)); k=1+.17*math.cos(n*(a-t*1.25)); r=rr*k+.02
        return (math.cos(a)*r,math.sin(a)*r,4.6*v**.86+.3*math.sin(t*2*pi)*(1-v))
    grid('cr',f,220,170,m)
def berry():
    m=mat('be',(.8,.12,.17),.16,0,coat=1,sss=.2); sd=mat('sd',(.93,.78,.4),.3,0,coat=.4); lf=mat('lf',(.27,.5,.13),.38,0,coat=.35,sss=.1)
    prof=lambda v:3.55*math.sin(pi*min(1,v*.985+.015))**.62*(1-.34*v)*(1+.1*math.sin(v*3))
    P=lambda a,v,o=0:(math.cos(a)*(prof(v)+o),3.9-7.9*v,math.sin(a)*(prof(v)+o)*.82)
    grid('be',lambda u,v:P(u*2*pi,v,-.05*math.exp(-((math.sin(u*2*pi*9+(int(v*11)%2)*pi)**2+math.sin(v*11*pi)**2)*2))),160,120,m)
    for j in range(1,10):
        v=j/10.6
        for i in range(18):
            a=(i+(j%2)*.5)*2*pi/18
            if math.sin(a)>.05: x,y,z=P(a,v,-.02); b=ball(x,y,z,.13,sd,12); b.scale=(.62,1.15,.7) if hasattr(b,'scale') else b.scale
    for i in range(9):
        a=i*2*pi/9+.2; L=2.5+.4*math.sin(i*2.3)
        def f(u,v,a=a,L=L): w=.62*math.sin(pi*min(1,v*.93+.07))**.8; r=.1+v*L; x=(u*2-1)*w; X,Z=rot(r,x,a); return (X,4.05+.55*math.sin(v*pi*.8)-v*v*.75,Z*.75+.5)
        grid('lf',f,14,20,lf,thick=.05)
    tcurve([(0,4.0,.6),(.15,4.7,.8),(.6,5.3,1.0)],[.2,.17,.2],lf)
def clover():
    m=mat('cl',(.8,.8,.8),.3,1,coat=.5,sss=.15)
    for k in range(4):
        a=pi/4+k*pi/2
        def f(u,v,a=a):
            t=u*2*pi; hx=16*math.sin(t)**3/16*2.15; hy=(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)+17)/30*3.9; cx,cy=0,1.9
            x=cx+(hx-cx)*v; y=cy+(hy-cy)*v+.12; z=1.15*(1-v**2.6)-.42*math.exp(-(x/.16)**2)*(y>.2)*(1-v**3); X,Y=rot(x,y,a-pi/2); return (X,Y,z)
        grid('cl',f,90,36,m)
    tcurve([(.05,-.1,.4),(.5,-1.6,.2),(.2,-3.4,0),(-.7,-4.7,0)],[.26,.24,.22,.3],m)
def tubestar():
    m=mat('ts',(.82,.82,.82),.12,1,coat=1,trans=.25,ior=1.4); P=[]
    pts=[(math.cos(pi/2+i*pi/5)*(4.0 if i%2==0 else 2.35),math.sin(pi/2+i*pi/5)*(4.0 if i%2==0 else 2.35)) for i in range(10)]
    for i in range(10):  # 모서리를 둥글게
        a,b,c=[Vector((*pts[(i+d)%10],0)) for d in(-1,0,1)]; p=a.lerp(b,.5); q=b.lerp(c,.5)
        for k in range(18): t=k/18; P.append(tuple(p*(1-t)**2+b*2*t*(1-t)+q*t*t))
    c=O.curve(P,.72,m,cyc=True); c.data.bevel_resolution=12
def bubble():
    pass
def shutter():
    ch=chrome(); R=[O.rr(9.2,9.2,4.59,0),O.rr(9.2,9.2,4.59,.5),O.rr(8.7,8.7,4.34,.8),O.rr(7.1,7.1,3.54,.8),O.rr(6.7,6.7,3.34,.4)]
    O.loft(R,ch); O.slab(6.6,6.6,3.29,.1,.5,.12,mat('bs',(.8,.8,.8),.3,1,coat=.5))
    g=O.gemmat()
    for i in range(24): a=i*2*pi/24; gem(math.cos(a)*3.95,math.sin(a)*3.95,.82,.47,g,rz=i,tilt=(.16*math.sin(i*2.1),.16*math.cos(i*1.3)),n=10,table=.45,h=.7)
    H=O.heart(2.75); O.puff(H,0,.15,.55,1.35,mat('ht',(.82,.82,.82),.1,1,coat=1))
J={'shutter':(shutter,9.6,9.6,420,80,1),'cream':(cream,10.8,10.8,420,72,1),'berry':(berry,8.6,10.8,420,72,1),'clover':(clover,10.2,10.8,420,64,1),'tubestar':(tubestar,9.6,9.6,420,64,1)}
for k in(sys.argv[1:] or J):
    f,w,h,res,spp,L=J[k]; t=time.time(); reset(w,h,spp=spp,res=res); 
    if L: lights()
    else: lights(.35)
    f(); render(k); print(k,time.time()-t,flush=True)
