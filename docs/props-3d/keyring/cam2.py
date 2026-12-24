import sys
src=open('phone_fairy.py').read().split("if __name__=='__main__':")[0]; exec(src)
n,RES,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); W,H=100,182; X=lambda x:(x-W/2)*S; Y=lambda y:(H/2-y)*S
scene()
bpy.context.scene.render.resolution_x=RES; bpy.context.scene.render.resolution_y=round(RES*H/W)
def brushed(name,col,rough=.27,metal_=1,along='x',amt=.55,coat=0,wave=.10):   # 한쪽으로 곱게 간 금속
    m=mat(name,col,rough,0,metal=metal_,coat=coat); nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=N(nt,'ShaderNodeTexCoord'); mp=N(nt,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,70,1) if along=='x' else (70,1.2,1)
    no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3; no.inputs['Detail'].default_value=6; b1=N(nt,'ShaderNodeBump'); b1.inputs['Strength'].default_value=amt; b1.inputs['Distance'].default_value=.0028; lo=N(nt,'ShaderNodeTexNoise'); lo.inputs['Scale'].default_value=.16; lo.inputs['Detail'].default_value=0; b2=N(nt,'ShaderNodeBump'); b2.inputs['Strength'].default_value=1; b2.inputs['Distance'].default_value=wave
    rr_=N(nt,'ShaderNodeMapRange'); rr_.inputs[3].default_value=rough-.07; rr_.inputs[4].default_value=rough+.09
    L=nt.links; L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs[0]); L.new(no.outputs[0],b1.inputs['Height']); L.new(tc.outputs['Object'],lo.inputs[0]); L.new(lo.outputs[0],b2.inputs['Height']); L.new(b2.outputs[0],b1.inputs['Normal']); L.new(b1.outputs[0],b.inputs['Normal']); L.new(no.outputs[0],rr_.inputs[0]); L.new(rr_.outputs[0],b.inputs['Roughness']); return m
def spun(name,col,rough=.24):   # 돌려 깎은 단추. 부채꼴로 빛남
    m=mat(name,col,rough,0,metal=1); nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Anisotropic'].default_value=.85; t=N(nt,'ShaderNodeTangent',direction_type='RADIAL',axis='Z'); nt.links.new(t.outputs[0],b.inputs['Tangent']); return m
def leather(name,col):
    m=mat(name,col,.46,0); nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=N(nt,'ShaderNodeTexCoord'); v=N(nt,'ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=7.5; v.feature='SMOOTH_F1'; no=N(nt,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=9; no.inputs['Detail'].default_value=2; ad=N(nt,'ShaderNodeMath',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=-1.6
    bp=N(nt,'ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.075; L=nt.links; L.new(tc.outputs['Object'],v.inputs[0]); L.new(tc.outputs['Object'],no.inputs[0]); L.new(v.outputs[0],ad.inputs[0]); L.new(no.outputs[0],ad.inputs[2]); L.new(ad.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal']); return m
def lathe(x,y,z,prof,m,n=160):   # 중심이 원점인 회전체 (돌려 깎은 결이 가운데로 모이게)
    V=[];F=[]
    for r,h in prof:
        for i in range(n): a=i*2*pi/n; V.append((r*S*math.cos(a),r*S*math.sin(a),h*S))
    for j in range(len(prof)-1):
        for i in range(n): p,q=j*n+i,j*n+(i+1)%n; F.append((p,q,q+n,p+n))
    F.append(tuple((len(prof)-1)*n+i for i in range(n))); o=mesh('la',V,F,m); o.location=(X(x),Y(y),z*S); return o
ch=metal('ch',.88,.08,0); gap=mat('gap',(.012,.012,.014),.5,0); glass=mat('glass',(.004,.004,.005),.03,0,coat=1)
def button(x,y,r,top,ring=ch,z=0,h=1.7,dish=.35):
    lathe(x,y,z,[(r+1.15,-.4),(r+1.1,.35),(r+.85,.62),(r+.55,.6),(r+.4,.2)],ring); lathe(x,y,z,[(r+.5,.12),(.01,.12)],gap)
    lathe(x,y,z,[(r,-.2),(r,h-.45),(r-.12,h-.14),(r-.42,h)]+[(r*(1-t),h-dish*math.sin(t*pi/2)**1.0*(1 if dish>0 else 1)) for t in np.linspace(.12,.985,14)],top)
def shutter(x,y,r,top,ring,z=0):
    lathe(x,y,z,[(r+3.1,-.4),(r+3.05,1.1),(r+2.6,1.75),(r+1.2,2.0),(r+.75,1.7),(r+.55,.6)],ring); lathe(x,y,z,[(r+.7,.3),(.01,.3)],gap)
    lathe(x,y,z,[(r,0),(r,2.5),(r-.2,2.95),(r-.7,3.15)]+[(r*(1-t),3.15-.9*math.sin(t*pi/2)) for t in np.linspace(.12,.985,18)],top)
def body(bd,edge=ch,r=8,b=3.2):
    sh=rr(.2,.2,99.6,H+30,r); plate(sh,-10,0,b,bd); return sh
def lcd(y1=137,lipm=None,r=4.2,lw=1.5):
    o=rr(5.2,5.4,89.6,y1-5.4,r); lipm=lipm or ch; plate(o.buffer(.55).difference(o),-1,.12,.05,gap); plate(o.difference(o.buffer(-lw)),-1,1.15,.65,lipm); plate(o.buffer(-lw+.1),-1,.5,.1,glass)
def zz(x): return .1+2.6*(1-((x-50)/47.5)**2)
def bulge(m,y0=139.2,x0=2.6):   # 아래판: 가로로 살짝 볼록해서 빛이 흐름
    def f(u,v):
        x=x0+(100-2*x0)*u; y=y0+(W and (H+6-y0))*v; e=min(1,v*(H+6-y0)/1.6); return (X(x),Y(y),(zz(x)*(1-(1-e)**2)**.5)*S)
    grid('bg',f,140,60,m)
def seam(y,x0=3.4,x1=96.6): plate(rr(x0,y,x1-x0,.42,.2),-1,.06,.02,gap)
def dots(x0,y0,nx,ny,m,d=2.5,r=.62):
    for i in range(nx):
        for j in range(ny): ball(X(x0+i*d+(j%2)*d/2),Y(y0+j*d*.87),0,r*S,m,18)
def gheart(x,y,s,c,rot_=0):   # 각진 하트 보석
    m=mat('gh%d%d'%(x,y),c,.03,0,metal=.72,coat=1); nn=26; HH=np.array(hrt(0,0,1).exterior.coords)[:-1]; L=len(HH); P=np.array([HH[int(i*L/nn)%L] for i in range(nn)]); f=ring_ccw(P); V=[];F=[]
    for k,h,o in((1,0,0),(.95,.16,0),(.72,.36,.5),(.46,.46,0)):
        for i in range(nn):
            p=(P[i]*(1-o)+P[(i+1)%nn]*o)*k; a=p[0]*math.cos(rot_)-p[1]*math.sin(rot_); b=p[0]*math.sin(rot_)+p[1]*math.cos(rot_); V.append((X(x+a*s),Y(y+b*s),(h*s)*S))
    for j in range(3):
        for i in range(nn):
            a,b,d,e=j*nn+i,j*nn+(i+1)%nn,(j+1)*nn+i,(j+1)*nn+(i+1)%nn; T=[(a,b,d),(b,e,d)] if j<2 else [(a,b,e),(a,e,d)]; F+=[t[::-1] if f else t for t in T]
    F.append(tuple(3*nn+i for i in range(nn))[::(-1 if f else 1)]); o=mesh('gh',V,F,m,smooth=False); o.location.z=1.2*S
    for p in hrt(x,y,s*1.0).exterior.segmentize(.9).coords if s>3 else []: pass
def gstar(x,y,R,m,rot0=0,z=0):
    z+=.6
    P=[(x+math.cos(-pi/2+rot0+i*pi/5)*(R if i%2==0 else R*.46),y+math.sin(-pi/2+rot0+i*pi/5)*(R if i%2==0 else R*.46)) for i in range(10)]; g=Polygon(P).buffer(-R*.05).buffer(R*.13,quad_segs=14).buffer(-R*.06,quad_segs=14); puff(g,z,R*.36,m,.85,.6)
def stone_(x,y,r,c,nn=10): gem(X(x),Y(y),.14,r*S,mat('st%d%d'%(x,y),c,.03,0,metal=.72,coat=1),n=nn,rz=x,table=.5)
def clover(x,y,s,c): [gheart(x+math.cos(a)*s*.82,y+math.sin(a)*s*.82,s*.72,c,a+pi/2) for a in(pi/4,3*pi/4,5*pi/4,7*pi/4)]
def deck(top,ring=ch,shtop=None,shring=None):
    for x in(14,31,69,86): button(x,157.5,5.3,top,ring,zz(x))
    shutter(50,159.5,9.6,shtop or top,shring or ch,zz(50))
PK=(1,.50,.68); LP=(1,.80,.88); CL=(.96,.95,.98); LV=(.80,.68,1)
def silver():
    s=brushed('s',(.80,.80,.815)); body(s); bulge(s); lcd(); deck(spun('t',(.90,.90,.91))); [plate(rr(97.2,146+i*3.2,2.2,1.3,.5),-1,.5,.35,ch) for i in range(0)]
    
    gstar(91.5,10,7.2,ch,.25,.9); stone_(81,7,1.7,PK); gheart(9.4,131.6,5,PK,-.2); gheart(8.2,122,3,LP,.15); stone_(8,115,1.6,CL); clover(92.6,146.2,2.2,PK)
def pearl_():
    p=mat('p',(1,.99,.99),.16,0,metal=.12,coat=1,sheen=.2); body(p,b=4.2); bulge(p); lcd(lipm=metal('l',.9,.12,0)); deck(spun('t',(.90,.90,.91)),ch,mat('sb',(1,.60,.73),.10,0,metal=.15,coat=1))
    gheart(90.6,132,5,PK,.2); gheart(81,135,3,LP,-.2); stone_(74.4,136.4,1.5,CL); gstar(9,9.4,4.6,mat('gs',(1,.72,.82),.05,0,metal=.7,coat=1),-.3,.9); stone_(15.6,6.4,1,LV)
def rose():
    s=brushed('s',(.90,.60,.64),.25); body(s); bulge(s); lcd(lipm=metal('l',.9,.1,0)); deck(spun('t',(.92,.66,.69)),ch,spun('u',(.90,.90,.91)))
    gstar(8.6,133,5.6,ch,-.2,.9); stone_(15.6,135.6,1.3,CL); stone_(19.6,136.2,.9,LP); gheart(91,10,4.4,CL,.2); stone_(83,7,1.5,LP)
def ivory(): 
    s=brushed('s',(.80,.80,.81)); body(s); bulge(leather('le',(1,.955,.92)),141.2); plate(rr(2.4,139.7,95.2,1.7,.8),-1,1.5,.7,ch); lcd(); deck(spun('t',(.87,.87,.88))); 
    gheart(91.4,131.8,4.4,PK,.2); stone_(83.6,135.8,1.6,CL); gstar(8.8,9.2,4.2,ch,-.25,.9)
def black():
    s=brushed('s',(.80,.80,.81)); body(s); bulge(leather('le',(.075,.072,.078)),141.2); plate(rr(2.4,139.7,95.2,1.7,.8),-1,1.5,.7,ch); lcd(); deck(spun('t',(.87,.87,.88)),ch,spun('u',(.88,.88,.89)))
def titan():
    s=brushed('s',(.13,.13,.142),.30,along='x'); body(s); bulge(s); lcd(lipm=metal('l',.55,.14,0)); deck(spun('t',(.24,.24,.255),.28),metal('r',.5,.14,0),spun('u',(.86,.86,.87)))
    gstar(92,133,3.6,ch,.2,.9)
globals()[n](); render('cm_'+n)
