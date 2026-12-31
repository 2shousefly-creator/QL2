# Tiếng vũ khí dựng theo vật lý: sóng nổ Friedlander, khí phụt nhiều dải tần tắt dần khác nhau, dội đất, vọng xa.
import numpy as np
SR=48000; rng=np.random.default_rng(3170)
tt=lambda s: np.arange(int(s*SR))/SR
def filt(x,f):
    n=len(x); m=1<<int(np.ceil(np.log2(n+1))); X=np.fft.rfft(x,m,axis=0); g=f(np.fft.rfftfreq(m,1/SR)); return np.fft.irfft(X*(g[:,None] if x.ndim>1 else g),m,axis=0)[:n]
lp=lambda x,c,o=2: filt(x,lambda f:1/np.sqrt(1+(f/c)**(2*o)))
hp=lambda x,c,o=2: filt(x,lambda f:1/np.sqrt(1+(c/np.maximum(f,1))**(2*o)))
band=lambda x,a,b,o=2: hp(lp(x,b,o),a,o)
nz=lambda n: rng.normal(size=n)
def unit(x): return x/(np.abs(x).max()+1e-9)
def fried(n,T): t=np.arange(n)/SR; return (1-t/T)*np.exp(-t/T)
def gas(n,parts):  # (thấp, cao, tắt/giây, mức)
    t=np.arange(n)/SR; y=np.zeros(n)
    for a,b,d,g in parts:
        s=band(nz(n),a,b); y+=s/s.std()*np.exp(-d*t)*g
    return y
def crackle(n,rate=420,sharp=1.0):  # tiếng lách tách rách không khí của luồng phụt
    y=np.zeros(n+400); k=rng.poisson(rate*n/SR); at=rng.integers(0,n,k); a=rng.exponential(1,k)**1.5
    w=fried(240,.0007/sharp)
    for i,g in zip(at,a): y[i:i+240]+=w*g
    y=y[:n]; return y/(y.std()+1e-9)
def world(y,echo=.4,far=1.7,tail=.3,size=1):  # đất dội, núi vọng, rền xa
    n=len(y); o=y.copy(); d=int(.0075*size*SR); o[d:]-=.45*lp(y,1800)[:-d]; src=lp(y,1100)
    for _ in range(9):
        s=rng.uniform(.12,far); k=int(s*SR)
        if k>=n: continue
        e=lp(src,rng.uniform(260,850)/(1+s*.5)); m=np.exp(-tt(.07)/.02)*nz(int(.07*SR)); m/=np.sqrt((m**2).sum()); e=np.fft.irfft(np.fft.rfft(e,2*n)*np.fft.rfft(m,2*n))[:n]
        o[k:]+=e[:-k]*echo*np.exp(-s*1.25)*rng.uniform(.6,1.1)
    t=np.arange(n)/SR; r=lp(nz(n),120); r/=r.std(); wob=1+.45*np.sin(2*np.pi*rng.uniform(1.6,3)*t+rng.uniform(0,6)); o+=r*tail*np.minimum(1,t*14)*np.exp(-t*1.75/size)*wob
    return o
def end(y,s=.4): k=int(s*SR); y[-k:]*=np.linspace(1,0,k)**1.5; return y
def cannon(z=1.0):  # pháo tăng nòng 120-125 mm. z lớn: nòng to, trầm hơn
    n=int(3.0*SR*z**.4); t=np.arange(n)/SR
    crack=hp(fried(n,.0009),700)*2.2+unit(hp(nz(n),2500))*np.exp(-t*170)*1.1
    body=fried(n,.0021*z)*2.2+fried(n,.0052*z)*1.5+fried(n,.0135*z)*.7
    f=(34+66*np.exp(-t*15))/z**.6; punch=np.sin(2*np.pi*np.cumsum(f)/SR+.6)*np.exp(-t*6.2/z)*np.minimum(1,t*700)*.85
    g=gas(n,[(2200,9000,34,.46),(700,2600,15,.62),(200,800,8/z,.8),(75,260,5/z,.7)])*np.minimum(1,t*900)
    y=hp(np.tanh((crack+body+punch+g)*1.9),34)
    return end(unit(world(y,.75,1.9,.11,z)))
def boom(z=1.0):  # đạn nổ trúng đích
    n=int(2.9*SR*z**.5); t=np.arange(n)/SR
    f=(30+58*np.exp(-t*11))/z**.5; punch=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.4/z)*np.minimum(1,t*500)*.8
    g=gas(n,[(1800,8000,22,.5),(500,2000,10,.7),(140,600,5.4/z,.85),(60,200,3.6/z,.6)])*np.minimum(1,t*500)
    late=gas(n,[(300,1500,5,.22)])*np.exp(-((t-.09*z)/.07)**2)
    y=hp(np.tanh((fried(n,.0018)*1.7+fried(n,.0045*z)*1.4+fried(n,.011*z)*.9+punch+g+late)*1.6),32)
    deb=np.zeros(n)
    for _ in range(int(26*z)):
        i=int(rng.uniform(.18,1.5)*SR); k=int(.03*SR)
        if i+k<n: deb[i:i+k]+=band(nz(k),300,3800)*np.exp(-np.arange(k)/SR*160)*rng.exponential(.05)
    return end(unit(world(y+deb,.55,2.0,.13,z)))
def roar(s,big=1.0,cut=5200):  # động cơ tên lửa kêu liên tục
    n=int(s*SR); t=np.arange(n)/SR
    low=band(nz(n),32,170/big**.3); mid=band(nz(n),150,900); hi=band(nz(n),900,cut); c=lp(crackle(n,520/big**.3,1/big**.25),cut)
    am=lp(nz(n),16); am=1+.32*am/am.std()
    y=(low/low.std()*.75*big**.35+mid/mid.std()*.5+hi/hi.std()*.2)*am+c*.34
    return np.tanh(y*.75)
def mslaunch(z=1.0):  # tên lửa rời ống: nổ bật, gầm lên rồi vút đi xa
    s=1.9+.5*z; n=int(s*SR); t=np.arange(n)/SR; r=roar(s,z,6500)
    far=1/(1+(t*2.6/z)**1.7); lowp=lp(r,900); r=r*far+lowp*(1-far)*far**.5*.7
    pos=np.cumsum(1.12-.34*np.minimum(1,t*1.5)); r=np.interp(np.minimum(pos,n-1),np.arange(n),r)
    e=np.minimum(1,t*38)*np.exp(-t*1.25/z)
    k=np.tanh((fried(n,.0014)*1.5+fried(n,.006*z)*1.6+gas(n,[(1500,8000,32,.24),(200,1200,14,.4)]))*1.3)
    return end(unit(world(k*.95+r*e*1.25,.25,1.3,.05,1)),.5)
def flyby(s,mid,z=1.0):  # tiêm kích lướt qua: rít turbine, gầm đốt sau, đổi giọng khi qua đầu; ra 2 kênh
    n=int(s*SR); t=np.arange(n)/SR; u=(t-mid)/.62; near=1/np.sqrt(1+u*u); f=1.17-.34/(1+np.exp(-u*2.6))
    r=roar(s,z*1.6,3200+0*n); pos=np.cumsum(f); pos*= (n-1)/pos[-1]; r=np.interp(pos,np.arange(n),r)
    ph=2*np.pi*np.cumsum(f)/SR; wh=sum(np.sin(ph*q+i)*g for i,(q,g) in enumerate(((2350,.5),(3130,.32),(1190,.3),(4700,.14))))*(1+.2*np.sin(2*np.pi*31*t))
    front=1/(1+np.exp(u*2.2)); wind=band(nz(n),500,2800); wind/=wind.std(); sub=band(nz(n),26,95); sub/=sub.std()
    y=r*(near**1.2)*(1.05-.35*front)+wh*.085*near*(.35+front)+wind*.16*near**1.6+sub*.42*near**.8*(1-.6*front)
    y=np.tanh(y*1.2)*np.minimum(1,t*5)*np.minimum(1,(s-t)*3.5); pan=np.tanh(u*.9)*.75
    return np.stack([y*np.cos((pan+1)*np.pi/4),y*np.sin((pan+1)*np.pi/4)],1)*1.41
def fall(s):  # đầu đạn lao xuống
    n=int(s*SR); t=np.arange(n)/SR; k=t/s; f=2050-1250*k**1.6; w=band(nz(n),700,5200); w/=w.std(); ph=2*np.pi*np.cumsum(f*(1+.004*np.sin(2*np.pi*23*t)))/SR
    return (np.sin(ph)*.3+np.sin(ph*1.51)*.13+w*.27)*k**2.1
if __name__=='__main__':
    import time
    for nm,x in (('pháo',cannon()),('nổ',boom()),('tên lửa',mslaunch())):
        X=np.abs(np.fft.rfft(x))**2; fr=np.fft.rfftfreq(len(x),1/SR); p=lambda a,b:X[(fr>=a)&(fr<b)].sum()/X.sum()*100
        e=[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+.1)*SR)]**2).mean())+1e-9)),1) for a in (0,.1,.3,.6,1,1.6)]
        print(nm,'phần trăm: dưới 80Hz %.0f | 80-300 %.0f | 300-2k %.0f | >2k %.1f'%(p(0,80),p(80,300),p(300,2000),p(2000,24000)),'mức theo thời gian',e)
