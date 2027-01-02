# nhieuhat.sh <tên> "<màn…>" "<hạt…>" [phút]: nhiều hạt giống cùng lúc -> nh_<tên>_<hạt>.txt
cd /duong/dan/nhap/dau
for s in $3; do rm -f nh_$1_$s.txt; for m in $2; do echo $m $s; done; done | NAO=${NAO:-40} xargs -P ${P:-4} -L1 sh -c 'timeout 300 node bay_'$1'.cjs $0 '${4:-8}' $1 >> nh_'$1'_$1.txt 2>/dev/null'
python3 nh.py $1
