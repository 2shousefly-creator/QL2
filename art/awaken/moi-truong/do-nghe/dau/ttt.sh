# ttt.sh "<bản…>" "<hạt…>": 13 màn có trực thăng, mỗi hạt một lượt, xen kẽ các bản
cd /duong/dan/nhap/dau; export M="ld:73 kc:82 ld:70 kc:92 ld:44 kc:10 kc:36 kc:58 kc:85 ld:15 ld:41 ld:69 ld:97"
for s in $2; do for v in $1; do bash mangkhong.sh $v $s > /dev/null 2>&1; done; done
