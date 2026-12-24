# 키링을 각도별로 뽑기 (배경 투명). python3 spin.py <orb|heartc> <폭> <샘플> <각도,각도..>
import sys
ANG=[float(a) for a in sys.argv.pop().split(',')]
exec(open('y2k.py').read().split("if __name__=='__main__'")[0])
import json,cv2
from bpy_extras.object_utils import world_to_camera_view as wcv
from scipy.optimize import least_squares
BLANK_=True; tilt=lambda *a,**k:None; flag=lambda *a:None; pose=lambda *a,**k:None
globals()[NAME](); s=bpy.context.scene; c=s.camera
for o in list(bpy.data.objects):
    if o.name.startswith('floor'): bpy.data.objects.remove(o)
e=bpy.data.objects.new('E',None); s.collection.objects.link(e); bpy.context.view_layer.update()
wing=[o for o in bpy.data.objects if o.parent in W3]; body=[o for o in bpy.data.objects if o.type in('MESH','CURVE') and o not in wing]
for o in list(bpy.data.objects):
    if (o.type in('MESH','CURVE') or o in W3) and o.parent is None: o.parent=e
NEW={'compact':(-.7,.34),'jelly':(-1.2,.46),'chrome':(-1.2,1.0),'perfume':(-1.4,.40)}
if NAME in NEW: s.world.node_tree.nodes['Background'].inputs[1].default_value=NEW[NAME][1]
else: world([(.34,.27,.24),(.42,.36,.33),(.7,.66,.64),(3.4,3.3,3.2),(1.2,1.15,1.1),(.30,.25,.25),(3.6,3.5,3.4),(1.9,1.9,1.95)],.62)
area((-15,3,6),1.5,1100,col=(1,.96,.90)); area((0,-13,5),5,700,col=(1,.94,.90)); area((15,-3,5),2.4,800,col=(1,.93,.88)); area((-14,-6,4),2.4,500,col=(.95,.95,1)); lightpass(); e.scale=(.86,)*3; DY=NEW.get(NAME,(-1.4,))[0]; e.location=(0,DY,0)
lens(30); c.data.dof.use_dof=False; s.render.film_transparent=True; s.cycles.film_transparent_glass=True; s.cycles.film_transparent_roughness=.15; s.render.use_persistent_data=True; s.cycles.samples=SPP
s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; L=[o for o in bpy.data.objects if o.type=='LIGHT']; bg=s.world.node_tree.nodes['Background']; k0=bg.inputs[1].default_value
scr=[o for o in bpy.data.objects if o.name.startswith('scr')][0]; me=scr.data; uvm=bpy.data.materials.new('uv'); uvm.use_nodes=True; nt=uvm.node_tree; em=N(nt,'ShaderNodeEmission'); uvn=N(nt,'ShaderNodeTexCoord'); sx=N(nt,'ShaderNodeSeparateXYZ'); co=N(nt,'ShaderNodeCombineColor'); co.inputs[2].default_value=1
nt.links.new(uvn.outputs['UV'],sx.inputs[0]); nt.links.new(sx.outputs[0],co.inputs[0]); nt.links.new(sx.outputs[1],co.inputs[1]); nt.links.new(co.outputs[0],em.inputs[0]); nt.links.new(em.outputs[0],[q for q in nt.nodes if q.type=='OUTPUT_MATERIAL'][0].inputs[0]); m0=me.materials[0]
glowm=[(m,m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value) for m in bpy.data.materials if m.use_nodes and m.node_tree.nodes.get('Principled BSDF')]
rx=s.render.resolution_x; ry=s.render.resolution_y; meta=f'fr2/{NAME}.json'; M=json.load(open(meta)) if os.path.exists(meta) else {}; hw=[abs(w.location.x) for w in W3][0]
EXP=dict(compact=-.42,jelly=-.35,chrome=.35,perfume=-.35).get(NAME,.42)
def shot(fn): s.render.filepath=os.path.abspath(fn); bpy.ops.render.render(write_still=True)
for a in ANG:
    e.rotation_euler=(math.radians(-19),math.radians(a),0); bpy.context.view_layer.update(); t='%+05.1f'%a
    H_=[list(wcv(s,c,e.matrix_world@Vector((q*hw,Y(CY-4),W3[0].location.z)))[:2]) for q in(-1,1)]
    # 액정이 유리 너머로 보이는 자리: 색으로 좌표를 적어 읽어 냄
    me.materials[0]=uvm; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; bg.inputs[1].default_value=0; s.cycles.use_denoising=False; s.cycles.samples=16; s.render.resolution_x=300; s.render.resolution_y=360; s.render.image_settings.color_depth='16'
    for o in L+wing: o.hide_render=True
    for m,_ in glowm: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    shot(f'fr2/{NAME}_uv.png'); U=cv2.imread(f'fr2/{NAME}_uv.png',-1).astype(float)/65535; bb=U[...,0]; ok=bb>.80; yy,xx=np.nonzero(ok); u=U[ok][:,2]/bb[ok]; v=1-U[ok][:,1]/bb[ok]; x=(xx+.5)/300; y=(yy+.5)/360
    A=np.stack([np.ones_like(u),u,v,u*v,u*u,v*v,u*u*v,u*v*v],1); fit=[least_squares(lambda p,q=q:A@p-q,np.linalg.lstsq(A,q,rcond=None)[0],loss='soft_l1',f_scale=.002).x for q in(x,y)]; err=np.median(np.hypot(A@fit[0]-x,A@fit[1]-y))
    M[t]=dict(uv=[f.tolist() for f in fit],hinge=H_,err=err); json.dump(M,open(meta,'w'))
    me.materials[0]=m0; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=EXP; bg.inputs[1].default_value=k0; s.cycles.use_denoising=True; s.cycles.samples=SPP; s.render.resolution_x=rx; s.render.resolution_y=ry; s.render.image_settings.color_depth='8'
    for m,q in glowm: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=q
    for o in L: o.hide_render=False
    shot(f'fr2/{NAME}_b{t}.png')
    for o in wing: o.hide_render=False
    for o in body: o.hide_render=True
    shot(f'fr2/{NAME}_w{t}.png')
    for o in body: o.hide_render=False
    print('DONE',t,len(u),round(err*300,3),flush=True)
