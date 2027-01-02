# mangkhong.sh <tên> <hạt giống> [phút]: 18 màn không chiến có căn cứ địch -> kq_<tên>_<hạt>.txt
cd /duong/dan/nhap/dau; o=kq_$1_$2.txt; rm -f $o $o.loi
for m in ${M:-kc:35 ld:69 kc:85 ld:43 ld:70 kc:82 ld:97 kc:53 kc:38 ld:65 kc:10 kc:36 kc:58 kc:92 ld:15 ld:41 ld:44 ld:73}; do echo $m; done | NAO=${NAO:-40} xargs -P ${P:-4} -I{} sh -c "timeout 300 node bay_$1.cjs {} ${3:-11} $2 >> $o 2>>$o.loi"; python3 bay.py $o
