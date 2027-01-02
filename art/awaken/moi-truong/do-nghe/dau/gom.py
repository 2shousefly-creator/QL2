import json,glob,sys,collections as C
# gom.py <thư mục> <bản…>: người thắng, phút thắng, sức bot, từng màn
d=sys.argv[1]
for v in sys.argv[2:]:
    R=[json.loads(l) for f in sorted(glob.glob(f'{d}/nh_{v}_*.txt')) for l in open(f) if l.startswith('{')]; n=len(R)
    if not n: continue
    G=C.defaultdict(list)
    for r in R: G[r['phe']+str(r['man']+1)].append(r)
    print(f"{v} {n} trận người {sum(r['win']==0 for r in R)} bot {sum(r['win']==1 for r in R)} sức bot {100*sum(r['w'][1]/(sum(r['w']) or 1) for r in R)/n:.0f}% xong {100*sum(min(1,r['xong']) for r in R)/n:.0f}% phút {sum(r['phut'] for r in R)/n:.1f} |",' '.join(f"{k} "+','.join(('' if r['win']==0 else '!' if r['win']==1 else '-')+f"{r['phut']:.0f}" for r in L) for k,L in sorted(G.items())))
