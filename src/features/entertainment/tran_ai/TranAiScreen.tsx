import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, CircleHelp, Eye, Home as HomeIcon, Volume2, VolumeX } from 'lucide-react';
import { ExclusiveFullscreenOverlay } from '../../../components/overlay/AppOverlay';
import { createBattle } from './engine';
import { HEROES, SIGILS, STAGES } from './catalog';
import {
  buySigil, canWriteProgress, equipSigil, getTeamLevel, isStageOpen, loadProgress, recordWin,
  refundHero, setTeam, upgradeHero,
} from './progress';
import { soundForResult, useTranAiSound } from './sound';
import { BattlePanel, type Session } from './BattlePanel';
import {
  allStages, bossStage, CampaignMap, ChapterEnd, Credits, Guide, Home, nextAvailable, Result,
  Roster, Sigils, TeamPanel, type Outcome,
} from './CampaignPanels';
import type { BattleSnapshot, CampaignProgress, Stage } from './model';
import './tranAi.css';

type Props={reducedMotion:boolean;soundEnabled:boolean;onBack:()=>void};
const titles = {
  home:'Quân Lộ', map:'Bản đồ', roster:'Tướng', sigils:'Kho ấn', team:'Xếp đội', settings:'Cài đặt',
  guide:'Cách chơi', credits:'Ghi công', battle:'Chiến đấu', result:'Kết quả', ending:'Hồi kết',
};
type Page=keyof typeof titles;
const settingsKey='quan-lo.tran-ai.presentation.v1';
function readPreferences(){
  try {
    const data=JSON.parse(localStorage.getItem(settingsKey)??'{}');
    return {sound:data?.sound!==false, reduce:data?.reduce===true};
  } catch {return {sound:true, reduce:false};}
}
function newRun() {
  const values=new Uint32Array(4);
  crypto.getRandomValues(values);
  const runId=typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(values,v=>v.toString(16).padStart(8,'0')).join('');
  return { runId, seed:values[0]||1 };
}
export default function TranAiScreen({reducedMotion,soundEnabled,onBack}:Props) {
  const [p,update]=useState(loadProgress);
  const [team,form]=useState(()=>p.team.slice());
  const [writable,allowWrites]=useState(canWriteProgress);
  const [page,setPage]=useState<Page>('home');
  const [hero,selectHero]=useState(p.team[0]);
  const [stage,choose]=useState(()=>nextAvailable(p)??STAGES[p.lastStage??'']??allStages[0]);
  const [session,setSession]=useState<Session|null>(null);
  const [result,setResult]=useState<Outcome|null>(null);
  const [paused,setPaused]=useState(false);
  const [message,announce]=useState('');
  const [prefs,setPrefs]=useState(readPreferences);
  const [media]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)'));
  const [systemReduced,setReduced]=useState(media.matches);
  const [history,navigate]=useState<Page[]>([]);
  const scroll=useRef<HTMLDivElement>(null);
  const sound=soundEnabled && prefs.sound;
  const reduced=reducedMotion || systemReduced || prefs.reduce;
  const playing=page==='battle' && !!session;
  useTranAiSound(sound,playing?(paused?'silent':bossStage(session.stage)?'boss':'battle'):'camp');

  useLayoutEffect(()=>{
    const change=()=>setReduced(media.matches);
    media.addEventListener('change',change);
    return ()=>media.removeEventListener('change',change);
  },[media]);
  useEffect(()=>{
    if(!message)return;
    const timer=window.setTimeout(()=>announce(''),2800);
    return ()=>clearTimeout(timer);
  },[message]);
  useLayoutEffect(()=>{
    scroll.current?.scrollTo(0,0);
    scroll.current?.focus({preventScroll:true});
  },[page]);
  function open(next:Page) {
    announce('');
    navigate(old=>[...old,page]);
    setPage(next);
  }
  function reset(next:Page, stack:Page[]=['home']){
    setSession(null);setResult(null);setPaused(false);announce('');
    navigate(next==='home'?[]:stack);
    setPage(next);
  }
  function back() {
    if(playing){setPaused(true);return;}
    if(page==='home'){onBack();return;}
    if(page==='result'||page==='ending'){reset('map');return;}
    const target=history.at(-1)??'home';
    setPage(target);
    announce('');
    navigate(history.slice(0,-1));
  }
  function apply(next:CampaignProgress|null, message:string) {
    if(!next) {
      allowWrites(canWriteProgress());
      announce('Chưa lưu được thay đổi. Hãy kiểm tra bộ nhớ hoặc tab đang giữ quyền lưu.');
      return false;
    }
    update(next);
    allowWrites(true);
    announce(message);
    return true;
  }
  function changePreferences(next:typeof prefs) {
    setPrefs(next);
    try{localStorage.setItem(settingsKey,JSON.stringify(next));}
    catch {announce('Cài đặt chỉ có hiệu lực trong phiên này.');}
  }
  const controls=<div className="ta-controls">
    <button aria-pressed={sound} disabled={!soundEnabled} onClick={()=>changePreferences({...prefs,sound:!prefs.sound})}>
      {sound?<Volume2/>:<VolumeX/>}Âm thanh <b>{sound?'Bật':'Tắt'}</b>
    </button>
    <button aria-pressed={reduced} disabled={reducedMotion||systemReduced} onClick={()=>changePreferences({...prefs,reduce:!prefs.reduce})}>
      <Eye/>Giảm chuyển động <b>{reduced?'Bật':'Tắt'}</b>
    </button>
    {!soundEnabled&&<small>Âm thanh đã tắt trong Quân Lộ.</small>}
    {(reducedMotion||systemReduced)&&<small>Đang theo cài đặt giảm chuyển động của máy hoặc Quân Lộ.</small>}
  </div>;
  function start() {
    const savedTeam=canWriteProgress()?setTeam(team):null;
    const canWrite=!!savedTeam;
    const progress=savedTeam??loadProgress();
    if(!isStageOpen(progress,stage) || team.length!==4 || new Set(team).size!==4 || team.some(id=>!progress.unlocked.includes(id))) {
      announce('Chưa thể vào trận. Kiểm tra đội hình và quyền lưu của trình duyệt.');
      allowWrites(canWriteProgress());
      return;
    }
    if(!canWrite && writable) {
      allowWrites(false);
      announce('Không lưu được trên máy này. Chọn Xuất trận lần nữa nếu muốn đấu tập.');
      return;
    }
    allowWrites(canWrite);
    update(progress);
    const {runId,seed}=newRun();
    const side=stage.sideId || allStages.find(s=>s.region===stage.region&&s.kind==='side')?.id;
    const battle=createBattle({
      stage,team:team.slice(),teamLevel:getTeamLevel(progress),ranks:{...progress.ranks},equipped:{...progress.equipped},
      sideCleared:!!(side&&progress.cleared[side]),seed,
    });
    announce('');setResult(null);
    setSession({battle,runId,stage,practice:!canWrite,replay:!!progress.cleared[stage.id]});
    setPaused(false);
    setPage('battle');
  }
  function finish(snapshot:BattleSnapshot) {
    if(!session)return;
    const {runId,practice,stage:played}=session;
    if(sound)soundForResult(snapshot.phase==='won');
    const stars=snapshot.phase==='won'?Math.max(1,3-snapshot.stats.downs):0;
    const receipt=stars&&!practice?recordWin(played,runId,stars):undefined;
    if(receipt?.saved){update(receipt.progress);allowWrites(true);}
    choose(played);
    setResult({runId,practice,stage:played,stats:snapshot,stars,receipt});
    setPage('result');
    setSession(null);
  }
  function saveAgain(){
    if(!result || result.practice || result.receipt?.saved || result.stats.phase!=='won')return;
    const receipt=recordWin(result.stage,result.runId,result.stars);
    if(receipt.saved){update(receipt.progress);allowWrites(true);announce('Đã lưu chiến thắng.');}
    else announce('Vẫn chưa lưu được. Hãy kiểm tra bộ nhớ trên thiết bị.');
    setResult({...result,receipt});
  }
  function goNext(){
    if(page==='result'&&stage.kind==='boss'&&result?.receipt?.first){
      reset('ending');return;
    }
    const next=page==='ending'&&stage.region==='ash'
      ? allStages.find(s=>s.kind==='rematch'&&isStageOpen(p,s))
      : nextAvailable(p);
    if(next)choose(next);
    reset('map');
  }
  function openHomeLink(target:'map'|'roster'|'sigils'|'guide'|'settings'|'credits'){
    if(target==='map')choose(nextAvailable(p)??stage);
    if(target==='roster'||target==='sigils')selectHero(team[0]);
    open(target);
  }
  return <ExclusiveFullscreenOverlay className="ta-root" ariaLabel="Chiến Dịch Trấn Ải" onEscape={back}>
    <div className="ta-shell" data-reduced={reduced}>
      {playing?<BattlePanel key={session.runId} session={session} reducedMotion={reduced} soundEnabled={sound}
        paused={paused} pause={()=>setPaused(true)} resume={()=>setPaused(false)}
        stop={()=>reset('team',['home','map'])} onResult={finish} controls={controls}/>
      :<>
        <header className="ta-top">
          <button className="ta-icon" aria-label={page==='home'?'Về khu Giải Trí':'Quay lại'} onClick={back}><ArrowLeft/></button>
          <div className="ta-heading">{titles[page]}</div>
          {page==='home'?<button className="ta-icon" aria-label="Cách chơi" onClick={()=>open('guide')}><CircleHelp/></button>
          :<button className="ta-icon" aria-label="Về sảnh" onClick={()=>reset('home')}><HomeIcon/></button>}
        </header>
        {!writable&&<div className="ta-readonly" role="status">Chế độ đấu tập · Không lưu tiến độ hoặc nhận thưởng.</div>}
        <div key={page} className={'ta-scroll ta-page-'+page} ref={scroll} tabIndex={-1} aria-label={titles[page]}>
          {page==='home'&&<Home p={p} open={openHomeLink} stage={nextAvailable(p)??stage}/>}
          {page==='map'&&<CampaignMap p={p} stage={stage} choose={choose} assemble={()=>open('team')}/>}
          {page==='team'&&<TeamPanel p={p} stage={stage} team={team} swap={form} start={start} inspect={id=>{selectHero(id);open('roster');}}/>}
          {page==='roster'&&<Roster p={p} id={hero} select={selectHero} readOnly={!writable} toSigils={()=>open('sigils')}
            rankUp={()=>apply(upgradeHero(hero),'Đã nâng '+HEROES[hero].ultimate.name+'.')}
            refund={()=>apply(refundHero(hero),'Đã hoàn sách và đưa chiêu về bậc 1.')}/>}
          {page==='sigils'&&<Sigils p={p} id={hero} select={selectHero} readOnly={!writable}
            buy={id=>apply(buySigil(id),'Đã mua '+SIGILS[id].name+'. Chọn Gắn để sử dụng.')}
            equip={id=>apply(equipSigil(hero,id),id?'Đã gắn ấn cho '+HEROES[hero].name+'.':'Đã tháo ấn.')}/>}
          {page==='guide'&&<Guide/>}
          {page==='settings'&&<section className="ta-sheet"><h2>Âm thanh & hình ảnh</h2>{controls}<p>Chiến dịch tự dừng khi bạn chuyển ứng dụng. Chạm Tiếp tục khi quay lại.</p></section>}
          {page==='credits'&&<Credits/>}
          {page==='result'&&result&&<Result stage={result.stage} p={p} result={result} proceed={goNext} retry={start} saveAgain={saveAgain}
            back={()=>reset('map')} changeTeam={()=>reset('team',['home','map'])}/>}
          {page==='ending'&&<ChapterEnd stage={stage} proceed={goNext} credits={()=>open('credits')}/>}
        </div>
      </>}
      {message&&<div className="ta-toast" role="status">{message}</div>}
    </div>
  </ExclusiveFullscreenOverlay>;
}
