import json,sys,collections as C,glob
# ttm.py <tên>…: mỗi màn: trực thăng mua/mất/gây, tiêm kích mua/mất/gây, sức bot
D=C.defaultdict(dict); vs=sys.argv[1:]
for v in vs:
    for f in sorted(glob.glob(f'kq_{v}_[0-9]*.txt')):
        for l in open(f):
            if not l.startswith('{'): continue
            r=json.loads(l); k=(r['goal'],r['phe'],r['man']+1); d=D[k].setdefault(v,[0]*9); B=r['BB']; t=r['V'].get('1.4',{})
            for i,x in enumerate((sum(x['c'] for x in B),sum(x['c'] for x in B if x['chet']),sum(x['gay'] for x in B),t.get('mua',0),t.get('chet',0),t.get('gay',0),r['w'][1]/(sum(r['w']) or 1),r['win']==0,1)): d[i]+=x
for k in sorted(D): print('%-7s %s %3d'%k,' || '.join('TT %5d %5d %5d TK %5d %5d %5d sức %3.0f%% N%d/%d'%(*d[:6],100*d[6]/d[8],d[7],d[8]) if (d:=D[k].get(v)) else '-' for v in vs))
