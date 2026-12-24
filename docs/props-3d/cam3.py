# 촬영 화면 카메라: 몸체, 단추, 셔터, 보석을 따로 뽑음.  python cam3.py <이름> <픽셀> <샘플 수>
#   이름: body-{silver,white,pink,black,aqua} · gems-{silver,white,pink} · btn-{silver,pink,aqua} · shut-{silver,pink,aqua,blue}
import sys
part,skin=sys.argv[1].split('-'); src=open('cam2.py').read().replace("n,RES,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); W,H=100,182","n,RES,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); W,H=SIZE").replace("globals()[n](); render('cm_'+n)","")
SIZE={'btn':(18,18),'shut':(34,34)}.get(part,(100,182)); exec(src)
def aqua(): s=brushed('s',(.55,.83,.93),.25); body(s); bulge(s); lcd(lipm=metal('l',.9,.1,0))
no=lambda *a,**k: None
if part in('body','gems'):
    deck=no
    if part=='body': gstar=gheart=stone_=clover=no
    else: body=bulge=lcd=seam=no
    {'silver':silver,'white':pearl_,'pink':rose,'black':black,'aqua':aqua}[skin]()
elif part=='btn': button(9,9,5.3,spun('t',{'silver':(.90,.90,.91),'pink':(.94,.67,.71),'aqua':(.60,.86,.94)}[skin]),ch)
else:
    gl=lambda c: mat('sb',c,.10,0,metal=.15,coat=1)
    shutter(17,17,9.6,{'silver':lambda: spun('u',(.90,.90,.91)),'pink':lambda: gl((1,.56,.70)),'aqua':lambda: gl((.36,.80,.94)),'blue':lambda: gl((.16,.42,.90))}[skin](),ch)
render('c3_'+sys.argv[1])
