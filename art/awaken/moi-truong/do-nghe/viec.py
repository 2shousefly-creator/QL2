G='/duong/dan/nhap/bc3/goc/'
V=[]
def cap(ma,co,m,s,**k):
    # một cặp: cùng trận, cùng chỗ; khác mỗi cờ
    for ab,n in (('a',k.get('truoc','')),('b',co)):
        V.append(dict(m=m,n=n,k=ma,s=[[f'{G}{ten}-{ab}.jpg',*r] for ten,*r in s],**{x:y for x,y in k.items() if x!='truoc'}))
XE="(x,z)=>{ put('xcb01',0,x-6,z-1.8,{yaw:1.9}); put('t90',0,x+.5,z-2,{yaw:1.2}); put('bradley',1,x+7,z-1.4,{yaw:-1.5}); put('abrams',1,x+2.5,z+3.2,{yaw:-1.9}); put('xtc02',0,x-4.5,z+3,{yaw:1.5}); for (let i=0;i<5;i++) put(i%2?'b41':'rifleman',0,x-1.5+i*1.1-2,z+.8+i%2*.9,{yaw:1.4}); }"
# nắng, mây
cap('nang','nang,motmau',3,[['nang-rung','go+10,8',13]]); cap('nang2','nang,motmau',6,[['nang-dongco','go+10,8',13]])
cap('may','may',33,[['may',[-40,-10],6]],h=640)
# cảnh vật
cap('doi','doi,da',6,[['doi','go',27],['doi2','go2',27]],truoc='')
cap('nui','nui,da',45,[['nui-tuyet','nui',10]],h=640); cap('nui2','nui,da',11,[['nui-rung','nui',12]],h=640)
cap('lang','lang',65,[['lang','lang',16]]); cap('lang2','lang',45,[['lang-tuyet','lang',16]])
cap('cay','cay',65,[['cay',[-120,55],7],['cay2',[110,-50],7]],h=640)
cap('samac','samac,da',33,[['samac','nui+8,6',17]])
cap('vien','vien',6,[['vien','vien2',13]],h=560)
cap('san','san',66,[['san','dich',15]])
cap('tram','tram',33,[['tram','tram',46]])
cap('khoi','khoi',6,[['khoi','xac',30,170]])
Q='nuoc,o,mep,motmau,bongcay,nang,doi,nui,lang,cay,da,vien,san,tram,cot,khoi,bui,gio,may'
DOAN="(x,z)=>{ put('xcb01',0,x-9,z+1.2,{yaw:1.5}); put('t90',0,x-2.5,z+.6,{yaw:1.55}); put('t90',0,x+4,z+1,{yaw:1.5}); for (let i=0;i<6;i++) put(i%2?'b41':'rifleman',0,x-6+i*1.5,z+4+(i%2)*1.2,{yaw:1.5}); }"
# ảnh gần của miền quê, chỉ có ảnh sau
def que(k,ten,cho,scale,kich=None,buoc=3): V.append(dict(m=12,n=f'map={k},{Q}',k='quegan',w=1400,h=760,d=1,s=[[f'{G}que-{ten}.jpg',cho,scale,buoc,*([kich] if kich else [])]]))
que(1,'lang',[0,-30],15,DOAN.replace('z+','z-4+')); que(1,'lua',[62,-88],15); que(2,'de',[-34,-30],13,DOAN); que(3,'kenh',[-10,-46],14); que(4,'thung',[-62,20],14); que(4,'che',[-98,-58],14)

cap('bep','khoi,map=1,lang,cay,doi,nang,motmau',12,[['khoi-bep',[14,-30],24,170]],truoc='map=1,lang,cay,doi,nang,motmau')
cap('nuoc','nuoc,nang',6,[['nuoc',[0,24],13]])

TRAN="(x,z)=>{ const K=['t90','xcb01','shilka','rifleman','b41','xtc02','pth152']; for (let i=0;i<14;i++) put(K[i%7],0,x-15+(i%7)*3.6,z-2.4+(i>6)*4.6,{yaw:1.5}); for (let i=0;i<8;i++) put(['abrams','bradley','jltv','marine'][i%4],1,x+11+(i%4)*3.6,z-2+(i>3)*4.6,{yaw:-1.5}); }"
cap('muc','nhe,dpi=135',6,[['muc',[-96,-62],27,40,XE]],w=844,h=390,d=2,truoc='o,mep')
cap('da','da',33,[['da-cat','nui+1,0',34]],h=640); cap('da2','da',6,[['da-co',[-64,-62],30]],h=640)
