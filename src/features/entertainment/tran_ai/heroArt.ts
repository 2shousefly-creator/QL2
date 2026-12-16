import { artIndex, cloth, flat, frame, gold, group, hair, ink, line, memoArt, mirror, oval, palettes, path, spark, steel } from './artPrimitives';
import type { Pose } from './artPrimitives';

const skin='url(#skin)',dark='url(#dark)';
const crystal=(x:number,y:number,r:number,color:string)=>group('translate('+x+' '+y+') scale('+(r/12)+')',
  path('M0-13 10-3 6 9 0 14-9 5-10-2Z',color,ink,2)+flat('M0-13 5-4 0 5-9-2Z','#fffad9')+flat('M0 5 10-3 6 9 0 14Z','#27395566'));
function eye(x:number,y:number,color:string,flip:number,stare:boolean,shut:boolean){
  return group('translate('+x+' '+y+') scale('+flip+' 1)',
    shut?line('M-9 0Q-1 6 8 0',ink,3):
    flat(stare?'M-10-4Q-1-4 8 0Q3 10-7 6Z':'M-9-3Q1-7 9-1Q5 11-6 7Z','#fff9ed')+
    oval(1,2,5,6,ink)+oval(1,3,3.6,4,color)+oval(2,0,1.7,1.7,'white')+
    line(stare?'M-11-5 -4-5 9-1 M-8-11 6-7':'M-11-6 -8-3Q1-7 9-1 M-6-10Q0-12 7-8',ink,2.7));
}
function head(n:number,pose:Pose) {
  const [main,deep,,shine,glow]=palettes[n];
  const length=[2,3,6,8,9,10,11,12,13,15].includes(n);
  const sharp=[0,1,3,4,5,6,7,10,11].includes(n);
  const tired=pose==='down'||pose==='hurt';
  const face=path('M92 62Q89 38 124 37Q167 31 166 71L164 92Q157 111 137 119Q111 115 99 99L89 86Z',skin)+
    path('M101 83Q83 70 88 88Q91 98 104 97',skin)+
    flat('M92 69L116 57 162 59 164 79 154 70 133 71 127 79 122 69 104 79 101 95Z','#ac544c55')+
    eye(118,85,glow,1,sharp,tired)+eye(150,84,glow,-.83,sharp,tired)+
    line('M137 91 139 94 136 95','#bd6e5b',1.6)+
    (pose==='cast'?path('M130 101L144 101Q137 111 130 101Z','#ad4a52',ink,1.6):line(sharp?'M131 104 142 103':'M130 102Q136 107 143 102','#8a4141',2))+
    (sharp?line('M107 93 112 95','#da8a70',2):flat('M109 95 121 94 119 97 108 98Z M150 94 160 93 159 96 150 97Z','#f5917b88'))+
    (n===5||n===7?path('M102 96Q115 104 124 102L136 99 148 103 161 98 155 113 138 127 114 118Z',hair,ink,2)+line('M128 106L139 108 145 106','#fbd0a1',2):'');
  const under=path(length?'M89 72Q78 14 151 30Q184 34 174 106L192 149 158 134 151 123 101 133 72 147 83 99Z':'M84 70Q87 22 151 32Q185 45 171 92L158 105 107 110 86 104 91 93 78 98Z',hair);
  const fringe=path([
    'M87 77Q78 24 134 30L155 19 154 34Q182 44 169 77L148 59 144 72 133 61 112 80 114 66 99 89Z',
    'M84 80 87 43 103 41 102 26 116 31 140 16 157 40 170 34 170 67 151 58 132 73 135 57 108 75 103 91Z',
    'M87 94Q70 49 103 36Q131 11 159 40Q181 42 169 79L154 61 140 51Q136 72 111 77L118 62 100 79 95 101Z',
    'M83 75 91 36 102 38 103 16 126 32 144 9 150 31 174 24 162 44 177 60 174 84 156 67 145 74 146 54 114 79 118 59 99 93Z',
  ][n%4],hair)+flat('M89 60Q109 31 137 40L110 49 107 57 102 51Z M142 39Q160 39 163 58L152 47Z',shine)+
    line('M93 56Q110 37 129 40',length?'#ffecc899':'#aee8ff88',2);
  const trim=[
    path('M83 73Q86 20 130 23Q163 20 175 59L166 69 139 54 124 60 104 61 99 90 88 83Z',steel)+
      path('M81 59 114 49 135 54 164 46 177 58 155 57 133 68 112 58 91 73Z',gold)+crystal(133,54,10,main)+path('M118 39 123 11 143 4 135 21 144 31 135 50Z',cloth),
    path('M74 31 107 48 136 37 160 47 184 27 171 62 142 59 133 70 109 59 93 69Z',gold)+
      path('M88 40 84 67 103 78 97 58Z M174 35 177 63 167 69 168 51Z',cloth)+crystal(136,49,8,deep),
    path('M84 93 91 68 76 62 65 38 94 52 92 32 111 53 104 72Z M168 59 189 34 185 59 173 74Z',steel)+
      path('M92 54 78 47 84 62 103 71Z',cloth)+line('M104 53Q130 68 169 49',gold,4)+crystal(132,60,9,main),
    path('M76 23 88 43 110 54 100 81 76 56 70 34Z M185 19 167 49 154 51 164 76 181 56 192 28Z',dark)+
      path('M75 21 90 44 101 49 79 46Z M185 19 180 41 165 49Z',gold)+path('M100 88 125 99 137 97 161 90 157 112 138 126 112 115Z',dark)+line('M110 97 137 109 154 102',glow,3),
    path('M78 63Q109 45 163 54L173 64Q134 56 94 76L75 97 77 76 56 69Z',cloth)+
      line('M90 67Q134 50 169 61',gold,3)+crystal(102,62,7,glow),
    path('M77 48 88 25 101 34 113 20 123 42 104 51 99 79Z',gold)+
      line('M122 70 94 106M133 74 107 111','#943831',2.5)+path('M87 84 100 80 97 97 84 102Z',steel),
    path('M67 114 74 58Q76 19 119 21L166 6 157 24Q203 51 173 105L159 77 169 57 133 42 110 57 92 98 104 112Z',cloth)+
      line('M86 83 104 53 133 39 168 54',gold,3)+path('M81 58 53 30 74 31 89 48Z',steel)+crystal(87,58,9,glow),
    path('M70 52 84 38 82 23 95 28 100 17 118 40 146 39 164 32 178 36 178 48 159 60 105 61 92 72Z',cloth)+
      path('M111 39 122 21 135 36 149 26 151 43 137 56 114 53Z',gold)+crystal(132,39,7,main)+line('M93 75 99 88 94 98','#ffe48b',4),
    path('M49 67Q72 45 132 14Q196 41 208 58L172 69 136 57 86 74Z',gold)+
      path('M64 61 132 17 190 49 135 44 100 53Z','#f5d986',deep,2)+line('M91 58 134 23 169 49M115 47 132 20',deep,2)+
      path('M139 20 146 4 154 7 145 25Z',cloth)+line('M76 66Q80 102 122 108',main,3),
    path('M82 66 66 37 85 44 81 13 108 45 102 62Z M160 43 183 12 178 43 191 34 174 68Z',gold)+
      path('M127 35 143 29 133 49 148 46 124 74 129 54 117 56Z',glow,deep,2)+spark(100,66,10,'white'),
    path('M75 73 61 34 93 49 107 40 148 36 158 48 193 20 182 59 163 65 145 58 128 63 113 55 96 69 96 94Z',steel)+
      path('M90 55 76 40 93 48 100 60Z M182 36 174 55 159 57Z',cloth)+crystal(136,52,10,main)+line('M102 94 164 97 153 111 136 121 110 110Z',deep,5),
    path('M79 69Q68 57 79 34L85 17 91 41 105 37 109 14 128 38 136 45 168 25 168 44 186 37 169 66 140 59 132 73 108 62Z',cloth)+
      line('M88 46 94 55 119 49 136 57 169 48',gold,4)+crystal(135,57,8,glow),
    path('M85 69 89 42 105 32 104 15 149 14 146 33 175 50 174 63 128 49Z','#eeeccf')+
      path('M84 53Q137 25 175 52L172 62Q145 46 88 64Z',cloth)+path('M99 54Q62 42 75 22Q101 22 99 54Z M100 54Q112 24 126 36Q119 52 100 54Z','#8bdfab')+crystal(102,54,8,glow),
    path('M84 75 69 57 78 33 85 17 96 35 111 47 107 61Z M162 44 181 24 184 52 169 61Z',gold)+
      oval(95,60,14,13,cloth,ink,3)+spark(95,60,12,glow)+crystal(92,85,8,glow)+path('M112 50 126 37 141 48 154 40 158 51 135 56Z',gold),
    path('M89 54Q53 39 65 15Q89 5 110 33Z M154 34Q175 4 194 23Q198 53 167 54Z',hair)+
      path('M98 48 73 31 93 33 99 22 113 39 144 40 162 24 167 35 190 36 166 55 125 49Z',cloth)+
      line('M102 44 132 49 164 44',gold,4)+crystal(132,47,9,main),
    path('M87 72 74 40 99 48 109 15 129 35 141 5 155 42 173 28 170 57 149 54 137 67 118 54 100 62Z',dark)+
      path('M74 39 100 49 111 23 128 54 142 14 147 48 170 37 148 59 130 65 106 59Z',gold)+crystal(130,53,11,main)+
      line('M91 65 86 86 91 106 86 126',glow,3)+spark(87,126,9,glow),
  ][n];
  return under+face+fringe+trim+
    (length?oval(100,99,3,5,gold,ink)+crystal(99,108,5,glow):'')+
    (pose==='cast'?spark(153,81,6,'#ffffff'):'');
}

// Each tool is drawn in local space with the main wrist at (177,157).
function emblem(n:number) {
  const [main,deep,,,glow]=palettes[n];
  const staff=path('M169 220 175 73 184 73 180 220Z',gold)+
    path('M168 139 187 141 183 163 167 161Z',cloth)+line('M172 196 180 192',deep,4);
  const blade=path('M174 185 171 151 166 107 182 47 198 108 184 149 181 184Z',steel)+
    flat('M182 56 182 141 193 109Z','#e1f5ff')+path('M151 128 178 136 203 127 198 143 179 150 156 144Z',gold)+
    crystal(178,140,7,glow);
  const shield=path('M145 133 181 115 226 131 223 174Q217 201 181 220Q153 204 143 176Z',gold)+
    path('M152 138 182 124 219 136 214 172Q209 193 182 211Q158 193 151 170Z',cloth)+
    path('M159 147 171 151 181 133 190 152 211 145 192 167 183 197 174 169Z',gold)+crystal(183,162,11,glow);
  switch(n) {
    case 0:return shield+path('M151 133 140 107 172 121 182 108 192 124 226 108 217 135 187 139 180 151 170 136Z',steel);
    case 1:return group('translate(-6 -5)',shield)+path('M149 135 138 119 143 156 157 166 146 184 162 182 174 212 186 186 210 180 196 166 216 152 219 116 198 136 184 146 176 172 167 145Z',steel)+crystal(175,157,9,main);
    case 2:return staff+path('M178 106 141 79 137 41 152 58 147 25 169 48 179 68 202 29 198 58 220 47 209 81Z',steel)+
      path('M144 58 165 72 181 98 201 63 207 69 188 98 175 108Z',cloth)+crystal(179,74,15,glow);
    case 3:return group('rotate(18 178 157)',blade)+path('M160 128 175 101 193 112 212 57 216 125 186 149Z',dark)+line('M186 133 206 92 196 127',glow,4);
    case 4:return staff+path('M135 57 209 52 226 69 221 101 144 108 131 89Z',dark)+
      path('M133 57 151 54 159 104 135 100 128 86Z M195 53 213 50 228 66 224 99 204 106Z',steel)+
      path('M170 69 183 62 193 78 180 95 166 85Z',gold)+flat('M181 65 179 78 188 76 174 91 178 80 170 81Z',glow);
    case 5:return group('rotate(19 178 157)',path('M169 170 167 126Q153 84 176 35L210 25Q182 65 196 126L184 154 182 182Z',steel)+
      flat('M197 38Q178 76 189 117L177 130Q164 85 183 48Z','#fff7d8')+
      path('M156 127 182 136 211 115 205 139 183 153 158 143Z',gold)+crystal(181,138,8,glow));
    case 6:return group('rotate(30 175 151)',blade)+path('M154 175 178 159 195 164 176 184 126 210Z',steel)+flat('M168 178 144 194 173 168Z',glow);
    case 7:return staff+oval(180,66,13,13,'none',gold,7)+path('M138 74 164 99 149 99Q185 131 214 97L198 99 223 69 229 108 221 105Q181 156 138 107L128 113Z',steel)+
      line('M183 88 182 137',deep,4)+crystal(181,118,10,glow);
    case 8:return line('M158 66 157 228',glow,2)+path('M155 65Q205 85 208 142Q215 202 155 229L166 212Q197 183 193 149Q199 95 173 85Z',gold)+
      path('M204 150 228 123 220 147 243 151 217 161 226 182Z',cloth)+line('M150 153 231 153',glow,4)+crystal(197,151,9,glow);
    case 9:return staff+path('M170 115 188 77 156 85 196 30 187 66 210 59Z',gold)+
      path('M168 90 149 69 165 33 138 56 137 78Z M201 98 216 67 219 103 191 112Z',cloth)+spark(191,65,19,'white')+crystal(178,104,9,glow);
    case 10:return group('rotate(-20 178 157)',path('M163 220 177 50 189 44 183 160 191 200 178 222Z',steel)+
      path('M116 82 170 102 215 76 226 60 224 88 184 119 169 116 117 94Z',cloth)+line('M117 88 174 147 220 78',glow,3)+
      path('M163 64 181 39 196 61 181 57Z',gold)+crystal(179,121,10,glow));
    case 11:return path('M159 184 169 115 180 83 198 117 203 176 185 192Z',gold)+path('M179 133Q148 114 154 93L164 99Q150 74 182 37Q176 68 200 78L206 56Q232 110 190 133Z',cloth)+
      flat('M183 129Q161 105 179 83Q181 103 199 96Q205 111 183 129Z',glow)+spark(180,106,13,'white');
    case 12:return staff+path('M180 98Q136 75 148 44Q174 48 180 80Q181 37 217 38Q213 78 180 98Z',cloth)+
      path('M181 100Q141 115 131 85Q160 74 181 100Q204 68 227 81Q217 112 181 100Z','#8ad78c')+crystal(180,82,14,glow)+spark(204,49,11,'white');
    case 13:return path('M175 165 174 105 213 102 217 113 189 117 187 165Z',gold)+
      line('M207 111 210 142',gold,3)+path('M186 143 210 136 232 145 228 176 209 191 189 177Z',cloth)+
      oval(209,161,13,19,glow,ink)+line('M181 143 233 144 M190 179 228 180',gold,6)+spark(209,161,13,'white');
    case 14:return path('M155 121 209 148 200 197 142 179Z',cloth)+oval(157,151,24,31,gold,ink,4)+oval(158,151,18,24,'#fff0b0',deep,2)+
      path('M173 131 199 182 204 146 174 173Z','none',gold,3)+line('M165 156 208 102',deep,8)+oval(209,101,11,11,gold,ink)+spark(151,150,9,main);
    default:return staff+path('M203 37Q152 48 177 84Q195 105 225 68Q213 126 168 105Q128 78 158 43Q179 25 203 37Z',gold)+
      crystal(188,67,14,glow)+spark(192,63,8,'white')+line('M162 99Q191 132 221 103L215 141',main,4)+spark(214,143,11,glow);
  }
}

function costume(n:number, pose:Pose) {
  const [primary,deep,,,glow]=palettes[n], heavy=n<6||n===7;
  const lifted=pose==='cast';
  const left=group('rotate('+(lifted?39:pose==='attack'?23:0)+' 90 132)',
    path('M92 119Q72 121 64 154L55 169 71 181 103 154 114 125Z',cloth)+
    path('M66 148 90 158 79 176 57 166Z',heavy?steel:gold)+
    path('M58 165 75 173 73 188 59 190 51 179Z',dark)+line('M57 176 66 182',gold,2));
  const armor=heavy?
    path('M91 119 113 111 134 124 152 112 174 126 161 156 130 174 100 153Z',steel)+
    path('M101 131 128 143 160 129 156 145 130 163 105 146Z',cloth)+
    mirror(path('M94 114 113 125 91 145 62 143 71 122Z',heavy&&n!==1?steel:gold)+
      path('M60 144 84 132 96 137 90 147 66 151Z',gold)+flat('M77 123 99 119 81 127 69 140Z','#ffffffa8'))+
    path('M106 119 128 127 156 118 137 141 130 156 122 140Z',gold)+crystal(129,135,8,primary):
    path('M77 138 89 118 115 108 141 118 150 109 177 124 184 144 160 152 157 180 91 178 101 148Z',cloth)+
    path('M111 112 140 132 164 116 152 140 127 151 97 130Z',gold)+
    path('M105 116 132 128 153 114 143 130 127 142 102 132Z',deep)+
    line('M146 139 108 163 M151 144 119 163',gold,3)+crystal(130,135,7,glow);
  const belt=path('M96 155Q127 168 160 154L162 170 131 179 95 169Z',dark)+
    line('M99 159 129 167 159 159',gold,3)+crystal(130,167,9,glow);
  const skirt=path(['M96 161 127 165 128 207 102 198 77 200Z M131 166 160 160 177 192 151 189 138 208Z',
    'M99 165 129 156 165 162 185 197 128 184 80 204Z',
    'M98 163 155 162 178 215 145 206 128 221 98 207 73 212Z',
    'M95 165 160 160 177 196 129 211 95 193 75 196Z'][n%4],cloth)+
    line('M95 172 122 179 109 192 M140 193 134 178 162 168',gold,3);
  const boots=mirror(path('M95 167 129 177 112 204 110 230 78 234 73 224 87 213Z',dark)+
    path('M84 200 110 195 113 212 85 216Z',heavy?steel:cloth)+line('M85 206 110 203 M79 227 109 223',gold,3));
  const cape=path(['M105 111Q59 126 27 203L76 189 89 219 140 188 191 214Q190 121 153 118Z',
    'M103 112Q66 135 38 126Q60 178 28 191L59 191 35 219Q105 205 126 166L175 176Q171 130 145 110Z',
    'M101 111Q52 149 70 208L93 195 82 220 131 193 178 219 179 196 209 203Q184 136 157 114Z',
    'M116 111Q65 124 50 174L63 173 44 204 76 196 66 229 124 183 167 196 186 174 193 205 212 168Q172 115 148 111Z'][n%4],deep)+
    line('M95 125Q77 153 66 178 M110 129Q94 162 87 177',primary,4);
  const crest=lifted?mirror(spark(83,66,13,glow)+spark(54,112,8,'#fffbd6')+spark(71,179,12,glow)):'';
  const right=group('rotate('+(lifted?-12+(n%4)*4:pose==='attack'?8:pose==='hurt'?5:0)+' 159 129)',
    path('M154 130 168 121 183 138 184 158 168 167 154 150Z',cloth)+emblem(n)+
    (n===0||n===1||n===14?'':path('M162 152 177 145 188 154 185 167 169 169 159 161Z',dark)+line('M171 156 182 154 M173 161 184 159',gold,2)));
  // Keep feet at y=235, while the portrait uses the unscaled head drawing.
  // The weapon arm has its own pivot; the staff never inherits leg stretch.
  const body = group('translate(0 -46) scale(1 1.2)',cape+boots+skirt+left+armor+belt);
  const collar=path('M107 77 144 78 148 97 127 107 106 94Z',dark);
  const face=group('translate(30 1) scale(.765)',head(n,pose));
  const arm=group('translate(18 0) scale(.9)',right);
  return crest+body+collar+face+arm;
}
export function heroArt(id:string,pose:Pose='idle'){
  const n=artIndex(id,16);
  return memoArt('hero'+n+pose,()=>{
    const move={ idle:'translate(0 0)', cast:'translate(0 -2)', attack:'rotate(3 128 223)', hurt:'rotate(-6 128 223)', down:'translate(0 84) scale(1 .64)' }[pose];
    return frame(palettes[n],group(move,costume(n,pose)));
  });
}
export function heroPortrait(id:string){
  const n=artIndex(id,16);
  return memoArt('face'+n,()=>{
    const [,deep,,,glow]=palettes[n];
    const bg=flat('M55 6H201V152H55Z',cloth)+flat('M60 151 108 8 117 8 72 151Z M164 7H188L123 151H102Z',deep)+
      oval(128,76,60,60,'none',glow,2)+mirror(spark(71,93,10,glow))+
      path('M69 155Q61 112 113 109L145 107Q188 107 193 157Z',steel)+
      path('M80 118 127 133 171 113 180 150 83 156Z',cloth)+crystal(131,130,10,glow);
    return frame(palettes[n],bg+head(n,'idle'),'59 10 138 138',256);
  });
}
