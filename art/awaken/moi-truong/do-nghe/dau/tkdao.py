import json,sys,math,collections as C
g=C.defaultdict(list)
for f in sys.argv[1:]:
    for l in open(f):
        if l.startswith('{'): r=json.loads(l); g[r['layout']].append(r)
def st(x): m=sum(x)/len(x); return f"{100*m:5.1f}±{100*math.sqrt(sum((a-m)**2 for a in x))/len(x):.1f}"
for k,l in list(g.items())+[('TỔNG',[r for v in g.values() for r in v])]:
    W=lambda r,i: .5 if r['win']==.5 else float(r['win']==i)
    t=[(r,r['tay']) for r in l]
    a=[r for r in l if r['tay']==0]; b=[r for r in l if r['tay']==1]
    print(f"{k:10} {len(l):3} | TÂY thắng {st([W(r,i) for r,i in t])} sức {st([r['w'][i]/sum(r['w']) for r,i in t])} | phía 0 thắng {st([W(r,0) for r in l])} sức {st([r['w'][0]/sum(r['w']) for r in l])} | tây khi ngồi phía0 {st([r['w'][0]/sum(r['w']) for r in a]) if a else '-'} phía1 {st([r['w'][1]/sum(r['w']) for r in b]) if b else '-'} | kẹt {sum(r['kep'] for r in l)}")
