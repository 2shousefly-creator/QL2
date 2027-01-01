# sogiu.py <cũ.txt> <mới.txt>: so hai lượt giu.sh, xem người chơi giữ cờ được bao lâu
import re,sys
def doc(f):
    d={}
    for l in open(f):
        m=re.match(r'(\w\w\d+) (\w+) lv(\d+) (\S+) #(\d+) \| (.+?) ([\d.]+)\' \| điểm (\d+)/(\d+) trên (\d+)',l)
        if m: d[(m[1],m[5])]=(int(m[3]),m[6],float(m[7]),int(m[8]),int(m[9]),int(m[10]),re.search(r'mất (\d+)/(\d+)',l).groups())
    return d
a,b=[doc(f) for f in sys.argv[1:3]]; t=[0]*6
for k in sorted(set(a)&set(b),key=lambda k:(a[k][0],k)):
    x,y=a[k],b[k]; print(f'{k[0]:5}#{k[1]} lv{x[0]:<3} cũ: {x[1]:12} {x[2]:5} điểm {x[3]}/{x[4]} mất {x[6][0]}/{x[6][1]:4} | mới: {y[1]:12} {y[2]:5} điểm {y[3]}/{y[4]} mất {y[6][0]}/{y[6][1]}')
    for i,z in ((0,x),(3,y)): t[i]+=z[1][0]=='N'; t[i+1]+=z[1][0]=='B'; t[i+2]+=z[3]/z[5]
n=len(set(a)&set(b)); print(f'{n} trận | cũ: người thắng {t[0]}, bot thắng {t[1]}, người giữ trung bình {100*t[2]/n:.0f}% thời gian cần | mới: {t[3]}, {t[4]}, {100*t[5]/n:.0f}%')
