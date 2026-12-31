# python3 ghep.py thu|that : ghép phim. Cảnh chưa quay xong thì để nền xám.
import os,subprocess,sys
from edl import lay
O,SEC,T=lay(); full=sys.argv[1]=='that'; W,H=(1920,1080) if full else (960,540); at={c:(a,i) for c,i,o,a in O}
D='../clip3/'; IMP=SEC['S11']+7.933
ok=lambda c: os.path.exists(D+c+'.txt') and open(D+c+'.txt').read().startswith('xong')
inp=[];fl=[];lab=[]
def I(*a): inp.extend(a); return sum(1 for x in inp if x=='-i')-1
nf=0
for n,(c,i,o,a) in enumerate(O):
    f0=round(a*60);f1=round((a+o-i)*60);k=f1-f0
    if c=='logo' and ok('n1'):
        j=I('-ss','13.5','-i',D+'n1.mp4'); fl.append(f"[{j}:v]scale={W}:{H},setpts=(PTS-STARTPTS)*2.6,fps=60,gblur=sigma={W/160},eq=brightness=-.12:saturation=.55,tpad=stop_mode=clone:stop=400,fade=t=out:st=0:d=0.9:color=0x07090b,trim=end_frame={k},setpts=N/60/TB,setsar=1,format=yuv420p[v{n}]")
    elif c not in('den','logo') and ok(c):
        j=I('-i',D+c+'.mp4'); s=round(i*60)
        fl.append(f"[{j}:v]trim=start_frame={s}:end_frame={s+k},setpts=N/60/TB,scale={W}:{H},tpad=stop_mode=clone:stop={k},trim=end_frame={k},setsar=1,format=yuv420p[v{n}]")
    else:
        if c not in('den','logo'): print('thiếu',c)
        j=I('-f','lavfi','-i',f"color={'black' if c in('den','logo') else 'gray'}:s={W}x{H}:r=60"); fl.append(f"[{j}:v]trim=end_frame={k},setpts=N/60/TB,setsar=1,format=yuv420p[v{n}]")
    lab.append(f'[v{n}]')
ui=f"between(t,{SEC['S7']},{SEC['S8']-.001})"
g=';'.join(fl)+';'+''.join(lab)+f"concat=n={len(lab)}:v=1[c];"
# màu: tương phản nhẹ, vùng tối ngả xanh thép, vùng sáng ấm, sáng loé quanh lửa
g+=f"[c]curves=m='0/0 .22/.205 .5/.525 .8/.85 1/1',eq=saturation=1.07,format=gbrp,split[a][b];[b]scale={W//4}:{H//4},curves=all='0/0 .68/0 1/.8',gblur=sigma={W/200},scale={W}:{H},format=gbrp[bl];[a][bl]blend=all_mode=screen:all_opacity=.42,format=yuv420p,vignette=angle=PI/10:enable='not({ui})'[z];"
# chớp trắng lúc nổ lớn, đen lúc mở và kết
fx=[(IMP,.03,.25,'white'),(SEC['S2'],0,.25,'white')]
cur='z';q=0
for t,up,dn,col in fx:
    j=I('-f','lavfi','-i',f'color={col}:s={W}x{H}:r=60:d={T}')
    g+=f"[{j}:v]format=rgba,fade=t=in:st={t-up-.001}:d={max(up,.001)}:alpha=1,fade=t=out:st={t+.03}:d={dn}:alpha=1[w{q}];[{cur}][w{q}]overlay=enable='between(t,{t-up},{t+dn+.05})'[y{q}];";cur=f'y{q}';q+=1
tx=[('t1',at['b5'][0]+.15,0),('t2',at['d1'][0]+.55,0),('t4',at['f1'][0]+.45,0),('t5',at['g2'][0]+.5,-.54),('logo',SEC['S12'],0)]
for n,t,y in tx:
    j=I('-framerate','60','-itsoffset',str(t),'-i',n+'/%04d.png')
    g+=f"[{j}:v]format=rgba,scale={W}:{H}[x{q}];[{cur}][x{q}]overlay=0:{int(y*H)}:eof_action=pass:enable='gte(t,{t})'[y{q}];";cur=f'y{q}';q+=1
g+=f"[{cur}]fade=t=in:st=0:d=0.35,fade=t=out:st={T-.45}:d=0.45,format=yuv420p[out]"
j=I('-i','am.wav'); out='mat-lenh-317-trailer.mp4' if full else 'thu.mp4'
r=subprocess.run(['nice','-n','4','ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',g,'-map','[out]','-af','volume=1.1','-map',f'{j}:a','-t',str(T),'-c:v','libx264','-preset','medium' if full else 'ultrafast','-crf','17' if full else '24','-maxrate','16M','-bufsize','24M','-c:a','aac','-b:a','256k','-movflags','+faststart',out]);print(out,r.returncode)
