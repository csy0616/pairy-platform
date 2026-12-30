# 다이어리 BGM 플레이어: 휴대용 CD 플레이어 · 막대 mp3 · 턴테이블 바늘. python3 bgm.py cd|mp3|arm
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import bpy
from shapely.geometry import Point,box
from PIL import Image
T='bgm/'
def slab(poly,z,d,bev,m,seg=5):
    bev=min(bev,d*.49)
    P=poly.buffer(-bev); c=bpy.data.curves.new('s','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=max(0,d/2-bev); c.bevel_depth=bev; c.bevel_resolution=seg
    for r in[P.exterior,*P.interiors]:
        p=list(r.coords)[:-1]; s=c.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True
        for i,(x,y,*_) in enumerate(p): s.points[i].co=(x,y,0,1)
    o=bpy.data.objects.new('s',c); o.location=(0,0,z+d/2); bpy.context.scene.collection.objects.link(o); c.materials.append(m)
    for s in c.splines: s.use_smooth=True
    return o
rr=lambda x,y,w,h,r: box(x-w/2+r,y-h/2+r,x+w/2-r,y+h/2-r).buffer(r,quad_segs=24)
C=lambda x,y,r: Point(x,y).buffer(r,quad_segs=48)
def tube(P,r,m):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True; s=c.splines.new('BEZIER'); s.bezier_points.add(len(P)-1)
    for b,p in zip(s.bezier_points,P): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def heart(x,y,k):
    from shapely.geometry import Polygon
    return Polygon([(x+k*16*math.sin(t)**3/16,y+k*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16) for t in np.linspace(0,2*pi,90)[:-1]]).buffer(k*.06)
def pic(name,w,h,z,cx=0,cy=0,rough=.12,em=.0,coat=.5):
    m=bpy.data.materials.new('p'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; i=nt.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath(name)); uvn=nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map='UVMap'; nt.links.new(uvn.outputs[0],i.inputs[0]); nt.links.new(i.outputs[0],b.inputs['Base Color']); nt.links.new(i.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat
    if em: nt.links.new(i.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em
    me=bpy.data.meshes.new('p'); me.from_pydata([(cx-w/2,cy-h/2,z),(cx+w/2,cy-h/2,z),(cx+w/2,cy+h/2,z),(cx-w/2,cy+h/2,z)],[],[(0,1,2,3)]); u=me.uv_layers.new(name='UVMap')
    u.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); me.update()
    o=bpy.data.objects.new('p',me); me.materials.append(m); bpy.context.scene.collection.objects.link(o)
shell=lambda n,c,r=.16: mat(n,c,r,0,coat=1,sss=.12)
chrome=lambda: mat('ch',(.82,.80,.83),.12,0,metal=1)
def glass(n,c=(1,1,1),a=.12):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; o=nt.nodes['Material Output']; nt.nodes.remove(nt.nodes['Principled BSDF']); g=nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.05; t=nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(*c,1); f=nt.nodes.new('ShaderNodeLayerWeight'); f.inputs[0].default_value=a; x=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(f.outputs[0],x.inputs[0]); nt.links.new(t.outputs[0],x.inputs[1]); nt.links.new(g.outputs[0],x.inputs[2]); nt.links.new(x.outputs[0],o.inputs[0]); return m
def dome2(R,h,z,m):
    n=40;V=[];F=[]
    for i in range(n+1):
        r=R*i/n; zz=z+h*math.sqrt(max(0,1-(r/R)**2*.94))
        for j in range(96): a=j*2*pi/96; V.append((r*math.cos(a),r*math.sin(a),zz))
    for i in range(n):
        for j in range(96): F.append((i*96+j,(i+1)*96+j,(i+1)*96+(j+1)%96,i*96+(j+1)%96))
    return mesh('d',V,F,m)
def cdtex():
    n=900; y,x=np.mgrid[0:n,0:n]; a=np.arctan2(y-n/2,x-n/2); r=np.hypot(x-n/2,y-n/2)/(n/2); base=np.array([.86,.84,.88]); im=np.zeros((n,n,4)); im[...,:3]=base
    for c0,w,s in((.6,.62,.75),(-2.5,.62,.75),(2.0,.36,.45),(-1.15,.36,.45)):       # 빛이 갈라지는 자리
        d=(a-c0+pi)%(2*pi)-pi; h=np.clip(d/w,-1,1)*.5+.5; k=(np.clip(1-np.abs(d)/w,0,1)**.8*s)[...,None]; hue=(h*5+r*.8)[...,None]+np.array([0,4,2])[None,None]; col=np.clip(np.abs((hue%6)-3)-1,0,1)*.50+.52; im[...,:3]=im[...,:3]*(1-k)+col*k
    im[...,3]=(r<.985)&(r>.2); Image.fromarray((np.clip(im,0,1)*255).astype('u1')).resize((n,n)).save(T+'cdtex.png')
def go(name,w,h,res,spp=56):
    s=bpy.context.scene; s.render.filepath=os.path.abspath(T+name+'.png'); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; bpy.ops.render.render(write_still=True)
def start(w,h,res): 
    s=reset(w,h,spp=56,res=res); lights(.92); s.cycles.use_denoising=True; return s
def cd():
    cdtex(); start(12,12,720); pk=shell('pk',(.96,.60,.74)); wh=shell('wh',(.93,.90,.93)); ch=chrome()
    slab(C(0,0,5.55).union(rr(0,-4.9,4.6,1.7,.7)),0,1.0,.42,pk); slab(C(0,0,5.0).difference(C(0,0,4.62)),.9,.34,.12,ch); slab(C(0,0,4.66),.7,.2,.05,wh)
    slab(C(0,0,4.25),.98,.1,.03,wh); slab(C(0,0,.82),1.0,.3,.12,wh); slab(C(0,0,.34),1.2,.18,.08,ch)
    dome2(4.72,.75,1.18,glass('gl',a=.10)); slab(rr(0,-5.05,1.9,.62,.3),.95,.3,.12,wh)
    for x,k in((-1.6,.2),(1.6,.2)): slab(C(x,-5.02,.24),.95,.26,.1,ch)
    slab(heart(0,-5.0,.17),1.22,.1,.03,pk); go('cd',12,12,720)
def tri(x,y,k): 
    from shapely.geometry import Polygon
    return Polygon([(x-k*.8,y-k),(x-k*.8,y+k),(x+k,y)]).buffer(k*.12)
def mp3(part='body'):   # 몸통과 단추를 따로 뽑아서 화면에서 정말로 눌리게
    start(16.6,4.3,980); li=shell('li',(.78,.70,.95)); pk=shell('pk',(.98,.46,.68)); ch=chrome(); wh=shell('wh',(.95,.93,.96)); dk=mat('dk',(.34,.28,.44),.4,0)
    if part=='body':
        G=rr(-.15,0,15.7,3.8,1.25); slab(G,0,1.3,.55,li); slab(G.buffer(-.5).difference(G.buffer(-.66)),1.24,.1,.03,ch)
        lcd=rr(-2.35,0,9.4,2.35,.4); slab(lcd.buffer(.2).difference(lcd),1.15,.3,.06,ch); slab(lcd,1.12,.1,.02,dk)
        for q in(heart(4.1,.02,.80),C(5.9,.66,.50),C(5.9,-.66,.50)): slab(q.buffer(.13),1.2,.12,.03,dk)
    if part=='heart': slab(heart(4.1,.02,.80),1.2,.46,.18,pk)
    if part=='next': slab(C(5.9,.66,.50),1.2,.38,.15,wh); [slab(tri(x,.66,.17),1.55,.05,.015,pk) for x in(5.8,6.06)]
    if part=='list': slab(C(5.9,-.66,.50),1.2,.38,.15,wh); [slab(rr(5.9,y,.46,.11,.05),1.55,.05,.015,pk) for y in(-.50,-.66,-.82)]
    go('mp3-'+part,16.6,4.3,980)
def arm():
    start(6,10,420); ch=chrome(); wh=shell('wh',(.95,.92,.95)); pk=shell('pk',(.95,.50,.68))
    slab(C(1.7,3.4,1.0),0,.5,.2,wh); slab(C(1.7,3.4,.62),.45,.5,.2,ch); tube([(1.7,4.6,1.1),(1.7,3.4,1.15),(1.75,.4,1.15),(1.2,-2.0,1.0),(-.3,-3.4,.75)],.13,ch); tube([(1.7,4.3,1.1),(1.7,4.85,1.1)],.42,ch)
    o=slab(rr(0,0,.72,1.5,.16),.45,.42,.12,pk); o.rotation_euler=(0,0,-.80); o.location.x=-.62; o.location.y=-3.72; go('arm',6,10,420)
if __name__=='__main__': globals()[sys.argv[1]](*sys.argv[2:])
