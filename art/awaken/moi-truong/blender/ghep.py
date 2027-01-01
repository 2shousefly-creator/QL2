"""python3 ghep.py <atlas gốc: jungle|plains|desert|snow> <thư mục ra> <thư mục render>...  – thay sprite mới vào atlas cũ."""
import sys, os, json, shutil, numpy as np
from PIL import Image
base, out, *srcs = sys.argv[1:]
R='/home/user/QL2/'; old=R+'public/games/awaken/nature/'+base+'/'
code=open(R+'art/awaken/blender/pack_nature.py').read(); code=code[:code.index("ground()\nif TILES_ONLY")]
sys.argv=['x','/tmp',out.rstrip('/')+'/'+base if False else out]; g={'__name__':'p'}
code=code.replace("BIOME = os.path.basename(os.path.normpath(OUT))",f"BIOME = '{base}'"); exec(code,g)
os.makedirs(out,exist_ok=True)
A=json.load(open(old+'atlas.json')); P=np.asarray(Image.open(old+'plants.webp').convert('RGBA')); H=np.asarray(Image.open(old+'shade.webp').convert('L'))
art,shade,info={}, {}, {}
for n,t in A['sprites'].items():
    x,y,w,h,x0,y0,ww,hh,top,u,v,side,reach=t
    art[n]=P[y:y+h,x:x+w]; shade[n]=(reach,H[v:v+side,u:u+side]); info[n]=(x0,y0,ww,hh,top)
for src in srcs:
    only=None
    if ':' in src: src,only=src.split(':'); only=tuple(only.split(','))
    for f in sorted(os.listdir(src)):
        if not f.endswith('.json') or only and not f.startswith(only): continue
        n=f[:-5]
        if not os.path.exists(f'{src}/{n}-shade.png'): continue
        i=json.load(open(f'{src}/{f}')); im=Image.open(f'{src}/{n}.png')
        rgb,al=g['shrink'](im,(round(im.width/i['fold']),round(im.height/i['fold'])))
        rgb=g['grade']((rgb*255).astype(np.uint8),.5 if n.startswith(('cliff','outcrop','boulder','pebble')) else 1)/255
        rgb=rgb*g['GAIN'].get(n.rstrip('0123456789'),.95 if base=='jungle' else 1)
        art[n]=(np.concatenate([g['bleed'](rgb,al),al[...,None]],-1)*255+.5).astype(np.uint8)
        s=Image.open(f'{src}/{n}-shade.png').split()[-1]; reach=s.width/48; side=round(reach*24); shade[n]=(reach,np.asarray(s.resize((side,side),Image.LANCZOS)))
        info[n]=tuple(i[k] for k in ('x0','y0','w','h','top'))
W,SW=3072,1024
sp,h=g['shelves']({n:(a.shape[1],a.shape[0]) for n,a in art.items()},W); sheet=np.zeros((h,W,4),np.uint8)
for n,a in art.items(): x,y=sp[n]; sheet[y:y+a.shape[0],x:x+a.shape[1]]=a
Image.fromarray(sheet).save(out+'/plants.webp',quality=84,alpha_quality=88,method=4,exact=True)
pl,d=g['shelves']({n:a.shape[::-1] for n,(_,a) in shade.items()},SW); dark=np.zeros((d,SW),np.uint8)
for n,(_,a) in shade.items(): x,y=pl[n]; dark[y:y+a.shape[0],x:x+a.shape[1]]=a
Image.fromarray(dark).convert('RGB').save(out+'/shade.webp',quality=76,method=4)
T={n:[*sp[n],art[n].shape[1],art[n].shape[0],*(round(q,3) for q in info[n][:4]),round(info[n][4],2),*pl[n],shade[n][1].shape[0],round(shade[n][0],2)] for n in A['sprites']}
json.dump({'width':W,'height':h,'sprites':T},open(out+'/atlas.json','w'),separators=(',',':'))
for k in ('field','track','grove'): shutil.copy(old+k+'.webp',out+'/'+k+'.webp')
print(out,len(T),h,d,os.path.getsize(out+'/plants.webp')//1024,'KB')
