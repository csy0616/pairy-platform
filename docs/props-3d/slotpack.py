from PIL import Image
O='/home/claude/csy0616/pairy-platform/apps/web/public/props/'
a=Image.open('slot/back.png'); b=Image.open('slot/hood.png'); x0,y0,x1,y1=a.getbbox(); W,H=x1-x0,y1-y0
for n,q in(('slot',a),('slot-hood',b)): q.crop((x0,y0,x1,y1)).resize((820,round(820*H/W)),Image.LANCZOS).save(O+n+'.webp',quality=88,method=6)
c=b.getbbox(); print('ratio',W/H,'hood %',[round(v,2) for v in((c[0]-x0)/W*100,(c[1]-y0)/H*100,(c[2]-x0)/W*100,(c[3]-y0)/H*100)])
px=lambda x:((x/17.2+.5)*1290-x0)/W*100; import math; print('구멍',px(-6.5),px(6.5),'액정',px(-3.3),px(3.3))
