# Three grey sheets per file, one under the other: lit smoke, heat, coverage.
#   pack.py <folder with npy> <out folder>
import numpy as np, sys, os
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
W=2048
# Kind, tile, columns, top. The tops of the second file go on from the first.
PLAN={'volumes':(1792,[('blast',192,10,0),('air',128,16,768),('splash',128,16,1024),('puff',128,16,1280),('flame',128,16,1536)]),
      'impacts':(1600,[('hit',160,12,0),('dirt',160,12,320),('sparks',160,12,640),('fan',160,12,960),('clods',160,12,1280)])}
for name,(H,plan) in PLAN.items():
    # Only a sheet all of whose kinds were made anew is written.
    if not all(os.path.exists(f'{src}/{k}.npy') for k,*_ in plan): continue
    im=np.zeros((H*3,W),np.uint8)
    for k,p,cols,y in plan:
        a=np.load(f'{src}/{k}.npy').astype(np.float32); al=a[...,2]
        # Unmultiply so that light and heat stay smooth across soft edges.
        m=np.maximum(al,.02); L=np.clip(a[...,0]/m/1.3,0,1); H_=np.clip(a[...,1]/m/1.5,0,1)
        edge=np.minimum(np.linspace(0,1,p)*10,np.linspace(1,0,p)*10).clip(0,1); al=al*np.minimum.outer(edge,edge)
        for i in range(len(a)):
            yy,xx=y+i//cols*p,i%cols*p
            for c,ch in enumerate((L[i],H_[i],al[i])): im[c*H+yy:c*H+yy+p,xx:xx+p]=(np.clip(ch,0,1)*255+.5).astype(np.uint8)
    f=f'{out}/{name}.webp'; Image.fromarray(im).save(f,quality=80,method=6); print(name,im.shape,os.path.getsize(f))
