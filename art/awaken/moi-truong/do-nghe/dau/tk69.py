# tk69.py <file>: bot mới gặp chính nó, mỗi map: đầu tây / đông thắng, phe thắng, kẹt
import json,sys,math,collections as C
R=[json.loads(l) for f in sys.argv[1:] for l in open(f) if l.startswith('{')]
def west(r): w=r['win']; return .5 if w==.5 else float((w==0)==(r['tay']==0))
def kc(r): w=r['win']; return .5 if w==.5 else float((w==0)==(r['faction']=='kc'))
def sw(r): i=0 if r['tay']==0 else 1; return r['w'][i]/sum(r['w'])
def sk(r): i=0 if r['faction']=='kc' else 1; return r['w'][i]/sum(r['w'])
def line(k,l):
    n=len(l); m=sum(map(sw,l))/n; se=math.sqrt(sum((sw(r)-m)**2 for r in l))/n
    print(f"{k:10} {n:3} trận | tây thắng {100*sum(map(west,l))/n:5.1f}% (sức {100*m:.1f}±{100*se:.1f}) | Kháng Chiến thắng {100*sum(map(kc,l))/n:5.1f}% (sức {100*sum(map(sk,l))/n:.1f}) | hòa {sum(r['win']==.5 for r in l)} | kẹt 20s {sum(r['kep'] for r in l)}, 1 phút {sum(len(r.get('lau',[])) for r in l)} | gò {sum(sum(r['hill']) for r in l)/2/n:.1f}% | nghĩ {sum(sum(r['nao']) for r in l)/2/n:.2f} ms/s | mất quân {sum(sum(r['lost']) for r in l)/2/n:.0f}")
g=C.defaultdict(list)
for r in R: g[r['layout']].append(r)
for k,l in g.items(): line(k,l)
if R: line('TỔNG',R)
for r in R:
    if r.get('lau'): print('kẹt hơn 1 phút',r['layout'],r['faction'],r['seed'],r['lau'])
