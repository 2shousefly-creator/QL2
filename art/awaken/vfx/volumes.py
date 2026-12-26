# Procedural volumetric effects, ray-marched once into flipbook sheets.
# Every effect is a cluster of billowing puffs. Channels: lit smoke, heat, coverage.
import numpy as np, sys, math, time
from numba import njit, prange
from scipy import ndimage as nd
kind, FR, PX, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
rng = np.random.default_rng(21)
def tile(n, sig, seed):
    a = np.random.default_rng(seed).standard_normal((n,n,n)).astype(np.float32); a = nd.gaussian_filter(a,sig,mode='wrap'); return (a/a.std()).astype(np.float32)
M=48; NO = tile(M,1.15,3); NB = tile(M,1.15,8)
@njit(fastmath=True)
def samp(V,x,y,z):
    m=V.shape[0]; x=x%m; y=y%m; z=z%m
    i=int(x);j=int(y);k=int(z);a=x-i;b=y-j;c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c)
    I=(i+1)%m;J=(j+1)%m;K=(k+1)%m;i%=m;j%=m;k%=m
    return ((V[i,j,k]*(1-a)+V[I,j,k]*a)*(1-b)+(V[i,J,k]*(1-a)+V[I,J,k]*a)*b)*(1-c)+((V[i,j,K]*(1-a)+V[I,j,K]*a)*(1-b)+(V[i,J,K]*(1-a)+V[I,J,K]*a)*b)*c
@njit(fastmath=True)
def field(x,y,z,P,n,NO,f,amp,flow,ph,det,er):
    # P rows: x y z r heat seed
    best=-9.0; heat=0.0; w=0.0; sd=0.0
    for i in range(n):
        dx=x-P[i,0];dy=y-P[i,1];dz=z-P[i,2];r=P[i,3]
        if r<=0: continue
        q=dx*dx+dy*dy+dz*dz
        if q>r*r*2.9: continue
        s=1-math.sqrt(q)/r
        e=math.exp(s*7.0); heat+=P[i,4]*e; w+=e
        if s>best: best=s; sd=P[i,5]
    if best<-.75: return -1.0,0.0
    base=heat/w if w>0 else 0.0
    u=x*f;v=y*f;t=z*f-flow
    n0=samp(NO,u+sd,v,t)*.52+abs(samp(NO,u*2+5,v*2,t*2+ph))*-.42+.18
    if det: n0+=abs(samp(NO,u*4,v*4+3,t*4+ph*1.6))*-.26+.12+samp(NO,u*9,v*9,t*9)*.055
    return best+amp*n0-er, (base-n0*.32 if base>.01 else 0.0)
@njit(parallel=True,fastmath=True)
def march(P,n,NO,PX,st,ct,foot,f,amp,flow,ph,dens,sx,sy,sz,steps,floor,er):
    im=np.zeros((PX,PX,3),np.float32)
    for j in prange(PX):
        for i in range(PX):
            L=0.0;H=0.0;A=0.0
            for smp in range(2):
                u=((i+.25+.5*smp)/PX-.5)*2; w=(1-(j+.25+.5*smp)/PX)*2-foot
                tr=1.0;l=0.0;h=0.0;ds=2.9/steps; jit=samp(NO,i*7.31,j*5.17,smp*3.3)*.25+.5
                for k in range(steps):
                    q=-1.45+(k+jit)*ds
                    y=q*ct+w*st; z=-q*st+w*ct
                    if z<floor: break
                    D,T=field(u,y,z,P,n,NO,f,amp,flow,ph,True,er)
                    if D<=0: continue
                    a=1-math.exp(-D*dens*ds)
                    sh=0.0
                    for m in range(1,4):
                        g=.055*m*m*.55
                        E,_=field(u+sx*g,y+sy*g,z+sz*g,P,n,NO,f,amp,flow,ph,False,er)
                        if E>0: sh+=E*m*.62
                    li=.16+.22*max(0.0,min(1.0,.5+z*.6))+.95*math.exp(-sh*2.5)
                    l+=tr*a*li; T=max(0.0,T); h+=tr*a*min(1.5,T); tr*=1-a
                    if tr<.01: break
                L+=l*.5;H+=h*.5;A+=(1-tr)*.5
            im[j,i,0]=L;im[j,i,1]=H;im[j,i,2]=A
    return im
PITCH=math.pi*.29; st,ct=math.sin(PITCH),math.cos(PITCH)   # screen up mixes ground depth and height
sun=np.array([-.56,-.2,.8]);sun/=np.linalg.norm(sun)
def ease(t,k): return 1-math.exp(-k*t)
N={'blast':64,'air':40,'dirt':70,'splash':64,'puff':9,'flame':26}[kind]
S=rng.random((N,10)); 
def cluster(t):
    P=np.zeros((N,6),np.float32)
    for i in range(N):
        a=i*2.39996+S[i,0]*.9; s=S[i]
        if kind=='blast':
            low=i<20                                   # ground surge, then the rising ball
            if low:
                d=.62*(.7+.5*s[1])*ease(t,4.6); z=.05+.10*t*s[2]; r=(.17+.12*s[3])*ease(t+.02,9)*(1+.35*t); hot=1.25-t*(3.4+1.6*s[4])
            else:
                e=.25+1.15*s[1]; d=.40*math.cos(e)*(.5+.8*s[2])*ease(t,5.0); z=.12+.55*math.sin(e)*(.45+.75*s[5])*ease(t,4.2)+.34*t; r=(.16+.17*s[3])*ease(t+.02,8)*(1+.45*t); hot=1.5-t*(1.75+1.2*s[4])
            r*=1-.5*max(0,(t-.62-.2*s[6])/.5)**1.4
        elif kind=='air':
            e=math.asin(2*s[1]-1); d=.52*math.cos(e)*(.35+.75*s[2])*ease(t,5.5); z=.62+.50*math.sin(e)*(.35+.75*s[2])*ease(t,5.5)+.12*t; r=(.16+.15*s[3])*ease(t+.02,9)*(1+.35*t); hot=1.45-t*(2.2+1.3*s[4])
            r*=1-.5*max(0,(t-.55-.2*s[6])/.5)**1.4
        elif kind=='dirt':
            spike=i%7; th=(spike*0.9+s[0]*.35)*1.0; lean=.12+.42*s[1]*((spike%3)/2+.3); v=(.55+1.0*s[2])*(1.25-lean)
            T=t*1.25; z=max(.02,v*1.9*T-2.05*T*T); d=lean*v*1.35*T**.8; a=th*1.0; r=(.045+.075*s[3])*(1+1.3*t)*min(1,t*18+.3); hot=0
            if i%4==0: d=.5*ease(t,4)*(.6+.6*s[1]); z=.05; r=(.10+.09*s[3])*ease(t+.02,8); a=i*2.4
            r*=1-max(0,(t-.45-.35*s[6])/.55)**1.2
        elif kind=='splash':
            v=(.7+1.1*s[2]); T=t*1.3; lean=.05+.20*s[1]; z=max(.0,v*2.2*T-2.5*T*T); d=lean*v*1.4*T**.8; r=(.04+.07*s[3])*(1+1.1*t)*min(1,t*18+.3); hot=0
            if i%3==0: d=.56*ease(t,3.4)*(.8+.3*s[1]); z=.03+.12*math.sin(min(1,t*2.2)*math.pi); r=(.06+.06*s[3])*ease(t+.02,8); a=i*2.4
            r*=1-max(0,(t-.4-.35*s[6])/.6)**1.2
        elif kind=='puff':
            e=2*s[1]-1; d=.26*math.sqrt(max(0,1-e*e))*(.6+.6*t); z=.62+.24*e*(.6+.6*t); r=(.27+.14*s[3])*(.75+.5*t); hot=0
            pass
        else:
            u=(t+s[7])%1.0; side=.20*math.cos(a)*(1-u*.7); d=0; r=(.13+.10*s[3])*min(1,u*7)*(1-u)**.6*1.15; hot=1.12-.95*u
            P[i]=(side+.05*math.sin(u*9+s[2]*6),.10*math.sin(a),.04+u*(1.0+.45*s[4]),r,hot,s[8]*40); continue
        P[i]=(d*math.cos(a),d*math.sin(a),z,max(0,r),hot,s[8]*40)
    return P
cfg={'blast':(11,.62,30),'air':(11,.62,30),'dirt':(17,.60,34),'splash':(17,.55,24),'puff':(10,.68,16),'flame':(9.5,.72,20)}[kind]
f,amp,dens=cfg; foot={'blast':.62,'air':.0+.0,'dirt':.5,'splash':.5,'puff':0,'flame':.28}[kind]
if kind in('air','puff'): foot=1-.62*ct
def ero(t):
    a,b={'blast':(.45,.95),'air':(.38,.95),'dirt':(.42,.8),'splash':(.4,.8),'puff':(.12,1.0),'flame':(9,0)}[kind]
    return b*max(0,(t-a)/(1-a))**1.5
t0=time.time(); fr=[]
for k in range(FR):
    t=(k+.35)/FR if kind!='flame' else k/FR
    flow={'blast':t*9,'air':t*5,'dirt':t*3,'splash':0,'puff':t*3,'flame':k/FR*M*1.0}[kind]
    fr.append(march(cluster(t),N,NO,PX,st,ct,foot,f,amp*(1+.35*t if kind!='flame' else 1),flow,t*3 if kind!='flame' else 0.0,dens,*sun,72,-.01 if kind not in('air','puff') else -9,ero(t)))
fr=np.stack(fr); np.save(out+'/'+kind+'.npy',fr); print(kind,fr.shape,round(time.time()-t0,1),fr.reshape(-1,3).max(0))
