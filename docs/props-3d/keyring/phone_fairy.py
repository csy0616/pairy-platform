# 기계 프레임: 디카, 하트 폰, 큐빅 폰. 화면 자리는 비어 있음. 좌표는 짧은 변 = 100, 왼쪽 위가 (0,0)
#   python phone.py <이름> <짧은 변 픽셀> <샘플 수>     이름: dica_t dica_w heart_t heart_w bling_t bling_w
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from shapely.geometry import Polygon, Point, box as sbox, LineString
from shapely.ops import unary_union
from shapely.affinity import scale as sc, translate as tr, rotate as ro
S=.1
def rr(x,y,w,h,r): return sbox(x+r,y+r,x+w-r,y+h-r).buffer(r,quad_segs=24)
def el(x,y,rx,ry=None): return sc(Point(x,y).buffer(1,quad_segs=48),rx,ry or rx,origin=(x,y))
def hrt(x,y,s):
    P=[(16*math.sin(t)**3,-(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(0,2*pi,120)[:-1]]
    return Polygon([(x+a*s/16,y+b*s/16) for a,b in P]).buffer(.05*s).buffer(-.02*s)
def smooth(P,r): return Polygon(P).buffer(-r,join_style=2).buffer(r,quad_segs=20)
def poly(g): return [g] if g.geom_type=='Polygon' else list(g.geoms)
def plate(g,z0,z1,b,m):
    """g 모양을 z0~z1 두께로. b 는 모서리를 깎는 크기"""
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=max(.0005,((z1-z0)/2-b)*S); c.bevel_depth=b*S; c.bevel_resolution=5; c.offset=-b*S
    for p in poly(g):
        for ring in [p.exterior,*p.interiors]:
            q=list(ring.simplify(.01).coords)[:-1]; s=c.splines.new('POLY'); s.points.add(len(q)-1); s.use_cyclic_u=True; s.use_smooth=False
            for a,(x,y) in zip(s.points,q): a.co=(X(x),Y(y),0,1)
    o=bpy.data.objects.new('p',c); c.materials.append(m); o.location.z=(z0+z1)/2*S; bpy.context.scene.collection.objects.link(o); return o
def dome_(g,z,h,m,edge=.6):
    """가운데가 볼록한 단추"""
    x0,y0,x1,y1=g.bounds; n=26; layers=[]
    R=min(x1-x0,y1-y0)/2
    c=g.centroid; V=[];F=[]; ring=np.array(g.exterior.segmentize(.35).coords)[:-1]; K=len(ring)
    prof=[(1,-1.2),(1,0)]+[(1-edge/R*(1-math.cos(t)),edge*math.sin(t)) for t in np.linspace(.15,pi/2,7)]
    e=prof[-1][0]; prof+=[(e*(1-t),edge+h*(1-(1-t)**2)) for t in np.linspace(.08,.98,12)]
    for k,zz in prof:
        for x,y in ring: V.append((X(c.x+(x-c.x)*k),Y(c.y+(y-c.y)*k),(z+zz)*S))
    for j in range(len(prof)-1):
        for i in range(K): a=j*K+i; b=j*K+(i+1)%K; F.append((a,a+K,b+K,b) if ring_ccw(ring) else (a,b,b+K,a+K))
    n0=len(V); V.append((X(c.x),Y(c.y),(z+edge+h)*S)); a=(len(prof)-1)*K; F+=[(a+i,n0,a+(i+1)%K) if ring_ccw(ring) else (a+i,a+(i+1)%K,n0) for i in range(K)]
    o=mesh('d',V,F,m); return o
def ring_ccw(r): return np.sum(r[:,0]*np.roll(r[:,1],-1)-np.roll(r[:,0],-1)*r[:,1])<0
def text(t,x,y,size,z,m,bold=False,ang=0):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size*S; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=.002; c.font=bpy.data.fonts.load(FONT[bold])
    o=bpy.data.objects.new('t',c); c.materials.append(m); o.location=(X(x),Y(y),z*S); o.rotation_euler.z=ang; bpy.context.scene.collection.objects.link(o)
FONT={False:'/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',True:'/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'}
def flat(g,z,m): plate(g,z-.1,z+.02,.01,m)
# ---- 재질 ----
def metal(name,v=.8,rough=.3,tint=1,grain=.0,coat=0,wave=.35):
    m=mat(name,(v,v,v*1.01),rough,tint,metal=1,coat=coat); nt=m.node_tree; b=nt.nodes['Principled BSDF']
    if grain:   # 고운 결과 느슨한 물결. 완전히 평평하면 그림처럼 보임
        tc=N(nt,'ShaderNodeTexCoord'); n1=N(nt,'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=90; n2=N(nt,'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=.22; n2.inputs['Detail'].default_value=1
        b1=N(nt,'ShaderNodeBump'); b1.inputs['Strength'].default_value=grain; b1.inputs['Distance'].default_value=.004; b2=N(nt,'ShaderNodeBump'); b2.inputs['Strength'].default_value=1; b2.inputs['Distance'].default_value=wave
        for q in(n1,n2): nt.links.new(tc.outputs['Object'],q.inputs[0])
        nt.links.new(n2.outputs[0],b2.inputs['Height']); nt.links.new(n1.outputs[0],b1.inputs['Height']); nt.links.new(b2.outputs[0],b1.inputs['Normal']); nt.links.new(b1.outputs[0],b.inputs['Normal'])
    return m
def dark(): return mat('dark',(.012,.012,.014),.22,0,coat=.6)
def stonemat(v=(.95,.93,.95),tint=.18): return mat('stone',v,.05,tint,metal=.82,coat=1)
def scene():
    s=reset(W*S,H*S,spp=SPP,res=RES if W<H else int(RES*W/H)); c=s.camera; c.data.type='PERSP'; d=34; c.location=(0,0,d); c.data.sensor_fit='HORIZONTAL' if W>H else 'VERTICAL'; c.data.angle=2*math.atan(max(W,H)*S/2/d)
    k=.62; area((-7,9,14),4,820*k); area((8,4,10),1.2,300*k,sy=12); area((-10,-6,9),1.2,240*k,sy=9); area((0,-13,9),9,120*k); area((3,14,7),1,200*k,sy=9); softbox()
def softbox():
    """카메라 뒤의 비스듬한 빛 띠. 금속에 비쳐서 밝고 어두운 흐름이 생김"""
    m=bpy.data.materials.new('sb'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=N(nt,'ShaderNodeOutputMaterial'); e=N(nt,'ShaderNodeEmission'); t=N(nt,'ShaderNodeTexCoord'); g=N(nt,'ShaderNodeSeparateXYZ'); a=N(nt,'ShaderNodeMath',operation='MULTIPLY_ADD'); a.inputs[1].default_value=.42; r_=N(nt,'ShaderNodeValToRGB')
    nt.links.new(t.outputs['Generated'],g.inputs[0]); nt.links.new(g.outputs[0],a.inputs[0]); q=N(nt,'ShaderNodeMath',operation='MULTIPLY'); q.inputs[1].default_value=.62; nt.links.new(g.outputs[1],q.inputs[0]); nt.links.new(q.outputs[0],a.inputs[2]); nt.links.new(a.outputs[0],r_.inputs[0]); nt.links.new(r_.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],o.inputs[0])
    c=r_.color_ramp; c.elements[0].position=.12; c.elements[0].color=(.30,.30,.32,1); c.elements[1].position=.95; c.elements[1].color=(1.25,1.24,1.27,1)
    for p,v in((.24,.62),(.33,.34),(.43,.95),(.50,1.1),(.56,.5),(.66,.42),(.78,1.05)): z=c.elements.new(p); z.color=(v,v*.995,v*1.02,1)
    pl=mesh('sb',[(-26,-30,38),(26,-30,38),(26,30,38),(-26,30,38)],[(0,3,2,1)],m); pl.visible_camera=pl.visible_diffuse=pl.visible_shadow=False
def stones(area_,r,m,small=.58,seed=1,z=.0,heap=0,pick=None):
    """모양을 따라 줄지어 붙이고, 남은 틈은 작은 알로"""
    rd=random.Random(seed); P=[]; cell={}
    def free(x,y,q):
        i,j=int(x//4),int(y//4)
        return all((x-a)**2+(y-b)**2>=((q+c)*.965)**2 for di in(-1,0,1) for dj in(-1,0,1) for a,b,c in cell.get((i+di,j+dj),()))
    def put(x,y,q): P.append((x,y,q)); cell.setdefault((int(x//4),int(y//4)),[]).append((x,y,q))
    d=r*1.0
    while True:
        g=area_.buffer(-d)
        if g.is_empty: break
        for p in poly(g):
            for ring in [p.exterior,*p.interiors]:
                n=max(1,int(ring.length/(2*r*1.0))); o=rd.random()
                for i in range(n):
                    q=ring.interpolate((i+o)/n,normalized=True)
                    if free(q.x,q.y,r): put(q.x,q.y,r)
        d+=r*1.86
    x0,y0,x1,y1=area_.bounds
    for q in(r,r*.82,r*.7,r*small):
        ok=area_.buffer(-q*.92); 
        if ok.is_empty: continue
        from shapely.prepared import prep
        okp=prep(ok); 
        for _ in range(int((x1-x0)*(y1-y0)*9)):
            x,y=rd.uniform(x0,x1),rd.uniform(y0,y1)
            if free(x,y,q) and okp.contains(Point(x,y)): put(x,y,q)
    M={}
    def shape(q):
        if q.name not in M: o=gem(0,0,-50,1,q,n=10,table=.5,h=.62); M[q.name]=o.data; bpy.data.objects.remove(o)
        return M[q.name]
    for x,y,q in P:
        o=bpy.data.objects.new('g',shape(pick(x,y) if pick else m)); k=q*S; o.scale=(k,k,k); o.location=(X(x),Y(y),(z+q*.15+(rd.random()*heap))*S); o.rotation_euler=(rd.gauss(0,.13+heap*.2),rd.gauss(0,.13+heap*.2),rd.random()*6); bpy.context.scene.collection.objects.link(o)
    return len(P)
def key(g,m,z=0,h=.45,gap=.7,well=None):
    """홈 안에 앉은 단추. 몸체에서 뺄 자리를 돌려줌"""
    dome_(g,z+.5,h,m); return g.buffer(gap)
# ---- 디카: 네모난 방향판, 한 덩어리 줌 막대, 옆에 새긴 세 줄 ----
def dica(tall):
    body=metal('body',.80,.33,1,.5); rim=metal('rim',.88,.16,1); btn=metal('btn',.82,.2,1,.15); ink=mat('ink',(.05,.05,.06),.5,0); blk=dark(); cut=[]
    if tall: lip,glass,win=rr(2.4,2.8,95.2,100.4,9),rr(5,5.4,90,95.2,6.5),rr(7.6,8,84.8,90,4.5); pad=(20,118.4,11.4); zoom=rr(39,108.6,30,8.4,4.2); small=[(44.5,124.4,4.4),(56,124.4,4.4)]; big=(83.5,118.4,9)
    else: lip,glass,win=rr(2.8,3.4,96.4,93.2,9),rr(5.4,6,91.2,88,6.5),rr(8,8.6,86,82.8,4.5); pad=(116,45,12); zoom=rr(102.5,66.5,27,8.4,4.2); small=[(109.5,86,4.6),(122.5,86,4.6)]; big=(116,17.5,9.6)
    def seat(g,h=.3,gap=1): cut.append(g.buffer(gap)); plate(g.buffer(gap).difference(g.buffer(.25)),-1,.55,.35,rim)
    x,y,r=pad; g=rr(x-r,y-r,2*r,2*r,r*.42); seat(g,gap=1.2); plate(g.difference(rr(x-r*.4,y-r*.4,r*.8,r*.8,r*.2).buffer(.25)),-1,.9,.6,btn); plate(rr(x-r*.4,y-r*.4,r*.8,r*.8,r*.2),-1,1.3,.5,rim)
    k=r*.7; q=r*.13
    for i in range(4): flat(ro(Polygon([(x,y-k-q),(x-q*1.25,y-k+q*.7),(x+q*1.25,y-k+q*.7)]).buffer(.18),90*i,origin=(x,y)),.94,ink)
    seat(zoom); plate(zoom,-1,1,.8,btn); zx0,zy0,zx1,zy1=zoom.bounds; cy=(zy0+zy1)/2; flat(rr((zx0+zx1)/2-.18,cy-2.2,.36,4.4,.15),1.02,ink)
    flat(rr(zx0+4.6,cy-.3,3.4,.6,.25),1.02,ink); flat(unary_union([rr(zx1-8,cy-.3,3.4,.6,.25),rr(zx1-6.6,cy-1.7,.6,3.4,.25)]),1.02,ink)
    for i,(x,y,r) in enumerate(small):
        seat(el(x,y,r)); dome_(el(x,y,r),.3,.3,btn)
        flat(Polygon([(x-1.1,y-1.6),(x+1.8,y),(x-1.1,y+1.6)]).buffer(.15) if i==0 else unary_union([rr(x-1.7,y+d,3.4,.55,.25) for d in(-1.4,-.27,.86)]),1.28,ink)
    x,y,r=big; seat(el(x,y,r),gap=1.4); plate(el(x,y,r).difference(el(x,y,r*.8)),-1,1.1,.5,rim); dome_(el(x,y,r*.8-.2),.3,-.9,btn)      # 오목한 둥근 단추
    b0=rr(.3,.3,W-.6,H-.6,5); plate(b0.difference(unary_union([lip.buffer(.35),*cut])),-3,0,.9,body); plate(sbox(0,0,W,H).difference(glass),-5,-2.4,.2,metal('back',.42,.4,1))
    plate(lip.difference(glass.buffer(.1)),-2,1.1,.8,metal('lip',.86,.24,1,.25)); plate(glass.difference(win),-3,-.3,.25,blk); plate(glass.buffer(.35).difference(glass.buffer(-.1)),-1,.55,.2,rim)
# ---- 하트 폰: 단추 하나하나가 하트 ----
def heart(tall):
    body=metal('body',.86,.27,1,.4); rim=metal('rim',.9,.12,1); btn=metal('btn',.86,.19,1,.2); blk=dark(); pk=mat('pk',(.95,.42,.64),.05,0,metal=.72,coat=1); cl=stonemat((1,.82,.9),0); cut=[]
    def HK(x,y,s,gem_=False):
        g=hrt(x,y,s); cut.append(g.buffer(.55))
        if gem_: plate(g.difference(g.buffer(-1)),-1.5,1,.45,rim); plate(g.buffer(-.8),-2,-.1,.05,rim); stones(g.buffer(-1),1.0,pk,seed=int(x*3+y),z=.15,heap=.25)
        else: plate(g,-1.5,1.1,.95,btn)
    def wheel(x,y,r):
        cut.append(el(x,y,r+.7)); plate(el(x,y,r+.6).difference(el(x,y,r-.3)),-1,.9,.4,rim); plate(el(x,y,r-.2).difference(el(x,y,r-3.2)),-3,-.2,.1,rim); n=int(2*pi*(r-1.7)/2.5)
        for i in range(n): a=i*2*pi/n; gem(X(x+(r-1.7)*math.cos(a)),Y(y+(r-1.7)*math.sin(a)),.0,1.2*S,cl,n=10,rz=a,tilt=(.1*math.sin(i*7),.1*math.cos(i*5)),table=.5)
        plate(el(x,y,r-3.3),-1,.9,.7,btn); plate(el(x,y,(r-3.3)*.42),-1,1.3,.4,rim)
    if tall:
        lip,win=rr(4.6,11.4,90.8,85.4,7),rr(7,13.8,86,80.6,5); holes=[(50+i*3.4,6.9-.09*i*i*.0) for i in range(-5,6)]
        for x,y,g in((12,106.6,1),(29.5,106.6,0),(47,106.6,1),(12,121.4,0),(29.5,121.4,1),(47,121.4,0)): HK(x,y,6.8,g)
        wheel(78,114.8,14); shell=rr(.3,.3,W-.6,H-.6,7)
    else:
        lip,win=rr(4.4,5,92,90,7),rr(6.8,7.4,87.2,85.2,5); holes=[(115+i*3.2,6.6) for i in range(-3,4)]
        for x,y,g in((106.5,60,1),(123.5,60,0),(106.5,75,0),(123.5,75,1),(106.5,90,1),(123.5,90,0)): HK(x,y-1,6.6,g)
        wheel(115,31.5,14.5); shell=rr(.3,.3,W-.6,H-.6,7)
    for x,y in holes: cut.append(el(x,y,.95)); plate(el(x,y,1.25).difference(el(x,y,.9)),-1,.25,.12,rim)
    a,b=min(p[0] for p in holes),max(p[0] for p in holes); plate(rr(a-2,4.6,b-a+4,4.4,1),-6,-1.6,.1,blk)
    plate(shell.difference(shell.buffer(-1.5)),-4,.5,.7,rim); plate(shell.buffer(-1.7).difference(unary_union([lip.buffer(.3),*cut])),-3,0,.55,body)
    plate(sbox(0,0,W,H).difference(win.buffer(1)),-6,-2.6,.2,metal('back',.3,.4,1)); plate(lip.difference(lip.buffer(-1.5)),-2,.9,.7,rim); plate(lip.buffer(-1.3).difference(win),-3,-.4,.35,blk)
# ---- 큐빅 폰: 깅엄 체크로 박은 큐빅, 쿠션 모양 화면, 글자 없는 단추 ----
def bling(tall):
    pinkp=metal('plate',.86,.3,1,.4); rim=metal('rim',.88,.16,1); btn=metal('btn',.86,.24,1,.3); blk=dark(); deep=stonemat((.86,.84,.86),1); clear=stonemat((.98,.96,.98),.06); cut=[]
    def K(g): plate(g.buffer(.75).difference(g.buffer(.1)),-1,.5,.3,rim); cut.append(g.buffer(.8)); plate(g,-1.5,1.25,1.0,btn)
    if tall: lip,win=rr(7,7,86,92,17),rr(11,11,78,84,13.5); K(rr(33,107,34,11,5.5)); K(el(17,112.5,8)); K(el(83,112.5,8)); bar=rr(20,124,60,3.4,1.7)
    else: lip,win=rr(7,4.5,86,91,17),rr(11,8.5,78,83,13.5); K(rr(107.6,33,11,34,5.5)); K(el(113.1,18,8)); K(el(113.1,82,8)); bar=rr(125.6,24,3.4,52,1.7)
    x0,y0,x1,y1=bar.bounds; cut.append(bar.buffer(.7)); plate(bar.buffer(.6).difference(bar.buffer(-.4)),-1,.5,.35,rim); plate(bar,-2,-.8,.1,blk)      # 소리 나오는 긴 틈
    shell=rr(.3,.3,W-.6,H-.6,9); keep=unary_union([lip.buffer(.3),*cut]); plate(shell.difference(keep),-3,-.25,.8,pinkp); plate(sbox(0,0,W,H).difference(win.buffer(1)),-6,-2.6,.2,metal('back',.35,.4,1))
    plate(lip.difference(win.buffer(.9)),-2,1,.9,pinkp); plate(win.buffer(1).difference(win),-3,.1,.35,blk)
    c=100/11; print('stones',stones(shell.buffer(-.15).difference(keep),1.5,None,z=-.1,pick=lambda x,y: deep if (int(x/c)+int(y/c))%2 else clear))
# ---- 촬영 화면 ----
def body(tall):   # 몸체. 옆면이 둥글게 넘어감. 위만 둥글고 아래는 화면 끝까지
    bd=metal('body',.84,.34,1,.5,wave=.09); sh=rr(.1,.1,99.8,H+30,7.2)
    plate(sh,-9,0,3.4,bd); g=rr(3.1,3.1,93.8,H+30,4.6); plate(g.difference(g.buffer(-.42)),-1,.12,.05,mat('gap',(.25,.24,.26),.5,1))
# 아래 부품들은 1 = 화면 1px
def lip(tall):    # 액정 테: 바깥 홈, 도톰한 금속, 한 단 내려간 검은 유리 테
    o=rr(1,1,98,98,17); m=metal('lip',.86,.2,.75,.12); plate(o.difference(o.buffer(-2)),-3,-1.2,.2,mat('gap',(.06,.055,.06),.5,0))
    a=rr(2.2,2.2,95.6,95.6,16); plate(a.difference(a.buffer(-6)),-5,2.6,2.3,m); c=rr(8.4,8.4,83.2,83.2,10); plate(c.difference(c.buffer(-5.4)),-9,-2.4,1.2,dark())
def slot(tall):   # 파인 홈
    o=rr(.6,.6,W-1.2,H-1.2,21.4); m=metal('s',.8,.3,1,.1); plate(o.difference(o.buffer(-2.2)),-4,.9,.8,metal('r',.88,.18,.8)); plate(o.buffer(-1),-9,-5,.4,m)
    q=o.buffer(-2); plate(q.difference(q.buffer(-.8)),-7,-.6,.3,m)
def knob(tall):
    g=rr(1,1,W-2,H-2,18); plate(g,-4,3.4,2.6,metal('k',.88,.24,1,.15)); 
def key(tall):    # 홈 안에 앉은 둥근 단추
    plate(el(30,30,27).difference(el(30,30,23.6)),-4,1.6,1.4,metal('r',.9,.14,.7)); plate(el(30,30,24),-9,-6,.2,mat('gap',(.03,.028,.03),.6,0)); 
    m=metal('k',.86,.26,1,.12); dome_(el(30,30,22.4),1.2,2.2,m,2.2)
def shut(tall):   # 셔터: 깎인 금속 고리 안의 볼록한 단추
    m=metal('r',.88,.15,0); g=el(56,56,43.6)
    teeth=unary_union([el(56,56,43)]+[ro(rr(55.1,12.4,1.8,3,.5),i*6,origin=(56,56)) for i in range(60)]); plate(teeth.difference(el(56,56,39.4)),-6,3.4,.7,m); plate(el(56,56,40).difference(el(56,56,33.6)),-6,2.4,1.8,m); plate(el(56,56,34.5),-12,-8,.2,mat('gap',(.03,.028,.03),.6,0))
    dome_(el(56,56,32.4),2.6,5.5,mat('b',(.82,.82,.82),.13,1,coat=1),3)
def puff(g,z,h,m,p=.62,sink=6,top=1):   # 바람 넣은 것처럼 부푼 모양
    ring=np.array(g.exterior.segmentize(.5).coords)[:-1]; K=len(ring); c=g.representative_point() if not g.contains(g.centroid) else g.centroid; f=ring_ccw(ring); V=[];F=[]; n=40
    prof=[(.9,-sink),(.965,-sink*.55),(.992,-sink*.22)]+[(math.cos(t),h*math.sin(t)**p) for t in np.linspace(.0,pi/2,n)]
    for k,zz in prof:
        for x,y in ring: V.append((X(c.x+(x-c.x)*k),Y(c.y+(y-c.y)*k),(z+zz)*S))
    for j in range(len(prof)-1):
        for i in range(K): a=j*K+i; b=j*K+(i+1)%K; F.append((a,a+K,b+K,b) if f else (a,b,b+K,a+K))
    return mesh('pf',V,F,m)
def blob(L):   # 점들을 지나는 매끈한 닫힌 곡선
    Q=[]; n=len(L)
    for i in range(n):
        a,b,c,d=[np.array(L[(i+k)%n],float) for k in(-1,0,1,2)]
        for t in np.linspace(0,1,24)[:-1]: Q.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return Polygon(Q).buffer(0)
def top_of(g,z,h,x,y,p=.62):   # puff 위의 높이
    c=g.centroid; d=math.hypot(x-c.x,y-c.y) or 1e-6; far=LineString([(c.x,c.y),(c.x+(x-c.x)/d*300,c.y+(y-c.y)/d*300)]).intersection(g).length; return z+h*math.sqrt(max(0,1-(d/far)**2))**p
def wire(P,r,m,n=12):   # 부드럽게 이은 금속 줄
    c=bpy.data.curves.new('w','CURVE'); c.dimensions='3D'; c.bevel_depth=r*S; c.bevel_resolution=5; c.resolution_u=n; q=c.splines.new('NURBS'); q.points.add(len(P)-1); q.use_endpoint_u=True; q.order_u=4
    for a,(x,y,z) in zip(q.points,P): a.co=(X(x),Y(y),z*S,1)
    o=bpy.data.objects.new('w',c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
def torus(x,y,z,R,r,m,rot_=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R*S,minor_radius=r*S,major_segments=64,minor_segments=20,location=(X(x),Y(y),z*S),rotation=rot_); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
# ---- 페어리 키링: 날개 네 장이 몸체인 나비. 단추는 실제 키링처럼 하나 ----
def fairy(tall):
    cx,cy=92,99; P=lambda L: [(cx+a,cy+b) for a,b in L]; mir=lambda g: sc(g,-1,1,origin=(cx,0))
    pl=mat('pl',(.95,.95,.96),.2,1,coat=1,sheen=.15); pearl=mat('pearl',(.93,.91,.94),.14,.12,coat=1,metal=.25); ch=metal('ch',.88,.1,0); blk=dark()
    up=blob(P([(10,-26),(34,-54),(64,-70),(86,-62),(91,-36),(80,-8),(48,10),(12,6)])); lo=blob(P([(10,6),(54,0),(77,12),(80,36),(66,57),(42,60),(15,44)]))
    for f in(lambda g:g,mir):
        puff(f(lo),0,15,pl); puff(f(up),3,18,pl)
        for a,b,rx,ry,an in((72,-50,7.4,5.2,-38),(80.5,-32,4.6,3.6,-70),(56.5,-59.5,4.2,3.2,-20)): puff(f(ro(el(cx+a,cy+b,rx,ry),an,origin=(cx+a,cy+b))),top_of(up,3,18,cx+a,cy+b)-1.5,3.4,pearl,.6,3)
        for a,b,r in((68.5,42,5),(56.5,50.5,3.2)): puff(f(el(cx+a,cy+b,r,r*.86)),top_of(lo,0,15,cx+a,cy+b)-1.4,3,pearl,.6,3)
    puff(el(cx,cy+34,21,27),2,16,pl); puff(rr(cx-9,cy-57,18,40,8.8),1,9,pl)
    torus(cx,cy-50.5,9.5,3.6,1.1,ch)
    # 액정
    pod=rr(cx-58,cy-39,116,74,21); g=rr(cx-52.6,cy-33.6,105.2,63.2,15.6); plate(pod.difference(g.buffer(-1)),4,25,4.6,pl); plate(g.difference(g.buffer(-1.3)),20,26,.6,ch)
    w=rr(cx-47.4,cy-28.4,94.8,52.8,10.4); plate(g.buffer(-1.2).difference(w),18,25.3,.7,blk); plate(w.buffer(1),14,22.6,.1,mat('lcd',(.60,.67,.55),.75,0))
    # 단추: 물방울 보석
    plate(el(cx,cy+46,9.2).difference(el(cx,cy+46,7.4)),12,22,1,ch); plate(el(cx,cy+46,7.6),10,19.6,.1,ch); m=mat('gm',(1,.42,.64),.04,0,metal=.72,coat=1); gem(X(cx),Y(cy+46),2.12,7.3*S,m,n=10,table=.5,h=.6)
    # 더듬이와 체인
    for q in(-1,1): wire([(cx+q*3,cy-44,8),(cx+q*6,cy-60,11),(cx+q*13,cy-76,13),(cx+q*24,cy-82,13),(cx+q*30,cy-75,13),(cx+q*25.5,cy-69,13),(cx+q*20.5,cy-72.5,13)],1.15,ch); ball(X(cx+q*20.8),Y(cy-72.6),1.32,.24,ch,24)
    torus(cx+1,cy-57.6,12,5.4,.85,ch,(.5,.35,0))
    A=[Vector(p) for p in((1,-62.5),(4,-82),(31,-93),(55,-88),(62,-79))]; pts=[]
    for i in range(400):
        t=i/399*4; k=min(3,int(t)); u=t-k; p0,p1,p2,p3=A[max(0,k-1)],A[k],A[k+1],A[min(4,k+2)]; pts.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
    last=None
    for p in pts:
        if last is None or (p-last).length>=3.35: ball(X(cx+p.x),Y(cy+p.y),1.45,.145,ch,20); last=p
    wire([(cx+a,cy+b,14.5) for a,b in((1,-62.5),(4,-84),(34,-101),(62,-88),(66,-76))],.35,ch) if 0 else None
    e=pts[-1]; plate(ro(rr(cx+e.x-2.1,cy+e.y-1,4.2,9.4,1.8),-14,origin=(cx+e.x,cy+e.y)),12.5,16.8,1.6,ch)
def pave(tall):   # 알을 줄 맞춰 박은 테. 12칸 가운데 바깥 3줄씩, 어느 쪽으로도 이어짐
    st=stonemat(); rd=random.Random(2); u=W/12; plate(sbox(-9,-9,W+9,H+9),-3,-.6,.1,metal('p',.8,.3,1))
    for i in range(12):
        for j in range(12):
            if 3<=i<9 and 3<=j<9: continue
            for dx,dy,q in((.5,.5,.47),(0,0,.2),(1,1,.2),(1,0,.2),(0,1,.2)): gem(X((i+dx)*u),Y((j+dy)*u),0,q*u*S,st,n=10,rz=rd.random()*6,tilt=(rd.gauss(0,.12),rd.gauss(0,.12)),table=.5)
def star(tall):   # 통통한 크롬 별
    P=[]; 
    for i in range(5):
        for k,(q,d) in enumerate(((46,0),(19.5,pi/5))): a=-pi/2+i*2*pi/5+d; P.append((50+math.cos(a)*q,52+math.sin(a)*q))
    g=Polygon(P).buffer(-3,join_style=1).buffer(5.5,quad_segs=20).buffer(-1.5,quad_segs=20); m=metal('s',.92,.09,0)
    ring=np.array(g.exterior.segmentize(1).coords)[:-1]; K=len(ring); V=[];F=[]; n=26; f=ring_ccw(ring)
    for j in range(n+1):
        t=j/n*pi/2; k=math.cos(t)**.55 if j<n else 0; h=17*math.sin(t)**.9
        for x,y in ring: V.append((X(50+(x-50)*k),Y(52+(y-52)*k),h*S))
    for j in range(n):
        for i in range(K): a=j*K+i; b=j*K+(i+1)%K; F.append((a,a+K,b+K,b) if f else (a,b,b+K,a+K))
    mesh('st',V,F,m)
def gemh(tall):   # 각진 하트 보석
    m=mat('g',(1,.50,.70),.04,0,metal=.8,coat=1); n=26; H0=np.array(hrt(50,52,44).exterior.coords)[:-1]; L=len(H0); R0=[H0[int((i+.0)*L/n)%L] for i in range(n)]; c=np.array([50,50]); f=ring_ccw(np.array(R0))
    V=[];F=[]
    for k,h,o in((1,0,0),(.95,6,0),(.74,14,.5),(.46,18,0)):
        for i in range(n):
            p=np.array(R0[i])*(1-o)+np.array(R0[(i+1)%n])*o; q=c+(p-c)*k; V.append((X(q[0]),Y(q[1]),h*S))
    for j in range(3):
        for i in range(n):
            a,b,d,e=j*n+i,j*n+(i+1)%n,(j+1)*n+i,(j+1)*n+(i+1)%n
            T=[(a,b,d),(b,e,d)] if j<2 else [(a,b,e),(a,e,d)]; F+=[t[::-1] if f else t for t in T]
    F.append(tuple(3*n+i for i in range(n)) if not f else tuple(3*n+i for i in range(n))[::-1])
    mesh('gh',V,F,m,smooth=False)
def ring(tall):   # 셔터 둘레
    st=stonemat(); rd=random.Random(3); plate(el(50,50,49).difference(el(50,50,39)),-2,.6,.9,metal('p',.86,.2,1))
    for i in range(30): a=i*pi/15; gem(X(50+44*math.cos(a)),Y(50+44*math.sin(a)),.12,4.4*S,st,n=10,rz=a,tilt=(rd.gauss(0,.12),rd.gauss(0,.12)),table=.5)
if __name__=='__main__':
    n=sys.argv[1]; RES=int(sys.argv[2]); SPP=int(sys.argv[3]); f,t=n.split('_'); t=t=='t'; W,H=dict(body=(100,166),pave=(100,100),ring=(100,100),star=(100,100),gemh=(100,100),lip=(100,100),slot=(100,44),knob=(100,38),key=(60,60),shut=(112,112),fairy=(184,162)).get(f,(100,400/3) if t else (400/3,100))
    X=lambda x:(x-W/2)*S; Y=lambda y:(H/2-y)*S
    scene(); {'dica':dica,'heart':heart,'bling':bling,'body':body,'pave':pave,'ring':ring,'star':star,'gemh':gemh,'lip':lip,'slot':slot,'knob':knob,'key':key,'shut':shut,'fairy':fairy}[f](t); render('ph_'+n)
