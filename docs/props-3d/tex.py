# 천 무늬: rgb = 알베도, a채널 = 색 바뀌는 정도(tint)
import os; os.makedirs('tex',exist_ok=True); os.makedirs('out',exist_ok=True)
import numpy as np, cv2
S=512
def save(n,alb,m,al=None):
    a=np.dstack([alb[...,2],alb[...,1],alb[...,0]]) if alb.ndim==3 else np.dstack([alb]*3)
    cv2.imwrite(f'tex/{n}.png',np.clip(a*255,0,255).astype('u1')); cv2.imwrite(f'tex/{n}_m.png',np.clip(m*255,0,255).astype('u1'))
def dots(n,cols,r,ss=4):
    im=np.zeros((S*ss,S*ss),'u1'); g=S*ss/cols
    for j in range(-1,cols*2+2):
        for i in range(-1,cols+2):
            cv2.circle(im,(int((i+(.5 if j%2 else 0))*g),int(j*g/2)),int(r*g),255,-1,cv2.LINE_AA)
    return cv2.resize(im,(S,S),interpolation=cv2.INTER_AREA)/255.
def mixc(m,a,b): return m[...,None]*np.array(a)+(1-m[...,None])*np.array(b)
W=(.9,.875,.87); K=(.018,.015,.017)
d=dots('',4,.15); save('dot',mixc(d,K,W),d*0)            # 흰 바탕 검은 점
save('blackdot',mixc(d,(.86,.84,.83),K),d*0)
save('tintdot',mixc(d,K,(.86,.86,.86)),1-d)               # 색 바탕 검은 점
d2=dots('',3,.2); save('whitedot',mixc(d2,W,(.86,.86,.86)),1-d2) # 색 바탕 흰 점
d3=dots('',6,.13); save('pin',mixc(d3,K,W),d3*0)
x=np.arange(S)/S
def g(k): return ((x*k)%1<.5).astype(float)
v=g(4); m=np.add.outer(v,v)/2; save('gingham',np.ones((S,S,3))*.87,m)
s=np.tile(((x*5)%1<.46).astype(float),(S,1)); save('stripe',np.ones((S,S,3))*.88,s)
# 가운데 은실 줄 있는 리본
c=np.abs(x-.5); a=np.where(c<.13,0,1.)[None].repeat(S,0); save('band',np.ones((S,S,3))*.87,a)
# 레이스: 알파 (세로로 이어짐)
import cairo, math
def lace(n,W,H,rep,seed,edge2=True):
    sf=cairo.ImageSurface(cairo.FORMAT_A8,W,H); q=cairo.Context(sf); q.set_source_rgba(1,1,1,1); q.set_line_cap(cairo.LINE_CAP_ROUND)
    rng=np.random.default_rng(seed); P=H/rep; u=W/100
    L=10*u; R=W-(10*u if edge2 else 4*u)
    def ex(y,side):  # 물결 가장자리
        t=(y/P)%1; b=abs(math.sin(math.pi*t))**.6*7.5*u
        return (L-b) if side<0 else (R+b if edge2 else R)
    def outline():
        q.new_path()
        for y in range(-4,H+5,2): q.line_to(ex(y,-1),y)
        for y in range(H+4,-5,-2): q.line_to(ex(y,1),y)
        q.close_path()
    q.save(); outline(); q.clip()
    s=1.55*u; ph=H/round(H/(s*3)); s2=ph/3; q.set_line_width(.27*u)
    y=-ph; k=0
    while y<H+ph:
        xx=-s if k%2 else 0
        x0=0 if k%2==0 else s*.866
        xx=x0-s*2
        while xx<W+s:
            q.move_to(xx,y-s2); q.line_to(xx+s*.866,y-s2/2); q.line_to(xx+s*.866,y+s2/2); q.move_to(xx,y-s2); q.line_to(xx-s*.866,y-s2/2); xx+=s*1.732
        y+=s2*1.5; k+=1
    q.stroke(); q.restore()
    def leaf(x,y,a,l,w,solid=.8):
        for oy in(-H,0,H):
            q.save(); q.translate(x,y+oy); q.rotate(a)
            q.move_to(0,0); q.curve_to(l*.3,-w,l*.8,-w,l,0); q.curve_to(l*.8,w,l*.3,w,0,0); q.set_source_rgba(1,1,1,solid); q.fill_preserve(); q.set_source_rgba(1,1,1,1); q.set_line_width(.7*u); q.stroke()
            q.set_operator(cairo.OPERATOR_DEST_OUT); q.set_source_rgba(1,1,1,.55); q.set_line_width(.3*u); q.move_to(l*.1,0); q.line_to(l*.85,0); q.stroke(); q.set_operator(cairo.OPERATOR_OVER); q.set_source_rgba(1,1,1,1); q.restore()
    def flower(x,y,r,n,a0):
        for i in range(n): leaf(x,y,a0+i*2*math.pi/n,r,r*.36,.72)
        for i in range(n): leaf(x,y,a0+(i+.5)*2*math.pi/n,r*.55,r*.2,1)
        for oy in(-H,0,H):
            q.set_operator(cairo.OPERATOR_DEST_OUT)
            for i in range(6): q.arc(x+math.cos(i*1.047)*r*.13,y+oy+math.sin(i*1.047)*r*.13,r*.035,0,7); q.fill()
            q.set_operator(cairo.OPERATOR_OVER)
    def curl(x,y,a,r,f):
        for oy in(-H,0,H):
            q.save(); q.translate(x,y+oy); q.rotate(a); q.scale(1,f); q.set_line_width(1.15*u); q.new_path()
            for i in range(60):
                t=i/59; ang=t*8.2; rr=r*(1-t)**1.1; q.line_to(r*1.1+math.cos(math.pi+ang)*rr+t*r*.1,math.sin(ang)*rr*1.0)
            q.stroke(); q.restore()
    mid=(L+R)/2; wide=(R-L)/2
    for i in range(rep):
        y=(i+.5)*P
        flower(mid+(wide*.28 if i%2 else -wide*.28),y,min(P*.44,wide*.62),7 if i%2 else 6,rng.random())
        sx=-1 if i%2 else 1
        flower(mid+sx*wide*.62,y+P*.08,min(P*.25,wide*.34),5,rng.random())
        for k in range(5): 
            leaf(mid+sx*wide*(.1+.15*k),y+P*(.46+.05*math.sin(k*2)),rng.random()*6.3,P*.16,P*.05)
        curl(mid-sx*wide*.45,y+P*.42,rng.random()*6,P*.17,1); curl(mid+sx*wide*.35,y-P*.35,rng.random()*6,P*.14,-1)
    # 가장자리: 굵은 실 + 피코 고리
    for off,lw in((0,1.3),(3.4*u,.6)):
        q.set_line_width(lw*u)
        for sd in((-1,1) if edge2 else (-1,)):
            q.new_path()
            for y in range(-4,H+5,2): q.line_to(ex(y,sd)-sd*off,y)
            q.stroke()
    if not edge2: q.set_line_width(2*u); q.move_to(R,0); q.line_to(R,H); q.stroke()
    for sd in((-1,1) if edge2 else (-1,)):
        q.set_line_width(.55*u); nn=rep*9
        for i in range(nn+1):
            y=i*H/nn; q.arc(ex(y,sd)+sd*1.1*u,y,1.05*u,0,7); q.stroke()
    a=np.ndarray((H,sf.get_stride()),'u1',sf.get_data())[:,:W].copy(); cv2.imwrite(f'tex/{n}.png',a); return a
lace('lace',400,1200,6,3); lace('lacewide',900,1500,5,8,False); lace('lacethin',240,720,8,5)
