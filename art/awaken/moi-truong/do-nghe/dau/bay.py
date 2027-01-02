import json,sys,collections as C
S=C.Counter(); K=C.Counter()
for l in sorted(open(sys.argv[1]),key=lambda l:(json.loads(l)['phe'],json.loads(l)['man'])):
    r=json.loads(l); V=r['V']; o=[]
    for k,n in (('1.3','TT bot'),('1.4','TK bot'),('0.3','TT người'),('0.4','TK người')):
        v=V.get(k)
        if not v: continue
        for q in ('mua','chet','gay','gayAir','gayAA','gayNha','dauSan','bay','chuyen'): S[k+q]+=v[q]
        for a,c in v['by'].items(): K[k+' '+a]+=c
        if k[0]=='1': o.append(f"{n}: mua {v['mua']:.0f} mất {v['chet']:.0f} gây {v['gay']:.0f} (máy bay {v['gayAir']:.0f}, AA {v['gayAA']:.0f}, nhà {v['gayNha']:.0f})"+(f" đậu không {100*v['dauSan']/max(1,v['dauSan']+v['bay']):.0f}% chuyến {v['chuyen']}" if k[2]=='4' else ''))
    print(r['phe'],r['man']+1,r['goal'],r['map'],'win',r['win'],"%.0f'"%r['phut'],'bắn rơi',r['diem'][0] if r['goal']=='toll' else '','| '+' | '.join(o),'| TK sẵn sàng mà ngồi %.0fs, lúc có máy bay địch %.0fs, lúc nhà bị đánh %.0fs'%(r['ngoi'],r['ngoiDich'],r['kich']))
for k in ('1.3','1.4','0.3','0.4'): print(k,{q:round(S[k+q]) for q in ('mua','chet','gay','gayAir','gayAA','gayNha','dauSan','bay','chuyen')},'| chết vì',[(a[4:],c) for a,c in K.most_common() if a.startswith(k)][:7])
