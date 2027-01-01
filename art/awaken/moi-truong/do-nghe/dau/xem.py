# xem.py <file>...: tóm tắt theo loại nhiệm vụ và theo đoạn chiến dịch
import json,sys,collections as C
for f in sys.argv[1:]:
    L=[json.loads(l) for l in open(f) if l.startswith('{')]
    print(f,len(L),'trận')
    def line(k,l):
        n=len(l); w=sum(d['win']==0 for d in l); b=sum(d['win']==1 for d in l); av=lambda g:sum(g(d) for d in l)/n
        T=[d['phut'] for d in l if d['win']==0]
        print(f"{k:16} {n:3} | người {100*w/n:3.0f}% bot {100*b/n:3.0f}% | xong {100*av(lambda d:d['xong']):3.0f}% thắng ở {sum(T)/max(1,len(T)):4.1f}' | sức bot/người {av(lambda d:d['w'][1]/max(1,sum(d['w'])))*100:3.0f}% | mất {av(lambda d:d['lost'][0]):4.0f}/{av(lambda d:d['lost'][1]):4.0f} | rảnh {100*av(lambda d:d['ranh']):4.1f} kẹt {100*av(lambda d:d['ket']):4.1f} nhà {100*av(lambda d:d['nha']):3.0f} | tiền {av(lambda d:d['tien']):4.0f} dư {100*av(lambda d:d['du']):3.0f} lười {100*av(lambda d:d['luoi']):3.0f} tối {100*av(lambda d:d['toi']):3.0f} | tay {av(lambda d:d['tay']):4.2f} qs {100*av(lambda d:d['qs']):3.0f} đầu {av(lambda d:d['dau']):3.1f}' não {av(lambda d:d['nao'][1]):.2f}")
    for key,name in ((lambda d:d['goal'],''),(lambda d:f"màn {d['man']//10*10:02}-{d['man']//10*10+9}",''),(lambda d:d['phe'],'')):
        g=C.defaultdict(list)
        for d in L: g[key(d)].append(d)
        for k in sorted(g): line(k,g[k])
        print()
