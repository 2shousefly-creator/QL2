# quet.sh <bản.cjs> <ra.txt> <phút> <hạt giống> [bước màn] [lọc]: chạy mọi màn của 2 phe, xếp xen kẽ để dừng lúc nào cũng có mẫu đều
ban=$1; out=$2; ph=$3; hat=$4; buoc=${5:-1}; : > $out
python3 - $buoc "$6" <<'PY' | xargs -P ${P:-4} -I{} sh -c "timeout 400 node $ban {} $ph $hat >> $out 2>>$out.loi"
import sys,random
b=int(sys.argv[1]); l=[f'{f}:{m}' for m in range(0,100,b) for f in ('kc','ld')]
loc=sys.argv[2]
if loc: l=[x for x in loc.split(',')]
random.Random(7).shuffle(l); print('\n'.join(l))
PY
