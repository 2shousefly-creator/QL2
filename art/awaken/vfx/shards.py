# Hot sparks and thrown earth, simulated once and drawn with motion blur
# into flipbook sheets. Channels as in volumes.py: light, heat, coverage.
#   shards.py <sparks|fan|clods> <frames> <pixels> <out>
import numpy as np, sys, math
from scipy import ndimage as nd
kind, FR, PX, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
rng = np.random.default_rng({'sparks':5,'fan':9,'clods':14}[kind])
PITCH = math.pi*.29; st, ct = math.sin(PITCH), math.cos(PITCH)
UP = 4; S = PX*UP; FOOT = .62 if kind != 'fan' else 1.0
# A fan starts near the left edge of its tile.
SIDE = -.8 if kind == 'fan' else 0.0

def screen(p):
    # World to pixels: east, depth and height, seen by the tilted camera.
    x = p[...,0]; y = p[...,1]*st+p[...,2]*ct
    return ((x+SIDE)*.5+.5)*S, (1-(y+FOOT)/2)*S

def path(v0, drag, g, t):
    e = (1-np.exp(-drag*t))/drag
    p = v0*e
    p[...,2] -= g*(t-e)/drag
    return p

def stamp(buf, x, y, r, value):
    x0, x1, y0, y1 = int(x-r-1), int(x+r+2), int(y-r-1), int(y+r+2)
    if x1 <= 0 or y1 <= 0 or x0 >= S or y0 >= S: return
    x0, y0, x1, y1 = max(0,x0), max(0,y0), min(S,x1), min(S,y1)
    yy, xx = np.mgrid[y0:y1,x0:x1]
    k = np.clip(r+.5-np.hypot(xx-x,yy-y),0,1)
    np.maximum(buf[y0:y1,x0:x1],k*value,out=buf[y0:y1,x0:x1])

def shrink(a): return a.reshape(PX,UP,PX,UP).mean((1,3))

def sparks():
    n = 120 if kind == 'sparks' else 84
    a = rng.uniform(0,2*math.pi,n); e = rng.uniform(.05,1.35,n); v = rng.gamma(1.7,2.0,n)+.8
    if kind == 'fan':
        # Off a plate, all to one side: the sheet is turned to fit the shot.
        a = rng.normal(0,.3,n); v0 = np.stack([v*np.cos(a),v*np.sin(a)/st*.8,np.zeros(n)],-1)*1.75
    else: v0 = np.stack([v*np.cos(a)*np.cos(e),v*np.sin(a)*np.cos(e),v*np.sin(e)*1.05],-1)
    drag = rng.uniform(3.2,6,n); life = np.clip(rng.gamma(3,.13,n),.12,.95); g = 2.4 if kind == 'sparks' else 0.9
    big = rng.random(n)**2
    frames = []
    for f in range(FR):
        t = ((f+.6)/FR)**1.35; heat = np.zeros((S,S),np.float32); glow = np.zeros((S,S),np.float32)
        for i in range(n):
            if t > life[i]: continue
            # The tail is where it was a moment ago; it shortens as it slows.
            back = .05+.04*(1-t); k = 1-t/life[i]; hot = 1.55*k**.55
            for q in np.linspace(0,1,90 if kind == 'fan' else 40):
                u = t-back*(1-q)
                if u <= 0: continue
                p = path(v0[i:i+1].copy(),drag[i],g,u)[0]
                if kind == 'sparks' and p[2] < 0: p[2] = -p[2]*.35
                x, y = screen(p); stamp(heat,x,y,(.55+.75*big[i])*UP*.5*(.25+.75*q)*(.5+.5*k),hot*(.3+.7*q))
        if t < .16:
            c = screen(np.zeros(3)); stamp(glow,c[0],c[1],S*.035*(1-t/.16),1.6)
        heat = np.maximum(heat,nd.gaussian_filter(glow,UP*1.2))
        soft = nd.gaussian_filter(heat,UP*1.6)*.55
        h = shrink(np.maximum(heat,soft)); cover = shrink(np.clip(heat*1.5,0,1)); cover = np.maximum(cover,shrink(np.clip(soft,0,1))*.55)
        frames.append(np.stack([cover*.2,h*np.minimum(1,cover*2.4),cover],-1))
    return frames

def clods():
    n = 190
    a = rng.uniform(0,2*math.pi,n); lean = rng.uniform(.05,1,n)**.8; v = 1.0+rng.gamma(2.2,.55,n)
    v0 = np.stack([v*np.cos(a)*lean*.62,v*np.sin(a)*lean*.62,v*(1.25-.6*lean)*1.2],-1)
    # Splintered lumps and not round ones, and hardly any that are large.
    r = (.22+rng.gamma(1.3,.4,n)).clip(.2,1.7); spin = rng.uniform(-9,9,n); shape = rng.uniform(.4,1.5,(n,9)); tone = rng.uniform(.62,1.05,n)
    yy, xx = np.mgrid[0:S,0:S].astype(np.float32)
    frames = []
    for f in range(FR):
        t = ((f+.6)/FR)**1.1*1.25; L = np.zeros((S,S),np.float32); A = np.zeros((S,S),np.float32); D = np.zeros((S,S),np.float32)
        p = path(v0.copy(),.7,5.6,t); down = p[:,2] < 0
        order = np.argsort(-p[:,1])
        for i in order:
            if down[i]: continue
            x, y = screen(p[i]); R = r[i]*UP*1.05
            # Fine dirt streams off behind the lump.
            for q in range(1,9):
                b = path(v0[i:i+1].copy(),.7,5.6,max(0,t-.02*q))[0]; bx, by = screen(b)
                stamp(D,bx,by,R*(.85-.05*q),.5*(1-q/9))
            x0, x1, y0, y1 = max(0,int(x-R*1.5)), min(S,int(x+R*1.5)+1), max(0,int(y-R*1.5)), min(S,int(y+R*1.5)+1)
            if x1 <= x0 or y1 <= y0: continue
            dx, dy = xx[y0:y1,x0:x1]-x, yy[y0:y1,x0:x1]-y; an = np.arctan2(dy,dx)+spin[i]*t; w = (an%(2*math.pi))/(2*math.pi)*9; j = w.astype(int)%9; m = w-np.floor(w)
            edge = R*(shape[i][j]*(1-m)+shape[i][(j+1)%9]*m); d = np.hypot(dx,dy); k = np.clip(edge-d+.5,0,1)
            lit = tone[i]*np.clip(.62-.5*(dy*.8+dx*.5)/R,.2,1.25)
            L[y0:y1,x0:x1] = L[y0:y1,x0:x1]*(1-k)+lit*k; A[y0:y1,x0:x1] = np.maximum(A[y0:y1,x0:x1],k)
        D = nd.gaussian_filter(D,UP*.9)*np.clip(1.6-t*1.2,0,1); al = A+(1-A)*np.clip(D,0,.75); li = (L*A+.8*(1-A)*np.clip(D,0,.75))
        frames.append(np.stack([shrink(li),np.zeros((PX,PX),np.float32),shrink(al)],-1))
    return frames

fr = np.stack(clods() if kind == 'clods' else sparks()).astype(np.float32)
np.save(out+'/'+kind+'.npy',fr); print(kind,fr.shape,fr.reshape(-1,3).max(0))
