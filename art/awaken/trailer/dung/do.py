import wave,numpy as np
from edl import lay
O,S,T=lay()
w=wave.open('am.wav');x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).mean(1)/32768
f=lambda a,b:x[int(a*48000):int(b*48000)]
k=list(S.items())+[('',T)]
for (n,a),(_,b) in zip(k,k[1:]):
    y=f(a,b);e=20*np.log10(np.sqrt((y[:len(y)//480*480].reshape(-1,480)**2).mean(1))+1e-6);X=np.abs(np.fft.rfft(y))**2;q=np.fft.rfftfreq(len(y),1/48000);p=lambda l,h:100*X[(q>=l)&(q<h)].sum()/X.sum()
    print(n,'nhô p99-p50 %.1f p99-p20 %.1f'%(np.percentile(e,99)-np.percentile(e,50),np.percentile(e,99)-np.percentile(e,20)),'<80 %d 80-300 %d 300-2k %d >2k %d'%(p(0,80),p(80,300),p(300,2000),p(2000,24000)))
