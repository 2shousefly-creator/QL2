import json,sys,glob,collections as C
# nh.py <tên>…: gộp mọi hạt giống của từng bản, mỗi màn một dòng
for v in sys.argv[1:]:
    G=C.defaultdict(list)
    for f in glob.glob(f'nh_{v}_[0-9]*.txt'):
        for l in open(f):
            try: r=json.loads(l)
            except Exception: continue
            G[(r['phe'],r['man']+1)].append(r)
    def S(L): n=len(L); return f"{n:3} trận người {sum(r['win']==0 for r in L)/n:4.0%} bot {sum(r['win']==1 for r in L)/n:4.0%} xong {sum(min(1,r['xong']) for r in L)/n:4.0%} sức bot {sum(r['w'][1]/(sum(r['w']) or 1) for r in L)/n:4.0%} mất {sum(r['lost'][0] for r in L)/n:3.0f}/{sum(r['lost'][1] for r in L)/n:3.0f} phút {sum(r['phut'] for r in L)/n:4.1f} não {sum(r['nao'][1] for r in L)/n:3.1f}"
    print(v)
    for k in sorted(G): print('  ',k[0],k[1],G[k][0]['goal'],G[k][0]['map'],S(G[k]))
    if G: print('   tất cả   ',S([r for L in G.values() for r in L]))
