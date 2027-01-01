#!/bin/bash
# tr.sh <flags> <map...>: dựng trường trong node và báo chỗ kẹt
S=/duong/dan/nhap; cd $S/mt
/home/user/QL2/node_modules/.bin/esbuild truong.ts --bundle --platform=node --format=cjs --alias:@aw=$S/nhap/src/features/entertainment/awaken --loader:.webp=empty --banner:js="globalThis.__n=Object.fromEntries((process.env.N||'').split(',').filter(Boolean).map(k=>{const [a,v]=k.split('=');return [a,v?+v:1]}));" --outfile=truong.cjs --log-level=error
f=$1; shift; for k in "$@"; do (N=map=$k,$f timeout 20 node truong.cjs 6 > tr$k.txt 2>&1) & done; wait; for k in "$@"; do cat tr$k.txt; done
