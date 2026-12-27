# Things people wear. Everything is made round the unposed head or body and
# carried along by the bone it sits on.
from studio import *
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(7)

def rang(a=(.40,.03,.025), b=(.62,.57,.5), step=.17, dirt=.3, bump=.35, fold=.5):
    """The checked scarf of the villages: two bands of thread crossing."""
    m = Mat('rang'); uv = m.node('ShaderNodeUVMap'); uv.uv_map = 'uv'; sp = m.node('ShaderNodeSeparateXYZ'); m.link(uv,'UV',sp,'Vector'); half = []
    for ax in 'XY':
        d = m.node('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = step; m.link(sp,ax,d,0); f = m.node('ShaderNodeMath'); f.operation = 'FRACT'; m.link(d,'Value',f,0)
        g = m.node('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .5; m.link(f,'Value',g,0); half.append(g)
    add = m.node('ShaderNodeMath'); add.operation = 'ADD'; m.link(half[0],'Value',add,0); m.link(half[1],'Value',add,1); k = m.node('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .5; m.link(add,'Value',k,0)
    r = m.node('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = (*b,1); e[1].color = (*[c*.55 for c in a],1); mid = e.new(.5); mid.color = (*[(x*.8+y*.2) for x,y in zip(a,b)],1); m.link(k,'Value',r,'Fac')
    big = m.noise(.55,7,.65); q = m.ramp(.35,.75); m.link(big,'Fac',q,'Fac'); t = 1-dirt; src = m.mix('MULTIPLY',(r,'Color'),(t,t*.95,t*.88),(q,'Color')); m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color'])
    n = m.noise(46,3); x = m.bump((n,'Fac'),bump,.03); f = m.noise(.9,3,.5); f.inputs['Distortion'].default_value = 1.2; x = m.bump((f,'Fac'),fold,.35,x); m.link(x,'Normal',m.p,'Normal'); m.set(Roughness=.88,Specular_IOR_Level=.2,Sheen_Weight=.12); return m.m
def straw(color=(.60,.47,.27)):
    m = Mat('straw'); c = m.node('ShaderNodeUVMap'); c.uv_map = 'uv'; w = m.node('ShaderNodeTexWave'); w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 2.6; m.link(c,'UV',w,'Vector'); v = m.node('ShaderNodeTexWave'); v.bands_direction = 'X'; v.inputs['Scale'].default_value = 7; v.inputs['Distortion'].default_value = 2; m.link(c,'UV',v,'Vector')
    r = m.ramp(.0,.25,[x*.55 for x in color],color); m.link(w,'Fac',r,'Fac'); q = m.ramp(.2,.9,(.78,.74,.68),(1,1,1)); m.link(v,'Fac',q,'Fac'); s = m.mix('MULTIPLY',(r,'Color'),(q,'Color'),1.0); m.t.links.new(s[0].outputs[s[1]],m.p.inputs['Base Color'])
    b = m.bump((v,'Fac'),.3,.04); b = m.bump((w,'Fac'),.6,.05,b); m.link(b,'Normal',m.p,'Normal'); m.set(Roughness=.62,Specular_IOR_Level=.35); return m.m

class Person:
    def __init__(self, b, who):
        self.b, self.who = b, who
        self.p = shape(b,who); k = who.get('turn',1); t = who.get('pose',{})
        nod, tilt = who.get('nod',0), who.get('tilt',0); body = who.get('body',12)
        arm = who.get('arm',50); yaw = who.get('turned',10)-body; gaze = who.get('gaze',-.5)*who.get('turned',10)  # the face stays close to the front, the shoulders turn more
        turns = {'spine05':[('Y',k*body)],'neck01':[('Y',k*yaw*.25),('X',nod*.4)],'neck02':[('Y',k*yaw*.2)],'head':[('Y',k*yaw*.55),('X',nod*.6),('Z',k*tilt)],'eye.L':[('Y',k*gaze)],'eye.R':[('Y',k*gaze)],
                 'clavicle.L':[('Z',-3)],'clavicle.R':[('Z',3)],'upperarm01.L':[('Z',-arm)],'upperarm01.R':[('Z',arm)],'lowerarm01.L':[('Z',-8)],'lowerarm01.R':[('Z',8)],**t}
        self.q, self.j, self.w = pose(b,self.p,turns)
        self.f = b.a['faceVerts'].reshape(-1,4).astype(int); self.t = b.a['faceUVs'].reshape(-1,4).astype(int); self.uv = b.a['uvs'].reshape(-1,2)
        self.hide = np.zeros(len(self.p),bool); self.scalp = np.zeros(len(self.p)); self.tint = (0,0,0); self.paint = None
        J = lambda n: self.p[b.meta['joints'][n]].mean(0)
        self.eye = (J('eye.L____head')+J('eye.R____head'))/2; self.neck = J('neck01____head'); self.skull = J('head____head')
        par = {x['name']:x.get('parent') for x in b.meta['bones']}; under = lambda n: n == 'head' or (n in par and par[n] is not None and under(par[n])); bone = [i for i,x in enumerate(b.meta['bones']) if under(x['name'])]; off = b.a['wOff'].astype(int); own = np.repeat(np.arange(len(self.p)),np.diff(off))
        self.wh = np.zeros(len(self.p)); on = np.isin(b.a['wBone'],bone); np.add.at(self.wh,own[on],b.a['wVal'][on])
        used = np.zeros(len(self.p),bool); used[self.f.ravel()] = True; self.used = used
        head = used & (self.p[:,1] > self.skull[1]); self.top = self.p[head][:,1].max(); self.mid = np.array([0,0,(self.p[head][:,2].min()+self.p[head][:,2].max())/2-.12])
        self.bvh = BVHTree.FromPolygons(self.p.tolist(),[f.tolist() for f in self.f]); self.pbvh = BVHTree.FromPolygons(self.q.tolist(),[f.tolist() for f in self.f])
        tri = self.p[self.f]; n = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); self.n = np.zeros_like(self.p)
        for k2 in range(4): np.add.at(self.n,self.f[:,k2],n)
        self.n /= np.maximum(np.linalg.norm(self.n,axis=1),1e-9)[:,None]
        def mark(names): 
            m = np.zeros(len(self.p),bool)
            for x in names:
                i,d = b.target(x); m[i[np.linalg.norm(d,axis=1) > .35*np.linalg.norm(d,axis=1).max()]] = True
            return m
        self.lips = mark(['mouth/mouth-upperlip-volume-incr','mouth/mouth-lowerlip-volume-incr']); self.mouth = self.p[self.lips].mean(0)
        self.ears = mark(['ears/l-ear-scale-incr','ears/r-ear-scale-incr'])
    # bending: where a point of the unposed body ends up
    def carry(self, v, bone='head'):
        m = np.array(self.w[bone]); v = np.asarray(v,float); return v@m[:3,:3].T+m[:3,3]
    def az(self, v): return np.degrees(np.arctan2(v[:,0],v[:,2]-self.mid[2]))
    def ring(self, y, n=96, tilt=0.):
        """The outline of the skull at a height: radius by angle, ears left out."""
        r = []
        for i in range(n):
            a = 2*math.pi*i/n; d = Vector((math.sin(a),0,math.cos(a))); o = Vector((0,y+tilt*math.cos(a),self.mid[2]))
            hit = self.bvh.ray_cast(o+d*4,-d,8)[0]; r.append((hit-o).length if hit else .75)
        r = np.array(r); s = np.degrees(2*math.pi*np.arange(n)/n); s = np.minimum(s,360-s)
        ear = (s > 72)&(s < 118); r[ear] = np.interp(s[ear],[72,118],[r[np.argmin(abs(s-70))],r[np.argmin(abs(s-120))]])
        for _ in range(4): r = (np.roll(r,1)+2*r+np.roll(r,-1))/4
        return r
    def lathe(self, name, y, prof, mat, tilt=0., n=96, lean=(0,0), bone='head', arc=None, fine=1, thick=.05, fn=None, close=False):
        r = self.ring(y,n,tilt); a = 2*math.pi*np.arange(n)/n; rows = []; hi = max(h for _,_,h in prof) or 1
        for m,add,h in prof:
            k = max(0,h)/hi; rr = r*m+add; v = np.stack([np.sin(a)*rr+lean[0]*k,np.full(n,y+h)+tilt*np.cos(a),self.mid[2]+np.cos(a)*rr+lean[1]*k],1)
            rows.append(fn(v,a,k) if fn else v)
        v = np.concatenate(rows); R = len(prof); faces = []
        for i in range(R-1):
            for k in range(n):
                k2 = (k+1)%n
                if arc and not arc(math.degrees(a[k])): continue
                faces.append([i*n+k,i*n+k2,(i+1)*n+k2,(i+1)*n+k])
        if close: faces.append([(R-1)*n+k for k in range(n)])
        uv = np.array([[k/n*5.6,h] for _,_,h in prof for k in range(n+1)]); at = lambda i,k: i*(n+1)+k
        lp = [np.array([at(i,k),at(i,k+1),at(i+1,k+1),at(i+1,k)]) for i in range(R-1) for k in range(n) if not arc or arc(math.degrees(a[k]))]+([np.array([at(R-1,k) for k in range(n)])] if close else [])
        o = mesh(name,self.carry(v,bone),faces,uv,lp,mat)
        if thick: shell(o,thick,0)
        refine(o,fine); return o
    def visor(self, y, mat, reach=.85, wide=62, drop=.28, tilt=0., rad=1.03, add=.04, thick=.05, n=40, m=10, curl=.0):
        r = self.ring(y,96,tilt); rows = []
        for i in range(m+1):
            k = i/m
            for q in range(n+1):
                a = math.radians(-wide+2*wide*q/n); base = np.interp(math.degrees(a)%360,np.arange(97)*3.75,np.append(r,r[0]))*rad+add
                out = reach*k*(math.cos(a/math.radians(wide)*math.pi/2)**.55 if abs(q-n/2) < n/2 else 0); rr = base+out
                rows.append((math.sin(a)*rr*(1-.08*k),y+tilt*math.cos(a)-drop*k*k-(1-math.cos(a))*.1*k-curl*k*math.sin(a)**2,self.mid[2]+math.cos(a)*rr))
        f = [[i*(n+1)+q,i*(n+1)+q+1,(i+1)*(n+1)+q+1,(i+1)*(n+1)+q] for i in range(m) for q in range(n)]
        o = mesh('visor',self.carry(rows),f,mat=mat); shell(o,thick,0); refine(o,1); return o
    def drape(self, name, mask, off, mat, smooth=20, thick=.05, posed=True, push=None, keep=.0, fine=2, wave=None, crop=None):
        """Cloth over a part of the body, pulled tight across the hollows."""
        ok = mask[self.f].all(1); f = self.f[ok]; used = np.unique(f); m = -np.ones(len(self.p),int); m[used] = np.arange(len(used)); f = m[f]
        src = self.q if posed else self.p
        tri = src[self.f]; nn = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); N = np.zeros_like(src)
        for k in range(4): np.add.at(N,self.f[:,k],nn)
        N /= np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
        o = off(self.p[used]) if callable(off) else np.full(len(used),off); v0 = src[used]+N[used]*o[:,None]; v = v0.copy()
        if push is not None: v = push(v,self.p[used])
        e = np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]]),axis=1),axis=0); e = e[e[:,0] != e[:,1]]
        deg = np.zeros(len(v)); np.add.at(deg,e[:,0],1); np.add.at(deg,e[:,1],1); bvh = self.pbvh if posed else self.bvh
        for it in range(smooth):
            s = np.zeros_like(v); np.add.at(s,e[:,0],v[e[:,1]]); np.add.at(s,e[:,1],v[e[:,0]]); v = v*.4+.6*s/np.maximum(deg,1)[:,None]
            if it%4 == 3 or it == smooth-1:
                for i,x in enumerate(v):  # never inside what it covers
                    h,nr,_,_ = bvh.find_nearest(Vector(x))
                    if h is not None and (Vector(x)-h).dot(nr) < o[i]*.45: v[i] = np.array(h+nr*float(o[i]*.45))
        if wave: v = wave(v,self.p[used])
        u0 = self.p[used]; ob = mesh(name,v,f,np.stack([np.radians(self.az(u0))*.95,u0[:,1]],1),[np.array(x) for x in f],mat)
        if thick: shell(ob,thick)
        refine(ob,fine); return ob
    def strap(self, name, pts, width, mat, thick=.05, off=.03, posed=False, bone=None, n=60, closed=False, snap=True, up=None):
        """A ribbon laid along the body through a few points."""
        P = np.array(pts,float); s = np.linspace(0,1,len(P)); from scipy.interpolate import CubicSpline
        c = CubicSpline(s,np.vstack([P[:-1],P[:1]]) if closed else P,bc_type='periodic' if closed else 'not-a-knot')(np.linspace(0,1,n)) if len(P) > 2 else np.linspace(P[0],P[1],n)
        bvh = self.pbvh if posed else self.bvh; nm = []; out = []
        for x in c:
            h,nr,_,_ = bvh.find_nearest(Vector(x)); 
            if not snap: out.append(x); nm.append(np.array((Vector(x)-Vector((0,x[1],self.mid[2]))).normalized() if up is None else Vector(up)))
            else: out.append(np.array(h+nr*off)); nm.append(np.array(nr))
        nm = np.array(nm); out = np.array(out)
        for _ in range(6): nm[1:-1] = (nm[:-2]+2*nm[1:-1]+nm[2:])/4; out[1:-1] = (out[:-2]+2*out[1:-1]+out[2:])/4
        tan = np.gradient(out,axis=0); tan /= np.linalg.norm(tan,axis=1)[:,None]; side = np.cross(nm,tan); side /= np.maximum(np.linalg.norm(side,axis=1),1e-9)[:,None]
        v = np.concatenate([out+side*width*k for k in (-.5,-.42,0,.42,.5)]); f = [[r*n+i,r*n+i+1,(r+1)*n+i+1,(r+1)*n+i] for r in range(4) for i in range(n-1)]
        ob = mesh(name,self.carry(v,bone) if bone else v,f,mat=mat); shell(ob,thick,1); refine(ob,1); return ob
    def coil(self, name, y, mat, turns=2, rad=.34, rise=.28, add=.22, bone='neck01', n=220, wob=.16, front=.25, seed=1, sag=.3):
        """A scarf wound round the neck."""
        y -= .42; g = np.random.default_rng(seed); ph = g.uniform(0,6.3,8); verts = []; M = 26; c0 = np.array([self.neck[0],y,(self.neck[2]+self.skull[2])/2])
        ringR = []
        for i in range(97):
            a = 2*math.pi*i/96; d = Vector((math.sin(a),0,math.cos(a))); o = Vector(c0+np.array([0,.25,0])); h = self.bvh.ray_cast(o+d*3,-d,6)[0]; ringR.append(min(.78,(h-o).length if h else .6))
        for i in range(n+1):
            t = i/n; a = t*turns*2*math.pi+.6; R = np.interp(math.degrees(a)%360,np.arange(97)*3.75,ringR)+add+.05*math.sin(3*a+ph[0]); f = max(0,math.cos(a))
            c = c0+np.array([math.sin(a)*R,rise*(t-.5)*turns-sag*f*f+.07*math.sin(2*a+ph[1]),math.cos(a)*R+front*f])
            e1 = np.array([math.sin(a),0,math.cos(a)]); e2 = np.array([0,1,0])
            for k in range(M):
                b = 2*math.pi*k/M; rr = rad*(1+wob*math.sin(3*b+ph[2]+a*1.7)+wob*.8*math.sin(5*b+ph[3]-a*2.3)+wob*.5*math.sin(9*b+a*3.1+ph[4])); verts.append(c+e1*math.cos(b)*rr*.62+e2*math.sin(b)*rr)
        f = [[i*M+k,i*M+(k+1)%M,(i+1)*M+(k+1)%M,(i+1)*M+k] for i in range(n) for k in range(M)]
        uv = np.array([[i/n*turns*5.4,k/M*rad*5] for i in range(n+1) for k in range(M+1)]); lp = [np.array([i*(M+1)+k,i*(M+1)+k+1,(i+1)*(M+1)+k+1,(i+1)*(M+1)+k]) for i in range(n) for k in range(M)]
        ob = mesh(name,self.carry(verts,bone),f,uv,lp,mat); refine(ob,1); return ob
    def strands(self, name, roots, normals, length, dirs, color, curl=.12, radius=.006, seg=7, melanin=None, droop=.5, clump=.5, rough=.35, gray=0.):
        n = len(roots); L = np.asarray(length)*rng.uniform(.65,1.1,n); d = dirs/np.linalg.norm(dirs,axis=1)[:,None]; pts = np.zeros((n,seg,3)); x = roots.copy(); wob = rng.normal(0,1,(n,3)); lean = rng.normal(0,curl,(n,3))
        # tufts pull their neighbours together
        k = max(1,n//14); c = rng.integers(0,n,k); from scipy.spatial import cKDTree; _,near = cKDTree(roots[c]).query(roots); lead = c[near]
        for s in range(seg):
            pts[:,s] = x; h = (s+1)/seg
            step = d+lean*h*2+np.array([0,-droop*h,0])+normals*(.25*(1-h)); step /= np.linalg.norm(step,axis=1)[:,None]; x = x+step*(L/seg)[:,None]
        for s in range(seg): h = s/(seg-1); pts[:,s] = pts[:,s]*(1-clump*h)+pts[lead,s]*clump*h
        cu = bpy.data.hair_curves.new(name); cu.add_curves([seg]*n); cu.attributes['position'].data.foreach_set('vector',flip(pts.reshape(-1,3)).astype(np.float32).ravel())
        rad = cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT'); rad.data.foreach_set('value',np.tile(radius*np.linspace(1,.25,seg),n).astype(np.float32))
        m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); h = t.nodes.new('ShaderNodeBsdfHairPrincipled')
        h.parametrization = 'COLOR'; info = t.nodes.new('ShaderNodeHairInfo'); r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = (*[v*.6 for v in color],1); e[1].color = (*[min(1,v*1.35+gray*.0) for v in color],1)
        if gray: g = e.new(1-gray); g.color = (*[min(1,v*1.35) for v in color],1); g2 = e.new(min(.999,1-gray+.01)); g2.color = (.62,.6,.57,1); e[-1].color = (.72,.7,.67,1)
        t.links.new(info.outputs['Random'],r.inputs['Fac']); t.links.new(r.outputs['Color'],h.inputs['Color']); h.inputs['Roughness'].default_value = rough; h.inputs['Radial Roughness'].default_value = .5; t.links.new(h.outputs[0],o.inputs['Surface'])
        cu.materials.append(m); ob = bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(ob); return ob
    def scatter(self, density, n):
        """Random points on the skin, more of them where density is higher."""
        w = density[self.f].mean(1); q = self.p[self.f]; area = np.linalg.norm(np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]),axis=1)*w; i = rng.choice(len(self.f),n,p=area/area.sum())
        u,v = rng.random(n),rng.random(n); W = np.stack([(1-u)*(1-v),u*(1-v),u*v,(1-u)*v],1)
        def at(a): return np.einsum('nk,nkj->nj',W,a[self.f[i]])
        N = at(self.n); return at(self.p),N/np.linalg.norm(N,axis=1)[:,None],np.einsum('nk,nk->n',W,density[self.f[i]])
    def beard(self, color, length=.3, n=9000, full=True, moustache=True, chin=1., gray=0., radius=.0055, curl=.14, droop=.7, clump=.55, cheek=0., stub=False, side=.55):
        p = self.p; a = np.abs(self.az(p)); m = self.mouth; ey = self.eye[1]; d = np.zeros(len(p)); y = p[:,1]
        jaw = np.interp(a,[0,18,30,52,72,84],[m[1]-.17,m[1]-.12,m[1]+.14+cheek,m[1]+.42+cheek,ey-.05,ey-.02]); low = np.interp(a,[0,30,60,84],[m[1]-1.02,m[1]-.92,m[1]-.42,m[1]+.05]); front = (p[:,2] > self.mid[2]-.02)&(self.wh > .3)
        if full: d[(y < jaw)&(y > low)&(a < 84)&front] = 1
        elif chin: d[(y < m[1]-.17)&(y > low)&(a < 17*chin)&front] = 1
        if moustache: d[(y > m[1]+.1)&(y < m[1]+.27)&(np.abs(p[:,0]) < .36)&front] = 1
        if moustache and full: d[(y > m[1]-.25)&(y < m[1]+.25)&(np.abs(p[:,0]) > .3)&(np.abs(p[:,0]) < .45)&front] = 1
        d[self.lips] = 0; d[self.ears] = 0
        r,N,w = self.scatter(d,n); down = np.array([0,-1.,0]); way = np.sign(r[:,0])[:,None]*np.array([1.,0,0])
        up = r[:,1] > m[1]+.08; dirs = N*(.9 if stub else .45)+down*(.25 if stub else .8)+np.where((up&(np.abs(r[:,0]) < .4))[:,None],way*side,0)
        L = length*(.35+.65*np.clip((m[1]+.4-r[:,1])/.9,0,1)) if not stub else np.full(n,length); L = np.where(up,np.minimum(L,length*.6 if not stub else length),L)
        hw = np.array(self.w['head']); jaww = hw; R = r@hw[:3,:3].T+hw[:3,3]; NN = N@hw[:3,:3].T; D = dirs@hw[:3,:3].T
        # the skin itself bends a little more under the jaw: start from there
        out = []
        for x in R: h,_,_,_ = self.pbvh.find_nearest(Vector(x)); out.append(h)
        return self.strands('beard',np.array(out),NN,L,D,color,curl,radius,6 if stub else 8,droop=0 if stub else droop,clump=0 if stub else clump,gray=gray)
    def fur(self, ob_v, ob_n, color, length, n, seed=3, **k):
        g = np.random.default_rng(seed); i = g.integers(0,len(ob_v),n); r = ob_v[i]+g.normal(0,.05,(n,3)); d = ob_n[i]+g.normal(0,.35,(n,3)); return self.strands('fur',r,ob_n[i],np.full(n,length),d,color,**k)

def body(P, paint=None):
    who = P.who; ok = (P.q[P.f][:,:,1] > P.j['spine03'][1]-1.2).all(1)&~P.hide[P.f].any(1); mat = skin(who)
    if paint:
        tex = [x for x in mat.node_tree.nodes if x.type == 'TEX_IMAGE'][0]; im = Image.open(os.path.join(DATA_(),'textures','skin_'+who['skin']+'.jpg')).convert('RGB'); im = im.resize((4096,4096),Image.LANCZOS); paint(P,im)
        path = os.path.abspath('out/skin-%s.png' % who['name']); im.save(path); tex.image = bpy.data.images.load(path)
    o = mesh('body',P.q,P.f[ok],P.uv,list(P.t[ok]),mat); a = o.data.attributes.new('scalp','FLOAT','POINT'); a.data.foreach_set('value',P.scalp.astype(np.float32)); refine(o,2)
    t = mat.node_tree; p = [x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'][0]; src = p.inputs['Base Color'].links[0].from_socket; n = t.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'scalp'; m = t.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; t.links.new(n.outputs['Fac'],m.inputs[0]); t.links.new(src,m.inputs[6]); m.inputs[7].default_value = (*[c*(.5+.6*min(1,max(P.tint)/.45)) for c in P.tint],1); t.links.new(m.outputs[2],p.inputs['Base Color']); return o
def DATA_(): import people; return people.DATA
def uvof(P, pt):
    """The place on the skin's picture for a point near the face."""
    h,_,i,_ = P.bvh.find_nearest(Vector(pt)); f = P.f[i]; w = 1/np.maximum(np.linalg.norm(P.p[f]-np.array(h),axis=1),1e-5)**2; w /= w.sum(); return (P.uv[P.t[i]]*w[:,None]).sum(0)
def scar(P, im, pts, width=7, color=(150,82,72), light=(214,160,146)):
    xy = [(u*im.width,(1-v)*im.height) for u,v in (uvof(P,p) for p in pts)]; m = Image.new('L',im.size); d = ImageDraw.Draw(m); d.line(xy,fill=215,width=width,joint='curve'); m = m.filter(ImageFilter.GaussianBlur(2.2)); im.paste(Image.new('RGB',im.size,color),(0,0),m)
    m = Image.new('L',im.size); d = ImageDraw.Draw(m); d.line([(x+width*.4,y-width*.3) for x,y in xy],fill=150,width=max(2,width//3)); m = m.filter(ImageFilter.GaussianBlur(1.2)); im.paste(Image.new('RGB',im.size,light),(0,0),m)
def eyes(P, kind='brown', shine=.1):
    m = Mat('eye'); tx = m.image(f'eyes_{kind}.png'); c = m.mix('MULTIPLY',(tx,'Color'),P.who.get('iristone',(1,1,1)),1.0); m.t.links.new(c[0].outputs[c[1]],m.p.inputs['Base Color']); m.link(tx,'Alpha',m.p,'Alpha'); m.set(Roughness=shine,Specular_IOR_Level=.6,Coat_Weight=.6,Coat_Roughness=.03); return worn(P.q,'proxies/eyes_high-poly.pack',m.m,'eyes',1)[0]
def brows(P, n, tint=(.05,.035,.03), gain=1.6):
    if isinstance(n,tuple): return [brows(P,k,tint,gain) for k in n]
    return worn(P.q,f'proxies/eyebrows_eyebrow{n:03}.pack',card('brow',f'eyebrows_eyebrow{n:03}.png',tint,gain=gain*3,flat=True),'brow',0)
def lashes(P, n=1): return worn(P.q,f'proxies/eyelashes_eyelashes{n:02}.pack',card('lash',f'eyelashes_eyelashes{n:02}.png',(.02,.015,.015),thin=P.who.get('thin',.45 if P.who['sex'] == 'male' else .9)),'lash',0)
def hair(P, kind, tint=None, gain=1.0, rough=.5, fine=1): 
    dye = f'hair_{kind}_dye.png'; own = f'hair_{kind}.png'; have = os.path.exists(os.path.join(DATA_(),'textures',dye)); return roots(P,worn(P.q,f'proxies/hair_{kind}.pack',card('hair',dye if have else own,tint,rough,gain if not have else 1.0),'hair',fine),tint)
def roots(P, made, tint):
    o,_,v = made; t = BVHTree.FromPolygons(v.tolist(),[list(p.vertices) for p in o.data.polygons]); tri = P.q[P.f]; nn = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); N = np.zeros_like(P.q)
    for k in range(4): np.add.at(N,P.f[:,k],nn)
    N /= np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
    for i in np.where(P.used&(P.wh > .3)&~P.ears&((P.p[:,1] > P.eye[1]+.3)|(P.p[:,2] < P.mid[2]+.1)))[0]:
        n = Vector(N[i]); h = t.ray_cast(Vector(P.q[i])-n*.12,n,.5)[0]
        if h: P.scalp[i] = 1
    raw = P.scalp.copy(); e = np.unique(np.sort(np.concatenate([P.f[:,[0,1]],P.f[:,[1,2]],P.f[:,[2,3]],P.f[:,[3,0]]]),axis=1),axis=0); deg = np.zeros(len(raw)); np.add.at(deg,e[:,0],1); np.add.at(deg,e[:,1],1)
    for _ in range(3): a = np.zeros(len(raw)); np.add.at(a,e[:,0],P.scalp[e[:,1]]); np.add.at(a,e[:,1],P.scalp[e[:,0]]); P.scalp = np.minimum(P.scalp,(P.scalp+a)/(deg+1))*.5+.5*(P.scalp+a)/(deg+1)
    P.scalp = np.clip(P.scalp*1.6-.6,0,1); P.tint = tint or (.05,.04,.035); P.q[P.scalp > 0] -= N[P.scalp > 0]*.06; return o
def cap(P, name, y, mat, puff=.16, lift=.14, tilt=.1, thick=.07, fn=None, flat=.0, lean=(0,0)):
    """A dome that sits on the skull: the band goes round it, the crown clears it."""
    H = P.top-y+lift; prof = [(1,.05,-.1),(1,.09,-.02)]
    for a in np.linspace(.12,1,9): prof.append((math.sqrt(max(0,1-(a*(1-flat))**2.6)) if a < 1 else .02,puff*(1-a**4) if a < 1 else 0,H*(a if flat == 0 else math.sin(a*math.pi/2)**.8)))
    return P.lathe(name,y,prof,mat,tilt=tilt,thick=thick,fn=fn,lean=lean)
def outfit(P, kind, color=None, rough=.85, normal=1., dirt=.3, grain=.25, pattern=None, dye=True, gain=1.6, metal=0., scale=.5):
    meta,a = pack(f'proxies/outfit_{kind}.pack'); m = Mat('outfit'); ext = 'png' if os.path.exists(os.path.join(DATA_(),f'textures/outfit_{kind}.png')) else 'jpg'
    if color:
        tx = m.image(f'outfit_{kind}_dye.{ext}'); k = m.node('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = 'MULTIPLY'; g = m.node('ShaderNodeBrightContrast'); m.link(tx,'Color',g,'Color'); g.inputs['Bright'].default_value = gain-1; src = color
        if pattern:
            for i,(c,cut) in enumerate(pattern):
                n = m.noise(scale*(1+.35*i),2.2,.5); n.inputs['Distortion'].default_value = .5; mv = m.node('ShaderNodeVectorMath'); mv.inputs[1].default_value = (i*7.3,i*3.1,i*5.7); m.t.links.new(n.inputs['Vector'].links[0].from_socket,mv.inputs[0]); m.link(mv,'Vector',n,'Vector')
                r = m.ramp(cut,cut+.018); m.link(n,'Fac',r,'Fac'); src = m.mix('MIX',src,c,(r,'Color'))
        src = m.mix('MULTIPLY',src,(g,'Color'),1.0)
    else: tx = m.image(f'outfit_{kind}.{ext}'); src = (tx,'Color')
    if dirt: n = m.noise(.6,7,.65); r = m.ramp(.4,.75); m.link(n,'Fac',r,'Fac'); src = m.mix('MULTIPLY',src,(1-dirt,1-dirt*1.05,1-dirt*1.12),(r,'Color'))
    m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color']); last = None
    f = f'outfit_{kind}_normal.jpg'
    if os.path.exists(os.path.join(DATA_(),'textures',f)): nm = m.node('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = normal; m.link(m.image(f,'Non-Color'),'Color',nm,'Color'); last = nm
    c = m.node('ShaderNodeTexCoord'); w = m.node('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 24; w.inputs['Distortion'].default_value = 1.2; m.link(c,'Object',w,'Vector'); b1 = m.bump((w,'Fac'),grain*.4,.03,last); b2 = m.bump((m.noise(44,3),'Fac'),grain,.03,b1); m.link(b2,'Normal',m.p,'Normal')
    m.set(Roughness=rough,Specular_IOR_Level=.3,Metallic=metal,Sheen_Weight=.1)
    o,dele,v = worn(P.q,f'proxies/outfit_{kind}.pack',m.m,'outfit',1)
    if dele is not None and len(dele): P.hide[dele] = True
    return o,v
def solid(name, kind, at, size, mat, rot=(0,0,0), carry=None, bevel=.03, seg=3):
    if kind == 'box': bpy.ops.mesh.primitive_cube_add(size=1)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.5,depth=1)
    elif kind == 'ball': bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.5)
    elif kind == 'ring': bpy.ops.mesh.primitive_torus_add(major_radius=.5,minor_radius=size[2],major_segments=48,minor_segments=12)
    o = bpy.context.object; o.name = name; s = size if kind != 'ring' else (size[0],size[1],1)
    # sizes and turns in body space: x across, y up, z forward
    B = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))); I = B.inverted()
    R = Matrix.Rotation(math.radians(rot[1]),4,'Y')@Matrix.Rotation(math.radians(rot[0]),4,'X')@Matrix.Rotation(math.radians(rot[2]),4,'Z')
    S = Matrix.Diagonal((s[0],s[1],s[2] if kind != 'ring' else s[0],1)); M = Matrix.Translation(Vector(at))@R@S
    if carry is not None: M = Matrix(np.array(carry).tolist())@M
    o.matrix_world = B@M@Matrix.Identity(4)
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    if kind == 'box' and bevel: bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4); m = o.modifiers.new('b','BEVEL'); m.width = bevel; m.segments = seg; o.modifiers.new('n','WEIGHTED_NORMAL')
    if kind == 'cyl': bpy.context.view_layer.update(); o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4); m = o.modifiers.new('b','BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def shoot(P, path, w=512, h=640, samples=96, side='kc', shift=0., power=1.):
    zoom, rise = P.who.get('zoom',1.28), P.who.get('rise',-.08)
    c = flip(P.j['head'][None])[0]; aim = Vector(c)+Vector((shift,0,-.12+rise)); cam = bpy.data.cameras.new('c'); cam.lens = 100; o = bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    o.location = aim+Vector((0,-14.6/zoom,.5)); o.rotation_euler = (aim-o.location).to_track_quat('-Z','Y').to_euler(); k = P.who.get('turn',1)
    warm = side == 'kc'; L = lambda x,y,z: aim+Vector((x*k,y,z))
    lamp(L(4.5,-6.5,4.2),aim,680*power,(1,.94,.87) if warm else (.98,.98,1),2.6)      # from the side the face looks to
    lamp(L(-4,-7,.8),aim,(300 if warm else 210)*power,(.66,.76,.95) if warm else (.70,.80,1),5)
    lamp(L(-4.5,5,3.5),aim,1000*power,(1,.36,.16) if warm else (.2,.5,1),2.2)     # rim, in the colour of the army
    lamp(L(4.8,5,2),aim,420*power,(1,.72,.45) if warm else (.75,.9,1),1.8)
    render(path,w,h,samples)
