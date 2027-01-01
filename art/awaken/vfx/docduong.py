import json,glob,math,sys
def doc(d):
    o={}
    for f in glob.glob(f'bay/{d}/way-*.json'): o.update(json.load(open(f)))
    return o
def so(w):
    q=w['way']; n=len(q)
    if n<3: return None
    l=max(1,round(n*.07)); ang=lambda a,b: math.degrees(math.atan2(b[2]-a[2],math.hypot(b[1]-a[1],b[3]-a[3]) or 1e-6))
    ys=[p[2] for p in q]; xs=[p[3] for p in q]; base=[p[3]-(q[0][3]+(q[-1][3]-q[0][3])*i/(n-1)) for i,p in enumerate(q)]
    # ngóc lên sau khi đã thấp hơn: lõm
    mn=ys.index(min(ys[:max(2,int(n*.8))])); dip=min(ys[0],max(ys[mn:]))-ys[mn]
    return dict(far=w['far'],t=q[-1][0],top=max(ys),y0=ys[0],y1=ys[-1],up=round(ang(q[0],q[l])),down=round(ang(q[-1-l],q[-1])),lat=round(max(map(abs,base)),2),dip=round(dip,2),dipat=round(q[mn][1]/w['far'],2))
if __name__=='__main__':
    for d in sys.argv[1:]:
        print('==',d)
        for k,w in doc(d).items():
            r=so(w); print(k.ljust(12),' '.join(f'{a}={b}' for a,b in r.items()) if r else 'NGAN')
