# giu.sh <file ra> <bản .cjs> <kiểu> <phút> <hạt giống> [xe mỗi cờ] [giây tặng cờ]: chạy 12 màn giữ cứ điểm
out=$1; ban=$2; shift 2; for x in 2:kc 17:kc 21:kc 27:kc 30:kc 54:kc 66:kc 1:ld 16:ld 35:ld 39:ld 66:ld; do echo "${x%:*} ${x#*:} $*"; done | xargs -P ${P:-4} -L 1 node $ban > $out 2>&1
