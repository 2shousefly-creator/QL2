# so.py <cũ.txt> <mới.txt>: so từng màn đã có ở cả hai
import json,sys,collections as C
def L(p): return {(d['phe'],d['man']):d for d in (json.loads(l[l.index('{'):]) for l in open(p) if '{' in l)}
a,b=L(sys.argv[1]),L(sys.argv[2]); ks=sorted(set(a)&set(b),key=lambda k:(k[1],k[0]))
def r(d): return {0:'NGƯỜI',1:'bot  ',2:'hòa  '}.get(d['win'],'chưa ')+f"{d['phut']:5.1f}' x{min(1,d['xong']):4.0%} sức {d['w'][1]/(sum(d['w']) or 1):4.0%} mất {d['lost'][0]:3}/{d['lost'][1]:3} kẹt {d['ket']:3.0%} não {d['nao'][1]:4.1f}"
for k in ks: print(f"{k[0]}{k[1]:3} {a[k]['goal']:8}{a[k]['map']:9}| {r(a[k])} | {r(b[k])}")
def S(d,ks):
    n=len(ks) or 1
    w=[sum(d[k]['win']==s for k in ks)/n for s in (0,1)]
    return f"người {w[0]:4.0%} bot {w[1]:4.0%} xong {sum(min(1,d[k]['xong']) for k in ks)/n:4.0%} sức bot {sum(d[k]['w'][1]/(sum(d[k]['w']) or 1) for k in ks)/n:4.0%} não {sum(d[k]['nao'][1] for k in ks)/n:4.1f}"
for name,f in (('mục tiêu',lambda k:a[k]['goal']),('chục màn',lambda k:f'{k[1]//20*20:02}-'),('phe',lambda k:k[0]),('tất cả',lambda k:'')):
    G=C.defaultdict(list)
    for k in ks: G[f(k)].append(k)
    print('\n'+name)
    for g in sorted(G): print(f"{g:9}{len(G[g]):3} | {S(a,G[g])} | {S(b,G[g])}")
