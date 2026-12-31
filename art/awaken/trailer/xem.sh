# ./xem.sh <bước> cảnh... : quay thử 3 cảnh một lúc rồi ghép vào q.jpg
cd "$(dirname "$0")"; st=$1; shift
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c "DEV=phim/web timeout 100 node quay.cjs {} xem $st 2>&1 | grep -a '{} QS\|FAIL\|ERR\|LOG' | grep -v ERR_ | cut -c1-170"
python3 - "$@" <<'P'
import sys,glob
from PIL import Image,ImageDraw
rows=[]
for c in sys.argv[1:]:
    f=sorted(glob.glob(f'khung/{c}/*.jpg'))
    if len(f)>5: f=[f[round(i*(len(f)-1)/4)] for i in range(5)]
    r=Image.new('RGB',(1930,218))
    for i,p in enumerate(f): r.paste(Image.open(p).resize((384,216),Image.LANCZOS),(i*386,0))
    ImageDraw.Draw(r).text((6,4),c,fill=(255,255,0)); rows.append(r)
o=Image.new('RGB',(1930,218*len(rows)))
for i,r in enumerate(rows): o.paste(r,(0,218*i))
o.save('q.jpg',quality=90)
P
