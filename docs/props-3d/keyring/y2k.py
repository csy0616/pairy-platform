# Y2K 마법소녀 키링 후보.  python3 y2k.py <이름> <폭> <샘플>
import sys
exec(open('fairy3.py').read().rsplit("globals()[NAME]()",1)[0])
from shapely.ops import unary_union
from shapely.prepared import prep
import mathutils, scipy.sparse as sp, scipy.sparse.linalg as spl
from scipy.ndimage import map_coordinates, distance_transform_edt
from PIL import Image,ImageDraw,ImageFont
CX,CY=75,100
def world(cols,k):
    s=bpy.context.scene; nt=s.world.node_tree; cr=[q for q in nt.nodes if q.type=='VALTORGB'][0].color_ramp
    for q,c in zip(cr.elements,cols): q.color=(*c,1)
    nt.nodes['Background'].inputs[1].default_value=k
def st(floor,tint,warm,cols=None,k=.5,exp=.55,dark=False):
    stage(floor,tint,warm); s=bpy.context.scene; s.view_settings.exposure=exp; s.view_settings.look='AgX - Punchy'
    if cols: world(cols,k)
    s.cycles.max_bounces=16; s.cycles.transmission_bounces=14; s.camera.data.dof.aperture_fstop=2.2
    fm=bpy.data.materials['floor'].node_tree.nodes['Principled BSDF']; fm.inputs['Emission Color'].default_value=(*floor,1); fm.inputs['Emission Strength'].default_value=0 if dark else .75
    if dark:
        for o in list(bpy.data.objects):
            if o.name.startswith('floor'): o.location.z=-3
PASTEL=[(1.1,.85,1.2),(.55,.62,1.0),(1.0,.7,.95),(3.0,2.8,3.0),(1.3,1.0,1.5),(.6,.75,1.1),(3.0,2.9,2.8),(2.0,1.7,1.9)]
def inflate(g,z,h,m,back=.35,p=.5,step=.8,edge=.5):
    """풍선처럼 부풀린 모양. 어떤 외곽선이든 됨 (포아송 높이)"""
    q=5; x0,y0,x1,y1=g.bounds; x0-=1;y0-=1; w,hh=int((x1+1-x0)*q)+1,int((y1+1-y0)*q)+1; im=Image.new('L',(w,hh),0); d=ImageDraw.Draw(im)
    d.polygon([((x-x0)*q,(y-y0)*q) for x,y in g.exterior.coords],fill=1)
    for r in g.interiors: d.polygon([((x-x0)*q,(y-y0)*q) for x,y in r.coords],fill=0)
    M=np.asarray(im)>0; idx=-np.ones(M.shape,int); n=M.sum(); idx[M]=np.arange(n); A=[sp.eye(n)*4]; ys,xs=np.nonzero(M)
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)): t=idx[np.clip(ys+dy,0,hh-1),np.clip(xs+dx,0,w-1)]; k=t>=0; A.append(sp.coo_matrix((-np.ones(k.sum()),(np.arange(n)[k],t[k])),(n,n)))
    u=np.zeros(M.shape); u[M]=spl.spsolve(sum(a.tocsr() for a in A).tocsc(),np.ones(n)); u/=u.max()
    P=[];C=[]
    for ring in [g.exterior,*g.interiors]:
        a=list(ring.segmentize(.55).coords)[:-1]; b=len(P); P+=a; C+=[(b+i,b+(i+1)%len(a)) for i in range(len(a))]
    nb=len(P)
    for off in(.1,.3,.65,1.1,1.7):
        for gg in poly(g.buffer(-off)):
            if not gg.is_empty: 
                for ring in [gg.exterior,*gg.interiors]: P+=list(ring.segmentize(.7).coords)[:-1]
    ok=prep(g.buffer(-2.1)); P+=[(x+(j%2)*step/2,y) for j,y in enumerate(np.arange(y0,y1,step*.87)) for x in np.arange(x0,x1,step) if ok.contains(Point(x+(j%2)*step/2,y))]
    T=mathutils.geometry.delaunay_2d_cdt([Vector(p) for p in P],C,[],0,1e-5); V=np.array([(v.x,v.y) for v in T[0]]); pg=prep(g.buffer(.02))
    H=map_coordinates(u,[(V[:,1]-y0)*q,(V[:,0]-x0)*q],order=1).clip(0,1)
    D=np.array([g.boundary.distance(Point(*v)) for v in V]); D[D<1e-3]=0
    E=np.sqrt(1-(1-np.clip(D/2.2,0,1))**2); hz=h*(H**p)*.75+h*.25*E; hz[D==0]=0
    F=[t for t in T[2] if len(t)==3 and pg.contains(Point(*(V[list(t)].mean(0))))]
    n=len(V); vv=[(X(x),Y(y),(z+a)*S) for (x,y),a in zip(V,hz)]+[(X(x),Y(y),(z-a*back)*S) for (x,y),a in zip(V,hz)]; f=[]
    def cw(t): a,b,c=[vv[i] for i in t]; return (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])>0
    bd=set(np.nonzero(D==0)[0]); mp=lambda i:i if i in bd else i+n
    for t in F: t=t if cw(t) else t[::-1]; f.append(tuple(t)); f.append(tuple(mp(i) for i in t[::-1]))
    return mesh('inf',vv,f,m)
def outline(g,z,r,m,inset=0):
    for q in poly(g.buffer(-inset)): tube([(x,y,z) for x,y in list(q.exterior.segmentize(.6).coords)[:-1]],r,m,True)
def curve(P,r0,r1,z,m,T,n=40):
    A=[np.array(p,float) for p in P]; Q=[]; k=len(A)-1
    for i in range(n):
        t=i/(n-1)*k; j=min(k-1,int(t)); u=t-j; a,b,c,d=A[max(0,j-1)],A[j],A[j+1],A[min(k,j+2)]; Q.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    tube([(*T(*q),z(i/(n-1)) if callable(z) else z) for i,q in enumerate(Q)],[r0+(r1-r0)*i/(n-1) for i in range(n)],m)
    for i in(0,-1): bead(*T(*Q[i]),z(1 if i else 0) if callable(z) else z,(r1 if i else r0)*1.03,m)
# ---- 요정 날개: 위는 크게 휘어 오르고 끝이 말랑하게 뾰족함, 아래는 물방울 ----
UP=[(0,2),(5,-16),(17,-34),(34,-48),(54,-55),(57,-50),(55,-39),(49,-31),(50,-24),(43,-15),(35,-12),(32,-4),(20,4),(8,6)]
LO=[(0,0),(13,-1),(26,5),(34,15),(36,28),(32,39),(29,40),(25,31),(18,26),(14,18),(5,10)]
def aura(name,a,b,c,ior=1.16,em=.10,rough=.03):     # 뿌리에서 끝으로 세 빛깔, 비눗방울 막
    m=rainbow(name,a,c,span=7.2,film=(260,560),ior=ior); nt=m.node_tree; bs=nt.nodes['Principled BSDF']; r=[q for q in nt.nodes if q.type=='VALTORGB'][0]; e=r.color_ramp.elements.new(.5); e.color=(*b,1); nt.links.new(r.outputs[0],bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value=em; bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=0; bs.inputs['Coat Weight'].default_value=1; bs.inputs['Thin Film IOR'].default_value=1.8; return m
def wings(ox,oy,k,z,m,rim,rr_=.75,h=4.2,k2=None,vein=None,gl=140,lift=0,seed=3):
    k2=k2 or k
    for sx in(1,-1):
        for S_,kk,dy,hh in((LO,k2,6,h*.8),(UP,k,0,h)):
            T=lambda x,y,kk=kk,dy=dy: (CX+sx*(ox+x*kk),oy+dy+y*kk); g=blob([T(*p) for p in S_]); zz=z-(1.5 if S_ is LO else 0); inflate(g,zz,hh,m,.4)
            if rim: outline(g,zz,rr_,rim)
            if gl: flakes(g.buffer(-3),zz-.3,zz+hh*.45,int(gl*(1 if S_ is UP else .5)),.45,seed+sx+(5 if S_ is UP else 0))
            if vein:   # 끝이 말린 맥 세 줄. 그물 무늬는 쓰지 않음
                L=[[(4,-3),(14,-22),(30,-38),(46,-47),(50,-44),(48,-40),(45,-42)],[(6,-1),(18,-14),(32,-24),(42,-26),(43,-22),(40,-21)],[(8,1),(18,-4),(26,-6),(28,-3),(26,-2)]] if S_ is UP else [[(5,2),(18,6),(28,16),(31,28),(28,31),(26,28)],[(6,5),(15,12),(20,20),(18,22)]]
                for P in L: curve(P,.75,.35,zz+hh*.98,vein,T); x,y=T(*P[-1]); bead(x,y,zz+hh,.8,vein)
def star5(x,y,R,rot0=0,soft=.13): 
    P=[(x+math.cos(-pi/2+rot0+i*pi/5)*(R if i%2==0 else R*.5),y+math.sin(-pi/2+rot0+i*pi/5)*(R if i%2==0 else R*.5)) for i in range(10)]; return Polygon(P).buffer(-R*.05).buffer(R*soft,quad_segs=10).buffer(-R*soft*.5,quad_segs=10)
def spark(x,y,R): return Polygon([(x+math.cos(i*pi/4)*(R if i%2==0 else R*.26),y+math.sin(i*pi/4)*(R if i%2==0 else R*.26)) for i in range(8)]).buffer(R*.07)
# ---- 도트 요정이 사는 화면 ----
def fairy_px(pal):
    n=34; I=Image.new('RGBA',(n,n),(0,)*4); d=ImageDraw.Draw(I); wg,wg2,hr,hd,sk,dr,dd,ey,bl,go=pal
    for sx in(0,1):
        F=(lambda a:[(n-1-x if sx else x,y) for x,y in a]); d.polygon(F([(14,22),(9,11),(3,7),(0,9),(1,16),(5,21),(12,24)]),fill=wg); d.polygon(F([(13,24),(6,24),(3,28),(5,32),(8,31),(13,27)]),fill=wg); d.line(F([(12,20),(8,14),(4,11)]),fill=wg2); d.line(F([(11,25),(7,28)]),fill=wg2)
    d.polygon([(13,22),(20,22),(23,29),(10,29)],fill=dr); d.line([(10,29),(23,29)],fill=dd); d.point([(12,30),(14,30),(16,30),(18,30),(20,30)],fill=dr); d.rectangle((14,30,15,32),fill=sk); d.rectangle((18,30,19,32),fill=sk); d.rectangle((16,24,17,25),fill=go)
    d.rectangle((10,23,11,25),fill=sk); d.rectangle((22,23,23,25),fill=sk)
    d.ellipse((7,5,26,22),fill=hr); d.ellipse((5,3,11,9),fill=hr); d.ellipse((22,3,28,9),fill=hr); d.point([(7,5),(8,5),(24,5),(25,5)],fill=wg2)       # 양 갈래 동그란 머리
    d.rounded_rectangle((9,11,24,21),4,fill=sk); d.polygon([(8,13),(9,8),(24,8),(25,13),(22,11),(20,13),(17,10),(14,13),(11,11)],fill=hr); d.line([(12,7),(15,6),(18,6)],fill=wg2); d.line([(9,18),(8,20)],fill=hd); d.line([(24,18),(25,20)],fill=hd)
    for x in(11,20): d.rectangle((x,14,x+2,17),fill=ey); d.point([(x,14),(x+1,14)],fill=(255,255,255)); d.point([(x+2,17)],fill=hr)
    d.rectangle((10,18,11,18),fill=bl); d.rectangle((22,18,23,18),fill=bl); d.point([(16,19),(17,19)],fill=dd); d.rectangle((15,3,18,5),fill=go); d.point([(16,2),(17,2),(14,5),(19,5)],fill=go)
    a=np.asarray(I)[...,3]>0; o=np.pad(a,1); o=o[:-2,1:-1]|o[2:,1:-1]|o[1:-1,:-2]|o[1:-1,2:]; O=Image.new('RGBA',(n+2,n+2),(0,)*4); B=np.zeros((n+2,n+2,4),'u1'); ap=np.pad(a,1); q=np.pad(ap,1); e=(q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:])&~ap; B[e]=(*ey,255); O=Image.fromarray(B); O.alpha_composite(I,(1,1)); return O
PAL=dict(pink=((255,196,228),(255,250,255),(255,214,120),(226,160,84),(255,232,218),(255,104,164),(206,48,120),(84,28,78),(255,150,170),(255,226,110)),
 aqua=((196,240,255),(255,255,255),(255,176,214),(224,112,170),(255,234,222),(92,170,255),(44,104,214),(38,40,104),(255,150,170),(255,232,120)),
 night=((180,214,255),(255,255,255),(214,182,255),(150,112,220),(255,232,224),(255,120,196),(196,52,150),(40,24,92),(255,150,180),(255,236,130)))
BG=dict(pink=((255,128,186),(255,226,240)),aqua=((104,196,250),(226,250,255)),night=((76,44,168),(240,150,226)))
def screen(shape,z,th,em=1.05):
    x0,y0,x1,y1=shape.bounds; w=72; h=round(w*(y1-y0)/(x1-x0)); a,b=[np.array(c,float) for c in BG[th]]; yy,xx=np.mgrid[0:h,0:w]; t=np.clip(yy/(h*.86),0,1); t=np.floor((t*6+((xx+yy)%2)*.5)).clip(0,6)/6; A=Image.fromarray((a+(b-a)*t[...,None]).astype('u1')).convert('RGBA'); d=ImageDraw.Draw(A); ink=PAL[th][7]
    for x,y,s in((9,9,2),(62,13,2),(54,5,1),(17,20,1),(12,31,1),(61,29,1),(65,36,1),(6,22,1)):
        if y<h*.6: d.line((x-s,y,x+s,y),fill=(255,255,255)); d.line((x,y-s,x,y+s),fill=(255,255,255))
    BLANK=globals().get('BLANK_'); globals()['SCRW']=(w,h)
    f=Image.new('RGBA',(36,36)) if BLANK else fairy_px(PAL[th]); fy=max(1,round(h*.30-f.height/2+1)); A.alpha_composite(f,(w//2-f.width//2,fy))
    py=h-19-(3 if h>w*.9 else 0); (None if BLANK else d.rounded_rectangle((13,py,w-14,py+13),3,fill=(255,255,255),outline=ink)); fn_=ImageFont.truetype('galmuri11.ttf',12); L=Image.new('L',(60,16),0); ImageDraw.Draw(L).text((1,1),'3,495',font=fn_,fill=255); L=L.point(lambda v:255 if v>110 else 0); bb=L.getbbox(); L=L.crop(bb); sh=[(1,0),(0,1),(1,1),(0,2),(2,1),(1,2)]
    H_=["11011","11111","01110","00100"]; tw=L.width+8; ox=(w-tw)//2; oy=py+(14-L.height)//2
    for j,r in enumerate(H_):
        for i,c in enumerate(r):
            if c=='1' and not BLANK: d.point((ox+i,py+5+j),fill=PAL[th][5])
    if not BLANK: A.paste(Image.new('RGBA',L.size,(*ink,255)),(ox+8,oy),L)
    k=10; I=A.convert('RGB').resize((w*k,h*k),Image.NEAREST); G=np.asarray(I).astype('f4'); G[::k]*=.93; G[:,::k]*=.93; I=Image.fromarray(G.astype('u1')); fn=f'fx/scr_{NAME}.png'; I.save(fn)
    m=bpy.data.materials.new('scr'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; i=N(nt,'ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath(fn)); nt.links.new(i.outputs[0],b.inputs['Base Color']); nt.links.new(i.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em; b.inputs['Roughness'].default_value=.5
    p=list(shape.exterior.segmentize(1).coords)[:-1]; mesh('scr',[(X(x),Y(y),z*S) for x,y in p],[tuple(range(len(p)))[::-1] if ring_ccw(np.array(p)) else tuple(range(len(p)))],m,uv=[((x-x0)/(x1-x0),1-(y-y0)/(y1-y0)) for x,y in p],smooth=False)
    plate(shape,z+1,z+1.5,.2,glassy('cg',(1,1,1),0,0,1.15))
def bigheart(x,y,z,s,c):
    n0=len(bpy.data.objects); gheart(x,y,s,c); o=[q for q in bpy.data.objects if q.name.startswith('gh')][-1]; o.location.z=z*S; return o
def plastic(n,c,rough=.22,sss=.25): return mat(n,c,rough,0,coat=.8,sss=sss)
def toy_gold(n='tg',c=(1,.66,.26),d=(.50,.22,.05),r=.2): return antique(n,c,d,r,.3)
def lightpass():      # 유리는 그림자를 막지 않고 제 색으로 비침
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt=m.node_tree; b=nt.nodes.get('Principled BSDF'); out=[q for q in nt.nodes if q.type=='OUTPUT_MATERIAL'][0]
        if not b or b.inputs['Transmission Weight'].default_value<.5: continue
        t=N(nt,'ShaderNodeBsdfTransparent'); lp=N(nt,'ShaderNodeLightPath'); mx=N(nt,'ShaderNodeMixShader'); L=nt.links; bc=b.inputs['Base Color']; hs=N(nt,'ShaderNodeMix'); hs.data_type='RGBA'; hs.inputs[0].default_value=.55; hs.inputs[7].default_value=(1,1,1,1)
        if bc.links: L.new(bc.links[0].from_socket,hs.inputs[6])
        else: hs.inputs[6].default_value=bc.default_value
        L.new(hs.outputs[2],t.inputs[0]); L.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); L.new(b.outputs[0],mx.inputs[1]); L.new(t.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs['Surface'])
def glow(m,c,e): b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e; return m
def pose(rx=-10,ry=13,rz=-7,dy=0,k=1.1):       # 물건만 살짝 기울임 (배경은 그대로)
    e=bpy.data.objects.new('E',None); bpy.context.scene.collection.objects.link(e); c=bpy.data.objects.new('C',None); bpy.context.scene.collection.objects.link(c); bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        if o.type in('MESH','CURVE') and not o.name.startswith('floor') and o.parent is None: o.parent=e
    e.rotation_euler=(math.radians(rx),math.radians(ry),math.radians(rz)); e.scale=(k,)*3; e.location=(0,dy*S,1.9)
def ballchain(top,m,r=1.35,big=1):
    x,y=top; chain([(x,y),(x-13*big,y-9),(x-15*big,y-24),(x+3,y-32),(x+18*big,y-24),(x+14*big,y-8),(x+1.5,y)],r,5,m,2.5) if 0 else chain([(x,y),(x-13*big,y-9),(x-15*big,y-24),(x+3,y-32),(x+18*big,y-24),(x+14*big,y-8),(x+1.5,y)],r,m,5,2.5)
# ================= 후보 =================
def rim(G,z0,z1,g,gs,ms,pe,k=1.2):   # 돌려도 납작하지 않게 옆면을 세우고 보석과 진주를 두름
    B=lambda q:G.buffer(q,quad_segs=12); plate(B(-1.5),z0-2.5,z0+1,1.4,g); plate(B(k+1.6),z0,z0+4,1.7,g); plate(B(k),z0+3,z1-2,.6,g); plate(B(k+1.6),z1-3.4,z1+.6,1.7,g)
    ex=B(k+.6).exterior; n=int(ex.length/7.6); zm=(z0+z1)/2+.3; c=G.centroid
    for i in range(n):
        p=ex.interpolate(i/n,normalized=True); q=ex.interpolate((i/n+.002)%1,normalized=True); v=Vector((q.y-p.y,q.x-p.x,0)).normalized(); v=v if v.dot(Vector((X(p.x)-X(c.x),Y(p.y)-Y(c.y),0)))>0 else -v
        if i%2: bead(p.x,p.y,zm,1.9,pe)
        else: o=gem(X(p.x),Y(p.y),zm*S,2.1*S,ms[(i//2)%len(ms)],n=10,table=.5); o.rotation_mode='QUATERNION'; o.rotation_quaternion=v.to_track_quat('Z','Y'); o.location+=v*.05
    for z in(z0+4.4,z1-3.8): row(B(k+.3).exterior,.5,z,gs,2.2)
def compact():      # 1 변신 콤팩트
    st((1,.50,.72),(1,.86,.96),(1,.88,.80),PASTEL,.42,.35); g=toy_gold(); pk=plastic('pk',(1,.20,.52)); lv=plastic('lv',(.50,.32,1)); cr=glow(plastic('cr',(1,.60,.80)),(1,.45,.72),.22); pe=glow(plastic('pe',(1,.95,.97),.1,.1),(1,.90,.95),.42)
    folded(lambda: wings(29,CY-5,.78,-7,aura('w',(1,.40,.76),(.62,.48,1),(.34,.80,1),em=.16),g,.9,5.5,.76,pe,150),29,-7,26)
    flower=lambda R,q: Polygon([(CX+math.cos(a)*(R+q*abs(math.cos(4*a))**.75),CY+math.sin(a)*(R+q*abs(math.cos(4*a))**.75)) for a in np.linspace(0,2*pi,480,endpoint=False)])
    rim(flower(36.4,4.6),-13,3,g,g,[mat('r1',(.95,.05,.32),.012,0,metal=.62,coat=1),mat('r2',(.10,.45,.95),.012,0,metal=.62,coat=1)],pe); inflate(flower(36,5.5),2,9,lv,.3,.3); plate(flower(33.4,3.6),4,11.2,1.6,g); plate(flower(31.2,3.2),9,12,.5,pk); row(Point(CX,CY).buffer(30.2,quad_segs=64).exterior,.95,12.6,pe,2.06)
    plate(Point(CX,CY).buffer(28.8,quad_segs=64),10,13.4,1.1,cr)
    for i in range(8):
        a=i*pi/4; x,y=CX+math.cos(a)*37.4,CY+math.sin(a)*37.4
        if i!=6: inflate(star5(x,y,3.6,a+pi/2),9.4,2.2,g,.6)
        a+=pi/8; 
    w=rr(CX-20,CY-17.5,40,35,8); fr=w.buffer(3.4).difference(w); plate(fr,11,17.2,1.5,g); row(w.buffer(1.8).exterior,.5,17.3,g,2.3); screen(w.buffer(.3),14.6,'pink')
    for sx in(1,-1): scroll(CX+sx*24.4,CY-9,1.9,pi/2,-sx,pk,13.6,.7,1.2,1); scroll(CX+sx*24.4,CY+9,1.9,-pi/2,sx,pk,13.6,.7,1.2,1)
    y=CY-39; H=hrt(CX,y,11.2); inflate(H.buffer(2.6),10,6.5,g,.9,.35); row(H.buffer(1.9).exterior,.5,14.4,g,2.4); bigheart(CX,y,15.2,9.6,(1,.10,.42))
    for sx in(1,-1):
        for a,L,wd,z in((1.45,21,8,8),(1.0,18,7,9),(.60,15,6,10)): leaf(CX+sx*6,y+3,L,wd,sx*a,z,g,2.6,-sx*.5)
        bead(CX+sx*15.4,y+7.2,14.4,1.7,pe)
    [stone(CX+q*5.6,CY+27.2+abs(q)*-.4,13.8,1.9 if q else 2.7,mat('s%d'%q,c,.02,0,metal=.55,coat=1),10) for q,c in((-1,(.35,.75,1)),(0,(1,.85,.35)),(1,(.6,.45,1)))]
    t=y-16; torus(CX,t,10,3.6,1,g,(.3,.1,0)); torus(CX,t-5.4,9,3,.8,g,(1.1,.4,0)); ballchain((CX,t-8.4),mat('bc',(1,.74,.40),.12,0,metal=1),1.3,.9)
    torus(CX,CY+44.6,5,2,.6,g,(.3,0,0)); inflate(star5(CX,CY+54,8),5,4,aura('st',(1,.7,.9),(1,.8,.9),(1,.9,.95),em=.2),.8); outline(star5(CX,CY+54,8),5.4,.8,g); pose(dy=-5,k=1.06)
def jelly():        # 2 젤리 구름 요정
    st((.70,.56,1),(.8,.92,1),(1,.9,.97),PASTEL,.75,.25); ch=mat('ch',(.93,.95,1),.05,0,metal=1); pe=glow(plastic('pe',(1,.97,1),.1,.1),(.93,.93,1),.42); jl=glassy('jl',(.50,.84,1),0,.0,1.30); jl.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1
    def fw():
        wings(30,CY-6,.78,-5,aura('w',(.30,.76,1),(.56,.62,1),(1,.50,.84),1.16,.16),ch,.75,7,.80,None,150)
        for sx in(1,-1):
            T=lambda a,b:(CX+sx*(30+a*.78),CY-6+b*.78); curve([(5,-3),(16,-22),(32,-38),(47,-45),(49,-39),(44,-37)],1.2,.8,1.8,pe,T); T=lambda a,b:(CX+sx*(30+a*.80),CY+b*.80); curve([(5,2),(19,7),(28,17),(29,28),(25,27)],1.05,.7,-.4,pe,T)
    folded(fw,30,-5,26)
    cl=unary_union([el(CX,CY,30,28),el(CX-21,CY-14,15),el(CX+21,CY-14,15),el(CX,CY-24,18),el(CX-24,CY+13,14.5),el(CX+24,CY+13,14.5),el(CX,CY+23,17)]).buffer(-3).buffer(5,quad_segs=20).buffer(-2)
    plate(cl.buffer(-8),-8,-6.4,.6,glow(mat('bk',(.30,.74,1),.35,0,coat=1),(.16,.62,1),.75)); flakes(cl.buffer(-6),-5,7,330,.5,4,((1,1,1),(.8,.95,1),(1,.85,.95)))
    rd=random.Random(5); cs=[(1,.35,.65),(.3,.7,1),(1,.82,.3),(.62,.42,1),(.35,.95,.75)]; inner=cl.buffer(-6).difference(rr(CX-23,CY-20,46,40,8)); k=0; used=[]
    while k<26:
        x,y=rd.uniform(CX-40,CX+40),rd.uniform(CY-40,CY+40)
        if not inner.contains(Point(x,y)) or any(math.hypot(x-a,y-b)<5.4 for a,b in used): continue
        used.append((x,y)); c=cs[k%5]; m=mat('c%d'%(k%5),c,.05,0,metal=.35,coat=1); z=rd.uniform(-4,6)
        if k%3==0: inflate(star5(x,y,2.9,rd.random()),z,1.5,m,.8)
        elif k%3==1: stone(x,y,z,1.9,m,10,rd.random())
        else: bead(x,y,z,1.4,pe)
        k+=1
    inflate(cl,1,13,jl,.95,.42); outline(cl.buffer(.2),1,1.0,ch)
    w=rr(CX-19.5,CY-17,39,34,9); plate(w.buffer(3.6).difference(w),9,17.6,1.7,glow(plastic('wh',(.95,.97,1),.12,.1),(.9,.95,1),.35)); outline(w.buffer(1.7),17.7,.55,ch); screen(w.buffer(.3),14.8,'aqua')
    x,y=CX,CY+28; torus(x,y,15,4.4,1,ch); bigheart(x,y,14.6,3.9,(1,.25,.58))
    inflate(spark(CX-27,CY-19,5.2),13.2,2,ch,.6); inflate(spark(CX+30,CY+17,3.8),11.4,1.6,ch,.6)
    t=CY-45; torus(CX,t,6,5,1.7,aura('lp',(.7,.9,1),(.7,.9,1),(.7,.9,1)),(0,0,0)); torus(CX,t-6,7,3.4,.8,ch,(1.0,.4,0)); ballchain((CX,t-9.4),ch,1.35,.9); pose(-9,-13,8,-2,1.03)
def chrome():       # 3 크롬 달빛
    N_=[(.02,.02,.10),(.02,.05,.30),(.05,.10,.9),(3.6,3.4,4.2),(.15,.40,2.2),(.9,.10,.9),(3.2,2.2,3.4),(.25,.06,.5)]; st((.0015,.001,.006),(.55,.75,1),(1,.55,.85),N_,1.0,.35,True)
    ch=opal('ic',(.62,.78,1),330,1); bs=ch.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=.045; bs.inputs['Thin Film IOR'].default_value=1.55; pc=mat('pc',(1,.50,.84),.05,0,metal=1); vc=mat('vc',(.68,.56,1),.05,0,metal=1)
    def fw():
        wings(27,CY-4,.80,-4,ch,None,.7,8,.82,None,0)
        for sx in(1,-1):
            T=lambda a,b:(CX+sx*(27+a*.80),CY-4+b*.80); curve([(6,-4),(17,-22),(32,-37),(45,-43),(46,-37),(41,-36)],1.2,.8,3.9,pc,T); T=lambda a,b:(CX+sx*(27+a*.82),CY+2+b*.82); curve([(6,2),(19,7),(27,17),(28,27),(24,26)],1.05,.7,2.2,pc,T)
    folded(fw,27,-4,26); plate(Point(CX,CY).buffer(30,quad_segs=64),-9,6,3.4,ch); torus(CX,CY,-3,31.4,1.5,pc); [stone(CX+math.cos(q)*31.6,CY+math.sin(q)*31.6,1.2,1.6,mat('cs%d'%(j_%2),((1,.3,.72),(.4,.62,1))[j_%2],.02,0,metal=.6,coat=1),10) for j_,q in enumerate(np.linspace(0,2*pi,29)[:-1])]
    disc=Point(CX,CY).buffer(33,quad_segs=64); hole=Point(CX,CY).buffer(22.6,quad_segs=64); inflate(disc.difference(hole),5,9,ch,.8,.42); torus(CX,CY,12.4,22.6,1.7,pc)
    screen(hole,9.4,'night',1.0)
    m1=Point(CX,CY).buffer(39.5,quad_segs=64).difference(Point(CX+13,CY-11).buffer(39,quad_segs=64)).buffer(-1.2).buffer(1.1,quad_segs=12); inflate(m1,9,9,vc,.7,.45)   # 액정을 안은 초승달
    inflate(star5(CX+25,CY-27,10.5,.25),12,7,pc,.6,.45); bigheart(CX,CY+31,17.4,4.4,(1,.22,.62)) if 0 else None
    for a,r in((.62,2.9),(.95,3.5),(1.28,2.9)): x,y=CX+math.cos(a)*28,CY+math.sin(a)*28; torus(x,y,14.2,r,.75,pc); stone(x,y,14,r*.86,mat('g%d'%(a*9),(1,.3,.72) if r>3 else (.4,.62,1),.02,0,metal=.6,coat=1),10)
    t=CY-37; torus(CX,t,8,4.4,1.5,ch,(.2,0,0)); torus(CX,t-7,8,3.4,1.1,pc,(1.0,.4,0)); ballchain((CX,t-10.6),ch,1.6,.95); pose(-9,12,-9,2,1.04)
def perfume():      # 4 요정 향수병
    st((1,.58,.50),(.9,.86,1),(1,.86,.76),PASTEL,.6,.3); g=toy_gold('ag',(1,.70,.34),(.36,.15,.05),.19); pe=glow(plastic('pe',(1,.93,.95),.12,.1),(1,.88,.92),.45); jl=glassy('jl',(1,.60,.82),0,.0,1.30); jl.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1
    folded(lambda: wings(23,CY-12,.84,-5,aura('w',(1,.62,.40),(1,.42,.74),(.56,.50,1),1.15,.18),g,1.0,5.5,.80,g,130),23,-5,26)
    b=unary_union([el(CX,CY+10,35,32),rr(CX-13,CY-30,26,22,5)]).buffer(-4).buffer(9,quad_segs=20).buffer(-5,quad_segs=20)
    plate(b.buffer(-7),-9,-7.4,.6,glow(mat('bk',(1,.26,.62),.35,0,coat=1),(1,.30,.66),.45)); flakes(b.buffer(-5).intersection(sbox(0,CY-8,150,180)),-6,7,460,.62,8,((1,.75,.9),(.75,.9,1),(1,.92,.7),(1,1,1),(.85,.75,1))); inflate(b,1,13,jl,.95,.42)
    rd=random.Random(3)
    for i in range(16): a=rd.random()*2*pi; x,y=CX+math.cos(a)*rd.uniform(25,31),CY+11+math.sin(a)*rd.uniform(23,27); bead(x,y,rd.uniform(3,6),rd.uniform(.8,1.5),pe)
    # 도톰한 금 받침: 병을 안은 꽃잎 여섯과 말린 덩굴
    base=b.buffer(1.6).difference(b.buffer(-2.2)); plate(base,-7,8.5,1.7,g); row(b.buffer(-.3).exterior,.62,8.8,g,2.6); row(b.buffer(1.7).exterior,.95,.8,pe,2.6)
    for q in(-2,-1,0,1,2): a=pi/2+q*.42; x,y=CX+math.cos(a)*32.5,CY+10+math.sin(a)*30; inflate(ro(hrt(x,y,5.6 if q else 7),math.degrees(a-pi/2),origin=(x,y)),7.5,4.5,g,.8,.4); o=bigheart(x,y,11.4 if q else 12,3.4 if q else 4.5,((1,.10,.42),(.22,.60,1),(1,.72,.2))[abs(q)]); o.rotation_euler.z=0
    w=rr(CX-19,CY-7,38,33,9); fr=w.buffer(3.8).difference(w); plate(fr,10,18,1.7,g); row(w.buffer(2).exterior,.55,18.1,g,2.4); screen(w.buffer(.3),15.4,'pink')
    for sx in(1,-1): T=lambda a,c:(CX+sx*a,c); scroll(26,CY-2,3,pi*.6,-1,g,13,1.0,1.3,1.4,T); scroll(27.4,CY+18,2.6,-pi*.6,1,g,12.6,.9,1.3,1.2,T)
    for yy,hw,z1 in((CY-22,15,11),(CY-27,12.5,12),(CY-32,15,11)): plate(rr(CX-hw,yy-2.8,hw*2,5.6,2.7),-7,z1,2,g)
    [bead(CX+i*3.1,CY-27,12.2,1.1,pe) for i in range(-3,4)]
    y=CY-45; inflate(star5(CX,y,16,0,.2).buffer(1.2),2,9,aura('sp',(1,.55,.80),(1,.62,.86),(1,.7,.9),1.25,.10),.8,.42); outline(star5(CX,y,16,0,.2).buffer(1.8),4,1.3,g); inflate(star5(CX,y+.5,6,0,.2),11,2.6,pe,.6)
    t=y-19.6; torus(CX,t,5,3.2,.9,g,(.3,.1,0)); chain([(CX,t-3),(CX-10,t-8),(CX-9,t-18),(CX+4,t-21),(CX+13,t-14),(CX+10,t-5),(CX+1.5,t-3)],1.2,g,5,2.5); pose(-9,-12,7,1,1.05)

def shards(area_,z0,z1,n,sz,seed,cols):      # 구겨진 오로라 필름 조각
    rd=random.Random(seed); ok=prep(area_); x0,y0,x1,y1=area_.bounds; ms=[]
    for i,c in enumerate(cols):
        m=mat('sh%d'%i,c,.06,0,metal=.55,coat=1); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Thin Film Thickness'].default_value=260+75*i; b.inputs['Thin Film IOR'].default_value=1.9; b.inputs['Alpha'].default_value=.84; b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=.10; ms.append(m)
    k=0
    while k<n:
        x,y=rd.uniform(x0,x1),rd.uniform(y0,y1)
        if not ok.contains(Point(x,y)): continue
        k+=1; r=sz*rd.choice((.45,.7,1,1.35)); q=rd.randint(4,6); A=sorted(rd.random()*2*pi for _ in range(q)); V=[(0,0,rd.uniform(.1,.35)*r*S)]+[(math.cos(a)*r*S*rd.uniform(.7,1.2),math.sin(a)*r*S*rd.uniform(.7,1.2),rd.uniform(-.15,.15)*r*S) for a in A]
        o=mesh('sh',V,[(0,1+j,1+(j+1)%q) for j in range(q)],ms[k%len(ms)],smooth=False); o.location=(X(x),Y(y),rd.uniform(z0,z1)*S); o.rotation_euler=(rd.gauss(0,.22),rd.gauss(0,.22),0)
def tulip():        # 5 별빛 튤립: 주물 금장 + 레진 + 오로라 필름
    global fairy_px
    W_=[(.03,.03,.035),(.10,.09,.09),(.55,.53,.52),(3.4,3.3,3.2),(1.1,1.05,1.0),(.06,.06,.07),(3.6,3.5,3.4),(1.7,1.7,1.75)]; st((.90,.895,.90),(1,1,1),(1,.95,.88),W_,.50,.42); s=bpy.context.scene; s.view_settings.look='AgX - Medium High Contrast'; s.camera.data.dof.aperture_fstop=.9
    fm=bpy.data.materials['floor'].node_tree.nodes['Principled BSDF']; fm.inputs['Emission Strength'].default_value=0; fm.inputs['Roughness'].default_value=.5
    g=antique('au',(1,.60,.20),(.13,.04,.006),.12,.34); gs=antique('as',(1,.66,.27),(.30,.12,.025),.08,.2); pe=mat('pe',(.60,.52,.50),.16,0,coat=1,sss=.2); pb=pe.node_tree.nodes['Principled BSDF']; pb.inputs['Thin Film Thickness'].default_value=380; pb.inputs['Thin Film IOR'].default_value=1.45
    aq=mat('aq',(.05,.50,.95),.012,0,metal=.62,coat=1); pk=mat('pk',(.95,.04,.26),.012,0,metal=.62,coat=1)
    # 날개: 금 테에 얇은 레진
    wings(28,CY-2,.76,-4.2,aura('w',(.72,.95,1),(.86,.84,1),(1,.78,.90),1.22,.03,.015),g,1.05,3.6,.70,gs,0)
    for sx in(1,-1):
        g_=blob([(CX+sx*(28+x*.76),CY-2+y*.76) for x,y in UP]); shards(g_.buffer(-2.5),-3.7,-2.1,34,2.1,8+sx,((.75,.95,1),(1,.8,.95),(.85,.85,1))); row(g_.exterior,.42,-2.7,gs,2.3)
    H=[(0,-59),(4,-52),(10.5,-43),(15,-34),(19,-29),(27,-29),(38,-35),(44,-34),(42,-26),(38.5,-14),(38,2),(33,20),(21,33),(8,39),(0,40)]
    P=H+[(-x,y) for x,y in H[-2:0:-1]]; t=blob([(CX+x,CY+y) for x,y in P])
    out=t.buffer(3.0,quad_segs=10); inn=t.buffer(-1.4); inflate(out,1.2,.5,g,5,.35); plate(out.difference(inn),1,10.4,1.9,g); row(t.buffer(.9).exterior,.62,10.7,gs,2.15); outline(out,8.2,.5,gs)
    plate(inn,2.2,3.2,.2,glow(mat('bk',(.70,.92,1),.3,0,coat=1),(.55,.86,1),.24)); shards(inn.buffer(-2),3.6,8.4,170,4.3,2,((.42,.84,1),(1,.60,.86),(.68,.70,1),(.55,1,.92),(.90,.97,1)))
    for x,y,r in((-33,-22,2.2),(33,-20,1.7),(-32,6,1.8),(32.5,10,2.0),(0,-29,1.5)): inflate(spark(CX+x,CY+y,r*1.5),9.2,.9,gs,.6)
    rd=random.Random(6)
    for _ in range(26):
        x,y=CX+rd.uniform(-36,36),CY+rd.uniform(-42,38)
        if inn.buffer(-3).contains(Point(x,y)): bead(x,y,rd.uniform(8,11),rd.choice((.25,.35,.55)),glassy('bub',(1,1,1),0,0,1.0))
    rs=glassy('rs',(.985,.995,1),0,.0,1.38); rs.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1; inflate(inn,4,11.5,rs,.1,.36)
    # 꽃잎 두 장이 가운데로 겹치는 금 능선
    for sx in(1,-1):
        T=lambda x,y:(CX+sx*x,CY+y); curve([(17.4,-31),(22,-22),(26,-12),(27,0),(24.5,15),(16,28),(0,36)],1.25,1.7,lambda q:11.5+4*math.sin(q*pi),g,T,70); curve([(21,-29.5),(25.5,-21),(29.4,-11),(30.2,1),(27.4,16),(19,29)],.42,.42,lambda q:11.2+3.2*math.sin(q*pi),gs,T,60)
    # 받침잎과 물방울 구슬
    for sx in(1,-1):
        for a,L,w,z,cu in((1.16,30,10.5,10.4,-.75),(.74,20,8.5,12.6,-.5),(.36,13,6.5,14,-.3)): leaf(CX+sx*1.5,CY+41.5,L,w,sx*a,z,g,2.4,sx*cu)
        T=lambda x,y:(CX+sx*x,y); scroll(9,CY+47,3.0,-pi*.4,1,g,9,.85,1.3,1.4,T)
    lathe(CX,CY+37,13,[(6.9,0),(7,2.4),(6.5,3.3),(5.8,3.1),(5.5,1.5)],g); stone(CX,CY+37,15.6,5.8,pk,12); [bead(CX+math.cos(a)*6.1,CY+37+math.sin(a)*6.1,16.5,.72,gs) for a in np.linspace(0,2*pi,9)[:-1]]
    w=rr(CX-18.5,CY-11,37,32,8.5); inflate(w.buffer(5),11.4,3,g,.6,.35); plate(w.buffer(4).difference(w),12,18.6,1.6,g); row(w.buffer(2.1).exterior,.52,18.8,gs,2.2); fairy_px=fairy2; screen(w.buffer(.3),15.8,'star',.55)
    # 꼭대기: 이슬 보석과 고리
    y=CY-40; lathe(CX,y,11,[(5.9,0),(6,3.4),(5.5,4.4),(4.8,4.1),(4.6,2)],g); stone(CX,y,14.4,4.8,aq,12); [bead(CX+math.cos(a)*5.1,y+math.sin(a)*5.1,15.5,.62,gs) for a in np.linspace(0,2*pi,9)[:-1]]
    for q in(-.95,-.5,.5,.95): leaf(CX+q*3,y-2.5,9.5-abs(q)*2,3.6,pi+0*q-0 if 0 else q*.9,11.4,g,1.6,q*.35)
    ty=CY-65.4; torus(CX,ty,7,3.4,.95,g,(.25,.1,0)); torus(CX,ty-5.4,7.4,2.9,.75,gs,(1.05,.4,0)); chain([(CX,ty-8.2),(CX-11,ty-15),(CX-14,ty-25),(CX+1,ty-31),(CX+16,ty-25),(CX+14,ty-14),(CX+1.4,ty-8.2)],1.15,gs,5,2.5)
    torus(CX,CY+45.0,7,2.4,.65,gs,(.3,0,0)); bead(CX,CY+48.8,7.6,.9,gs); o=ball(X(CX),Y(CY+55.0),7*S,3.9*S,pe,48); o.scale=(1,1.18,1) if 0 else o.scale; leaf(CX,CY+58.2,-4.6,5,0,10.6,gs,.6) if 0 else None; torus(CX,CY+51.4,7,2.0,.55,gs,(pi/2.3,0,0)); pose(-11,10,-6,-3,.98); bpy.data.objects['E'].location.z=.75; area((-14,9,9),1.6,1500,col=(1,.96,.90))
def fairy2(pal):    # 단발에 꽃 한 송이. 동그란 양 갈래 머리는 쓰지 않음
    n=34; I=Image.new('RGBA',(n,n),(0,)*4); d=ImageDraw.Draw(I); wg,wg2,hr,hd,sk,dr,dd,ey,bl,go=pal
    for sx in(0,1):
        F=(lambda a:[(n-1-x if sx else x,y) for x,y in a]); d.polygon(F([(14,22),(10,11),(4,5),(0,6),(1,14),(5,20),(12,24)]),fill=wg); d.polygon(F([(13,24),(6,24),(3,28),(4,32),(8,31),(13,27)]),fill=wg); d.line(F([(12,20),(8,12),(3,8)]),fill=wg2); d.line(F([(11,25),(7,28)]),fill=wg2)
    d.polygon([(14,22),(19,22),(22,29),(20,28),(18,30),(16,28),(14,30),(12,28),(11,29)],fill=dr); d.line([(14,23),(19,23)],fill=dd); d.rectangle((14,30,15,32),fill=sk); d.rectangle((18,30,19,32),fill=sk); d.rectangle((11,23,12,25),fill=sk); d.rectangle((21,23,22,25),fill=sk)
    d.ellipse((7,4,26,21),fill=hr); d.rectangle((7,12,10,21),fill=hr); d.rectangle((23,12,26,21),fill=hr); d.line([(7,21),(10,21)],fill=hd); d.line([(23,21),(26,21)],fill=hd); d.rounded_rectangle((10,11,23,21),3,fill=sk); d.polygon([(9,13),(9,8),(24,8),(24,13),(19,11),(12,13)],fill=hr); d.line([(12,7),(15,6),(18,6)],fill=wg2)
    for x in(12,19): d.rectangle((x,14,x+2,17),fill=ey); d.point([(x,14),(x+1,14)],fill=(255,255,255)); d.point([(x+2,17)],fill=hd)
    d.rectangle((10,18,11,18),fill=bl); d.rectangle((22,18,23,18),fill=bl); d.point([(16,19),(17,19)],fill=dd)
    for x,y in((22,4),(24,6),(22,8),(20,6)): d.rectangle((x,y,x+1,y+1),fill=dr)
    d.rectangle((22,6,23,7),fill=go)
    a=np.asarray(I)[...,3]>0; ap=np.pad(a,1); q=np.pad(ap,1); e=(q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:])&~ap; B=np.zeros((n+2,n+2,4),'u1'); B[e]=(*ey,255); O=Image.fromarray(B); O.alpha_composite(I,(1,1)); return O
PAL['star']=((206,244,250),(255,255,255),(206,178,240),(150,116,204),(255,234,224),(255,140,176),(214,76,124),(66,44,92),(255,160,180),(255,222,130)); BG['star']=((92,184,232),(240,214,246))

def folded(fn,px,pz,deg):      # fn 이 만든 날개를 좌우로 나눠 앞으로 접음
    a=set(bpy.data.objects); fn(); bpy.context.view_layer.update(); new=[o for o in bpy.data.objects if o not in a and o.type in('MESH','CURVE') and o.location.z>-5]
    for sx in(1,-1):
        e=bpy.data.objects.new('W',None); bpy.context.scene.collection.objects.link(e); e.location=(sx*px*S,0,pz*S); e.rotation_euler=(0,-sx*math.radians(deg),0); W3.append(e)
        for o in new:
            c=np.mean([(o.matrix_world@Vector(b)).x for b in o.bound_box])
            if c*sx>0: o.parent=e; o.matrix_parent_inverse=mathutils.Matrix.Translation((-sx*px*S,0,-pz*S))
W3=[]; LT=[(-15,3,6),1300]
def lens(d,look=(0,0,0)):
    c=bpy.context.scene.camera; c.location=(0,-.6,d); c.rotation_euler=(math.atan(.6/d),0,0); c.data.angle=2*math.atan(H*S/2/d)*1.03; c.data.dof.focus_distance=d-3.6; c.data.dof.aperture_fstop=3.2
def case(G,sc_,th,cols,floor,glowc,wingc,main,sub,gold,heart=False):
    """두툼한 금 케이스 + 볼록한 레진 돔. G 는 레진이 앉는 자리의 외곽선"""
    global fairy_px
    W_=[(.03,.03,.035),(.10,.09,.09),(.55,.53,.52),(3.4,3.3,3.2),(1.1,1.05,1.0),(.06,.06,.07),(3.6,3.5,3.4),(1.7,1.7,1.75)]; st((.90,.895,.90),(1,1,1),(1,.95,.88),W_,.52,.40); s=bpy.context.scene; s.view_settings.look='AgX - Medium High Contrast'
    fm=bpy.data.materials['floor'].node_tree.nodes['Principled BSDF']; fm.inputs['Emission Strength'].default_value=0; fm.inputs['Roughness'].default_value=.5
    g=antique('au',gold[0],gold[1],.12,.34); gs=antique('as',gold[2],(.30,.12,.03),.08,.2); pe=mat('pe',(.80,.72,.69),.16,0,coat=1,sss=.2); pb=pe.node_tree.nodes['Principled BSDF']; pb.inputs['Thin Film Thickness'].default_value=380; pb.inputs['Thin Film IOR'].default_value=1.45
    m1=mat('m1',main,.012,0,metal=.62,coat=1); m2=mat('m2',sub,.012,0,metal=.62,coat=1); hw=(G.bounds[2]-G.bounds[0])/2; B=lambda k:G.buffer(k,quad_segs=16)
    wy=CY-10 if heart else CY-4; wx=hw-8
    def fw():
        wings(wx,wy,.80,8,aura('w',*wingc,1.22,.04,.015),g,1.1,4.2,.76,gs,0)
        for sx in(1,-1): q=blob([(CX+sx*(wx+x*.80),wy+y*.80) for x,y in UP]); shards(q.buffer(-2.5),8.4,10.4,36,2.2,8+sx,cols[:3]); row(q.exterior,.45,9.6,gs,2.3)
    folded(fw,wx,8,30)
    # 옆면: 단을 여러 번 준 금 테. 가운데 띠에 구슬과 보석을 박음
    for k,z0,z1,b in((1.5,-1,3,1.4),(5.2,1.5,6.5,2.0),(3.6,5.5,17,1.0),(6.2,15.5,20.5,2.1),(4.0,19,24,1.8)): plate(B(k).difference(B(-1.2)) if k!=1.5 else B(k),z0,z1,b,g)
    ex=B(4.6).exterior; n=int(ex.length/7.4)
    for i in range(n):
        p=ex.interpolate(i/n,normalized=True); q=ex.interpolate((i/n+.002)%1,normalized=True); an=math.atan2(q.y-p.y,q.x-p.x)
        if i%2: bead(p.x,p.y,11.3,2.2,pe)
        else:
            o=gem(X(p.x),Y(p.y),11.3*S,2.3*S,m2 if i%4 else m1,n=10,table=.5); nx,ny=math.sin(an),math.cos(an); v=Vector((nx,ny,0)); v=v if v.dot(Vector((X(p.x)-X(CX),Y(p.y)-Y(CY),0)))>0 else -v; o.rotation_mode='QUATERNION'; o.rotation_quaternion=v.to_track_quat('Z','Y'); o.location+=v*.05
    for z in(7.4,15.0): row(B(4.0).exterior,.55,z,gs,2.2)
    rope(B(1.9).exterior,.85,24.2,gs,4.2); row(B(6.2).exterior,.55,20.3,gs,2.3)
    # 레진 속: 필름 조각이 여러 깊이에 떠 있음
    plate(B(-.8),2.8,4,.3,glow(mat('bk',floor,.3,0,coat=1),glowc,.42)); w=rr(CX-sc_[0]/2,CY+sc_[2]-sc_[1]/2,sc_[0],sc_[1],sc_[3]); ring=G.buffer(-3)
    plate(B(-.6).difference(B(-2.4)),3,24.3,.3,glow(mat('ln',glowc,.3,0,coat=.6),glowc,.30))      # 안쪽 벽: 금이 누렇게 비치지 않게
    shards(ring,5,12,190,4.6,2,cols); shards(ring.difference(w.buffer(3)),12,25,70,3.6,5,cols); shards(G.buffer(-11).difference(w.buffer(2.5)),25,31,16,2.8,9,cols)
    rd=random.Random(6); zz=ring.difference(w.buffer(5))
    for _ in range(70):
        x,y=rd.uniform(CX-hw,CX+hw),rd.uniform(CY-hw,CY+hw)
        if zz.contains(Point(x,y)): bead(x,y,rd.uniform(10,26),rd.choice((.3,.45,.8)),pe if rd.random()<.5 else gs)
    for x,y,z,r in sc_[4]: inflate(spark(CX+x,CY+y,r),z,1.1,gs,.6)
    fairy_px=fairy2; plate(w.buffer(2.6),16,22.5,.8,glow(mat('st',glowc,.3,0,coat=.6),glowc,.35)); plate(w.buffer(3.4).difference(w),20,26.5,1.4,g); row(w.buffer(1.8).exterior,.5,26.6,gs,2.2); screen(w.buffer(.3),24.2,th,.60)
    rs=glassy('rs',(.985,.995,1),0,.0,1.30); rs.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1; inflate(B(-.3),20.5,24,rs,.55,.5)
    # 위아래 장식은 테를 타고 넘어감
    y0,y1=(CY-26 if heart else G.bounds[1]),G.bounds[3]
    def rosette(x,y,z,r,m,A,up):
        for a,L,wd in A:
            for sx in(1,-1): leaf(x+sx*1.2,y,L,wd,(sx*a if up else sx*a),z-1+abs(1.2-a)*1.5,g,2.8,-sx*.5)
        lathe(x,y,z,[(r+1.2,0),(r+1.3,3),(r+.8,4),(r+.1,3.8),(r-.2,2)],g); stone(x,y,z+3.4,r+.1,m,12); [bead(x+math.cos(a)*(r+.4),y+math.sin(a)*(r+.4),z+4.4,.75,gs) for a in np.linspace(0,2*pi,9)[:-1]]
    rosette(CX,y0-1.5,28 if heart else 23,4.8 if heart else 5.4,m1,((1.25,17,7),(.72,14,6.5),(.24,12,5.5)),True)
    rosette(CX,y1-(3 if heart else -1),23.4,4.4,m2,((1.30,22,8),(.82,14,6.5)),True)
    for sx in(1,-1):   # 테 위에 얹힌 꽃과 진주
        a=.62 if not heart else .9; q=B(3).exterior; p=q.interpolate(q.project(Point(CX+sx*hw*math.cos(a)*1.2,CY+hw*math.sin(a)*1.0)))
        for k in range(5): leaf(p.x,p.y,5.6,4.2,k*2*pi/5+.3,24.6,gs,1.6)
        bead(p.x,p.y,26.6,1.7,pe)
    ty=y0-13; torus(CX,ty,20,4.2,1.25,g,(.35,.15,0)); torus(CX,ty-6.6,20,3.4,.9,gs,(1.05,.4,0)); ballz=20; chain([(CX,ty-10),(CX-11,ty-16),(CX-14,ty-26),(CX+1,ty-32),(CX+16,ty-26),(CX+14,ty-15),(CX+1.4,ty-10)],1.3,gs,ballz,2.5)
    by=y1+7; torus(CX,by,16,2.4,.7,gs,(.3,0,0)); bead(CX,by+3.8,16.4,1,gs); ball(X(CX),Y(by+10),16*S,4.4*S,pe,48); lathe(CX,by+5.6,16,[(2.2,-.9),(2.3,0),(1.6,.9)],gs)
    lens(30)
def flag(*P):        # 화면에 비치는 조명만 반사에서 뺌 (사진관에서 가림막 치듯이)
    for o in bpy.data.objects:
        if o.type=='LIGHT' and any((o.location-Vector(p)).length<.1 for p in P): o.visible_glossy=False
AU=((1,.60,.20),(.13,.04,.006),(1,.66,.27)); RG=((1,.52,.33),(.15,.035,.012),(1,.60,.42))
def tilt(rx,ry,rz,dx,dy,k,z=3.2):
    e=bpy.data.objects.new('E',None); bpy.context.scene.collection.objects.link(e); bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        if (o.type in('MESH','CURVE') or o in W3) and not o.name.startswith('floor') and o.parent is None: o.parent=e
    e.rotation_mode='XYZ'; e.rotation_euler=(math.radians(rx),math.radians(ry),math.radians(rz)); e.scale=(k,)*3; e.location=(dx*S,dy*S,z); area(LT[0],1.5,LT[1],col=(1,.96,.90))
def orb():          # 5 오로라 구슬
    case(Point(CX,CY).buffer(33,quad_segs=48),(36,30,1,8,((-22,-14,27,4),(23,12,26,3.4),(19,-20,25,2.6),(-24,12,22,2.4))),'star',((.42,.84,1),(1,.60,.86),(.68,.70,1),(.55,1,.92),(.90,.97,1)),(.60,.90,1),(.45,.82,1),((.72,.95,1),(.86,.84,1),(1,.74,.90)),(.05,.45,.95),(.95,.05,.30),AU); tilt(-27,25,-9,-3,-2,.97); flag((5,15,6),(11,3,12))
def heartc():       # 6 오로라 하트
    H_=hrt(CX,CY,37).buffer(-2).buffer(3,quad_segs=12); case(H_,(33,27,-.5,8,((-24,-14,26,3.6),(25,-9,25,3),(-4,20,25,3.2),(9,18,22,2.2))),'rose',((1,.55,.80),(.62,.82,1),(1,.78,.90),(.82,.66,1),(1,.93,.96)),(1,.62,.82),(1,.42,.70),((1,.80,.90),(.90,.82,1),(.70,.92,1)),(.95,.03,.26),(.10,.55,.95),AU,True); tilt(-25,-26,8,1.5,-2,.95); flag((5,15,6),(-9,10,15))
PAL['rose']=((255,214,236),(255,255,255),(255,190,130),(206,120,72),(255,234,222),(140,150,255),(84,84,214),(92,36,70),(255,150,170),(255,232,140)); BG['rose']=((255,150,190),(255,230,226))
if __name__=='__main__': globals()[NAME](); lightpass(); render('y_'+NAME)
