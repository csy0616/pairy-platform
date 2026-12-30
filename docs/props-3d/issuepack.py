# issue/ 렌더 -> apps/web/public/issue
from PIL import Image; import os
O='/home/claude/csy0616/pairy-platform/apps/web/public/issue/'; os.makedirs(O,exist_ok=True)
S=Image.new('RGBA',(420*8,420)); [S.paste(Image.open(f'issue/st{i}.png'),(420*i,0)) for i in range(8)]; S.save(O+'stamp.webp',quality=86,method=6)
p=Image.open('issue/pad.png'); print(p.size,p.getbbox()); p.save(O+'pad.webp',quality=86,method=6); Image.open('issue/pen.png').save(O+'pen.webp',quality=88,method=6)
for f in os.listdir(O): print(f,os.path.getsize(O+f)//1024)
