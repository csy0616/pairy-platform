# 봉투: 앞면, 안쪽(깅엄 안감), 앞주머니, 덮개(바깥/안쪽). 종이 결과 접힌 그늘까지 한 장씩
import sys,cairo,cv2,numpy as np,math,os
from PIL import Image
W,H=1200,820; O='/tmp/b/out/'; r=np.random.RandomState(5)
def surf(h=H): c=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,h); return c,cairo.Context(c)
def arr(c): c.flush(); a=np.ndarray((c.get_height(),c.get_width(),4),'u1',bytes(c.get_data())).astype('f4')/255; a=a[...,[2,1,0,3]]; a[...,:3]/=np.maximum(a[...,3:],1e-4); return a
def msk(path,h=H):
    c,g=surf(h); path(g); g.set_source_rgba(1,1,1,1); g.fill(); return arr(c)[...,3]
n=r.randn(H,W).astype('f4'); B=lambda a,s,t=None: cv2.GaussianBlur(a,(0,0),s,sigmaY=t or s)
nz=lambda a: a/a.std()
fib=nz(B(n,2.2))*.0075+nz(B(n,.9))*.004+nz(B(r.randn(H,W).astype('f4'),5,3))*.005+nz(B(r.randn(H,W).astype('f4'),60))*.008
g_=fib-np.roll(fib,(2,1),(0,1)); tex=1+fib*.5+g_*1.5
def hx(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)],'f4')/255
def paint(m,col,shade=None):
    a=np.zeros((*m.shape,4),'f4'); L=tex[:m.shape[0]]*(shade if shade is not None else 1); a[...,:3]=(hx(col)*L[...,None]+((L-1)*(.5 if hx(col).mean()<.3 else 0))[...,None]).clip(0,1); a[...,3]=m; return a
def over(a,b):
    A=b[...,3:]+a[...,3:]*(1-b[...,3:]); C=(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(A,1e-4); return np.dstack([C,A])
def edge(m,w,k):   # 빛은 왼쪽 위: 접힌 모서리의 밝은 선과 반대쪽 그늘
    b=B(m,w); d=b-np.roll(b,(int(w*1.6),int(w*.9)),(0,1)); return d*k
def drop(m,s,dy,k,clip):
    s_=B(np.roll(m,dy,0),s)*k*clip; a=np.zeros((*m.shape,4),'f4'); a[...,:3]=hx({'mono':'#2b2830','dark':'#000000','fairy':'#1d5647','dream':'#3a2d66'}.get(SET,'#5b2238')); a[...,3]=s_; return a
def save(a,n,w=900): 
    h=int(w*a.shape[0]/a.shape[1]); p=a.copy(); p[...,:3]*=p[...,3:]; p=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA); p[...,:3]/=np.maximum(p[...,3:],1e-3); f='/home/claude/r/apps/web/public/letter/'+SET+'/'+n+'.webp'; os.makedirs(os.path.dirname(f),exist_ok=True); Image.fromarray((p.clip(0,1)*255+.5).astype('u1')).save(f,quality=82,method=6); print(n,os.path.getsize(f))
SETS={'clean':('#F8DDE5','#FFF9FA','#EF7FA8','#FFFAFB'),'dream':('#DED6F4','#FDFBFF','#A58FE0','#FFFFFF'),'fairy':('#CBEBE0','#FAFFFD','#5FBFA2','#FFFFFF'),'gyaru':('#F79AC2','#FFF6FA','#F0408C','#FFF7FB'),'mono':('#F5F4F3','#FFFFFF','#2A2729','#FFFFFF'),'dark':('#262427','#F7F5F5','#2A2729','#F1EEEF')}
SET=sys.argv[1]; PAPER,IN,CHK,LACE=SETS[SET]; R=16
def rr(g,x=0,y=0,w=W,h=H,q=R):
    g.new_sub_path(); g.arc(x+w-q,y+q,q,-math.pi/2,0); g.arc(x+w-q,y+h-q,q,0,math.pi/2); g.arc(x+q,y+h-q,q,math.pi/2,math.pi); g.arc(x+q,y+q,q,math.pi,1.5*math.pi); g.close_path()
def tri(g,x0,y0,x1,y1,x2,y2,q):  # 꼭짓점 1 을 둥글게
    a=math.hypot(x0-x1,y0-y1); b=math.hypot(x2-x1,y2-y1); g.move_to(x0,y0); g.line_to(x1+(x0-x1)/a*q,y1+(y0-y1)/a*q); g.curve_to(x1+(x0-x1)/a*q*.4,y1+(y0-y1)/a*q*.4,x1+(x2-x1)/b*q*.4,y1+(y2-y1)/b*q*.4,x1+(x2-x1)/b*q,y1+(y2-y1)/b*q); g.line_to(x2,y2); g.close_path()
full=msk(rr)
# 앞면 (주소 쓰는 쪽)
f=paint(full,PAPER,1+edge(full,5,.10)); save(f,'front')
# 안쪽: 깅엄 안감
c,g=surf(); g.set_source_rgb(*hx('#FFFFFF')); g.paint(); s=W/30
g.set_source_rgba(*hx(CHK),.62 if SET in('mono','dark') else .42)
for i in range(0,31,2): g.rectangle(i*s,0,s,H); g.fill()
for j in range(0,22,2): g.rectangle(0,j*s,W,s); g.fill()
gh=arr(c); wv=1+.05*np.sin(np.arange(W)*math.pi/1.5)[None]*1+.0
gh[...,:3]=(gh[...,:3]*tex[...,None]*wv[...,None]).clip(0,1); gh[...,3]=1
inner=msk(lambda g: rr(g,26,22,W-52,H-44,8)); b=paint(full,IN); lin=gh.copy(); lin[...,3]=inner; b=over(b,lin)
sh=np.linspace(.70,1,H)[:,None]**.0*(1-.30*np.exp(-((np.arange(H)[:,None]-H*.62)/(H*.26))**2)); b[...,:3]*=sh[...,None]; save(b,'inside')
# 앞주머니: 옆 덮개 둘 위에 아래 덮개
TY=H*.60
L=msk(lambda g: tri(g,0,0,W*.485,H*.535,0,H,70)); Rg=msk(lambda g: tri(g,W,0,W*.515,H*.535,W,H,70)); Bt=msk(lambda g: tri(g,0,H,W*.5,H*.435,W,H,120))
L*=full; Rg*=full; Bt*=full
p=paint(L,PAPER,.985+edge(L,3,.12)); p=over(p,paint(Rg,PAPER,.965+edge(Rg,3,.12))); un=np.maximum(L,Rg)
p=over(p,drop(Bt,13,-5,.30,un)); p=over(p,drop(Bt,3,-1,.25,un)); p=over(p,paint(Bt,PAPER,1.0+edge(Bt,3.2,.16)+np.linspace(.0,-.035,H)[:,None])); save(p,'pocket')
# 덮개. 가장자리 안쪽에 흰 레이스를 덧댐
FH=int(H*.70)
def flap(g,k=0): tri(g,k*1.9,0,W/2,FH-46-k*1.25,W-k*1.9,0,150)
def lacem():
    m=np.zeros((FH+400,W+400),'u1'); m[200:200+FH,200:200+W]=(msk(flap,FH)>.5)*255; m=(cv2.GaussianBlur(m,(0,0),4)>127).astype('u1')
    c=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype('f4')-200; c=c[(c[:,1]>3)]; i=np.argmin(c[:,0]); c=np.roll(c,-i,0)
    if c[len(c)//2,1]<FH*.3: c=c[::-1]
    c=cv2.GaussianBlur(c.reshape(-1,1,2),(1,41),9,borderType=cv2.BORDER_REPLICATE)[:,0]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; n=int(round(d[-1]/31)); 
    at=lambda t: np.array([np.interp(t,d,c[:,0]),np.interp(t,d,c[:,1])])
    cc,g=surf(FH); g.rectangle(0,2,W,FH); g.clip(); g.set_source_rgb(1,1,1); Q=[]
    for i in range(n):
        t=(i+.5)*d[-1]/n; p=at(t); v=at(t+3)-at(t-3); v/=np.hypot(*v)+1e-6; nn=np.array([-v[1],v[0]]); nn=nn if nn[1]>0 else -nn; Q.append((p,v,nn)); g.arc(*(p+nn*8),17.5,0,7); g.fill()
    g.set_line_width(22); g.move_to(*c[0]); [g.line_to(*q) for q in c[::6]]; g.stroke(); g.set_operator(cairo.OPERATOR_DEST_OUT)
    for p,v,nn in Q:
        g.arc(*(p+nn*15),4.3,0,7); g.fill()
        for e in(-9.5,9.5): g.arc(*(p+nn*8.5+v*e),2.4,0,7); g.fill()
    return arr(cc)[...,3]
fm=msk(flap,FH); lm=lacem()
for nm,col in(('flap',PAPER),('flapin',None)):
    a=np.zeros((FH,W,4),'f4'); 
    la=paint(lm,LACE,.97+edge(lm,1.4,.3)); a=over(a,la); a=over(a,drop(fm,5,3,.28,lm))
    if col: a=over(a,paint(fm,col,1.0+edge(fm,3.2,.14)+np.linspace(.012,-.01,FH)[:,None]))
    else:
        a=over(a,paint(fm,IN)); m2=msk(lambda g: flap(g,24),FH); l2=gh[:FH].copy(); l2[...,3]=m2; a=over(a,l2); a=a[::-1]
    save(a,nm)
# 봉투지: 편지지
