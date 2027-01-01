# dao.sh <file cjs> <nhãn> <phút> <hạt giống...>; MAPS: mỗi map chạy xuôi và đảo chỗ
cd /duong/dan/nhap/dau; X=$1; L=$2; M=$3; shift 3; : > dao-$L.txt
for s in $@; do for m in $MAPS; do for f in kc ld; do for d in 0 1; do echo "$m $f $s $d"; done; done; done; done | xargs -P ${P:-4} -L1 sh -c 'DAO=$3 timeout 500 node '$X' ${0%%:*} ${0##*:} $1 ${LV:-40} '$M' $2 2>&1 | grep "^{" | sed "s/^{/{\"dao\":\"$3\",/" >> dao-'$L'.txt'
