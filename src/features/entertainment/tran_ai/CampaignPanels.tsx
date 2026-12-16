import { useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowRight, Award, BookOpen, Check, ChevronDown, CircleHelp, Coins, Compass, Crown, Flag, Gem,
  Heart, Info, LockKeyhole, Map, Milestone, RotateCcw, Settings, Shield, Sparkles, Star, Sword,
  Swords, Trophy, Users, Zap,
} from 'lucide-react';
import { enemyArt, heroArt, heroPortrait, sigilIcon, skillIcon } from './art';
import { mapArt, sceneArt } from './environment';
import { HEROES, ENEMIES, REGIONS, SIGILS, STAGES } from './catalog';
import { getTeamLevel, isStageOpen, rankUpgradeCost, type recordWin } from './progress';
import type { BattleSnapshot, CampaignProgress, HeroRole, RegionId, Stage } from './model';

type Profile = CampaignProgress;
export const allStages = Object.values(STAGES).sort((a,b) =>
  REGIONS.findIndex(r=>r.id===a.region) - REGIONS.findIndex(r=>r.id===b.region) || a.order - b.order
);
const campaign = allStages.filter(s=>s.kind !== 'rematch');
const stageNames = { normal:'Ải thường', side:'Đường nhánh', elite:'Tinh anh', boss:'Trùm', rematch:'Tái đấu' };
const roleTitle:Record<HeroRole,string> = {
  tank:'Đỡ đòn', fighter:'Đấu sĩ', mage:'Pháp sư', marksman:'Xạ thủ', support:'Hỗ trợ',
};
const numeral = ['I','II','III','IV'];
export const regionOf = (s:Stage) => REGIONS.find(r=>r.id===s.region)!;
export const nextAvailable = (p:Profile) =>
  campaign.find(s=>s.kind !== 'side' && !p.cleared[s.id] && isStageOpen(p,s)) ??
  campaign.find(s=>!p.cleared[s.id] && isStageOpen(p,s)) ??
  allStages.find(s=>s.kind === 'rematch' && !p.cleared[s.id] && isStageOpen(p,s));
const stageUnlock = (id:string) => allStages.find(s=>s.unlock === id);
const colorStyle = (color:string) => ({'--tint':color} as CSSProperties);
const number = (n:number) => Math.round(n).toLocaleString('vi-VN');
export const clock = (time:number) => Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2,'0');
export const bossStage = (s:Stage) => s.kind==='boss' || s.kind==='rematch';
export function Money({p}:{p:Profile}) {
  return <div className="ta-money">
    <span aria-label={p.gold+' vàng'}><Coins/>{number(p.gold)}</span>
    <span aria-label={p.books+' sách'}><BookOpen/>{p.books}</span>
  </div>;
}
function Stars({count}:{count:number}) {
  return <span className="ta-stars" aria-label={count+' trên 3 sao'}>{[1,2,3].map(i=>
    <Star key={i} fill={i<=count?'currentColor':'none'} />
  )}</span>;
}
type HomeLink = 'map'|'roster'|'sigils'|'guide'|'settings'|'credits';
export function Home({p,open,stage}:{p:Profile;open:(name:HomeLink)=>void;stage:Stage}) {
  const count = campaign.filter(s=>p.cleared[s.id]).length;
  const chapter = regionOf(stage);
  const menu = [
    ['roster','Tướng',Users], ['sigils','Ấn',Gem], ['guide','Cách chơi',CircleHelp], ['settings','Cài đặt',Settings],
  ] as const;
  return <section className="ta-home">
    <div className="ta-cover">
      <img className="ta-bg" src="/games/tran-ai-keyart.webp" alt="" />
      <div className="ta-cover-flare"/>
      <div className="ta-logo"><div>Chiến dịch</div><h1>Trấn Ải</h1></div>
      <div className="ta-caption"><span>Đội cấp {getTeamLevel(p)}</span><span>{count} / 24 ải</span></div>
    </div>
    <div className="ta-home-menu">
      <div className="ta-track" aria-hidden="true"><i style={{width:count/24*100+'%'}}/></div>
      <div className="ta-row"><div className="ta-eyebrow">{stage.kind==='rematch'?'Tái đấu':'Chương '+numeral[chapter.chapter-1]} · {chapter.name}</div>
        <Money p={p}/>
      </div>
      <h2>{stage.title}</h2>
      <button className="ta-cta" onClick={()=>open('map')}><Map/>{count===0?'Mở bản đồ':'Tiếp tục hành trình'}<ArrowRight/></button>
      <div className="ta-actions">{menu.map(([id,label,Icon])=>
        <button key={id} onClick={()=>open(id)}><Icon/>{label}</button>
      )}</div>
      <button className="ta-link" onClick={()=>open('credits')}><Info/>Giới thiệu & ghi công</button>
    </div>
  </section>;
}
const mapSlots = [[32,87],[61,70],[38,51],[78,44],[29,30],[57,13]];
const routeEffects:Record<RegionId,string> = {
  gate:'Chặn một đợt viện binh', forest:'Giảm một đợt tích độc',
  harbor:'Trì hoãn lần kéo đầu', ash:'Bỏ một đợt tăng nhiệt',
};
export function CampaignMap({p,stage,choose,assemble}:{p:Profile;stage:Stage;choose:(s:Stage)=>void;assemble:()=>void}) {
  const region = regionOf(stage);
  const stages=campaign.filter(s=>s.region===region.id);
  const main=stages.filter(s=>s.kind!=='side');
  const side=stages.find(s=>s.kind==='side')!;
  const nodes=[...main.slice(0,3),side,...main.slice(3)];
  const rematch = allStages.find(s=>s.region===region.id && s.kind==='rematch');
  const open = isStageOpen(p, stage);
  const complete = p.cleared[stage.id];
  const remaining = stage.requires.filter(id=>!p.cleared[id]).map(id=>STAGES[id]?.title).filter(Boolean);
  const branchActive = !!p.cleared[side.id];
  const picture=useMemo(()=>mapArt(region.id),[region.id]);
  return <>
    <nav className="ta-regions" aria-label="Chương">{REGIONS.map((r,i)=>{
      const list=campaign.filter(s=>s.region===r.id);
      return <button key={r.id} aria-pressed={r.id===region.id} onClick={()=>choose(list.find(s=>s.kind!=='side' && isStageOpen(p,s) && !p.cleared[s.id])??list.find(s=>!p.cleared[s.id])??list[list.length-1])}>
        <small>{numeral[i]} · {list.filter(s=>p.cleared[s.id]).length}/6</small>{r.name}
      </button>;
    })}</nav>
    <section className="ta-map" style={colorStyle(region.color)} aria-label={'Bản đồ '+region.name}>
      <img className="ta-bg" src={picture} alt=""/>
      <svg className="ta-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M32 87 Q68 90 61 70 T38 51 Q20 43 29 30 T57 13"/>
        <path d="M61 70 Q82 61 78 44" strokeDasharray="2 2"/>
      </svg>
      {nodes.map((s,i)=>{
        const done = p.cleared[s.id], closed = !isStageOpen(p,s);
        const NodeIcon = closed?LockKeyhole:done?Check:s.kind==='elite'?Shield:s.kind==='boss'?Crown:s.kind==='side'?Milestone:Flag;
        const label = s.kind==='side'?'Nhánh':s.kind==='elite'?'Tinh anh':s.kind==='boss'?'Trùm':'Ải '+(i+1);
        return <button key={s.id} className={'ta-node '+(closed?'ta-muted':done?'ta-cleared':'')} style={{left:mapSlots[i][0]+'%',top:mapSlots[i][1]+'%'}}
          aria-pressed={stage.id===s.id} aria-label={label+' · '+s.title+(closed?', chưa mở':done?', '+done+' sao':'')}
          onClick={()=>choose(s)}><NodeIcon/><span>{label}</span></button>;
      })}
      {rematch && isStageOpen(p,rematch) && <button className="ta-rematch" aria-pressed={stage.id===rematch.id} onClick={()=>choose(rematch)}><RotateCcw/>Tái đấu</button>}
    </section>
    <section className="ta-sheet ta-stage-info">
      <div className="ta-row"><span className="ta-eyebrow">{stageNames[stage.kind]} · Cấp {stage.level}</span>{!!complete && <Stars count={complete}/>}</div>
      <h2>{stage.title}</h2>
      <p>{stage.intro}</p>
      {(stage.kind==='side' || bossStage(stage)) && <p className="ta-note"><Milestone/>{branchActive?'Đã hỗ trợ: ':'Thắng nhánh: '}{routeEffects[stage.region]}.</p>}
      {open?<><p className="ta-note"><Award/>{complete?'Thắng lại: '+Math.max(1,Math.floor(stage.gold/4))+' vàng':'Thắng lần đầu: '+stage.gold+' vàng · '+stage.books+' sách'+(stage.unlock?' · '+HEROES[stage.unlock].name:'')}</p>
        <button className="ta-cta" onClick={assemble}><Users/>Xếp đội<ArrowRight/></button></>:<p className="ta-note"><LockKeyhole/>Cần thắng {remaining.join(', ') || 'các ải chính trước đó'}.</p>}
      <details><summary><Compass/>Chuyện vùng {region.name}<ChevronDown/></summary><p>{region.intro}</p></details>
    </section>
  </>;
}
export function HeroCard({id, active, note, pick,locked=false}:{id:string;active?:boolean;note?:string;pick:()=>void;locked?:boolean}) {
  const h=HEROES[id];
  return <button className={'ta-unit '+(locked?'ta-muted':'')} aria-pressed={active} onClick={pick} style={colorStyle(h.color)}>
    <img alt="" loading="lazy" src={heroPortrait(id)}/>
    {locked?<LockKeyhole className="ta-corner"/>:note?<span className="ta-corner">{note}</span>:null}
    <span>{h.name}</span>
  </button>;
}
export function TeamPanel({p,stage,team,swap,start,inspect}:{p:Profile;stage:Stage;team:string[];swap:(team:string[])=>void;start:()=>void;inspect:(id:string)=>void}) {
  const [idx, setIdx]=useState(0);
  const options=Object.values(HEROES).filter(h=>p.unlocked.includes(h.id));
  const opposition=[...new Set(stage.waves.flat())].map(id=>ENEMIES[id]).filter(Boolean);
  function assign(id:string) {
    const next=[...team];
    const old=next.indexOf(id);
    if(old>=0)next[old]=next[idx];
    next[idx]=id;
    swap(next);
    setIdx((idx+1)%4);
  }
  return <>
    <section className="ta-sheet">
      <div className="ta-row"><h2>{stage.title}</h2><span className="ta-eyebrow">Cấp {stage.level}</span></div>
      <p>{stage.intro}</p>
      <div className="ta-enemies">{opposition.map(e=><div key={e.id}><img src={enemyArt(e.id)} alt=""/>{e.name}</div>)}</div>
    </section>
    <section className="ta-sheet">
      <div className="ta-row"><h3>Đội cấp {getTeamLevel(p)}</h3><span>{stage.waves.length} đợt địch</span></div>
      <div className="ta-lanes"><span>Hàng trước</span><span>Hàng sau</span></div>
      <div className="ta-cards">{team.map((id,i)=><HeroCard key={i} id={id} active={idx===i} note={String(i+1)} pick={()=>setIdx(i)}/>)}</div>
      <button className="ta-link" onClick={()=>inspect(team[idx])}><BookOpen/>{HEROES[team[idx]].ultimate.name} · Xem chiêu và ấn</button>
      {team.some(id=>p.equipped[id]==='s11')&&!team.includes('h07')&&<p className="ta-note">Đội thiếu Kẻ Đi Săn nên ấn {SIGILS.s11.name} chưa thể kích hoạt.</p>}
      <p className="ta-hint">Chọn một vị trí ở trên, rồi chạm tướng bên dưới để thay hoặc đổi chỗ.</p>
      <div className="ta-cards">{options.map(h=><HeroCard key={h.id} id={h.id} active={team[idx]===h.id} note={team.includes(h.id)?String(team.indexOf(h.id)+1):undefined} pick={()=>assign(h.id)}/>)}</div>
    </section>
    <div className="ta-dock"><button className="ta-cta" onClick={start}><Swords/>Xuất trận</button></div>
  </>;
}

export function Roster({p,id,select,toSigils,rankUp,refund,readOnly}:{
  p:Profile;id:string;select:(id:string)=>void;toSigils:()=>void;rankUp:()=>void;refund:()=>void;readOnly:boolean
}) {
  const hero=HEROES[id], owned=p.unlocked.includes(id), rank=p.ranks[id]||1;
  const required=stageUnlock(id);
  const cost=rankUpgradeCost(rank);
  const sigil=SIGILS[p.equipped[id]];
  const skills=[['ultimate','Chủ lực'],['auto','Tự dùng'],['passive','Nội tại']] as const;
  return <>
    <div className="ta-rail" aria-label="Chọn tướng">{Object.values(HEROES).map(h=>
      <HeroCard key={h.id} id={h.id} active={h.id===id} locked={!p.unlocked.includes(h.id)} pick={()=>select(h.id)}/>
    )}</div>
    <section className="ta-sheet ta-dossier" style={colorStyle(hero.color)}>
      <img className="ta-full-art" src={heroArt(id)} alt=""/>
      <div>
        <div className="ta-eyebrow">{roleTitle[hero.role]} · {owned?'Bậc '+rank:'Chưa mở'}</div>
        <h2>{hero.name}</h2>
        <div className="ta-base"><span><Heart/>{hero.hp}</span><span><Sword/>{hero.attack}</span><span><Shield/>{hero.armor}</span></div>
        <p className="ta-hint">Chỉ số gốc · {hero.interval.toLocaleString('vi-VN')} giây/đòn</p>
        {owned?<button className="ta-compact" onClick={toSigils}>{sigil?<img alt="" src={sigilIcon(sigil.id)}/>:<Gem/>}{sigil?.name??'Gắn ấn'}</button>:required&&<p className="ta-note"><LockKeyhole/>Thắng {required.title}.</p>}
      </div>
    </section>
    <section className="ta-sheet"><p className="ta-hint">Thông số ở bậc 1</p>{skills.map(([key,label])=>{
      const skill=hero[key];
      return <div key={key} className="ta-skill">
        <img alt="" src={skillIcon(id,key)}/>
        <div><small className="ta-eyebrow">{label}{skill.cooldown?' · '+skill.cooldown.toLocaleString('vi-VN')+' giây':''}</small>
          <h3>{skill.name}</h3><p>{skill.text}</p>
        </div>
      </div>;
    })}</section>
    {owned&&<section className="ta-sheet">
      <div className="ta-row"><h3>Chủ lực · Bậc {rank}/3</h3><Money p={p}/></div>
      <p>Bậc 2 tăng 15% sức mạnh hoặc thời gian tác dụng. Bậc 3 tăng 30% và tiếp 15 năng lượng cho đồng đội có ít năng lượng nhất.</p>
      {rank<3?<button className="ta-cta" disabled={readOnly||p.books<cost} onClick={rankUp}><BookOpen/>{p.books<cost?'Thiếu '+(cost-p.books)+' sách':'Nâng bậc · '+cost+' sách'}</button>:<p className="ta-note"><Sparkles/>Đã đạt bậc cao nhất.</p>}
      {rank>1&&<button className="ta-link" disabled={readOnly} onClick={refund}><RotateCcw/>Về bậc 1 · Hoàn {rank===2?2:6} sách</button>}
    </section>}
  </>;
}
export function Sigils({p,id,select,equip,buy,readOnly}:{
  p:Profile;id:string;select:(id:string)=>void;equip:(sigil:string|null)=>void;buy:(sigil:string)=>void;readOnly:boolean
}) {
  const [sigilId, setSigil]=useState(p.equipped[id]??Object.keys(SIGILS)[0]);
  const sigil=SIGILS[sigilId], bought=p.ownedSigils.includes(sigilId);
  const bearer=Object.keys(p.equipped).find(k=>p.equipped[k]===sigilId);
  const isWorn = id===bearer;
  const current=SIGILS[p.equipped[id]];
  const onlyBearer:Record<string,string>={s01:'h02',s03:'h13',s12:'h16'};
  const required=onlyBearer[sigilId];
  const unsuitable=!!required && id!==required;
  return <>
    <div className="ta-rail" aria-label="Người mang ấn">{p.unlocked.map(key=><HeroCard key={key} id={key} active={key===id}
      pick={()=>{select(key); if(p.equipped[key])setSigil(p.equipped[key]);}}/>)}</div>
    <section className="ta-sheet">
      <div className="ta-row"><h3>{HEROES[id].name}</h3><Money p={p}/></div>
      <p>{current?'Đang mang '+current.name+'.':'Chưa gắn ấn.'} Mỗi tướng mang một ấn. Gắn sang tướng khác sẽ tự tháo ấn ở người cũ.</p>
      <div className="ta-sigils">{Object.values(SIGILS).map(s=><button key={s.id} aria-pressed={s.id===sigilId} style={colorStyle(s.color)} onClick={()=>setSigil(s.id)}>
        <img src={sigilIcon(s.id)} alt=""/>{s.name}
        <small>{p.equipped[id]===s.id?'Đang gắn':p.ownedSigils.includes(s.id)?'Đã có':s.price+' vàng'}</small>
      </button>)}</div>
    </section>
    <section className="ta-sheet ta-sigil-detail">
      <div className="ta-row"><h3>{sigil.name}</h3>{bearer&&<small>{HEROES[bearer].name} đang mang</small>}</div>
      <p>{sigil.text}</p>
      {unsuitable&&<p className="ta-note">Chỉ {HEROES[required].name} kích hoạt được ấn này.</p>}
      {sigilId==='s11'&&<p className="ta-note">Cần Kẻ Đi Săn trong đội để đánh dấu mục tiêu.</p>}
      {bought?<button className="ta-cta" disabled={readOnly||(unsuitable&&!isWorn)} onClick={()=>equip(isWorn?null:sigil.id)}><Gem/>{isWorn?'Tháo ấn':'Gắn cho '+HEROES[id].name}</button>
        :<button className="ta-cta" disabled={readOnly||p.gold<sigil.price||!!(required&&!p.unlocked.includes(required))} onClick={()=>buy(sigil.id)}><Coins/>{required&&!p.unlocked.includes(required)?'Cần mở '+HEROES[required].name:p.gold<sigil.price?'Thiếu '+(sigil.price-p.gold)+' vàng':'Mua · '+sigil.price+' vàng'}</button>}
    </section>
  </>;
}

export type Receipt = ReturnType<typeof recordWin>;
export type Outcome = { stage:Stage; runId:string; stars:number; stats:BattleSnapshot; receipt?:Receipt; practice:boolean };
export function Result({result,stage,p,proceed,retry,back,saveAgain,changeTeam}:{
  result:Outcome; stage:Stage; p:Profile; proceed:()=>void; retry:()=>void; back:()=>void; saveAgain:()=>void; changeTeam:()=>void
}) {
  const {stats:snapshot, receipt, practice}=result;
  const won=snapshot.phase==='won', stats=snapshot.stats;
  const saved=!!receipt?.saved, unlock=receipt?.unlock && HEROES[receipt.unlock];
  const next=nextAvailable(p);
  const chapterEnd=stage.kind==='boss' && receipt?.first;
  return <>
    <div className="ta-result">
      <img src={sceneArt(stage.region,bossStage(stage))} alt="" className="ta-bg"/>
      {won?<Trophy/>:<Shield/>}
      <h1>{won?'Chiến thắng':'Thất bại'}</h1>
      <div>{stage.title} · {clock(snapshot.elapsed)}</div>
      {won&&<Stars count={result.stars}/>}
    </div>
    <section className="ta-sheet">
      <div className="ta-stats">{[['Sát thương',stats.damage],['Hồi phục',stats.healing],['Ngắt chiêu',stats.interrupts],['Gục ngã',stats.downs]].map(([label,n])=>
        <span key={label}>{label}<strong>{number(Number(n))}</strong></span>
      )}</div>
      {practice?<p className="ta-note"><Info/>Đấu tập. Kết quả không được lưu và không nhận thưởng.</p>
        :won && saved && receipt?<><div className="ta-rewards">
          <Award/>{receipt.first?'Lần đầu vượt ải':'Vượt lại'} <span><Coins/>+{receipt.gold}</span>{!!receipt.books&&<span><BookOpen/>+{receipt.books}</span>}
        </div>
        {unlock&&<div className="ta-skill"><img alt="" src={heroPortrait(unlock.id)}/><div><small className="ta-eyebrow">Tướng gia nhập</small><h3>{unlock.name}</h3><p>{unlock.ultimate.name}: {unlock.ultimate.text}</p></div></div>}
        {stage.kind==='side'&&<p className="ta-note"><Milestone/>{routeEffects[stage.region]} trong trận trùm.</p>}
        </>:won?<><p className="ta-note" role="alert">Chưa lưu được chiến thắng. Phần thưởng chưa được xác nhận. Đừng rời màn hình nếu muốn thử lưu lại.</p>
          <button className="ta-cta" onClick={saveAgain}>Thử lưu lại</button></>:null}
      {!won&&<p>{snapshot.tip||'Thử đổi hàng trước hoặc giữ lại một chiêu bảo hộ khi trùm vận sức.'}</p>}
    </section>
    {won&&saved&&<button className="ta-cta" onClick={proceed}>{chapterEnd?'Khép lại chương':next?'Đến '+next.title:'Về bản đồ'}<ArrowRight/></button>}
    <div className="ta-pair"><button onClick={changeTeam}><Users/>Đổi đội</button><button className={won?'':'ta-cta'} onClick={retry}><RotateCcw/>Chơi lại</button></div>
    <button className="ta-link" onClick={back}><Map/>Về bản đồ</button>
  </>;
}
const story:Record<RegionId,string> = {
  gate:'Khi chiếc búa cuối cùng rơi xuống, tiếng tù và bên kia đèo im bặt. Lần đầu sau nhiều mùa, cánh cổng mở ra mà không ai phải cúi đầu.',
  forest:'Màn sương tan dần. Dọc bờ suối, những ngọn đèn bọc lá lần lượt thắp lên, soi cả lối đi về phía bến.',
  harbor:'Con neo chìm xuống đáy nước. Từ những mái nhà còn ngập, người dân đẩy thuyền ra sông, mang theo lương thực cho chuyến vượt thành.',
  ash:'Tro tàn ngừng rơi. Lửa lại sáng trong những căn bếp nhỏ, bến sông mở chợ và đường qua bốn vùng đã thông. Đây là ngày đoàn quân được trở về.',
};
export function ChapterEnd({stage,proceed,credits}:{stage:Stage;proceed:()=>void;credits:()=>void}) {
  const region=regionOf(stage), end=stage.region==='ash';
  return <section className="ta-ending">
    <img className="ta-bg" alt="" src={sceneArt(stage.region,true)}/>
    <div className="ta-eyebrow">{end?'Hoàn thành chiến dịch':'Khép lại chương '+numeral[region.chapter-1]}</div>
    <h1>{end?'Đường về':region.name}</h1>
    <p>{story[stage.region]}</p>
    {end&&<p>Đã mở bốn trận tái đấu. Trở lại từng vùng để thử sức với luật mới và chiêu mộ thêm đồng đội.</p>}
    <button className="ta-cta" onClick={proceed}>{end?'Xem tái đấu':'Chương tiếp theo'}<ArrowRight/></button>
    {end&&<button className="ta-link" onClick={credits}><Info/>Ghi công</button>}
  </section>;
}
export function Guide() {
  return <>
    <section className="ta-sheet"><h2>Đi qua bốn vùng</h2>
      <p>Chọn chương và chạm vào một cờ trên bản đồ. Đường chính nối đến trùm; đường nhánh giúp chặn bớt một hiểm họa trong trận trùm. Chơi lại hoặc đổi đội không tốn vàng. Mỗi trận giới hạn 5 phút.</p>
      <div className="ta-skill"><Users/><div><h3>Hai trước, hai sau</h3><p>Đặt tướng đỡ đòn ở trước. Để người hồi máu và xạ thủ ở sau. Trước mỗi trận, chạm một vị trí rồi chọn tướng thay thế.</p></div></div>
      <div className="ta-skill"><Zap/><div><h3>Chạm khi sáng viền</h3><p>Tướng tự đánh và tự dùng chiêu phụ. Thanh xanh lá là máu. Khi thanh vàng đầy 100, chạm chân dung để tung chủ lực. Có thể dùng các phím 1–4.</p></div></div>
      <div className="ta-skill"><Shield/><div><h3>Đọc đòn của trùm</h3><p>Khi có dấu ngắt, dùng Cấm Qua trước khi thanh báo đầy. Nếu có khiên, hãy che cả đội trước cú bổ rồi dồn sát thương lúc Búa Đá mắc kẹt.</p></div></div>
      <div className="ta-skill"><Award/><div><h3>Giữ đội toàn vẹn</h3><p>Thắng ải được ít nhất một sao. Không ai gục nhận ba sao, một người gục nhận hai sao. Khi đánh lại, có thể tự dùng chủ lực hoặc tăng tốc gấp đôi.</p></div></div>
    </section>
    <section className="ta-sheet"><h3>Đồng hành lâu dài</h3>
      <p>Thắng lần đầu để mở đồng đội, nhận sách và vàng. Dùng sách nâng chủ lực, dùng vàng mua ấn. Tiến trình nằm trên trình duyệt này, không đồng bộ giữa các thiết bị.</p>
    </section>
  </>;
}
export function Credits() {
  return <section className="ta-sheet"><h2>Chiến Dịch Trấn Ải</h2>
    <p>Quân Lộ · Giải Trí</p>
    <div className="ta-skill"><Sparkles/><div><h3>Mỹ thuật</h3><p>Tranh bìa có hỗ trợ từ AI. Minh họa vector nguyên gốc, bản đồ và hiệu ứng dựng riêng cho Quân Lộ.</p></div></div>
    <div className="ta-skill"><BookOpen/><div><h3>Thiết kế & âm thanh</h3><p>Đội hình, hành trình và âm thanh được thiết kế riêng cho chiến dịch. Nhạc và hiệu ứng tổng hợp bằng Web Audio.</p></div></div>
    <div className="ta-skill"><Compass/><div><h3>Công cụ</h3><p>React, TypeScript, PixiJS. Biểu tượng điều hướng: Lucide, giấy phép ISC.</p></div></div>
  </section>;
}
