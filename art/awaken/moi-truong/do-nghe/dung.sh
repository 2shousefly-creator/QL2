#!/bin/bash
# dung.sh <tên>: dựng bản nháp
S=/duong/dan/nhap; cd $S/nhap
npx vite build --config vite.web.config.ts --minify false --outDir $S/$1 --emptyOutDir > $S/mt/$1.log 2>&1 || { tail -20 $S/mt/$1.log; exit 1; }
f=$(grep -l "this.landscape = new Canyon" $S/$1/build-assets/AwakenScreen*.js); sed -i "s/this.landscape = new Canyon/window.__field = this; this.landscape = new Canyon/" $f; grep -c "window.__field" $f
