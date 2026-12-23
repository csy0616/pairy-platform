import bpy, math, random, sys, os, numpy as np
from mathutils import Vector
pi=math.pi
def reset(w,h,cam=10.0,spp=72,res=700):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.transparent_max_bounces=24; c.use_adaptive_sampling=True; c.adaptive_threshold=.02
    s.render.film_transparent=True; s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    s.render.resolution_x=res; s.render.resolution_y=int(res*h/w); s.render.threads_mode='FIXED'; s.render.threads=2
    cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=max(w,h); cd.clip_end=200; o=bpy.data.objects.new('c',cd); o.location=(0,0,50); s.collection.objects.link(o); s.camera=o
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(1,.98,.985,1); w_.node_tree.nodes['Background'].inputs[1].default_value=.34
    nt=w_.node_tree; bg=nt.nodes['Background']; lp=nt.nodes.new('ShaderNodeLightPath'); tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; ad=nt.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.55
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp; e.elements[0].position=.0; e.elements[0].color=(.25,.23,.25,1); e.elements[1].position=1; e.elements[1].color=(2.3,2.25,2.3,1)
    for p,c in((.32,.12),(.46,2.6),(.58,1.5),(.72,.35),(.84,2.4)): q=e.elements.new(p); q.color=(c,c*.97,c,1)
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(1,.98,.985,1)
    nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(tc.outputs['Generated'],no.inputs[0]); nt.links.new(no.outputs[0],ad.inputs[0]); nt.links.new(sx.outputs[2],ad.inputs[2]); ad2=nt.nodes.new('ShaderNodeMath'); ad2.operation='SUBTRACT'; ad2.inputs[1].default_value=.27; nt.links.new(ad.outputs[0],ad2.inputs[0]); nt.links.new(ad2.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],mx.inputs[7]); nt.links.new(lp.outputs['Is Glossy Ray'],mx.inputs[0]); nt.links.new(mx.outputs[2],bg.inputs[0])
    vl=s.view_layers[0]; a=vl.aovs.add(); a.name='tint'; a.type='VALUE'
    return s
def area(loc,size,power,look=(0,0,0),sy=None,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.energy=power; l.size=size; l.color=col
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def lights(k=1.13):
    area((-6,8,13),3.2,900*k); area((8,5,9),1.2,330*k,sy=9); area((-9,-5,8),1.2,240*k,sy=8); area((0,-10,7),8,90*k)
def N(nt,t,**kw):
    n=nt.nodes.new(t)
    for a,b in kw.items(): setattr(n,a,b)
    return n
def mat(name,col=(.86,.86,.86),rough=.4,tint=0,tex=None,alpha=None,coat=0,metal=0,aniso=0,sheen=0,bump=None,trans=0,ior=1.45,sss=0,repeat=1,alphamul=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; I=b.inputs; L=nt.links
    I['Base Color'].default_value=(*col,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.04; I['IOR'].default_value=ior
    I['Anisotropic'].default_value=aniso; I['Sheen Weight'].default_value=sheen; I['Transmission Weight'].default_value=trans; I['Subsurface Weight'].default_value=sss
    if sss: I['Subsurface Scale'].default_value=.2
    ao=N(nt,'ShaderNodeOutputAOV'); ao.aov_name='tint'; ao.inputs['Value'].default_value=tint
    uv=N(nt,'ShaderNodeUVMap')
    if tex:
        for suf,sock in(('',I['Base Color']),('_m',ao.inputs['Value'])):
            i=N(nt,'ShaderNodeTexImage'); i.image=bpy.data.images.load(os.getcwd()+f'/tex/{tex}{suf}.png'); i.interpolation='Smart'; i.image.colorspace_settings.name='Non-Color' if suf else 'sRGB'
            if not suf: i.image.colorspace_settings.name='Non-Color'
            L.new(uv.outputs[0],i.inputs[0]); L.new(i.outputs[0],sock)
    if alpha:
        i=N(nt,'ShaderNodeTexImage'); i.image=bpy.data.images.load(os.getcwd()+f'/tex/{alpha}.png'); i.image.colorspace_settings.name='Non-Color'; L.new(uv.outputs[0],i.inputs[0])
        L.new(i.outputs[0],I['Alpha']); ma=N(nt,'ShaderNodeMath',operation='MULTIPLY'); L.new(i.outputs[0],ma.inputs[0]); ma.inputs[1].default_value=tint; L.new(ma.outputs[0],ao.inputs['Value'])
        bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.03; L.new(i.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],I['Normal'])
    elif alphamul<1: I['Alpha'].default_value=alphamul
    if aniso:
        tg=N(nt,'ShaderNodeTangent',direction_type='UV_MAP'); L.new(tg.outputs[0],I['Tangent'])
    if bump:   # ('satin'|'gros')
        mp=N(nt,'ShaderNodeMapping'); L.new(uv.outputs[0],mp.inputs[0]); bp=N(nt,'ShaderNodeBump')
        if bump=='gros':
            wv=N(nt,'ShaderNodeTexWave',bands_direction='Y'); wv.inputs['Scale'].default_value=9; L.new(uv.outputs[0],wv.inputs[0]); L.new(wv.outputs[1],bp.inputs['Height']); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.02
        elif bump=='satin':
            mp.inputs['Scale'].default_value=(160,5,1); no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1; L.new(mp.outputs[0],no.inputs[0]); L.new(no.outputs[0],bp.inputs['Height']); bp.inputs['Strength'].default_value=.3; bp.inputs['Distance'].default_value=.02
        else:
            no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=float(bump); tc=N(nt,'ShaderNodeTexCoord'); L.new(tc.outputs['Object'],no.inputs[0]); L.new(no.outputs[0],bp.inputs['Height']); bp.inputs['Strength'].default_value=.15; bp.inputs['Distance'].default_value=.02
        L.new(bp.outputs[0],I['Normal'])
    return m
satin=lambda n='satin',col=(.8,.8,.8),t=1,**k: mat(n,col,.3,t,aniso=.8,sheen=.1,bump='satin',ior=1.75,**k)
cloth=lambda tex: mat(tex,rough=.62,tex=tex,sheen=.2,bump='gros')
def mesh(name,V,F,m,uv=None,smooth=True,thick=0,sub=0):
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); 
    if uv:
        u=me.uv_layers.new()
        for p in me.polygons:
            for li,vi in zip(p.loop_indices,p.vertices): u.data[li].uv=uv[vi]
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me); me.materials.append(m); bpy.context.scene.collection.objects.link(o)
    if thick: md=o.modifiers.new('t','SOLIDIFY'); md.thickness=thick; md.offset=0
    if sub: md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=sub
    return o
def grid(name,fn,nu,nv,m,uvs=(1,1),**k):
    """fn(u,v)->(x,y,z), u=폭 0..1, v=길이 0..1"""
    V=[];U=[];F=[]
    for j in range(nv+1):
        for i in range(nu+1):
            a,b=i/nu,j/nv; V.append(fn(a,b)); U.append((a*uvs[0],b*uvs[1]))
    for j in range(nv):
        for i in range(nu):
            p=j*(nu+1)+i; F.append((p,p+1,p+nu+2,p+nu+1))
    return mesh(name,V,F,m,U,**k)
def rot(x,y,a): return x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)
def loopribbon(a,R,w,z,H,m,seed=0,skew=0,flare=.0,thick=.012,r0=.3):
    """중심에서 나갔다 되돌아오는 리본 고리"""
    r=random.Random(seed); tw=(r.random()-.5)*.25; am=.05+.05*r.random(); ph=r.random()*6
    # 길이 방향 단면: 아래로 나가 둥글게 돌아 위로 들어옴
    pts=[]; n=16
    for i in range(n): t=i/n; pts.append((r0+(R-H/2-r0)*t,.0+.25*H*math.sin(t*pi)*0))
    for i in range(13): t=-pi/2+pi*i/12; pts.append((R-H/2+math.cos(t)*H/2,H/2+math.sin(t)*H/2))
    for i in range(1,n+1): t=i/n; pts.append((R-H/2-(R-H/2-r0)*t,H*(1-.35*t*t)+.22*H*math.sin(t*pi)))
    L=[0]
    for p,q in zip(pts,pts[1:]): L.append(L[-1]+math.dist(p,q))
    T=L[-1]
    def fn(u,v):
        d=v*T; k=max(0,min(len(L)-2,next((i for i in range(len(L)-1) if L[i+1]>=d-1e-9),len(L)-2)))
        f=(d-L[k])/max(1e-9,L[k+1]-L[k]); x=pts[k][0]+(pts[k+1][0]-pts[k][0])*f; zz=pts[k][1]+(pts[k+1][1]-pts[k][1])*f
        far=(x-r0)/(R-r0); yw=(u-.5)*w*(1-.12*(1-far)+flare*far)
        zz+=am*math.sin(u*pi*2+ph)*far*H + tw*(u-.5)*far + .22*H*math.cos((u-.5)*pi)*far
        y=yw+skew*far; X,Y=rot(x,y,a); return (X,Y,z+zz)
    return grid('loop',fn,14,64,m,(1,T/w),thick=thick)
def tailribbon(x0,y0,a,L,w,z,m,seed=0,cut='v',wave=.24,thick=.012,flare=0):
    r=random.Random(seed); p1,p2=r.random()*6,r.random()*6; bend=(r.random()-.5)*.12
    def fn(u,v):
        end=.42*w*(abs(u-.5)*2) if cut=='v' else .55*w*u
        l=(L-.42*w)*v+end*v**6 if cut else L*v
        c=(u-.5)*w*(1+flare*v); c+=bend*L*v*v
        zz=wave*(math.sin(v*5+p1)*.7+math.sin(v*9+p2+u*1.6)*.35)*min(1,v*3)+wave*.75*math.sin((u-.5)*3)*math.sin(v*4.4+p2)-wave*.5*((u-.5)*2)**2
        X,Y=rot(c,-l,a); return (x0+X,y0+Y,z+zz)
    return grid('tail',fn,16,110,m,(1,L/w),thick=thick)
def pleats(n,r0,r1,z,m,fold=.55,H=.13,width=None,seed=0,wob=.0,uvw=1,thick=.01,lift=.0):
    """옆으로 겹쳐 눕힌 칼주름 고리"""
    rd=random.Random(seed); seq=[]  # (angle, z)
    st=2*pi/n; a=0
    for i in range(n):
        j=(rd.random()-.5)*.12*st; hh=H*(1+(rd.random()-.5)*.3)
        for t in np.linspace(0,1,9)[:-1]: seq.append((a+st*(1+fold)*t+j*t,hh*(.25+.75*t**.8)))
        for t in np.linspace(0,1,7)[:-1]:  seq.append((a+st*(1+fold)-st*fold*t+st*.05*math.sin(t*pi)+j*(1-t),hh*(1-.75*t)*(1 if t else 1)))
        a+=st
    seq=[seq[(i)%len(seq)] if i<len(seq) else (seq[0][0]+2*pi,seq[0][1]) for i in range(len(seq)+1)]
    M=len(seq)-1; al=0; S=[0]
    for p,q in zip(seq,seq[1:]): S.append(S[-1]+abs(q[0]-p[0])*(r0+r1)/2)
    def fn(u,v):
        k=int(round(v*M)); an,zz=seq[k]; r=r0+(r1-r0)*u; 
        rr=r+wob*math.sin(k*1.7)*u; return (math.cos(an)*rr,math.sin(an)*rr,z+zz*(.55+.45*u)+lift*(1-u))
    V=[];U=[];F=[];nu=10
    for k in range(M+1):
        for i in range(nu+1): V.append(fn(i/nu,k/M)); U.append((i/nu*uvw,S[k]/(r1-r0)*uvw))
    for k in range(M):
        for i in range(nu): p=k*(nu+1)+i; F.append((p,p+1,p+nu+2,p+nu+1))
    return mesh('pleat',V,F,m,U,thick=thick)
def gather(n,r0,r1,z,m,H=.35,seed=0,uv=(1,None),jit=.35,cup=0,thick=0):
    """촘촘히 모은 프릴 (망사·레이스)"""
    rd=random.Random(seed); ph=[rd.random()*6 for _ in range(4)]
    circ=2*pi*r1*1.7/(r1-r0); vr=uv[1] or round(circ)
    def fn(u,v):
        a=v*2*pi; w=n*a+jit*3*math.sin(3*a+ph[0])+jit*2*math.sin(7*a+ph[1])
        s=math.sin(w); r=r0+(r1-r0)*u*(1+.05*math.sin(5*a+ph[2])+.03*s); zz=H*(u**.8)*(s*.5+.5+.2*math.sin(2*w+ph[3]))+cup*u*u
        aa=a+.55/n*math.cos(w)*u*1.3
        return (math.cos(aa)*r,math.sin(aa)*r,z+zz)
    return grid('gather',fn,14,n*18,m,(uv[0],vr),thick=thick)
def dome(r,z,h,m,rim=.12):
    V=[(0,0,z+h)];F=[];U=[(.5,.5)];K=96;R=26
    for j in range(1,R+1):
        t=j/R*pi*.5; rr=r*math.sin(t)**.62; zz=z+h*math.cos(t)**.9 if j<R else z-.1
        for i in range(K): a=i/K*2*pi; V.append((math.cos(a)*rr,math.sin(a)*rr,zz)); U.append((.5+math.cos(a)*rr/r/2,.5+math.sin(a)*rr/r/2))
    for i in range(K): F.append((0,1+i,1+(i+1)%K))
    for j in range(R-1):
        for i in range(K): p=1+j*K; F.append((p+i,p+K+i,p+K+(i+1)%K,p+(i+1)%K))
    return mesh('dome',V,F,m,U)
def ball(x,y,z,r,m,seg=28):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=(x,y,z)); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
pearlmat=lambda t=0: mat('pearl',(.86,.80,.79),.2,t,coat=.8,sheen=.3,sss=.15)
def gem(x,y,z,r,m,n=8,rz=0,tilt=(0,0),table=.55,h=.62):
    V=[];F=[]
    def ring(rr,zz,o): 
        b=len(V); V.extend([(math.cos((i+o)*2*pi/n)*rr,math.sin((i+o)*2*pi/n)*rr,zz) for i in range(n)]); return b
    t=ring(table*r,h*.55*r,0); s=ring(.80*r,h*.36*r,.5); g=ring(r,0,0); g2=ring(r,-.06*r,0); p=len(V); V.append((0,0,-h*.9*r))
    F.append(tuple(t+i for i in range(n)))
    for i in range(n):
        j=(i+1)%n
        F+= [(t+i,s+i,t+j),(t+i,g+i,s+i),(t+j,s+i,g+j),(s+i,g+i,g+j),(g+i,g2+i,g2+j,g+j),(g2+i,p,g2+j)]
    o=mesh('gem',V,F,m,smooth=False); o.location=(x,y,z); o.rotation_euler=(tilt[0],tilt[1],rz); return o
def bow(x,y,z,S,m,knot=None,seed=0,tails=True,w=.62,tw=None,tl=1.25,ta=.35,puff=.42,angle=0,double=False):
    """새틴 리본: 고리 둘 + 매듭 + 꼬리"""
    r=random.Random(seed); obs=[]
    if tails:
        for sd in(-1,1): obs.append(tailribbon(x+sd*.05*S,y-.03*S,sd*ta+angle,tl*S,(tw or w*.72)*S,z+.02*S,m,seed=seed+sd+3,wave=.06*S,thick=.012*S))
    def side(sd,dz,sc,dy,rt):
        p=[r.random()*6 for _ in range(4)]
        def fn(u,v):
            t=v*2*pi; l=sc*S*(.5-.5*math.cos(t))**.82 # 0→L→0
            far=l/(sc*S); ww=w*S*sc*(.2+.8*min(1,far*1.25)**.75)
            up=math.sin(t); zz=puff*S*sc*(up*.5)*(far*(1.18-far))**.5*1.5
            f=(u-.5); wr=.055*S*math.sin(f*17+p[0]+up)*max(0,1-far*1.15)**1.2+.02*S*math.sin(f*9+far*6+p[1])
            top=-up  # 앞면(v<.5 아래, >.5 위)
            yy=f*ww + up*(-.10)*S*sc*far**.7 - .05*S*f*f*far*2
            X,Y=rot(sd*l,yy+dy*S*far,rt*sd+angle); return (x+X,y+Y,z+dz*S+puff*S*.5*.6*far**.5-zz+wr+.02*S)
        obs.append(grid('bow',fn,26,90,m,(1,2.6/w),thick=.012*S))
    if double:
        for sd in(-1,1): side(sd,.0,1.06,-.16,-.2)
        for sd in(-1,1): side(sd,.16,.98,.16,.22)
    else:
        for sd in(-1,1): side(sd,.05,1,0,.08)
    def kn(u,v):
        t=v*2*pi; hw=.15*S; f=u-.5; rr=1+.05*math.sin(f*16+1)*1; 
        X,Y=rot(f*hw*2*(1+.12*math.cos(t)),.0+math.cos(t)*.19*S*rr*(1-.1*abs(f)),angle); return (x+X,y+Y,z+.2*S+(.16 if double else .06)*S+math.sin(t)*.17*S*rr)
    obs.append(grid('knot',kn,20,40,knot or m,(.5,1),thick=.01*S)); return obs
def render(name,spp=None,noao=False):
    s=bpy.context.scene
    if spp: s.cycles.samples=spp
    ng=bpy.data.node_groups.new('comp','CompositorNodeTree'); s.compositing_node_group=ng
    rl=ng.nodes.new('CompositorNodeRLayers'); 
    fo=ng.nodes.new('CompositorNodeOutputFile'); fo.directory='./out'; fo.file_name=name+'_t'
    fo.format.media_type='IMAGE'; fo.format.file_format='PNG'; fo.format.color_mode='BW'; fo.format.color_depth='8'; fo.save_as_render=False; fo.file_output_items.new('FLOAT','m'); ng.links.new(rl.outputs['tint'],fo.inputs[0])
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=os.path.abspath(f'out/{name}.png')
    bpy.ops.render.render(write_still=True)
