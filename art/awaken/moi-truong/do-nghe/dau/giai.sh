# giai.sh <nhãn> <phút> <hạt giống...>: 8 map, hai phe, bot mới lần lượt ngồi hai đầu
cd /duong/dan/nhap/dau; AW=${AWD:-$PWD/ban/awaken}; export BASE=$AW; L=$1; M=$2; shift 2
CU=${CU:-$PWD/bot-cu}; [ -n "$SAN" ] || { node dung.mjs cu-moi-$L.cjs $CU $AW; node dung.mjs moi-cu-$L.cjs $AW $CU; }; : > giai-$L.txt
MAPS=${MAPS:-"steppe2:plains valleys2:plains corners2:desert narrows2:plains dongque:que conde:que bensong:que trungdu:que"}
for b in cu-moi moi-cu; do for m in $MAPS; do for f in kc ld; do for s in $@; do echo $b $m $f $s; done; done; done; done | xargs -P ${P:-3} -L1 sh -c 'timeout 400 node $0-'$L'.cjs ${1%%:*} ${1##*:} $2 '${LV:-40}' '$M' $3 2>&1 | grep "^{" | sed "s/^{/{\"ai\":\"$0\",/" >> giai-'$L'.txt'
python3 tk.py giai-$L.txt
