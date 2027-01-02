# nabo.sh <nhãn> <bot phòng thủ> <phút> <số tàu> [cấp] [hạt]: 4 sơ đồ x 2 phe
cd /duong/dan/nhap/dau
d=b-$1; rm -rf $d; mkdir $d; VAO=nabo.ts node dung.mjs $d/e.cjs ${CU:-bot-cu} $2 || exit 1
for m in cape coast fjord port; do for f in kc ld; do echo "$m $f $3 $4 ${5:-30} ${6:-1 2}"; done; done | xargs -P 4 -I{} sh -c "node $d/e.cjs {} >> $d/r.txt 2>&1"
python3 - $d <<'PY'
import json,sys
L=[json.loads(x) for x in open(sys.argv[1]+'/r.txt') if x[0]=='{']
print(sys.argv[1],len(L),'trận, HQ mất',sum(x['dead'] for x in L),'| HQ còn TB',round(sum(x['con'] for x in L)/max(1,len(L)),2),'| tàu sống TB',round(sum(x['tau'] for x in L)/max(1,len(L)),1))
for f in ('kc','ld'): print('  tàu',f,' '.join(f"{x['layout']}:{'MẤT' if x['dead'] else x['con']}({x['tau']})" for x in sorted(L,key=lambda x:x['layout']) if x['fac']==f))
PY
