from lib import *
import time
def rr(w,h,r,z,cx=0,cy=0,k=10,dish=0):
    P=[]
    for (sx,sy,a0) in((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)):
        for i in range(k+1):
            a=a0+pi/2*i/k; P.append((cx+sx*(w/2-r)+math.cos(a)*r,cy+sy*(h/2-r)+math.sin(a)*r,z))
    return P
def loft(rings,m,cap=True,capz=None,name='loft'):
    V=[];F=[];n=len(rings[0])
    for R in rings: V+=R
    for j in range(len(rings)-1):
        for i in range(n): a=j*n+i;b=j*n+(i+1)%n; F.append((a,b,b+n,a+n))
    if cap:
        l=(len(rings)-1)*n; cx=sum(p[0] for p in rings[-1])/n; cy=sum(p[1] for p in rings[-1])/n; V.append((cx,cy,rings[-1][0][2] if capz is None else capz)); F+=[(l+i,l+(i+1)%n,len(V)-1) for i in range(n)]
    return mesh(name,V,F,m)
def slab(w,h,r,z,H,b,m,cx=0,cy=0,n=8,crown=0):
    """모서리가 둥근 판"""
    R=[rr(w,h,r,z,cx,cy),rr(w,h,r,z+H-b,cx,cy)]
    for i in range(1,n+1): a=pi/2*i/n; o=b*(1-math.cos(a)); R.append(rr(w-2*o,h-2*o,max(.02,r-o),z+H-b+b*math.sin(a),cx,cy))
    if crown:
        for t in(.15,.35,.6,.85): R.append(rr((w-2*b)*(1-t),(h-2*b)*(1-t),max(.01,(r-b)*(1-t)),z+H+crown*(1-(1-t)**2),cx,cy))
    return loft(R,m,capz=z+H+crown)
def hole(w,h,r,z,D,m,cx=0,cy=0):
    """파인 자리: 어두운 테와 바닥"""
    pass
def key(w,h,m,cx=0,cy=0):
    R=[]; H=1.25; ins=.60
    for t in np.linspace(0,1,14): e=t**.85; R.append(rr(w-ins*e-.03,h-ins*e-.03,.2+.2*e,H*t,cx,cy+.05*e))
    W,HH=w-ins-.03,h-ins-.03
    for i in range(1,6): a=pi/2*i/5; o=.08*(1-math.cos(a)); R.append(rr(W-2*o,HH-2*o,.40-o*.5,H+.08*math.sin(a),cx,cy+.05))
    W-=.16;HH-=.16; n=16
    for i in range(1,n+1):
        q=i/n*.985; o=HH/2*q; R.append(rr(W-2*o,HH-2*o,max(.006,.36*(1-q)),H+.08-.2*(1-(1-q)**2),cx,cy+.05))
    return loft(R,m,capz=H-.12)
def K_key():
    pl=mat('pl',(.83,.82,.815),.42,1,bump='38',coat=.12); key(4,2,pl)
def frame(w,h,r,t,z,H,m,cx=0,cy=0,b=.05):
    A=[rr(w,h,r,z,cx,cy),rr(w,h,r,z+H-b,cx,cy),rr(w-2*b*.3,h-2*b*.3,r-b*.3,z+H-b*.3,cx,cy),rr(w-2*b,h-2*b,r-b,z+H,cx,cy),rr(w-2*t+2*b,h-2*t+2*b,r-t+b,z+H,cx,cy),rr(w-2*t+2*b*.3,h-2*t+2*b*.3,r-t+b*.3,z+H-b*.3,cx,cy),rr(w-2*t,h-2*t,r-t,z+H-b,cx,cy),rr(w-2*t,h-2*t,r-t,z,cx,cy)]
    return loft(A,m,cap=False)
def K_calc():
    W,H=10,14.4; body=mat('body',(.8,.8,.8),.16,1,coat=1); wt=mat('key',(.88,.86,.86),.3,0,coat=.5); tk=mat('tk',(.86,.86,.86),.3,.72,coat=.5); bk=mat('bk',(.02,.018,.02),.22,0,coat=1); lcd=mat('lcd',(.47,.5,.44),.35,0); chrm=mat('ch',(.8,.8,.82),.12,0,metal=1); well=mat('well',(.42,.42,.42),.5,1)
    slab(W-.5,H-.6,1.25,0,1.2,.5,body,0,0,crown=.05)
    frame(W-.35,H-.45,1.32,.14,.35,.22,chrm,0,0)
    slab(8.0,3.05,.42,1.12,.17,.05,bk,0,4.75); slab(7.5,2.55,.22,1.2,.12,.03,lcd,0,4.75)
    # 태양 전지
    slab(2.6,.72,.1,1.15,.13,.03,bk,2.7,2.65)
    for i in range(3): slab(.03,.66,.01,1.27,.03,.005,chrm,2.05+i*.65,2.65)
    slab(8.35,8.5,.75,1.1,.15,.05,well,0,-2.35)
    cols=[-3.03,-1.01,1.01,3.03]; rows=[.95,-.7,-2.35,-4.0,-5.65]
    for j,y in enumerate(rows):
        for i,x in enumerate(cols):
            if i==3 and j==4: continue
            tall=i==3 and j==3
            m=bk if tall else (tk if j==0 or i==3 else wt)
            slab(1.72,(3.0 if tall else 1.36),.62,1.15,.62,.24,m,x,y-(.825 if tall else 0),crown=-.1)
def K_player():
    body=mat('body',(.8,.8,.8),.14,1,coat=1); bk=mat('bk',(.012,.011,.013),.1,0,coat=1); chrm=mat('ch',(.82,.82,.84),.1,0,metal=1); lcd=mat('lcd',(.86,.87,.88),.4,0); pm=pearlmat()
    cy=-1.8
    slab(16.2,7.0,1.5,0,1.2,.6,body,.2,cy,crown=.12); frame(16.35,7.15,1.57,.13,.42,.2,chrm,.2,cy)
    slab(8.9,5.2,.5,1.2,.18,.05,bk,-2.6,cy); slab(8.0,4.3,.12,1.3,.1,.02,lcd,-2.6,cy)
    # 하트 단추 둘레 큐빅
    puff(heart(1.02),4.9,cy,1.3,.55,mat('ht',(.8,.8,.8),.1,1,coat=1)); g=gemmat()
    for i in range(1,22):
        a=i/22*2*pi; p=heart(1.62,a); gem(4.9+p[0],cy+p[1],1.42,.2,g,rz=a)
    for dx,dy in((0,2.45),(0,-2.45)): slab(.9,.34,.17,1.25,.2,.08,chrm,4.9+dx,cy+dy)
    for dx in(-2.25,2.25): slab(.34,.9,.17,1.25,.2,.08,chrm,4.9+dx,cy)
    # 진주 줄
    pr=None;run=0;k=0
    for i in range(3000):
        t=i/2999; x=-6.2+3.6*math.sin(t*2*pi)*(.55+.45*t)+3.0*t*(1-t)*2.2; y=1.6+2.75*(1-math.cos(t*2*pi))*.5
        if pr:
            run+=math.dist(pr,(x,y))
            if run>.37: 
                run=0;k+=1
                if k%6==3: gem(x,y,1.0,.2,g,rz=k,tilt=(.2,.1))
                else: ball(x,y,.9,.18,pm,18)
        pr=(x,y)
def heart(s,a=None):
    f=lambda a:(s*1.02*math.sin(a)**3, s*(.8125*math.cos(a)-.3125*math.cos(2*a)-.125*math.cos(3*a)-.0625*math.cos(4*a))+.08*s)
    return f(a) if a is not None else [f(i/160*2*pi) for i in range(160)][::-1]
def star(s,r=.52,rd=.2,n=5):
    P=[]
    for i in range(200):
        a=i/200*2*pi+pi/2; k=(math.cos(n*(a-pi/2))+1)/2; P.append((s*(r+(1-r)*k**1.15)*math.cos(a),s*(r+(1-r)*k**1.15)*math.sin(a)))
    return P
def puff(P,x,y,z,H,m,wr=0,seed=0,n=22,pw=.5,back=True):
    V=[];F=[];K=len(P); rd=random.Random(seed); ph=rd.random()*6
    rings=[(math.cos(t*pi/2),math.sin(t*pi/2)**(2*pw)) for t in np.linspace(0,1,n)[:-1]]
    if back: rings=[(k,-h*.5) for k,h in rings[::-1]][:-1]+rings
    for k,h in rings:
        for i,(a,b) in enumerate(P):
            q=wr*math.sin(i*2*pi*23/K+ph+3*math.sin(i*.09))*k**7; V.append((x+a*k,y+b*k,z+H*h+q))
    for j in range(len(rings)-1):
        for i in range(K): p=j*K+i;q=j*K+(i+1)%K; F.append((p,p+K,q+K,q)[::-1])
    V.append((x,y,z+H)); l=(len(rings)-1)*K; F+=[(l+i,l+(i+1)%K,len(V)-1) for i in range(K)]
    return mesh('puff',V,F,m)
def gemmat(c=(.93,.92,.95)): return mat('gem',c,.03,0,metal=1)
def sparkle_world(s=1.0):
    """큐빅이 반짝이게: 밝고 어두운 얼룩이 있는 방"""
    nt=bpy.context.scene.world.node_tree; b=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=5.5; r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.05,.04,.06,1); r.color_ramp.elements[1].color=(1.25,1.2,1.25,1); r.color_ramp.elements[0].position=.15; r.color_ramp.elements[1].position=.62
    nt.links.new(tc.outputs['Generated'],v.inputs[0]); nt.links.new(v.outputs['Color'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=s
def K_track():
    chrm=mat('ch',(.82,.82,.84),.13,0,metal=1); tr=mat('tr',(.72,.72,.72),.3,1,coat=.6)
    R=[rr(9.0,2.5,1.19,.6),rr(8.7,2.2,1.04,.45),rr(8.6,2.1,.99,.2),rr(8.2,1.7,.8,.1),rr(6.7,.2,.09,.08)]
    loft(R,tr); frame(9.7,3.2,1.55,.38,0,.75,chrm,b=.16)
def K_knob():
    chrm=mat('ch',(.82,.82,.84),.1,0,metal=1); pl=mat('p',(.9,.88,.88),.15,0,coat=1); 
    slab(2,2,.99,0,.6,.2,chrm); slab(1.72,1.72,.85,.4,.42,.2,pl,crown=-.12)
def curve(P,r,m,cyc=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; s=c.splines.new('POLY'); s.points.add(len(P)-1)
    for q,p in zip(s.points,P): q.co=(*p,1)
    s.use_cyclic_u=cyc; o=bpy.data.objects.new('c',c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); s.use_smooth=True; return o
def K_basket():
    w=mat('w',(.8,.8,.8),.18,1,coat=1); L=lambda a,b,r=.055: curve([a,b],r,w)
    O=(8.6,6.5,1.5); I=(6.0,3.9,.8); cy=-.45
    ring=lambda k,z,r: curve([(x,y+cy,z) for x,y,_ in rr(I[0]+(O[0]-I[0])*k,I[1]+(O[1]-I[1])*k,I[2]+(O[2]-I[2])*k,0)],r,w,True)
    for k,z,r in((0,0,.075),(.3,.9,.055),(.6,1.8,.055),(.86,2.6,.055),(1,3.0,.15)): ring(k,z,r)
    for i in range(-6,7): x=i*.45; L((x,-I[1]/2+cy,-.03),(x,I[1]/2+cy,-.03),.045)
    for i in range(-4,5): y=i*.45+cy; L((-I[0]/2,y,.03),(I[0]/2,y,.03),.045)
    A=rr(*I,0,k=5); B=rr(*O,0,k=5)
    def side(p,q): L((p[0],p[1]+cy,0),(q[0],q[1]+cy,3.0),.055)
    for i in range(len(A)): side(A[i],B[i])
    for i in range(1,12): t=i/12-.5; 
    for i in range(1,11):
        t=i/11*2-1; side((t*(I[0]/2-I[2]),I[1]/2,0),(t*(O[0]/2-O[2]),O[1]/2,0)); side((t*(I[0]/2-I[2]),-I[1]/2,0),(t*(O[0]/2-O[2]),-O[1]/2,0))
    for i in range(1,7):
        t=i/7*2-1; side((I[0]/2,t*(I[1]/2-I[2]),0),(O[0]/2,t*(O[1]/2-O[2]),0)); side((-I[0]/2,t*(I[1]/2-I[2]),0),(-O[0]/2,t*(O[1]/2-O[2]),0))
    # 눕힌 손잡이
    for sg,ln in((1,1.15),):
        y0=O[1]/2+cy; P=[(-2.7,y0,3.1)]+[(-2.6+(1-math.cos(a))*.8,y0+ln-.8+math.sin(a)*.8,3.5) for a in np.linspace(0,pi/2,9)]+[(2.6-(1-math.cos(a))*.8,y0+ln-.8+math.sin(a)*.8,3.5) for a in np.linspace(pi/2,0,9)]+[(2.7,y0,3.1)]
        curve(P,.11,w); curve([(-1.2,y0+ln,3.5),(1.2,y0+ln,3.5)],.24,w)
        for sx in(-1.2,1.2): ball(sx,y0+ln,3.5,.24,w,20)
def K_gem(i=0):
    sparkle_world(); gem(0,0,0,.95,gemmat(),n=8,rz=i*.4,tilt=(.12+.16*i,.2-.17*i))
def K_bow(): bow(0,.9,0,2.6,satin(),seed=4,tl=1.45,ta=.42,double=True)
def K_bow2(): bow(0,1.2,0,2.5,satin(),seed=12,tl=1.75,ta=.25,w=.78)
R=dict(key=(K_key,4,2),calc=(K_calc,10,14.4),player=(K_player,17.2,11.6),track=(K_track,10,3.5),knob=(K_knob,2.1,2.1),basket=(K_basket,10,8.2),gem0=(lambda:K_gem(0),2,2),gem1=(lambda:K_gem(1),2,2),gem2=(lambda:K_gem(2),2,2),bowtint=(K_bow,6.6,6.4),bowsoft=(K_bow2,6.4,7.6))
from sti import *
R.update(STI)
if __name__=='__main__':
    res=int(sys.argv[2]); spp=int(sys.argv[3])
    for k in sys.argv[1].split(','):
        f,w,h=R[k]; t=time.time(); reset(w,h,spp=spp,res=res if not k.startswith('gem') else 160); lights(1.13*(max(w,h)/14)**0 ); f(); render(k); print('T',k,round(time.time()-t),flush=True)
