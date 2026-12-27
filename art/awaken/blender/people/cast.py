# The people in the story, one function each. Needs bpy, numpy, scipy, Pillow.
#   python cast.py <ara3d-data/assets> 480 600 72 moc thao ...   -> out/<name>.png
#   python web.py out public/games/awaken/people               -> the pictures in the game
import sys, people
from gear import *
A = {'asian':1}; C = {'caucasian':1}; F = {'african':1}
RED = (.30,.035,.025); RUST = (.24,.075,.04); OLIVE = (.13,.11,.055); BROWN = (.13,.075,.045); SAND = (.52,.38,.23); NAVY = (.02,.045,.11); WHITE = (.72,.76,.8); BLUE = (.03,.13,.42); STEEL = (.33,.37,.42); DARK = (.03,.033,.04)
def base(P, eye='brown', brow=1, tint=(.04,.03,.025), lash=1, paint=None, gain=1.6): P.paint = paint; eyes(P,eye); brows(P,brow,tint,gain); lashes(P,lash)

def moc(P):
    outfit(P,'male_casualsuit01',(.16,.10,.065),gain=1.7,dirt=.45,normal=1.3); base(P,'brown',5,(.62,.6,.56))
    P.beard((.72,.7,.66),1.05,9000,full=False,moustache=False,chin=1.5,curl=.1,droop=.6,clump=.7,radius=.0042); P.beard((.72,.7,.66),.42,5000,full=False,chin=0,curl=.08,droop=1.3,clump=.45,radius=.004)
    y = P.eye[1]+.6; wrap = cloth((.30,.035,.028),scale=.8,weave=26,dirt=.35,bump=.35,fold=.5)
    P.lathe('wrap',y,[(1.0,.05,-.16),(1.0,.14,-.06),(1.0,.16,.05),(1.0,.11,.11),(1.0,.17,.17),(1.0,.17,.28),(1.0,.11,.34),(1.0,.15,.4),(1.0,.12,.5),(1.0,.02,.54)],wrap,tilt=.16,fn=lambda v,a,k:v+np.stack([0*a,.03*np.sin(a+k*5),0*a],1))
    hair(P,'short04',(.55,.54,.52),1.6); P.coil('scarf',P.neck[1]+.55,rang(),turns=1.6,rad=.27,add=.2,sag=.35,front=.2)
def commander_kc(P):
    outfit(P,'male_casualsuit05',(.19,.05,.035),gain=1.75,dirt=.4,normal=1.3); base(P,'darkbrown',1,paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((-.62,.42,.9),(-.56,.28,.9),(-.5,.16,.9))],6))
    hair(P,'short01',(.02,.016,.014),1.3); P.beard((.03,.022,.018),.032,9000,stub=True,radius=.0026)
    red = rang(); P.coil('scarf',P.neck[1]+.45,red,turns=2.1,rad=.33,add=.24,rise=.3,sag=.42,front=.32,seed=4)
    lea = leather((.10,.05,.028)); P.strap('sling',P.q[P.f].reshape(-1,3)[:0].tolist() or [P.j['clavicle.R.end']+np.array((-.0,.35,.1)),P.j['spine01']+np.array((0,.2,2)),P.j['spine03']+np.array((1.3,-.2,1.6))],.42,lea,off=.32,posed=True)
def thao(P):
    outfit(P,'male_casualsuit01',(.045,.035,.032),gain=1.7,dirt=.15,normal=1.2); base(P,'brown',9,(.05,.035,.03),2); hair(P,'ponytail01',(.035,.024,.02),1.6)
    g = cloth((.17,.16,.075),weave=24,dirt=.3,bump=.35,fold=.35); y = P.eye[1]+.62; cap(P,'boonie',y,g,.15,.14,.14,flat=.12)
    P.lathe('brim',y,[(1,.12,.02),(1,.2,-.01),(1,.36,-.07),(1,.5,-.15),(1,.56,-.2)],g,tilt=.14,thick=.05,fn=lambda v,a,k:v+np.stack([0*a,(1-k)*.0+.05*np.sin(3*a+1)+.03*np.sin(7*a),0*a],1)*1.0)
    P.lathe('ribbon',y,[(1,.13,.03),(1,.17,.05),(1,.17,.15),(1,.13,.17)],cloth((.30,.03,.025),weave=26,dirt=.2),tilt=.14)
    P.coil('scarf',P.neck[1]+.38,rang(),turns=1.35,rad=.25,add=.16,sag=.4,front=.22,seed=8)
    bag = leather((.16,.09,.05)); s = P.j; P.strap('bag',[s['clavicle.L.end']+np.array((-.2,.4,.1)),s['spine01']+np.array((0,.1,2)),s['spine03']+np.array((-1.2,-.3,1.5))],.3,bag,off=.14,posed=True)
def cuong(P):
    outfit(P,'male_casualsuit05',(.105,.095,.05),gain=1.8,dirt=.45,normal=1.4); base(P,'brown',7,paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((.5,.45,.8),(.47,.2,.9),(.5,-.1,.9),(.6,-.42,.9),(.66,-.62,.8))],8))
    P.beard((.035,.026,.022),.1,21000,gray=.04,curl=.14,clump=.3,radius=.0032); hair(P,'culturalibre_hair_02',(.04,.03,.025),1.4)
    red = cloth((.38,.04,.03),weave=22,dirt=.4,bump=.35); P.lathe('band',P.eye[1]+.62,[(1,.04,-.15),(1,.15,-.1),(1,.18,.08),(1,.05,.14)],red,tilt=.12,thick=.04)
    v = cloth((.09,.075,.04),weave=16,rough=.9,dirt=.4,bump=.5); s = P.j
    for k in (-1,1): P.strap('vest',[s['clavicle.L.end' if k > 0 else 'clavicle.R.end']+np.array((-.25*k,.4,-.2)),s['spine01']+np.array((.95*k,.3,2)),s['spine03']+np.array((.95*k,-.3,2))],.5,v,off=.3,posed=True)
def tram(P):
    outfit(P,'male_casualsuit05',(.085,.05,.045),gain=1.8,dirt=.3,normal=1.3); base(P,'brown',6,(.10,.09,.085)); hair(P,'short04',(.19,.18,.175),1.75,.45)
    P.beard((.12,.105,.1),.15,24000,gray=.4,curl=.13,clump=.35,radius=.0034); red = cloth((.23,.02,.02),weave=26,dirt=.3,bump=.3,fold=.6); P.coil('scarf',P.neck[1]+.5,red,turns=2.0,rad=.32,add=.24,rise=.34,sag=.3,front=.25,seed=12)
def sa(P):
    outfit(P,'male_casualsuit01',(.27,.14,.07),gain=1.6,dirt=.35,normal=1.2); base(P,'brown',9,(.03,.022,.018),4); a = P.az(P.p); y = P.p[:,1]; e = P.eye[1]; m = P.mouth
    ok = (P.wh > .02)|(y > P.neck[1]-.3); face = np.interp(np.abs(a),[0,40,58,64],[.46,.38,.1,-.35]); low = np.interp(np.abs(a),[0,30,50,62],[m[1]-.72,m[1]-.6,m[1]-.1,e-.35]); inside = (np.abs(a) < 63)&(y < e+face)&(y > low)&(P.p[:,2] > P.mid[2])
    red = rang((.36,.03,.025),(.66,.55,.40),.2,.35,.35,.6); P.drape('shemagh',P.used&ok&~inside&(np.abs(P.p[:,0]) < 1.9)&(y > P.neck[1]-.55),lambda v:.16+.12*np.clip((P.eye[1]-v[:,1])/1.2,0,1),red,smooth=26,thick=.06,wave=lambda v,p:v+.05*np.sin(v[:,1:2]*7+v[:,0:1]*3)*np.array([1,0,1]))
    P.coil('fold',P.neck[1]+.45,red,turns=1.5,rad=.34,add=.3,sag=.35,front=.3,seed=21)
def hai(P):
    outfit(P,'male_casualsuit01',(.055,.04,.036),gain=1.7,dirt=.3,normal=1.2); base(P,'brown',10,(.05,.04,.035)); P.beard((.06,.05,.045),.15,4200,full=False,chin=0,gray=.15,radius=.0034,clump=.35)
    P.beard((.05,.04,.036),.028,6000,stub=True,radius=.0024,moustache=False,gray=.1); hair(P,'culturalibre_hair_02',(.05,.04,.036),1.4); y = P.eye[1]+.66; st = straw()
    P.lathe('non',y,[(1.32,.52,-.12),(1.32,.5,-.1),(1.14,.42,.05),(.94,.34,.22),(.73,.26,.40),(.5,.17,.60),(.26,.08,.80),(.08,.02,.95),(.005,0,1.0)],st,tilt=.12,thick=.035)
    a = P.p[P.ears]; r = rang(step=.12)
    for k in (-1,1): e = a[a[:,0]*k > 0].mean(0); P.strap('tie',[e+np.array((.22*k,.75,.25)),e+np.array((.07*k,-.1,.3)),e+np.array((-.12*k,-.72,.42)),np.array((.12*k,P.mouth[1]-.86,P.mouth[2]-.36))],.14,cloth((.33,.035,.03),weave=26),thick=.03,snap=False,bone='head')
    P.coil('scarf',P.neck[1]+.3,r,turns=1.3,rad=.22,add=.13,sag=.35,front=.15,seed=3)
def pao(P):
    outfit(P,'male_casualsuit05',(.10,.028,.03),gain=1.7,dirt=.35,normal=1.4); base(P,'brown',5,(.2,.18,.17)); P.beard((.24,.22,.21),.5,5200,full=False,chin=1.6,gray=.45,curl=.12,clump=.6,droop=.7,radius=.004); P.beard((.12,.1,.09),.03,6000,stub=True,radius=.0024,moustache=False,gray=.4)
    y = P.eye[1]+.6; lea = leather((.12,.065,.04)); cap(P,'hat',y,lea,.16,.2,.05)
    r = P.ring(y,240,.05); a = 2*math.pi*np.arange(240)/240; V = []; N = []
    for h in np.linspace(-.22,.42,12):
        b = .2*math.sqrt(max(0,1-((h-.1)/.34)**2)); d = np.stack([np.sin(a),0*a,np.cos(a)],1); V.append(np.stack([np.sin(a)*(r+.1+b),np.full(240,y+h)+.05*np.cos(a),P.mid[2]+np.cos(a)*(r+.1+b)],1)); N.append(d+np.array([0,(h-.1)*2,0]))
    for k in (-1,1):  # flaps over the ears
        for h in np.linspace(-1.25,-.2,16):
            for q in np.linspace(66,122,12): t = math.radians(q*k); R = np.interp(q%360,np.arange(240)*1.5,r)+.2; V.append(np.array([[math.sin(t)*R*(1+.08*(h+.7)),y+h,P.mid[2]+math.cos(t)*R]])); N.append(np.array([[math.sin(t),-.2,math.cos(t)]]))
    P.fur(P.carry(np.concatenate(V)),np.concatenate(N)@np.array(P.w['head'])[:3,:3].T,(.17,.12,.09),.26,42000,curl=.2,clump=.45,droop=.3,radius=.006)
    neck = []; nn = []
    for t in np.linspace(0,2*math.pi,200):
        f = max(0,math.cos(t))
        for g in np.linspace(0,2*math.pi,14): c0 = np.array([math.sin(t)*1.02,P.neck[1]-.02-.5*f,P.neck[2]-.02+math.cos(t)*.98+.2*f]); d = np.array([math.sin(t)*math.cos(g),math.sin(g),math.cos(t)*math.cos(g)]); neck.append(c0+d*.24); nn.append(d)
    P.fur(P.carry(neck,'neck01'),np.array(nn)@np.array(P.w['neck01'])[:3,:3].T,(.21,.15,.11),.32,46000,seed=9,curl=.2,clump=.45,droop=.3,radius=.006)
def nguyet(P):
    silk = cloth((.23,.012,.018),second=[((.62,.36,.08),.66)],scale=6.5,weave=30,rough=.78,dirt=.1,bump=.3,fold=.4); y = P.p[:,1]; base(P,'brown',9,(.03,.022,.018),2); hair(P,'rehmanpolanski_hair_bun_brown',(.022,.016,.014),1.5)
    P.drape('aodai',P.used&(y < P.neck[1]+.62)&(y > P.neck[1]-5.2)&(P.wh < .4)&(np.abs(P.p[:,0]) < 6.4),.07,silk,smooth=14,thick=.04)
    g = plate((.75,.42,.09),rough=.25,metal=1,wear=.05,edge=(.9,.6,.2),scratch=.03); collar(P,silk,g,.3,1.5,.07,-.2)
    gold = cloth((.50,.22,.025),weave=30,rough=.42,dirt=.08,bump=.2,fold=.25); red = cloth((.26,.015,.02),weave=30,rough=.45,dirt=.05,bump=.2); y0 = P.eye[1]+.66
    for i in range(7): t = i/6; P.lathe('vanh%d' % i,y0,[(1,.10+.27*t,-.05+.16*t),(1,.17+.27*t,-.06+.16*t),(1,.21+.27*t,.02+.16*t),(1,.17+.27*t,.12+.16*t),(1,.08+.27*t,.13+.16*t)],red if i in (0,6) else gold,tilt=.3,thick=.03)
    ear = P.p[P.ears]
    for k in (-1,1): e = ear[ear[:,0]*k > 0]; lo = e[e[:,1].argmin()]; solid('drop','ball',lo+np.array((.05*k,-.06,.03)),(.13,.2,.13),plate((.05,.32,.18),rough=.12,wear=0,scratch=0,coat=1),(0,0,0),P.w['head']); solid('cap','ball',lo+np.array((.05*k,.05,.03)),(.09,.07,.09),g,(0,0,0),P.w['head'])
def nhien(P):
    outfit(P,'female_casualsuit01',(.26,.07,.05),gain=1.5,dirt=.3,normal=1.2); base(P,'brown',9,(.045,.03,.025),2); hair(P,'toigo_blunt_bob_with_bangs',(.04,.028,.024),1.5)
    k = plate((.05,.05,.055),rough=.5,wear=.3); r = plate((.45,.04,.03),rough=.4,wear=.25); e = P.p[P.ears]
    for s in (-1,1): c = e[e[:,0]*s > 0].mean(0)+np.array((.17*s,.02,.0)); solid('cup','cyl',c,(.62,.62,.24),k,(0,0,90),P.w['head'],.06); solid('cap','cyl',c+np.array((.13*s,0,0)),(.4,.4,.05),r,(0,0,90),P.w['head'],.02)
    c = e.mean(0); n = 40; t = np.linspace(-math.pi*.5,math.pi*.5,n); R = abs(e[:,0]).max()+.12; top = P.top-c[1]+.17; P.strap('bow',np.stack([np.sin(t)*R,c[1]+.1+np.cos(t)*top*1.02,np.full(n,c[2])],1),.2,k,thick=.08,snap=False,bone='head',n=60)
    a = e[e[:,0] > 0].mean(0); P.strap('boom',[a+np.array((.2,-.2,.1)),a+np.array((.14,-.75,.7)),P.mouth+np.array((.42,-.12,.36))],.055,k,thick=.05,snap=False,bone='head'); solid('mic','ball',P.mouth+np.array((.36,-.12,.38)),(.2,.15,.15),k,(0,0,0),P.w['head'])
def varo(P):
    outfit(P,'toigo_male_double-breasted_suit',(.03,.034,.055),gain=1.45,dirt=.05,rough=.6); base(P,'ice',6,(.4,.39,.38),paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((.42,.62,.8),(.38,.36,.9),(.34,.12,.9),(.36,-.16,.9),(.4,-.36,.9))],8)); hair(P,'short04',(.46,.46,.47),1.7,.35)
    col = cloth((.02,.022,.03),weave=30,dirt=.05,rough=.6); gold = plate((.72,.45,.12),rough=.22,metal=1,wear=.05,edge=(.95,.7,.3),scratch=.03); red = cloth((.35,.02,.025),weave=30,dirt=.05)
    s = P.j
    for i in range(4): x = s['spine01']+np.array((.55+.32*(i%3),.55-.36*(i//3),1.7)); pin(P,x,gold,.22,red if i%2 else None)
    for k in (-1,1): epaulette(P,k,plate((.05,.06,.1),wear=.05),gold)
def collar(P, mat, trim=None, high=.5, open=16, add=.1, low=-.08):
    y = P.neck[1]+.2+low; A_ = np.linspace(open,360-open,80); r = []
    for a in A_: d = Vector((math.sin(math.radians(a)),0,math.cos(math.radians(a)))); o = Vector((0,y+.25,P.neck[2]+.18)); h = P.bvh.ray_cast(o+d*3,-d,6)[0]; r.append(min(.8,(h-o).length)+add if h else .7)
    r = np.array(r); r = np.convolve(np.pad(r,3,'edge'),np.ones(7)/7,'valid'); rows = []
    H = [-.35,-.15,.1,.35,high-.05,high]
    for i,h in enumerate(H): f = np.cos(np.radians(A_)); rows.append(np.stack([np.sin(np.radians(A_))*(r+(.12 if open > 5 else -.16)*(i < 1)+.05*(1-i/5)),y+h-.22*np.clip(f,0,1)-.0*h,P.neck[2]+.18+f*(r+.05*(1-i/5)-(.2 if open <= 5 else 0)*(i < 1))+.1*(1-i/5)],1))
    n = len(A_); f = [[i*n+k,i*n+k+1,(i+1)*n+k+1,(i+1)*n+k] for i in range(len(H)-1) for k in range(n-1)]; o = mesh('collar',P.carry(np.concatenate(rows),'neck01'),f,mat=mat); shell(o,.09,1); refine(o,2)
    if trim: P.strap('edge',rows[-1][::4]+np.array((0,.03,0)),.07,trim,thick=.05,snap=False,bone='neck01',n=120)
def pin(P, x, mat, size=.24, ribbon=None):
    h,n,_,_ = P.pbvh.find_nearest(Vector(x)); h = np.array(h+n*.3); q = Vector(n).to_track_quat('Z','Y').to_matrix().to_4x4(); M = Matrix.Translation(Vector(h))@q
    if ribbon: solid('ribbon','box',(0,.2,0),(.2,.26,.05),ribbon,(0,0,0),M,.01)
    solid('pin','cyl',(0,-.05 if ribbon else 0,.03),(size,.06,size),mat,(90,0,0),M,.015); solid('pin2','cyl',(0,-.05 if ribbon else 0,.07),(size*.55,.05,size*.55),mat,(90,0,0),M,.012)
def epaulette(P, k, mat, trim):
    n = 'L' if k > 0 else 'R'; a = P.j['clavicle.'+n]; b = P.j['clavicle.'+n+'.end']; d = b-a; up = Vector((0,1,0))
    top = lambda t,z: (lambda h: h if h else Vector(a+d*t))(P.pbvh.ray_cast(Vector(a+d*t+np.array((0,1.1,z))),-up,4)[0])
    rows = []
    for t in np.linspace(.6,1.16,9): rows.append([np.array(top(t,z))+np.array((0,.3-.02*abs(z)*3,0)) for z in np.linspace(-.3,.3,5)])
    v = np.array(rows).reshape(-1,3); f = [[i*5+q,i*5+q+1,(i+1)*5+q+1,(i+1)*5+q] for i in range(8) for q in range(4)]
    o = mesh('ep',v,f,mat=mat); shell(o,.09,0); refine(o,2)
    for q in (0,4): P.strap('ep2',[r[q]+np.array((0,.06,0)) for r in rows],.07,trim,thick=.05,snap=False,up=(0,1,0))
    for i in (3,5,7): c = rows[i][2]+np.array((0,.09,0)); solid('star','cyl',c,(.2,.05,.2),trim,(0,0,-8*k),None,.015)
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
    for s in (-1,1): c = e[e[:,0]*s > 0].mean(0)+np.array((.12*s,.05,-.02)); solid('cup','cyl',c,(.5,.5,.18),shellm,(0,0,90),P.w['head'],.05); solid('lit','cyl',c+np.array((.1*s,0,0)),(.26,.26,.03),light,(0,0,90),P.w['head'],.01)
    a = e[e[:,0] > 0].mean(0); P.strap('boom',[a+np.array((.14,-.15,.12)),a+np.array((.08,-.72,.75)),P.mouth+np.array((.5,-.1,.3))],.05,shellm,thick=.05,snap=False,bone='head')
def commander_ld(P):
    w = plate((.62,.66,.72),rough=.35,wear=.22,edge=(.4,.42,.45),coat=.3); n = plate((.03,.10,.32),rough=.35,wear=.2,coat=.3); l = glow((.15,.55,1),9); armour(P,w,n,l); base(P,'blue',1,(.07,.045,.03)); hair(P,'short01',(.10,.065,.04),1.4); headset(P,plate((.06,.065,.075),wear=.15),l)
def claire(P):
    outfit(P,'toigo_female_suit',None,dirt=.05,rough=.7) if False else outfit(P,'toigo_female_double-breasted_suit',(.62,.68,.75),gain=1.5,dirt=.04,rough=.65); base(P,'green',9,(.17,.075,.035),2); hair(P,'toigo_curled_under_bob',(.30,.095,.035),1.5)
    fr = plate((.03,.05,.09),rough=.25,wear=.0,scratch=.0); gl = Mat('glass'); gl.set(Base_Color=(.75,.88,1),Alpha=.12,Roughness=.03,Specular_IOR_Level=.8)
    e = P.p[P.b.meta['joints']['eye.L____head']].mean(0); z = P.p[P.used&(np.abs(P.p[:,0]-e[0]) < .16)&(np.abs(P.p[:,1]-e[1]) < .3)][:,2].max()+.05; pass
    for s in (-1,1):
        t = np.linspace(0,2*math.pi,33); c = np.array((e[0]*s*1.05,e[1]-.03,z)); pts = np.stack([c[0]+.31*np.cos(t),c[1]+.22*np.sin(t)*(1+.12*np.cos(2*t)),c[2]-.12*np.abs(np.cos(t)*.36+(c[0]-0)*1.0*np.sign(s)*s*0)],1)
        P.strap('rim',pts,.03,fr,thick=.028,snap=False,bone='head',n=70,up=(0,0,1)); P.strap('arm',[(s*(e[0]*1.05+.3),c[1]+.06,z-.03),(s*.70,c[1]+.07,z-.28),(s*.76,c[1]+.08,z-.5)],.035,fr,thick=.025,snap=False,bone='head')
    P.strap('bridge',[(-.1,e[1]+.05,z+.02),(0,e[1]+.08,z+.05),(.1,e[1]+.05,z+.02)],.05,fr,thick=.035,snap=False,bone='head',up=(0,0,1))
    pin(P,P.j['spine01']+np.array((.85,.55,1.6)),glow((.12,.5,1),4),.2)
def brandt(P):
    outfit(P,'male_casualsuit05',(.055,.08,.135),gain=1.7,dirt=.2,normal=1.3); base(P,'bluegreen',10,(.16,.10,.06)); P.beard((.22,.13,.075),.26,9000,full=False,chin=0,droop=.35,radius=.0038,clump=.45)
    P.beard((.16,.1,.06),.028,9000,stub=True,moustache=False,radius=.0026); hair(P,'culturalibre_hair_02',(.15,.09,.05),1.4)
    h = cloth((.04,.055,.085),weave=12,rough=.75,dirt=.15,bump=.5); y = P.eye[1]+.58; pad = lambda v,a,k:v+np.stack([np.sin(a)*.05*np.abs(np.sin(a*4)),0*a,np.cos(a)*.05*np.abs(np.sin(a*4))],1)
    cap(P,'helm',y,h,.17,.12,.12,fn=pad)
    k = plate((.10,.12,.15),wear=.3); P.lathe('gog',y+.2,[(1,.24,-.06),(1,.26,.0),(1,.26,.06),(1,.24,.1)],leather((.03,.03,.035)),tilt=.12)
    for s in (-1,1): lens(P,s,y+.36,k)
    headset(P,plate((.05,.06,.08),wear=.25),glow((.15,.55,1),5))
def lens(P, s, y, rim, tint=(.02,.05,.1), add=.22):
    r = P.ring(y,96,.12); a = math.radians(19*s); R = np.interp((19*s)%360,np.arange(97)*3.75,np.append(r,r[0]))+add; c = (math.sin(a)*R,y+.1,P.mid[2]+math.cos(a)*R); g = Mat('lens'); g.set(Base_Color=tint,Roughness=.06,Specular_IOR_Level=.9,Coat_Weight=1,Metallic=.3)
    solid('rim','cyl',c,(.5,.2,.44),rim,(80,19*s,0),P.w['head'],.05); solid('glass','ball',(math.sin(a)*(R+.05),y+.1,P.mid[2]+math.cos(a)*(R+.05)),(.4,.34,.2),g.m,(-10,19*s,0),P.w['head'])
def elara(P):
    outfit(P,'toigo_female_double-breasted_suit',(.025,.045,.105),gain=1.5,dirt=.03,rough=.55); base(P,'blue',3,(.62,.6,.58),2,gain=4.5); hair(P,'toigo_curled_under_bob',(.55,.55,.56),1.35,.35); g = plate((.7,.72,.76),rough=.18,metal=1,wear=0,scratch=.02); pin(P,P.j['spine01']+np.array((.85,.7,1.6)),g,.3)
    e = P.p[P.ears]
    for k in (-1,1): c = e[e[:,0]*k > 0]; lo = c[c[:,1].argmin()]; solid('pearl','ball',lo+np.array((.04*k,-.05,.03)),(.13,.13,.13),plate((.85,.85,.88),rough=.15,wear=0,scratch=0,coat=1),(0,0,0),P.w['head'])
def iris(P):
    w = plate((.75,.85,.95),rough=.3,wear=0,scratch=0); base(P,'lightblue',9,(.3,.5,.6),2); hair(P,'bob02',(.45,.65,.8),1.5); l = glow((.2,.7,1),7); armour(P,w,plate((.2,.45,.75),wear=0),l,shoulders=False)
def leo(P):
    n = plate((.05,.13,.33),rough=.4,wear=.2,coat=.3); w = plate((.66,.69,.74),rough=.35,wear=.2,coat=.3); l = glow((.15,.55,1),7); outfit(P,'male_casualsuit05',(.085,.115,.18),gain=1.7,dirt=.12,normal=1.3); base(P,'blue',1,(.24,.16,.08)); hair(P,'short01',(.42,.28,.13),1.5)
    y = P.eye[1]+.92; k = plate((.09,.1,.12),wear=.25); P.lathe('gog',y+.12,[(1,.16,-.08),(1,.2,-.02),(1,.2,.08),(1,.16,.13)],cloth((.03,.04,.06),weave=14),tilt=.2)
    for s in (-1,1): lens(P,s,y+.3,k,(.05,.18,.35),.24)
    headset(P,k,l); red = cloth((.05,.16,.42),weave=26,dirt=.1,fold=.5); P.coil('scarf',P.neck[1]+.4,red,turns=1.5,rad=.27,add=.2,sag=.35,front=.25,seed=6)
def grace(P):
    outfit(P,'toigo_female_double-breasted_suit',(.66,.70,.74),gain=1.5,dirt=.06,rough=.75); base(P,'bluegreen',3,(.2,.13,.08),2,gain=3); hair(P,'ponytail01',(.17,.10,.055),1.5)
    s = P.j; k = plate((.03,.05,.08),rough=.35,wear=0); m = plate((.6,.62,.66),rough=.2,metal=1,wear=0,scratch=.02); c = np.array([P.neck[0],P.neck[1]-.02,P.neck[2]+.02])
    b = s['neck01']
    for q in (-1,1): P.strap('tube',[b+np.array((.12*q,.25,-1.0)),b+np.array((.98*q,.2,-.1)),s['spine01']+np.array((.78*q,.7,1.8)),s['spine01']+np.array((.5*q,-.2,2)),s['spine03']+np.array((.25*q,.4,2))],.075,k,thick=.075,off=.2,posed=True,n=90)

def sigrid(P):
    outfit(P,'toigo_male_double-breasted_suit',(.02,.036,.085),gain=1.5,dirt=.05,rough=.6); base(P,'lightblue',3,(.46,.34,.2),2,gain=3.6,paint=lambda P,im:scar(P,im,[P.eye+np.array(x) for x in ((-.62,-.3,.8),(-.5,-.42,.9),(-.4,-.58,.9))],6)); hair(P,'rehmanpolanski_hair_bun_brown',(.52,.38,.21),1.5); y = P.eye[1]+.72
    w = cloth((.68,.71,.75),weave=30,rough=.6,dirt=.04,bump=.15); n = cloth((.02,.035,.075),weave=30,rough=.5,dirt=.02); g = plate((.72,.47,.14),rough=.22,metal=1,wear=.03,edge=(.95,.7,.3),scratch=.02)
    P.lathe('band',y,[(1,.09,-.12),(1,.13,0),(1.01,.14,.16),(1.02,.13,.26)],n,tilt=.1); P.lathe('top',y,[(1.02,.13,.24),(1.12,.2,.42),(1.24,.24,.6),(1.2,.22,.7),(.85,.14,.74),(.4,.05,.76),(.02,0,.77)],w,tilt=.2,lean=(0,-.05)); P.visor(y-.1,plate((.012,.014,.02),rough=.12,wear=0,scratch=0,coat=1),reach=.55,drop=.32,tilt=.1,add=.11)
    r = P.ring(y,96,.1); solid('badge','cyl',(0,y+.27,P.mid[2]+r[0]+.25),(.26,.06,.3),g,(82,0,0),P.w['head'],.03); [epaulette(P,k,plate((.03,.05,.1),wear=.03),g) for k in (-1,1)]

L = dict(turn=1); R = dict(turn=-1)
CAST = {
 'kc-player': (commander_kc,'kc',dict(R,sex='male',age=29,race=A,muscle=.72,weight=.44,skin='young_asian_male',grime=.35,tone=(.88,.78,.68),face={'chin/chin-width-incr':.35,'chin/chin-jaw-drop-incr':.2,'cheek/*-cheek-bones-incr':.5,'nose/nose-scale-horiz-incr':.15,'mouth/mouth-lowerlip-volume-incr':.2},mood={'eyebrows-*-down':.35,'mouth-compression':.25})),
 'moc': (moc,'kc',dict(L,zoom=1.18,rise=0.02,sex='male',age=80,race=A,muscle=.38,weight=.3,skin='old_asian_male',tone=(.76,.86,.90),relief=.6,nod=-3,face={'cheek/*-cheek-inner-decr':.8,'cheek/*-cheek-bones-incr':.6,'head/head-age-incr':.7,'eyes/*-eye-bag-incr':.6,'nose/nose-scale-horiz-incr':.4},mood={'mouth-corner-puller':.5,'eye-*-slit':.35})),
 'thao': (thao,'kc',dict(L,zoom=1.2,rise=.04,sex='female',age=24,race=A,muscle=.5,weight=.42,skin='young_asian_female',tone=(.95,.87,.8),face={'head/head-oval':.5,'eyes/*-eye-scale-incr':.4,'mouth/mouth-lowerlip-volume-incr':.25},mood={'mouth-corner-puller':.35,'eyebrows-*-inner-up':.25})),
 'cuong': (cuong,'kc',dict(L,sex='male',age=42,race=A,muscle=.9,weight=.6,skin='middleage_asian_male',grime=.5,tone=(.82,.71,.6),relief=.5,face={'head/head-square':.7,'chin/chin-width-incr':.7,'neck/neck-scale-horiz-incr':.5,'nose/nose-scale-horiz-incr':.5,'cheek/*-cheek-bones-incr':.4},mood={'eyebrows-*-down':.7,'mouth-depression':.2})),
 'tram': (tram,'kc',dict(L,sex='male',age=58,race=A,muscle=.5,weight=.36,skin='middleage_asian_male',tone=(.88,.79,.7),relief=.6,face={'head/head-rectangular':.5,'cheek/*-cheek-inner-decr':.8,'cheek/*-cheek-bones-incr':.7,'eyes/*-eye-bag-incr':.4,'forehead/forehead-scale-vert-incr':.3,'head/head-age-incr':.3},mood={'eyebrows-*-inner-up':.25,'mouth-corner-puller':.12})),
 'sa': (sa,'kc',dict(L,sex='female',age=42,race=A,muscle=.55,weight=.44,skin='middleage_asian_female',tone=(.76,.62,.49),face={'cheek/*-cheek-bones-incr':.8,'chin/chin-prominent-incr':.3,'mouth/mouth-lowerlip-volume-incr':.4,'head/head-diamond':.4},mood={'eyebrows-*-down':.3,'eye-*-slit':.1})),
 'hai': (hai,'kc',dict(L,zoom=1.06,rise=.1,sex='male',age=48,race=A,muscle=.7,weight=.52,skin='middleage_asian_male',grime=.4,tone=(.70,.55,.42),relief=.6,face={'head/head-round':.6,'nose/nose-scale-horiz-incr':.6,'cheek/*-cheek-volume-incr':.4},mood={'mouth-corner-puller':.8,'eye-*-slit':.3})),
 'pao': (pao,'kc',dict(L,zoom=1.14,rise=.02,sex='male',age=60,race=A,muscle=.7,weight=.55,skin='old_asian_male',tone=(.66,.72,.73),relief=.6,face={'head/head-square':.5,'cheek/*-cheek-bones-incr':.8,'nose/nose-scale-horiz-incr':.4,'eyes/*-eye-bag-incr':.4},mood={'eyebrows-*-down':.2,'eye-*-slit':.15})),
 'nguyet': (nguyet,'kc',dict(L,zoom=1.18,rise=.02,sex='female',age=46,race=A,muscle=.45,weight=.42,skin='middleage_asian_female',tone=(1,.93,.87),face={'head/head-oval':.7,'cheek/*-cheek-bones-incr':.4,'neck/neck-scale-vert-incr':.4},mood={'mouth-corner-puller':.4},nod=-3)),
 'nhien': (nhien,'kc',dict(L,zoom=1.22,rise=.0,sex='female',age=20,race=A,muscle=.42,weight=.32,skin='young_asian_female',tone=(.94,.85,.77),face={'head/head-oval':.4,'chin/chin-width-decr':.25,'cheek/*-cheek-inner-decr':.3,'eyes/*-eye-scale-incr':.4},mood={'mouth-corner-puller':.35,'eyebrows-*-up':.25})),
 'varo': (varo,'kc',dict(L,sex='male',age=62,race=C,muscle=.7,weight=.42,skin='old_caucasian_male',tone=(.93,.9,.9),relief=.6,face={'head/head-rectangular':.8,'chin/chin-prominent-incr':.6,'chin/chin-width-incr':.4,'cheek/*-cheek-inner-decr':.9,'cheek/*-cheek-bones-incr':.8,'nose/nose-hump-incr':.7,'nose/nose-scale-horiz-decr':.3,'mouth/mouth-upperlip-volume-decr':.6,'mouth/mouth-lowerlip-volume-decr':.5},mood={'eyebrows-*-down':.8,'mouth-depression':.35,'eye-*-slit':.3},nod=5)),
 'ld-player': (commander_ld,'ld',dict(R,sex='male',age=32,race=C,muscle=.75,weight=.45,skin='young_caucasian_male',tone=(1,.95,.92),face={'chin/chin-width-incr':.4,'chin/chin-jaw-drop-incr':.25,'cheek/*-cheek-bones-incr':.4,'nose/nose-scale-horiz-decr':.25},mood={'eyebrows-*-down':.3,'mouth-compression':.2})),
 'claire': (claire,'ld',dict(L,sex='female',age=33,race=C,muscle=.45,weight=.4,skin='young_caucasian_female',face={'head/head-oval':.6,'nose/nose-scale-horiz-decr':.2,'cheek/*-cheek-bones-incr':.3},mood={'mouth-corner-puller':.55,'eyebrows-*-up':.15})),
 'brandt': (brandt,'ld',dict(L,zoom=1.16,rise=0.1,sex='male',age=45,race=C,muscle=.8,weight=.68,skin='middleage_caucasian_male',relief=.5,face={'head/head-square':.6,'chin/chin-width-incr':.6,'neck/neck-scale-horiz-incr':.5,'nose/nose-volume-incr':.6},mood={'mouth-corner-puller':.3,'eyebrows-right-up':.6,'eyebrows-left-down':.3})),
 'elara': (elara,'ld',dict(L,sex='female',age=64,race=C,muscle=.45,weight=.42,skin='old_caucasian_female',relief=.45,face={'cheek/*-cheek-bones-incr':.6,'head/head-oval':.4,'chin/chin-prominent-incr':.2},mood={'mouth-corner-puller':.35},nod=-2)),
 'iris': (iris,'ld',dict(L,sex='female',age=25,race=C,muscle=.45,weight=.35,skin='young_caucasian_female',face={'head/head-oval':.8,'chin/chin-width-decr':.3,'eyes/*-eye-scale-incr':.3},mood={'mouth-corner-puller':.2},yaw=18)),
 'leo': (leo,'ld',dict(L,zoom=1.16,rise=0.1,sex='male',age=21,race=C,muscle=.6,weight=.4,skin='young_caucasian_male',face={'head/head-oval':.4,'eyes/*-eye-scale-incr':.2},mood={'mouth-corner-puller':.7,'eyebrows-*-up':.4})),
 'grace': (grace,'ld',dict(L,sex='female',age=46,race=C,muscle=.45,weight=.48,skin='middleage_caucasian_female',face={'cheek/*-cheek-bones-incr':.4,'eyes/*-eye-bag-incr':.4,'head/head-oval':.3},mood={'eyebrows-*-inner-up':.4,'mouth-corner-puller':.3})),
 'sigrid': (sigrid,'ld',dict(L,zoom=1.12,rise=0.12,sex='female',age=50,race=C,muscle=.6,weight=.48,skin='middleage_caucasian_female',relief=.5,face={'head/head-rectangular':.4,'chin/chin-prominent-incr':.4,'cheek/*-cheek-bones-incr':.6},mood={'eyebrows-*-down':.2,'mouth-compression':.25})),
}
if __name__ == '__main__':
    people.DATA = sys.argv[1]; W,H,S = map(int,sys.argv[2:5]); b = Base()
    for name in sys.argv[5:]:
        fn,side,who = CAST[name]; clear(); who = dict(who,name=name); P = Person(b,who)
        try: fn(P); body(P,P.paint); shoot(P,f'out/{name}.png',W,H,S,side)
        except Exception: import traceback; print('FAIL',name); traceback.print_exc()
