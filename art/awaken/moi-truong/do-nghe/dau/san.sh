# san.sh <tên>: chép game hiện tại ra san_<tên>, thêm móc đo, dựng bay_<tên>.cjs
set -e; cd /duong/dan/nhap/dau; d=san_$1; rm -rf $d; mkdir $d; cp -r /duong/dan/QL2/src/features/entertainment/awaken $d/awaken; ln -sfn /duong/dan/QL2/node_modules $d/node_modules
python3 - $d <<'PY'
import sys
p=sys.argv[1]+'/awaken/combat.ts'; t=open(p).read(); k="  unit.hp -= damage;\n  // Under steady fire it blinks."; assert t.count(k)==1
open(p,'w').write(t.replace(k,"  (globalThis as any).__hurt?.(unit,source,Math.min(damage,unit.hp),damage >= unit.hp);\n"+k))
PY
grep -n "BRAIN *=" dung.mjs | head -2
BASE=$PWD/$d/awaken VAO=bay.ts node dung.mjs bay_$1.cjs goc57 $PWD/$d/awaken
