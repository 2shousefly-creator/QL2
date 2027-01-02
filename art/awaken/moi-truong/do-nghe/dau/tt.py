import json,sys,collections as C,glob
# tt.py <tên>…: trực thăng của bot, gộp mọi kq_<tên>_<hạt>.txt
for v in sys.argv[1:]:
    R=[json.loads(l) for f in sorted(glob.glob(f'kq_{v}_[0-9]*.txt')) for l in open(f) if l.startswith('{')]
    B=[x for r in R for x in r['BB']]; o=C.Counter()
    for x in B:
        for k,n in x['o'].items(): o[k]+=n
    mua=sum(x['c'] for x in B); chet=sum(x['c'] for x in B if x['chet']); gay=sum(x['gay'] for x in B)
    by=C.Counter()
    for r in R:
        for k,n in r['V'].get('1.3',{}).get('by',{}).items(): by[k]+=n
    t4=[sum(r['V'].get('1.4',{}).get(k,0) for r in R) for k in('mua','chet','gay')]
    sh=sum(r['w'][1]/(sum(r['w']) or 1) for r in R)/max(1,len(R))
    print(f"{v}: {len(R)} trận người {sum(r['win']==0 for r in R)} bot {sum(r['win']==1 for r in R)} sức bot {sh:.0%} | TT {len(B)} chiếc mua {mua} mất {chet} gây {round(gay)} (gây/mất {gay/max(1,chet):.2f}, gây/mua {gay/max(1,mua):.2f}) lính gác {round(sum(x.get('gac',0) for x in B))} | TK mua {t4[0]:.0f} mất {t4[1]:.0f} gây {t4[2]:.0f}"); g=C.Counter()
    for r in R:
        for k,n in r.get('GIO',{}).items(): g[k]+=n
    s=sum(g.values()) or 1; print('   giờ bay',' '.join(f'{k} {n/s:.0%}' for k,n in g.most_common()))
    m=C.Counter()
    for x in B:
        if x['chet']: m[x.get('tai')]+=x['c']
    print('   lúc nào: gây/mất', ' | '.join(f'{k} {o[k]}/{m[k]}' for k in sorted(set(o)|set(m),key=lambda k:-o[k]-m[k])))
    print('   chết vì',dict(by.most_common(7)))
