# bien.sh <nhãn> <cấp> <phút> <"map:khí hậu ..."> <số hạt giống> : bot repo (MOI) đấu bot CU, mỗi map, mỗi hạt: 2 phe, 2 phía
cd /duong/dan/nhap/dau
MOI=${MOI:-$PWD/ban/awaken}; CU=${CU:-bot-cu}; d=b-$1; rm -rf $d; mkdir $d
VAO=bien.ts node dung.mjs $d/e1.cjs $CU $MOI && VAO=bien.ts node dung.mjs $d/e0.cjs $MOI $CU || exit 1
for s in $(seq 1 $5); do for m in $4; do for f in kc ld; do for p in 1 0; do echo "$p ${m%:*} ${m#*:} $f $2 $3 $s"; done; done; done; done | HAM=1 xargs -P ${P:-4} -L 1 sh -c 'node '$d'/e$0.cjs $1 $2 $3 $4 $5 $6 > '$d'/$0-$1-$3-$6.txt 2>&1'
python3 kqb.py $d
