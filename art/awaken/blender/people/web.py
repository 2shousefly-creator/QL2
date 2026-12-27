# finished pictures -> small transparent webp
import sys,os,glob
from PIL import Image,ImageFilter,ImageEnhance,ImageChops
import numpy as np
src,dst=sys.argv[1],sys.argv[2]; os.makedirs(dst,exist_ok=True); tot=0
for n in 'cuong-soldier nhien-camp kc-player ld-player moc thao cuong tram sa hai pao nguyet nhien varo elara claire brandt leo grace sigrid iris'.split():
    im=Image.open(f'{src}/{n}.png').convert('RGBA')
    if im.size!=(480,600): im=im.resize((480,600),Image.LANCZOS)
    a=np.asarray(im).astype(float)/255; rgb,al=a[...,:3],a[...,3]
    if n=='iris':  # made of light
        g=(rgb*[.3,.59,.11]).sum(-1); g=np.clip((g-.04)*1.25,0,1)**.85; col=np.stack([g**1.7*.75,g**.95*.92,.18+g*.95],-1).clip(0,1)
        y=np.arange(600)[:,None]; line=.80+.20*((y//3)%2); edge=np.asarray(Image.fromarray((al*255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)))/255; rim=np.clip(al-edge,0,1)[...,None]*1.6
        rgb=(col*line[...,None]+rim*np.array([.3,.8,1])).clip(0,1); al=al*(.62+.38*g)*np.clip((600-y)/190,0,1)**.6
    out=Image.fromarray((np.dstack([rgb,al])*255).round().astype('uint8')); out.save(f'{dst}/{n}.webp',quality=86,alpha_quality=90,method=6); tot+=os.path.getsize(f'{dst}/{n}.webp')
print('KB',tot//1024)
