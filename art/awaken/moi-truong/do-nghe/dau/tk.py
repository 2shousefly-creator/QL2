import json,sys,collections as C
R=[json.loads(l) for l in open(sys.argv[1]) if l.startswith('{')]
def new(r): return 1 if r['ai']=='cu-moi' else 0
def sc(r): i=new(r); w=r['win']; return .5 if w==.5 else float(w==i)
def sh(r): i=new(r); return r['w'][i]/(sum(r['w']) or 1)
def line(k,l): n=len(l); print(f"{k:12} {n:3} trận  điểm bot mới {100*sum(map(sc,l))/n:5.1f}%  phần sức còn lại {100*sum(map(sh,l))/n:5.1f}%  gò mới/cũ {sum(r['hill'][new(r)] for r in l)/n:4.1f}/{sum(r['hill'][1-new(r)] for r in l)/n:4.1f}%  kẹt {sum(r['kep'] for r in l)}  nghĩ mới/cũ {sum(r['nao'][new(r)] for r in l)/n:.2f}/{sum(r['nao'][1-new(r)] for r in l)/n:.2f} ms/s  phía 0 thắng {100*sum(1 if r['win']==0 else .5 if r['win']==.5 else 0 for r in l)/n:.0f}%")
g=C.defaultdict(list)
for r in R: g[r['layout']].append(r); g['phe '+('ld' if (new(r)==1)==(r['faction']=='kc') else 'kc')].append(r)
for k,l in g.items(): line(k,l)
if R: line('TỔNG',R)
for ai in ('cu-moi','moi-cu'):
    l=[r for r in R if r['ai']==ai]
    if l: line(ai,l)
import math
d=[sh(r)-.5 for r in R]; m=sum(d)/len(d); s=math.sqrt(sum((x-m)**2 for x in d)/len(d)/len(d)); print(f"phần sức: {100*(m+.5):.1f}% ± {100*s:.1f}")
