# 책상 · 표지 · 종이 조각 · 테이프
from paperkit import *
from numpy import pi
what=sys.argv[1:]
W,H=1080,1440
def light(a,k=.13): y,x=np.mgrid[0:a.shape[0],0:a.shape[1]].astype('f4'); d=np.hypot((x/a.shape[1]-.3)*1.1,(y/a.shape[0]-.22)); a=a.copy(); a[...,:3]=(a[...,:3]*(1+k*.45-k*d*1.35)[...,None]).clip(0,1); return a
def weave(h,w,p=5,k=.05): y,x=np.mgrid[0:h,0:w]; return 1+k*(np.sin(x*2*pi/p)*np.sin(y*2*pi/p))+k*.7*nz(B(rn(h,w),6,.7))*.35+k*.7*nz(B(rn(h,w),.7,6))*.35
def folds(h,w,n=5,seed=3,k=.16):
    r=np.random.RandomState(seed); y,x=np.mgrid[0:h,0:w].astype('f4'); z=np.zeros((h,w),'f4')
    for i in range(n):
        a=r.uniform(-.9,.9)+(.9 if i%2 else -.3); c,s=math.cos(a),math.sin(a); d=(x*s-y*c)/h; d=d+.05*np.sin((x*c+y*s)/h*r.uniform(3,7)+r.uniform(0,6)); d-=r.uniform(-.8,1.0); s_=r.uniform(.03,.09); z+=r.uniform(.5,1)*np.exp(-(d/s_)**2)*(.6+.4*np.sin((x*c+y*s)/h*2+i))
    z=B(z,14); gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=5); gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=5); d=-(gx*.7+gy); return 1+k*d/np.abs(d).max()
def cloth(col,k=1,seed=3): a=solid(H,W,col); a[...,:3]*=(weave(H,W)*folds(H,W,6,seed,.2*k))[...,None]; return light(a.clip(0,1))
def printed(f,fold=.16,seed=3,w=.03): a=draw(W,H,f); a[...,3]=1; a[...,:3]*=(weave(H,W,4,w)*folds(H,W,5,seed,fold))[...,None]; return light(a.clip(0,1))
def rect(g,c,x,y,w,h,al=1): g.set_source_rgba(*hx(c),al); g.rectangle(x,y,w,h); g.fill()
def star(g,x,y,r,rot=0,k=.46): 
    for i in range(10): a=rot-pi/2+i*pi/5; q=r if i%2==0 else r*k; g.line_to(x+q*math.cos(a),y+q*math.sin(a))
    g.close_path()
def heart(g,x,y,s): g.move_to(x,y+s*.9); g.curve_to(x-s*1.6,y-s*.1,x-s*.9,y-s*1.2,x,y-s*.35); g.curve_to(x+s*.9,y-s*1.2,x+s*1.6,y-s*.1,x,y+s*.9)
def flower(g,x,y,r,n=5,rot=0): 
    for i in range(n): a=rot+i*2*pi/n; g.new_sub_path(); g.arc(x+math.cos(a)*r*.62,y+math.sin(a)*r*.62,r*.46,0,7)
def scal(g,x,y,w,h,r): 
    n=max(3,round(w/(2*r))); m=max(3,round(h/(2*r))); g.rectangle(x,y,w,h)
    for i in range(n): 
        for yy in(y,y+h): g.new_sub_path(); g.arc(x+(i+.5)*w/n,yy,w/n/2,0,7)
    for j in range(m):
        for xx in(x,x+w): g.new_sub_path(); g.arc(xx,y+(j+.5)*h/m,h/m/2,0,7)
desks={}
desks['linen']=lambda: cloth('#EFEAE8',1.35)
desks['blush']=lambda: cloth('#F3CCD8',1.2,8)
def picnic(g):
    rect(g,'#FFF9FA',0,0,W,H); s=54
    for i in range(0,40,2): rect(g,'#F08FB2',i*s,0,s,H,.45); rect(g,'#F08FB2',0,i*s,W,s,.45)
desks['picnic']=lambda: printed(picnic,.2,5)
def bluestripe(g):
    rect(g,'#FBFCFE',0,0,W,H)
    for i in range(0,30): rect(g,'#B9D3EC',i*72,0,30,H,.85); rect(g,'#B9D3EC',i*72+40,0,4,H,.7)
desks['stripe']=lambda: printed(bluestripe,.15,12)
def candy(g):
    rect(g,'#FFFDFB',0,0,W,H); C=['#F7BCD0','#BFE3DB','#FBE6A8','#C9D6F5','#E6CDF2']; y=0;i=0
    while y<H: rect(g,C[i%5],0,y,W,20,.75); rect(g,C[i%5],0,y+27,W,5,.6); y+=92; i+=1
    r=np.random.RandomState(4)
    for j in range(9):
        for k in range(6): g.set_source_rgba(*hx(C[(j*2+k)%5]),.95); star(g,(k+.5*(j%2))*210+40,j*184+62,19,r.uniform(-.4,.4),.55); g.fill()
desks['candy']=lambda: printed(candy,.06,2,.012)
def wood(col,seed,k):
    r=np.random.RandomState(seed); a=solid(H,W,col); y,x=np.mgrid[0:H,0:W].astype('f4'); out=np.ones((H,W),'f4')
    pw=270
    for i in range(4):
        s=slice(i*pw,(i+1)*pw); X=x[:,s]-(i+.5)*pw; Y=y[:,s]; ph=r.uniform(0,9); d=X/pw*7+1.6*np.sin(Y/H*r.uniform(2,4)+ph)+.9*np.sin(Y/H*r.uniform(6,9)+ph*2)*np.exp(-(X/pw*2)**2); ring=np.sin(d*pi*1.5+2.2*nz(B(rn(H,pw),7,130))*.35)
        out[:,s]=1+k*(.5*ring+.55*nz(B(rn(H,pw),1.2,60))*.5+.35*nz(B(rn(H,pw),30,200))*.5)+r.uniform(-.03,.03); out[:,i*pw:i*pw+3]*=.72; out[:,i*pw+3:i*pw+6]*=1.03
    a[...,:3]*=out[...,None]; return light(a.clip(0,1),.2)
desks['wood']=lambda: wood('#DDBFA4',4,.07); desks['whitewood']=lambda: wood('#EFE9E5',9,.035)
def tile():
    s=120; a=solid(H,W,'#F2EDEE'); y,x=np.mgrid[0:H,0:W]; c=((x//s+y//s)%2).astype('f4'); a[...,:3]=np.where(c[...,None]>0,hx('#F4A9C2'),hx('#FCF7F6')); fx=np.minimum(x%s,s-1-x%s); fy=np.minimum(y%s,s-1-y%s); e=np.minimum(fx,fy).astype('f4')
    a[...,:3]*=np.where(e<2,.86,1)[...,None]; g=np.exp(-((x%s-30)/40.)**2-((y%s-24)/26.)**2)*.05; a[...,:3]+=g[...,None]; a[...,:3]*=(1+.018*nz(B(rn(H,W),40)))[...,None]; return light(a.clip(0,1),.2)
desks['tile']=tile
def lacecloth():
    base=cloth('#F6BFD0',.7,4)
    def f(g):
        g.set_source_rgb(1,1,1); s=180
        for j in range(-1,11):
            for i in range(-1,7):
                x,y=i*s+(j%2)*s/2,j*s*.86; 
                for k in range(12): a=k*pi/6; g.new_sub_path(); g.arc(x+math.cos(a)*68,y+math.sin(a)*68,17,0,7)
                g.fill(); g.arc(x,y,66,0,7); g.fill(); g.set_line_width(5)
                for k in range(6): a=k*pi/3+pi/6; g.move_to(x+80*math.cos(a),y+80*math.sin(a)); g.line_to(x+106*math.cos(a),y+106*math.sin(a)); g.stroke()
        g.set_operator(cairo.OPERATOR_DEST_OUT)
        for j in range(-1,11):
            for i in range(-1,7):
                x,y=i*s+(j%2)*s/2,j*s*.86
                for k in range(8): a=k*pi/4; g.save(); g.translate(x+math.cos(a)*32,y+math.sin(a)*32); g.rotate(a); g.scale(1.7,1); g.arc(0,0,8.5,0,7); g.restore(); g.fill()
                for k in range(24): a=k*pi/12; g.arc(x+math.cos(a)*57,y+math.sin(a)*57,3.6,0,7); g.fill()
                for k in range(12): a=k*pi/6; g.arc(x+math.cos(a)*70,y+math.sin(a)*70,6.5,0,7); g.fill()
                g.arc(x,y,8,0,7); g.fill()
    l=draw(W,H,f); m=l[...,3]; sh=np.zeros_like(l); sh[...,:3]=hx('#8E3F5A'); sh[...,3]=B(np.roll(m,(6,4),(0,1)),5)*.3; l[...,:3]=(hx('#FFFCFB')*weave(H,W,4,.05)[...,None]).clip(0,1); return over(over(base,sh),l)
desks['lace']=lacecloth
def dark(): a=solid(H,W,'#232024'); a[...,:3]*=(1+.05*nz(B(rn(H,W),1.3))+.05*nz(B(rn(H,W),3)))[...,None]; return light(a.clip(0,1),.7)
desks['night']=dark
# ---------- 표지
CW,CH=900,1360
def leather(col,k=1):
    n=cv2.resize(rn(CH//5,CW//5),(CW,CH),interpolation=cv2.INTER_CUBIC); n2=B(rn(CH,CW),3.2); h=nz(np.abs(nz(n))+.6*np.abs(nz(n2))); d=h-np.roll(h,(2,2),(0,1)); a=solid(CH,CW,col); a[...,:3]=(a[...,:3]*(1+.055*k*nz(B(d,.8)))[...,None]); return a
def fabric(f): a=draw(CW,CH,f); a[...,3]=1; a[...,:3]*=weave(CH,CW,5,.06)[...,None]; return a
def finish(a,plate='#FFFBF8',ink='#D9A4B4',thread='#FFFFFF',metal=None,round_=34):
    y,x=np.mgrid[0:CH,0:CW].astype('f4'); a=a.copy()
    # 책등 쪽 홈 두 줄
    for cx,s,k in((62,9,-.3),(74,8,.16),(20,26,.07)): a[...,:3]*=(1+k*np.exp(-((x-cx)/s)**2))[...,None]
    def rr(g,m,q): g.new_sub_path(); g.arc(CW-m-q,m+q,q,-pi/2,0); g.arc(CW-m-q,CH-m-q,q,0,pi/2); g.line_to(m,CH-m); g.line_to(m,m); g.close_path()
    if thread:
        def st(g): g.set_source_rgb(1,1,1); g.set_line_width(5); g.set_dash([18,11]); g.move_to(104,30); g.line_to(CW-30-24,30); g.arc(CW-54,54,24,-pi/2,0); g.line_to(CW-30,CH-54); g.arc(CW-54,CH-54,24,0,pi/2); g.line_to(104,CH-30); g.stroke()
        s=draw(CW,CH,st)[...,3]; sh=B(np.roll(s,(3,2),(0,1)),2); a[...,:3]*=(1-.35*sh)[...,None]; t=np.zeros_like(a); t[...,:3]=hx(thread); t[...,3]=s; a=over(a,lit(t,s,1.5,.5))
    # 이름표
    px,py,pw,ph=CW/2+37-250,300,500,300
    p=mask(CW,CH,lambda g:(g.new_sub_path(),g.arc(px+pw-26,py+26,26,-pi/2,0),g.arc(px+pw-26,py+ph-26,26,0,pi/2),g.arc(px+26,py+ph-26,26,pi/2,pi),g.arc(px+26,py+26,26,pi,1.5*pi),g.close_path()))
    a[...,:3]*=(1-.34*B(np.roll(p,8,0),9)*(1-p))[...,None]; q=solid(CH,CW,plate); q[...,:3]=(q[...,:3]*tex(CH,CW)[...,None]).clip(0,1); q[...,3]=p; a=over(a,lit(q,p,2,.2))
    ln=draw(CW,CH,lambda g:(g.set_source_rgb(*hx(ink)),g.set_line_width(3),g.rectangle(px+20,py+20,pw-40,ph-40),g.stroke(),g.set_line_width(1.5),g.rectangle(px+28,py+28,pw-56,ph-56),g.stroke())); a=over(a,ln)
    if metal:
        for cy in(0,CH):
            m=mask(CW,CH,lambda g:(g.move_to(CW,cy),g.line_to(CW-120,cy),g.curve_to(CW-70,abs(cy-50),CW-50,abs(cy-70),CW,abs(cy-120)),g.close_path())); mm=solid(CH,CW,metal); mm[...,:3]*=(.86+.3*np.sin((x+y*(1 if cy==0 else -1))/46)**2)[...,None]; mm[...,3]=m; a[...,:3]*=(1-.35*B(m,8)*(1-m))[...,None]; a=over(a,lit(mm.clip(0,1),m,3,.4))
    m=mask(CW,CH,lambda g:rr(g,0,round_)); a[...,3]=m; a=lit(a,m,5,.35); return light(a,.22)
covers={
 'pink':lambda: finish(leather('#E8B4C3'),thread='#FFF3F6'),
 'gingham':lambda: finish(fabric(lambda g:(rect(g,'#FFF7F9',0,0,CW,CH),[ (rect(g,'#EE86AA',i*60,0,30,CH,.5),rect(g,'#EE86AA',0,i*60,CW,30,.5)) for i in range(24)])),thread=None,ink='#E892AE'),
 'cream':lambda: finish(fabric(lambda g:rect(g,'#EFE7DD',0,0,CW,CH)),ink='#CDB9A6',thread='#CBB49E'),
 'black':lambda: finish(leather('#242126',1.6),plate='#F7F4F4',ink='#242126',thread=None,metal='#D9D9DE'),
 'mint':lambda: finish(leather('#A9DCCB'),ink='#8CC5B2',thread='#F4FFFB'),
 'denim':lambda: finish(fabric(lambda g:(rect(g,'#6E8DB8',0,0,CW,CH),[rect(g,'#FFFFFF',i*6,0,2.2,CH,.16) for i in range(150)])),ink='#9FB6D4',thread='#F2C48D'),
 'star':lambda: finish(fabric(lambda g:(rect(g,'#F9C7D6',0,0,CW,CH),g.set_source_rgb(*hx('#2B2529')),[(star(g,(i+.5*(j%2))*150+10,j*118+30,25,0,.42),g.fill()) for j in range(13) for i in range(7)])),thread=None,ink='#2B2529'),
}
# ---------- 종이 조각 (스티커)
def lined(w,h,base,line,gap,x0=None,red=None):
    def f(g):
        rect(g,base,0,0,w,h)
        for y in np.arange(gap*1.4,h,gap): rect(g,line,0,y,w,2.4)
        if x0: rect(g,red,x0,0,3,h)
    a=draw(w,h,f); a[...,3]=1; return a
def gridp(w,h,base,line,gap):
    def f(g): rect(g,base,0,0,w,h); [rect(g,line,x,0,2,h) for x in np.arange(gap,w,gap)]; [rect(g,line,0,y,w,2) for y in np.arange(gap,h,gap)]
    a=draw(w,h,f); a[...,3]=1; return a
def patt(w,h,f): a=draw(w,h,f); a[...,3]=1; return a
def env_piece():
    P=PUB+'letter/clean/'; o=lambda n:Image.open(P+n+'.webp').convert('RGBA'); f=o('flapin'); i=o('inside'); S=Image.new('RGBA',(i.width,i.height+f.height-4)); S.alpha_composite(f,(0,0)); S.alpha_composite(i,(0,f.height-4)); S.alpha_composite(o('pocket'),(0,f.height-4)); return np.asarray(S).astype('f4')/255
def doily():
    s=760; c=s/2
    def f(g):
        g.set_source_rgb(1,1,1); n=20
        for i in range(n): a=i*2*pi/n; g.arc(c+math.cos(a)*300,c+math.sin(a)*300,56,0,7); g.fill()
        g.arc(c,c,310,0,7); g.fill(); g.set_operator(cairo.OPERATOR_DEST_OUT)
        for i in range(n):
            a=i*2*pi/n; g.arc(c+math.cos(a)*316,c+math.sin(a)*316,17,0,7); g.fill()
            for d in(-.09,0,.09): g.arc(c+math.cos(a+d)*(344-abs(d)*90),c+math.sin(a+d)*(344-abs(d)*90),5,0,7); g.fill()
            b=a+pi/n; g.save(); g.translate(c+math.cos(b)*262,c+math.sin(b)*262); g.rotate(b); g.scale(1.9,1); g.arc(0,0,11,0,7); g.restore(); g.fill()
        for i in range(60): a=i*2*pi/60; g.arc(c+math.cos(a)*226,c+math.sin(a)*226,5,0,7); g.fill()
    a=draw(s,s,f); m=a[...,3]; a[...,:3]=(hx('#FFFDFC')*tex(s,s,1.4)[...,None]).clip(0,1); return lit(a,m,2,.35)
def film():
    w,h=1100,300
    def f(g):
        rect(g,'#1B181A',0,0,w,h)
        g.set_operator(cairo.OPERATOR_CLEAR)
        for x in range(14,w,46):
            for y in(16,h-46): g.rectangle(x,y,24,30); g.fill()
        g.set_operator(cairo.OPERATOR_OVER)
        C=['#F6BFD0','#FBE9EF','#CFE3F3','#F3D9E8']
        for i in range(4): rect(g,C[i],18+i*270,62,252,h-124,.92)
    a=draw(w,h,f); m=a[...,3]; return lit(a,m,2,.4)
def postmark():
    s=700
    def f(g):
        g.set_source_rgba(*hx('#3C4B86'),1); c=250
        for r,l in((205,9),(140,5)): g.set_line_width(l); g.arc(c,300,r,0,7); g.stroke()
        g.set_line_width(8)
        for i in range(6):
            y=170+i*52; g.move_to(440,y)
            for x in range(440,690,4): g.line_to(x,y+9*math.sin((x-440)/22))
            g.stroke()
        g.select_font_face('DejaVu Serif',0,1); g.set_font_size(46)
        for t,y in(('WITH',285),('LOVE',340)): e=g.text_extents(t); g.move_to(c-e[2]/2,y); g.show_text(t)
        g.set_font_size(38); T='PAIRY POST OFFICE'
        for i,ch in enumerate(T): a=-pi*1.0+ (i+.5)*pi*1.0/len(T); g.save(); g.translate(c+math.cos(a)*158,300+math.sin(a)*158); g.rotate(a+pi/2); e=g.text_extents(ch); g.move_to(-e[2]/2,0); g.show_text(ch); g.restore()
        for i in range(3): star(g,c+(i-1)*70,300+170-abs(i-1)*12,13); g.fill()
    a=draw(s,600,f); n=nz(B(rn(600,s),2.6))+nz(B(rn(600,s),22))*.8; a[...,3]*=np.clip(.86+n*.28,0.05,.92); return a
def burst():
    w,h=820,620
    def f(g):
        n=17; r=np.random.RandomState(6)
        for i in range(n*2): a=i*pi/n; q=(1 if i%2==0 else .72)+r.uniform(-.05,.05)*(i%2==0); g.line_to(w/2+math.cos(a)*q*w*.47,h/2+math.sin(a)*q*h*.47)
        g.close_path()
    m=mask(w,h,f); a=solid(h,w,'#FBEFA6'); a[...,:3]=(a[...,:3]*tex(h,w)[...,None]).clip(0,1); a[...,3]=m; l=draw(w,h,lambda g:(g.set_source_rgb(*hx('#3A3338')),g.set_line_width(5),f(g),g.stroke())); return over(a,l)
def label():
    w,h=860,470
    def f(g):
        rect(g,'#FFF6F2',0,0,w,h); g.set_source_rgb(*hx('#E27296')); g.set_line_width(7)
        for m,q in((20,24),(34,16)): g.new_sub_path(); g.arc(w-m-q,m+q,q,-pi/2,0); g.arc(w-m-q,h-m-q,q,0,pi/2); g.arc(m+q,h-m-q,q,pi/2,pi); g.arc(m+q,m+q,q,pi,1.5*pi); g.close_path(); g.stroke(); g.set_line_width(2.5)
        rect(g,'#E27296',34,34,w-68,96); g.select_font_face('DejaVu Serif',0,1); g.set_font_size(50); g.set_source_rgb(1,1,1); t='KEEP THIS DAY'; e=g.text_extents(t); g.move_to(w/2-e[2]/2,100); g.show_text(t)
        for y in(216,298,380): rect(g,'#E9A3B9',70,y,w-140,3)
    a=patt(w,h,f); m=mask(w,h,lambda g:(g.rectangle(6,6,w-12,h-12))); a[...,:3]=(a[...,:3]*tex(h,w)[...,None]).clip(0,1); a[...,3]=m; return lit(a,m,2,.2)
def notepad():
    w,h=640,720; a=patt(w,h,lambda g:(rect(g,'#F6C9D6',0,0,w,h),rect(g,'#EFB4C6',0,0,w,64))); y,x=np.mgrid[0:h,0:w].astype('f4'); a[...,:3]*=(1-.05*np.exp(-((y-64)/10)**2)+.05*(y/h))[...,None]; a[...,:3]=(a[...,:3]*tex(h,w)[...,None]).clip(0,1); m=mask(w,h,lambda g:(g.move_to(8,8),g.line_to(w-8,8),g.line_to(w-8,h-22),g.curve_to(w-90,h-4,w-200,h-10,8,h-12),g.close_path())); a[...,3]=m; return lit(a,m,2,.25)
def pressed():
    s=900; out=np.zeros((s,s,4),'f4'); r=np.random.RandomState(3)
    def stem(pts,c,w_): 
        nonlocal out; l=draw(s,s,lambda g:(g.set_source_rgb(*hx(c)),g.set_line_width(w_),g.set_line_cap(1),g.move_to(*pts[0]),g.curve_to(*pts[1],*pts[2],*pts[3]),g.stroke())); out=over(out,lit(l,l[...,3],2,.5))
    def petal(cx,cy,a,L,Wd,c1,c2):
        nonlocal out; y,x=np.mgrid[0:s,0:s].astype('f4'); u=((x-cx)*math.cos(a)+(y-cy)*math.sin(a))/L; v=(-(x-cx)*math.sin(a)+(y-cy)*math.cos(a))/Wd; notch=.07*np.exp(-(v/.12)**2); ed=np.clip(np.sin(np.clip(u+notch,0,1)**.75*pi),0,1)**.62*(1+.05*np.sin(u*17+cx)); m=np.clip((ed-np.abs(v))*Wd/2.2,0,1)*(u>0)*(u+notch<1)
        vein=np.zeros_like(u)
        for k in np.linspace(-.75,.75,9): vein+=np.exp(-((v-k*ed)/.022)**2)
        t=np.clip(u*1.25,0,1)[...,None]; col=hx(c1)*(1-t)+hx(c2)*t; n=nz(B(rn(s,s),9))[...,None]*.02; p=np.zeros((s,s,4),'f4'); p[...,:3]=(col*(1-.13*vein[...,None]*(1-t*.5))+n).clip(0,1); p[...,3]=B(m.astype('f4'),1)*.9; out=over(out,lit(p,p[...,3],3,.3))
    G='#8C9A6B'
    stem([(300,880),(330,700),(420,560),(400,330)],G,9); stem([(345,730),(470,680),(560,600),(620,470)],G,7); stem([(330,790),(250,700),(190,640),(170,560)],G,6)
    for cx,cy,R_,ro in((400,300,215,.2),(640,430,165,1.0),(165,540,110,.6)):
        for i in range(5): petal(cx,cy,ro+i*2*pi/5+r.uniform(-.1,.1),R_,R_*.42,'#E88FAE','#FBE3EA')
        for i in range(13):
            a=i*2*pi/13+ro; L=R_*r.uniform(.24,.4); x,y=cx+math.cos(a)*L,cy+math.sin(a)*L; l=draw(s,s,lambda g:(g.set_source_rgb(*hx('#C9738F')),g.set_line_width(2.6),g.move_to(cx,cy),g.line_to(x,y),g.stroke(),g.set_source_rgb(*hx('#E3B34F')),g.arc(x,y,6,0,7),g.fill())); out=over(out,l)
    return out
def disc():
    s=700; y,x=np.mgrid[0:s,0:s].astype('f4'); d=np.hypot(x-350,y-350); a=np.arctan2(y-350,x-350); a_=np.zeros((s,s,4),'f4'); base=hx('#EDB0C1'); g=1+.035*np.sin(d*1.5)+.22*np.clip(np.cos(a*2-1.1),0,1)**9+.12*np.clip(np.cos(a*2+.6),0,1)**14
    a_[...,:3]=(base*g[...,None]).clip(0,1); a_[...,3]=np.clip(340-d,0,1)*np.clip(d-13,0,1); lab=np.clip(118-d,0,1)[...,None]; a_[...,:3]=a_[...,:3]*(1-lab)+hx('#FFF6F2')*lab
    for r_ in(118,330,150): a_[...,:3]*=(1-.16*np.exp(-((d-r_)/2.5)**2))[...,None]
    l=draw(s,s,lambda g:(g.set_source_rgb(*hx('#D9467A')),heart(g,350,290,26),g.fill(),g.set_line_width(3),g.arc(350,350,104,0,7),g.stroke())); l[...,3]*=a_[...,3]; return lit(over(a_,l),a_[...,3],2,.25)
def ribbonstrip():
    w,h=1100,240
    def f(g):
        rect(g,'#FFFFFF',0,0,w,h)
        for i in range(9):
            x,y=60+i*122,h/2+(12 if i%2 else -12); g.set_source_rgb(*hx('#F0719A' if i%2 else '#F9A9C2')); g.set_line_width(9); g.set_line_cap(1)
            for s in(-1,1): g.move_to(x,y); g.curve_to(x+s*20,y-44,x+s*62,y-34,x+s*46,y); g.curve_to(x+s*40,y+16,x+s*18,y+10,x,y); g.stroke(); g.move_to(x,y); g.curve_to(x+s*8,y+20,x+s*22,y+30,x+s*28,y+54); g.stroke()
    return torn(w,h,patt(w,h,f),'lrtb',seed=9,rough=.5,core=5)
def cake():
    from PIL import ImageFilter
    P=PUB+'parts/'; cr=Image.open(P+'cream.webp').convert('RGBA'); be=Image.open(P+'berry.webp').convert('RGBA'); s=900
    m=mask(s,s,lambda g:heart(g,450,410,300)); d=cv2.distanceTransform((m>.5).astype('u1'),cv2.DIST_L2,5); a=np.zeros((s,s,4),'f4'); z=np.clip(d/46,0,1); z=np.sqrt(1-(1-z)**2); L=1+.35*(B(z.astype('f4'),4)-np.roll(B(z.astype('f4'),4),(6,4),(0,1)))*6; a[...,:3]=(hx('#F9B9CB')*L[...,None]).clip(0,1); a[...,3]=m
    I=Image.fromarray((a*255).astype('u1')); r=np.random.RandomState(2)
    c=max(cv2.findContours((m>.5).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]; dd=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; n=24
    def put(im,x,y,w,rot,sh=.28):
        q=im.resize((w,int(w*im.height/im.width)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); S=Image.new('RGBA',q.size,(110,30,55,0)); S.putalpha(q.getchannel('A').point(lambda v:int(v*sh))); L_=Image.new('RGBA',I.size); L_.paste(S,(int(x-q.width/2),int(y-q.height/2)+8)); I.alpha_composite(L_.filter(ImageFilter.GaussianBlur(5))); L_=Image.new('RGBA',I.size); L_.paste(q,(int(x-q.width/2),int(y-q.height/2))); I.alpha_composite(L_)
    for i in range(n): t=dd[-1]*i/n; x=np.interp(t,dd,c[:,0]); y=np.interp(t,dd,c[:,1]); x+=(450-x)*.09; y+=(400-y)*.09; put(cr,x,y,112,r.uniform(0,360))
    for x,y,w,ro in((330,330,130,-14),(470,390,150,8),(600,310,130,16),(440,540,125,-6)): put(be,x,y,w,ro)
    return np.asarray(I).astype('f4')/255
scr={
 'tornlined':lambda: torn(760,560,lined(760,560,'#FFFDF8','#A9C7E6',52,96,'#EE93A9'),'tbr',2),
 'torngrid':lambda: torn(640,640,gridp(640,640,'#FFFFFF','#C9D8EA',36),'lb',4),
 'tornpink':lambda: torn(560,760,solid(760,560,'#F2C0CF'),'rbt',5,1.3,9),
 'tornkraft':lambda: torn(760,520,solid(520,760,'#D9BC9C'),'tblr',7,1.1,8,2),
 'tornblue':lambda: torn(620,700,lined(620,700,'#D6EBF1','#8FBFCB',44),'rl',8),
 'starscrap':lambda: torn(520,900,patt(520,900,lambda g:(rect(g,'#F6C2D3',0,0,520,900),g.set_source_rgb(*hx('#2B2529')),[(star(g,(i+.5*(j%2))*150+36,j*98+34,23,0,.42),g.fill()) for j in range(10) for i in range(4)])),'tb',11),
 'notepad':notepad,'keeplabel':label,'doily':doily,'filmstrip':film,'postmark':postmark,'burst':burst,'openletter':env_piece,'pressedflower':pressed,'vinyl':disc,'bowtape':ribbonstrip,'heartcake':cake}
TW,TH=900,180
def tape(a,m,al=.93): a=a.copy(); a[...,:3]=(a[...,:3]*tex(TH,TW,.8)[...,None]).clip(0,1); a[...,3]=m*al; return lit(a,m,1.6,.18)
def zig(g):
    g.move_to(6,8)
    g.line_to(TW-6,8); [g.line_to(TW-6-(10 if i%2 else 0),8+i*(TH-16)/14) for i in range(1,14)]; g.line_to(TW-6,TH-8); g.line_to(6,TH-8); [g.line_to(6+(10 if i%2 else 0),TH-8-i*(TH-16)/14) for i in range(1,14)]; g.close_path()
def rip(seed): t=tear(TW,TH,'lr',.9,m=8,seed=seed); return t
def clear():
    m=mask(TW,TH,zig); a=solid(TH,TW,'#FBFAF7'); y,x=np.mgrid[0:TH,0:TW].astype('f4'); s=np.exp(-(((x+y*.6)%310-120)/16)**2)*.35+np.exp(-(((x-y*.4)%470-200)/7)**2)*.3; a[...,3]=m*(.34+s+.05*nz(B(rn(TH,TW),14,40))).clip(.2,.85); e=m-cv2.erode(m,np.ones((5,5))); a[...,3]=np.clip(a[...,3]+e*.25,0,1); return a
tapes={
 'pinktorn':lambda: tape(solid(TH,TW,'#F59DBA'),mask(TW,TH,rip(3)),.88),
 'green':lambda: tape(solid(TH,TW,'#BBD38A'),mask(TW,TH,rip(5)),.9),
 'clear':clear,
 'heart':lambda: tape(patt(TW,TH,lambda g:(rect(g,'#FFF9FA',0,0,TW,TH),g.set_source_rgb(*hx('#EE5F8E')),[(heart(g,40+i*75,TH/2-5+(24 if i%2 else -24),17),g.fill()) for i in range(13)])),mask(TW,TH,zig)),
 'star':lambda: tape(patt(TW,TH,lambda g:(rect(g,'#2A2529',0,0,TW,TH),g.set_source_rgb(*hx('#FFF6F8')),[(star(g,40+i*75,TH/2+(26 if i%2 else -26),20),g.fill()) for i in range(13)])),mask(TW,TH,zig)),
 'flower':lambda: tape(patt(TW,TH,lambda g:(rect(g,'#D9E9F6',0,0,TW,TH),[(g.set_source_rgb(1,1,1),flower(g,50+i*90,TH/2+(26 if i%2 else -26),30,5,i),g.fill(),g.set_source_rgb(*hx('#F6C95C')),g.arc(50+i*90,TH/2+(26 if i%2 else -26),8,0,7),g.fill()) for i in range(11)])),mask(TW,TH,zig)),
 'stripe':lambda: tape(patt(TW,TH,lambda g:(rect(g,'#FFFDFC',0,0,TW,TH),g.set_source_rgb(*hx('#F2A0BA')),g.set_line_width(24),[(g.move_to(i*64,TH),g.line_to(i*64+TH,0),g.stroke()) for i in range(-3,16)])),mask(TW,TH,zig)),
 'lace':lambda: (lambda l:lit(np.dstack([(np.ones((TH,TW,3))*hx('#FFFDFC')).astype('f4'),l]),l,1.6,.4))(draw(TW,TH,lambda g:(g.set_source_rgb(1,1,1),g.rectangle(0,44,TW,TH-88),g.fill(),[(g.arc(25+i*50,y,28,0,7),g.fill()) for i in range(18) for y in(44,TH-44)],g.set_operator(cairo.OPERATOR_DEST_OUT),[(g.arc(25+i*50,y,8,0,7),g.fill()) for i in range(18) for y in(38,TH-38)],[(flower(g,25+i*50,TH/2,15),g.fill()) for i in range(18)],[(g.arc(i*50,y,4,0,7),g.fill()) for i in range(19) for y in(62,TH-62)]))[...,3]),
}
tot=0
for n,f in desks.items():
    if 'desk' in what or n in what: tot+=save(f(),f'desks/{n}.webp',900,74)
for n,f in covers.items():
    if 'cover' in what or n in what: tot+=save(f(),f'covers/{n}.webp',640,82)
for n,f in scr.items():
    if 'scrap' in what or n in what: a=trim(f()); tot+=save(a,f'stickers/{n}.webp',520 if a.shape[1]>=a.shape[0]*.8 else 400,84)
for n,f in tapes.items():
    if 'tape' in what or n in what: tot+=save(f(),f'tapes/{n}.webp',600,86)
print(tot//1024,'KB')
