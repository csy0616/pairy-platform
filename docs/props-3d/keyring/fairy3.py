import sys
src=open('phone_fairy.py').read().split("if __name__=='__main__':")[0]; exec(src)
_c=open('cam2.py').read(); exec(_c[_c.index("def lathe("):_c.index("ch=metal(")]); exec(_c[_c.index("def gheart("):_c.index("def deck(")])
from shapely.ops import voronoi_diagram
from shapely.geometry import MultiPoint
NAME,RES,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); W,H=150,180; X=lambda x:(x-W/2)*S; Y=lambda y:(H/2-y)*S; CX,CY=75,104
def stage(floor=(.80,.86,.95),tint=(.75,.88,1),warm=(1,.86,.88)):
    s=reset(W*S,H*S,spp=SPP,res=RES); s.render.film_transparent=False; s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - High Contrast'
    except Exception: pass
    s.view_settings.exposure=.78
    s.cycles.max_bounces=12; s.cycles.transmission_bounces=10; s.cycles.transparent_max_bounces=16; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False; s.cycles.sample_clamp_indirect=6
    c=s.camera; c.data.type='PERSP'; d=44; c.location=(1.2,-6.5,d); c.rotation_euler=(math.atan(6.5/d),math.atan(1.2/d),0); c.data.sensor_fit='VERTICAL'; c.data.angle=2*math.atan(H*S/2/d)*1.03
    c.data.dof.use_dof=True; c.data.dof.focus_distance=44; c.data.dof.aperture_fstop=1.1
    cr=[q for q in s.world.node_tree.nodes if q.type=='VALTORGB'][0].color_ramp
    for q,v in zip(cr.elements,(.10,.05,.30,2.6,1.0,.10,2.6,1.6)): q.color=(v*tint[0]**.4,v*tint[1]**.4,v*tint[2]**.4,1)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.42
    area((-9,10,15),3.4,1500,col=(1,.97,.94)); area((11,3,12),1.4,520,sy=11,col=tint); area((-12,-7,8),1.4,360,sy=9,col=warm); area((2,-15,9),7,240,col=warm); area((5,15,6),1,420,sy=10,col=tint)
    m=mat('floor',floor,.62,0,sheen=.25); nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=N(nt,'ShaderNodeTexCoord'); no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.09; no.inputs['Detail'].default_value=1; bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=1.1
    nt.links.new(tc.outputs['Object'],no.inputs[0]); nt.links.new(no.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    mesh('floor',[(-60,-60,-1.5),(60,-60,-1.5),(60,60,-1.5),(-60,60,-1.5)],[(0,1,2,3)],m,smooth=False)
def antique(name,col,dark,rough=.17,dist=.22):   # 홈은 어둡고 튀어나온 곳은 빛나는 금속
    m=mat(name,col,rough,0,metal=1); nt=m.node_tree; b=nt.nodes['Principled BSDF']; ao=N(nt,'ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=dist; ao.samples=8; r=N(nt,'ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.25; r.color_ramp.elements[0].color=(*dark,1); r.color_ramp.elements[1].position=.8; r.color_ramp.elements[1].color=(*col,1); mr=N(nt,'ShaderNodeMapRange'); mr.inputs[3].default_value=.5; mr.inputs[4].default_value=rough
    no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=7; bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.03; tc=N(nt,'ShaderNodeTexCoord'); L=nt.links; L.new(tc.outputs['Object'],no.inputs[0]); L.new(no.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    L.new(ao.outputs['AO'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); L.new(ao.outputs['AO'],mr.inputs[0]); L.new(mr.outputs[0],b.inputs['Roughness']); return m
def glassy(name,col,film=0,rough=.02,ior=1.42,trans=1):
    m=mat(name,col,rough,0,trans=trans,ior=ior,coat=.4); b=m.node_tree.nodes['Principled BSDF']
    if film: b.inputs['Thin Film Thickness'].default_value=film; b.inputs['Thin Film IOR'].default_value=1.7
    return m
def rainbow(name,c0,c1,ax='x',span=6.5,film=(230,620),ior=1.12):   # 뿌리에서 끝으로 색이 바뀌고 비눗방울처럼 어른거리는 유리
    m=glassy(name,c0,300,.01,ior); nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=N(nt,'ShaderNodeTexCoord'); sx=N(nt,'ShaderNodeSeparateXYZ'); ab=N(nt,'ShaderNodeMath',operation='ABSOLUTE'); mr=N(nt,'ShaderNodeMapRange'); mr.inputs[1].default_value=2.6; mr.inputs[2].default_value=span; r_=N(nt,'ShaderNodeValToRGB'); r_.color_ramp.elements[0].color=(*c0,1); r_.color_ramp.elements[1].color=(*c1,1)
    no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.55; no.inputs['Detail'].default_value=2; no.inputs['Distortion'].default_value=1.2; mf=N(nt,'ShaderNodeMapRange'); mf.inputs[1].default_value=.3; mf.inputs[2].default_value=.7; mf.inputs[3].default_value=film[0]; mf.inputs[4].default_value=film[1]; L=nt.links
    L.new(tc.outputs['Object'],sx.inputs[0]); L.new(sx.outputs[0 if ax=='x' else 1],ab.inputs[0]); L.new(ab.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],r_.inputs[0]); L.new(r_.outputs[0],b.inputs['Base Color']); L.new(tc.outputs['Object'],no.inputs[0]); L.new(no.outputs[0],mf.inputs[0]); L.new(mf.outputs[0],b.inputs['Thin Film Thickness']); b.inputs['Thin Film IOR'].default_value=2.1; b.inputs['Metallic'].default_value=.12; return m
def opal(name,col,film=420,metal_=.35): m=mat(name,col,.12,0,metal=metal_,coat=1); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Thin Film Thickness'].default_value=film; b.inputs['Thin Film IOR'].default_value=1.9; return m
def tube(P,R,m,cyc=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=S; c.bevel_resolution=4; s=c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=cyc; s.use_smooth=True
    for i,(q,p) in enumerate(zip(s.points,P)): q.co=(X(p[0]),Y(p[1]),p[2]*S,1); q.radius=R[i] if hasattr(R,'__len__') else R
    o=bpy.data.objects.new('t',c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
BALL={}
def bead(x,y,z,r,m):
    if m.name not in BALL:
        o=ball(0,0,-90,1,m,20); BALL[m.name]=o.data
    o=bpy.data.objects.new('b',BALL[m.name]); o.scale=(r*S,)*3; o.location=(X(x),Y(y),z*S); bpy.context.scene.collection.objects.link(o)
def row(path,r,z,m,gap=2.05,m2=None,every=0):
    n=int(path.length/(r*gap)); 
    for i in range(n): p=path.interpolate(i/n,normalized=True); big=every and i%every==0; bead(p.x,p.y,z,r*(1.35 if big else 1),(m2 or m) if big else m)
def rope(path,r,z,m,pitch=3.2):   # 꼬아 만든 줄
    n=int(path.length*6); 
    for k in(0,pi): 
        P=[]
        for i in range(n): p=path.interpolate(i/n,normalized=True); q=path.interpolate((i/n+.002)%1,normalized=True); d=math.hypot(q.x-p.x,q.y-p.y) or 1; a=i/n*path.length/pitch*2*pi+k; P.append((p.x-(q.y-p.y)/d*math.cos(a)*r*.8,p.y+(q.x-p.x)/d*math.cos(a)*r*.8,z+math.sin(a)*r*.8))
        tube(P,r,m,True)
def leaf(x,y,L,w,an,z,m,h=1.5,curl=0):   # 가운데 골이 있는 잎
    def f(u,v):
        t=v; ww=w*math.sin(pi*min(1,t*.96+.02))**.8*(1-.25*t); s=(u*2-1); px=s*ww/2+curl*t*t*L*.25; py=-L*t; zz=z+h*(1-s*s*.8)*math.sin(pi*t)**.6-.55*h*math.exp(-(s/.14)**2)*math.sin(pi*t)**.5; a,b=rot(px,py,an); return (X(x+a),Y(y+b),zz*S)
    return grid('lf',f,18,22,m)
def scroll(x,y,r,a0,dr,m,z,w=.62,turn=1.55,tail=2.2,T=lambda x,y:(x,y)):   # 끝이 말린 덩굴
    P=[];R=[]; n=70
    for i in range(n): t=i/(n-1); q=r*(1-t)**1.25+r*.10; a=a0+dr*t*turn*2*pi; P.append((*T(x+math.cos(a)*q,y+math.sin(a)*q),z+.5*math.sin(t*pi))); R.append(w*(.35+.9*math.sin(min(1,t*1.25)*pi*.62))*(1 if t<.96 else .8))
    ex,ey=x+math.cos(a0)*r*1.1,y+math.sin(a0)*r*1.1; dx,dy=math.sin(a0)*dr,-math.cos(a0)*dr
    pre=[(*T(ex+dx*tail*r*k*.5,ey+dy*tail*r*k*.5+math.cos(a0)*0),z) for k in np.linspace(1,.12,10)]; tube(pre+P,[w*.25+w*.35*i/10 for i in range(10)]+R,m); c=T(x,y); bead(*c,z+.35,w*1.55,m)
def polar(cx,cy,a): return lambda x,y:(cx+x*math.cos(a)-y*math.sin(a),cy+x*math.sin(a)+y*math.cos(a))
def flakes(area_,z0,z1,n,sz,seed=1,cols=((.75,.92,1),(1,.8,.95),(.85,1,.95),(1,1,1),(.85,.8,1))):   # 홀로그램 가루
    rd=random.Random(seed); ms=[opal('fk%d%d'%(seed,i),c,300+110*i,.9) for i,c in enumerate(cols)]; me=[]
    for m in ms: V=[(math.cos(i*pi/3)*S,math.sin(i*pi/3)*S,0) for i in range(6)]; o=mesh('fk',V,[(0,1,2,3,4,5)],m,smooth=False); me.append(o.data); bpy.data.objects.remove(o)
    x0,y0,x1,y1=area_.bounds; k=0
    from shapely.prepared import prep
    ok=prep(area_)
    while k<n:
        x,y=rd.uniform(x0,x1),rd.uniform(y0,y1)
        if not ok.contains(Point(x,y)): continue
        k+=1; o=bpy.data.objects.new('f',me[k%len(me)]); q=sz*rd.choice((.5,.7,1,1.5)); o.scale=(q,q,q); o.location=(X(x),Y(y),rd.uniform(z0,z1)*S); o.rotation_euler=(rd.gauss(0,.45),rd.gauss(0,.45),rd.random()*6); bpy.context.scene.collection.objects.link(o)
def stone(x,y,z,r,m,n=10,rz=0): o=gem(X(x),Y(y),z*S,r*S,m,n=n,rz=rz,table=.5,h=.62); return o
def lcd(shape,z,theme='aqua'):
    from PIL import Image,ImageDraw,ImageFont
    w,h=432,round(432*(shape.bounds[3]-shape.bounds[1])/(shape.bounds[2]-shape.bounds[0])); bg,ink=dict(aqua=((186,232,236),(26,52,66)),pink=((255,214,226),(92,28,56)),lilac=((224,216,252),(48,36,92)),mint=((206,242,224),(24,62,54)))[theme]; k=6; A=Image.new('RGB',(w//k,h//k),bg); d=ImageDraw.Draw(A); cx=w//k//2; cy=h//k//2
    f=ImageFont.truetype('pairy-pixel.ttf',12) if 0 else None
    B=Image.new('L',(w,h),0); g=ImageDraw.Draw(B); q=60
    while ImageFont.truetype('pairy-pixel.ttf',q).getlength('3,495')<w*.56: q+=2
    g.text((w/2,h*.60),'3,495',font=ImageFont.truetype('pairy-pixel.ttf',q),fill=255,anchor='mm')
    art=["#.......#","##.....##","###.#.###","#########",".#######.","..#####..",".###.###.",".##...##."]; p=max(5,int(w*.016)); ox,oy=w/2-4.5*p,h*.27-4*p      # 도트 날개
    for a,rw in enumerate(art):
        for b,c in enumerate(rw):
            if c=='#': g.rectangle((ox+b*p,oy+a*p,ox+b*p+p-2,oy+a*p+p-2),fill=255)
    for j in range(10): a=w*.24+j*w*.052; g.rectangle((a,h*.80,a+w*.042,h*.80+w*.03),fill=255 if j<7 else 60)
    I=Image.composite(Image.new('RGB',(w,h),ink),Image.new('RGB',(w,h),bg),B); px=I.load()
    G=np.asarray(I).astype('f4'); G[::4]*=.965; G[:,::4]*=.965; Sx=np.asarray(B.transform((w,h),Image.AFFINE,(1,0,-4,0,1,-4))).astype('f4')/255; G*=(1-.16*Sx*(np.asarray(B)<9))[...,None]; I=Image.fromarray(G.clip(0,255).astype('u1')); fn=f'fx/lcd_{NAME}.png'; I.save(fn)
    m=bpy.data.materials.new('lcd'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; i=N(nt,'ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath(fn)); nt.links.new(i.outputs[0],b.inputs['Base Color']); nt.links.new(i.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.62; b.inputs['Roughness'].default_value=.55; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.02
    x0,y0,x1,y1=shape.bounds; pts=list(shape.exterior.segmentize(1).coords)[:-1]; mesh('lcd',[(X(x),Y(y),z*S) for x,y in pts],[tuple(range(len(pts)))[::-1] if ring_ccw(np.array(pts)) else tuple(range(len(pts)))],m,uv=[((x-x0)/(x1-x0),1-(y-y0)/(y1-y0)) for x,y in pts],smooth=False)
def dwing(poly_,root,m_glass,m_wire,z,tilt=0,seed=1,cells=70,stretch=2.6,rim=.62,vein=.17,gemm=None):
    """잠자리 날개: 얇은 무지갯빛 유리와 그물 모양 금속 맥"""
    c=poly_.centroid; an=math.degrees(math.atan2(c.y-root[1],c.x-root[0])); flat_=ro(poly_,-an,origin=root); sq=sc(flat_,1/stretch,1,origin=root); rd=random.Random(seed); x0,y0,x1,y1=sq.bounds; P=[]
    while len(P)<cells:
        x,y=rd.uniform(x0,x1),rd.uniform(y0,y1)
        if sq.contains(Point(x,y)) and all((x-a)**2+(y-b)**2>((x1-x0)*(y1-y0)/cells)*.42 for a,b in P): P.append((x,y))
    dz=lambda x,y: z+tilt*math.hypot(x-root[0],y-root[1])+1.2*math.sin(math.hypot(x-root[0],y-root[1])/16)
    V=voronoi_diagram(MultiPoint(P),envelope=sq.buffer(9)); back=lambda g: ro(sc(g,stretch,1,origin=root),an,origin=root); seen=set()
    for q in V.geoms:
        g=back(q.intersection(sq)); 
        if g.is_empty or g.geom_type!='Polygon': continue
        co=list(g.exterior.coords)
        for a,b in zip(co,co[1:]):
            k=tuple(sorted(((round(a[0],1),round(a[1],1)),(round(b[0],1),round(b[1],1)))))
            if k in seen or a==b or poly_.exterior.distance(LineString([a,b]).centroid)<.35: continue
            seen.add(k); tube([(a[0],a[1],dz(*a)),((a[0]+b[0])/2,(a[1]+b[1])/2,dz((a[0]+b[0])/2,(a[1]+b[1])/2)+.05),(b[0],b[1],dz(*b))],vein,m_wire)
    E=[p for p in list(poly_.exterior.segmentize(1.0).coords)[:-1]]; tube([(x,y,dz(x,y)) for x,y in E],rim,m_wire,True)
    for t in(.18,-.05,-.3):   # 굵은 맥
        far=ro(LineString([root,(root[0]+300,root[1])]),an+t*38,origin=root).intersection(poly_)
        if far.is_empty: continue
        Q=[far.interpolate(k/24,normalized=True) for k in range(25)] if far.geom_type=='LineString' else []
        if Q: tube([(q.x,q.y+math.sin(k/24*pi)*t*5,dz(q.x,q.y)+.1) for k,q in enumerate(Q)],[.55-.4*k/24 for k in range(25)],m_wire)
    import mathutils
    I=[p for p in list(poly_.buffer(-.4).exterior.segmentize(1.0).coords)[:-1]]   # 꺾인 빛이 테두리 철사 밑에 숨게
    tri=mathutils.geometry.delaunay_2d_cdt([mathutils.Vector(p) for p in E]+[mathutils.Vector(p) for p in I]+[mathutils.Vector((x,y)) for x in np.arange(*[poly_.bounds[0],poly_.bounds[2]],2.2) for y in np.arange(poly_.bounds[1],poly_.bounds[3],2.2) if poly_.buffer(-1.6).contains(Point(x,y))],[(i,(i+1)%len(E)) for i in range(len(E))]+[(len(E)+i,len(E)+(i+1)%len(I)) for i in range(len(I))],[],1,1e-5)
    mesh('wg',[(X(v.x),Y(v.y),dz(v.x,v.y)*S) for v in tri[0]],[tuple(f) for f in tri[2]],m_glass,thick=.035)
def chain(P,r,m,z,step=2.35):
    A=[Vector(p) for p in P]; pts=[]; n=len(A)-1
    for i in range(700):
        t=i/699*n; k=min(n-1,int(t)); u=t-k; p0,p1,p2,p3=A[max(0,k-1)],A[k],A[k+1],A[min(n,k+2)]; pts.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
    last=None
    for p in pts:
        if last is None or (p-last).length>=r*step: bead(p.x,p.y,z,r,m); last=p
    tube([(p.x,p.y,z) for p in pts[::6]],r*.28,m)
def cusp(R,r,n,k=8): return Polygon([(CX+math.cos(a)*(R+r*abs(math.sin(a*n/2))**.7),CY+math.sin(a)*(R+r*abs(math.sin(a*n/2))**.7)) for a in np.linspace(0,2*pi,n*k*4,endpoint=False)])
# ------------------------------------------------------------ 1. 잠자리 날개 로켓
def dragonfly():
    stage((.52,.71,.95),(.72,.88,1),(.98,.84,.95)); sv=antique('sv',(.93,.94,.97),(.10,.13,.20)); gl=rainbow('wg',(.62,.90,1),(1,.72,.90)); aq=glassy('aq',(.45,.80,.95)); pe=opal('pe',(.95,.95,.98),330,.15)
    for f in(lambda q:q,lambda q:sc(q,-1,1,origin=(CX,0))):
        r0=(CX,CY-8); k=1 if f(Point(CX+1,0)).x>CX else -1
        dwing(f(blob([(CX+14,CY-24),(CX+34,CY-50),(CX+56,CY-61),(CX+69,CY-55),(CX+67,CY-39),(CX+48,CY-22),(CX+24,CY-10)])),(CX+k*10,CY-12),gl,sv,2.4,.05,3,84)
        dwing(f(blob([(CX+20,CY+4),(CX+44,CY+4),(CX+61,CY+16),(CX+63,CY+30),(CX+52,CY+37),(CX+34,CY+28),(CX+18,CY+16)])),(CX+k*10,CY+6),gl,sv,1.2,.03,8,62)
    body=el(CX,CY,31.5,36); ring_=lambda b: el(CX,CY,31.5+b,36+b)
    plate(ring_(1.5),-1,7,2.4,sv); plate(ring_(-3).difference(ring_(-5)),6,8.4,.5,sv); row(ring_(.4).exterior,.78,7.4,sv,2.05,pe,8); rope(ring_(-4).exterior,.42,8.7,sv)
    # 파란 에나멜 위의 은 덩굴
    plate(ring_(-3.6),6.4,7.25,.1,mat('en',(.05,.36,.72),.08,0,metal=.5,coat=1)); flakes(ring_(-5).difference(rr(CX-20,CY-17,40,34,8)),7.35,7.9,900,.34,2)
    for sx,sy in((1,1),(-1,1),(1,-1),(-1,-1)):
        T=lambda x,y:(CX+sx*x,CY+sy*y)
        scroll(8.6,24.6,4.0,pi*.05,-1,sv,8.6,.62,1.5,2.0,T); scroll(16.8,20.6,2.7,pi*.9,1,sv,8.5,.5,1.4,1.6,T); scroll(23.4,9.4,2.5,pi*.5,-1,sv,8.5,.48,1.4,1.8,T); bead(*T(12.6,28.2),8.7,.62,sv); bead(*T(20.4,16.2),8.7,.55,sv); bead(*T(25.4,3.6),8.7,.5,sv)
        for a,b,L,an in((13,22.4,4.2,.7),(20.6,13.4,3.6,1.5)): leaf(*T(a,b),L,1.7,(pi-an*sx if sy>0 else an*sx),8.1,sv,1)
    for i in range(36):   # 테두리에 새긴 별과 구슬
        a=i*pi/18+.05; x,y=CX+math.cos(a)*29.8,CY+math.sin(a)*34.2; puff(starp_(x,y,1.0,a),6.7,.6,sv,.8,.3) if i%2 else bead(x,y,7.1,.42,sv)
    w=rr(CX-17,CY-14.5,34,29,6); plate(w.buffer(3.4).difference(w),6.8,10.6,1.2,sv); row(w.buffer(2.1).exterior,.46,10.7,sv); lcd(w.buffer(.2),8.6,'aqua'); plate(w.buffer(.1),9.3,10,.25,glassy('gz',(1,1,1),0,.0,1.2))
    # 물방울 단추, 위 장식
    gheart(CX,CY+25.6,3.5,(.55,.85,1)); [bead(CX+math.cos(a)*5,CY+25.8+math.sin(a)*4.8,8.8,.42,sv) for a in np.linspace(0,2*pi,18,endpoint=False)]
    for q in(-1,1): leaf(CX+q*2,CY-34,11,4.4,q*.62,8,sv,2.2,q*.5); leaf(CX+q*1,CY-34.6,8,3.4,q*.2,9,sv,2)
    stone(CX,CY-35.4,11,3.1,mat('dg',(.60,.86,1),.02,0,metal=.55,coat=1),12); row(el(CX,CY-35.4,3.9).exterior,.4,10.6,sv)
    torus(CX,CY-42.6,8.6,3.4,.8,sv,(.25,.1,0)); torus(CX,CY-47.6,9.4,2.8,.62,sv,(1.1,.4,0)); chain([(CX,CY-50.2),(CX-9,CY-65),(CX-3,CY-86),(CX+16,CY-88),(CX+18,CY-69),(CX+2,CY-50.2)],.98,sv,6)
    torus(CX,CY+38.6,6,1.9,.5,sv,(.3,0,0)); o=gem(X(CX),Y(CY+46.4),.55,3.4*S,mat('dr',(.72,.92,1),.02,0,metal=.5,coat=1),n=8,table=.45); o.scale=(.72,1.35,1); bead(CX,CY+41.2,6,.8,sv)
def rosewatch():
    stage((.98,.70,.74),(1,.86,.92),(1,.86,.74)); gd=antique('rg',(1,.70,.56),(.24,.07,.05),.16); pe=opal('pe',(.99,.93,.93),320,.12); pk=mat('pk',(1,.28,.48),.02,0,metal=.55,coat=1); lp=mat('lp',(1,.72,.80),.02,0,metal=.5,coat=1)
    for lay,(n,off,R0,R1,wd,z,c0,c1) in enumerate(((8,pi/8,27,58,27,0,(1,.50,.66),(1,.80,.72)),(8,0,25,50,24,3.4,(1,.66,.78),(1,.90,.90)))):
        gl=rainbow('pg%d'%lay,c0,c1,film=(280,560),ior=1.2)
        for i in range(n):
            a=off+i*2*pi/n; T=polar(CX,CY,a+pi/2); P=[(-wd*.18,-R0),(-wd*.42,-R0-(R1-R0)*.42),(-wd*.46,-R0-(R1-R0)*.78),(-wd*.24,-R1+.4),(0,-R1+2.6),(wd*.24,-R1+.4),(wd*.46,-R0-(R1-R0)*.78),(wd*.42,-R0-(R1-R0)*.42),(wd*.18,-R0)]
            g=blob([T(*p) for p in P]); puff(g,z,3.4,gl,.6,1.4); E=list(g.exterior.segmentize(.8).coords)[:-1]; tube([(x,y,z+.5) for x,y in E],.52,gd,True); row(g.buffer(-1.5).exterior,.22,z+2.3,gd,3.2)
            for k,(b,l) in enumerate(((-.34,.70),(-.17,.88),(0,.92),(.17,.88),(.34,.70))):
                Q=[T(math.sin(b)*t*(R1-R0)*l*1.05,-R0-(R1-R0)*l*t) for t in np.linspace(.05,1,14)]; tube([(x,y,z+3.3*math.sin(min(1,t*.8+.2)*pi*.62)+.3) for (x,y),t in zip(Q,np.linspace(0,1,14))],[.34*(1-t*.75) for t in np.linspace(0,1,14)],gd); bead(*Q[-1],z+2.6,.34,gd)
            if lay==0: x,y=T(0,-R1+7); stone(x,y,z+3.9,1.7,pk if i%2 else lp,10,a); row(el(x,y,2.1).exterior,.24,z+3.7,gd,2.1)
    R=lambda q: el(CX,CY,q); lathe(CX,CY,2,[(31,0),(31,6),(30.2,7.6),(28.8,8.2),(28,7.2),(27.4,6.6),(22.6,6.6),(21.8,8.4),(20.6,9),(19.6,8),(19.4,3)],gd); row(R(29.6).exterior,.95,10.1,pe,2.06); rope(R(27.6).exterior,.36,9.2,gd); rope(R(22.4).exterior,.36,9.3,gd)
    plate(R(27.2).difference(R(22.6)),8,8.9,.05,mat('en',(1,.44,.56),.06,0,metal=.45,coat=1)); flakes(R(27).difference(R(23)),9,9.3,420,.26,5,((1,.9,.9),(1,.8,.9),(1,.95,.8)))
    for i in range(12):
        a=i*pi/6; T=polar(CX,CY,a+pi/2)
        if i%3==0: x,y=T(0,-24.9); stone(x,y,10,2.2,pk,12,a); row(el(x,y,2.6).exterior,.28,9.9,gd,2.1)
        else:
            scroll(1.6,-24.6,1.5,pi*.2,-1,gd,9.4,.34,1.4,1.3,T); scroll(-1.6,-24.6,1.5,pi*.8,1,gd,9.4,.34,1.4,1.3,T); bead(*T(0,-26.4),9.6,.36,gd)
    lcd(R(19.6),7.6,'pink'); plate(R(19.5),8.6,9.3,.2,glassy('gz',(1,1,1),0,0,1.2)); row(R(20.7).exterior,.36,11.1,gd,2.3)
    # 위 리본과 꽃 봉오리 단추
    for f in(lambda q:q,lambda q:sc(q,-1,1,origin=(CX,0))):
        puff(f(blob([(CX+1,CY-45),(CX+9,CY-54),(CX+17,CY-52),(CX+17,CY-43),(CX+9,CY-40)])),7,4.6,gd,.6,2); puff(f(blob([(CX+7,CY-49),(CX+13,CY-50),(CX+13.6,CY-45),(CX+8,CY-43.6)])),10,1.4,mat('ri',(1,.5,.62),.12,0,metal=.3,coat=1),.7,1); puff(f(blob([(CX+1,CY-43),(CX+8,CY-37),(CX+13,CY-29),(CX+8.6,CY-30.6),(CX+5,CY-27),(CX-.4,CY-38)])),6.4,3.2,gd,.65,2)
    stone(CX,CY-45,13,3.3,pk,12); row(el(CX,CY-45,3.9).exterior,.4,12.6,gd); torus(CX,CY-54,9,3.2,.75,gd,(.3,.1,0)); torus(CX,CY-59,9.4,2.7,.6,gd,(1.1,.3,0)); chain([(CX,CY-62),(CX-10,CY-74),(CX-4,CY-92),(CX+15,CY-93),(CX+17,CY-77),(CX+2,CY-62)],.98,gd,6)
def bellflower():
    stage((.70,.62,.96),(.84,.82,1),(1,.84,.93)); sv=antique('sv',(.95,.93,.97),(.14,.10,.24)); pe=opal('pe',(.97,.95,1),340,.12); vi=mat('vi',(.56,.36,1),.02,0,metal=.55,coat=1); CYb=CY+6
    prof=lambda t: 9+20*t**.55+3.2*math.sin(t*pi)+15*max(0,t-.74)**1.5*7*.62   # 초롱 모양
    L=78; top=CYb-42; half=[(prof(t),top+L*t) for t in np.linspace(0,1,40)]
    def edge(t): return prof(t)
    bot=[]
    for i in range(121):
        u=-1+2*i/120; bot.append((CX+u*edge(1),top+L+9.5*abs(math.cos(u*pi*1.5))**.8-3.5*abs(u)**3))
    out=Polygon([(CX+a,b) for a,b in half]+bot[::-1]+[(CX-a,b) for a,b in half[::-1]]).buffer(0)
    puff(out,-1.4,9,mat('bk',(.66,.52,.98),.18,0,metal=.35,coat=1,sheen=.2),.5,1.2); fl=out.buffer(-3).difference(rr(CX-23,CYb-20,46,36,10)); flakes(fl,8.0,9.4,1100,.34,3,((.85,.75,1),(1,.82,.96),(.75,.9,1),(1,1,1)))
    puff(out,-1.4,15,glassy('gl',(.93,.88,1),0,.0,1.33),.5,1.2)
    zt=lambda u,t: 13.4*max(.02,1-(u*.93)**2)**.42*min(1,(t*7+.4))**.5
    for u in(-.94,-.62,-.31,0,.31,.62,.94):      # 세로 은 맥
        if abs(u)<.4: seg=((0,.27),(.80,1.0))
        elif abs(u)<.7: seg=((0,.30),(.76,1.0))
        else: seg=((0,1.0),)
        for a,b in seg:
            Q=[(CX+u*edge(t),top+L*t,zt(u,t)+1) for t in np.linspace(a,b,30)]; tube(Q,[.62]*30,sv)
            for q in Q[2::4]: bead(q[0],q[1],q[2]+.45,.5,sv)
    E=[(x,y) for x,y in bot]; tube([(x,y,zt((x-CX)/edge(1),1)*.62+.8) for x,y in E],.75,sv)
    for i,(x,y) in enumerate(E[2::5]): bead(x,y+.3,zt((x-CX)/edge(1),1)*.62+1.7,.62,pe if i%2 else sv)
    for sx in(-1,1):      # 옆에 감긴 덩굴
        T=lambda x,y:(CX+sx*x,CYb+y)
        for a,b,r,a0,d in((14,22.5,3.2,.1*pi,-1),(20.4,24.6,2.3,.9*pi,1),(17,-24.4,2.5,-.1*pi,1),(9.6,-26.6,2.0,1.1*pi,-1)): scroll(a,b,r,a0,d,sv,12.6-a*.16,.46,1.5,1.7,T)
        leaf(*T(23,19),6,2.6,sx*1.1,9,sv,1.2); leaf(*T(7.8,25),5,2.2,-sx*2.2,13,sv,1.1); stone(*T(25,-14),9.6,1.5,vi,10); row(el(*T(25,-14),1.9).exterior,.24,9.4,sv)
    w=rr(CX-20,CYb-17,40,30,9); plate(w.buffer(3.6).difference(w),6,17,1.4,sv); row(w.buffer(2.2).exterior,.55,17.1,pe,2.06); lcd(w.buffer(.2),14.6,'lilac'); plate(w.buffer(.1),15.4,16.2,.25,glassy('gz',(1,1,1),0,0,1.2))
    for i,an in enumerate(np.linspace(-2.35,2.35,9)): leaf(CX+math.sin(an)*2,top+3-math.cos(an)*1,17-abs(an)*1.6,6.6,pi-an*.62 if 0 else pi+an*.55,8+3*(1-abs(an)/2.4),sv,2.4,.25*an)      # 꽃받침
    puff(el(CX,top-1,6.2,5.4),7,6,sv,.6,2); row(el(CX,top-1,4.6,3.8).exterior,.42,12.3,sv); stone(CX,top-1,13.4,2.6,vi,12)
    for x,l,mk in((-9,11,pe),(0,17,vi),(9,11,pe)):       # 꽃술
        y0=top+L+7.6+(1.5 if x==0 else -2); tube([(CX+x,y0-3,4),(CX+x*1.05,y0+l*.5,5),(CX+x*1.1,y0+l,5)],.36,sv); [bead(CX+x*(1+.1*t),y0+l*t,5,.55,sv) for t in(.25,.5,.75)]
        if mk is vi: o=gem(X(CX+x),Y(y0+l+4),.5,3.1*S,vi,n=8,table=.45); o.scale=(.7,1.35,1); bead(CX,y0+l-.6,5.2,.9,sv)
        else: bead(CX+x*1.1,y0+l+1.6,5,1.9,pe); bead(CX+x*1.1,y0+l-.7,5.4,.7,sv)
    for sx in(-1,1):   # 작은 유리 날개
        f=lambda q: q if sx>0 else sc(q,-1,1,origin=(CX,0)); gw=rainbow('gw%d'%sx,(.80,.74,1),(1,.80,.95),span=6)
        dwing(f(blob([(CX+22,top+20),(CX+36,top+2),(CX+54,top-8),(CX+64,top-3),(CX+61,top+10),(CX+45,top+23),(CX+28,top+30)])),(CX+sx*18,top+27),gw,sv,1.4,.05,11,58); dwing(f(blob([(CX+25,top+34),(CX+44,top+28),(CX+56,top+34),(CX+54,top+44),(CX+40,top+48),(CX+27,top+43)])),(CX+sx*20,top+37),gw,sv,.6,.03,12,40)
    torus(CX,top-9,9,3.2,.8,sv,(.3,.1,0)); torus(CX,top-14,9.4,2.7,.62,sv,(1.1,.3,0)); chain([(CX,top-17),(CX-9,top-26),(CX-4,top-40),(CX+14,top-41),(CX+16,top-28),(CX+2,top-17)],.95,sv,6)
def dewdrop():
    stage((.62,.90,.80),(.80,1,.94),(1,.93,.80)); gd=antique('yg',(1,.80,.48),(.20,.11,.03),.17); pe=opal('pe',(.98,.97,.93),320,.12); gr=opal('lfg',(.30,.80,.52),260,.55); mi=mat('mi',(.42,.95,.78),.02,0,metal=.5,coat=1); pk=mat('pk',(1,.55,.72),.02,0,metal=.5,coat=1)
    d=blob([(CX,CY-55),(CX+7,CY-41),(CX+22,CY-24),(CX+34,CY-4),(CX+35,CY+17),(CX+22,CY+35),(CX,CY+41),(CX-22,CY+35),(CX-35,CY+17),(CX-34,CY-4),(CX-22,CY-24),(CX-7,CY-41)])
    puff(d,-1.4,9,mat('bk',(.30,.82,.74),.14,0,metal=.45,coat=1),.45,1.2); fl=d.buffer(-3.5).difference(rr(CX-22,CY-15,44,36,10)); flakes(fl,8.3,10,1300,.34,4,((.7,1,.92),(1,.95,.75),(.75,.92,1),(1,.85,.95),(1,1,1)))
    rd=random.Random(6)
    for _ in range(46):
        x,y=rd.uniform(CX-32,CX+32),rd.uniform(CY-40,CY+38)
        if fl.buffer(-2).contains(Point(x,y)): bead(x,y,rd.uniform(9,11),rd.choice((.5,.8,1.2)),glassy('bub',(1,1,1),300,0,1.05))
    puff(d,-1.4,16,glassy('gl',(.86,1,.96),0,0,1.33),.45,1.2)
    w=rr(CX-19.5,CY-12.5,39,31,8); plate(w.buffer(3.2).difference(w),6,18,1.3,gd); rope(w.buffer(3).exterior,.4,17.2,gd); row(w.buffer(1.5).exterior,.46,18.1,pe,2.06); lcd(w.buffer(.2),15.6,'mint'); plate(w.buffer(.1),16.4,17.2,.25,glassy('gz',(1,1,1),0,0,1.2))
    # 이슬을 감은 금 덩굴 두 줄
    ex=d.buffer(.9).exterior; n=420; LN=ex.length
    for k in(0,pi):
        P=[]
        for i in range(n): q=ex.interpolate(i/n,normalized=True); c=(q.x-CX,q.y-CY-4); l=math.hypot(*c); a=i/n*2*pi*13+k; P.append((q.x+c[0]/l*math.cos(a)*1.7,q.y+c[1]/l*math.cos(a)*1.7,4.2+math.sin(a)*1.8))
        tube(P,.78 if k else .6,gd,True)
    for i in range(30):
        q=ex.interpolate(i/30,normalized=True); an=math.atan2(q.x-CX,-(q.y-CY-4)); s_=1 if i%2 else -1
        if q.y<CY-46: continue
        if i%5==2:      # 작은 꽃
            for p in range(5): leaf(q.x,q.y,5.2,3.7,an+p*2*pi/5,7.2,opal('fl',(1,.78,.86),300,.2),1.1)
            stone(q.x,q.y,9,1.35,pk if i%2 else mi,10); row(el(q.x,q.y,1.7).exterior,.26,8.7,gd)
        else: leaf(q.x,q.y,8.6 if i%3 else 6.6,3.9,an+s_*.85,5.6,gr if i%3 else gd,1.5,s_*.4); bead(q.x+math.sin(an)*2.4,q.y-math.cos(an)*2.4,6.2,.62,pe)
    for sx in(-1,1):
        T=lambda x,y:(CX+sx*x,CY+y)
        for a,b,r,a0,dd in((12,27.6,3.4,.05*pi,-1),(19,25.4,2.2,.95*pi,1),(12.5,-20.5,2.9,-.1*pi,1),(6.2,-27.6,2.0,1.1*pi,-1)): scroll(a,b,r,a0,dd,gd,15.2-a*.12,.48,1.55,1.8,T)
    stone(CX,CY+30.6,16.4,3.3,mi,12); row(el(CX,CY+30.6,3.9).exterior,.42,16,gd)
    for q in(-.95,-.45,.45,.95): leaf(CX,CY-50,14-abs(q)*3,5.4,q,8,gr if abs(q)>.6 else gd,2,q*.4)
    puff(el(CX,CY-52,4.6,4),7,5,gd,.6,2); stone(CX,CY-52,12.4,2.2,pk,12); torus(CX,CY-60.5,9,3.1,.75,gd,(.3,.1,0)); torus(CX,CY-65.4,9.4,2.6,.6,gd,(1.1,.3,0)); chain([(CX,CY-68),(CX-9,CY-77),(CX-4,CY-91),(CX+14,CY-92),(CX+16,CY-79),(CX+2,CY-68)],.95,gd,6)
    torus(CX,CY+45,5,1.9,.5,gd,(1.1,0,0)); bead(CX,CY+48.6,5,.8,gd); o=gem(X(CX),Y(CY+54),.5,3.4*S,mi,n=8,table=.45); o.scale=(.72,1.35,1)
def starp_(x,y,R,a0): return Polygon([(x+math.cos(a0+i*pi/5)*(R if i%2==0 else R*.45),y+math.sin(a0+i*pi/5)*(R if i%2==0 else R*.45)) for i in range(10)])
globals()[NAME](); render('fx_'+NAME)
