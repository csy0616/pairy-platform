# 그룹 파일: 뒤판(탭까지) · 앞 유리(body) · 앞 쇠붙이(front)를 따로. 사진 카드가 그 사이에 꽂힘. 색은 화면에서 입힘. python3 file.py back|body|front
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bgm import *
import bgm; bgm.T='file/'
from shapely.geometry import Polygon
W=18.0
def scene(part):
    H=10.2 if part=='back' else 6.8; R=1260
    s=reset(W,H,spp=64,res=R); lights(.9); ch=chrome()
    if part=='back':
        p=[(-8.75,-4.85),(8.75,-4.85),(8.75,4.8),(2.9,4.8),(1.7,3.55),(-8.75,3.55)]
        G=Polygon(p).buffer(-.5,quad_segs=20).buffer(.95,quad_segs=20).buffer(-.45,quad_segs=20)
        sat=mat('b',(.80,.80,.80),.34,0,metal=.35,coat=.35)
        slab(G,0,.7,.26,sat); slab(G.buffer(-.34).difference(G.buffer(-.49)),.64,.14,.03,ch)
        L=rr(5.55,4.0,3.6,.52,.2); slab(L.buffer(.1).difference(L),.66,.16,.025,ch); slab(L,.62,.1,.02,mat('d',(.10,.10,.11),.3,0,coat=.7))
    else:
        if part=='body': slab(rr(0,0,17.5,6.2,.62),0,.9,.42,mat('g',(.42,.42,.42),.10,0,coat=1),14); go(part,W,H,R); return
        slab(rr(0,-2.78,15.0,.30,.15),.5,.42,.14,ch)                     # 경첩
        for x in(-7.0,-3.5,0,3.5,7.0): slab(rr(x,-2.78,.16,.42,.05),.5,.5,.05,mat('k',(.2,.2,.22),.3,0,metal=1))
        for sx in(1,-1):
            slab(C(sx*8.2,2.55,.23),.6,.3,.12,ch); slab(rr(sx*8.2,2.55,.28,.06,.02),.86,.06,.01,mat('k2',(.12,.12,.13),.4))
    go(part,W,H,R)
scene(sys.argv[1])
