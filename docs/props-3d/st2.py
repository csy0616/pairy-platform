# 문구 스티커: 클립 · 집게 · 단추 · 압정 · 카세트
import sys; sys.path.insert(0,'/tmp/b')
from lib import *
def wire(P,r,m):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; s=c.splines.new('POLY'); s.points.add(len(P)-1)
    for q,p in zip(s.points,P): q.co=(*p,1)
    o=bpy.data.objects.new('c',c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); s.use_smooth=True
def arc(cx,cy,r,a0,a1,z0=0,z1=0,n=40): return [(cx+r*math.cos(a0+(a1-a0)*i/n),cy+r*math.sin(a0+(a1-a0)*i/n),z0+(z1-z0)*i/n) for i in range(n+1)]
def ln(a,b,n=12): return [tuple(a[k]+(b[k]-a[k])*i/n for k in range(3)) for i in range(1,n)]
def join(*S):
    P=list(S[0])
    for s in S[1:]: P+=ln(P[-1],s[0])+list(s)
    return P
metal=lambda: mat('m',(.86,.86,.88),.1,0,metal=1); enam=lambda c: mat('e',c,.14,0,coat=1)
def clip(m):
    P=join([(1.05,-1.4,.0),(1.05,2.0,0)],arc(.1,2.6,.95,0,pi,0,.1),[(-.85,-2.7,.1)],arc(.25,-3.0,1.1,pi,2*pi,.1,.35),[(1.35,3.0,.35)],arc(-.05,3.5,1.4,0,pi,.35,.2),[(-1.45,-1.9,.2)]); wire(P,.15,m)
def clipheart():
    m=enam((.93,.42,.6)); H=[]
    for i in range(0,121): t=-pi+2*pi*i/120*.985+.02; H.append((1.9*math.sin(t)**3*1.02,(1.55*math.cos(t)-.6*math.cos(2*t)-.24*math.cos(3*t)-.1*math.cos(4*t))+1.1,.25*math.sin(i/120*pi)))
    P=join([(-.38,-3.9,.0),(-.38,-1.4,0)],H,[(.38,-3.4,.3)],arc(-.05,-3.6,.43,0,-pi*.9,.3,.3)); P=P[:]; wire(P,.17,m)
def bulldog():
    m=enam((.95,.6,.71)); c=metal()
    def body(u,v): x=(u-.5)*(5.2-.7*v); y=1.1-2.3*v; z=.9*math.sin(v*pi*.9+.15)+.25*math.exp(-((v-.95)*9)**2); return (x,y,z)
    grid('b',body,30,40,m,thick=.16)
    wire([( (u-.5)*5.3,1.15,.3) for u in np.linspace(0,1,20)],.26,m); wire([((u-.5)*4.4,-1.2,.55) for u in np.linspace(0,1,20)],.2,m)
    wire(join([(-1.5,1.2,.35)],arc(0,3.1,1.15,pi*1.12,-pi*.12,.45,.45,60),[(1.5,1.2,.35)]),.15,c)
def button(col,scal=0,n=4):
    m=mat('bt',col,.16,0,coat=1,sss=.12); K=160; Rr=26; V=[];F=[]
    def R(a): return 3.6*(1+scal*abs(math.cos(a*4))**1.0-scal*.5)
    prof=[(0,.42),(.3,.42),(.55,.45),(.68,.62),(.78,.95),(.88,1.0),(.95,.86),(1,.5),(.985,.1),(.9,0)]
    import bisect
    xs=[p[0] for p in prof]
    hole=[(.82*math.cos(pi/4+i*pi/2),.82*math.sin(pi/4+i*pi/2)) for i in range(n)]
    N_=300; I=np.linspace(-4.4,4.4,N_); X,Y=np.meshgrid(I,I); A=np.arctan2(Y,X); RR=3.6*(1+scal*np.abs(np.cos(A*4))-scal*.5); q=np.hypot(X,Y)/RR
    Z=np.interp(q,[0,.3,.55,.66,.76,.86,.94,.985,1],[.45,.45,.47,.6,.95,1.02,.9,.62,.3]); H=np.zeros_like(Z,bool)
    for x,y in hole: d=np.hypot(X-x,Y-y); H|=d<.36; Z=Z+.09*np.exp(-((d-.47)/.09)**2)
    import cv2; ok=(q<1)&~H; idx=np.arange(N_*N_).reshape(N_,N_); f=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1)[ok[:-1,:-1]&ok[:-1,1:]&ok[1:,1:]&ok[1:,:-1]]
    mesh('bt',np.stack([X,Y,Z],-1).reshape(-1,3).tolist(),f.tolist(),m,thick=.12)
    if scal==0:
        t=mat('th',(.95,.93,.92),.6,0,sheen=.3)
        for a,b in((0,2),(1,3)):
            for o in(-.09,.09): (x0,y0),(x1,y1)=hole[a],hole[b]; nx,ny=-(y1-y0),x1-x0; L=math.hypot(nx,ny); wire([(x0+(x1-x0)*t_+nx/L*o,y0+(y1-y0)*t_+ny/L*o,.3+.62*math.sin(t_*pi)**.35) for t_ in np.linspace(0,1,24)],.085,t)
def pin():
    m=mat('pn',(.93,.36,.56),.08,0,coat=1,sss=.1); c=metal(); d=Vector((.62,-.72,.3)).normalized()
    ax=Vector((0,0,1)); 
    def rev(prof,m):
        e1=d.cross(Vector((0,0,1))).normalized(); e2=d.cross(e1)
        grid('r',lambda u,v:(lambda s,r:tuple(d*s+e1*(math.cos(u*2*pi)*r)+e2*(math.sin(u*2*pi)*r)))(np.interp(v,np.linspace(0,1,len(prof)),[p[0] for p in prof]),np.interp(v,np.linspace(0,1,len(prof)),[p[1] for p in prof])),64,90,m)
    rev([(-3.0,.02),(-3.02,1.2),(-2.95,1.55),(-2.7,1.6),(-2.5,1.45),(-2.3,.95),(-1.2,.72),(-.2,.85),(.1,1.6),(.25,2.05),(.42,2.1),(.6,1.95),(.62,.1)],m); rev([(.5,.13),(4.4,.11),(5.0,.01)],c)
def cassette():
    b=mat('b',(.95,.62,.73),.22,0,coat=.9); w=mat('w',(.95,.94,.93),.5,0); k=mat('k',(.05,.045,.05),.12,0,coat=1); c=metal(); lb=mat('l',(.9,.32,.52),.45,0); g=mat('g',(.4,.36,.38),.4,0)
    def slab(x,y,w_,h,r,z,d,m):
        P=[]
        for cx,cy,a0 in((x+w_/2-r,y+h/2-r,0),(x-w_/2+r,y+h/2-r,pi/2),(x-w_/2+r,y-h/2+r,pi),(x+w_/2-r,y-h/2+r,1.5*pi)): P+=[(cx+r*math.cos(a0+t),cy+r*math.sin(a0+t)) for t in np.linspace(0,pi/2,9)]
        e=min(.07,d*.4); rings=[(0,0),(0,d-e),(e*.3,d-e*.3),(e,d)]; V=[];F=[];n=len(P)
        for o,zz in rings: V+=[(x+(px-x)*(1-o/(w_/2)),y+(py-y)*(1-o/(h/2)),z+zz) for px,py in P]
        for j in range(len(rings)-1): F+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
        F.append(tuple((len(rings)-1)*n+i for i in range(n))); mesh('s',V,F,m,smooth=False)
    slab(0,0,9.4,6,.35,0,.5,b); slab(0,.45,8.2,3.9,.25,.5,.05,w); slab(0,.1,8.2,1.5,.02,.55,.03,lb); slab(0,.1,5.4,1.25,.6,.56,.06,k); slab(0,-2.45,5.6,1.0,.2,.5,.16,b)
    for x in(-1.75,1.75):
        grid('rw',lambda u,v,x=x:(x+math.cos(u*2*pi)*(.36+.16*v),.1+math.sin(u*2*pi)*(.36+.16*v),.66),48,2,w)
        for i in range(6): a=i*pi/3; slab(x+.33*math.cos(a),.1+.33*math.sin(a),.12,.12,.03,.64,.05,w)
    for y in(1.95,1.55): slab(0,y,7.2,.035,.01,.55,.02,g)
    for x,y in((-4.35,2.65),(4.35,2.65),(-4.35,-2.65),(4.35,-2.65)): ball(x,y,.44,.15,c)
    for x in(-1.9,-.9,.9,1.9): ball(x,-2.6,.62,.13,k)
J={'clipsilver':(lambda:clip(metal()),4.4,10.6),'clippink':(lambda:clip(enam((.95,.5,.66))),4.4,10.6),'clipheart':(clipheart,5.2,9),'bulldog':(bulldog,6.2,9.6),'buttonpink':(lambda:button((.93,.45,.6)),8,8),'buttonyellow':(lambda:button((.98,.84,.42),.13),8.6,8.6),'pushpin':(pin,8,8),'cassette':(cassette,9.8,6.4)}
for n in sys.argv[3].split(','):
    f,w,h=J[n]; reset(w,h,spp=int(sys.argv[2]),res=int(sys.argv[1])); lights(); f(); render(n)
