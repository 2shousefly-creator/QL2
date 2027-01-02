import json,sys,collections as C,glob
# ttl.py <tên>…: tách màn bắn hạ đủ số (toll) và màn khác
for v in sys.argv[1:]:
    for g in (1,0):
        R=[r for f in sorted(glob.glob(f'kq_{v}_[0-9]*.txt')) for l in open(f) if l.startswith('{') for r in [json.loads(l)] if (r['goal']=='toll')==bool(g)]
        B=[x for r in R for x in r['BB']]; m=sum(x['c'] for x in B); c=sum(x['c'] for x in B if x['chet']); y=sum(x['gay'] for x in B)
        t=[sum(r['V'].get('1.4',{}).get(k,0) for r in R) for k in('mua','chet','gay')]
        print(f"{v:5s} {'bắn hạ' if g else 'khác  '} {len(R):2d} trận người {sum(r['win']==0 for r in R)} sức {sum(r['w'][1]/(sum(r['w']) or 1) for r in R)/max(1,len(R)):.0%} TT mua {m} mất {c} gây {y} ({y/max(1,c):.2f}) | TK {t[0]:.0f} {t[1]:.0f} {t[2]:.0f}")
