import glob,json,sys,collections as C
for d in sys.argv[1:]:
    M=C.defaultdict(list); F=C.defaultdict(list); T=[]
    for f in sorted(glob.glob(d+'/?-*.txt')):
        m=int(f.split('/')[-1][0])
        for l in open(f):
            if l[0]=='{':
                r=json.loads(l); w=r['w'][m]/max(1,sum(r['w'])); w=1 if r['het']==0 and r['win']==m else 0 if r['het']==0 and r['win']==1-m else w
                # phe của bot mới
                phe=r['faction'] if m==0 else ('ld' if r['faction']=='kc' else 'kc')
                M[r['layout']].append((w,phe,m,r)); F[phe].append(w); T.append(w)
    if not T: print(d,'trống'); continue
    hon=sum(w>.55 for w in T); kem=sum(w<.45 for w in T)
    print(f"{d}: {len(T)} trận, sức mới {100*sum(T)/len(T):.1f}% | hơn {hon} kém {kem} ngang {len(T)-hon-kem} | "+' '.join(f"{k} {100*sum(v)/len(v):.0f}%" for k,v in sorted(F.items())))
    for k,v in sorted(M.items()): print(f"  {k:8} {100*sum(x[0] for x in v)/len(v):5.1f}%  "+' '.join(f"{p}{s}:{100*w:.0f}({r['lost'][s]}-{r['lost'][1-s]})" for w,p,s,r in v), 'não mới/cũ %.2f/%.2f'%(sum(r['nao'][s] for _,_,s,r in v)/len(v),sum(r['nao'][1-s] for _,_,s,r in v)/len(v)))
