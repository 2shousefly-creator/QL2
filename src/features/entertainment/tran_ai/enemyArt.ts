import { type Pose, type Palette, path, group, mirror, flat, line, spark, frame, oval, gold, steel, cloth, ink, memoArt } from './artPrimitives';

const dark='url(#dark)';
const tribes:Record<string,Palette>={
  gate:['#5974ae','#213350','#292d42','#8094ab','#ffb758'],
  forest:['#94bc55','#20433c','#654539','#dc9754','#f4ff87'],
  harbor:['#39acbc','#192e54','#294c52','#4d9b9a','#58fffa'],
  ash:['#e44731','#4d1936','#4d1b29','#b84a28','#ffda61'],
};
const rock=(cx:number,cy:number,r:number,fill:string)=>group('translate('+cx+' '+cy+') scale('+(r/22)+')',
  path('M-23-8-7-21 10-19 23-3 16 18-4 22-20 14Z',fill)+
  flat('M-23-8-7-21 10-19 3-5-14 1Z','#fcf5e755')+flat('M3-5 10-19 23-3 16 18-4 22Z','#14091d44'));
const horns=mirror(path('M99 86Q58 69 63 27L86 43 104 38 114 71Z',gold)+
  flat('M76 45 95 57 100 71Z','#fff6c9'));
function mask(glow:string,top=0){
  return group('translate(0 '+top+')',path('M90 70 95 45 128 31 165 44 169 70 161 95 129 113 97 95Z',dark)+
    mirror(path('M94 65 124 75 120 83 104 82Z',glow,'none')+line('M91 62 118 71',steel,4))+
    path('M121 89 128 78 135 89 128 102Z',steel)+spark(129,60,7,glow));
}
const boots=mirror(path('M82 166 124 173 110 221 81 229 62 224 75 204Z',dark)+
  path('M70 204 111 194 115 217 71 220Z',steel)+line('M80 211 104 208',gold,3));
const helmet=path('M82 74Q87 20 131 19Q175 22 176 75L166 87 154 57 136 64 122 61 98 57 91 88Z',steel)+
  path('M76 65 99 48 123 51 132 40 148 50 178 64 163 70 135 61 128 72 121 62 91 71Z',gold);
const shell=path('M76 121 106 95 151 96 181 126 159 177 166 201 126 187 85 197 92 171Z',cloth)+
  path('M79 102 128 120 172 103 161 145 128 163 85 147Z',steel)+
  line('M87 164 127 176 163 164',gold,6)+mirror(path('M83 96 114 109 91 132 52 131 61 109Z',cloth)+
  path('M56 125 88 117 104 118 89 135 53 132Z',gold));
const hands=mirror(path('M63 123 94 128 83 170 58 173 46 158Z',dark)+
  path('M48 145 89 149 88 166 47 160Z',steel));
function gate(kind:string,glow:string,pose:Pose) {
  const swing=pose==='cast'?-12:pose==='attack'?18:0;
  if(kind==='boss'){
    const sculpt=mirror(rock(87,192,39,dark)+rock(82,215,28,steel)+rock(72,119,43,steel)+rock(54,153,30,dark)+rock(47,176,31,steel)+
      line('M44 113 69 103 79 118 98 98 M31 172 51 180 48 196',glow,4)+path('M75 110 45 100 37 70 91 81 107 118Z',dark)+
      path('M45 79 58 94 84 99 93 114 68 105Z',gold));
    const hammer=path('M145 206 160 199 218 55 203 50Z',gold)+
      group('rotate(16 190 63)',path('M143 21 226 28 241 49 229 93 146 86 133 67Z',dark)+
      path('M140 20 161 20 156 89 136 85 128 67Z M213 23 232 26 244 44 237 78 225 92 209 90Z',steel)+
      line('M184 30 175 56 193 50 182 75',glow,6))+rock(177,145,21,steel);
    return sculpt+path('M67 77 125 57 193 89 177 169 128 201 68 161Z',dark)+
      path('M72 106 98 100 127 119 155 98 185 109 167 147 131 179 91 150Z',steel)+
      path('M107 127 130 111 150 126 129 158Z',gold)+spark(129,133,15,glow)+
      mask(glow,-7)+group('translate(19 -8) scale(.83)',horns)+group('rotate('+swing+' 179 157)',hammer);
  }
  const captain=kind==='elite';
  const gear=kind==='2'?
    path('M36 106 94 135 163 133 222 102 214 130 167 157 92 157 42 131Z',gold)+
    path('M121 188 119 117 112 121 129 89 145 120 136 115 140 187Z',steel)+line('M50 116 128 177 216 115',glow,3):
    kind==='3'?
    oval(129,161,58,40,cloth,ink,4)+oval(129,156,52,34,gold,ink,3)+oval(129,156,42,26,'#ffeeb4',ink,2)+
    spark(129,156,21,'#da4e33')+mirror(line('M58 169 111 130',deepGate,7)+oval(110,130,9,9,steel,ink)):
    path('M144 116 183 101 215 119 206 177 177 198 148 173Z',captain?gold:steel)+
    path('M155 128 182 118 203 128 194 168 181 180 158 164Z',cloth)+spark(180,145,15,glow)+
    group('rotate('+(swing-23)+' 70 163)',path('M61 195 62 142 51 100 69 42 83 102 74 148 73 196Z',steel)+
    path('M46 144 93 139 85 153 54 155Z',gold));
  return (captain?mirror(path('M105 71 62 69 23 200 95 180Z',cloth)):'')+
    boots+hands+shell+mask(glow)+helmet+
    (captain?horns+path('M109 43 118 13 127 25 140 3 151 36 131 51Z',gold):kind==='3'?path('M121 48 112 12 155 22 132 31 137 48Z',cloth):'')+
    group('rotate('+(swing/2)+' 128 153)',gear);
}
const deepGate='#673e39';
function forest(kind:string,glow:string,_pose:Pose){
  const roots=mirror(path('M126 143Q68 129 33 199L75 171 40 228 99 204 120 174 101 236 129 214Z','url(#hair)')+
    line('M90 166Q69 206 53 217 M107 179 87 203','#d38b52',4));
  const leaves=mirror(path('M105 177Q25 173 22 99Q79 104 104 140Q57 90 88 36Q117 58 124 114Z',cloth)+line('M44 126 95 159 88 93',glow,3));
  const branch=mirror(path('M102 107 61 74 37 20 65 44 69 14 81 63 94 68 103 39 116 69Z','url(#hair)')+
    oval(78,54,12,9,cloth,ink)+spark(55,65,9,glow));
  const bud=group('translate(128 110)',[0,60,120,180,240,300].map(a=>group('rotate('+a+')',
    path('M-17-10Q-55-61 0-88Q53-54 17-8Z',a%120?'#da5268':'#a94470')+
    flat('M-10-19Q-22-54 0-74Q-4-51 13-26Z','#ffb289'))).join('')+
    oval(0,0,36,36,'#451a43',ink,4)+oval(0,0,28,28,'#7d335c',glow,3)+
    path('M-17-4 0-19 17-4 0 19Z',glow)+oval(0,0,4,12,ink));
  if(kind==='3') return roots+leaves+bud;
  if(kind==='2') return mirror(path('M132 133Q106 27 12 38L37 72 11 77Q47 156 111 142Q47 141 33 210Q94 230 127 163Z',cloth)+
    path('M101 120Q74 55 29 53L63 79 40 85 89 122Z M94 159Q70 161 50 198Q81 190 94 159Z','#765ea8')+
    oval(64,94,11,15,glow,ink)+line('M120 108Q113 56 91 44','#443054',5)+spark(93,44,10,glow))+
    oval(128,147,21,52,dark,ink,3)+group('translate(25 37) scale(.8)',mask(glow));
  if(kind==='boss') return roots+branch+leaves+
    path('M71 185Q48 65 96 47Q132 21 166 46Q200 73 181 184L151 154 125 212 93 146Z','url(#hair)')+
    path('M93 60Q146 16 160 70L151 99 126 116 102 102Z','#d9f1cb')+
    path('M84 53 69 21 110 36 128 12 152 37 186 21 161 66 130 54 99 71Z',gold)+spark(128,45,15,'#ef5073')+
    mirror(line('M102 78 122 86','#5e2350',4)+oval(116,85,4,3,'#c33664')+
      group('translate(-5 93) scale(.52)',bud)+path('M127 116 89 105 63 129 85 155 110 166 128 198Z',cloth))+
    group('translate(78 101) scale(.39)',bud);
  const big=kind==='elite';
  return roots+(big?branch:'')+
    path('M42 155 63 80 129 58 187 91 212 170 161 153 127 203 92 156Z','url(#hair)')+
    mirror(path('M43 100 83 113 69 163 54 180 41 171 28 175Z','url(#hair)')+
      path('M40 114Q15 62 35 46Q72 51 88 94L103 74 112 126Z',cloth))+
    path('M80 51 127 27 175 48 186 93 149 130 107 126 70 92Z','url(#hair)')+
    mirror(path('M79 70 119 82 109 96 92 92Z',ink)+oval(103,85,9,5,glow)+line('M82 62 115 70',gold,4))+
    path('M73 49Q68 21 94 35L122 14 145 33 171 21 181 48 125 63Z',cloth)+spark(129,53,11,glow)+
    (big?group('translate(73 98) scale(.43)',bud):'');
}


function anchor() {
  return oval(129,106,16,16,dark,steel,7)+path('M119 121 138 122 138 182Q166 186 185 161L165 159 211 125 206 182 194 171Q175 201 140 210L128 226 114 210Q72 198 58 174L46 182 44 124 91 160 74 162Q85 184 118 184Z',steel)+
    path('M89 131H168V143H89Z',gold)+line('M101 152 148 144 M105 163 143 157','#42568b',5);
}
function harbor(kind:string,glow:string,pose:Pose) {
  const captain=kind==='elite',boss=kind==='boss';
  const mist=path('M94 92Q65 131 34 126Q14 144 36 178L54 155Q75 195 29 220Q91 234 116 187L115 232Q168 198 160 166Q161 204 225 220L209 187 239 197Q212 146 153 93Z',cloth)+
    line('M47 136Q91 165 64 201 M185 166Q179 183 212 206',glow,3);
  const links=mirror([0,1,2,3,4,5].map(i=>group('rotate('+(i%2===0?56:-12)+' '+(32+i*11)+' '+(92+i*14)+')',
    oval(32+i*11,92+i*14,9,15,'none',ink,7)+oval(32+i*11,92+i*14,9,15,'none',steel,4))).join(''));
  if(kind==='2')return mist+path('M41 122Q62 26 137 28Q191 30 211 118L171 102 133 137 80 105Z',cloth)+
    mask(glow,9)+line('M121 50Q106 21 149 9L144 24 169 31 149 38',glow,7)+mirror(spark(66,105,9,glow));
  if(kind==='3')return mist+mask(glow,25)+links+group('translate(35 66) scale(.72)',anchor());
  const helm=path('M59 66 66 20 97 36 129 18 162 35 200 20 188 71 140 57 123 67 101 55Z',dark)+
    path('M49 54Q101 63 126 42Q168 62 212 52L193 71 131 58 68 73Z',gold)+spark(130,43,13,glow);
  const pole=path('M45 225 53 49 64 61 57 226Z',gold)+path('M19 40 40 62 51 15 67 62 87 39 74 84 36 84Z',steel);
  if(boss) return mist+boots+group('translate(-23 -11) scale(1.18)',shell)+hands+links+mask(glow)+helm+
    group('translate(14 4) rotate('+(pose==='attack'?12:pose==='cast'?-12:0)+' 129 158)',anchor());
  return boots+hands+shell+mask(glow)+
    (captain?helm:group('translate(-10 7)',helmet))+pole+
    (captain?group('translate(99 29) scale(.76)',anchor()):line('M145 134Q200 84 192 183Q168 198 147 167','#f6ce7d',8));
}
function ash(kind:string,glow:string,pose:Pose){
  const flame=path('M83 164Q23 130 68 47L83 93Q115 43 110 8L144 42Q148 73 163 65L181 30Q224 99 164 158Z',cloth)+
    path('M104 146Q58 119 92 73L105 98 130 50 145 101 173 80Q184 140 143 153Z',gold)+
    flat('M129 134Q104 124 123 90L133 102 141 84 151 124Z',glow);
  if(kind==='3') return path('M78 92 178 92 166 192 189 224H64L89 191Z',dark)+
    path('M72 98H184L170 121H85Z M81 185H174L186 213H68Z',gold)+
    line('M106 122 126 155 144 127 123 183',glow,6)+group('translate(35 -1) scale(.72)',flame);
  if(kind==='2')return group('translate(-27 2) scale(1.2)',flame)+
    path('M65 117 98 128 130 117 168 133 190 119 167 173 127 189 91 171Z',dark)+
    mirror(path('M96 142 120 150 116 158 102 155Z',glow)+spark(54,174,10,glow));
  const armor=mirror(path('M52 95 75 58 111 113 92 159 57 139 35 112Z',dark)+
    path('M46 105 52 66 74 95 89 87 101 116 79 119Z',cloth)+
    line('M56 122 86 132 92 119',glow,4));
  if(kind==='boss')return group('translate(-26 -2) scale(1.2 1)',flame)+
    mirror(path('M108 94 43 116 16 229 76 211 92 231 120 174Z',cloth))+
    boots+shell+hands+armor+mask(glow,6)+horns+
    path('M85 48 78 13 111 37 129 5 148 35 180 19 163 59 129 70Z',gold)+
    path('M114 46 129 24 144 47 129 63Z',cloth)+spark(128,44,9,glow)+
    group('translate(28 83) scale(.78 .59)',flame)+mirror(rock(48,162,24,dark)+spark(46,161,19,glow));
  const elite=kind==='elite';
  return boots+hands+shell+mask(glow)+helmet+(elite?armor+horns:'')+
    group('rotate('+(pose==='cast'?-6:17)+' 178 146)',
      path('M161 190 179 137 157 112 189 33 200 86 213 78 198 137 183 150 177 192Z',dark)+
      path('M177 132 191 67 195 110 203 99 190 136Z',cloth)+line('M156 136 201 149',gold,8))+
    (elite?group('translate(-32 82) scale(.68)',flame):'');
}
export function enemyArt(id:string,pose:Pose='idle') {
  const [zone,kind]=id.split('-');
  const tribe=Object.prototype.hasOwnProperty.call(tribes,zone)?zone:'gate';
  const palette=tribes[tribe];
  const actual=['1','2','3','elite','boss'].includes(kind)?kind:'1';
  return memoArt('enemy'+tribe+actual+pose,()=>{
    const draw=tribe==='gate'?gate:tribe==='forest'?forest:tribe==='harbor'?harbor:ash;
    const move={idle:'translate(0 0)',attack:'translate(9 0) rotate(5 128 210)',cast:'translate(-5 -3) rotate(-3 128 175)',hurt:'translate(-5 6) rotate(-4 128 169)',down:'translate(0 118) scale(1 .5)'}[pose];
    const accents=pose==='cast'?mirror(spark(34,100,17,palette[4])+spark(56,160,11,'white')):'';
    return frame(palette,group(move,draw(actual,palette[4],pose)+accents));
  });
}
