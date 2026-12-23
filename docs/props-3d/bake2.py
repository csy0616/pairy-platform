import cv2,numpy as np,os,math; from PIL import Image,ImageFilter
os.chdir('/tmp/b'); P='/home/claude/r/apps/web/public/'; exec(open('bakefr.py').read().split("for n in('stone0'")[0]); 
def hx(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)])/255
# 생크림 · 별은 흰 회색 그대로 두고 코드에서 색을 곱함. 딸기는 더 진하게
sv(rd('cream'),'cream',260); 
if os.path.exists('out/tubestar.png'): sv(rd('tubestar'),'tubestar',240)
a=rd('berry'); r=a[...,0]-a[...,1]; k=np.clip((r-.12)*4,0,1)[...,None]; b=a[...,:3]**np.array([1.05,1.75,1.5])*np.array([1.06,1,1]); a[...,:3]=a[...,:3]*(1-k)+b*k; sv(a.clip(0,1),'berry',300)
sv(rd('clover'),'clover',300)
# 셔터: 색이 바뀌는 자리는 그늘과 빛만
D=P+'ui'; exec(open('bakeui.py').read().split("s,_=shade('uikey'")[0].replace("W='/home/claude/r/apps/web/public/ui'","W=D")); s,m=shade('shutter',ref=.72,gain=1.0); s=cv2.resize(s,(260,260),interpolation=cv2.INTER_AREA); sv(s,'shutter',92)
# 벽지: 우리 스티커 그림자로 짠 톤온톤 무늬 (이어 붙임)
W=520; T=Image.new('L',(W,W),0); E=Image.new('L',(W,W),0)
def put(n,x,y,w,rot):
    m=Image.open(P+f'stickers/{n}.webp').convert('RGBA'); L=m.convert('L'); A=m.getchannel('A'); h=int(w*m.height/m.width); A=A.resize((w,h),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); L=L.resize((w,h),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True)
    for dx in(-W,0,W):
        for dy in(-W,0,W):
            T.paste(255,(x-A.width//2+dx,y-A.height//2+dy),A); E.paste(L,(x-A.width//2+dx,y-A.height//2+dy),A)
for q in(('satinbow',130,120,170,-14),('hibiscus',390,130,150,12),('jellyflower',262,262,104,0),('waxseal',128,392,136,-8),('chromebutterfly',392,392,170,16),('hibiscuswhite',262,20,70,30),('jellyflower',10,262,78,20)): put(*q)
t=np.asarray(T.filter(ImageFilter.GaussianBlur(.8)),'f4')/255; e=np.asarray(E,'f4')/255; e=e-cv2.GaussianBlur(e,(0,0),16); lum=np.clip(.5+e*1.5,0,1)
al=t*(.3+.5*lum); rgba=np.dstack([np.ones((W,W,3)),al]); Image.fromarray((rgba*255).astype('u1')).save(P+'textures/wall.webp',quality=78,method=6); print('wall',os.path.getsize(P+'textures/wall.webp'))
v=Image.new('RGBA',(1040,520),(246,190,208,255)); w=Image.open(P+'textures/wall.webp').convert('RGBA'); v.alpha_composite(w,(0,0)); v.alpha_composite(w,(520,0)); s=Image.open(P+'ui/shutter.webp').convert('RGBA'); d=Image.new('RGBA',s.size,(0,0,0,0)); from PIL import ImageDraw; ImageDraw.Draw(d).ellipse((8,8,252,252),fill=(226,36,120,255)); d.alpha_composite(s); v.alpha_composite(d,(700,130)); v.save('/tmp/t/wall.png')
