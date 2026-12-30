# 종이 넘기는 소리: 들림(살짝 휘는 소리) -> 공기를 스침 -> 툭 내려앉음. 잔주름 소리를 알갱이로 얹음
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt, sosfiltfilt
SR=44100; OUT=sys.argv[1]
def bp(x,lo,hi,n=2): return sosfilt(butter(n,[lo,hi],'band',fs=SR,output='sos'),x)
def env(t,a,p,b,k=1.6): return np.where(t<a,0,np.where(t<p,((t-a)/(p-a)+1e-9)**k,np.clip(1-(t-p)/(b-p),0,1)**2.2))
def smooth(x,hz): return sosfiltfilt(butter(2,hz,fs=SR,output='sos'),x)
def turn(L,seed,soft=1.0,land=1.0):
    r=np.random.RandomState(seed); n=int(L*SR); t=np.arange(n)/SR; w=r.randn(n)
    wob=1+.35*smooth(r.randn(n),26)/smooth(r.randn(n),26).std()*.6            # 손이 고르지 않은 정도
    lift=bp(w,1400,4200)*env(t,0,.05*L/.5,.22*L/.5)*.5
    air=bp(r.randn(n),500,2400)*env(t,.05*L/.5,.24*L/.5,.44*L/.5)*1.0*np.clip(wob,.3,1.8)   # 부드러운 "사아"
    sheen=bp(r.randn(n),2600,6500)*env(t,.08*L/.5,.26*L/.5,.40*L/.5)*.32*np.clip(wob,.2,2)
    cr=np.zeros(n)
    for _ in range(int(34*L/.5)):                                             # 종이 결이 튕기는 알갱이
        s=r.beta(2.2,2.0)*.8*L; i=int(s*SR); m=int(r.uniform(.0015,.006)*SR)
        if i+m<n: cr[i:i+m]+=bp(r.randn(m+64),1800,5200)[64:]*np.exp(-np.arange(m)/(m*.28))*r.uniform(.15,.7)
    p=.37*L/.5; i=int(p*SR); d=np.arange(n-i)/SR                              # 내려앉는 툭
    pat=np.zeros(n); pat[i:]=(np.sin(2*np.pi*(150*d-190*d*d))*np.exp(-d/.022)*.55+bp(r.randn(n-i),300,1500)*np.exp(-d/.028)*1.1)*(1-np.exp(-d/.0015))
    x=lift+air+sheen+cr*.5+pat*.75*land
    x=sosfilt(butter(2,7200,fs=SR,output='sos'),x); x=sosfilt(butter(1,140,'high',fs=SR,output='sos'),x)
    f=np.minimum(1,np.minimum(t/.006,(L-t)/.05)); x=x*f; return x/np.abs(x).max()*.62*soft
for k,(L,s,soft,land) in {'page1':(.56,3,1,1),'page2':(.50,11,1,.8),'page3':(.62,23,1,1)}.items():
    x=turn(L,s,soft,land); p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','96k',f'{OUT}/{k}.mp3'],stdin=subprocess.PIPE); p.communicate(x.astype('f4').tobytes())
    S=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/SR); print(k,'중심',int((S*f).sum()/S.sum()),'Hz  rms',round(20*np.log10(np.sqrt((x**2).mean())),1),'dB')
