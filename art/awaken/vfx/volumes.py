# Procedural volumetric effects, ray-marched once into flipbook sheets.
# Every effect is a cluster of billowing puffs. Channels: lit smoke, heat, coverage.
#   volumes.py <kind> <frames> <pixels> <out>
import numpy as np, sys, math, time
from numba import njit, prange
from scipy import ndimage as nd
kind, FR, PX, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
rng = np.random.default_rng(21)
def tile(n, sig, seed):
    a = np.random.default_rng(seed).standard_normal((n,n,n)).astype(np.float32); a = nd.gaussian_filter(a,sig,mode='wrap'); return (a/a.std()).astype(np.float32)
M=48; NO = tile(M,1.15,3)
# Fire rolls: round lobes with deep creases between them, like a cauliflower.
# While it is young the creases are dark, and later the only thing that still
# glows inside black smoke.
LOBE=kind in('blast','air')
SOFT=kind=='puff'
WARP={'blast':.016,'air':.012,'hit':.022,'dirt':.03}.get(kind,0.0)
@njit(fastmath=True)
def samp(V,x,y,z):
    m=V.shape[0]; x=x%m; y=y%m; z=z%m
    i=int(x);j=int(y);k=int(z);a=x-i;b=y-j;c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c)
    I=(i+1)%m;J=(j+1)%m;K=(k+1)%m;i%=m;j%=m;k%=m
    return ((V[i,j,k]*(1-a)+V[I,j,k]*a)*(1-b)+(V[i,J,k]*(1-a)+V[I,J,k]*a)*b)*(1-c)+((V[i,j,K]*(1-a)+V[I,j,K]*a)*(1-b)+(V[i,J,K]*(1-a)+V[I,J,K]*a)*b)*c
@njit(fastmath=True)
def field(x,y,z,P,near,n,NO,f,amp,flow,ph,det,er):
    # P rows: x y z r heat seed
    best=-9.0; heat=0.0; n1=0.0; w=0.0; sd=0.0
    # Air is never still: it shears every puff out of its round shape.
    if WARP>0:
        a=x*7.3+3.1; b=y*7.3-flow*.5; c=z*7.3-flow*.7
        x+=WARP*samp(NO,a,b,c); y+=WARP*samp(NO,b+11,c,a); z+=WARP*samp(NO,c,a+23,b)
    for q_ in range(n):
        i=near[q_]
        dx=x-P[i,0];dy=y-P[i,1];dz=z-P[i,2];r=P[i,3]
        q=dx*dx+dy*dy+dz*dz
        if q>r*r*2.9: continue
        s=1-math.sqrt(q)/r
        e=math.exp(s*7.0); heat+=P[i,4]*e; w+=e
        if s>best: best=s; sd=P[i,5]
    if best<-.75: return -1.0,0.0
    base=heat/w if w>0 else 0.0
    u=x*f;v=y*f;t=z*f-flow
    if LOBE:
        a=abs(samp(NO,u+sd,v,t)); b=abs(samp(NO,u*2.1+5,v*2.1+sd,t*2.1+ph)); n1=min(1.0,a*1.25)*.62+min(1.0,b*1.2)*.38
        n0=n1*1.25-.72
        if det:
            c=abs(samp(NO,u*4.6,v*4.6+3,t*4.6+ph*1.6)); n0+=min(1.0,c)*.26-.13; n1=n1*.78+min(1.0,c*1.2)*.22
        # `ph` runs with the time of the frame, three to one.
        k=min(1.0,max(0.0,(ph/3-.13)/.3))
        glow=(1-k)*(.08+1.5*n1**1.5)+k*max(0.0,1.0-n1*1.6)**1.5*3.4
        return best+amp*n0-er, base*glow if base>.01 else 0.0
    if SOFT:
        # Loose smoke thins out towards its rim. It never tears.
        # The billows melt into one another, so there are no seams between them.
        best=math.log(w)/7.0-.2
        a=samp(NO,u*.6+3,v*.6,t*.6); b=samp(NO,v*.6,t*.6+7,u*.6)
        u+=a*.3; v+=b*.3; t+=(a-b)*.2
        n0=samp(NO,u,v,t)*.36+samp(NO,u*2.03+5,v*2.03,t*2.03+ph)*.17
        if det: n0+=samp(NO,u*4.1,v*4.1+3,t*4.1)*.085
        g=best+.46+amp*n0
        return (g*g*g*(1.7 if g<.7 else .833/(g*g)) if g>0 else -1.0)*er,0.0
    n0=samp(NO,u+sd,v,t)*.52+abs(samp(NO,u*2+5,v*2,t*2+ph))*-.42+.18
    if det: n0+=abs(samp(NO,u*4,v*4+3,t*4+ph*1.6))*-.3+.13+samp(NO,u*9,v*9,t*9)*.085
    return best+amp*n0-er, (base-n0*.32 if base>.01 else 0.0)
@njit(parallel=True,fastmath=True)
def march(P,n,NO,PX,st,ct,foot,f,amp,flow,ph,dens,sx,sy,sz,steps,floor,er):
    im=np.zeros((PX,PX,3),np.float32)
    for j in prange(PX):
        near=np.zeros(n,np.int64)
        for i in range(PX):
            L=0.0;H=0.0;A=0.0
            # Only the puffs this pixel can see, or that can shade it.
            cu=((i+.5)/PX-.5)*2; cw=(1-(j+.5)/PX)*2-foot; m_=0
            for q in range(n):
                r=P[q,3]
                if r<=0: continue
                du=P[q,0]-cu; dw=P[q,1]*st+P[q,2]*ct-cw; g=r*1.71+.29+3*WARP
                if du*du+dw*dw<g*g: near[m_]=q; m_+=1
            if m_==0: continue
            for smp in range(2):
                u=((i+.25+.5*smp)/PX-.5)*2; w=(1-(j+.25+.5*smp)/PX)*2-foot
                tr=1.0;l=0.0;h=0.0;ds=2.9/steps; jit=samp(NO,i*7.31,j*5.17,smp*3.3)*.25+.5
                for k in range(steps):
                    q=-1.45+(k+jit)*ds
                    y=q*ct+w*st; z=-q*st+w*ct
                    if z<floor: break
                    D,T=field(u,y,z,P,near,m_,NO,f,amp,flow,ph,True,er)
                    if D<=0: continue
                    a=1-math.exp(-D*dens*ds)
                    sh=0.0
                    for m in range(1,4):
                        g=.055*m*m*.55
                        E,_=field(u+sx*g,y+sy*g,z+sz*g,P,near,m_,NO,f,amp,flow,ph,False,er)
                        if E>0: sh+=E*m*.62
                    li=.16+.22*max(0.0,min(1.0,.5+z*.6))+.95*math.exp(-sh*2.5)
                    l+=tr*a*li; T=max(0.0,T)*(.16+.9*li if LOBE else 1.0); h+=tr*a*min(1.5,T); tr*=1-a
                    if tr<.01: break
                L+=l*.5;H+=h*.5;A+=(1-tr)*.5
            im[j,i,0]=L;im[j,i,1]=H;im[j,i,2]=A
    return im
PITCH=math.pi*.29; st,ct=math.sin(PITCH),math.cos(PITCH)   # screen up mixes ground depth and height
sun=np.array([-.56,-.2,.8]);sun/=np.linalg.norm(sun)
def ease(t,k): return 1-math.exp(-k*t)
N={'blast':122,'hit':126,'air':40,'dirt':300,'splash':64,'puff':26,'flame':26}[kind]
S=rng.random((N,10))
J=rng.random((40,6))
def cluster(t):
    P=np.zeros((N,6),np.float32)
    for i in range(N):
        a=i*2.39996+S[i,0]*.9; s=S[i]
        if kind=='blast':
            if i<14:                                   # dust driven out along the ground
                d=.66*(.7+.45*s[1])*ease(t,5.2); z=.04+.08*t*s[2]; r=(.11+.09*s[3])*ease(t+.02,9)*(1+.45*t); hot=1.05-t*(5+2*s[4])
            elif i<42:                                 # the ball of fire that rolls up into smoke
                e=.25+1.2*s[1]; d=.34*math.cos(e)*(.4+.8*s[2])*ease(t,6.0); z=.10+.50*math.sin(e)*(.4+.75*s[5])*ease(t,5.0)+.36*t; r=(.15+.15*s[3])*ease(t+.03,13)*(1+.5*t); hot=1.28-t*(1.0+.9*s[4])
            else:                                      # torn jets: chains of puffs on ballistic paths
                j=(i-42)//8; k=((i-42)%8+1)/8; q=J[j]; b=j*2.39996+q[0]*.8; e=.35+1.0*q[1]; v=(.75+.5*q[2])*k**.8
                T=1-math.exp(-t*4.2); d=math.cos(e)*v*T*.95; z=.05+math.sin(e)*v*T*1.0-.42*t*t*k; a=b
                r=(.085-.045*k+.03*s[3])*min(1,t*14+.25)*(1+1.25*t); hot=1.5-t*(5.2+2.5*s[4])-.35*k
                if z<.02: r=0
                r*=1-max(0,(t-.32-.25*s[6])/.55)**1.1
            r*=1-.55*max(0,(t-.58-.2*s[6])/.5)**1.3
        elif kind=='hit':                              # a shell on armour: a spiked flash that leaves thin smoke
            if i<30:
                e=1.45*s[1]; d=.20*math.cos(e)*(.4+.9*s[2])*ease(t,9); z=.06+.24*math.sin(e)*ease(t,8)+.40*t*(.4+.6*s[5]); r=(.085+.085*s[3])*ease(t+.03,16)*(1+.95*t); hot=1.55-t*(3.6+2.4*s[4])
                r*=1-.6*max(0,(t-.42-.25*s[6])/.6)**1.2
            else:
                j=(i-30)//8; k=((i-30)%8+1)/8; q=J[j+6]; b=j*2.39996+q[0]*.7; e=.12+1.15*q[1]; v=(.55+.5*q[2])*k
                T=1-math.exp(-t*7.5); d=math.cos(e)*v*T; z=.05+math.sin(e)*v*T-.18*t*t; a=b
                r=(.062-.044*k+.02*s[3])*min(1,t*24+.4)*(1+1.2*t); hot=1.7-t*(6.5+3*s[4])-.25*k
                r*=1-max(0,(t-.10-.22*s[6])/.42)**.9 if t>.10+.22*s[6] else 1
        elif kind=='air':
            e=math.asin(2*s[1]-1); d=.52*math.cos(e)*(.35+.75*s[2])*ease(t,5.5); z=.62+.50*math.sin(e)*(.35+.75*s[2])*ease(t,5.5)+.12*t; r=(.16+.15*s[3])*ease(t+.02,9)*(1+.35*t); hot=1.45-t*(2.2+1.3*s[4])
            r*=1-.5*max(0,(t-.55-.2*s[6])/.5)**1.4
        elif kind=='dirt':                             # earth thrown up in plumes that fan out and rain down
            hot=0
            if i<36:
                d=.52*ease(t,4.6)*(.55+.6*s[1]); z=.03+.05*s[2]; r=(.055+.06*s[3])*ease(t+.02,9)*(1+.9*t)
            else:
                j=(i-36)//11; k=((i-36)%11+1)/11; q=J[j]; b=j*2.39996+q[0]*.9; lean=(.10+.62*q[1]**1.5); v=(1.0+.75*q[2])*(1.12-.42*lean)*(.18+.82*k)
                T=t*1.12; z=v*1.62*T-1.75*T*T; d=lean*v*1.25*T**.85; a=b+.05*(s[0]-.5)
                r=(.040-.018*k+.022*s[3])*(1+1.2*t)*min(1,t*18+.3)
                if z<.0: z=.01; r*=.7
            r*=1-max(0,(t-.42-.3*s[6])/.58)**1.1
        elif kind=='splash':
            v=(.7+1.1*s[2]); T=t*1.3; lean=.05+.20*s[1]; z=max(.0,v*2.2*T-2.5*T*T); d=lean*v*1.4*T**.8; r=(.04+.07*s[3])*(1+1.1*t)*min(1,t*18+.3); hot=0
            if i%3==0: d=.56*ease(t,3.4)*(.8+.3*s[1]); z=.03+.12*math.sin(min(1,t*2.2)*math.pi); r=(.06+.06*s[3])*ease(t+.02,8); a=i*2.4
            r*=1-max(0,(t-.4-.35*s[6])/.6)**1.2
        elif kind=='puff':
            e=2*s[1]-1; g=s[2]**.45; d=.42*g*math.sqrt(max(0,1-e*e))*(.66+.5*t); z=.62+.38*g*e*(.66+.5*t); r=(.15+.14*s[3])*(.85+.5*t); hot=0
        else:
            u=(t+s[7])%1.0; side=.20*math.cos(a)*(1-u*.7); d=0; r=(.13+.10*s[3])*min(1,u*7)*(1-u)**.6*1.15; hot=1.12-.95*u
            P[i]=(side+.05*math.sin(u*9+s[2]*6),.10*math.sin(a),.04+u*(1.0+.45*s[4]),r,hot,s[8]*40); continue
        P[i]=(d*math.cos(a),d*math.sin(a),z,max(0,r),hot,s[8]*40)
    return P
f,amp,dens={'blast':(6.2,.62,44),'hit':(16,.66,30),'air':(6.4,.6,42),'dirt':(21,.62,38),'splash':(17,.55,24),'puff':(5.0,.62,11),'flame':(9.5,.72,20)}[kind]
foot={'blast':.62,'hit':.62,'air':.0,'dirt':.5,'splash':.5,'puff':0,'flame':.28}[kind]
if kind in('air','puff'): foot=1-.62*ct
def ease3(t):
    q=max(0,(t-.1)/.9); return q*q*(3-2*q)*.94
def ero(t):
    a,b={'blast':(.42,.95),'hit':(.25,.95),'air':(.38,.95),'dirt':(.38,.85),'splash':(.4,.8),'puff':(.12,1.0),'flame':(9,0)}[kind]
    # Loose smoke only gets thinner and thinner, all of it at once.
    if kind=='puff': return (1-ease3(t))
    return b*max(0,(t-a)/(1-a))**1.5
t0=time.time(); fr=[]
# The first moments pass quickly, so they get more of the frames.
curve={'blast':1.25,'hit':1.45,'dirt':1.15}.get(kind,1)
for k in range(FR):
    t=((k+.35)/FR)**curve if kind!='flame' else k/FR
    flow={'blast':t*9,'hit':t*7,'air':t*5,'dirt':t*3,'splash':0,'puff':t*3,'flame':k/FR*M*1.0}[kind]
    fr.append(march(cluster(t),N,NO,PX,st,ct,foot,f,amp*(1+.35*t if kind!='flame' else 1),flow,t*3 if kind!='flame' else 0.0,dens,*sun,72,-.01 if kind not in('air','puff') else -9,ero(t)))
fr=np.stack(fr); np.save(out+'/'+kind+'.npy',fr); print(kind,fr.shape,round(time.time()-t0,1),fr.reshape(-1,3).max(0))
