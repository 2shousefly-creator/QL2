import numpy as np, json, os, sys, wave
from edl import lay
import vukhi as vk
SR=48000; rng=np.random.default_rng(317)
OUT,SEC,T=lay(); N=int(T*SR)+SR
def buf(): return np.zeros((N,2),np.float32)
def add(dst,x,t,g=1,pan=0):
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0: return
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4)*1.41,x*np.sin((pan+1)*np.pi/4)*1.41],1)
    dst[i:i+n]+=(x[:n]*g).astype(np.float32)
def fft_filter(x,f):  # f(freqs)->gain
    n=len(x); m=1<<int(np.ceil(np.log2(n+1))); X=np.fft.rfft(x,m,axis=0); fr=np.fft.rfftfreq(m,1/SR); g=f(fr)
    return np.fft.irfft(X*(g[:,None] if x.ndim>1 else g),m,axis=0)[:n]
lp=lambda x,c,o=2: fft_filter(x,lambda f:1/np.sqrt(1+(f/c)**(2*o)))
hp=lambda x,c,o=2: fft_filter(x,lambda f:1/np.sqrt(1+(c/np.maximum(f,1))**(2*o)))
def reverb(x,sec=2.6,wet=.3,bright=5000,pre=.02):
    n=int(sec*SR*1.3); t=np.arange(n)/SR; ir=rng.normal(size=(n,2))*np.exp(-6.9*t/sec)[:,None]; ir=lp(ir,bright,1); ir/=np.sqrt((ir**2).sum(0))
    ir=np.concatenate([np.zeros((int(pre*SR),2)),ir]); m=1<<int(np.ceil(np.log2(len(x)+len(ir))))
    y=np.fft.irfft(np.fft.rfft(x,m,axis=0)*np.fft.rfft(ir,m,axis=0),m,axis=0)[:len(x)]
    return x+(y*wet).astype(np.float32)
tt=lambda s: np.arange(int(s*SR))/SR
note=lambda m: 440*2**((m-69)/12)
def saw(f,t,k=14):
    y=np.zeros_like(t); 
    for i in range(1,k+1):
        if f*i<16000: y+=np.sin(2*np.pi*f*i*t+i*.7)/i
    return y*.6
# ---- nhạc cụ
def taiko(big=1,s=1.4):
    t=tt(s); f=(48 if big else 78)*(1+1.5*np.exp(-t*34)); ph=2*np.pi*np.cumsum(f)/SR
    skin=lp(rng.normal(size=len(t)),900 if big else 1700)*np.exp(-t*30)*5
    return np.tanh((np.sin(ph)*np.exp(-t*(3.6 if big else 6.5))+.35*np.sin(ph*1.63)*np.exp(-t*9)+skin)*1.5)*.8
def tick(): t=tt(.12); return hp(rng.normal(size=len(t)),4500)*np.exp(-t*60)*.35
def snare(): t=tt(.35); return (hp(lp(rng.normal(size=len(t)),7500),700)*np.exp(-t*17)+.5*np.sin(2*np.pi*190*t)*np.exp(-t*26))*.5
def metal(): t=tt(1.6); return sum(np.sin(2*np.pi*f*t+f)*np.exp(-t*d) for f,d in [(311,4),(523,5),(847,7),(1373,9),(2117,12)])*.16+hp(rng.normal(size=len(t)),3000)*np.exp(-t*40)*.3
def stac(m,s=.2,cut=2600):
    t=tt(s+.12); f=note(m); y=sum(saw(f*d,t,18) for d in (1,1.006,.995))/3; e=np.minimum(1,t*180)*np.exp(-t*9)*np.minimum(1,np.maximum(0,(s+.12-t)*18)); return lp(y*e,cut)
_c={}
def C(f,*a):
    k=(f.__name__,)+a
    if k not in _c:_c[k]=f(*a)
    return _c[k]
def brass(m,s,cut=1500,att=.07):
    t=tt(s+.5); f=note(m); vib=1+.003*np.sin(2*np.pi*5.2*t)*np.minimum(1,t); ph=2*np.pi*f*np.cumsum(vib)/SR
    y=sum(sum(np.sin(ph*d*i+i)/i**.85 for i in range(1,15) if f*i<9000) for d in (1,1.004,.9965))/3
    e=np.minimum(1,t/att)*np.where(t<s,1-.18*np.minimum(1,t),.82*np.exp(-(t-s)*9)); w=np.minimum(1,t/(att*3))
    return np.tanh((lp(y,cut*.55)*(1-w)+lp(y,cut)*w)*e*.9)*.5
def pad(m,s,cut=1400):
    t=tt(s+1.2); f=note(m); y=np.stack([sum(saw(f*(1+d*q),t+q*.37,16) for d in (-.006,-.002,.003,.007))/4 for q in (1,-1)],1)
    e=np.minimum(1,t/.7)*np.where(t<s,1,np.exp(-(t-s)*3.2)); return lp(y,cut,1)*e[:,None]*.5
def choir(m,s):
    t=tt(s+1.4); f=note(m); y=np.zeros((len(t),2))
    for v in range(6):
        d=1+rng.normal()*.0045; vib=np.cumsum(1+.006*np.sin(2*np.pi*(4.7+v*.17)*t+v))/SR; y[:,v%2]+=sum(np.sin(2*np.pi*f*d*i*vib+v*i)/i for i in range(1,18) if f*i<7000)
    y=fft_filter(y,lambda q: sum(a*np.exp(-((q-c)/w)**2) for c,w,a in ((620,160,1),(1080,190,.7),(2650,330,.22),(300,200,.35))))
    e=np.minimum(1,t/.45)*np.where(t<s,1,np.exp(-(t-s)*2.8)); return y*e[:,None]*.42
def sub(f0,f1,s,k=2.2): t=tt(s); f=f1+(f0-f1)*np.exp(-t*5); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*k)*np.minimum(1,t*200)
def riser(s): t=tt(s); x=rng.normal(size=(len(t),2)); a=lp(x,900)*(1-t/s)[:,None]+hp(x,2500)*(t/s)[:,None]*.6; return a*((t/s)**2.4)[:,None]*.6
def hitbig():
    t=tt(3.5); return np.tanh((sub(95,34,3.5,1.5)*1.3+lp(rng.normal(size=len(t)),420)*np.exp(-t*3.2)*3+hp(rng.normal(size=len(t)),1500)*np.exp(-t*7)*.25)*1.3)
# ---- nhạc
drum,strs,brs,pads=buf(),buf(),buf(),buf()
B=.5
def ost(t0,t1,pat,oct=0,g=.5,step=.125,cut=2600,acc=(1,.55,.7,.55)):
    i=0;t=t0
    while t<t1-1e-6:
        m=pat(t-t0,i)
        if m is not None: add(strs,C(stac,m+oct,.16,cut),t,g*acc[i%len(acc)],.25*np.sin(i*1.7)); add(strs,C(stac,m+oct-12,.18,cut*.6),t,g*.6*acc[i%len(acc)],-.2)
        i+=1;t+=step
def drums(t0,t1,pat,g=1):  # pat: 16 ô mỗi ô 1/8 giây
    n=int(round((t1-t0)/.125))
    for i in range(n):
        for c in pat[i%len(pat)]:
            t=t0+i*.125
            if c=='O': add(drum,C(taiko,1),t,g*.95)
            if c=='o': add(drum,C(taiko,0),t,g*.55,.35*np.sin(i*2.1))
            if c=='s': add(drum,C(snare),t,g*.5,-.1)
            if c=='.': add(drum,C(tick),t,g*.5,.4*np.sin(i))
            if c=='M': add(drum,C(metal),t,g*.7,.3)
def chord(ms,t,s,g=.35,f=pad,dst=None):
    for m in ms: add(pads if dst is None else dst,f(m,s),t,g)
def line(ns,t0,g=.6,cut=1700):
    t=t0
    for m,s in ns:
        if m: add(brs,brass(m,s*.93,cut),t,g,.1); add(brs,brass(m-12,s*.93,cut*.7),t,g*.7,-.15)
        t+=s
Dm,Bb,F,Cc,Gm,A=(50,57,62,65),(46,53,58,65),(53,57,60,65),(48,55,60,64),(43,55,58,62),(45,57,61,64)
s=SEC
# 1 mở màn: tim đập, nền trầm
chord((26,38,45),0,4.6,.55)
for t in (.3,1.3,2.3,3.2,4.0): add(drum,lp(C(taiko,1),160),t,1.0); add(drum,lp(C(taiko,1),140),t+.24,.65)
add(pads,riser(2.6),2.05,.55); add(drum,hitbig(),3.2,.5); add(strs,pad(74,1.2,3000),3.2,.12)
# 2 hai phe ra quân, qua nhiều vùng đất
t=s['S2']; add(drum,hitbig(),t,.9); E2=s['S3']-t
ost(t,t+E2,lambda q,i:[(50,50,57,50,53,50,57,55),(46,46,53,46,58,46,57,53),(48,48,55,48,60,48,57,55),(50,50,57,50,58,50,57,55),(43,43,50,43,55,43,58,50),(45,45,52,45,57,45,61,52),(45,45,52,45,57,45,61,52)][min(6,int(q//2))][i%8],0,.5)
drums(t,t+8,['O','','.','','o','','.','o','O','','.','O','o','','.','.'],.85); drums(t+8,t+E2,['O','.','o','.','O','.','o','o'],1)
for i,ch in enumerate((Dm,Bb,Cc,Dm,Gm,A,A)): 
    if i*2<E2: chord(ch,t+i*2,min(2,E2-i*2),.24)
line([(50,1.5),(53,.5),(58,2),(55,1.5),(60,.5),(62,2),(58,1),(62,1),(61,E2-10-.2)],t,.5); add(pads,riser(2),t+E2-2,.7)
# 3 đấu tăng
t=s['S3']; add(drum,hitbig(),t,1)
P=['OM','.','o','.','o','.','Os','o','O','.','O','.','s','o','o','o']
E3=s['S4']-t; drums(t,t+E3,P,1.1); H=(Dm,Dm,Bb,Cc)
ost(t,t+E3,lambda q,i:[(50,62,57,50,53,62,57,53),(50,62,57,50,53,62,57,53),(46,58,53,46,50,58,53,50),(48,60,55,48,52,60,55,52),(50,62,57,50,53,62,57,53)][int(q//2)][i%8],0,.55,cut=3200)
for i,ch in enumerate(H): chord(ch,t+i*2,min(2,E3-i*2),.24)
line([(62,1),(65,.5),(64,.5),(62,2),(65,1),(70,1),(67,1),(64,1),(62,E3-8-.1 if E3>8.3 else .2)],t,.6,2100)
# 4 đặc công: lặng
t=s['S4']; x=OUT[[o[0] for o in OUT].index('d3')][3]+1.5*1   # lúc nổ chỉnh theo tiếng nổ bên dưới
chord((38,45),t,4.8,.34); chord((74,75),t+.6,4.2,.045); 
for q in np.arange(t+.5,t+5,1): add(drum,C(tick),q,.55,.3); add(drum,C(tick),q+.5,.3,-.4)
for q in (t+2.9,t+3.9): add(drum,lp(C(taiko,1),140),q,.7); add(drum,lp(C(taiko,1),130),q+.24,.45)
add(pads,riser(1.3),t+5.28,.5); drums(t+6.58,t+8,['O','','o','','O','','o','o','O','o','s','o','s'],1); chord(Dm,t+6.58,1.42,.28)
# 5 Liên Đoàn đáp trả
t=s['S5']; add(drum,hitbig(),t+.9,.6)
ost(t,t+7,lambda q,i:[(62,69,65,69),(58,65,62,65),(65,72,69,72),(64,69,67,69)][min(3,int(q//2))][i%4],0,.36,.125,4200)
drums(t,t+7,['O','.','.','o','s','.','O','.','.','o','O','.','s','.','o','.'],.95)
for i,ch in enumerate((Dm,Bb,F,Cc)): chord(ch,t+i*2,min(2,7-i*2),.22)
line([(57,1),(62,1),(65,2),(64,1),(60,1),(64,1)],t,.45,2000)
# 6 thủ căn cứ
t=s['S6']; add(drum,hitbig(),t,.9); E6=s['S7']-t; drums(t,t+E6,['OM','o','o','.','Os','o','.','o','O','o','O','.','s','o','s','o'],1.1)
ost(t,t+E6,lambda q,i:[(50,50,56,50,57,50,56,53),(46,46,53,46,58,46,57,53),(43,43,50,43,55,43,58,50),(45,45,52,45,57,45,61,52),(45,45,52,45,57,45,61,52)][int(q//2)][i%8],0,.6,cut=3000)
for i,ch in enumerate((Dm,Bb,Gm,A)): chord(ch,t+i*2,2,.25)
line([(50,.5),(50,.5),(57,1),(56,1),(53,1),(55,1),(58,1),(61,1.4)],t,.66,1900)
# 7 giao diện: nhẹ, có nhịp điện tử
t=s['S7']; E7=s['S8']-t
ost(t,t+E7,lambda q,i:[(74,69,65,69),(70,65,62,65),(72,69,65,69),(74,70,67,70),(76,73,69,73)][min(4,int(q//2))][i%4],0,.26,.125,6000)
for i,ch in enumerate(((38,50),(34,46),(36,48),(43,50),(45,52))): chord(ch,t+i*2,2,.22)
for q in np.arange(t,t+E7-.1,.5): add(drum,C(taiko,0),q,.5)
drums(t,t+E7,['','','.','','.','','.',''],.8); add(pads,riser(1.8),t+E7-1.8,.8)
# 8 trời: giai điệu bay
t=s['S8']; E8=s['SB']-t; add(drum,hitbig(),t,.7); drums(t+2.8,t+E8,P,1.05); drums(t,t+2.8,['O','','o','','O','.','o','.'],.8); H=(Bb,F,Cc,Dm,Bb,Cc)
ost(t,t+E8,lambda q,i:[(58,65,70,65),(57,65,72,65),(60,67,72,67),(62,69,74,69),(58,65,70,65),(60,67,72,67)][min(5,int(q//2))][i%4],0,.38,cut=4200)
for i,ch in enumerate(H): d=min(2,E8-i*2); chord(ch,t+i*2,d,.24); chord([m+12 for m in ch[1:]],t+i*2,d,.2,choir)
line([(65,1),(70,1),(69,1),(72,1),(72,1),(76,1),(74,2),(77,1),(74,1),(76,.9)],t,.6,2600)
# 8b biển: rộng, trầm; dồn khi tàu ngầm phóng
t=s['SB']; EB=s['S9']-t; m=[o[3] for o in OUT if o[0]=='m1'][0]; hm=m+3.9
add(drum,hitbig(),t,.6); drums(t,m,['O','.','o','.','s','.','o','o'],1); ost(t,m,lambda q,i:[(50,57,62,57),(46,53,58,53),(48,55,60,55)][min(2,int(q//2))][i%4],0,.42,cut=3200)
for i,ch in enumerate((Dm,Bb,Cc)): chord(ch,t+i*2,min(2,max(.4,m-t-i*2)),.26)
line([(62,1),(65,1),(70,1.5),(67,.8)],t,.55,2300)
chord((38,45,50),m,3.7,.34); ost(m+.6,hm-.1,lambda q,i:(50,51,50,53,50,51,50,56)[i%8],0,.4); add(pads,riser(2.6),hm-2.6,.45)
drums(hm+.15,t+EB,['O','o','s','o','O','s','o','o'],1); chord(Dm,hm+.1,t+EB-hm-.1,.3)
# 9 sóng điện từ
t=s['S9']; drums(t,t+2.4,['O','.','o','.','s','.','o','.'],.9); ost(t,t+2.4,lambda q,i:(50,57,62,57)[i%4],0,.4); chord(Dm,t,2.4,.25)
chord((38,44,50),t+2.4,1.9,.4); add(pads,riser(1.6),t+2.7,.5); add(drum,hitbig(),t+4.6,.9); drums(t+4.6,t+6,['O','s','o','O','o','s','o','o'],1.1); chord(Dm,t+4.6,1.4,.3)
# 10 tên lửa đạn đạo: dồn tới lúc rời bệ, treo, rồi đuổi theo tên lửa tới lúc nổ
t=s['S10']; i0=[o[1] for o in OUT if o[0]=='s1'][0]; LA,IG,IS=t+.967-i0,t+2.067-i0,t+7.433-i0
q=LA
while q>t: add(drum,C(taiko,1),q,.8); q-=.25
chord((38,44,50),LA,IG-LA,.35)
ost(IG,IS-.35,lambda q,i:[(50,51,50,53,50,51,50,56),(51,52,51,54,51,52,51,57),(53,54,53,56,53,54,53,59)][min(2,int(q//2))][i%8],0,.5,cut=3000)
drums(IG,IS-.5,['O','.','o','.','O','o','s','o'],.95); chord((38,45,50),IG,2,.28); chord((39,46,51),IG+2,2,.28); chord((41,47,53),IG+4,IS-IG-4.3,.3)
line([(50,1),(56,1),(57,1),(60,1),(62,max(.3,IS-IG-4.4))],IG,.5,1900); add(pads,riser(2.4),IS-2.5,.5)
drums(IS+.5,s['S11'],['O','','s','o'],.9); chord((38,44,50,56),IS+.4,s['S11']-IS-.4,.3)
# 11 siêu vũ khí: cả đường bay, dâng dần, lặng nửa giây, nổ
t=s['S11']; IMP=t+7.933; add(drum,hitbig(),t,.5)
for i,(ch,d) in enumerate((((26,38,45,50),2),((26,38,46,50),2),((27,39,46,51),2),((28,40,46,52),1.4))): chord(ch,t+i*2,d,.42); chord([m+12 for m in ch[2:]]+[74+i],t+i*2,d,.1+.06*i,choir)
for k in range(15): add(drum,C(taiko,1),t+.4+k*.5,.45+.035*k); 
for k in range(8): add(drum,C(taiko,0),t+5.4+k*.25,.5)
ost(t+2,IMP-.6,lambda q,i:(50,50,57,50,56,50,57,53)[i%8],0,.36); line([(50,2),(53,1),(56,1.2)],t+2.6,.5,1500); add(pads,riser(4),IMP-4.55,.8)
chord((38,45,50,53),IMP+1.2,4.2,.34,choir); chord((26,38),IMP+.8,4.6,.5); line([(50,1.6),(53,.9),(57,1.6)],IMP+1.6,.34,1200)
# 12 logo
t=s['S12']; add(drum,hitbig(),t+.15,1.1); add(drum,C(metal),t+.15,.8)
for m in (38,50,57,62,69): add(brs,brass(m,2.0,2300,.03),t+.15,.42)
chord((50,57,62,65,74),t+.15,1.8,.3,choir)
mus=reverb(drum,1.9,.22,3500)*.62+reverb(strs,1.8,.3)*.5+reverb(brs,2.4,.36)*.52+reverb(pads,3,.35)*.5
# i2 bị bóp nghẹt
a,b=int((s['S9']+2.88)*SR),int((s['S9']+4.6)*SR); mus[a:b]=lp(mus[a:b],420)
a,b=int((IMP-.5)*SR),int(IMP*SR); fade=np.ones(N); fade[a-int(.25*SR):a]=np.linspace(1,0,int(.25*SR)); fade[a:b]=0; mus*=fade[:,None]
# ---- tiếng động: công thức của game, dày hơn
R=dict(burst=(.15,180,.41,.66,.34,5.4),sniper=(.6,150,.72,.5,.24,6.5),hush=(.09,240,.13,.7,.5,6),gun=(.55,96,.82,.42,.16,5.4),heavy=(.95,62,1,.42,.09,4.8),blast=(1.2,74,1,.3,.064,5.2),boom=(2.2,46,1,.42,.034,4.4),doom=(7,30,1,1,.016,3.1),thud=(.42,64,.6,.3,.3,5.4),engine=(.75,210,.34,.62,.2,3.6),crack=(.62,118,.5,.95,.4,4.2),rubble=(2.1,41,.95,.95,.07,3),splash=(.95,58,.5,.62,.3,4.2),zap=(.3,1240,.3,.3,.5,6),laser=(.42,1720,.13,.1,.5,2.2),hum=(.5,94,.42,.16,.3,2),pop=(.3,128,.5,.6,.3,6.5),ping=(.12,752,.28,0,.34,5.4),siren=(2.8,470,.34,0,.3,.7))
def onepole(x,a):  # y+=(x-y)*a
    n=len(x); return fft_filter(x,lambda f:a/np.abs(1-(1-a)*np.exp(-2j*np.pi*f/SR)))
def make(k,v=0):
    L,hz,lev,ns,dm,fd=R[k]; n=int(L*SR); u=np.arange(n); t=u/n; q=u/SR; h=rng.uniform(-1,1,n); w=.47+1.46*np.exp(-28*t)
    if k=='ping': w=np.where(t>.46,1.49,1)
    if k=='siren': w=.62+.5*np.sin(np.pi*((q*.72)%1))**.7
    if k=='laser': w=1+.02*np.sin(q*260)
    if k=='hum': w=1+.1*np.sin(q*120)
    ph=2*np.pi*np.cumsum(hz*w)/SR; big=k in('blast','boom','heavy','doom','rubble')
    if k=='siren': tone=(np.sin(ph)+.62*np.sin(ph*2)+.44*np.sin(ph*3)+.2*np.sin(ph*4))*.42*np.minimum(1,q*22)
    elif k in('zap','hum'): tone=np.sign(np.sin(ph+5*np.sin(q*900)))*.5*.66
    else: tone=np.sin(ph)*(.45 if big else .66)
    y=lev*np.minimum(1,q*560)*np.exp(-fd*t)*(tone+ns*(onepole(h,dm)*(11 if dm<.05 else 6)+h*np.exp(-q*48)*2))
    if big: y=np.tanh((y+.55*lp(rng.normal(size=n),260)*np.exp(-fd*1.1*t)*lev)*1.25)
    return y
bank={k:[make(k,v) for v in range(1 if k in('doom','siren') else 3)] for k in R}
def res(x,p): 
    if abs(p-1)<.01: return x
    m=int(len(x)/p); return np.interp(np.arange(m)*p,np.arange(len(x)),x)
sfx=buf(); big=buf(); nxt={}; cnt={}
VB={'phao':[vk.cannon(rng.uniform(.88,1.12)) for _ in range(7)],'phaolon':[vk.cannon(z) for z in(1.5,1.65,1.8)],'no':[vk.boom(rng.uniform(.8,1.1)) for _ in range(7)],'nolon':[vk.boom(z) for z in(1.6,1.9,2.2)],'tl':[vk.mslaunch(rng.uniform(.6,.85)) for _ in range(5)],'tllon':[vk.mslaunch(z) for z in(1.5,1.9)]}
last={}; HERO=[]; her=buf()
def big_(k,t,pan=0,g=1,gap=.1,p=0):
    # nhiều khẩu bắn cùng lúc: tiếng sau nhỏ hơn thay vì chồng thành tiếng rè
    d=t-last.get(k,-9); 
    if d<.03: return
    if d<gap: g*=.24
    else: last[k]=t
    if k in('phao','phaolon','nolon') and g>.45 and t-(HERO[-1] if HERO else -9)>=(.55 if k!='nolon' else .7):  # phát 'chính': mọi thứ khác nhường chỗ
        HERO.append(t); cnt['chính']=cnt.get('chính',0)+1
        add(her,res(VB[k][rng.integers(len(VB[k]))],p or rng.uniform(.88,.98)),t,1.25,float(np.clip(pan,-1,1))*.45); return
    if HERO and -.02<t-HERO[-1]<.3: g*=.45
    add(big,res(VB[k][rng.integers(len(VB[k]))],p or rng.uniform(.93,1.08)),t,g,float(np.clip(pan,-1,1))*.7); cnt[k]=cnt.get(k,0)+1
def pan_(x): return float(np.clip(x,-1,1))
def play(k,t,pan=0,g=1,p=0,wait=0):
    if not p:
        if nxt.get(k,-9)>t: return
        nxt[k]=t+(.16 if k=='boom' else .09 if k=='blast' else .06); p=.88+rng.random()*.23
    add(sfx,res(bank[k][rng.integers(len(bank[k]))],p),t+wait,g,float(np.clip(pan,-1,1))*.8); cnt[k]=cnt.get(k,0)+1
def ev(e,t,G):
    _,ty,gn,size,x,z,wr,zoom=e; far=max(abs(x),abs(z)); 
    if far>2.2 or (gn=='nuke'or gn=='orbital') and False: return
    g=G*(1 if far<=1 else max(.12,1-(far-1)*.8)); L=gn=='burst'; P=lambda k,v=1,p=0,w=0: play(k,t,x,g*v,p,w)
    if ty=='built': return
    if ty=='ignite': P('doom',.62,1.7);P('boom',.9,.8);[P('engine',1.7-i*.3,.5,i*.7) for i in range(4)];return
    if ty=='zap': P('pop',.6);P('blast',.45);return
    if ty=='era': P('blast',.8);return
    if ty in('smoke','flare'): P('pop');P('engine',.5);return
    if ty=='emp': P('zap',1.6);P('boom',.9);P('hum',1.2,.5);return
    if ty=='spark': P('zap',.4);return
    if ty=='tag': P('ping',.5,1.7);P('ping',.5,2.2,.09);return
    if ty=='ground': P('splash' if gn=='wet' else 'burst' if L or gn=='pulse' else 'thud',.4 if L else 1);return
    if ty=='ruin': P('thud' if not wr or size<1 else 'boom' if size>2 else 'blast',1.1);return
    if ty=='alarm': return
    if ty=='shot' and gn in('cannon','howitzer','naval','rocket','salvo','cruise','drone','ballistic'):
        if gn=='cannon': big_('phao',t,x,1.2*g,.17)
        elif gn in('howitzer','naval'): big_('phaolon' if gn=='howitzer' else 'phao',t,x,.95*g,.13,.8 if gn=='naval' else 0)
        elif gn=='cruise': big_('tllon',t,x,1.1*g,.2)
        elif gn=='ballistic': big_('phao',t,x,.7*g,.2,.62)
        else: big_('tl',t,x,.72*g,.11)
        return
    if ty in('impact','burst','blast','boom','hit') and size and gn in('cannon','howitzer','naval','rocket','salvo','cruise','mine','bomb','plasma'):
        L2=gn in('howitzer','mine','bomb','cruise') or size>=6; big_('nolon' if L2 else 'no',t,x,(.85 if L2 else .42)*g,.2); return
    if ty=='ruin' and size>2: big_('nolon',t,x,.75*g,.15); return
    if ty=='shot':
        if gn=='ballistic': P('heavy',1.1,.8);P('engine',1.8,.42);P('pop');return
        if gn=='nuke': P('doom',.8);return
        if gn in('laser','beam'): P('hum' if gn=='beam' else 'laser',.9);return
        if gn=='pulse': P('zap',.6);P('heavy',1);return
        P('burst' if L else 'heavy' if gn in('howitzer','naval') else 'gun' if gn=='cannon' else 'hush' if gn=='bomb' else 'engine',.4 if L else 1);return
    if not size or ty not in('impact','burst','blast','boom','hit'): return
    if L: P('thud',.1);return
    if gn=='ballistic':
        add(big,res(VB['nolon'][2],.7),t,1.9);add(big,res(VB['nolon'][0],.95),t+.05,1.1,-.4);add(big,res(VB['no'][1],.8),t+.32,.8,.5);add(big,res(VB['no'][3],.7),t+.6,.6,-.5);add(sfx,sub(80,28,3,1.1),t,1);
        P('boom',2,.62);P('blast',1.5,.7);P('doom',1.5,1.15,.03);P('heavy',1.5,.55,.05);[P('blast',.8-i*.16,.8+i*.12,.3+i*.21) for i in range(3)];P('rubble',1.4,.75,.42);P('rubble',.9,.6,1.15);add(sfx,hitbig(),t,.8);return
    if gn in('nuke','orbital'): return
    P('boom' if gn in('mine','bomb') else 'splash' if gn=='torpedo' else 'blast',1.0)
import collections; kinds=collections.Counter()
D='../clip3/'
for c,i,o,at in OUT:
    f=D+c+'.log.json'
    if not os.path.exists(f): continue
    nxt.clear()
    for e in json.load(open(f)):
        if e[0]<0 or not(i-.02<=e[0]<o-.02) : continue
        if c=='n1' and (e[1]=='ruin' and e[0]>8 or e[2]=='nuke' or e[0]>7.35 and e[0]<9): continue
        kinds[e[1]+':'+e[2]]+=1; ev(e,at+e[0]-i,.62 if c in('d1','d2') else 1)
print(kinds.most_common(40)); print(cnt)
at={c:(a,i) for c,i,o,a in OUT}
# việc riêng của từng cảnh
def eng(t0,t1,f=46,g=.5):
    t=tt(t1-t0); y=lp(saw(f*1.0,t,20)*(1+.4*np.sin(2*np.pi*f/3*t))+rng.normal(size=len(t))*.5,500); e=np.minimum(1,np.minimum(t,(t1-t0)-t)*6); add(sfx,y*e,t0,g*.6)
def bay_(t0,s,mid,g=1,z=1.0): add(big,vk.flyby(s,mid,z),t0,g)
def jet(t0,t1,g=.6):
    t=tt(t1-t0); y=lp(rng.normal(size=(len(t),2)),2600,1)+.12*np.sin(2*np.pi*(1500+300*t/(t1-t0))*t)[:,None]; e=np.minimum(1,t*3)*np.minimum(1,(t1-t0-t)*4); add(sfx,y*e[:,None],t0,g*.55)
def rotor(t0,t1,g=.5):
    t=tt(t1-t0); y=lp(rng.normal(size=len(t)),700)*(np.maximum(0,np.sin(2*np.pi*11*t))**3)*3; e=np.minimum(1,np.minimum(t,(t1-t0)-t)*6); add(sfx,y*e,t0,g)
play('siren',.25,0,.5,.9); play('siren',2.6,0,.4,.9)
t=tt(3.1); add(sfx,lp(rng.normal(size=len(t)),350)*np.minimum(1,t*2)*np.minimum(1,(3.1-t)*3)*1.4,.1,.5)
for q in (.45,.95,2.1): play('thud',q,0,1.1,.6)
play('hum',3.25,0,.8,1.4);play('laser',3.6,0,1,.6);play('laser',4.0,0,1.2,.8)
for c,f,g in(('w1',46,.85),('w2',50,.8),('w3',44,.85),('w4',52,.75),('w5',47,.6)): 
    q=at[c][0]; eng(q,q+2.2,f,g); eng(q,q+2.2,f*1.31,g*.45)
rotor(at['w1'][0],at['w1'][0]+2.2,.35); rotor(at['w2'][0],at['w2'][0]+2.2,.4); rotor(at['w5'][0],at['w5'][0]+2.2,.45)
wv=lambda t0,s,g: add(sfx,lp(hp(rng.normal(size=(int(s*SR),2)),180),1400)*((.6+.4*np.sin(2*np.pi*.6*tt(s)))*np.minimum(1,np.minimum(tt(s),s-tt(s))*5))[:,None],t0,g)
wv(at['w5'][0],4.4,.3); wv(at['m1'][0],2.4,.38)
q=at['b4'][0]; eng(q,q+1.6,58,.8); q=at['b5'][0]; eng(q,q+3,50,.7); rotor(q,q+2,.4)
q=at['c1'][0]; eng(q,q+.8,40,.6); q=at['d2'][0]; eng(q,q+2.1,52,.75)
for k in range(8): play('hush',q+.1+k*.25,.3,.9,.6)
q=at['e2'][0]; rotor(q,q+2.4,.7); q=at['f1'][0]; eng(q,q+2.7,46,.4)
for k in(1.6,3.2,3.75,5.2): play('ping',at['g1'][0]+k,0,1.6,1.0)
for k in(.75,2.35,4.45,5.95): play('ping',at['g1'][0]+k,0,1.6,1.25);play('ping',at['g1'][0]+k+.09,0,1.7,1.9);add(sfx,C(taiko,0),at['g1'][0]+k,.5)
for k in(.3,.8,1.35,1.85,2.35): play('ping',at['g2'][0]+k,0,1.6,1.0+.1*k)
play('thud',at['g2'][0]+1.36,0,1); eng(at['g2'][0]+2.3,at['g2'][0]+3.2,48,.8)
q=at['h1'][0]-at['h1'][1]; bay_(q+.35,2.9,1.15,.75,1.2); bay_(q+.6,2.5,1.5,.45,1.0)
q=at['h3'][0]; bay_(q-.25,2.3,.95,.85,1.1); bay_(q+1.0,2.4,1.1,.8,1.2)
q=at['h2'][0]; bay_(q-.2,2.2,.75,.8); bay_(q+1.5,2.0,1.0,.6)
q=at['h4'][0]; bay_(q-.2,2.2,.75,.9,.9)
q=at['i1'][0]; eng(q,q+2.4,50,.6); play('hum',q+.2,0,.6,.7)
# Scud: cần dựng kêu, rời bệ, động cơ bùng, gầm suốt đường bay, rít xuống
q=at['s1'][0]; eng(q,LA,88,.6); play('thud',LA-.2,0,1,.5)
def baylau(t0,t1,z,g,rise=.25,lo=.5):  # tiếng động cơ kéo dài theo máy quay, nhỏ dần khi lên cao rồi dồn lại lúc lao xuống
    s_=t1-t0; y=np.stack([vk.roar(s_,z,4200),vk.roar(s_,z,4200)],1); u=tt(s_)[:len(y)]/s_; e=np.minimum(1,u*s_/rise)*(1-(1-lo)*np.clip((u-.12)/.33,0,1)+(1-lo)*1.15*np.clip((u-.55)/.45,0,1)**1.5); add(big,y*e[:,None],t0,g)
add(big,vk.mslaunch(1.2),LA,.5); add(big,res(VB['phaolon'][1],.8),IG,.9); baylau(IG,IS,1.5,.62); add(big,vk.fall(1.7),IS-1.7,.55)
# Kilo: phụt hơi, nổ động cơ, lao tới
q=at['m1'][0]; add(sfx,hp(rng.normal(size=int(.7*SR)),900)*np.exp(-tt(.7)*5),q+.4,.6); baylau(q+.75,q+3.9,.8,.42,.12,.55); add(big,vk.fall(1.0),q+2.9,.4)
# hạt nhân: động cơ gầm từ giếng phóng tới mục tiêu
q=at['n1'][0]; add(big,res(VB['nolon'][2],.75),q+.15,.9); baylau(q+.1,IMP-.45,2.6,.72,.5,.55); baylau(q+.1,q+3.4,3.4,.4,.7,.3); add(big,vk.fall(2.6),IMP-3.05,.6)
sf=reverb(sfx,1.5,.16,3000); sf=np.tanh(sf/1.15)*1.15; 
hd=np.ones(N); 
for h in HERO:
    i=int(h*SR); n_=int(.45*SR); q_=np.arange(n_)/SR; hd[i:i+n_]=np.minimum(hd[i:i+n_],1-.62*np.exp(-q_*5.5))
sf*=hd[:,None]; big*=hd[:,None]; mus*=(.35+.65*hd)[:,None]
her=reverb(her,2.4,.09,1800); bg=reverb(big,2.2,.1,2200); bg=np.tanh(bg/1.5)*1.5; sf=sf*.62+bg*.95+her*1.9
f2=np.ones(N); a=int((IMP-.45)*SR); f2[a-int(.06*SR):a]=np.linspace(1,0,int(.06*SR)); f2[a:int((IMP-.012)*SR)]=0; sf*=f2[:,None]
nk=buf(); 
add(nk,hitbig(),IMP,1.7); add(nk,res(bank['doom'][0],.8),IMP,2.4); add(nk,res(bank['boom'][0],.5),IMP,2); add(nk,sub(70,24,6,.6),IMP,1.3)
t=tt(6.5); w=rng.normal(size=(len(t),2)); add(nk,lp(w,300)*(np.exp(-t*.55)*np.minimum(1,t*9))[:,None],IMP,2.2); add(nk,lp(w,1500)*(np.exp(-((t-1.1)/.5)**2))[:,None],IMP,.6)
for k in range(5): add(nk,res(bank['rubble'][k%3],.5+.08*k),IMP+.9+k*.55,.8,(-1)**k*.5)
add(nk,res(VB['nolon'][2],.5),IMP,2.6); add(nk,res(VB['nolon'][1],.62),IMP+.12,1.4,.4); add(nk,res(VB['phaolon'][2],.55),IMP,1.6)
nk=reverb(nk,3.6,.35,1800); nk=np.tanh(nk/1.7)*1.7
end=np.ones(N); a=int((T-.7)*SR); end[a:int(T*SR)]=np.linspace(1,0,int(T*SR)-a)**1.5; end[int(T*SR):]=0
# nhạc nhường tiếng nổ
env=np.abs(sf).max(1); k=int(.03*SR); env=np.convolve(env[::48],np.ones(60)/60,'same'); env=np.interp(np.arange(N)/48,np.arange(len(env)),env); duck=1/(1+np.maximum(0,env-.12)*3.2)
mx=mus*duck[:,None]*1.0+sf*.62+nk*.8
mx=hp(mx,26)*end[:,None]; 
lev=float(np.percentile(np.abs(mx),99.75)); mx=np.tanh(mx/lev*.95)*.7
for nm,x in(('am',mx),('nhac',np.tanh(mus/np.percentile(np.abs(mus),99.7)*.8))):
    w=wave.open(nm+'.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x[:int(T*SR)]*32767).astype('<i2').tobytes());w.close()
r=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
for k,(a,b) in {k:(SEC[k],(list(SEC.values())+[T])[i+1]) for i,k in enumerate(SEC)}.items(): print(k,'tổng %.1f dB'%r(mx[int(a*SR):int(b*SR)]),'nhạc %.1f'%r(mus[int(a*SR):int(b*SR)]),'tiếng động %.1f'%r(sf[int(a*SR):int(b*SR)]))
