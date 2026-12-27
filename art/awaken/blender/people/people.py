"""Portraits of the people in the story.

Faces, skins, hair and some clothes come from the MakeHuman data in the CC0
npm package ara3d-data (assets/LICENSE.txt); uniforms and gear are made here.
See cast.py for how to run it.
"""
import bpy, bmesh, gzip, json, math, os, struct, sys
import numpy as np
from mathutils import Matrix, Vector

DATA = ''
TYPES = {'Float32Array':'<f4','Uint32Array':'<u4','Uint16Array':'<u2','Uint8Array':'u1','Int16Array':'<i2','Int8Array':'i1'}
def pack(name):
    d = gzip.decompress(open(os.path.join(DATA,name),'rb').read())
    n = struct.unpack('<I',d[4:8])[0]; head = json.loads(d[8:8+n])
    return head['meta'], {a['name']:np.frombuffer(d,TYPES[a['type']],a['length'],8+n+a['offset']) for a in head['arrays']}

class Base:
    def __init__(self):
        self.meta, self.a = pack('base.pack')
        self.rest = self.a['positions'].reshape(-1,3).astype(float)
        self.targets = {}
        for f in ('targets.pack','web/targets/expression-units.pack'):
            meta, t = pack(f)
            for name,(start,count,unit) in meta['targets'].items(): self.targets[name] = (t,start,count,unit)
    def target(self, name):
        t,s,n,unit = self.targets[name]
        i = np.cumsum(t['idx'][s:s+n].astype(np.int64))
        d = np.stack([(t[k+'lo'][s:s+n].astype(np.uint16)|(t[k+'hi'][s:s+n].astype(np.uint16)<<8)).astype(np.int16) for k in 'xyz'],1).astype(float)
        return i, np.cumsum(d,0)*unit


def shape(b, who):
    """The body of a person: sex, age, origin and build, then single features."""
    p = b.rest.copy()
    def add(name, w):
        if abs(w) > 1e-4: i,d = b.target(name); p[i] += d*w
    sex, age = who['sex'], who.get('age',30)
    old = min(1,max(0,(age-25)/65)); ages = {'young':1-old,'old':old}
    race = who['race']; muscle, weight = who.get('muscle',.5), who.get('weight',.5)
    def split(v, low, mid, high): return {low:max(0,1-2*v),mid:1-abs(2*v-1),high:max(0,2*v-1)}
    for a,wa in ages.items():
        for r,wr in race.items(): add(f'macrodetails/{r}-{sex}-{a}',wa*wr)
        for m,wm in split(muscle,'minmuscle','averagemuscle','maxmuscle').items():
            for f,wf in split(weight,'minweight','averageweight','maxweight').items():
                if wa*wm*wf: add(f'macrodetails/universal-{sex}-{a}-{m}-{f}',wa*wm*wf)
    for name,w in who.get('face',{}).items():
        sides = [name.replace('*','l'),name.replace('*','r')] if '*' in name else [name]
        for n in sides: add(n,w)
    for name,w in who.get('mood',{}).items():
        for n in ([name.replace('*','left'),name.replace('*','right')] if '*' in name else [name]):
            for r,wr in race.items(): add(f'expression/units/{r}/{n}',w*wr)
    return p

def pose(b, p, turns):
    """Bends the bones, each about its own head, and carries the skin along."""
    joints, bones = b.meta['joints'], b.meta['bones']
    at = {n:p[joints[n]].mean(0) for n in joints}; world = {}
    by = {x['name']:x for x in bones}
    def place(bone):
        n = bone['name']
        if n in world: return world[n]
        up = place(by[bone['parent']]) if bone.get('parent') in by else Matrix(); t = turns.get(n)
        if t:
            o = Matrix.Translation(Vector(at[bone['head']])); r = Matrix()
            for axis,deg in t: r = Matrix.Rotation(math.radians(deg),4,axis) @ r
            up = up @ o @ r @ o.inverted()
        world[n] = up; return up
    for bone in bones: place(bone)
    ms = np.array([np.array(world[x['name']]) for x in bones])
    n = len(p); off = b.a['wOff'].astype(int); m = np.zeros((n,4,4))
    owner = np.repeat(np.arange(n),np.diff(off))
    np.add.at(m,owner,ms[b.a['wBone']]*b.a['wVal'][:,None,None])
    total = m[:,3,3].copy(); m[total < 1e-6] = np.eye(4); m /= np.maximum(m[:,3,3],1e-6)[:,None,None]
    q = np.concatenate([p,np.ones((n,1))],1)
    return np.einsum('nij,nj->ni',m,q)[:,:3], {k:(np.array(world[x['name']]) @ np.append(at[x[e]],1))[:3] for x in bones for k,e in ((x['name'],'head'),(x['name']+'.end','tail'))}, world

def fit(p, meta, a):
    """A thing worn on the body: every corner hangs on three points of it."""
    r, w, o = a['refs'].reshape(-1,3), a['weights'].reshape(-1,3), a['offsets'].reshape(-1,3).astype(float)
    s = [abs(p[x[0]][k]-p[x[1]][k])/x[2] if x else 1 for k,x in enumerate(meta['scale'])] if meta.get('scale') else [1,1,1]
    return np.einsum('nk,nkj->nj',w,p[r]) + o*np.array(s)

flip = lambda v: np.stack([v[:,0],-v[:,2],v[:,1]],1)
def mesh(name, verts, faces, uvs=None, loops=None, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(flip(np.asarray(verts,float)).tolist(),[],[list(map(int,f)) for f in faces])
    if uvs is not None:
        layer = me.uv_layers.new(name='uv'); layer.data.foreach_set('uv',np.asarray(uvs)[np.concatenate(loops)].astype(np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    ob = bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    if mat: me.materials.append(mat)
    return ob
def polygons(a):
    v, u, sizes = a['faceVerts'].astype(int), a['faceUVs'].astype(int), a.get('faceSizes')
    if sizes is None or len(v) == 4*len(sizes): return [f if f[3] != f[0] and f[3] != f[2] else f[:3] for f in v.reshape(-1,4)], [t if f[3] != f[0] and f[3] != f[2] else t[:3] for f,t in zip(v.reshape(-1,4),u.reshape(-1,4))]
    o = np.concatenate([[0],np.cumsum(sizes)]); return [v[o[i]:o[i+1]] for i in range(len(sizes))], [u[o[i]:o[i+1]] for i in range(len(sizes))]
def refine(ob, n=2):
    m = ob.modifiers.new('fine','SUBSURF'); m.levels = 0; m.render_levels = n; return m
def shell(ob, thick, offset=1):
    m = ob.modifiers.new('thick','SOLIDIFY'); m.thickness = thick; m.offset = offset; return m

# Materials ----------------------------------------------------------------
class Mat:
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.t.nodes.clear()
        self.out = self.node('ShaderNodeOutputMaterial'); self.p = self.node('ShaderNodeBsdfPrincipled'); self.link(self.p,'BSDF',self.out,'Surface')
    def node(self, kind, **set):
        n = self.t.nodes.new(kind)
        for k,v in set.items():
            if hasattr(n,k): setattr(n,k,v)
        return n
    def link(self, a, out, b, into): self.t.links.new(a.outputs[out],b.inputs[into])
    def set(self, **v):
        for k,x in v.items(): self.p.inputs[k.replace('_',' ')].default_value = (*x,1) if isinstance(x,tuple) and len(x) == 3 and k not in ('Subsurface_Radius',) else x
        return self
    def image(self, file, space='sRGB'):
        n = self.node('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(DATA,'textures',file),check_existing=True); n.image.colorspace_settings.name = space; return n
    def noise(self, scale, detail=4, rough=.55, coord='Object'):
        c = self.node('ShaderNodeTexCoord'); n = self.node('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        self.link(c,coord,n,'Vector'); return n
    def ramp(self, a, b, lo=(0,0,0), hi=(1,1,1)):
        r = self.node('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = a,b; e[0].color, e[1].color = (*lo,1),(*hi,1); return r
    def mix(self, kind, a, b, f):
        n = self.node('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = kind; n.clamp_result = True
        for k,x in ((6,a),(7,b)):
            if isinstance(x,tuple) and not hasattr(x[0],'outputs'): n.inputs[k].default_value = (*x,1)
            else: self.t.links.new(x[0].outputs[x[1]],n.inputs[k])
        if isinstance(f,tuple): self.t.links.new(f[0].outputs[f[1]],n.inputs[0])
        else: n.inputs[0].default_value = f
        return (n,2)
    def bump(self, src, strength, dist, onto=None):
        n = self.node('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist
        self.t.links.new(src[0].outputs[src[1]],n.inputs['Height'])
        if onto: self.t.links.new(onto.outputs['Normal'],n.inputs['Normal'])
        return n

def skin(who):
    m = Mat('skin'); tex = m.image('skin_'+who['skin']+'.jpg'); src = (tex,'Color')
    tone = who.get('tone')
    if tone: src = m.mix('MULTIPLY',src,tone,1.0)
    if who.get('grime'):
        g = m.noise(.9,6,.62); r = m.ramp(.46,.72); m.link(g,'Fac',r,'Fac')
        src = m.mix('MULTIPLY',src,(.46,.36,.29),(r,'Color')) if who['grime'] >= 1 else m.mix('MULTIPLY',src,(1-.54*who['grime'],1-.64*who['grime'],1-.71*who['grime']),(r,'Color'))
    m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color'])
    bw = m.node('ShaderNodeRGBToBW'); m.link(tex,'Color',bw,'Color')
    fine = m.noise(38,3,.6); pores = m.node('ShaderNodeTexVoronoi'); pores.inputs['Scale'].default_value = 26; c = m.node('ShaderNodeTexCoord'); m.link(c,'Object',pores,'Vector')
    b1 = m.bump((bw,'Val'),who.get('relief',.35),.05); b2 = m.bump((pores,'Distance'),.09,.02,b1); b3 = m.bump((fine,'Fac'),.1,.02,b2)
    m.link(b3,'Normal',m.p,'Normal')
    gloss = m.noise(2.4,3); r = m.ramp(.3,.75,(.40,)*3,(.58,)*3); m.link(gloss,'Fac',r,'Fac'); m.link(r,'Color',m.p,'Roughness')
    m.set(Subsurface_Weight=.22,Subsurface_Radius=(1,.36,.2),Subsurface_Scale=.09,Specular_IOR_Level=.42)
    return m.m

def card(name, file, tint=None, rough=.55, gain=1.0, thin=1.0, flat=False):
    """Hair, brows and lashes painted on cards with holes."""
    m = Mat(name); tex = m.image(file); src = (tex,'Color')
    if tint:
        bw = m.node('ShaderNodeRGBToBW'); m.link(tex,'Color',bw,'Color'); k = m.node('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = gain; m.link(bw,'Val',k,0)
        r = m.node('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position,e[1].position = 0,1
        e[0].color = (*[c*.12 for c in tint],1); e[1].color = (*[min(1,c*1.75) for c in tint],1); mid = e.new(.45); mid.color = (*tint,1)
        if flat: e[0].color = (*[c*.72 for c in tint],1); e[-1].color = (*[min(1,c*1.2) for c in tint],1)
        m.link(k,'Value',r,'Fac'); src = (r,'Color')
    m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color']); 
    if thin < 1: q = m.node('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = thin; m.link(tex,'Alpha',q,0); m.link(q,'Value',m.p,'Alpha')
    else: m.link(tex,'Alpha',m.p,'Alpha')
    m.set(Roughness=rough,Specular_IOR_Level=.4)
    try: m.set(Anisotropic=.6)
    except KeyError: pass
    return m.m

def cloth(color, second=None, scale=.35, weave=30, rough=.86, dirt=.35, bump=.25, fold=.0):
    m = Mat('cloth'); src = None
    if second:  # blotches of a printed pattern
        base = color
        for i,(c,cut) in enumerate(second):
            n = m.noise(scale*(1+.35*i),2.2,.5); n.inputs['Distortion'].default_value = .5; mv = m.node('ShaderNodeVectorMath'); mv.inputs[1].default_value = (i*7.3,i*3.1,i*5.7); m.t.links.new(n.inputs['Vector'].links[0].from_socket,mv.inputs[0]); m.link(mv,'Vector',n,'Vector')
            r = m.ramp(cut,cut+.018); m.link(n,'Fac',r,'Fac'); src = m.mix('MIX',src or base,c,(r,'Color'))
    big = m.noise(.55,7,.65); r = m.ramp(.35,.75); m.link(big,'Fac',r,'Fac')
    k = 1-dirt; src = m.mix('MULTIPLY',src or color,(k,k*.95,k*.88),(r,'Color'))
    m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color'])
    c = m.node('ShaderNodeTexCoord'); w = m.node('ShaderNodeTexWave'); w.inputs['Scale'].default_value = weave; w.inputs['Distortion'].default_value = 1.5; w.inputs['Detail Scale'].default_value = 3; m.link(c,'Object',w,'Vector')
    n = m.noise(weave*1.7,3); b = m.bump((w,'Fac'),bump*.5,.03); b = m.bump((n,'Fac'),bump,.03,b)
    if fold: f = m.noise(.9,3,.5); f.inputs['Distortion'].default_value = 1.2; b = m.bump((f,'Fac'),fold,.35,b)
    m.link(b,'Normal',m.p,'Normal'); m.set(Roughness=rough,Specular_IOR_Level=.25,Sheen_Weight=.12)
    return m.m

def plate(color, rough=.42, metal=.0, wear=.3, edge=(.62,.6,.57), scratch=.12, coat=0.):
    m = Mat('plate'); g = m.node('ShaderNodeNewGeometry'); r = m.ramp(.53,.6); m.link(g,'Pointiness',r,'Fac')
    n = m.noise(1.1,8,.7); rr = m.ramp(.42,.7); m.link(n,'Fac',rr,'Fac'); src = m.mix('MULTIPLY',color,(1-wear*.8,)*3,(rr,'Color'))
    n2 = m.noise(5,6,.7); r2 = m.ramp(.45,.6); m.link(n2,'Fac',r2,'Fac'); mask = m.mix('MULTIPLY',(r,'Color'),(r2,'Color'),1.0); amt = m.mix('MULTIPLY',mask,(min(1,wear*2),)*3,1.0)
    src = m.mix('MIX',src,edge,amt); m.t.links.new(src[0].outputs[src[1]],m.p.inputs['Base Color'])
    b = m.bump((m.noise(22,5,.7),'Fac'),scratch,.03); m.link(b,'Normal',m.p,'Normal')
    m.set(Roughness=rough,Metallic=metal,Specular_IOR_Level=.5,Coat_Weight=coat); return m.m
def glow(color, power): m = Mat('glow'); m.set(Base_Color=color,Emission_Color=color,Emission_Strength=power,Roughness=.4); return m.m
def leather(color, rough=.5):
    m = Mat('leather'); v = m.node('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 16; c = m.node('ShaderNodeTexCoord'); m.link(c,'Object',v,'Vector')
    n = m.noise(1.3,6,.6); r = m.ramp(.35,.75); m.link(n,'Fac',r,'Fac'); s = m.mix('MULTIPLY',color,(.55,.5,.45),(r,'Color')); m.t.links.new(s[0].outputs[s[1]],m.p.inputs['Base Color'])
    m.link(m.bump((v,'Distance'),.22,.03),'Normal',m.p,'Normal'); m.set(Roughness=rough,Specular_IOR_Level=.45); return m.m
