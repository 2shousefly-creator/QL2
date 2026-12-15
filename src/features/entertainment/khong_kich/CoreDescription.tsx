import React from "react";
import { Swords, Shield, Heart, HeartPulse, Crosshair, Zap, Timer, BatteryCharging, Gauge } from "lucide-react";

export const COMBAT_STAT_SEMANTICS = {
  firepower:{Icon:Swords,color:"#ef4444",names:["Hỏa Lực","Hoả Lực"]},
  armor:{Icon:Shield,color:"#60a5fa",names:["Giáp"]},
  maxHp:{Icon:Heart,color:"#22c55e",names:["Máu Tối Đa","HP tối đa"]},
  regen:{Icon:HeartPulse,color:"#86efac",names:["Hồi Máu mỗi giây","Hồi Máu/giây","Hồi Máu/s","Hồi Máu","HP Regen","Hồi HP","HP/s"]},
  crit:{Icon:Crosshair,color:"#f97316",names:["Tỷ Lệ Chí Mạng","Crit Chance"]},
  critDamage:{Icon:Zap,color:"#fb923c",names:["Sát Thương Chí Mạng"]},
  cooldown:{Icon:Timer,color:"#f9a8d4",names:["Điểm Hồi Kỹ Năng","Hồi Chiêu Cơ Bản","Hồi Chiêu thực tế","Hồi Chiêu còn lại","Thời Gian Hồi Chiêu","Giảm Hồi Chiêu","Hồi Chiêu"]},
  resource:{Icon:BatteryCharging,color:"#c4b5fd",names:["tốc độ hồi phục tài nguyên mỗi giây","tốc độ hồi phục tài nguyên","tốc độ Hồi Tài Nguyên mỗi giây","tốc độ Hồi Tài Nguyên/s","tốc độ Hồi Tài Nguyên","hồi phục tài nguyên","Hồi Tài Nguyên mỗi giây","Hồi Tài Nguyên/s","Hồi Tài Nguyên","Hồi Mana","Hồi Điện","Mana Tối Đa","Điện Tối Đa","Tài Nguyên Tối Đa","Điện"]},
  fireRate:{Icon:Gauge,color:"#facc15",names:["Tốc Độ Bắn Cơ Bản","Tỷ Lệ Tốc Độ Bắn","Tốc Độ Bắn Cộng Thêm","Tổng Tốc Độ Bắn","Tốc Độ Bắn hiệu lực","Tốc Độ Bắn"]},
} as const;
type Semantic = keyof typeof COMBAT_STAT_SEMANTICS;
const names=Object.entries(COMBAT_STAT_SEMANTICS).flatMap(([key,value])=>value.names.map(name=>({key:key as Semantic,name}))).sort((a,b)=>b.name.length-a.name.length);
const value=String.raw`[+−-]?\d+(?:[.,]\d+)*(?:%|s)?`;
const stat=names.map(v=>v.name === "Điện" ? String.raw`Điện(?!\s+Năng)` : v.name).join("|");
const bareStat=names.filter(v=>v.name !== "Điện").map(v=>v.name).join("|");
const units=String.raw`(?:\s+giây)?`;
// Stat-only mentions and aliases share exactly the same icon/color vocabulary.
const pattern=new RegExp(`(${value}${units}\\s+(?:tổng\\s+)?(?:${stat})|(?:${bareStat})(?:\\s*:\\s*${value})?|${value})`,"giu");
export function combatTextTokens(text:string): {text:string;semantic?:Semantic;number?:boolean;value?:string;label?:string}[] {
  return text.split(pattern).map((part,index)=>{
    if(index%2===0)return {text:part};
    const match=names.find(v=>part.toLocaleLowerCase("vi").includes(v.name.toLocaleLowerCase("vi")));
    if (!match) return {text:part,number:/\d/.test(part)};
    const amount=part.match(new RegExp(value))?.[0] ?? "";
    const unit=/\d\s+giây/i.test(part)?"s":"";
    let label:string=match.name;
    if(match.key==="firepower")label="Hỏa Lực";
    else if(match.key==="crit")label="Tỷ Lệ Chí Mạng";
    else if(match.key==="regen")label=/mỗi giây|\/giây|\/s|Regen/i.test(match.name)?"Hồi Máu/s":"Hồi Máu";
    else if(match.key==="maxHp")label="Máu Tối Đa";
    else if(match.key==="resource"&&/tài nguyên/i.test(match.name)&&!/tối đa/i.test(match.name))label=/mỗi giây|\/s/i.test(match.name)?"Hồi Tài Nguyên/s":"Hồi Tài Nguyên";
    else if(match.key==="cooldown"&&match.name==="Hồi Chiêu")label="Thời Gian Hồi Chiêu";
    if(/\btổng\s/i.test(part)&&!/^Tổng /i.test(label))label=`tổng ${label}`;
    return {text:part,semantic:match.key,number:!!amount,value:amount+unit,label};
  }).filter(token=>!!token.text);
}
// Only a complete package of numeric stat clauses gets line breaks. Decimal commas
// and commas in prose remain untouched; the catalog stays canonical.
export function CoreDescription({text, statLines = false, verbatim = false}:{text:string; statLines?:boolean; verbatim?:boolean}) {
  // Authored core prose is already localized. Highlight the original spans, without
  // converting "tài nguyên" to a regeneration stat or dropping punctuation/newlines.
  if (verbatim) return <span style={{whiteSpace:"pre-line"}}>{combatTextTokens(text).map((token, i) => {
    if (token.semantic) return <strong key={i} style={{color:COMBAT_STAT_SEMANTICS[token.semantic].color}}>{token.text}</strong>;
    return token.number ? <strong key={i} style={{color:"#fde047"}}>{token.text}</strong> : token.text;
  })}</span>;
  if (statLines) {
    const clauses = text.trim().replace(/[.]$/, "").split(/[,;]\s+|\s+và\s+/u);
    const direct = new RegExp(`^(?:${value})${units}\\s+(?:${stat})$`, "iu");
    if (clauses.length > 1 && clauses.every(clause => direct.test(clause.trim()))) {
      return <>{clauses.map((clause, i) => <span className="air-core-stat-line" key={i}><CoreDescription text={clause.trim()} /></span>)}</>;
    }
  }
  return <>{combatTextTokens(text).map((token,i)=>{
    if(token.semantic){const {Icon,color}=COMBAT_STAT_SEMANTICS[token.semantic];return <strong key={i} style={{color}}>{token.value && <>{token.value}{" "}</>}<Icon aria-hidden="true" style={{display:"inline",width:"1em",height:"1em",verticalAlign:"-.12em",marginRight:".15em"}}/>{token.label}</strong>;}
    return token.number?<strong key={i} style={{color:"#fde047"}}>{token.text}</strong>:token.text;
  })}</>;
}
