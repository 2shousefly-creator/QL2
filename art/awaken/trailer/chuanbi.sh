#!/bin/bash
# ./chuanbi.sh <thư mục nháp> : dựng xưởng phim ở ngoài repo (bản sao game đã gắn máy quay, trận mẫu, phông chữ)
set -e
KHO=$(cd "$(dirname "$0")/../../.." && pwd); BAN=${BAN:-4b1370c9db61d35ff10f574884df1906e7dafad7}; X=$1; [ -n "$X" ]; mkdir -p "$X"; X=$(cd "$X" && pwd)
cp -r "$KHO"/art/awaken/trailer/. "$X"; mkdir -p "$X"/{clip3,khung,uikh,phim/src}
tar xzf "$X"/tran/tran.tgz -C "$X"/tran; tar xzf "$X"/dung/nhat-ky.tgz -C "$X"/clip3
[ -d "$KHO"/node_modules ] || (cd "$KHO" && npm ci)
# Miếng vá viết cho V5.2.1. Quay bản game mới hơn: BAN=origin/main ./chuanbi.sh ..., vá lệch thì sửa tay.
git -C "$KHO" cat-file -e $BAN 2>/dev/null || git -C "$KHO" fetch -q origin $BAN
git -C "$KHO" archive $BAN | tar x -C "$X"/phim/src; ln -sfn "$KHO"/node_modules "$X"/phim/src/node_modules
cd "$X"/phim/src; patch -p1 -s < ../phim.patch; cp ../{bridge,cine,dice}.ts src/features/entertainment/awaken/
npx vite build --config vite.web.config.ts --minify false --outDir ../web --emptyOutDir > ../dung.log 2>&1 || { tail -20 ../dung.log; exit 1; }
cd "$X"/dung; mkdir -p font; npm pack @fontsource/barlow-condensed@6.0.2 --silent > /dev/null; tar xzf fontsource-barlow-condensed-6.0.2.tgz -C font
echo xong "$X"
