import sharp from 'sharp';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {base,pub,roster} from './subjects.mjs';
const labels=['Chiến cơ','Leviathan','Bão Từ','Tâm Bão Lôi Điện','Ảo Cảnh Phân Mảnh','Công Phá Tổ Máy','Cánh Rừng Bí Ẩn','Boss','Bộ phận và đơn vị phụ'];
const extras=['tempest_weakpoint','shieldPanel','escort_drone'];
const unique=['magneticMine','mirage_helper',...extras];
const names=[...roster,extras];
const old=JSON.parse(await readFile('src/assets/khong-kich/26.25.0/registry.json','utf8')).items;
function original(a){
 const f=old[a.id]?.frames.flat;
 if(f)return '26.25.0/'+f.page+' ['+f.rect+']';
 if(a.id==='magneticMine')return 'stage2-vfx-atlas (0,1)';
 if(a.id==='shieldPanel')return 'stage4-vfx-atlas #41';
 if(a.stage===5)return a.id==='hive_tyrant'?'26.31.1/hive-tyrant-idle':'26.31.4/hive-'+['normals','elites','mothers'][roster[5].indexOf(a.id)<6?0:roster[5].indexOf(a.id)<11?1:2]+' '+a.id;
 return '26.32.0/'+(a.id==='nyxara'?'nyxara_idle, fan, slash, spore, phase':a.id==='forest_web_node'?'vfx_web':/stinger|fae_moth/.test(a.id)?'stinger-moth':a.id.slice(7))+'.png';
}
export async function publish(pages,items){
 let table='# Đối chiếu hình thể 26.33.0\n\nMỗi tọa độ là x, y, rộng, cao theo pixel ở lớp flat. Cùng khóa trong registry.json có đủ tọa độ từng lớp. “QL” chỉ hình gốc của dự án, không cấp CC0. Tích hợp là trạng thái mã nguồn.\n\n| Màn | ID | Biến thể | Nguồn trước | Trang và khung mới | Lớp | Pivot | UI / Pixi / Canvas | Quyền | Tích hợp |\n|---|---|---|---|---|---|---|---|---|---|\n';
 const row=(a,state,stage=a.stage??'0–6',usage='thumbnail / rig / flat',shared=false)=>{
  const f=a.frames.flat;
  table+='| '+[stage,a.kind==='bosses'?'boss':a.id,state,original(a),f.page+' ['+f.rect+']',Object.keys(a.frames).join(', '),a.pivot.join(', '),usage,'QL',shared?'Dùng lại':'Mới'].join(' | ')+' |\n';
 };
 let index='# Không Kích · 26.33.0\n\nMẫu 36 px trên nền sáng và tối đặt cạnh hình chính. Lấy trực tiếp từ trang WebP đã đóng gói.\n';
 for(const [g,ids] of names.entries()){
  const cols=g===0||g>=7?3:4,cell=g===0||g>=7?360:282,step=g===0||g>=7?285:216;
  const W=cols*cell,H=step*Math.ceil(ids.length/cols)+76;
  const pictures=[];
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#081221"/><g font-family="Arial, sans-serif"><text x="24" y="47" font-size="25" font-weight="bold" fill="#eeefff">0${g}  /  ${labels[g]}</text><text x="${W-24}" y="45" text-anchor="end" font-size="16" fill="#80d7ed">KHÔNG KÍCH    ·    26.33.0</text>`;
  for(const [i,id] of ids.entries()){
   const a=items[id],f=a.frames.flat,[left,top,width,height]=f.rect;
   const sprite=sharp(pub+f.page).extract({left,top,width,height});
   const raw=await sprite.png().toBuffer();
   const x=i%cols*cell,y=68+Math.floor(i/cols)*step,S=step-55;
   const thumb=g===0?192:g===7?128:96;
   await sharp(raw).resize(thumb).webp({quality:93,alphaQuality:100}).toFile(pub+'thumb/'+id+'.webp');
   svg+=`<rect x="${x+7}" y="${y}" width="${cell-14}" height="${step-12}" rx="12" fill="#13243a"/><text x="${x+22}" y="${y+step-28}" font-size="16" fill="#deeffe">${id}</text>`;
   pictures.push({input:await sharp(raw).resize(S).png().toBuffer(),left:x+Math.floor((cell-S-52)/2),top:y+3});
   for(let j=0;j<2;j++){
    const sx=x+cell-72,sy=y+Math.round(S/2)-51+j*56;
    svg+=`<rect x="${sx}" y="${sy}" width="48" height="48" rx="7" fill="${j?'#030a14':'#edf5fb'}"/>`;
    pictures.push({input:await sharp(raw).resize(36).png().toBuffer(),left:sx+6,top:sy+6});
   }
   const usage=g===0?'Chọn, Solo, kết quả, đội / rig / flat':a.stage>=5?'Intel / khớp / khớp hoặc flat':unique.includes(id)?'theo ngữ cảnh / Pixi / Canvas':'Ghi chú / rig / flat';
   row(a,a.id==='tempest_weakpoint'?'Tempest lộ lõi':a.id==='nyxara'?'nyxara · nghỉ':a.kind==='bosses'?a.id+' · vào, các pha HP, vỡ':unique.includes(id)?'Phụ':'Cơ bản',undefined,usage);
  }
  const file='sheet-'+g+'.png';
  await sharp(Buffer.from(svg+'</g></svg>')).composite(pictures).png().toFile(base+file);
  index+='\n## '+labels[g]+'\n\n!['+labels[g]+']('+file+')\n';
 }
 row(items.kamikaze,'Tempest triệu hồi',2,'Pixi / Canvas',true);
 for(const id of roster[0])for(const [stage,usage] of [['0','Solo hai phía'],['4','Đối thủ gương'],['5, 6','Đồng minh AI']])row(items[id],usage,stage,'Chân dung / rig / flat',true);
 row(items.phantom,'Phân thân', '0–6','Pixi / Canvas',true);
 for(const id of ['mirage_wisp','parallax_lancer','echo_hunter','mirror_arbiter','refraction_ace','phantom_executioner','echo_bastion_prime','parallax_seraph','fracture_sovereign','parallax_zero'])row(items[id],'Chiếu theo chủ thể nếu runtime yêu cầu',4,'Pixi / Canvas, giữ màu và xung giả',true);
 for(const id of ['brood_ark','crucible_ark','hive_tyrant','forest_brood_queen','forest_ancient_cocoon','nyxara'])row(items[id],id+' · lộ lõi',items[id].stage,'Pixi / Canvas',true);
 for(const kind of ['fan','slash','spore','phase'])row(items.nyxara,'nyxara · '+kind,6,'Pixi / Canvas',true);
 for(const id of ['forest_stinger','forest_spirit_firefly'])row(items[id],'Triệu hồi',6,'Pixi / Canvas',true);
 row(items.satellite,'Hộ vệ x4',2,'Pixi / Canvas',true);
 row(items.micro_drone,'Triệu hồi theo đàn',2,'Pixi / Canvas',true);
 await writeFile(base+'mapping.md',table);
 await writeFile(base+'gallery.md',index);
 const files=[...Object.entries(pages),['bursts.webp',{width:1640,height:1640}]];
 let bytes=0,manifest='| Trang WebP | Kích thước | Byte |\n|---|---:|---:|\n';
 for(const [page,p] of files){
  const {size}=await stat(pub+page);bytes+=size;
  manifest+='| '+page+' | '+p.width+' × '+p.height+' | '+size+' |\n';
 }
 let thumbs=0;for(const id of Object.keys(items))thumbs+=(await stat(pub+'thumb/'+id+'.webp')).size;
 await writeFile(base+'pages.md','# Tài nguyên runtime\n\n'+manifest+'\n'+files.length+' trang, '+bytes+' byte. '+Object.keys(items).length+' thumbnail, '+thumbs+' byte.\n');
}
