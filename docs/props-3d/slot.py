# 프리쿠라 사진 나오는 곳: 뒤판(구멍까지)과 앞 덮개를 따로. 사진은 그 사이로 나옴. python3 slot.py back|hood
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bgm import *
import bgm; bgm.T='slot/'
W_,H_,R_=17.2,6.6,1290
def scene(part):
    s=reset(W_,H_,spp=56,res=R_); a=math.radians(12); c=s.camera; c.location=(0,math.sin(a)*50,math.cos(a)*50); c.rotation_euler=(-a,0,0); lights(.95)
    pk=shell('pk',(.96,.62,.75),.13); ch=chrome(); dk=mat('dk',(.012,.010,.014),.5,0); wh=shell('wh',(.95,.92,.95)); pe=pearlmat(); g1=mat('g1',(1,.62,.80),.02,0,metal=.55,coat=1); g2=mat('g2',(.95,.93,1),.02,0,metal=.7,coat=1)
    hole=rr(0,-.75,13.0,1.15,.5)
    if part=='back':
        G=rr(0,0,16.4,5.8,1.1); slab(G.difference(hole),0,1.1,.4,pk); slab(G.buffer(-.42).difference(G.buffer(-.62)),1.02,.16,.05,ch)
        slab(hole.buffer(.34).difference(hole),.72,.62,.2,ch); slab(hole.buffer(.3),-.5,.2,.02,dk)
        for i in range(13): slab(C(-5.7+i*.95,-1.22,.16),.05,.3,.1,ch)      # 안쪽 롤러
        L=rr(0,1.55,6.6,1.15,.3); slab(L.buffer(.16).difference(L),1.0,.3,.07,ch); slab(L,1.06,.1,.02,mat('lc',(.10,.06,.10),.3,0,coat=.6))
        for sx in(1,-1):
            for k in range(5): 
                x,y=sx*(4.15+k*.78),1.55; r=.27 if k%2==0 else .17
                if k%2==0: gem(x,y,1.12,r,(g1 if k%4==0 else g2),n=10,table=.5)
                else: ball(x,y,1.2,r,pe,30)
    else:       # 덮개: 구멍 위쪽을 덮는 반원통. 사진이 그 밑에서 나옴
        slab(rr(0,-.2,13.9,1.24,.58),.98,.95,.46,shell('hd',(.97,.66,.79),.09)); slab(rr(0,-.2,13.1,.10,.05),1.88,.08,.03,ch); slab(C(0,-.2,.40),1.80,.24,.08,ch); slab(heart(0,-.17,.21),2.0,.14,.05,pk)
        for sx in(1,-1): gem(sx*6.2,-.2,1.95,.2,g2,n=10,table=.5)
    go(part,W_,H_,R_)
if __name__=='__main__': scene(sys.argv[1])
