#!/bin/bash
cd /duong/dan/nhap; B=${B:-nh7}
for f in "$@"; do r=$(N=$f timeout 120 node mt/don.cjs $B 5 .42 2>&1 | grep -a '^5 ' | python3 -c "
import sys,json
for l in sys.stdin: a=l.split(' ',3); print(a[2],round(json.loads(a[3])['full']),end='  ')"); echo "$f: $r"; done
