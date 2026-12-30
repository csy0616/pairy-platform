# 날개 달린 하트 실링. 눌린 왁스를 높이 그림으로 만들어서 굽기
import sys; sys.path.insert(0,'/tmp/b')
from lib import *
import cairo,cv2
S=1400; L=1.3                       # 그림 한 변 = 2L
def mask(draw):
    c=cairo.ImageSurface(cairo.FORMAT_A8,S,S); g=cairo.Context(c); g.scale(S/(2*L),-S/(2*L)); g.translate(L,-L); g.set_line_cap(1); g.set_line_join(1); draw(g); c.flush()
    return np.ndarray((S,S),'u1',bytes(c.get_data()),0,(c.get_stride(),1)).copy()
def puff(m,w):                      # 가장자리에서 w 까지 둥글게 부푸는 높이
    d=cv2.distanceTransform((m>127).astype('u1'),cv2.DIST_L2,5)*(2*L/S); q=np.clip(d/w,0,1); return np.sqrt(1-(1-q)**2)
def heart(g):
    g.scale(1.18,1.18)
    g.move_to(0,-.3); g.curve_to(-.12,-.18,-.31,-.05,-.29,.12); g.curve_to(-.27,.28,-.07,.29,0,.13); g.curve_to(.07,.29,.27,.28,.29,.12); g.curve_to(.31,-.05,.12,-.18,0,-.3); g.fill()
def feather(k):
    def f(g):
        for s in(-1,1):
            g.save(); g.scale(s*1.1,1.1); a=[(.27,.09,.62,.30,.075),(.28,.0,.62,.15,.068),(.27,-.08,.56,.015,.06),(.24,-.15,.45,-.09,.05)][k]; x0,y0,x1,y1,w=a
            g.set_line_width(w*1.75); g.move_to(x0,y0); g.curve_to(x0+.12,y0+.02,x1-.12,y1-.08,x1,y1); g.stroke(); g.restore()
    return f
def beads(g):
    for i in range(44):
        a=i*2*pi/44; g.arc(.735*math.cos(a),.735*math.sin(a),.019,0,7); g.fill()
ax=np.linspace(-L,L,S); X,Y=np.meshgrid(ax,-ax); T=np.arctan2(Y,X); R=1.03+.05*np.sin(2*T+1.1)+.04*np.sin(3*T+.4)+.022*np.sin(5*T+2.2)+.012*np.sin(9*T); q=np.hypot(X,Y)
rim=np.clip((q-.8)/(R-.8),-1,1); Z=np.where(q>.8,.115+.135*np.sqrt(np.clip(1-(rim*2-1)**2,0,1))*np.clip((R-q)/.02,0,1)**.3,.115)
Z=np.where(rim>.5,.25*np.sqrt(np.clip(1-((rim-.5)*2)**2,0,1)),Z)
Z=cv2.GaussianBlur(Z.astype('f4'),(0,0),7)
E=.12*puff(mask(heart),.13)
for k in(3,2,1,0): E=np.maximum(E,(.062+.01*(3-k))*puff(mask(feather(k)),.05))
E=np.maximum(E,.045*puff(mask(beads),.019)); E=cv2.GaussianBlur(E.astype('f4'),(0,0),2.2)
Z=Z+E+.004*cv2.GaussianBlur(np.random.RandomState(3).randn(S,S).astype('f4'),(0,0),26)*26*.5
reset(2.9,2.9,spp=int(sys.argv[2]),res=int(sys.argv[1])); lights()
m=mat('wax',(.86,.86,.86),.27,0,coat=.55,sss=.12)
n=700; I=np.linspace(0,S-1,n).astype(int); z=Z[np.ix_(I,I)]; x=X[np.ix_(I,I)]; y=Y[np.ix_(I,I)]; ok=(q<R-.004)[np.ix_(I,I)]
V=np.stack([x,y,z],-1).reshape(-1,3); id=np.arange(n*n).reshape(n,n); f=np.stack([id[1:,:-1],id[1:,1:],id[:-1,1:],id[:-1,:-1]],-1)[ok[1:,:-1]&ok[1:,1:]&ok[:-1,1:]&ok[:-1,:-1]]
mesh('seal',[tuple(v) for v in V.tolist()],[tuple(v) for v in f.tolist()],m)
render('seal')
