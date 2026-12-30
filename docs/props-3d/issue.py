# 학생증 발급 장면: 나무 도장(기울기마다) · 인주 · 펜. 책상을 24도 비스듬히 내려다본 카메라. python3 issue.py stamp|pad|pen
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bgm import *
from mathutils import Matrix
T='issue/'; TILT=math.radians(24)
def cam(w,h,res,spp=48):
    s=reset(w,h,spp=spp,res=res); c=s.camera; c.location=(0,-math.sin(TILT)*50,math.cos(TILT)*50); c.rotation_euler=(TILT,0,0); lights(.95); return s
def lathe(P,m,n=72):
    V=[(r*math.cos(a),r*math.sin(a),z) for r,z in P for a in np.linspace(0,2*pi,n+1)[:-1]]; F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)]; return mesh('l',V,F,m)
def smoothp(P,k=8):       # 점들을 부드러운 곡선으로
    from scipy.interpolate import PchipInterpolator
    P=np.array(P,float); t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; q=np.linspace(0,t[-1],len(P)*k); return list(zip(PchipInterpolator(t,P[:,0])(q),PchipInterpolator(t,P[:,1])(q)))
def wood(name,a,b,rough=.22):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; B=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2.6,2.6,.32); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.4; no.inputs['Detail'].default_value=8; no.inputs['Distortion'].default_value=1.4
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.34; e[0].color=(*b,1); e[1].position=.68; e[1].color=(*a,1); nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],no.inputs[0]); nt.links.new(no.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],B.inputs['Base Color']); B.inputs['Roughness'].default_value=rough; B.inputs['Coat Weight'].default_value=1; B.inputs['Coat Roughness'].default_value=.06; return m
gold=lambda: mat('gd',(.93,.66,.36),.18,0,metal=1)
def body():
    w=wood('w1',(.46,.15,.075),(.22,.055,.03)); g=gold(); rub=mat('rub',(.52,.03,.05),.55,0,coat=.25)
    slab(rr(0,0,1.86,1.86,.1),0,.16,.03,rub); slab(rr(0,0,2.06,2.06,.16),.15,.86,.09,w); slab(rr(0,0,1.62,1.62,.2),1.0,.08,.03,g)
    lathe(smoothp([(.60,1.05),(.62,1.2),(.40,1.42),(.30,1.75),(.34,2.15),(.56,2.6),(.70,3.02),(.66,3.4),(.42,3.68),(.02,3.76)]),w); lathe(smoothp([(.40,1.30),(.50,1.36),(.50,1.46),(.38,1.52)]),g)
    h=slab(heart(0,0,.30),0,.07,.025,g); h.rotation_euler=(pi/2,0,0); h.location=(0,-1.035,.58)
def stamp():
    A=[24,14,6,0,-4,4,-12,-24]
    for i,a in enumerate(A):
        cam(5.4,5.4,420,40); body(); e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e); bpy.context.view_layer.update()
        for o in list(bpy.data.objects):
            if o.type in('MESH','CURVE'): o.parent=e
        r=math.radians(a); e.rotation_euler=(-abs(r)*.45,r,0); px=.98*(1 if a>0 else -1)*(abs(a)<6 and a!=0); e.location=(px-px*math.cos(r),0,px*math.sin(r)) if px else (0,0,0)
        go(f'st{i}',5.4,5.4,420)
def pad():
    cam(5.4,4.4,520,56); ti=mat('ti',(.90,.62,.70),.22,0,metal=.55,coat=1); ink=mat('ink',(.50,.006,.018),.30,0,coat=.7,bump='14'); g=gold()
    slab(C(0,0,2.0),0,.62,.12,ti); slab(C(0,0,2.03).difference(C(0,0,1.72)),.5,.2,.07,g); slab(C(0,0,1.74),.50,.17,.05,ink); go('pad',5.4,4.4,520)
def pen():        # 촉이 그림 왼쪽 아래. 들고 쓰는 각도
    cam(9,9,640,56); pk=shell('pk',(.96,.52,.68),.12); g=gold(); wh=shell('wh',(.96,.93,.94)); dk=mat('dk',(.05,.04,.05),.3,0,coat=.5)
    ob=[lathe(smoothp([(.02,0),(.05,.05),(.07,.25)]),dk),lathe(smoothp([(.07,.22),(.17,.62),(.24,.95)]),g),lathe(smoothp([(.24,.95),(.33,1.3),(.36,2.2),(.37,4.6)]),pk),lathe(smoothp([(.37,4.58),(.42,4.64),(.42,4.86),(.37,4.92)]),g),lathe(smoothp([(.37,4.9),(.39,6.2),(.37,8.2),(.30,8.6),(.02,8.7)]),wh),lathe(smoothp([(.34,8.3),(.38,8.36),(.36,8.5),(.2,8.68),(.02,8.76)]),g)]
    c=slab(rr(0,0,.17,2.5,.08),0,.09,.04,g); c.rotation_euler=(pi/2,0,0); c.location=(0,-.47,7.0); ob.append(c)
    e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e); bpy.context.view_layer.update()
    for o in ob: o.parent=e
    e.rotation_euler=(math.radians(-44),math.radians(33),0); e.location=(-3.6,-3.6,0); go('pen',9,9,640)
    from bpy_extras.object_utils import world_to_camera_view as wc
    v=wc(bpy.context.scene,bpy.context.scene.camera,Vector((-3.6,-3.6,0))); print('TIP',v.x,1-v.y)
import bgm; bgm.T=T
if __name__=='__main__': globals()[sys.argv[1]]()
