# loat.py <build> <file việc .py> [lọc] : chạy 4 việc một lúc, mỗi việc tối đa 58 giây
import sys,json,subprocess,runpy,concurrent.futures as cf
S='/duong/dan/nhap'; V=runpy.run_path(sys.argv[2])['V']; loc=sys.argv[3].split(',') if len(sys.argv)>3 else None
if loc: V=[v for v in V if any(s[0].split('/')[-1].split('.')[0].rsplit('-',1)[0] in loc or v.get('k') in loc for s in v['s'])]
def chay(v):
    v={k:x for k,x in v.items() if k!='k'}
    try: r=subprocess.run(['node','mt/chup.cjs',sys.argv[1],json.dumps(v)],cwd=S,capture_output=True,text=True,timeout=75); o=r.stdout+r.stderr
    except subprocess.TimeoutExpired: o='QUÁ GIỜ '+json.dumps(v)[:200]
    return '\n'.join(l[:220] for l in o.split('\n') if l.strip() and not any(t in l for t in ('proxy','quanlo','README','If a host')))
with cf.ThreadPoolExecutor(4) as ex:
    for o in ex.map(chay,V): print(o)
