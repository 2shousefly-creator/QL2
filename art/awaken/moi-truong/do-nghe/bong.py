import subprocess,os,sys,concurrent.futures as cf
S='/duong/dan/nhap'; B=sys.argv[1]; loc=sys.argv[2].split(',') if len(sys.argv)>2 else None
V=[('motmau',6,'motmau','bongcay'),('bongcay',6,'motmau,bongcay,mep,o','bongcay'),('bongcay2',65,'motmau,bongcay,mep,o','bongcay'),('bongla',6,'motmau,bongla,mep,bongcay','bongla'),('mep',6,'mep,o','xe'),
('nha',6,'mep,o,motmau,bongcay','nha'),('cot',3,'cot','cot'),('bui-cat',33,'bui','doan'),('bui-dat',6,'bui','doan'),('bui-tuyet',45,'bui','doan'),('quat',33,'bui','quat'),('tram',33,'tram','tram'),('tram2',6,'tram','tram')]
T=[(f'{t}-{ab}',m,n,c) for t,m,co,c in V if not loc or t in loc for ab,n in (('a',''),('b',co))]
def chay(t):
    ten,m,n,c=t
    try: r=subprocess.run(['node','mt/canh.cjs',B,str(m),f'{S}/bc3/tam/{ten}',c],cwd=S,env={**os.environ,'N':n},capture_output=True,text=True,timeout=110); o=r.stdout+r.stderr
    except subprocess.TimeoutExpired: return 'QUÁ GIỜ '+ten
    p=f'{S}/bc3/tam/{ten}-{c}.jpg'
    if os.path.exists(p): os.replace(p,f'{S}/bc3/goc/{ten}.jpg'); return 'ok '+ten
    return 'HỎNG '+ten+' '+o[:300]
os.makedirs(S+'/bc3/tam',exist_ok=True)
with cf.ThreadPoolExecutor(4) as ex:
    for o in ex.map(chay,T): print(o,flush=True)
print('xong')
