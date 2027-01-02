# yenb.sh "<bản…>" "<màn…>" [phút]: người chơi ngồi yên, in phút cuối
cd /duong/dan/nhap/dau
for v in $1; do for m in $2; do echo $v $m; done; done | xargs -P 4 -L1 sh -c 'timeout 110 node yentt_$0.cjs $1 '${3:-14}' > yt_$0_$(echo $1|tr -d :).txt 2>&1'
for m in $2; do for v in $1; do echo "$v $m $(grep TT yt_${v}_${m/:/}.txt | tail -1 | cut -c1-170) | $(tail -1 yt_${v}_${m/:/}.txt)"; done; done
