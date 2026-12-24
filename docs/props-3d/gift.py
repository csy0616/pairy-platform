# 기념일 선물 상자: 몸통과 뚜껑(리본까지)을 따로. python3 gift.py xmas|love|white|party|moon box|lid
import sys,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
name,part=sys.argv[1:3]
C={'xmas':((.42,.012,.03),(.93,.86,.74)),'love':((.95,.36,.52),(.62,.01,.07)),'white':((.93,.92,.90),(.36,.74,.70)),'party':((.60,.47,.88),(.98,.80,.42)),'moon':((.05,.09,.27),(.86,.60,.25))}[name]
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
s.render.engine='CYCLES'; s.cycles.samples=72; s.cycles.use_denoising=True; s.render.film_transparent=True
s.render.resolution_x=760; s.render.resolution_y=820; s.view_settings.view_transform='Standard'; s.cycles.max_bounces=6
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.97,.98,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
def mat(c,rough,sheen=0,metal=0,coat=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for k,v in (('Base Color',(*c,1)),('Roughness',rough),('Sheen Weight',sheen),('Metallic',metal),('Coat Weight',coat)): b.inputs[k].default_value=v
    return m
paper=mat(C[0],.46,.15,0,.25); sat=mat(C[1],.26,.6,.12,.2); inn=mat(tuple(x*.35 for x in C[0]),.8)
def box(x,y,z,sx,sy,sz,m,bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(scale=True)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def area(loc,size,e,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=e; l.color=c; o=bpy.data.objects.new('l',l); o.location=loc; s.collection.objects.link(o)
    o.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-4,-5,6),3,400); area((5,-3,4),2.5,140,(1,.9,.92)); area((0,5,5),3,180)
def ribbon(pts,width,thick=.028,side=False):
    # 넓은 띠: 중심선을 따라 폭을 y 로
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    sp.use_endpoint_u=True; sp.order_u=4; cu.resolution_u=24; o=bpy.data.objects.new('r',cu); s.collection.objects.link(o)
    pr=bpy.data.curves.new('p','CURVE'); pr.dimensions='2D'; q=pr.splines.new('POLY'); q.points.add(3)
    for pt,(a,b) in zip(q.points,((-thick,-width/2),(thick,-width/2),(thick,width/2),(-thick,width/2))): pt.co=((b,a,0,1) if side else (a,b,0,1))
    q.use_cyclic_u=True; po=bpy.data.objects.new('po',pr); s.collection.objects.link(po); cu.bevel_mode='OBJECT'; cu.bevel_object=po; o.data.materials.append(sat); return o
Hb=1.75
if part=='box':
    for x,y,sx,sy in ((0,-1.2,2.5,.08),(0,1.2,2.5,.08),(-1.21,0,.08,2.42),(1.21,0,.08,2.42)): box(x,y,Hb/2,sx,sy,Hb,paper,.03)
    box(0,0,.06,2.4,2.4,.08,inn); box(0,0,1.0,2.3,2.3,.02,inn)
    for x,y,sx,sy in ((0,-1.255,.46,.03),(-1.265,0,.03,.46)): box(x,y,Hb/2,sx,sy,Hb+.004,sat,.012)
else:
    z=Hb+.12; box(0,0,z,2.74,2.74,.52,paper,.06)
    box(0,0,z+.012,.47,2.77,.53,sat,.05); box(0,0,z+.012,2.77,.47,.53,sat,.05)
    t=z+.28
    for sx in(1,-1):
        for tilt,sc in((0,1.0),(.62,.74)):
            p=[(0,0,.05),(.35*sx,0,.42),(.95*sx,0,.86),(1.32*sx,0,.62),(1.18*sx,0,.18),(.55*sx,0,.06),(0,0,.08)]
            o=ribbon([(a*sc,b,c*sc) for a,b,c in p],.46,side=True); o.location=(0,0,t); o.rotation_euler=(0,0,-.32+(tilt*1.55))
        p=[(0,0,.08),(.4*sx,-.35,.12),(.8*sx,-.9,.06),(1.0*sx,-1.42,-.05),(1.12*sx,-1.62,-.5),(1.05*sx,-1.68,-.95)]
        ribbon([(a,b,c) for a,b,c in p],.34).location=(0,0,t)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.27,location=(0,0,t+.2),segments=40,ring_count=24); o=bpy.context.object; o.scale=(1,.85,.8); o.data.materials.append(sat); bpy.ops.object.shade_smooth()
cam=bpy.data.cameras.new('c'); cam.lens=62; co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); co.location=(-3.4,-7.6,5.6); co.rotation_euler=(Vector((0,0,1.32))-co.location).to_track_quat('-Z','Y').to_euler(); s.camera=co
s.render.filepath=os.path.abspath(f'gift/{name}-{part}.png'); bpy.ops.render.render(write_still=True)
