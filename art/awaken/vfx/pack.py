# Three grey sheets, one under the other: lit smoke, heat, coverage.
import numpy as np, sys
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
W,H=2048,1920; plan=[('blast',160,12,0),('air',128,16,640),('dirt',128,16,896),('splash',128,16,1152),('puff',128,16,1408),('flame',128,16,1664)]
im=np.zeros((H*3,W),np.uint8)
for k,p,cols,y in plan:
    a=np.load(f'{src}/{k}.npy').astype(np.float32); al=a[...,2]
    # Unmultiply so that light and heat stay smooth across soft edges.
    m=np.maximum(al,.02); L=np.clip(a[...,0]/m/1.3,0,1); H_=np.clip(a[...,1]/m/1.5,0,1)
    edge=np.minimum(np.linspace(0,1,p)*10,np.linspace(1,0,p)*10).clip(0,1); al=al*np.minimum.outer(edge,edge)
    for i in range(len(a)):
        yy,xx=y+i//cols*p,i%cols*p
        for c,ch in enumerate((L[i],H_[i],al[i])): im[c*H+yy:c*H+yy+p,xx:xx+p]=(ch*255+.5).astype(np.uint8)
Image.fromarray(im).save(out,quality=78,method=6); import os; print(os.path.getsize(out))
