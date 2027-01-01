# Chồng nhiều thời điểm của một viên: nền là khung đầu, mỗi khung sau chỉ lấy vùng quanh viên đạn.
import sys,glob,os,json,numpy as np
from PIL import Image
def chong(d,n,bo=1,r=.045,w=1440,det=1,het=False,cuoi=True):
    pos=json.load(open(f'{d}/{n}-pos.json')); im=[]
    for t,u,v in pos: im.append(Image.open(f'{d}/{n}-{t}.jpg').convert('RGB'))
    h=round(im[0].height*w/im[0].width); a=[np.asarray(i.resize((w,h),Image.LANCZOS),np.float32) for i in im]
    med=np.median(np.stack(a[-9:] if not het else a),0); base=a[0].copy() if not het else med.copy()
    # nửa phía mục tiêu lấy từ các khung cuối cho rõ
    yy,xx=np.mgrid[0:h,0:w]; out=base.copy()
    lon=np.zeros((h,w),np.float32)
    for k in range(0,len(a),bo):
        _,u,v=pos[k]; m=np.ones((h,w),np.float32) if het else np.clip(1.6-np.hypot(xx-u*w,(yy-v*h)*det)/(r*w),0,1)
        df=np.abs(a[k]-base).sum(-1)*m; s=(df>lon)&(df>22); mm=np.minimum(1,m)[s][:,None]
        out[s]=out[s]*(1-mm)+a[k][s]*mm; lon[s]=df[s]
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8))
if __name__=='__main__':
    for n in sys.argv[2:]:
        x=[chong(f'bay/{b}',n,het=n in('qkalibr','qhimars','qpth')) for b in ('qd0','qd1') if os.path.exists(f'bay/{b}/{n}-pos.json')]; o=Image.new('RGB',(1440,x[0].height*len(x)+8),(255,255,255)); [o.paste(q,(0,i*(x[0].height+8))) for i,q in enumerate(x)]; o.save(f'{sys.argv[1]}/c-{n}.jpg',quality=90)
