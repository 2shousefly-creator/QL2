# do5.sh <nhãn> <cấp> <phút>: dựng bot trong repo, đấu bot cũ 8 trận ngắn, in quân + quân đã mất (tổng đào tạo), cờ theo phút, mới so với cũ
R=/home/user/QL2/src/features/entertainment/awaken; VAO=tungphut.ts node dung.mjs e1.cjs goc $R && VAO=tungphut.ts node dung.mjs e0.cjs $R goc || exit 1
rm -f m5-*.txt; i=0; for m in ${MAPS:-steppe2:plains gorge:jungle narrows2:plains valleys2:plains}; do i=$((i+1)); f=$([ $((i%2)) = 0 ] && echo kc || echo ld); echo "e1.cjs 1 ${m%:*} ${m#*:} $f $2 $3 $i"; echo "e0.cjs 0 ${m%:*} ${m#*:} $f $2 $3 $i"; done | MOC=1 xargs -P 4 -L 1 sh -c 'node $0 $2 $3 $4 $5 $6 $7 > m5-$1-$7.txt 2>&1'
python3 - $1 <<'PY'
import glob,re,sys,collections as C
T=C.defaultdict(lambda:[[0]*6,[0]*6,0]); W=[0,0,0]; share=0
for f in glob.glob('m5-*.txt'):
    moi=int(f[3])
    for l in open(f):
        m=re.match(r"(\d+)' (.*)",l)
        if m:
            for s,p in enumerate(m[2].split(' | ')):
                c,q,l0,h,n,t,cash=map(int,re.match(r"phía\d cờ(\d+) quân(\d+) mất\$(\d+) HQ(\d) nhà(\d+)/(\d+) tiền(\d+)",p).groups())
                for k,v in enumerate((c,q,l0,h,t,cash)): T[int(m[1])][0 if s==moi else 1][k]+=v
            T[int(m[1])][2]+=1
        elif l[0]=='{':
            import json; d=json.loads(l); W[2]+=1; share+=d['w'][moi]/sum(d['w'])
print(sys.argv[1],W[2],'trận, sức mới %.0f%%'%(100*share/max(1,W[2])))
for t in sorted(T):
    a,b,n=T[t]; n/=2
    print(f"{t:2}' mới/cũ: cờ {a[0]/n:.1f}/{b[0]/n:.1f} quân {a[1]/n:.0f}/{b[1]/n:.0f} mất {a[2]/n:.0f}/{b[2]/n:.0f} tổng {(a[1]+a[2])/n:.0f}/{(b[1]+b[2])/n:.0f} HQ {a[3]/n:.1f}/{b[3]/n:.1f} cấp nhà {a[4]/n:.0f}/{b[4]/n:.0f} tiền {a[5]/n:.0f}/{b[5]/n:.0f}")
PY
