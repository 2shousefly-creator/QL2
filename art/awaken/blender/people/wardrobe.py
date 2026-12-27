# Clothes and hats that belong to one trade or people: cut from a plain shirt,
# then buttoned, trimmed and worn over what is already there.
from gear import *
from mathutils import noise as mnoise

# Printed, woven and embroidered cloth ------------------------------------
def tile(name, draw, size=256):
    os.makedirs('tex',exist_ok=True); path = os.path.abspath(f'tex/{name}.png'); im = Image.new('RGB',(size*4,size*4)); draw(ImageDraw.Draw(im),size*4); im.resize((size,size),Image.LANCZOS).save(path); return path
def rgb(c): return tuple(int(255*(12.92*v if v <= .0031308 else 1.055*v**(1/2.4)-.055)) for v in c)
def printed(path, size=1., box=True, rough=.8, bump=.25, fold=.4, dirt=.15, weave=30):
    """Cloth with a repeating picture, laid on from all sides or along a band."""
    m = Mat('printed'); t = m.node('ShaderNodeTexImage'); t.image = bpy.data.images.load(path,check_existing=True); mp = m.node('ShaderNodeMapping')
    if box: c = m.node('ShaderNodeTexCoord'); m.link(c,'Object',mp,'Vector'); t.projection = 'BOX'; t.projection_blend = .15
    else: c = m.node('ShaderNodeUVMap'); c.uv_map = 'uv'; m.link(c,'UV',mp,'Vector')
    s = size if isinstance(size,tuple) else (size,)*3; mp.inputs['Scale'].default_value = tuple(1/x for x in s); m.link(mp,'Vector',t,'Vector')
    big = m.noise(.55,7,.65); r = m.ramp(.35,.75); m.link(big,'Fac',r,'Fac'); k = 1-dirt; src = m.mix('MULTIPLY',(t,'Color'),(k,k*.95,k*.88),(r,'Color')); m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color'])
    b = m.bump((m.noise(weave*1.7,3),'Fac'),bump,.03); w = m.node('ShaderNodeRGBToBW'); m.link(t,'Color',w,'Color'); b = m.bump((w,'Val'),bump*.6,.02,b)
    if fold: f = m.noise(.9,3,.5); f.inputs['Distortion'].default_value = 1.2; b = m.bump((f,'Fac'),fold,.35,b)
    m.link(b,'Normal',m.p,'Normal'); m.set(Roughness=rough,Specular_IOR_Level=.25,Sheen_Weight=.15); return m.m
def medallion(ground, line):
    """Round longevity signs on silk, every other row shifted."""
    def draw(d,S):
        d.rectangle((0,0,S,S),fill=rgb(ground)); w = S//70
        for cx,cy in ((.25,.25),(.75,.75),(1.25,.25),(-.25,.75)):
            x,y = cx*S,cy*S; R = S*.17; box = lambda k:(x-R*k,y-R*k,x+R*k,y+R*k); d.ellipse(box(1),outline=rgb(line),width=w*2); d.ellipse(box(.82),outline=rgb(line),width=w)
            for q in (-.44,-.22,0,.22,.44): h = .5*math.sqrt(1-q*q*2); d.line((x-R*h,y+R*q,x+R*h,y+R*q),fill=rgb(line),width=w*2)
            d.line((x,y-R*.6,x,y+R*.6),fill=rgb(line),width=w*2)
    return tile('gam',draw,512)
def brocade(name, ground, colors):
    """A woven border: diamonds between stripes. Runs along x."""
    def draw(d,S):
        a,b,c = (rgb(x) for x in colors); d.rectangle((0,0,S,S),fill=rgb(ground))
        for y,h,k in ((.0,.05,a),(.07,.03,b),(.90,.03,b),(.95,.05,a)): d.rectangle((0,y*S,S,(y+h)*S),fill=k)
        for i in range(4):
            x = (i+.5)*S/4; y = S*.5
            for r,k in ((.33,a),(.25,rgb(ground)),(.19,b),(.10,c)): d.polygon([(x,y-r*S),(x+r*S*.38,y),(x,y+r*S),(x-r*S*.38,y)],fill=k)
            for q in (.16,.84): d.polygon([(x-S/8-S*.05,q*S),(x-S/8,(q-.05)*S),(x-S/8+S*.05,q*S),(x-S/8,(q+.05)*S)],fill=c)
    return tile(name,draw,256)
def camo(name, colors, cell=32, seed=5):
    """Square dots, as the newer armies print them."""
    def draw(d,S):
        g = np.random.default_rng(seed); n = 64; q = S/n; f = np.zeros((n,n))
        for k,w in ((4,1.),(8,.7),(16,.45),(32,.3)): c = g.normal(0,1,(k,k)); f += w*np.kron(c,np.ones((n//k,n//k)))
        for _ in range(2): f = (f+np.roll(f,1,0)+np.roll(f,1,1)+np.roll(f,-1,1))/4+g.normal(0,.05,f.shape)
        cut = np.quantile(f,np.linspace(0,1,len(colors)+1)[1:-1])
        for i in range(n):
            for j in range(n): d.rectangle((i*q,j*q,(i+1)*q,(j+1)*q),fill=rgb(colors[int((f[i,j] > cut).sum())]))
    return tile(name,draw,512)

def upright(h, n):
    """A frame on the cloth: z out of it, y as near to up as it goes."""
    z = Vector(n).normalized(); x = Vector((0,1,0)).cross(z).normalized(); y = z.cross(x); return Matrix(((x.x,y.x,z.x,h[0]),(x.y,y.y,z.y,h[1]),(x.z,y.z,z.z,h[2]),(0,0,0,1)))
# Where things are ----------------------------------------------------------
def chest(P, x, dy, back=False):
    """The point of the body at x beside and dy above the pit of the neck."""
    s = -1 if back else 1; h,_,i,_ = P.bvh.ray_cast(Vector((x,P.neck[1]+dy,P.neck[2]+8*s)),Vector((0,0,-s)),20)
    if h is None: h,_,i,_ = P.bvh.find_nearest(Vector((x,P.neck[1]+dy,P.neck[2])))
    return outside(P,h,i)
def outside(P, h, i):
    """From a point on the unposed skin to the cloth above it, posed."""
    f = P.f[i]; w = 1/np.maximum(np.linalg.norm(P.p[f]-np.array(h),axis=1),1e-5)**2; w /= w.sum(); q = P.q[f]; n = np.cross(q[2]-q[0],q[3]-q[1]); n /= np.linalg.norm(n); x = (q*w[:,None]).sum(0); g = P.pbvh.ray_cast(Vector(x+n*.7),Vector(-n),.9)[0]; return np.array(g) if g else x
def crest(P, x, dz=0.):
    """The point on top of the shoulder."""
    o = Vector((x,P.neck[1]+1.2,P.neck[2]+dz)); h,_,i,_ = P.bvh.ray_cast(o,Vector((0,-1,0)),3)
    if h is None: h,_,i,_ = P.bvh.find_nearest(o-Vector((0,1.5,0)))  # behind a narrow shoulder
    return outside(P,h,i)
def dense(v, f, n=2):
    o = mesh('tmp',v,f); m = o.modifiers.new('s','SUBSURF'); m.levels = n; bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); c = np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',c); c = c.reshape(-1,3).astype(float)
    F = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear(); bpy.data.objects.remove(o,do_unlink=True); return np.stack([c[:,0],c[:,2],-c[:,1]],1),np.array(F)
def normals(v, f):
    n = np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]]); N = np.zeros_like(v)
    for k in range(4): np.add.at(N,f[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
def dress(P, v, f):
    """From now on things lie on this instead of on the skin."""
    a,b = getattr(P,'worn',(P.q,[list(x) for x in P.f if not P.hide[x].any()])); P.worn = (np.concatenate([a,v]),b+[[int(i)+len(a) for i in x] for x in f]); P.pbvh = BVHTree.FromPolygons(P.worn[0].tolist(),P.worn[1])

def shirt(P, mat, kind=None, puff=.05, fold=.07, keep=None, seed=0):
    """A plain shirt with a round neck, loose enough to fall in folds."""
    kind = kind or ('male_casualsuit06' if P.who['sex'] == 'male' else 'female_casualsuit02'); meta,a = pack(f'proxies/outfit_{kind}.pack'); r,v = fit(P.p,meta,a),fit(P.q,meta,a); f,_ = polygons(a)
    if keep: f = [x for x in f if keep(r[x]-np.array([0,P.neck[1],P.neck[2]])).all()]
    (R,F),(V,_) = dense(r,f),dense(v,f); y = P.neck[1]-R[:,1]; s = np.clip((y+.1)/1.3,0,1); arm = P.p[P.b.meta['joints']['upperarm01.L____head']].mean(0); d = np.zeros(len(R))
    for i,q in enumerate(R):
        n1 = mnoise.noise(Vector((q[0]*1.5+seed,q[1]*.38,q[2]*1.5))); n2 = mnoise.noise(Vector((q[0]*2.6-seed,q[1]*.8+q[0]*.6,q[2]*2.2+9))); t = 0
        for k in (-1,1):
            c = np.array([arm[0]*.86*k,arm[1]-.75]); e = q[:2]-c; l = math.hypot(*e); t += math.sin(math.atan2(e[1],e[0]*k)*8+n2*5)*math.exp(-l/.9)*min(1,l/.25)
        d[i] = (abs(n1)*2.4-.5)*s[i]+(abs(n2)*1.6-.35)*(.35+.5*s[i])+t*.55
    V = V+normals(V,F)*(puff+fold*d)[:,None]; o = mesh('shirt',V,F,mat=mat); shell(o,.035,-1); dele = a.get('deleteVerts')
    if dele is not None and len(dele): P.hide[dele] = True
    dress(P,V,F)
    # the edge round the neck
    e = np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),axis=1); u,c = np.unique(e,axis=0,return_counts=True); nb = {}
    for i,j in u[c == 1]: nb.setdefault(i,[]).append(j); nb.setdefault(j,[]).append(i)
    loops = []; seen = set()
    for i in nb:
        if i in seen: continue
        l = [i]; seen.add(i)
        while True:
            q = [x for x in nb[l[-1]] if x not in seen]
            if not q: break
            l.append(q[0]); seen.add(q[0])
        loops.append(l)
    l = max(loops,key=lambda l:R[l][:,1].mean()); P.hem = V[l]; P.hemrest = R[l]; return o
def band(P, pts, width, mat, off=.05, thick=.05, n=90, rows=13, pleat=0., pleats=3, snap=True, taper=None, name='band', uv=1., seed=0, closed=False, wear=False):
    """Cloth laid over the clothes along a path: a sash, a scarf, a trim."""
    from scipy.interpolate import CubicSpline
    Q = np.array(pts,float); s = np.linspace(0,1,len(Q)); c = CubicSpline(s,Q,bc_type='periodic' if closed else 'not-a-knot')(np.linspace(0,1,n)) if len(Q) > 3 else np.stack([np.interp(np.linspace(0,1,n),s,Q[:,k]) for k in range(3)],1); near = lambda x: P.pbvh.find_nearest(Vector(x)); N = []
    for i,x in enumerate(c):
        h,nr,_,_ = near(x); N.append(np.array(nr)); c[i] = np.array(h) if snap else x
    N = np.array(N)
    for _ in range(5): N[1:-1] = (N[:-2]+2*N[1:-1]+N[2:])/4; c[1:-1] = (c[:-2]+2*c[1:-1]+c[2:])/4
    N /= np.linalg.norm(N,axis=1)[:,None]; T = np.gradient(c,axis=0); T /= np.linalg.norm(T,axis=1)[:,None]; S = np.cross(N,T); S /= np.linalg.norm(S,axis=1)[:,None]; L = np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]); V = np.zeros((rows,n,3)); g = np.random.default_rng(seed); ph = g.uniform(0,6.3,3)
    for r in range(rows):
        k = r/(rows-1)-.5
        for i in range(n):
            w = width*(taper(i/(n-1)) if taper else 1); x = c[i]+S[i]*w*k
            if snap: h,nr,_,_ = near(x); x = np.array(h)*.75+x*.25 if (Vector(x)-h).length < .35 else x; x = x+(np.array(nr)*.4+N[i]*.6)*0
            V[r,i] = x+N[i]*(off+pleat*(math.sin(k*pleats*2*math.pi+ph[0]+.8*math.sin(L[i]*1.1+ph[1]))+.5*math.sin(k*pleats*4.4*math.pi+ph[2]+L[i]*.7)))
    for _ in range(3): V[:,1:-1] = (V[:,:-2]+2*V[:,1:-1]+V[:,2:])/4
    if snap:  # never below what it lies on
        for r in range(rows):
            for i in range(n):
                h,nr,_,_ = near(V[r,i]); q = (Vector(V[r,i])-h).dot(nr)
                if q < off*.6: V[r,i] = V[r,i]+np.array(nr)*(off*.6-q)
    f = [[r*n+i,r*n+i+1,(r+1)*n+i+1,(r+1)*n+i] for r in range(rows-1) for i in range(n-1)]; U = np.array([[L[i]*uv,r/(rows-1)*(width*uv if uv != 1 else 1)] for r in range(rows) for i in range(n)]); o = mesh(name,V.reshape(-1,3),f,U,[np.array(x) for x in f],mat); shell(o,thick,1); refine(o,1)
    if wear: dress(P,(V+N[None]*thick*.8).reshape(-1,3),f)
    return o
def wearing(P, kind):
    """A bought garment, so that badges sit on it."""
    meta,a = pack(f'proxies/outfit_{kind}.pack'); dress(P,fit(P.q,meta,a),polygons(a)[0])
def tube(P, pts, rad, mat, flat=1., closed=False, n=80, m=14, bone=None, name='tube', up=None, round_=True):
    """A cord or a padded roll through a few points."""
    from scipy.interpolate import CubicSpline
    Q = np.array(pts,float); Q = np.vstack([Q,Q[:1]]) if closed else Q; s = np.linspace(0,1,len(Q)); c = CubicSpline(s,Q,bc_type='periodic' if closed else 'not-a-knot')(np.linspace(0,1,n)) if len(Q) > 3 else np.stack([np.interp(np.linspace(0,1,n),s,Q[:,k]) for k in range(3)],1)
    T = np.gradient(c,axis=0); T /= np.linalg.norm(T,axis=1)[:,None]; mid = c.mean(0) if up is None else None; U = (c-mid) if up is None else np.tile(np.array(up,float),(n,1)); U -= T*(U*T).sum(1)[:,None]; U /= np.maximum(np.linalg.norm(U,axis=1),1e-6)[:,None]; S = np.cross(T,U); V = []
    for i in range(n):
        k = 1 if closed or not round_ else math.sqrt(max(.02,1-max(0,(abs(i/(n-1)-.5)*2-.93)/.07)**2))
        for q in range(m): a = 2*math.pi*q/m; V.append(c[i]+(S[i]*math.cos(a)+U[i]*math.sin(a)*flat)*rad*k)
    f = [[i*m+q,i*m+(q+1)%m,(i+1)*m+(q+1)%m,(i+1)*m+q] for i in range(n-1) for q in range(m)]+[list(range(m))[::-1],[(n-1)*m+q for q in range(m)]]
    o = mesh(name,P.carry(V,bone) if bone else V,f,mat=mat); refine(o,1); return o
def button(P, at, mat, size=.13, high=.05):
    h,n,_,_ = P.pbvh.find_nearest(Vector(at)); M = upright(h+n*high,n); solid('button','cyl',(0,0,0),(size,size,.05),mat,(0,0,0),M,.015); solid('eyelet','cyl',(0,0,.022),(size*.55,size*.55,.03),mat,(0,0,0),M,.01)
def knot(P, at, along, mat, size=.09, high=.07):
    """A button tied from cloth, with its loop."""
    h,n,_,_ = P.pbvh.find_nearest(Vector(at)); h = np.array(h); n = np.array(n); a = np.array(along,float); a -= n*(a@n); a /= np.linalg.norm(a); solid('knot','ball',h+n*high,(size,size,size),mat)
    for k in (-1,1): tube(P,[h+n*(high*.7),h+n*(high*.75)+a*k*size*1.1,h+n*(high*.6)+a*k*size*2.1],size*.24,mat,n=20,m=8,up=n)
def placket(P, pts, mat, width=.3, buttons=None, each=None, off=.02, thick=.035, kind=button, size=.13, along=None):
    """The buttoned edge down the front."""
    band(P,pts,width,mat,off,thick,rows=5)
    if buttons:
        from scipy.interpolate import interp1d
        Q = np.array(pts,float); L = np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]); f = interp1d(L/L[-1],Q,axis=0)
        for t in each:
            if kind is button: button(P,f(t),buttons,size,off+thick+.02)
            else: knot(P,f(t),along,buttons,size,off+thick+.04)
def neckband(P, mat, width=.17, off=.03, thick=.05): 
    l = P.hem[::max(1,len(P.hem)//48)]; band(P,np.vstack([l,l[:1]]),width,mat,off,thick,rows=5,n=140,snap=False,closed=True)
def pocket(P, x, dy, w, h, mat, knob=None, flap=.34, off=.03):
    """A patch pocket on the chest, its flap buttoned down."""
    def patch(y0,y1,o,th,point=0.):
        n,m = 13,11; V = []
        for i in range(m):
            for j in range(n):
                u = j/(n-1)-.5; t = i/(m-1); y = y0+(y1-y0)*t-point*t*(1-abs(u)*2); a,nr,_,_ = P.pbvh.find_nearest(Vector(chest(P,x+u*w,dy+y))); V.append(np.array(a+nr*o))
        f = [[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(m-1) for j in range(n-1)]; o = mesh('pocket',V,f,mat=mat); shell(o,th,1); refine(o,1)
    patch(0,-h,off,.05); patch(.03,-h*flap,off+.06,.05,.09)
    if knob: button(P,chest(P,x,dy-h*flap-.0),knob,.12,off+.14)
def turndown(P, mat, open=5, stand=.34, fall=.5, point=.2, add=.05, low=-.24, spread=.35):
    """A collar that stands up and folds over."""
    y = P.neck[1]+.12+low; A_ = np.linspace(open,360-open,120); r = []
    for a in A_: d = Vector((math.sin(math.radians(a)),0,math.cos(math.radians(a)))); o = Vector((0,y+.3,P.neck[2]+.18)); h = P.bvh.ray_cast(o+d*3,-d,6)[0]; r.append(min(.82,(h-o).length)+add if h else .75)
    r = np.array(r); r = np.convolve(np.pad(r,6,'edge'),np.ones(13)/13,'valid'); f = np.cos(np.radians(A_)); s = np.sin(np.radians(A_)); front = np.clip(1-np.minimum(A_,360-A_)/42,0,1); rows = []
    for out,h in ((.06,-.3),(.05,-.1),(.03,.15),(.02,stand-.08),(.05,stand),(.11,stand-.02),(.17,stand-.14),(.24,stand-fall*.6),(.31,stand-fall)):
        k = max(0,(stand-h)/fall) if out > .1 else 0; dip = -.30*np.clip(f,0,1)-point*front*k; rr = r+out+spread*.32*front*k; rows.append(np.stack([s*rr+np.sign(s)*spread*.3*front*k,y+h+dip,P.neck[2]+.18+f*rr+.13*np.clip(f,0,1)],1))
    n = len(A_); F = [[i*n+k,i*n+k+1,(i+1)*n+k+1,(i+1)*n+k] for i in range(len(rows)-1) for k in range(n-1)]; o = mesh('collar',P.carry(np.concatenate(rows),'neck01'),F,mat=mat); shell(o,.05,1); refine(o,1); return o
def standing(P, mat, high=.5, open=1.5, add=.06, low=-.2, trim=None, inner=None, rnd=.12, box=None):
    """A collar that only stands, its corners rounded; a lining may show above."""
    y = P.neck[1]+.2+low; A_ = np.linspace(open,360-open,120); r = []
    for a in A_: d = Vector((math.sin(math.radians(a)),0,math.cos(math.radians(a)))); o = Vector((0,y+.25,P.neck[2]+.18)); h = P.bvh.ray_cast(o+d*3,-d,6)[0]; r.append(min(.8,(h-o).length)+add if h else .7)
    r = np.array(r); r = np.convolve(np.pad(r,6,'edge'),np.ones(13)/13,'valid'); f = np.cos(np.radians(A_)); s = np.sin(np.radians(A_)); near = np.minimum(A_,360-A_); H = [-.45,-.25,-.02,.18,high-.08,high]
    def ring(o,lift): return [np.stack([s*(r+o+.12*(1-i/5)-.1*(i < 1)),y+min(h,high)+lift*(i > 3)-.24*np.clip(f,0,1)-(rnd*np.clip(1-near/11,0,1)**2 if h > .1 else 0),P.neck[2]+.18+f*(r+o+.12*(1-i/5)-.14*(i < 1))+.1*(1-i/5)],1) for i,h in enumerate(H)]
    def make(rows,m,th): n = len(A_); F = [[i*n+k,i*n+k+1,(i+1)*n+k+1,(i+1)*n+k] for i in range(len(rows)-1) for k in range(n-1)]; U = np.array([[math.radians(A_[k])*.9,min(1,max(0,(H[i]+.05)/(high+.05)))] for i in range(len(rows)) for k in range(n)]); o = mesh('collar',P.carry(np.concatenate(rows),'neck01'),F,U,[np.array(x) for x in F],m); shell(o,th,1); refine(o,1)
    R = ring(0,0); make(R,mat,.06)
    if inner: make(ring(-.05,.1),inner,.03)
    if trim: tube(P,R[-1][::3]+np.array((0,.02,0)),.035,trim,n=140,m=8,bone='neck01',up=(0,1,0))
    return R

def tinge(name, add):
    """Lifts the darks of a garment towards a colour; the whites stay white."""
    m = bpy.data.materials[name]; t = m.node_tree; p = [x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'][0]; src = p.inputs['Base Color'].links[0].from_socket; n = t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = 'ADD'; n.clamp_result = True; n.inputs[0].default_value = 1; t.links.new(src,n.inputs[6]); n.inputs[7].default_value = (*add,1); t.links.new(n.outputs[2],p.inputs['Base Color'])
def twotone(name, dark, light, tie):
    """The naval cut of the double-breasted suit: cloth, shirt and tie each in one colour."""
    m = bpy.data.materials[name]; n = [x for x in m.node_tree.nodes if x.type == 'TEX_IMAGE' and '_normal' not in x.image.name][0]; im = Image.open(bpy.path.abspath(n.image.filepath)).convert('L').resize((1024,1024),Image.LANCZOS); hi = np.asarray(im) > 150
    a = np.zeros((1024,1024,3),np.uint8); a[:] = rgb(dark); a[hi] = rgb(light); a[186:314,484:580] = rgb(tie); path = os.path.abspath('tex/naval.png'); os.makedirs('tex',exist_ok=True); Image.fromarray(a).save(path); n.image = bpy.data.images.load(path,check_existing=True)
def veil(P, mat, brow=.5, off=.17, low=-.35, n=110, m=44, seed=2):
    """A headscarf: tight over the crown, hanging loose from the ears down."""
    e = P.eye[1]; top = P.top+off*.8; H = np.concatenate([e+.75+(top-e-.75)*np.sin(np.linspace(1,0,16)*math.pi/2),np.linspace(e+.7,P.neck[1]+low,m)]); az = np.linspace(0,360,97); prev = None; rows = []; g = np.random.default_rng(seed).uniform(0,6.3,4)
    for h in H:
        k = np.clip((h-e-.75)/(top-e-.75),0,1); base = P.ring(min(h,P.top-.12),96); r = (base+off)*(1 if h < e+.75 else 1) if h < P.top-.3 else (P.ring(P.top-.3,96)+off)*math.sqrt(max(0,1-((h-P.top+.3)/(top-P.top+.3))**2))
        if prev is not None and h < e+.1: r = np.maximum(r,prev*.985)
        prev = r; d = np.clip((e+.2-h)/2.4,0,1); o = float(np.interp(h,[e-1.6,e-.6,e+.1,e+brow-.12,e+brow-.02,e+brow],[84,72,60,40,18,0])); q = np.linspace(o,360-o,n); a = np.radians(q); R = np.interp(q,az,np.append(r,r[0])); R = R+d*(.05*np.sin(a*7+g[0]+h*.8)+.03*np.sin(a*13+g[1]-h*.5))+.02*np.sin(h*5+a*2+g[2])*(h < e+.4); rows.append(np.stack([np.sin(a)*R,np.full(n,h)+.03*np.sin(a*3+g[3])*d,P.mid[2]+np.cos(a)*R],1))
    f = [[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(len(H)-1) for j in range(n-1)]; o = mesh('veil',P.carry(np.concatenate(rows)),f,mat=mat); shell(o,.05,1); refine(o,1); return o
# What the skin tells --------------------------------------------------------
def hairline(P, front=.80, temple=.30, low=-.12):
    """Hair combed back starts lower than the cards do: colour the skin from there up."""
    a = np.abs(P.az(P.p)); y = P.p[:,1]-P.eye[1]; line = np.interp(a,[0,30,50,60,70,80,104],[front,front-.03,front-.16,temple+.06,temple-.06,.12,.12]); on = P.used&(P.wh > .3)&(~P.ears|(y > .1))
    P.scalp = np.maximum(P.scalp,np.where(on&(a < 104),np.clip((y-line+.06)/.06,0,1),0))
def lipstick(P, im, color, much=.7):
    m = Image.new('L',im.size); d = ImageDraw.Draw(m); on = (P.lips[P.f].sum(1) >= 2)&(np.abs(P.p[P.f][:,:,1].mean(1)-P.mouth[1]) < .3)
    for t in P.t[on]: d.polygon([(P.uv[i][0]*im.width,(1-P.uv[i][1])*im.height) for i in t],fill=int(255*much))
    m = m.filter(ImageFilter.GaussianBlur(5)); im.paste(Image.new('RGB',im.size,color),(0,0),m)
def blush(P, im, color, much=.35, at=(.62,-.45), size=150):
    m = Image.new('L',im.size); d = ImageDraw.Draw(m)
    for s in (-1,1): u,v = uvof(P,P.eye+np.array((at[0]*s,at[1],.8))); x,y = u*im.width,(1-v)*im.height; d.ellipse((x-size,y-size*.7,x+size,y+size*.7),fill=int(255*much))
    im.paste(Image.new('RGB',im.size,color),(0,0),m.filter(ImageFilter.GaussianBlur(size*.5)))
def freckles(P, im, n=170, color=(150,86,58), seed=3, much=170):
    g = np.random.default_rng(seed); m = Image.new('L',im.size); d = ImageDraw.Draw(m)
    for _ in range(n): x = g.normal(0,.48); u,v = uvof(P,P.eye+np.array((x,-.38+g.normal(0,.16)-.05*abs(x),.9))); a,b = u*im.width,(1-v)*im.height; r = g.uniform(1.6,4.2); d.ellipse((a-r,b-r,a+r,b+r),fill=int(g.uniform(.4,1)*much))
    im.paste(Image.new('RGB',im.size,color),(0,0),m.filter(ImageFilter.GaussianBlur(1.1)))
def mole(P, im, x, y, r=6): u,v = uvof(P,P.eye+np.array((x,y,.9))); a,b = u*im.width,(1-v)*im.height; m = Image.new('L',im.size); ImageDraw.Draw(m).ellipse((a-r,b-r,a+r,b+r),fill=235); im.paste(Image.new('RGB',im.size,(48,28,24)),(0,0),m.filter(ImageFilter.GaussianBlur(1.3)))
def many(*p):
    def go(P, im): [q(P,im) for q in p]
    return go
# Hats ------------------------------------------------------------------------
def helm(P, name, mat, edge, crown=.3, add=.2, swell=0., base=None, thick=.08, n=120, m=16, power=2.3, lean=0., rim=None):
    """A hard shell: how far down it comes may differ all the way round."""
    y0 = P.eye[1]+.62 if base is None else base; r = P.ring(y0,n,.06); a = 2*math.pi*np.arange(n)/n; top = P.top+crown; E = np.array([edge(((math.degrees(x)+180)%360)-180) for x in a])+P.eye[1]; rows = []
    for i in range(m+1):
        t = i/m; h = E+(top-E)*math.sin(t*math.pi/2)**1.0 if i < m else np.full(n,top); k = np.clip((h-y0)/(top-y0),0,1); R = (r+add+swell*np.sin(np.clip(k,0,1)*math.pi)*.5)*np.power(np.maximum(0,1-k**power),1/power); R = np.where(h < y0,r+add-.05*np.clip(y0-h,0,2)**1.3,R); R = np.maximum(R,.02); rows.append(np.stack([np.sin(a)*R,h,P.mid[2]+np.cos(a)*R+lean*k],1))
    f = [[i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k] for i in range(m) for k in range(n)]; o = mesh(name,P.carry(np.concatenate(rows)),f,mat=mat); shell(o,thick,1); refine(o,1)
    if rim: tube(P,rows[0][::3],.055,rim,closed=True,n=160,m=8,bone='head')
    return lambda az,t: np.stack([np.interp(t*m,np.arange(m+1),[q[int(round((az%360)/360*n))%n][c] for q in rows]) for c in range(3)])
def coi(P, mat, strap):
    """The sun helmet of the people's soldiers: round crown, brim sloping all the way."""
    y = P.eye[1]+.62; H = P.top-y+.2; dome = [(max(0,1-(t*.998)**3)**(1/2.2),.2*(1-t**3),.06+H*t) for t in np.sin(np.linspace(0,1,15)*math.pi/2)]
    long = lambda v,a,k: v+np.stack([0*a,-.05*np.cos(2*a)*(1-k)*0,0*a],1)
    P.lathe('coi',y,[(1,.12,-.03),(1,.40,-.13),(1,.66,-.27),(1,.70,-.30),(1,.69,-.265),(1,.45,-.10),(1,.26,.02)]+dome[1:],mat,tilt=.13,thick=.04,n=120)
    P.lathe('coiband',y,[(1,.27,.0),(1,.285,.04),(1,.27,.16),(1,.22,.17)],strap,tilt=.13,thick=.03,n=120); solid('vent','cyl',(0,y+H+.07,P.mid[2]),(.17,.17,.06),mat,(90,0,0),P.w['head'],.03)
def beret(P, mat, band, side=1, badge=None, flop=.42):
    """Pulled flat over one ear, the badge above the other eye."""
    y = P.eye[1]+.64; H = P.top-y
    def fn(v,a,k): t = np.sin(a)*side; d = np.clip(t+.15,0,1); return v+np.stack([side*(.26*k*d+.05*k),-flop*k*d**1.3*(1-.25*k),-.06*k+0*a],1)
    P.lathe('beret',y,[(1,.09,.03),(1.02,.16,.14),(1.04,.24,.32),(1.0,.27,.5),(.9,.22,H*.8),(.66,.15,H+.05),(.35,.08,H+.12),(.01,0,H+.13)],mat,tilt=.12,thick=.05,fn=fn); P.lathe('beretband',y,[(1,.07,-.09),(1,.11,-.07),(1,.11,.05),(1,.07,.07)],band,tilt=.12,thick=.03)
    if badge: r = P.ring(y,96,.12); a = math.radians(-26*side); R = np.interp((-26*side)%360,np.arange(97)*3.75,np.append(r,r[0]))+.25; badge((math.sin(a)*R-.02*side,y+.28,P.mid[2]+math.cos(a)*R),-26*side)
def turban(P, mat, y=None, layers=6, rise=.058, wide=.042, tilt=.1, peak=.16, first=.08, tall=.16):
    """Long cloth folded flat and wound in steps, crossing above the forehead."""
    y = P.eye[1]+.6 if y is None else y
    for i in range(layers):
        o = first+wide*i; h = rise*i; s = 1 if i%2 else -1
        def fn(v,a,k,i=i,s=s): d = np.abs((a+math.pi)%(2*math.pi)-math.pi); return v+np.stack([0*a,peak*np.exp(-d/.42)*(i/layers)+.012*np.sin(3*a+i*1.7),0*a],1)
        P.lathe('fold%d' % i,y,[(1,o-.04,h-.06),(1,o+.025,h-.055),(1,o+.05,h),(1,o+.045,h+tall*.6),(1,o+.02,h+tall),(1,o-.03,h+tall+.005)],mat,tilt=tilt,fn=fn,thick=.022)
def halo(P, mats, layers=10, y=None, tilt=.36, wide=.043, first=.1, rise=.034):
    """The wide turban of the court: coil outside coil, fanning up above the brow."""
    y = P.eye[1]+.62 if y is None else y
    for i in range(layers):
        o = first+wide*i; lift = lambda v,a,k,i=i: v+np.stack([0*a,rise*i*(.45+.55*np.cos(a)),0*a],1)
        P.lathe('vanh%d' % i,y,[(1,o-.05,-.05),(1,o+.02,-.06),(1,o+.05,-.02),(1,o+.05,.09),(1,o+.03,.13),(1,o-.04,.13)],mats(i),tilt=tilt,thick=.02,fn=lift)
def oak(P, y, gold, reach=.55, drop=.32, tilt=.1, add=.11, wide=46, rows=(.55,), n=13):
    """Gold leaves embroidered along a peak."""
    r = P.ring(y,96,tilt); W = math.radians(62)
    for k in rows:
        for q in range(n):
            a = math.radians(-wide+2*wide*q/(n-1)); base = np.interp(math.degrees(a)%360,np.arange(97)*3.75,np.append(r,r[0]))*1.03+add; out = reach*k*math.cos(a/W*math.pi/2)**.55; R = base+out; s = 1 if q > (n-1)/2 else -1
            for e in (-1,1): c = (math.sin(a)*R*(1-.08*k)+.02*e,y+tilt*math.cos(a)-drop*k*k-(1-math.cos(a))*.1*k+.045,P.mid[2]+math.cos(a)*R+.05*e); solid('leaf','ball',c,(.16,.03,.075),gold,(10,math.degrees(a)+38*e*s,0),P.w['head'])
def emblem(P, at, mat, core, size=.2):
    """The League's sign: a ring round a rising light."""
    h,n,_,_ = P.pbvh.find_nearest(Vector(at)); M = upright(h+n*.09,n); solid('ring','ring',(0,0,0),(size,size,.09),mat,(0,0,0),M)
    for a in (0,60,120): solid('ray','box',(0,0,.0),(size*.8,.028,.03),core,(0,0,a),M,.008)
def cross(P, at, ground, white, size=.36):
    """First aid: a white cross, as the red one belongs to the Red Cross."""
    h,n,_,_ = P.pbvh.find_nearest(Vector(at)); M = upright(h+n*.1,n); solid('patch','box',(0,0,0),(size,size,.05),ground,(0,0,0),M,.02)
    for i,s in enumerate(((.66,.2),(.2,.66))): solid('cross','box',(0,0,.028+.003*i),(size*s[0],size*s[1],.02),white,(0,0,0),M,.004)
def ribbons(P, x, dy, colors, w=.2, h=.09, cols=3):
    c0 = chest(P,x,dy); a,n,_,_ = P.pbvh.find_nearest(Vector(c0)); M = upright(a+n*.09,n); rows = -(-len(colors)//cols); solid('back','box',(0,0,-.04),(cols*(w+.015),rows*(h+.015),.08),cloth(colors[0][0],weave=40,dirt=.02,bump=.1),(0,0,0),M,.01)
    for i,c in enumerate(colors): q,r = i%cols,i//cols; at = ((q-(cols-1)/2)*(w+.015),((rows-1)/2-r)*(h+.015)); solid('bar','box',(*at,.02),(w,h,.04),cloth(c[0],weave=40,dirt=.02,bump=.1),(0,0,0),M,.008); solid('stripe','box',(*at,.03),(w*.3,h*.98,.03),cloth(c[1],weave=40,dirt=.02,bump=.1),(0,0,0),M,.004)
