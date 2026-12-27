# The people in the story, one function each. Needs bpy, numpy, scipy, Pillow.
#   python cast.py <ara3d-data/assets> 480 600 72 moc thao ...   -> out/<name>.png
#   python web.py out public/games/awaken/people               -> the pictures in the game
import sys, people
from gear import *
from wardrobe import *
A = {'asian':1}; C = {'caucasian':1}; F = {'african':1}
RED = (.30,.035,.025); RUST = (.24,.075,.04); OLIVE = (.13,.11,.055); BROWN = (.13,.075,.045); SAND = (.52,.38,.23); NAVY = (.02,.045,.11); WHITE = (.72,.76,.8); BLUE = (.03,.13,.42); STEEL = (.33,.37,.42); DARK = (.03,.033,.04)
def base(P, eye='brown', brow=1, tint=(.04,.03,.025), lash=1, paint=None, gain=1.6):
    w = P.who; P.paint = paint; eyes(P,w.get('iris',eye)); brows(P,w.get('brow',brow),w.get('browtint',tint),w.get('browgain',gain)); lashes(P,w.get('lash',lash))

def collar(P, mat, trim=None, high=.5, open=16, add=.1, low=-.08):
    y = P.neck[1]+.2+low; A_ = np.linspace(open,360-open,80); r = []
    for a in A_: d = Vector((math.sin(math.radians(a)),0,math.cos(math.radians(a)))); o = Vector((0,y+.25,P.neck[2]+.18)); h = P.bvh.ray_cast(o+d*3,-d,6)[0]; r.append(min(.8,(h-o).length)+add if h else .7)
    r = np.array(r); r = np.convolve(np.pad(r,3,'edge'),np.ones(7)/7,'valid'); rows = []
    H = [-.35,-.15,.1,.35,high-.05,high]
    for i,h in enumerate(H): f = np.cos(np.radians(A_)); rows.append(np.stack([np.sin(np.radians(A_))*(r+(.12 if open > 5 else -.16)*(i < 1)+.05*(1-i/5)),y+h-.22*np.clip(f,0,1)-.0*h,P.neck[2]+.18+f*(r+.05*(1-i/5)-(.2 if open <= 5 else 0)*(i < 1))+.1*(1-i/5)],1))
    n = len(A_); f = [[i*n+k,i*n+k+1,(i+1)*n+k+1,(i+1)*n+k] for i in range(len(H)-1) for k in range(n-1)]; o = mesh('collar',P.carry(np.concatenate(rows),'neck01'),f,mat=mat); shell(o,.09,1); refine(o,2)
    if trim: P.strap('edge',rows[-1][::4]+np.array((0,.03,0)),.07,trim,thick=.05,snap=False,bone='neck01',n=120)
def pin(P, x, mat, size=.24, ribbon=None):
    h,n,_,_ = P.pbvh.find_nearest(Vector(x)); h = np.array(h+n*.3); M = upright(h,n)
    if ribbon: solid('ribbon','box',(0,.2,0),(.2,.26,.05),ribbon,(0,0,0),M,.01)
    solid('pin','cyl',(0,-.05 if ribbon else 0,.03),(size,size,.06),mat,(0,0,0),M,.015); solid('pin2','cyl',(0,-.05 if ribbon else 0,.07),(size*.55,size*.55,.05),mat,(0,0,0),M,.012)
def epaulette(P, k, mat, trim, lift=.3):
    n = 'L' if k > 0 else 'R'; a = P.j['clavicle.'+n]; b = P.j['clavicle.'+n+'.end']; d = b-a; up = Vector((0,1,0))
    top = lambda t,z: (lambda h: h if h else Vector(a+d*t))(P.pbvh.ray_cast(Vector(a+d*t+np.array((0,1.1,z))),-up,4)[0])
    rows = []
    for t in np.linspace(.6,1.16,9): rows.append([np.array(top(t,z))+np.array((0,lift-.02*abs(z)*3,0)) for z in np.linspace(-.3,.3,5)])
    v = np.array(rows).reshape(-1,3); f = [[i*5+q,i*5+q+1,(i+1)*5+q+1,(i+1)*5+q] for i in range(8) for q in range(4)]
    o = mesh('ep',v,f,mat=mat); shell(o,.09,0); refine(o,2)
    for q in (0,4): P.strap('ep2',[r[q]+np.array((0,.06,0)) for r in rows],.07,trim,thick=.05,snap=False,up=(0,1,0))
    for i in (3,5,7): c = rows[i][2]+np.array((0,.09,0)); solid('star','cyl',c,(.2,.2,.05),trim,(90,0,0),None,.015)
def armour(P, main, second, light, open=20, chest=True, shoulders=True, neckring=True):
    """Plates that follow the body, each a little above the suit."""
    p = P.p; y = p[:,1]; j = P.b.meta['joints']; J = lambda n: p[j[n]].mean(0); sh = J('upperarm01.L____head'); x = np.abs(p[:,0]); nb = P.neck; suit = cloth((.035,.04,.05),weave=18,rough=.7,dirt=.1,bump=.4)
    trunk = P.used&(y < nb[1]+.75)&(y > nb[1]-5.2)&(P.wh < .5); P.drape('suit',trunk&(x < 6.4),.05,suit,smooth=3,thick=.03); front = p[:,2] > nb[2]-.1
    if chest:
        for k in (-1,1): P.drape('chest',P.used&(p[:,0]*k > .07)&(x < sh[0]*.93)&(y < nb[1]-.12-.12*x)&(y > nb[1]-2.1)&front,.24,main,smooth=6,thick=.12)
        P.drape('core',P.used&(x < .5)&(y < nb[1]-.5)&(y > nb[1]-1.9)&front,.33,second,smooth=5,thick=.08); P.drape('waist',P.used&(x < sh[0]*.85)&(y < nb[1]-2.2)&(y > nb[1]-3.6)&front,.18,second,smooth=6,thick=.1)
        P.drape('back',P.used&(x < sh[0]*.95)&(y < nb[1]+.15)&(y > nb[1]-2.6)&~front,.24,main,smooth=6,thick=.1)
    if shoulders:
        for k,n in ((1,'L'),(-1,'R')):
            c = P.j['upperarm01.'+n]; e = P.j['upperarm02.'+n]; ax = Vector(e-c).normalized(); M = Matrix.Translation(Vector(c))@Vector((ax.x*.35+.3*k,.94,ax.z*.2)).to_track_quat('Y','Z').to_matrix().to_4x4()
            for i,(s,h,m) in enumerate(((1.0,.62,main),(1.12,.28,second),(1.16,-.06,main))): dome(M,s*1.02,h,k,m,i)
            solid('lamp','box',(k*.55,.98,.62),(.42,.05,.06),light,(0,-20*k,-30*k),M,.01)
    if neckring:
        collar(P,main,None,.42,open+8,.2,-.2); 
def dome(M, r, h, k, mat, i):
    n,m = 36,9; v = []; f = []
    for a in range(m+1):
        t = a/m*math.radians(66)+math.radians(8 if i == 0 else 40); t = min(t,math.radians(96))
        for b in range(n): u = 2*math.pi*b/n; v.append(M@Vector((math.sin(t)*math.cos(u)*r*1.0,math.cos(t)*r*.82+h*.35,math.sin(t)*math.sin(u)*r*1.05)))
    f = [[a*n+b,a*n+(b+1)%n,(a+1)*n+(b+1)%n,(a+1)*n+b] for a in range(m) for b in range(n)]
    if i == 0: f.append(list(range(n))[::-1])
    o = mesh('dome',[tuple(x) for x in v],f,mat=mat); shell(o,.09,1); b = o.modifiers.new('b','BEVEL'); b.width = .03; b.segments = 2; b.limit_method = 'ANGLE'; refine(o,1)
def headset(P, shellm, light, visor=False):
    e = P.p[P.ears]
    for s in (-1,1): c = e[e[:,0]*s > 0].mean(0)+np.array((.12*s,.05,-.02)); solid('cup','cyl',c,(.56,.62,.2),shellm,(0,90,0),P.w['head'],.05); solid('lit','cyl',c+np.array((.1*s,0,0)),(.24,.24,.03),light,(0,90,0),P.w['head'],.01)
    a = e[e[:,0] > 0].mean(0); P.strap('boom',[a+np.array((.14,-.15,.12)),a+np.array((.08,-.72,.75)),P.mouth+np.array((.5,-.1,.3))],.05,shellm,thick=.05,snap=False,bone='head')
def lens(P, s, y, rim, tint=(.02,.05,.1), add=.22):
    r = P.ring(y,96,.12); a = math.radians(19*s); R = np.interp((19*s)%360,np.arange(97)*3.75,np.append(r,r[0]))+add; c = (math.sin(a)*R,y+.1,P.mid[2]+math.cos(a)*R); g = Mat('lens'); g.set(Base_Color=tint,Roughness=.06,Specular_IOR_Level=.9,Coat_Weight=1,Metallic=.3)
    solid('rim','cyl',c,(.5,.2,.44),rim,(80,19*s,0),P.w['head'],.05); solid('glass','ball',(math.sin(a)*(R+.05),y+.1,P.mid[2]+math.cos(a)*(R+.05)),(.4,.34,.2),g.m,(-10,19*s,0),P.w['head'])
def iris(P):
    w = plate((.75,.85,.95),rough=.3,wear=0,scratch=0); base(P,'lightblue',9,(.3,.5,.6),2); hair(P,'bob02',(.45,.65,.8),1.5); l = glow((.2,.7,1),7); armour(P,w,plate((.2,.45,.75),wear=0),l,shoulders=False)
LINE = [0,-.35,-.8,-1.4,-2.1,-2.9,-3.8,-4.8]
def baba(P, mat, knob, trim=None, seed=0, neck=.17, fold=.07, dys=(-.55,-1.35,-2.15,-2.95,-3.75)):
    """The southern blouse: round neck without a collar, buttons all the way down."""
    shirt(P,mat,seed=seed,fold=fold); neckband(P,trim or mat,neck,.035,.05); top = P.hem[np.argmin(np.abs(P.hemrest[:,0])+9*(P.hemrest[:,2] < P.neck[2]))]
    y0 = P.hemrest[np.argmin(np.abs(P.hemrest[:,0])+9*(P.hemrest[:,2] < P.neck[2]))][1]-P.neck[1]; ys = [y0-.02]+[y for y in LINE if y < y0-.25]; pts = [chest(P,0,y) for y in ys]; placket(P,pts,trim or mat,.27,None,off=.03,thick=.04)
    for d in dys:
        if d < y0-.12: button(P,chest(P,.0,d),knob,.125,.1)
def field(P, mat, knob, seed=0, pockets=-1.35, collar_=dict(), fold=.075, dark=None):
    """A field jacket: collar folded down, covered chest pockets."""
    shirt(P,mat,seed=seed,fold=fold); ys = [-.25,-.6,-1.1,-1.7,-2.4,-3.2,-4.1,-5]; placket(P,[chest(P,0,y) for y in ys],mat,.34,None,off=.03,thick=.05)
    for d in (-.5,-1.35,-2.2,-3.05,-3.9): button(P,chest(P,0,d),knob,.14,.11)
    if collar_ is not None: turndown(P,mat,**collar_)
    else: neckband(P,mat,.3,.03,.06)
    if pockets:
        for k in (-1,1): pocket(P,.98*k,pockets,.95,1.15,mat,knob)
def sling(P, k, mat, width=.34, lift=.09, low=-4.2, end=1.7, buckle=None):
    """A strap over one shoulder and across the chest."""
    s = 1.05*k; pts = [crest(P,s,-.55),crest(P,s,-.1),chest(P,s*.98,-.62),chest(P,s*.62,-1.35),chest(P,s*.05,-2.3),chest(P,-s*.6,-3.2),chest(P,-end*k,low)]; band(P,pts,width,mat,lift,.06,rows=5)
    if buckle: button(P,chest(P,s*.62,-1.35),buckle,.2,lift+.08)
def commander_kc(P):
    f = cloth((.15,.062,.035),weave=22,dirt=.35,bump=.35); field(P,f,leather((.05,.03,.02),.4),seed=3,collar_=None); base(P,'darkbrown',1,paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((-.62,.42,.9),(-.56,.28,.9),(-.5,.16,.9))],6))
    hair(P,'short01',(.02,.016,.014),1.3); P.beard((.03,.022,.018),.02,3600,stub=True,radius=.0018)
    coi(P,cloth((.115,.085,.04),weave=16,dirt=.4,bump=.4),leather((.10,.03,.02)))
    P.coil('scarf',P.neck[1]+.30,rang(),turns=1.7,rad=.27,add=.24,rise=.26,sag=.44,front=.36,seed=4); sling(P,-1,leather((.10,.05,.028)),.36,.12,buckle=plate((.5,.36,.14),rough=.3,metal=1))
def moc(P):
    baba(P,cloth((.125,.062,.032),weave=20,dirt=.4,bump=.45),leather((.04,.025,.018),.4),seed=1); base(P,'brown',5,(.62,.6,.56))
    P.beard((.72,.7,.66),1.05,9000,full=False,moustache=False,chin=1.5,curl=.1,droop=.6,clump=.7,radius=.0042); P.beard((.72,.7,.66),.42,5000,full=False,chin=0,curl=.08,droop=1.3,clump=.45,radius=.004)
    hair(P,'short04',(.55,.54,.52),1.6); turban(P,cloth((.075,.036,.03),weave=34,dirt=.2,bump=.35,fold=.15),layers=6)
    P.coil('scarf',P.neck[1]+.45,rang(),turns=1.35,rad=.25,add=.2,sag=.4,front=.22)
def thao(P):
    baba(P,cloth((.022,.019,.02),weave=30,rough=.7,dirt=.12,bump=.3),plate((.09,.075,.07),rough=.3,wear=0),seed=8,fold=.06); base(P,'brown',9,(.05,.035,.03),2,paint=many(lambda P,im:mole(P,im,.66,-.70,4),lambda P,im:blush(P,im,(214,110,96),.22))); hair(P,P.who.get('cut','long01'),(.035,.024,.02),1.6); hairline(P,.62,.30)
    g = cloth((.17,.16,.075),weave=24,dirt=.3,bump=.35,fold=.35); y = P.eye[1]+.56; cap(P,'boonie',y,g,.2,.16,.14,flat=.12)
    P.lathe('brim',y,[(1,.17,.02),(1,.24,-.01),(1,.40,-.07),(1,.54,-.15),(1,.60,-.2)],g,tilt=.14,thick=.05,fn=lambda v,a,k:v+np.stack([0*a,.05*np.sin(3*a+1)+.03*np.sin(7*a),0*a],1)*1.0)
    P.lathe('ribbon',y,[(1,.18,.03),(1,.22,.05),(1,.22,.15),(1,.18,.17)],cloth((.30,.03,.025),weave=26,dirt=.2),tilt=.14)
    P.coil('scarf',P.neck[1]+.38,rang(),turns=1.35,rad=.25,add=.16,sag=.4,front=.22,seed=8)
    sling(P,1,cloth((.17,.15,.075),weave=12,dirt=.3,bump=.5),.34,.1); cross(P,chest(P,-1.02,-1.2),cloth((.01,.20,.075),weave=40,dirt=.08),cloth((.8,.8,.76),weave=40,dirt=.05),.5)
def cuong(P):
    f = cloth((.055,.052,.042),weave=16,dirt=.45,bump=.45); field(P,f,leather((.03,.025,.02),.4),seed=5,pockets=None,collar_=dict(open=10,spread=.6)); base(P,'brown',7,paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((.5,.45,.8),(.47,.2,.9),(.5,-.1,.9),(.6,-.42,.9),(.66,-.62,.8))],8))
    P.beard((.035,.026,.022),.1,21000,gray=.04,curl=.14,clump=.3,radius=.0032); hair(P,'culturalibre_hair_02',(.04,.03,.025),1.4); lea = plate((.03,.027,.024),rough=.45,wear=.3,edge=(.12,.10,.08),scratch=.2); pad = cloth((.03,.028,.024),weave=20,rough=.6,dirt=.35,bump=.4)
    edge = lambda a: np.interp(abs(a),[0,48,62,75,118,130,180],[.62,.60,.35,-1.0,-1.0,-.95,-.95]); at = helm(P,'tanker',pad,edge,crown=.16,add=.12,rim=lea,thick=.1)
    top = P.top
    for a in (0,26,-26):  # the padded ribs that run front to back
        pts = [at(a,t) for t in np.linspace(.12,.9,7)]+[at(180-a,t) for t in np.linspace(.9,.2,7)]; c = np.array([0,P.eye[1]+.3,P.mid[2]]); pts = [p+(p-c)/np.linalg.norm(p-c)*.1 for p in pts]; tube(P,pts,.17,pad,flat=.75,bone='head',n=70)
    tube(P,[at(a,.10)*np.array([1.05,1,1])+np.array((0,.03,0)) for a in range(-54,55,9)],.16,pad,flat=.8,bone='head',n=60)
    e = P.p[P.ears]; k = plate((.03,.03,.032),rough=.5,wear=.35)
    for s in (-1,1): c = e[e[:,0]*s > 0].mean(0)+np.array((.34*s,.03,.02)); solid('ear','cyl',c,(.86,.95,.3),lea,(0,90,0),P.w['head'],.09); solid('cap','cyl',c+np.array((.17*s,0,0)),(.55,.6,.08),k,(0,90,0),P.w['head'],.03)
    for s in (-1,1): a = e[e[:,0]*s > 0].mean(0); P.strap('chin',[a+np.array((.2*s,-.6,.3)),a+np.array((.02*s,-.95,.45)),np.array((.3*s,P.mouth[1]-.8,P.mouth[2]-.42)),np.array((0,P.mouth[1]-.9,P.mouth[2]-.36))],.16,lea,thick=.05,snap=False,bone='head')
    ring = [at(a,.36) for a in range(0,360,12)]; c = np.array([0,P.eye[1]+.8,P.mid[2]]); ring = [p+(p-c)*np.array([.14,0,.14]) for p in ring]; P.strap('gogband',ring+ring[:1],.2,lea,thick=.05,snap=False,bone='head',n=120)
    for s in (-1,1): p = at(17*s,.36); o = np.array((math.sin(math.radians(17*s)),0,math.cos(math.radians(17*s)))); g = Mat('lens'); g.set(Base_Color=(.10,.05,.02),Roughness=.06,Specular_IOR_Level=.9,Coat_Weight=1,Metallic=.3); solid('rim','cyl',p+o*.3,(.58,.22,.5),k,(80,17*s,0),P.w['head'],.06); solid('glass','ball',p+o*.36,(.45,.38,.2),g.m,(-10,17*s,0),P.w['head'])
    P.coil('scarf',P.neck[1]+.3,rang(),turns=1.1,rad=.17,add=.03,sag=.42,front=.08,seed=14)
def tram(P):
    f = cloth((.105,.092,.08),weave=30,dirt=.12,bump=.3,rough=.8); field(P,f,plate((.05,.042,.036),rough=.35,wear=0),seed=9,fold=.045,collar_=dict(open=3,spread=.2,point=.22)); base(P,'brown',6,(.10,.09,.085)); hair(P,'short04',(.19,.18,.175),1.75,.45)
    P.beard((.12,.105,.1),.05,15000,stub=True,gray=.4,radius=.0026); red = cloth((.23,.02,.02),weave=26,dirt=.2,bump=.3,fold=.3)
    for k in (-1,1): band(P,[crest(P,.72*k,-.75),crest(P,.8*k,-.2),chest(P,.92*k,-.45),chest(P,.9*k,-1.2),chest(P,.86*k,-2.3),chest(P,.84*k,-3.6),chest(P,.84*k,-5)],.62,red,.13,.06,pleat=.045,pleats=2.4,seed=4+k)
def sa(P):
    w = medallionless = brocade('cham',(.24,.025,.02),((.62,.42,.12),(.55,.50,.40),(.03,.03,.035))); g = cloth((.05,.13,.10),weave=34,rough=.6,dirt=.15,bump=.25); shirt(P,g,seed=12,fold=.045); neckband(P,cloth((.5,.33,.09),weave=30,rough=.5,dirt=.1),.12,.035,.045); base(P,'brown',9,(.03,.022,.018),4,paint=lambda P,im:lipstick(P,im,(120,52,44),.4))
    br = printed(w,(1.0,1.0,1),box=False,rough=.65,dirt=.15,fold=.1); k = -1; s = 1.12*k; pts = [crest(P,s,-.6),crest(P,s,-.1),chest(P,s*.95,-.7),chest(P,s*.55,-1.5),chest(P,0,-2.45),chest(P,-s*.6,-3.3),chest(P,-1.8*k,-4.4)]; band(P,pts,.72,br,.1,.05,uv=1.35)
    sc = cloth((.60,.50,.36),weave=26,rough=.8,dirt=.2,bump=.35,fold=.5); veil(P,sc)
    band(P,[P.j['neck01']+np.array((.3,.7,-1.0)),crest(P,.75,-.5),crest(P,.86,-.05),chest(P,.9,-.6),chest(P,.86,-1.3),chest(P,.8,-2.1),chest(P,.78,-2.9)][::1],.8,sc,.18,.05,pleat=.05,pleats=2,seed=3)
    P.lathe('vien',P.eye[1]+.56,[(1,.18,-.05),(1,.25,-.02),(1,.255,.16),(1,.18,.2)],printed(w,(.9,.26,1),box=False,rough=.6,dirt=.1,fold=.1),tilt=.14,thick=.03); gold = plate((.75,.45,.1),rough=.22,metal=1,wear=.05,edge=(.95,.7,.3),scratch=.03)
    beads(P,-.55,34,.115,plate((.012,.012,.014),rough=.15,wear=0,scratch=0,coat=1),gold); beads(P,-1.05,44,.10,plate((.012,.012,.014),rough=.15,wear=0,scratch=0,coat=1),gold)
def beads(P, dy, n, size, mat, every=None, wide=.62):
    """A string of beads lying on the chest."""
    from scipy.interpolate import CubicSpline
    pts = np.array([crest(P,-wide,-.45),crest(P,-wide*1.05,.0),chest(P,-wide*.8,dy*.6),chest(P,-.28,dy*.95),chest(P,.28,dy*.95),chest(P,wide*.8,dy*.6),crest(P,wide*1.05,.0),crest(P,wide,-.45)]); s = np.linspace(0,1,len(pts)); q = CubicSpline(s,pts)(np.linspace(.04,.96,600)); L = np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]); m = int(L[-1]/(size*1.02))
    for i in range(m): x = np.array([np.interp(i/(m-1)*L[-1],L,q[:,c]) for c in range(3)]); h,nr,_,_ = P.pbvh.find_nearest(Vector(x)); solid('bead','ball',np.array(h+nr*(size*.5)),(size,size,size),every if every and i%6 == 3 else mat)
def hai(P):
    baba(P,cloth((.055,.045,.042),weave=22,dirt=.4,bump=.4),plate((.12,.09,.07),rough=.35,wear=0),seed=2); base(P,'brown',10,(.05,.04,.035),paint=lambda P,im:mole(P,im,.80,-.55,6)); P.beard((.06,.05,.045),.15,4200,full=False,chin=0,gray=.15,radius=.0034,clump=.35)
    P.beard((.05,.04,.036),.028,6000,stub=True,radius=.0024,moustache=False,gray=.1); hair(P,'culturalibre_hair_02',(.05,.04,.036),1.4); y = P.eye[1]+.66; st = straw()
    P.lathe('non',y,[(1.32,.52,-.12),(1.32,.5,-.1),(1.14,.42,.05),(.94,.34,.22),(.73,.26,.40),(.5,.17,.60),(.26,.08,.80),(.08,.02,.95),(.005,0,1.0)],st,tilt=.12,thick=.035)
    a = P.p[P.ears]; r = rang(step=.12)
    for k in (-1,1): e = a[a[:,0]*k > 0].mean(0); P.strap('tie',[e+np.array((.22*k,.75,.25)),e+np.array((.07*k,-.1,.3)),e+np.array((-.12*k,-.72,.42)),np.array((.12*k,P.mouth[1]-.86,P.mouth[2]-.36))],.14,cloth((.33,.035,.03),weave=26),thick=.03,snap=False,bone='head')
    P.coil('scarf',P.neck[1]+.3,r,turns=1.3,rad=.22,add=.13,sag=.35,front=.15,seed=3)
def pao(P):
    ink = cloth((.016,.018,.032),weave=26,rough=.75,dirt=.2,bump=.45); br = brocade('mong',(.05,.02,.035),((.55,.05,.04),(.60,.40,.08),(.10,.30,.42))); pr = lambda v: printed(br,(.9,v,1),box=False,rough=.7,dirt=.1,fold=.1); silver = plate((.62,.64,.68),rough=.25,metal=1,wear=.1,edge=(.9,.9,.92),scratch=.05)
    shirt(P,ink,seed=6,fold=.085); standing(P,pr(1.0),high=.42,open=3,add=.12); line = [(.0,-.3),(.32,-.65),(.62,-1.2),(.8,-1.9),(.88,-2.7),(.9,-3.6),(.9,-4.6)]; pts = [chest(P,-x,y) for x,y in line]; band(P,pts,.42,pr(1.),.05,.04,uv=1.6)
    for x,y in line[1:5]: knot(P,chest(P,-x+.02,y-.1),(1,.05,.1),cloth((.40,.04,.03),weave=30),.14,.1)
    base(P,'brown',5,(.2,.18,.17),paint=lambda P,im:blush(P,im,(176,70,54),.4,(.72,-.42),170)); P.beard((.24,.22,.21),.5,5200,full=False,chin=1.6,gray=.45,curl=.12,clump=.6,droop=.7,radius=.004); P.beard((.12,.1,.09),.03,6000,stub=True,radius=.0024,moustache=False,gray=.4)
    for w,D,r in ((1.0,.95,.075),):  # silver round the neck
        up = np.array((0,.03,.09)); tube(P,[crest(P,-w*.9,-.6),crest(P,-w,-.15)+up]+[chest(P,w*math.sin(math.radians(t)),-.3-D*math.cos(math.radians(t)))+up for t in range(-78,79,26)]+[crest(P,w,-.15)+up,crest(P,w*.9,-.6)],r,silver,n=110)
    y = P.eye[1]+.6; cap(P,'hat',y,ink,.14,.16,.05); P.lathe('hatband',y,[(1,.18,.36),(1,.22,.38),(1,.2,.62),(1,.12,.68)],pr(.32),tilt=.05,thick=.03)
    r = P.ring(y,240,.05); a = 2*math.pi*np.arange(240)/240; V = []; N = []
    for h in np.linspace(-.2,.34,12):
        b = .16*math.sqrt(max(0,1-((h-.07)/.29)**2)); d = np.stack([np.sin(a),0*a,np.cos(a)],1); V.append(np.stack([np.sin(a)*(r+.1+b),np.full(240,y+h)+.05*np.cos(a),P.mid[2]+np.cos(a)*(r+.1+b)],1)); N.append(d+np.array([0,(h-.07)*2,0]))
    for k in (-1,1):  # flaps over the ears
        for h in np.linspace(-1.15,-.2,16):
            for q in np.linspace(68,122,12): t = math.radians(q*k); R = np.interp(q%360,np.arange(240)*1.5,r)+.16; V.append(np.array([[math.sin(t)*R*(1+.08*(h+.7)),y+h,P.mid[2]+math.cos(t)*R]])); N.append(np.array([[math.sin(t),-.2,math.cos(t)]]))
    P.fur(P.carry(np.concatenate(V)),np.concatenate(N)@np.array(P.w['head'])[:3,:3].T,(.17,.12,.09),.22,40000,curl=.2,clump=.45,droop=.3,radius=.006)
def nguyet(P):
    gold = plate((.75,.42,.09),rough=.25,metal=1,wear=.05,edge=(.9,.6,.2),scratch=.03); silk = printed(medallion((.24,.010,.014),(.50,.26,.05)),1.05,rough=.66,bump=.2,fold=.12,dirt=.12); base(P,'brown',9,(.03,.022,.018),2,paint=many(lambda P,im:lipstick(P,im,(158,34,40),.5),lambda P,im:blush(P,im,(205,110,100),.16))); hair(P,P.who.get('cut','elvs_double_mh_braid'),(.022,.016,.014),1.5); hairline(P,.50,.26)
    shirt(P,silk,'male_casualsuit06' if False else None,seed=4,fold=.04,puff=.06); white = cloth((.72,.68,.6),weave=34,dirt=.05,bump=.15); standing(P,silk,high=.52,open=2.5,add=.07,trim=gold,inner=white)
    line = [(.02,-.12),(.38,-.38),(.85,-.72),(1.3,-1.15),(1.62,-1.75),(1.72,-2.6),(1.74,-3.6)]; pts = [chest(P,-x,y) for x,y in line]; band(P,pts,.055,cloth((.36,.18,.03),weave=30,rough=.5,dirt=.05),.03,.03,rows=5)
    for x,y in (line[0],line[2],line[4]): knot(P,chest(P,-x,y),(.6,1,0),gold,.09,.08)
    beads(P,-1.5,60,.13,plate((.05,.30,.16),rough=.12,wear=0,scratch=0,coat=1),gold,.75)
    halo(P,y=P.eye[1]+.50,mats=lambda i:cloth((.50,.22,.025),weave=30,rough=.42,dirt=.08,bump=.2,fold=.2) if i in (1,2,3,4,5,6,7) else cloth((.24,.013,.018),weave=30,rough=.45,dirt=.05,bump=.2,fold=.2))
    ear = P.p[P.ears]
    for k in (-1,1): e = ear[ear[:,0]*k > 0]; lo = e[e[:,1].argmin()]; solid('drop','ball',lo+np.array((.05*k,-.06,.03)),(.13,.2,.13),plate((.05,.32,.18),rough=.12,wear=0,scratch=0,coat=1),(0,0,0),P.w['head']); solid('cap','ball',lo+np.array((.05*k,.05,.03)),(.09,.07,.09),gold,(0,0,0),P.w['head'])
def nhien(P):
    baba(P,cloth((.19,.055,.04),weave=26,dirt=.25,bump=.35),plate((.4,.3,.2),rough=.35,wear=0),seed=7,fold=.055); base(P,'brown',9,(.045,.03,.025),2); hair(P,'toigo_blunt_bob_with_bangs',(.04,.028,.024),1.5)
    k = plate((.05,.05,.055),rough=.5,wear=.3); r = plate((.45,.04,.03),rough=.4,wear=.25); e = P.p[P.ears]
    for s in (-1,1): c = e[e[:,0]*s > 0].mean(0)+np.array((.17*s,.02,.0)); solid('cup','cyl',c,(.62,.68,.24),k,(0,90,0),P.w['head'],.06); solid('cap','cyl',c+np.array((.13*s,0,0)),(.4,.4,.05),r,(0,90,0),P.w['head'],.02)
    c = e.mean(0); n = 40; t = np.linspace(-math.pi*.5,math.pi*.5,n); R = abs(e[:,0]).max()+.12; top = P.top-c[1]+.17; P.strap('bow',np.stack([np.sin(t)*R,c[1]+.1+np.cos(t)*top*1.02,np.full(n,c[2])],1),.2,k,thick=.08,snap=False,bone='head',n=60)
    a = e[e[:,0] > 0].mean(0); P.strap('boom',[a+np.array((.2,-.2,.1)),a+np.array((.14,-.75,.7)),P.mouth+np.array((.42,-.12,.36))],.055,k,thick=.05,snap=False,bone='head'); solid('mic','ball',P.mouth+np.array((.36,-.12,.38)),(.2,.15,.15),k,(0,0,0),P.w['head'])
    P.coil('scarf',P.neck[1]+.32,rang(),turns=1.3,rad=.21,add=.14,sag=.42,front=.2,seed=17)
def cuong_soldier(P):
    """Before he changes sides he still has the League's uniform on."""
    crewman(P)
    base(P,'brown',7,paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((.5,.45,.8),(.47,.2,.9),(.5,-.1,.9),(.6,-.42,.9),(.66,-.62,.8))],8))
    P.beard((.035,.026,.022),.1,21000,gray=.04,curl=.14,clump=.3,radius=.0032); hair(P,'culturalibre_hair_02',(.04,.03,.025),1.4);
def nhien_camp(P):
    """Three years in the camp: a worn grey blouse and no radio yet."""
    baba(P,cloth((.13,.125,.115),weave=18,dirt=.6,bump=.6,rough=.95),plate((.08,.07,.06),rough=.6,wear=.3),seed=7,fold=.09); base(P,'brown',9,(.045,.03,.025),2); hair(P,'toigo_blunt_bob_with_bangs',(.045,.033,.028),1.3,.75)
CAMO = ((.035,.05,.075),(.075,.10,.14),(.14,.18,.23),(.24,.29,.34))
def vest(P, mat, strip=None, w=1.0, x=.98, zip=None):
    """A sleeveless vest, open at the neck."""
    for k in (-1,1):
        pts = [crest(P,x*.98*k,-.7),crest(P,x*k,-.15),chest(P,x*k,-.5),chest(P,x*.97*k,-1.2),chest(P,x*.92*k,-2.2),chest(P,x*.9*k,-3.4),chest(P,x*.9*k,-5)]; band(P,pts,w,mat,.1,.07,rows=9,wear=True)
        if strip: band(P,pts,.26,strip,.16,.03,rows=5)
def webbing(P, mat, ys, x0=-1.05, x1=1.05, w=.17, off=.33):
    for y in ys: band(P,[chest(P,x,y) for x in np.linspace(x0,x1,7)],w,mat,off,.05,rows=4,n=50)
def commander_ld(P):
    w = plate((.62,.66,.72),rough=.35,wear=.22,edge=(.4,.42,.45),coat=.3); n = plate((.03,.10,.32),rough=.35,wear=.2,coat=.3); l = glow((.15,.55,1),9); armour(P,w,n,l); base(P,'blue',1,(.07,.045,.03)); hair(P,'short01',(.10,.065,.04),1.4); headset(P,plate((.06,.065,.075),wear=.15),l)
    silver = plate((.72,.75,.8),rough=.2,metal=1,wear=.05,edge=(.95,.95,1),scratch=.03)
    def badge(c, a): M = np.array(P.w['head'])@np.array(Matrix.Translation(Vector(c))@Matrix.Rotation(math.radians(a),4,'Y')); solid('ring','ring',(0,0,.04),(.3,.3,.08),silver,(-12,0,0),M); [solid('ray','box',(0,0,.04),(.24,.035,.035),l,(-12,0,t),M,.008) for t in (0,60,120)]
    beret(P,cloth((.018,.05,.15),weave=40,rough=.9,dirt=.08,bump=.3,fold=.2),leather((.015,.017,.02)),side=-1,badge=badge)
def claire(P):
    work = cloth((.035,.085,.21),weave=20,dirt=.12,bump=.35); shirt(P,work,seed=21,fold=.06); placket(P,[chest(P,0,y) for y in (-.25,-.6,-1.1,-1.7,-2.4,-3.2,-4.1,-5)],work,.3,None,off=.03,thick=.04); turndown(P,work,open=9,spread=.55); base(P,'green',12,(.17,.075,.035),2,paint=many(lambda P,im:freckles(P,im,230),lambda P,im:lipstick(P,im,(176,74,74),.35))); hair(P,'toigo_curled_under_bob',(.30,.095,.035),1.5)
    ref = plate((.62,.66,.70),rough=.25,metal=.7,wear=.05,scratch=.05); vest(P,cloth((.50,.66,.03),weave=18,dirt=.12,bump=.3,rough=.7),ref); webbing(P,ref,(-2.5,),-1.4,1.4,.28,.16)
    white = plate((.78,.80,.82),rough=.28,wear=.1,edge=(.6,.6,.6),scratch=.06,coat=.4); e = lambda a: np.interp(abs(a),[0,60,90,180],[.86,.74,.62,.35]); at = helm(P,'hard',white,e,crown=.42,add=.36,thick=.06,rim=white); c = np.array([0,P.eye[1]+.4,P.mid[2]])
    P.visor(P.eye[1]+.84,white,reach=.5,wide=66,drop=.2,tilt=.02,add=.36,thick=.05)
    for a,r in ((0,.16),(20,.08),(-20,.08)): pts = [at(a,t) for t in np.linspace(.3,.92,6)]+[at(180-a,t) for t in np.linspace(.92,.3,6)]; tube(P,[p+(p-c)/np.linalg.norm(p-c)*.02 for p in pts],r,white,flat=.6,bone='head',n=70)
    p = at(0,.28); M = np.array(P.w['head'])@np.array(Matrix.Translation(Vector(p)+Vector((0,.02,.1)))@Matrix.Rotation(math.radians(-24),4,'X')); solid('disc','cyl',(0,0,0),(.42,.42,.05),plate((.02,.09,.30),rough=.3,wear=0),(0,0,0),M,.02); solid('ring','ring',(0,0,.04),(.28,.28,.08),plate((.8,.82,.85),rough=.2,wear=0),(0,0,0),M); [solid('ray','box',(0,0,.04),(.22,.035,.03),glow((.3,.7,1),4),(0,0,t),M,.008) for t in (0,60,120)]
    fr = plate((.03,.05,.09),rough=.25,wear=.0,scratch=.0); e = P.p[P.b.meta['joints']['eye.L____head']].mean(0); z = P.p[P.used&(np.abs(P.p[:,0]-e[0]) < .16)&(np.abs(P.p[:,1]-e[1]) < .3)][:,2].max()+.05
    for s in (-1,1):
        t = np.linspace(0,2*math.pi,33); c = np.array((e[0]*s*1.05,e[1]-.03,z)); R = min(.29,e[0]*.86); pts = np.stack([c[0]+R*np.cos(t),c[1]+.21*np.sin(t)*(1+.08*np.cos(2*t)),c[2]-.12*np.abs(np.cos(t)*.36)],1)
        P.strap('rim',pts,.03,fr,thick=.028,snap=False,bone='head',n=70,up=(0,0,1)); P.strap('arm',[(s*(e[0]*1.05+R),c[1]+.05,z-.05),(s*(e[0]*1.05+R+.03),c[1]+.06,z-.25),(s*(e[0]*1.05+R+.05),c[1]+.07,z-.5)],.035,fr,thick=.025,snap=False,bone='head')
    P.strap('bridge',[(-.1,e[1]+.05,z+.02),(0,e[1]+.08,z+.05),(.1,e[1]+.05,z+.02)],.05,fr,thick=.035,snap=False,bone='head',up=(0,0,1))
def crewman(P):
    """What the League's tank crews wear."""
    f = cloth((.075,.095,.125),weave=16,dirt=.25,bump=.45); shirt(P,f,seed=15,fold=.075); zipper = plate((.45,.47,.5),rough=.3,metal=1,wear=.1); placket(P,[chest(P,0,y) for y in (-.25,-.6,-1.1,-1.7,-2.4,-3.2,-4.1,-5)],f,.36,None,off=.03,thick=.05); band(P,[chest(P,0,y) for y in (-.35,-.7,-1.2,-1.8,-2.5,-3.3,-4.2,-5)],.07,zipper,.1,.04,rows=4); turndown(P,f,open=10,spread=.6)
    for k in (-1,1): pocket(P,1.0*k,-1.45,.95,1.1,f,None)
    h = plate((.12,.155,.205),rough=.5,wear=.35,edge=(.42,.45,.5),scratch=.2); k = plate((.03,.034,.04),rough=.45,wear=.3); edge = lambda a: np.interp(abs(a),[0,46,60,72,122,150,180],[.74,.70,.45,-.62,-.62,-.5,-.45]); at = helm(P,'cvc',h,edge,crown=.34,add=.24,rim=k,thick=.08)
    c = np.array([0,P.eye[1]+.4,P.mid[2]])
    for a in (26,-26): pts = [at(a,t) for t in np.linspace(.3,.9,6)]+[at(180-a,t) for t in np.linspace(.9,.4,6)]; tube(P,[p+(p-c)/np.linalg.norm(p-c)*.03 for p in pts],.075,h,flat=.6,bone='head',n=70)
    e = P.p[P.ears]; l = glow((.15,.55,1),6)
    for s in (-1,1): q = e[e[:,0]*s > 0].mean(0)+np.array((.38*s,.0,.0)); solid('ear','cyl',q,(.78,.86,.22),h,(0,90,0),P.w['head'],.08); solid('cap','cyl',q+np.array((.13*s,0,0)),(.5,.56,.06),k,(0,90,0),P.w['head'],.02); solid('lit','box',q+np.array((.17*s,0,0)),(.03,.05,.3),l,(0,0,0),P.w['head'],.01)
    a = e[e[:,0] > 0].mean(0); P.strap('boom',[a+np.array((.36,-.3,.2)),a+np.array((.2,-.8,.8)),P.mouth+np.array((.5,-.1,.3))],.06,k,thick=.06,snap=False,bone='head'); solid('mic','ball',P.mouth+np.array((.42,-.1,.34)),(.22,.16,.16),k,(0,0,0),P.w['head'])
    ring = [at(a,.3) for a in range(0,360,12)]; ring = [p+(p-c)*np.array([.07,0,.07]) for p in ring]; P.strap('gogband',ring+ring[:1],.2,k,thick=.05,snap=False,bone='head',n=120)
    o = np.array((0,0,1)); arc = [at(a,.3)*np.array((1.1,1,1))+np.array((0,0,.2)) for a in range(-42,43,12)]; tube(P,arc,.3,k,flat=.55,bone='head',n=50,round_=True); g = Mat('lens'); g.set(Base_Color=(.02,.07,.16),Roughness=.05,Specular_IOR_Level=.9,Coat_Weight=1,Metallic=.4); tube(P,[p+np.array((0,0,.1)) for p in arc[1:-1]],.22,g.m,flat=.6,bone='head',n=50)
    for s in (-1,1): q = e[e[:,0]*s > 0].mean(0); P.strap('chin',[q+np.array((.2*s,-.5,.3)),q+np.array((.0*s,-.95,.45)),np.array((.3*s,P.mouth[1]-.84,P.mouth[2]-.42)),np.array((0,P.mouth[1]-.96,P.mouth[2]-.34))],.14,k,thick=.05,snap=False,bone='head')
def brandt(P):
    crewman(P)
    base(P,'grey',7,(.16,.10,.06),paint=many(lambda P,im:blush(P,im,(190,70,60),.2,(.6,-.5),190),lambda P,im:blush(P,im,(190,70,60),.1,(.02,-.45),80))); P.beard((.20,.12,.07),.24,16000,full=False,chin=0,droop=.9,radius=.0032,clump=.12,curl=.12,side=.4,gray=.15); P.beard((.16,.1,.06),.028,9000,stub=True,moustache=False,radius=.0026); hair(P,'culturalibre_hair_02',(.15,.09,.05),1.4)
def elara(P):
    outfit(P,'toigo_female_suit',None,dirt=.03,rough=.6); wearing(P,'toigo_female_suit'); tinge('outfit',(.004,.014,.055)); base(P,'blue',3,(.62,.6,.58),2,gain=4.5,paint=lambda P,im:lipstick(P,im,(150,50,56),.6)); hair(P,'toigo_curled_under_bob',(.55,.55,.56),1.35,.35); s = plate((.75,.77,.8),rough=.18,metal=1,wear=0,scratch=.02); emblem(P,chest(P,1.05,-1.0),s,glow((.3,.7,1),3),.3)
    e = P.p[P.ears]; pearl = plate((.85,.85,.88),rough=.15,wear=0,scratch=0,coat=1); pass
    for k in (-1,1): c = e[e[:,0]*k > 0]; lo = c[c[:,1].argmin()]; solid('pearl','ball',lo+np.array((.04*k,-.05,.03)),(.13,.13,.13),pearl,(0,0,0),P.w['head'])
def leo(P):
    p = camo('digital',CAMO); c = printed(p,2.2,rough=.85,bump=.3,fold=.3,dirt=.12); shirt(P,c,seed=31,fold=.075); base(P,'lightblue',1,(.30,.20,.10),paint=many(lambda P,im:freckles(P,im,120,seed=8,much=130),lambda P,im:blush(P,im,(214,110,96),.2))); hair(P,'short01',(.42,.28,.13),1.5); k = plate((.045,.05,.06),rough=.5,wear=.3); l = glow((.15,.55,1),7); web = cloth((.055,.07,.095),weave=14,dirt=.15,bump=.5); headset(P,k,l)
    band(P,[chest(P,0,y) for y in (-1.25,-1.8,-2.5,-3.3,-4.2,-5)],2.35,web,.16,.14,rows=17,wear=True)  # the plate carrier
    for s in (-1,1): band(P,[crest(P,1.0*s,-.7),crest(P,1.02*s,-.15),chest(P,1.0*s,-.5),chest(P,.92*s,-1.1),chest(P,.9*s,-1.7)],.52,web,.16,.1,rows=7)
    webbing(P,cloth((.09,.115,.15),weave=12,dirt=.15,bump=.5),(-1.75,-2.2,-2.65,-3.1),-.95,.95,.17,.05); emblem(P,chest(P,-.6,-1.42),plate((.7,.73,.78),rough=.2,metal=1,wear=0),l,.26)
    e = lambda a: np.interp(abs(a),[0,46,66,104,125,180],[.80,.76,.52,.52,-.05,-.2]); at = helm(P,'ops',c,e,crown=.36,add=.24,rim=k,thick=.07); q = np.array([0,P.eye[1]+.4,P.mid[2]])
    for s in (-1,1): r = [at(s*a,.16) for a in (52,66,80,94,108,122)]; P.strap('rail',[x+(x-q)/np.linalg.norm(x-q)*.1 for x in r],.24,k,thick=.07,snap=False,bone='head')
    f = at(0,.34); M = np.array(P.w['head'])@np.array(Matrix.Translation(Vector(f))@Matrix.Rotation(math.radians(-28),4,'X')); solid('shroud','box',(0,0,.1),(.42,.5,.12),k,(0,0,0),M,.04); solid('arm','box',(0,.1,.24),(.2,.24,.26),k,(0,0,0),M,.04)
    for s in (-1,1): solid('tube','cyl',(.19*s,.3,.34),(.28,.28,.6),k,(62,0,0),M,.04); solid('glass','cyl',(.19*s,.3+.27,.34-.14),(.2,.2,.03),Mat('g').set(Base_Color=(.02,.1,.2),Roughness=.05,Coat_Weight=1).m,(62,0,0),M,.01)
    P.coil('scarf',P.neck[1]+.4,cloth((.10,.15,.22),weave=26,dirt=.12,fold=.5),turns=1.5,rad=.27,add=.2,sag=.35,front=.25,seed=6)
def grace(P):
    s = cloth((.02,.15,.20),weave=34,dirt=.08,bump=.25,rough=.8); shirt(P,s,seed=41,fold=.06); neckband(P,cloth((.7,.73,.75),weave=34,dirt=.05),.1,.02,.03); base(P,'brown',11,(.06,.04,.03),2,paint=lambda P,im:lipstick(P,im,(150,74,66),.35)); hair(P,'ponytail01',(.05,.03,.02),1.5); hairline(P,.56,.28)
    w = cloth((.62,.66,.70),weave=20,dirt=.14,bump=.35); vest(P,w,None,1.05,1.0); 
    for k in (-1,1): pocket(P,1.05*k,-2.1,.9,1.2,w,plate((.3,.35,.4)),off=.04)
    cross(P,chest(P,-1.05,-1.35),cloth((.01,.22,.08),weave=40,dirt=.04),cloth((.85,.86,.86),weave=40,dirt=.03),.5); emblem(P,chest(P,1.08,-1.4),plate((.03,.12,.36),rough=.3,wear=0),plate((.03,.12,.36),rough=.3,wear=0),.32)
    k = plate((.03,.05,.08),rough=.35,wear=0); m = plate((.6,.62,.66),rough=.2,metal=1,wear=0,scratch=.02); up = np.array((0,.04,.12))
    for q in (-1,1): tube(P,[crest(P,.5*q,-.75)+up*.5,crest(P,.68*q,-.2)+up,chest(P,.7*q,-.6)+up,chest(P,.5*q,-1.3)+up,chest(P,.22*q,-2.1)+up,chest(P,.05*q,-2.6)+up],.05,k,n=90,m=10,up=(0,.3,1))
    tube(P,[chest(P,0,-2.55)+up,chest(P,.05,-3.0)+up,chest(P,.3,-3.6)+up,chest(P,.4,-4.4)+up],.06,k,n=50,m=10,up=(0,.3,1)); solid('joint','ball',chest(P,0,-2.6)+up,(.16,.3,.14),m)
def ribbonset(blue=True): return [((.02,.10,.32),(.7,.72,.75)),((.35,.02,.03),(.6,.45,.1)),((.03,.22,.12),(.7,.7,.68)),((.55,.38,.06),(.03,.06,.2)),((.6,.62,.65),(.02,.10,.32)),((.12,.03,.16),(.65,.6,.5))]
def sigrid(P):
    outfit(P,'toigo_male_double-breasted_suit',None,dirt=0,rough=.65,normal=.2); wearing(P,'toigo_male_double-breasted_suit'); twotone('outfit',(.010,.017,.042),(.74,.76,.78),(.010,.011,.016)); base(P,'lightblue',3,(.40,.30,.18),2,gain=3.4,paint=lambda P,im:(lipstick(P,im,(150,74,70),.45),scar(P,im,[P.eye+np.array(x) for x in ((-.62,-.3,.8),(-.5,-.42,.9),(-.4,-.58,.9))],6))); hair(P,P.who.get('cut','elvs_double_mh_braid'),(.52,.38,.21),1.5); y = P.eye[1]+.72
    w = cloth((.68,.71,.75),weave=30,rough=.6,dirt=.04,bump=.15); n = cloth((.02,.035,.075),weave=30,rough=.5,dirt=.02); g = plate((.72,.47,.14),rough=.22,metal=1,wear=.03,edge=(.95,.7,.3),scratch=.02); black = plate((.012,.014,.02),rough=.12,wear=0,scratch=0,coat=1)
    P.lathe('band',y,[(1,.09,-.12),(1,.13,0),(1.01,.14,.16),(1.02,.13,.26)],n,tilt=.1); P.lathe('top',y,[(1.02,.13,.24),(1.12,.2,.42),(1.24,.24,.6),(1.2,.22,.7),(.85,.14,.74),(.4,.05,.76),(.02,0,.77)],w,tilt=.2,lean=(0,-.05)); P.visor(y-.1,black,reach=.55,drop=.32,tilt=.1,add=.11)
    oak(P,y-.1,g,rows=(.4,.75),n=11); P.lathe('cord',y-.06,[(1,.15,.0),(1,.19,.03),(1,.19,.09),(1,.15,.12)],g,tilt=.1,thick=.02,arc=lambda a: a < 72 or a > 288)
    r = P.ring(y,96,.1); M = np.array(P.w['head'])@np.array(Matrix.Translation(Vector((0,y+.34,P.mid[2]+r[0]+.27)))@Matrix.Rotation(math.radians(-8),4,'X')); solid('badge','ring',(0,0,0),(.3,.3,.1),g,(0,0,0),M); [solid('ray','box',(0,0,.02),(.26,.05,.05),plate((.8,.82,.86),rough=.2,metal=1,wear=0),(0,0,t),M,.01) for t in (0,60,120)]
    for s in (-1,1):
        for i in range(3): solid('leaf','ball',(s*(.17+.06*i),-.1+.1*i,0),(.07,.17,.05),g,(0,0,-s*(50-18*i)),M)
    [epaulette(P,k,plate((.03,.05,.1),wear=.03),g,.1) for k in (-1,1)]; ribbons(P,1.0,-1.25,ribbonset(),.25,.12)
def varo(P):
    t = cloth((.022,.028,.05),weave=34,rough=.7,dirt=.08,bump=.3); gold = plate((.72,.45,.12),rough=.22,metal=1,wear=.05,edge=(.95,.7,.3),scratch=.03); shirt(P,t,seed=51,fold=.04); placket(P,[chest(P,0,y) for y in (-.2,-.6,-1.1,-1.7,-2.4,-3.2,-4.1,-5)],t,.34,None,off=.03,thick=.05)
    for d in (-.62,-1.3,-1.98,-2.66,-3.34): button(P,chest(P,0,d),gold,.2,.12)
    standing(P,t,high=.46,open=2,add=.05,trim=gold); base(P,'ice',6,(.4,.39,.38),paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((.60,-.22,.9),(.52,-.42,.9),(.44,-.62,.9),(.40,-.84,.9))],8)); hair(P,'short04',(.46,.46,.47),1.7,.35)
    # a kepi with the marshal's leaves
    y = P.eye[1]+.74; H = P.top-y+.3; P.lathe('kepi',y,[(1,.09,-.1),(1,.12,0),(1.0,.12,.3),(.99,.09,H-.06),(.98,.075,H),(.95,.05,H-.01),(.9,.03,H-.06),(.5,.0,H-.08),(.02,0,H-.08)],t,tilt=.1,lean=(0,.1),thick=.04); P.visor(y-.08,plate((.012,.014,.02),rough=.12,wear=0,scratch=0,coat=1),reach=.5,wide=56,drop=.34,tilt=.1,add=.09)
    r = P.ring(y,96,.1); at = lambda a,h,o: np.array((math.sin(a)*(np.interp(math.degrees(a)%360,np.arange(97)*3.75,np.append(r,r[0]))+o),y+h+.1*math.cos(a),P.mid[2]+math.cos(a)*(np.interp(math.degrees(a)%360,np.arange(97)*3.75,np.append(r,r[0]))+o)+.1*h/H))
    for row,(h0,m) in enumerate(((.12,34),(.34,34))):
        for i in range(m):
            a = 2*math.pi*i/m+(row*.09)
            for e in (-1,1): solid('leaf','ball',at(a,h0+.045*e,.15),(.15,.075,.03),gold,(0,math.degrees(a),32*e),P.w['head'])
    for h in (.0,.235,.46): P.lathe('cord',y,[(1,.13,h-.012),(1,.165,h),(1,.13,h+.012)],gold,tilt=.1,thick=.02,lean=(0,.1*h/H))
    for i in range(6): x = P.j['spine01']
    ribbons(P,1.12,-1.35,ribbonset(),.25,.12); [epaulette(P,k,plate((.05,.06,.1),wear=.05),gold,.1) for k in (-1,1)]
    up = np.array((0,.03,.1))
    for d in (0,.35): tube(P,[crest(P,-1.5,-.1)+up,chest(P,-1.4,-.9-d*.5)+up,chest(P,-1.0,-1.7-d)+up,chest(P,-.5,-1.75-d)+up,chest(P,-.12,-1.3)+up],.05,gold,n=80,m=10,up=(0,.3,1))
    star = chest(P,1.1,-2.3); h,n,_,_ = P.pbvh.find_nearest(Vector(star)); M = upright(h+n*.1,n); [solid('ray','box',(0,0,0),(.62,.09,.05),gold,(0,0,a),M,.015) for a in range(0,180,30)]; solid('core','cyl',(0,0,.03),(.26,.26,.06),plate((.03,.12,.36),rough=.2,wear=0,coat=1),(0,0,0),M,.02)
L = dict(turn=1); R = dict(turn=-1)
def f(head=(), eyes=(), nose=(), mouth=(), chin=(), cheek=(), ears=(), more=()):
    """A face, feature by feature: name and how strongly."""
    out = {}
    for part,items in (('head/head-',head),('eyes/*-eye-',eyes),('nose/nose-',nose),('mouth/mouth-',mouth),('chin/chin-',chin),('cheek/*-cheek-',cheek),('ears/*-ear-',ears),('',more)):
        for k,v in dict(items).items(): out[part+k] = v
    return out
def mix(**k): return k
B = 'eyebrows/eyebrows-'; FH = 'forehead/forehead-'; NK = 'neck/neck-'
# Everyone's own face: build and origin first, then the few features one knows them by.
FACES = {
 # a young officer: open steady eyes under thick straight brows, straight nose, firm jaw
 'kc-player': dict(turned=12,sex='male',age=28,race=mix(asian=.85,caucasian=.15),muscle=.72,weight=.42,skin='young_asian_male',tone=(.90,.77,.66),grime=.18,iris='brown',brow=9,browtint=(.03,.022,.018),lash=3,
   face=f({'rectangular':.35},{'height3-incr':.35,'corner2-up':.25},{'greek-incr':.7,'scale-horiz-decr':.15},{'lowerlip-volume-incr':.3},{'width-incr':.35,'bones-incr':.4,'prominent-incr':.2},{'inner-decr':.4}),mood={'eyebrows-*-down':.25}),
 # an old teacher: long thin face, drooping kind eyes, long nose, white bushy brows and beard
 'moc': dict(turned=9,tilt=-2,sex='male',age=82,race=mix(asian=1),muscle=.35,weight=.25,skin='old_asian_male',tone=(.9,1.06,1.16),relief=.6,iris='brownlight',brow=(9,1),browtint=(.80,.70,.56),browgain=3,lash=3,iristone=(.55,.44,.38),
   face=f({'scale-vert-incr':.3,'oval':.3},{'corner2-down':1,'eyefold-angle-down':.5,'height2-decr':.15},{'scale-vert-incr':.45,'point-down':.4,'point-width-incr':.4},{'upperlip-volume-decr':.5,'laugh-lines-in':.6},{},{'inner-decr':.6,'volume-decr':.4},{'scale-incr':.5,'lobe-incr':.8},{FH+'scale-vert-incr':.3}),mood={'mouth-corner-puller':.35}),
 # a young medic: round face, big round eyes, button nose, dimples
 'thao': dict(turned=8,tilt=4,sex='female',age=22,race=mix(asian=1),muscle=.4,weight=.62,skin='young_asian_female',tone=(1.0,.90,.83),iris='brown',brow=12,browtint=(.05,.034,.028),lash=2,
   face=f({'round':.55},{'height2-incr':.75,'scale-incr':.45,'height3-incr':.2},{'point-up':.5,'scale-vert-decr':.45,'scale-horiz-decr':.05,'point-width-incr':.2},{'lowerlip-volume-incr':.4,'scale-horiz-decr':.15,'dimples-in':.25,'cupidsbow-incr':.4},{'height-decr':.25},{'volume-incr':.3}),mood={'mouth-corner-puller':.42,'eyebrows-*-inner-up':.1}),
 # a tank man: wide square jaw, broken broad nose, narrow heavy-lidded eyes, thick low brows
 'cuong': dict(turned=14,nod=2,sex='male',age=42,race=mix(asian=.9,african=.1),muscle=.95,weight=.72,skin='middleage_asian_male',grime=.35,tone=(.8,.68,.58),relief=.55,iris='brown',brow=(8,9),browtint=(.025,.018,.015),browgain=1.1,lash=3,
   face=f({'square':.7},{'height2-decr':.45,'eyefold-angle-down':.6,'bag-incr':.4},{'scale-horiz-incr':.55,'width1-incr':.8,'flaring-incr':.4,'hump-incr':.35},{'scale-horiz-incr':.3,'upperlip-volume-decr':.3},{'width-incr':.7,'bones-incr':.5,'cleft-incr':.5},{'bones-incr':.3},{},{NK+'scale-horiz-incr':.7}),mood={'eyebrows-*-down':.45,'mouth-depression':.1}),
 # the voice on the radio: long scholarly face, high forehead, long thin nose, deep lids
 'tram': dict(turned=11,sex='male',age=62,race=mix(asian=.7,caucasian=.3),muscle=.4,weight=.36,skin='old_asian_male',tone=(.92,1.05,1.14),relief=.45,iris='brownlight',brow=(10,12),browtint=(.21,.18,.14),browgain=2.2,lash=3,iristone=(.5,.38,.32),
   face=f({'rectangular':.45,'scale-vert-incr':.25},{'height3-incr':.3,'bag-incr':.35},{'scale-vert-incr':.3,'greek-incr':.5,'scale-horiz-decr':.35,'point-width-decr':.3},{'upperlip-volume-decr':.5,'scale-horiz-incr':.2,'laugh-lines-in':.4},{'height-incr':.25},{'inner-decr':.6},{'scale-vert-incr':.3},{FH+'scale-vert-incr':.1}),mood={'eyebrows-*-inner-up':.2,'mouth-corner-puller':.2}),
 # a leader of the desert: almond hazel eyes, high arched brows, curved nose, strong cheekbones
 'sa': dict(turned=13,nod=-3,sex='female',age=45,race=mix(asian=.5,caucasian=.3,african=.2),muscle=.55,weight=.4,skin='middleage_asian_female',tone=(.74,.57,.45),relief=.4,iris='brownlight',brow=2,browtint=(.028,.02,.016),lash=1,iristone=(.62,.48,.36),
   face=f({'diamond':.45},{'corner2-up':.75,'scale-incr':.35,'epicanthus-out':.35},{'hump-incr':.6,'greek-incr':.3,'point-down':.25,'scale-depth-incr':.2},{'lowerlip-volume-incr':.6,'upperlip-volume-incr':.4,'scale-horiz-incr':.25},{'prominent-incr':.2},{'bones-incr':.7,'inner-decr':.4}),mood={'eyebrows-*-down':.12,'mouth-corner-puller':.1}),
 # a fisherman: broad laughing face, wide flat nose, big smile, creased eyes
 'hai': dict(turned=9,tilt=-4,nod=-2,sex='male',age=52,race=mix(asian=.75,african=.25),muscle=.55,weight=.9,skin='middleage_asian_male',grime=.2,tone=(.66,.49,.37),relief=.6,iris='darkbrown',brow=11,browtint=(.04,.032,.028),lash=3,
   face=f({'round':.7,'scale-horiz-incr':.15},{'scale-incr':.2,'corner2-down':.5,'bag-incr':.4},{'scale-horiz-incr':.6,'flaring-incr':.7,'volume-incr':.4,'point-width-incr':.6},{'scale-horiz-incr':.5,'lowerlip-volume-incr':.5,'laugh-lines-in':.6},{'width-incr':.25},{'volume-incr':.5},{'wing-incr':.7,'scale-incr':.3},{NK+'double-incr':.5}),mood={'mouth-corner-puller':.95,'eye-*-slit':.15,'eyebrows-*-up':.35}),
 # a mountain hunter: short broad face, high cheekbones, slanting narrow eyes, small flat nose
 'pao': dict(turned=8,sex='male',age=66,race=mix(asian=1),muscle=.7,weight=.55,skin='old_asian_male',tone=(.76,.79,.82),relief=.7,iris='blackbrown',brow=(8,5),browtint=(.26,.22,.17),browgain=2,lash=3,
   face=f({'scale-horiz-incr':.45,'scale-vert-decr':.2,'square':.25},{'corner2-up':.6,'height2-decr':.3,'epicanthus-in':.8,'trans-out':.35},{'scale-vert-decr':.35,'compression-compress':.6,'point-up':.25,'scale-horiz-incr':.35},{'scale-horiz-incr':.45,'upperlip-volume-decr':.6,'lowerlip-volume-decr':.3},{'width-incr':.4},{'bones-incr':.9}),mood={'mouth-corner-puller':.3,'eyebrows-*-up':.2}),
 # a diplomat: slim oval face, long cat eyes, thin arched brows, small red mouth
 'nguyet': dict(turned=12,nod=-2,sex='female',age=38,race=mix(asian=.9,caucasian=.1),muscle=.35,weight=.42,skin='young_asian_female',tone=(1.06,.99,.95),relief=.15,iris='darkbrown',brow=10,browtint=(.022,.016,.013),browgain=1.1,lash=1,
   face=f({'oval':.6},{'corner2-up':.9,'scale-incr':.25,'trans-out':.1},{'scale-horiz-decr':.45,'greek-incr':.4,'point-width-decr':.4},{'cupidsbow-incr':.5,'scale-horiz-decr':.25,'lowerlip-volume-incr':.3},{'width-decr':.45,'height-decr':.1},{'bones-incr':.35},{},{NK+'scale-vert-incr':.6}),mood={'mouth-corner-puller':.35}),
 # the player's sister: thin, wide-set clear eyes, freckled small nose, soft straight brows
 'nhien': dict(turned=9,tilt=3,sex='female',age=20,race=mix(asian=.8,african=.1,caucasian=.1),muscle=.35,weight=.22,skin='young_asian_female',tone=(.90,.77,.67),iris='brownlight',brow=9,browtint=(.05,.034,.028),browgain=1.9,lash=1,iristone=(.6,.46,.38),
   face=f({'invertedtriangular':.45},{'scale-incr':.6,'height3-incr':.45,'trans-out':.45},{'greek-incr':.25,'scale-vert-decr':.1},{'lowerlip-volume-incr':.5,'upperlip-volume-incr':.2,'scale-horiz-incr':.15},{'width-decr':.5},{'inner-decr':.4}),mood={'mouth-corner-puller':.35,'eyebrows-*-inner-up':.25}),
 # the marshal: gaunt, hooked nose, deep pale eyes, thin bitter mouth
 'varo': dict(turned=14,nod=3,sex='male',age=68,race=mix(caucasian=1),muscle=.6,weight=.26,skin='old_caucasian_male',tone=(.96,.97,1.0),relief=.7,iris='grey',brow=4,browtint=(.32,.27,.21),browgain=2,lash=3,iristone=(.72,.8,.9),
   face=f({'rectangular':.5,'scale-horiz-decr':.3},{'push1-in':.45,'bag-incr':.7},{'hump-incr':.9,'point-down':.35,'scale-horiz-decr':.3,'scale-depth-incr':.25},{'upperlip-volume-decr':.8,'lowerlip-volume-decr':.6,'angles-down':.6,'laugh-lines-in':.5},{'prominent-incr':.5,'height-incr':.25},{'inner-decr':.8,'volume-decr':.5,'bones-incr':.4}),mood={'eyebrows-*-down':.55,'mouth-depression':.15}),
 # the League's commander: square jaw with a cleft, straight nose, blue-green eyes
 'ld-player': dict(turned=11,sex='male',age=33,race=mix(caucasian=1),muscle=.85,weight=.5,skin='young_caucasian_male2',tone=(1,.94,.90),iris='bluegreen',brow=12,browtint=(.09,.058,.038),lash=3,iristone=(.55,.62,.7),
   face=f({'square':.45},{'height2-decr':.1},{'greek-incr':.8,'scale-horiz-decr':.1},{'scale-horiz-incr':.2},{'width-incr':.5,'cleft-incr':1,'prominent-incr':.35,'bones-incr':.3},{'inner-decr':.2},{},{NK+'scale-horiz-incr':.4}),mood={'eyebrows-*-down':.2,'mouth-corner-puller':.15}),
 # an engineer: heart-shaped freckled face, bright green eyes, turned-up nose, wide smile
 'claire': dict(turned=9,tilt=-4,sex='female',age=31,race=mix(caucasian=1),muscle=.4,weight=.45,skin='young_caucasian_female2',tone=(1.04,.97,.94),iris='green',brow=12,browtint=(.15,.062,.03),lash=2,iristone=(.8,.85,.7),
   face=f({'invertedtriangular':.5},{'scale-incr':.45,'height2-incr':.35},{'point-up':.65,'curve-concave':.45,'scale-vert-decr':.2,'scale-horiz-decr':.1},{'scale-horiz-incr':.45,'lowerlip-volume-incr':.35,'dimples-in':.5},{'width-decr':.35,'height-decr':.1},{'bones-incr':.4}),mood={'mouth-corner-puller':.7,'eyebrows-*-up':.15}),
 # a tank colonel: heavy round face, big bulbous nose, small tired eyes, double chin
 'brandt': dict(turned=12,sex='male',age=55,race=mix(caucasian=1),muscle=.7,weight=.95,skin='middleage_caucasian_male',tone=(1.02,.90,.85),relief=.6,iris='grey',brow=9,browtint=(.12,.075,.045),browgain=2,lash=3,iristone=(.55,.6,.68),
   face=f({'round':.35,'square':.35},{'scale-decr':.2,'corner2-down':.7,'bag-incr':.8},{'volume-incr':.8,'point-width-incr':.8,'scale-horiz-incr':.35},{'laugh-lines-in':.5},{'width-incr':.4,'height-decr':.1},{'volume-incr':.5},{'scale-incr':.3},{NK+'double-incr':.7,NK+'scale-horiz-incr':.6}),mood={'mouth-corner-puller':.3,'eyebrows-right-up':.35}),
 # the president: fine-boned old face, straight thin nose, clear blue eyes
 'elara': dict(turned=12,nod=-2,sex='female',age=68,race=mix(caucasian=1),muscle=.35,weight=.36,skin='old_caucasian_female',tone=(1.05,1.0,.98),relief=.45,iris='blue',brow=3,browtint=(.4,.36,.33),browgain=3.2,lash=2,iristone=(.75,.8,.9),
   face=f({'oval':.5,'scale-vert-incr':.1},{'scale-incr':.2,'eyefold-angle-down':.3},{'greek-incr':.6,'scale-horiz-decr':.4,'point-width-decr':.4},{'upperlip-volume-decr':.5,'scale-horiz-incr':.15},{'width-decr':.1},{'bones-incr':.8,'inner-decr':.4},{},{NK+'scale-vert-incr':.3}),mood={'mouth-corner-puller':.35}),
 'iris': dict(turned=6,sex='female',age=25,race=mix(caucasian=1),muscle=.45,weight=.4,skin='young_caucasian_female',lash=4,face=f({'oval':.7},{'scale-incr':.6,'height3-incr':.3},{'scale-horiz-decr':.25},{},{'width-decr':.3}),mood={'mouth-corner-puller':.2}),
 # a boy from the forest villages: narrow face, ears that stick out, blond brows, grin
 'leo': dict(turned=8,tilt=4,sex='male',age=19,race=mix(caucasian=1),muscle=.42,weight=.3,skin='young_caucasian_male',tone=(1.05,.97,.95),iris='lightblue',brow=5,browtint=(.24,.15,.075),browgain=2,lash=1,iristone=(.55,.62,.72),
   face=f({'oval':.4,'scale-horiz-decr':.2},{'scale-incr':.35,'height3-incr':.4},{'point-up':.45,'point-width-incr':.35,'greek-decr':.2},{'scale-horiz-incr':.5,'lowerlip-volume-incr':.3},{'width-decr':.25,'prominent-decr':.2},{'inner-decr':.2},{'wing-incr':1,'scale-incr':.4}),mood={'mouth-corner-puller':.85,'eyebrows-*-up':.35}),
 # a doctor without sleep: olive skin, warm tired brown eyes, longer rounded nose, full mouth
 'grace': dict(turned=8,tilt=-3,sex='female',age=48,race=mix(caucasian=.7,african=.3),muscle=.4,weight=.62,skin='middleage_caucasian_female',tone=(.84,.68,.56),relief=.35,iris='brown',brow=11,browtint=(.05,.034,.026),lash=2,
   face=f({'round':.3},{'corner2-down':.7,'bag-incr':.6,'scale-incr':.25},{'scale-horiz-incr':.2,'point-width-incr':.4,'hump-incr':.3},{'lowerlip-volume-incr':.6,'upperlip-volume-incr':.4,'scale-horiz-incr':.15},{},{'volume-incr':.25}),mood={'eyebrows-*-inner-up':.45,'mouth-corner-puller':.3}),
 # the admiral: long northern face, straight strong nose, pale hooded eyes, high cheekbones
 'sigrid': dict(turned=14,sex='female',age=54,race=mix(caucasian=1),muscle=.55,weight=.42,skin='middleage_caucasian_female',tone=(1.04,.97,.94),relief=.4,iris='ice',brow=4,browtint=(.3,.215,.125),browgain=2.4,lash=1,iristone=(.55,.66,.78),
   face=f({'rectangular':.45,'scale-vert-incr':.15},{'corner2-up':.35,'height2-decr':.25,'eyefold-angle-down':.4},{'greek-incr':.9,'scale-vert-incr':.2,'width1-incr':.2},{'scale-horiz-incr':.3,'upperlip-volume-decr':.4},{'width-incr':.2,'prominent-incr':.3},{'bones-incr':.8,'inner-decr':.4}),mood={'eyebrows-*-down':.2,'mouth-compression':.12}),
}
CAST = {
 'kc-player': (commander_kc,'kc',dict(R,**FACES['kc-player'],zoom=1.27,rise=0.44)),
 'moc': (moc,'kc',dict(L,**FACES['moc'],zoom=1.30,rise=0.19)),
 'thao': (thao,'kc',dict(L,**FACES['thao'],zoom=1.35,rise=0.25)),
 'cuong': (cuong,'kc',dict(L,**FACES['cuong'],zoom=1.27,rise=0.36)),
 'tram': (tram,'kc',dict(L,**FACES['tram'],zoom=1.27,rise=0.32)),
 'sa': (sa,'kc',dict(L,**FACES['sa'],zoom=1.35,rise=0.13)),
 'hai': (hai,'kc',dict(L,**FACES['hai'],zoom=1.24,rise=0.47)),
 'pao': (pao,'kc',dict(L,**FACES['pao'],zoom=1.27,rise=0.36)),
 'nguyet': (nguyet,'kc',dict(L,**FACES['nguyet'],zoom=1.30,rise=0.25)),
 'nhien': (nhien,'kc',dict(L,**FACES['nhien'],zoom=1.37,rise=0.12)),
 'varo': (varo,'kc',dict(L,**FACES['varo'],zoom=1.30,rise=0.33)),
 'ld-player': (commander_ld,'ld',dict(R,**FACES['ld-player'],zoom=1.32,rise=0.24)),
 'claire': (claire,'ld',dict(L,**FACES['claire'],zoom=1.30,rise=0.27)),
 'brandt': (brandt,'ld',dict(L,**FACES['brandt'],zoom=1.27,rise=0.34)),
 'elara': (elara,'ld',dict(L,**FACES['elara'],zoom=1.37,rise=0.10)),
 'iris': (iris,'ld',dict(L,**FACES['iris'],zoom=1.40,rise=-0.05)),
 'leo': (leo,'ld',dict(L,**FACES['leo'],zoom=1.24,rise=0.45)),
 'grace': (grace,'ld',dict(L,**FACES['grace'],zoom=1.35,rise=0.11)),
 'sigrid': (sigrid,'ld',dict(L,**FACES['sigrid'],zoom=1.30,rise=0.35)),
}
# What somebody wears for a part of the story only.
for name,of,fn,more in (('cuong-soldier','cuong',cuong_soldier,{}),('nhien-camp','nhien',nhien_camp,dict(grime=.7))): CAST[name] = (fn,CAST[of][1],dict(CAST[of][2],**more))
if __name__ == '__main__':
    people.DATA = sys.argv[1]; W,H,S = map(int,sys.argv[2:5]); b = Base()
    for name in sys.argv[5:]:
        fn,side,who = CAST[name]; clear(); who = dict(who,name=name); P = Person(b,who)
        try: fn(P); body(P,P.paint); shoot(P,f'out/{name}.png',W,H,S,side)
        except Exception: import traceback; print('FAIL',name); traceback.print_exc()
