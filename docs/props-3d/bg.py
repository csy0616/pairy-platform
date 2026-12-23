# 무늬 파일: 글리터 레오파드 · 누빔 새틴 · 브러시드 스틸 · 글리터 (전부 숫자로 만듦)
import numpy as np, cv2, sys
W,H=900,1200; D='/home/claude/r/apps/web/public/backgrounds/'
rng=np.random.default_rng(11)
def noise(s,seed=0,w=W,h=H): r=np.random.default_rng(seed).random((max(2,int(h/s)+3),max(2,int(w/s)+3)),dtype='f4'); return cv2.resize(r,(w,h),interpolation=cv2.INTER_CUBIC)
def hx(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)],'f4')/255
def save(n,a,q=80): cv2.imwrite(D+n+'.webp',cv2.cvtColor((a.clip(0,1)*255+.5).astype('u1'),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,q])
def glitter(seed,s=2.1):  # 알갱이마다 밝기가 다른 반짝이: 0(어둠)~1(번쩍)
    r=np.random.default_rng(seed); g=r.random((int(H/s),int(W/s)),dtype='f4'); g=cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR); g2=r.random((H//4,W//4),dtype='f4'); g2=cv2.resize(g2,(W,H),interpolation=cv2.INTER_CUBIC); return (g*.75+g2*.25)
def flares(a,n,seed,k=1.0,smin=8,smax=34):
    r=np.random.default_rng(seed); L=np.zeros((H,W),'f4')
    for i in range(n):
        x,y=r.random()*W,r.random()*H; s=smin+(smax-smin)*r.random()**3; X=np.arange(W)-x; Y=np.arange(H)-y; x0,x1=max(0,int(x-s*3)),min(W,int(x+s*3)); y0,y1=max(0,int(y-s*3)),min(H,int(y+s*3)); XX,YY=np.meshgrid(X[x0:x1],Y[y0:y1])
        t=.3 if i%2 else 0; U=XX*np.cos(t)+YY*np.sin(t); V=-XX*np.sin(t)+YY*np.cos(t)
        f=np.exp(-abs(U)/s*1.6)*np.exp(-(V/(.7+s*.02))**2)+np.exp(-abs(V)/s*1.6)*np.exp(-(U/(.7+s*.02))**2)+.9*np.exp(-(U*U+V*V)/(s*.17)**2)+.22*np.exp(-(U*U+V*V)/(s*.7)**2); L[y0:y1,x0:x1]=np.maximum(L[y0:y1,x0:x1],f)
    return a+(1-a)*np.clip(L*k,0,1)[...,None]
def tint(g,dark,mid,lite): 
    g=np.clip(g,0,1)[...,None]; return np.where(g<.55,hx(dark)+(hx(mid)-hx(dark))*(g/.55),hx(mid)+(hx(lite)-hx(mid))*np.clip((g-.55)/.45,0,1)**2.2)
def leo(n,base,core,rim,seed):
    r=np.random.default_rng(seed); rm=np.zeros((H,W),'f4'); co=np.zeros((H,W),'f4'); pts=[]
    for _ in range(9000):
        p=(r.random()*(W+80)-40,r.random()*(H+80)-40); big=len(pts)<74; R=r.uniform(40,56) if big else r.uniform(13,20)
        if all((p[0]-q[0])**2+(p[1]-q[1])**2>((R+q[2])*1.02+8)**2 for q in pts): pts.append((*p,R,big))
    for x,y,R,big in pts:
        a0=r.random()*6.3; el=r.uniform(.72,.95); th=r.random()*3.14
        def P(k,ph): 
            t=np.linspace(0,2*np.pi,60,endpoint=False); rr=k*(1+.12*np.sin(3*t+ph)+.07*np.sin(5*t+ph*2)); u=rr*np.cos(t); v=rr*np.sin(t)*el; return np.stack([x+u*np.cos(th)-v*np.sin(th),y+u*np.sin(th)+v*np.cos(th)],1)
        ph=r.random()*6
        if big:
            cv2.fillPoly(co,[P(R*.8,ph).astype('i4')],1.,cv2.LINE_AA)
            n_=r.integers(2,5); t=a0; el=r.uniform(.62,.92)
            for i in range(n_):  # 끊어진 고리
                sp=2*np.pi/n_*r.uniform(.42,.74); wd=r.uniform(.75,1.25)
                for s in np.linspace(0,1,26):
                    a=t+sp*s; q=(x+np.cos(a)*R*.86*np.cos(th)-np.sin(a)*R*.86*el*np.sin(th),y+np.cos(a)*R*.86*np.sin(th)+np.sin(a)*R*.86*el*np.cos(th)); cv2.circle(rm,(int(q[0]*8),int(q[1]*8)),int(R*(.13+.1*np.sin(s*np.pi)**.7+r.random()*.04)*wd*8),1.,-1,cv2.LINE_AA,3)
                t+=2*np.pi/n_
        else: el=r.uniform(.45,.9); cv2.fillPoly(rm,[P(R*r.uniform(.6,1.05),ph).astype('i4')],1.,cv2.LINE_AA)
    ed=(noise(6,seed+3)-.5)*1.0+(noise(15,seed+4)-.5)*.9; rm=np.clip((cv2.GaussianBlur(rm,(0,0),2.4)+ed*.5-.5)*7+.5,0,1); co=np.clip((cv2.GaussianBlur(co,(0,0),3)+ed*.4-.5)*5+.5,0,1)
    g=glitter(seed); a=tint(g,*base); a=a+(tint(g,*core)-a)*co[...,None]; a=a+(tint(g,*rim)-a)*rm[...,None]
    return save(n,flares(a,26,seed+9,smax=46),78)
def quilt(n,dk,md,lt):
    y,x=np.mgrid[0:H,0:W].astype('f4'); s=300.; u=(x/s+y/(s*1.33)); v=(x/s-y/(s*1.33)); fu=u-np.round(u); fv=v-np.round(v)
    h=(np.abs(np.sin(np.pi*u))*np.abs(np.sin(np.pi*v)))**.42*1.15; an=np.arctan2(fv,fu)
    rr=np.sqrt(fu*fu+fv*fv); h+=.05*np.sin(an*13+noise(120,4)*6)*np.exp(-rr*7)*(rr>.03)+.02*noise(60,6); h=cv2.GaussianBlur(h,(0,0),3.2)*62
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8; nz=1/np.sqrt(gx*gx+gy*gy+1); L=(-gx*-.5-gy*-.62+.6)*nz; sp=np.clip((-gx*-.38-gy*-.52+.77)*nz,0,1)**26
    L=np.clip(L*.82+.1,0,1)[...,None]; a=np.where(L<.55,hx(dk)+(hx(md)-hx(dk))*(L/.55),hx(md)+(hx(lt)-hx(md))*((L-.55)/.45)); a=a+(1-a)*(sp*.75)[...,None]; a*=(1-.06*(noise(2,8)-.5))[...,None]
    d=np.sqrt((fu)**2+(fv)**2)*s*.72  # 큐빅 단추
    m=np.clip(11-d,0,1); an2=np.arctan2(fv-fu,fu+fv); fac=(.5+.5*np.sin(an2*5+1))*.75+.25; fac=np.where(d<5,.95,fac); a*=(1-.45*np.exp(-np.clip(d-10,0,99)/7)*(1-m))[...,None]; a=a*(1-m[...,None])+(np.stack([fac]*3,-1)*np.array([1,.97,.99]))*m[...,None]
    save(n,a,84)
def steel(n):
    r=np.random.default_rng(3); a=r.random((H,W),dtype='f4'); a=cv2.blur(a,(181,1)); a=cv2.blur(a,(61,1)); a=(a-a.mean())/a.std(); b=cv2.blur(r.random((H,W),dtype='f4'),(601,3)); b=(b-b.mean())/b.std()
    x=np.linspace(0,1,W); g=np.interp(x,[0,.12,.3,.44,.55,.66,.82,1],[.5,.44,.62,.8,.97,.82,.6,.5]); y=np.linspace(0,1,H)[:,None]; A=g[None]*(1.03-.08*y)+a*.021+b*.017; save(n,np.stack([A*.985,A*.99,A*1.01],-1),84)
def glit(n,c,seed): save(n,flares(tint(glitter(seed),*c),46,seed,smax=30),76)
J=dict(leopink=lambda:leo('leopink',('#d94f8d','#f58ebb','#ffd9ea'),('#c22270','#ec4f9b','#ffc0dc'),('#3d0320','#7d0f45','#f28abb'),5),leoblue=lambda:leo('leoblue',('#5d9ad6','#9cc9f2','#e6f5ff'),('#2f6fc4','#5c9fe8','#cfe8ff'),('#071a44','#173f86','#8fc0f5'),8),
 quiltpink=lambda:quilt('quiltpink','#d987a4','#f6c3d3','#ffeef3'),quiltblue=lambda:quilt('quiltblue','#7ba2d0','#bcd8f2','#f0f8ff'),steel=lambda:steel('steel'),
 glitblack=lambda:glit('glitblack',('#060507','#1d1a20','#b9b3c0'),21),glitsilver=lambda:glit('glitsilver',('#8b8b94','#c9c9d1','#ffffff'),22),glitroyal=lambda:glit('glitroyal',('#123a9c','#2f66d8','#bcd6ff'),23))
if __name__=='__main__':
    for k in(sys.argv[1:] or J): J[k]()
    S=np.zeros((400,300*len(J),3),'u1')
    for i,k in enumerate(J): S[:,i*300:i*300+300]=cv2.resize(cv2.imread(D+k+'.webp'),(300,400),interpolation=cv2.INTER_AREA)
    cv2.imwrite('/tmp/t/bgn.png',S)
