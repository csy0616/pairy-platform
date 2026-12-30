# 자라는 페어리 도트 그림: 봉오리 -> 아기 -> 꼬마 -> 요정 -> 빛의 요정. 키링마다 다른 아이, 기념일 옷(santa · hanbok · witch)도 한 장씩. python3 fairy_grow.py
#   가로 = 표정 (0 날개 폄, 1 날개 접음, 2 깜박, 3 먹기, 4 기쁨, 5 잠), 세로 = 단계
import os,math
from PIL import Image,ImageDraw
OUT='/home/claude/csy0616/pairy-platform/apps/web/public/fairy/'; os.makedirs(OUT,exist_ok=True)
C=56
# 날개, 날개 빛, 머리, 머리 그늘, 피부, 옷, 옷 그늘, 선, 볼, 꽃 가운데
PALS=dict(heart=((255,214,236),(255,255,255),(255,190,130),(206,120,72),(255,234,222),(140,150,255),(84,84,214),(92,36,70),(255,150,170),(255,232,140)),
 orb=((206,244,250),(255,255,255),(206,178,240),(150,116,204),(255,234,224),(255,140,176),(214,76,124),(66,44,92),(255,160,180),(255,222,130)),
 compact=((255,206,232),(255,250,255),(255,150,196),(214,96,150),(255,232,218),(150,120,255),(98,72,214),(84,28,78),(255,150,170),(255,226,110)),
 jelly=((206,240,255),(255,255,255),(130,200,250),(76,148,216),(255,234,222),(255,130,176),(214,72,124),(38,48,104),(255,150,170),(255,232,120)),
 moon=((180,214,255),(255,255,255),(236,232,255),(172,164,224),(255,232,224),(255,120,196),(196,52,150),(40,24,92),(255,150,180),(255,236,130)),
 perfume=((255,220,206),(255,252,248),(176,112,92),(126,72,60),(255,232,216),(92,206,180),(44,150,130),(84,34,50),(255,150,160),(255,226,110)))
LEAF,LEAFD=(126,206,140),(70,150,98)
def outline(I,ey):
    A=I.getchannel('A').point(lambda v:255 if v else 0); O=Image.new('RGBA',I.size)
    for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
        m=Image.new('L',I.size); m.paste(A,(dx,dy)); O.paste((*ey,255),(0,0),m)
    O.alpha_composite(I); return O
def bud(p,f):
    wg,wg2,hr,hd,sk,dr,dd,ey,bl,go=p; I=Image.new('RGBA',(C,C)); d=ImageDraw.Draw(I); cx=28; b=54; sway=(0,1,0,0,0,-1)[f]
    d.line([(cx,b),(cx,40)],fill=LEAFD,width=2); d.polygon([(cx-1,50),(cx-11,46),(cx-14,40),(cx-6,42)],fill=LEAF); d.polygon([(cx+2,48),(cx+12,44),(cx+15,38),(cx+7,40)],fill=LEAF); d.line([(cx-2,49),(cx-10,43)],fill=LEAFD); d.line([(cx+3,47),(cx+11,41)],fill=LEAFD)
    x=cx+sway; open_=(3 if f==3 else 1 if f==4 else 0)
    d.ellipse((x-11,18,x+11,42),fill=dd); d.polygon([(x-10,28),(x,8),(x+10,28)],fill=dd)            # 뒤 꽃잎
    d.polygon([(x-12-open_,30),(x-8-open_,14),(x-1,30),(x-2,42),(x-8,41)],fill=dr); d.polygon([(x+12+open_,30),(x+8+open_,14),(x+1,30),(x+2,42),(x+8,41)],fill=dr)
    d.polygon([(x-7,42),(x-7,28),(x,15),(x+7,28),(x+7,42)],fill=tuple(min(255,v+34) for v in dr)); d.line([(x,20),(x,36)],fill=dr); d.line([(x-8,20),(x-10,29)],fill=wg2); d.line([(x-4,27),(x-4,34)],fill=wg2)
    d.polygon([(x-9,42),(x-4,37),(x,41),(x+4,37),(x+9,42),(x+4,45),(x-4,45)],fill=LEAF)
    O=outline(I,ey); q=ImageDraw.Draw(O)
    y=33      # 봉오리 속에서 비치는 얼굴
    if f in(2,5): [q.line((x+s-1,y,x+s+1,y),fill=ey) for s in(-4,4)]
    elif f==4: [q.line([(x+s-1,y),(x+s,y-1),(x+s+1,y)],fill=ey) for s in(-4,4)]
    else: [q.rectangle((x+s-1,y-1,x+s,y+1),fill=ey) for s in(-3,4)]
    q.point([(x-6,y+2),(x+6,y+2)],fill=bl); 
    if f==3: q.rectangle((x-1,y+2,x+1,y+4),fill=dd)
    else: q.line((x-1,y+3,x+1,y+3),fill=ey) if f!=5 else None
    return O
# 키링마다 다른 아이: 날개, 머리, 옷, 머리 장식
LOOK=dict(heart=('heart','bob','bow','heart'),orb=('round','side','bubble','pearl'),compact=('fairy','twin','pleat','ribbon'),jelly=('cloud','fluff','puff','cloud'),moon=('sharp','long','gown','moon'),perfume=('leaf','braid','tulip','flower'))
WHITE,GOLD=(255,255,255),(255,212,92)
def wings(d,m,kind,ux,wy,W,t,s,p):
    wg,wg2,go=p[0],p[1],p[9]
    E=lambda k,x,y,r,ry=None:d.ellipse(sorted2(m([(ux-W*(x+r)*t,wy-W*y-W*(ry or r)),(ux-W*(x-r)*t,wy-W*y+W*(ry or r))],k)),fill=wg)
    for k in(0,1):
        low=s>1
        if kind=='heart':
            E(k,.72,.62,.34); E(k,.38,.82,.28); d.polygon(m([(ux+3,wy+3),(ux-W*.12*t,wy-W*.95),(ux-W*1.04*t,wy-W*.5)],k),fill=wg)
            if low: E(k,.5,-.22,.26); d.polygon(m([(ux+3,wy+3),(ux-W*.7*t,wy+W*.1),(ux-W*.4*t,wy+W*.5)],k),fill=wg)
        elif kind=='round':
            E(k,.62,.52,.46); d.polygon(m([(ux+3,wy+2),(ux-W*.3*t,wy-W*.8),(ux-W*.9*t,wy-W*.2)],k),fill=wg)
            if low: E(k,.56,-.26,.29)
        elif kind=='cloud':
            for x,y,r in((.36,.46,.32),(.68,.74,.28),(.86,.4,.27),(.62,.3,.28)): E(k,x,y,r)
            if low: E(k,.42,-.2,.25); E(k,.7,-.26,.2)
        elif kind=='sharp':
            d.polygon(m([(ux+3,wy+1),(ux-W*.2*t,wy-W*.72),(ux-W*.66*t,wy-W*1.06),(ux-W*1.1*t,wy-W*1.14),(ux-W*1.02*t,wy-W*.74),(ux-W*.62*t,wy-W*.2),(ux,wy+3)],k),fill=wg)
            d.polygon(m([(ux+3,wy+2),(ux-W*.6*t,wy-W*.34),(ux-W*1.06*t,wy-W*.42),(ux-W*1.0*t,wy-W*.12),(ux-W*.5*t,wy+W*.1),(ux,wy+4)],k),fill=wg)
            if low: d.polygon(m([(ux+3,wy+3),(ux-W*.46*t,wy+W*.16),(ux-W*.8*t,wy+W*.3),(ux-W*.7*t,wy+W*.48),(ux-W*.34*t,wy+W*.46),(ux+2,wy+6)],k),fill=wg)
        elif kind=='leaf':
            d.polygon(m([(ux+3,wy+1),(ux-W*.12*t,wy-W*.6),(ux-W*.5*t,wy-W*.98),(ux-W*1.0*t,wy-W*1.14),(ux-W*.98*t,wy-W*.6),(ux-W*.7*t,wy-W*.16),(ux,wy+4)],k),fill=wg)
            if low: d.polygon(m([(ux+3,wy+3),(ux-W*.4*t,wy-W*.02),(ux-W*.94*t,wy+W*.24),(ux-W*.6*t,wy+W*.5),(ux-W*.2*t,wy+W*.42),(ux+2,wy+6)],k),fill=wg)
        else:
            d.polygon(m([(ux+3,wy+1),(ux-W*.42*t,wy-W*.72),(ux-W*.9*t,wy-W*.98),(ux-W*1.12*t,wy-W*.8),(ux-W*1.08*t,wy-W*.3),(ux-W*.72*t,wy+W*.02),(ux,wy+4)],k),fill=wg)
            if low: d.polygon(m([(ux+3,wy+3),(ux-W*.5*t,wy+3),(ux-W*.78*t,wy+W*.28+2),(ux-W*.66*t,wy+W*.5+2),(ux-W*.3*t,wy+W*.46+2),(ux+2,wy+6)],k),fill=wg)
        d.line(m([(ux,wy),(ux-W*.5*t,wy-W*.45),(ux-W*.78*t,wy-W*.7)],k),fill=wg2)
        if s>2 and kind in('fairy','leaf','sharp'): d.line(m([(ux-W*.3*t,wy-W*.12),(ux-W*.8*t,wy-W*.32)],k),fill=wg2)
        if s>2: d.line(m([(ux,wy+4),(ux-W*.5*t,wy+W*.3)],k),fill=wg2)
        if s==4: [d.point(m([(ux-W*a*t,wy-W*b)],k),fill=go) for a,b in((.86,.62),(.82,.36),(.5,.62),(.5,-.3))]
def sorted2(P): (a,b),(c,e)=P; return [min(a,c),min(b,e),max(a,c),max(b,e)]
def dress(d,m,kind,s,by,bh,base,p,f):   # 돌려주는 값: 소매 색, 소매 끝
    sk,dr,dd,go=p[4],p[5],p[6],p[9]; sw=(5,6,8,10)[s-1]; hem=by+bh; hi=tuple(min(255,v+40) for v in dr); sl=None
    legs=lambda c=None:[(d.rectangle((x,by+bh-1,x+1,base),fill=sk),c and d.rectangle((x-(x<28),base-1-(s>2),x+1+(x>28),base),fill=c)) for x in(24,30)]
    def skirt(w,c,y1=hem,y0=by,top=4): d.polygon([(28-top,y0),(27+top,y0),(27+w,y1),(28-w,y1)],fill=c)
    if kind=='santa':
        R,RD=(236,52,80),(190,28,58); legs((74,44,58))
        if s==1: d.ellipse((22,by-1,33,hem+1),fill=R); d.line((23,hem,32,hem),fill=WHITE)
        else: skirt(sw+1,R); d.line((28-sw+2,hem-3,25,by+5),fill=RD); d.rectangle((28-sw-1,hem-(s>2),28+sw,hem),fill=WHITE); d.line((25,by+6-(s==2)*2,30,by+6-(s==2)*2),fill=(74,44,58)); d.rectangle((27,by+6-(s==2)*2,28,by+6-(s==2)*2),fill=GOLD)
        d.rectangle((24,by,31,by+(4 if s>2 else 2)),fill=R); d.rectangle((25,by,30,by+3),fill=WHITE) if s>1 else None; return R,WHITE
    if kind=='hanbok':
        T,TD,K=(255,238,170),(236,204,104),(222,62,92); skirt(sw+(s>1),K,base-(s>1)); d.rectangle((28-sw,base-2,27+sw,base-1),fill=(252,196,92)) if s>2 else None
        [d.line((x,by+4,28+(x-28)*2.2,base-4),fill=(184,40,72)) for x in(26,30)] if s>2 else None
        e=by+(6 if s>2 else 3); d.rectangle((23,by,32,e),fill=T); d.line((23,e,32,e),fill=TD) if s>2 else None; d.line([(26,by+2),(28,by+4),(30,by+2)],fill=WHITE); d.line((29,e-1,29,e+(5 if s>2 else 1)),fill=(92,120,230)); d.line((31,e-1,31,e+(3 if s>2 else 0)),fill=(92,120,230)); return T,(255,150,176)
    if kind=='witch':
        V,VD=(98,66,160),(66,42,116); d.polygon([(23,by),(32,by),(30+sw,hem+1),(25-sw,hem+1)],fill=(52,34,84)); legs((52,34,84)); skirt(sw,V); d.line([(26,by+3),(24,hem)],fill=VD); d.line((28-sw,hem,27+sw,hem),fill=(255,154,61)); d.rectangle((26,by+2,29,by+3),fill=(255,154,61)); return V,None
    if kind!='gown' or s<3: legs()
    if s==1: d.ellipse((22,by-1,33,hem+1),fill=dr); d.line((24,by+1,31,by+1),fill=dd)
    elif kind=='bubble':
        d.rectangle((24,by,31,by+3),fill=dr); d.ellipse((28-sw-1,by+1,27+sw+1,hem+1),fill=dr); d.arc((28-sw-1,by+1,28+sw,hem+1),20,160,fill=dd); d.line((25,by+4,30,by+4),fill=dd); [d.point((x,hem-3-(x%2)),fill=WHITE) for x in(28-sw+2,28,28+sw-3)]
    elif kind=='pleat':
        skirt(sw,dr); n=sw; [d.line([(27+(i-n/2)*.8,by+4),(28+(i-n/2)*2,hem)],fill=dd) for i in range(0,n+1,2)]; d.line((28-sw,hem,27+sw,hem),fill=WHITE); by+=2 if s>2 else 1; d.rectangle((24,by-2,31,by+2),fill=WHITE)
        d.polygon([(27,by+2),(23,by),(23,by+4)],fill=(255,84,140)); d.polygon([(28,by+2),(32,by),(32,by+4)],fill=(255,84,140)); d.rectangle((27,by+1,28,by+3),fill=go)
    elif kind=='puff':
        skirt(sw,dr); d.line((28-sw,hem,27+sw,hem),fill=WHITE) if s<3 else [d.ellipse((28-sw-1+i*(2*sw)/3.0,hem-3,28-sw+4+i*(2*sw)/3.0,hem+1),fill=WHITE) for i in range(3+(s>3))]; d.line((24,by+3,31,by+3),fill=dd); sl='puff'
    elif kind=='gown':
        y1=base-(s>2)*1 if s>2 else hem; d.polygon([(24,by),(31,by),(30,by+4),(28+sw,y1),(27-sw,y1),(25,by+4)],fill=dr); d.polygon([(27,by+4),(28,by+4),(30,y1),(25,y1)],fill=hi); d.line((25,by+4,30,by+4),fill=go); d.line((28-sw,y1,27+sw,y1),fill=dd)
    elif kind=='tulip':
        skirt(sw-1,dd)
        for x,w in((28-sw,sw*.9),(28+sw*.12,sw*.9),(28-sw*.45,sw*.9)): c=hi if abs(x-(28-sw*.45))<.1 else dr; d.polygon([(26,by+2),(29,by+2),(x+w,hem-1),(x+w/2,hem+2),(x,hem-1)],fill=c)
        d.rectangle((24,by,31,by+2),fill=dr)
    else:
        skirt(sw,dr); n=3 if s==2 else 4
        for i in range(n): x=28-sw+i*(2*sw)/n; d.polygon([(x,hem),(x+sw/n,hem+2),(x+2*sw/n,hem)],fill=dr)
        d.line((24,by+1,31,by+1),fill=dd); d.line([(26,by+3),(24,hem)],fill=dd); d.line([(30,by+3),(32,hem)],fill=dd)
    if s==4 and kind not in('gown','pleat','tulip'): d.line((28-sw+1,hem-2,28+sw-2,hem-2),fill=go)
    return sl,None
def fairy(p,f,s,look=('fairy','bob','flare','flower'),suit=None,W=None):      # s: 1 아기 2 꼬마 3 요정 4 빛의 요정
    wg,wg2,hr,hd,sk,dr,dd,ey,bl,go=p; wk,hk,dk,ok=look; I=Image.new('RGBA',(C,C)); d=ImageDraw.Draw(I); m=lambda P,k:[(2*28-1-x if k else x,y) for x,y in P]
    hw,hh=((9,14),(10,16),(10,17),(10,17))[s-1]; bh=(7,8,11,12)[s-1]; foot=(2,3,3,4)[s-1]; base=53; top=base-foot-bh-hh+3; cy=top+hh/2; by=base-foot-bh
    fold=f in(1,5); W=W or (8,12,16,18)[s-1]; ux=28-6; wy=by+2; x0,x1=28-hw,27+hw; chin=top+hh; big=s==4
    wings(d,m,wk,ux,wy,W,(.82 if s==1 else .62) if fold else 1,s,p)
    # 뒷머리
    if hk=='long': d.polygon([(x0,top+7),(x1,top+7),(x1+1+big,chin+(3,5,8,12)[s-1]),(x1-3,chin+(2,4,6,10)[s-1]),(28,chin+(2,3,5,8)[s-1]),(x0+3,chin+(2,4,6,10)[s-1]),(x0-1-big,chin+(3,5,8,12)[s-1])],fill=hr); [d.line(m([(x0+1,chin-2),(x0,chin+(2,3,5,9)[s-1])],k),fill=hd) for k in(0,1)]
    elif hk=='side' and s>1:
        g=(0,0,2,5)[s-1]; d.ellipse((x1-1,top+5,x1+7,top+13),fill=hr); d.polygon([(x1,top+9),(x1+8,top+9),(x1+8,chin+g),(x1+5,chin+g+4),(x1+2,chin+g)],fill=hr); d.line([(x1+3,top+9),(x1+4,chin+g)],fill=hd); d.line((x1+6,top+8,x1+6,top+11),fill=wg2)
    elif hk=='twin' and s>1:
        g=(0,0,3,6)[s-1]
        for k in(0,1): d.polygon(m([(x0+2,chin-6),(x0-3,chin-5),(x0-6,chin+g-2),(x0-4,chin+g+2),(x0-1,chin+g+1),(x0-2,chin+g-2),(x0+2,chin-1)],k),fill=hr); d.line(m([(x0-1,chin-3),(x0-3,chin+g-1)],k),fill=hd)
    elif hk=='fluff':
        for k in(0,1):
            for x,y,r in((x0+1,cy-2,3),(x0,cy+3,4),(x0+2,chin,3)) if s>1 else ((x0+1,cy+1,3),(x0+2,chin-1,2)): d.ellipse(sorted2(m([(x-r,y-r),(x+r,y+r)],k)),fill=hr)
            if big: d.ellipse(sorted2(m([(x0-3,chin+1),(x0+4,chin+8)],k)),fill=hr)
    elif big and hk=='bob': [d.polygon(m([(x0+1,top+8),(x0-3,chin+6),(x0+2,chin+9),(x0+6,chin)],k),fill=hr) for k in(0,1)]
    sl,cuff=dress(d,m,suit or dk,s,by,bh,base,p,f)
    ay=by+2
    for k in(0,1):
        P=[(23,ay),(19,ay-5)] if f==4 else [(23,ay),(25,ay-2)] if f==3 else [(23,ay),(20,ay+4)]
        d.line(m(P,k),fill=sk,width=2)
        if type(sl)==tuple:
            (a,b),(c,e)=P; q=.66; d.line(m([(a,b),(a+(c-a)*q,b+(e-b)*q)],k),fill=sl,width=2)
            if cuff and s>1: d.point(m([(a+(c-a)*q,b+(e-b)*q),(a+(c-a)*q+1,b+(e-b)*q)],k),fill=cuff)
        elif sl=='puff': d.ellipse(sorted2(m([(20,ay-2),(24,ay+2)],k)),fill=WHITE)
    # 머리
    d.ellipse((x0,top,x1,top+hh),fill=hr)
    if hk=='fluff': [d.ellipse((x-3,y-3,x+3,y+3),fill=hr) for x,y in((x0+4,top+4),(24,top+2),(31,top+2),(x1-4,top+4))]
    d.rectangle((x0,int(cy),x0+3,chin),fill=hr); d.rectangle((x1-3,int(cy),x1,chin),fill=hr)
    if hk in('bob','braid'): d.line((x0,chin,x0+3,chin),fill=hd); d.line((x1-3,chin,x1,chin),fill=hd)
    fx0,fx1,fy0,fy1=x0+3,x1-3,int(cy)-1,chin; d.rounded_rectangle((fx0,fy0,fx1,fy1),3,fill=sk)
    d.polygon([(x0+2,fy0+2),(x0+2,top+4),(x1-2,top+4),(x1-2,fy0+2),(32,fy0+1),(24,fy0+2)],fill=hr)
    # 앞머리도 저마다
    if hk=='long': d.rectangle((x0+3,fy0,x1-3,fy0+1),fill=hr); [d.point((x,fy0+1),fill=hd) for x in(23,27,31)]      # 일자
    elif hk=='twin': d.polygon([(x0+3,fy0+4),(x0+3,fy0),(27,fy0-1)],fill=hr); d.polygon([(x1-3,fy0+4),(x1-3,fy0),(29,fy0-1)],fill=hr)
    elif hk=='side': d.polygon([(x1-3,fy0+3),(x1-3,fy0),(25,fy0)],fill=hr)
    elif hk=='braid': d.polygon([(x0+3,fy0+4),(x0+3,fy0),(31,fy0)],fill=hr)
    elif hk=='fluff': [d.ellipse((x-2,fy0-2,x+2,fy0+1),fill=hr) for x in(23,28,33)]
    d.line([(24,top+3),(27,top+2),(30,top+2)],fill=wg2)
    if hk=='braid' and s>1:
        for i in range((0,2,3,5)[s-1]): y=chin-1+i*3; d.ellipse((x0-1+(i%2),y,x0+4+(i%2),y+3),fill=hr); d.point((x0+1+(i%2),y+3),fill=hd)
        y=chin-1+(0,2,3,5)[s-1]*3; d.rectangle((x0+1,y,x0+3,y),fill=dr); d.rectangle((x0+1,y+1,x0+3,y+2),fill=hr)
    e0=fy0+3
    for x in(23,30):
        if f in(2,5): d.line((x,e0+3,x+2,e0+3),fill=ey)
        elif f==4: d.point([(x-1,e0+3),(x,e0+2),(x+1,e0+1),(x+2,e0+2),(x+3,e0+3)],fill=ey); d.line((x,e0+1,x+2,e0+1),fill=ey)
        else: d.rectangle((x,e0,x+2,e0+3),fill=ey); d.point([(x,e0),(x+1,e0)],fill=WHITE); d.point([(x+2,e0+3)],fill=dr if hk!='bob' else hd)
    my=e0+5; d.line((21,e0+4,22,e0+4),fill=bl); d.line((33,e0+4,34,e0+4),fill=bl)
    if f==3: d.rectangle((26,my-1,29,my+1),fill=(196,60,96))
    elif f==4: d.line((26,my,29,my),fill=(196,60,96)); d.line((27,my+1,28,my+1),fill=(196,60,96))
    elif f!=5: d.line((27,my,28,my),fill=(196,60,96))
    # 머리 장식
    px=lambda R,x,y,c,k={}:[d.point((x+i,y+j),fill=k.get(q,c)) for j,r in enumerate(R) for i,q in enumerate(r) if q!='.']
    fl=lambda x,y:px(['.aa.','abba','abba','.aa.'],x-1,y-1,dr,{'b':go})
    def orn(x,y):
        if ok=='heart': px(['aa.aa','abaaa','.aaa.','..a..'],x-2,y-2,(255,72,130),{'b':WHITE})
        elif ok=='pearl': px(['.aa.','abaa','aaaa','.aa.'],x-1,y-2,(255,206,226),{'b':WHITE})
        elif ok=='ribbon': px(['a...a','aabaa','aabaa','a...a'],x-2,y-2,(255,240,130),{'b':(240,170,60)})
        elif ok=='cloud': px(['.aa..','aaaaa','aaaaa'],x-2,y-1,WHITE)
        elif ok=='moon': px(['.aa','aa.','aa.','.aa'],x-1,y-2,GOLD)
        else: fl(x,y)
    if s==1: d.line((28,top,28,top-3),fill=LEAFD); d.polygon([(28,top-3),(24,top-6),(23,top-3)],fill=LEAF); d.polygon([(28,top-3),(32,top-6),(33,top-3)],fill=LEAF)
    elif s==4: orn(20,top+3); orn(35,top+3); orn(28,top+1)
    else: orn(34,top+3)
    if hk=='side' and s>1: d.rectangle((x1-1,top+7,x1,top+11),fill=dr)
    if hk=='twin' and s>1: [d.rectangle(sorted2(m([(x0-1,chin-6),(x0+1,chin-4)],k)),fill=(255,240,130)) for k in(0,1)]
    return outline(I,ey)
def sheet(p,look,suit=None):
    S=Image.new('RGBA',(C*6,C*5))
    for s in range(5):
        for f in range(6): S.paste(bud(p,f) if s==0 else fairy(p,f,s,look,suit),(f*C,s*C))
    return S
def lcd(p,look):    # 키링과 MP3 액정에 나오는 작은 모습 36x36 세 칸
    S=Image.new('RGBA',(108,36))
    for i in range(3): S.paste(fairy(p,i,3,look,W=10.4).crop((10,20,46,56)),(i*36,0))
    return S
# ---------- 방 ----------
W0,H0=176,132
def dither(d,y0,y1,a,b):
    B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
    for y in range(y0,y1):
        t=(y-y0)/max(1,y1-y0-1)
        for x in range(W0): d.point((x,y),fill=b if t*16>B[y%4][x%4]+.5 else a)
def puff(d,x,y,r,c,s):
    for dx,dy,k in((-1.1,.25,.75),(0,0,1),(1.15,.2,.8),(-.5,-.35,.7),(.6,-.3,.7)): d.ellipse((x+dx*r-r*k,y+dy*r-r*k,x+dx*r+r*k,y+dy*r+r*k),fill=s)
    for dx,dy,k in((-1.1,.25,.75),(0,0,1),(1.15,.2,.8),(-.5,-.35,.7),(.6,-.3,.7)): d.ellipse((x+dx*r-r*k,y+dy*r-r*k-2,x+dx*r+r*k,y+dy*r+r*k-2),fill=c)
def flower(d,x,y,c,g=(255,226,110),stem=8):
    d.line((x+1,y+2,x+1,y+stem),fill=LEAFD); d.line((x+1,y+stem-2,x+3,y+stem-4),fill=LEAF)
    for a,b in((0,-2),(2,0),(0,2),(-2,0)): d.rectangle((x+a,y+b,x+a+1,y+b+1),fill=c)
    d.rectangle((x,y,x+1,y+1),fill=g)
def room():
    I=Image.new('RGB',(W0,H0),(250,214,226)); d=ImageDraw.Draw(I)
    for x in range(0,W0,16): d.rectangle((x,0,x+7,88),fill=(253,226,235))
    d.rectangle((0,86,W0,90),fill=(255,248,250)); d.line((0,91,W0,91),fill=(222,170,190)); d.rectangle((0,92,W0,H0),fill=(222,172,150))
    for y in(100,110,121): d.line((0,y,W0,y),fill=(204,150,130))
    for i,x in enumerate(range(8,W0,30)): [d.line((x+(k*13)%26,y0,x+(k*13)%26,y1),fill=(204,150,130)) for k,(y0,y1) in enumerate(((92,99),(101,109),(111,120),(122,131)))]
    d.rectangle((20,14,74,66),fill=(255,252,250)); d.rectangle((23,17,71,63),fill=(158,216,250)); [d.line((23,y,71,y),fill=(190,232,252)) for y in range(40,64,2)]; puff(d,36,50,7,(255,255,255),(224,240,250)); puff(d,60,32,5,(255,255,255),(224,240,250)); d.rectangle((46,17,48,63),fill=(255,252,250)); d.rectangle((23,38,71,40),fill=(255,252,250)); d.rectangle((17,66,77,70),fill=(255,252,250)); d.line((17,71,77,71),fill=(222,170,190))
    for k in(0,1):
        P=[(14,10),(30,10),(26,34),(17,56),(12,58)]; P=[(94-x if k else x,y) for x,y in P]; d.polygon(P,fill=(255,140,176)); d.line([P[1],P[2],P[3]],fill=(224,92,136)); d.rectangle(((68,36,76,39) if k else (18,36,26,39)),fill=(255,226,110))
    d.rectangle((10,8,84,11),fill=(196,150,220))
    d.rectangle((112,40,160,44),fill=(255,252,250)); d.line((112,45,160,45),fill=(222,170,190))      # 선반
    for x,w,h,c in((116,5,14,(150,120,255)),(122,4,17,(255,140,176)),(127,6,12,(126,206,140)),(134,4,15,(255,206,120))): d.rectangle((x,40-h,x+w-1,39),fill=c); d.line((x+1,40-h+3,x+w-2,40-h+3),fill=(255,255,255))
    d.rectangle((146,31,154,39),fill=(232,150,110)); d.rectangle((145,30,155,32),fill=(244,172,130)); flower(d,147,24,(255,150,196),stem=6); flower(d,152,20,(206,178,240),stem=10)
    d.ellipse((38,104,138,128),fill=(255,206,226)); d.ellipse((44,106,132,126),fill=(255,232,241)); [d.point((50+i*8,108+((i*5)%16)),fill=(255,140,176)) for i in range(10)]
    return I
def meadow():
    I=Image.new('RGB',(W0,H0)); d=ImageDraw.Draw(I); dither(d,0,40,(150,214,250),(190,232,252)); dither(d,40,84,(190,232,252),(238,248,250)); puff(d,36,24,9,(255,255,255),(214,234,248)); puff(d,128,38,7,(255,255,255),(214,234,248)); puff(d,92,14,5,(255,255,255),(214,234,248))
    d.ellipse((-40,66,90,150),fill=(158,222,160)); d.ellipse((70,58,230,160),fill=(140,212,148)); d.rectangle((0,98,W0,H0),fill=(126,204,136)); d.ellipse((-20,90,196,150),fill=(148,218,150))
    import random; r=random.Random(3)
    for _ in range(70): x,y=r.randrange(W0),r.randrange(92,H0); d.line((x,y,x,y-2),fill=(108,186,122))
    for _ in range(26):
        x,y=r.randrange(4,W0-8),r.choice([r.randrange(84,96),r.randrange(118,124)]); flower(d,x,y,r.choice([(255,150,196),(255,255,255),(206,178,240),(255,206,120)]),r.choice([(255,226,110),(255,190,90)]),6)
    d.polygon([(146,52),(156,30),(166,52)],fill=(255,140,176)); d.rectangle((149,52,163,74),fill=(255,248,240)); d.rectangle((154,62,158,74),fill=(150,104,84)); d.rectangle((151,55,154,58),fill=(158,216,250)); d.line([(146,52),(156,30),(166,52)],fill=(214,76,124)); return I
def clouds():
    I=Image.new('RGB',(W0,H0),(255,255,255)); d=ImageDraw.Draw(I); dither(d,0,50,(196,178,244),(236,196,236)); dither(d,50,110,(236,196,236),(255,226,232))
    for x,y in((18,16),(50,8),(84,22),(120,10),(158,26),(140,48),(28,46)): d.point((x,y),fill=(255,255,255)); d.point([(x-1,y),(x+1,y),(x,y-1),(x,y+1)],fill=(255,246,214))
    for i,c in enumerate(((255,150,170),(255,206,120),(255,244,160),(150,226,170),(140,200,255),(190,160,250))): d.arc((30+i*3,28+i*3,146-i*3,150-i*3),180,360,fill=c,width=3)
    for x,y,k in((6,86,13),(168,88,14),(40,104,16),(136,106,17),(88,116,22),(10,124,16),(168,126,16)): puff(d,x,y,k,(255,255,255),(232,214,240))
    d.rectangle((0,122,W0,H0),fill=(255,255,255)); return I
def night():
    I=Image.new('RGB',(W0,H0)); d=ImageDraw.Draw(I); dither(d,0,56,(38,34,92),(74,60,140)); dither(d,56,92,(74,60,140),(142,104,180)); import random; r=random.Random(8)
    for _ in range(60): d.point((r.randrange(W0),r.randrange(74)),fill=r.choice([(255,255,255),(255,236,180),(190,190,255)]))
    [d.point((x,y),fill=(255,242,196)) for x in range(112,154) for y in range(8,50) if math.hypot(x-133,y-29)<17 and math.hypot(x-124,y-25)>16.5]; 
    for x,h in((0,20),(14,32),(28,22),(150,28),(164,38)): d.polygon([(x,94),(x+9,94-h),(x+18,94)],fill=(36,40,78)); d.polygon([(x+2,82),(x+9,94-h-6),(x+16,82)],fill=(44,52,92))
    d.rectangle((0,92,W0,H0),fill=(46,64,100)); d.ellipse((18,98,158,126),fill=(86,120,190)); d.ellipse((26,100,150,122),fill=(110,146,214)); [d.line((x,y,x+w,y),fill=(190,214,250)) for x,y,w in((50,106,14),(110,108,18),(70,116,22),(40,113,8))]
    for x,y in((10,104),(164,108),(158,122),(20,124)): flower(d,x,y,(180,214,255),(255,236,130),6)
    for x,y in((40,80),(90,70),(134,84),(66,88)): d.point((x,y),fill=(255,250,170)); d.point([(x-1,y),(x+1,y),(x,y-1),(x,y+1)],fill=(196,200,120))
    return I
def wear():         # 한 칸 40x24, 가운데 아래가 머리 꼭대기
    S=Image.new('RGBA',(40*4,24)); L=(92,36,70)
    def put(i,fn): I=Image.new('RGBA',(40,24)); fn(ImageDraw.Draw(I)); S.paste(outline(I,L),(i*40,0))
    def rib(d): c,k=(255,92,150),(206,48,108); d.polygon([(19,14),(9,8),(8,19)],fill=c); d.polygon([(20,14),(30,8),(31,19)],fill=c); d.line((11,12,17,14),fill=k); d.line((28,12,22,14),fill=k); d.rectangle((18,12,21,16),fill=k); d.point((11,10),fill=(255,220,236))
    def crown(d): c,k=(255,214,92),(220,160,48); d.polygon([(10,20),(9,8),(14,13),(19,5),(20,5),(25,13),(30,8),(29,20)],fill=c); d.rectangle((10,18,29,20),fill=k); [d.rectangle((x,y,x+1,y+1),fill=(255,92,150)) for x,y in((13,15),(19,13),(25,15))]; d.line((19,7,19,10),fill=(255,250,214))
    def beret(d): c,k=(150,64,96),(112,38,70); d.ellipse((5,8,33,20),fill=c); d.rectangle((9,18,29,20),fill=k); d.line((19,5,20,8),fill=k); d.line((10,11,16,10),fill=(206,120,150))
    def glass(d): 
        for x in(12,21): d.rectangle((x,8,x+7,14),outline=(255,92,150)); d.rectangle((x+1,9,x+6,13),fill=(255,206,228,120)); d.point((x+2,10),fill=(255,255,255))
        d.line((19,10,21,10),fill=(255,92,150))
    for i,f in enumerate((rib,crown,beret,glass)): put(i,f)
    return S
def candy():
    I=Image.new('RGBA',(14,14)); d=ImageDraw.Draw(I); P=[(6.5+math.cos(i*pi/5-pi/2)*(5.6 if i%2==0 else 3.4),6.8+math.sin(i*pi/5-pi/2)*(5.6 if i%2==0 else 3.4)) for i in range(10)]; d.polygon(P,fill=(255,206,84)); d.point([(5,5),(6,4),(4,7)],fill=(255,248,206)); d.point([(9,9),(8,10)],fill=(236,160,40)); return outline(I,(120,64,36))
pi=math.pi
if __name__=='__main__':
    for n,f in(('room',room),('meadow',meadow),('clouds',clouds),('night',night)): f().quantize(64).save(OUT+n+'.png')
    wear().save(OUT+'wear.png'); candy().save(OUT+'candy.png')
    for k,p in PALS.items():
        sheet(p,LOOK[k]).save(OUT+k+'.png'); lcd(p,LOOK[k]).save(OUT+'../keyring/'+k+'-fairy.png')
        for u in('santa','hanbok','witch'): sheet(p,LOOK[k],u).save(OUT+k+'-'+u+'.png')
