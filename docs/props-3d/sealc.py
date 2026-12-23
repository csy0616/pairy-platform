# 실링 세 가지 색
import cv2,numpy as np
from PIL import Image
O='/tmp/b/out/'; hx=lambda c: np.array([int(c[i:i+2],16) for i in(1,3,5)],'f4')/255
for nm,col in (('pink','#EC6FA2'),('mint','#6CCDB0'),('red','#C8203C')):
    a=cv2.cvtColor(cv2.imread(O+'seal.png',-1),cv2.COLOR_BGRA2RGBA).astype('f4')/255; ys,xs=np.where(a[...,3]>.02); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; L=a[...,:3].mean(-1,keepdims=True); k=np.clip(L/.9,0,1.2)**2.1
    hl=np.clip((L-.93)/.07,0,1); a[...,:3]=(hx(col)*(.18+.86*k)+hl*.55*np.array([1,.9,.95])).clip(0,1); h=int(320*a.shape[0]/a.shape[1]); p=a.copy(); p[...,:3]*=p[...,3:]; p=cv2.resize(p,(320,h),interpolation=cv2.INTER_AREA); p[...,:3]/=np.maximum(p[...,3:],1e-3); Image.fromarray((p.clip(0,1)*255).astype('u1')).save('/home/claude/r/apps/web/public/letter/seal-'+nm+'.webp',quality=90,method=6)
