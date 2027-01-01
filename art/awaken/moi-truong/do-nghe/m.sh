#!/bin/bash
# m.sh <flags> <bản> <màn> <ảnh> [x z scale]
cd /duong/dan/nhap; N=$1 timeout 58 node mt/map2.cjs "${@:2}" 2>&1 | grep -v -e proxy -e quanlo -e README -e "If a host" -e '^$' | cut -c1-300
