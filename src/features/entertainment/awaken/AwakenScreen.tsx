import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, Check, Flag, FlaskConical, ImageIcon, LogOut, Maximize, Medal, Play, RotateCcw, Settings2, Skull, Smartphone, Swords, Timer, Trophy, UsersRound, Volume2, VolumeX,
} from 'lucide-react';
import { useBodyScrollLock } from '../../../components/overlay/AppOverlay';
import { timer } from './arsenal';
import { AudioBus } from './audio';
import { STEP, type Battle, type Setup } from './battle';
import { Advice, hushed } from './Advice';
import { Campaign, Factions, Goals, Grade, useSure } from './Lobby';
import { EDITION, LENGTH, goalText, journeyOf, type MissionPlan } from './campaign';
import { medalText, medalsOf } from './feats';
import { TaskList } from './Tasks';
import { ARMS, type Arm } from './callup';
import { Commander } from './commander';
import { Dialogue } from './Dialogue';
import { Logo } from './Logo';
import { Insignia } from './Insignia';
import { Promotion } from './Promotion';
import { ArmIcon, Controls, Projects, RadarPanel, Squads, Stats, Support } from './Hud';
import { GoalIcon, Rise } from './icons';
import { QuickActions } from './QuickActions';
import { Management, type Tab } from './Management';
import { credits, finish, fundOf, loadCareer, persist, rankOf, RANKS, type Career, type Report } from './career';
import { overlays, minimap } from './indicators';
import { Battlefield } from './scene';
import { loadRuins, loadSkin, loadSkins, preloadSkins } from './skins';
import { castOf } from './objectives';
import { loadNature } from './nature';
import { loadScars } from './scars';
import { loadVolumes } from './volumes';
import { LEVELS, choose, picture, type Pick } from './picture';
import { dropMatch, readMatch, type Saved } from './snapshot';
import { loadTalk, type Talk } from './story';
import './awaken.css';

type Props = { reducedMotion?: boolean; soundEnabled?: boolean; onBack: () => void };
// Whoever starts a mission over has just heard what it is about.
type Start = { setup: Setup; saved?: Saved; heard?: boolean };
type Session = {
  audio: AudioBus; reduced: boolean; start: Start; career: Career;
  leave: () => void; play: (mission: number) => void;
  record: (career: Career) => boolean; fullscreen: () => void; turn?: () => void;
};
// Seconds of play between automatic saves.
const AUTOSAVE = 15;

function Sound({ audio, className = 'aw-tile' }: { audio: AudioBus; className?: string }) {
  const [enabled, setEnabled] = useState(audio.enabled);
  return <button aria-label={enabled ? 'Tắt âm thanh' : 'Bật âm thanh'} className={className}
    onClick={() => { audio.unlock(!enabled); setEnabled(audio.enabled); audio.ping(); }}>
    {enabled ? <Volume2/> : <VolumeX/>}
  </button>;
}

// Restarting throws the current match away, so it takes a second tap.
function Restart({ start }: { start: () => void }) {
  const [sure, ask] = useSure();
  return <button className="aw-second" data-sure={sure || undefined} onClick={() => sure ? start() : ask()}>
    {sure ? <><Check/>Bấm lần nữa để chơi lại từ đầu</> : <><RotateCcw/>Khởi động lại màn chơi</>}</button>;
}

// Which arms answer the call for everyone. Nothing changes before it is saved.
function CallSettings({ cmd, back }: { cmd: Commander; back: () => void }) {
  const [on, setOn] = useState<ReadonlySet<Arm>>(cmd.call);
  const [failed, setFailed] = useState(false);
  const flip = (arm: Arm) => setOn(old => { const next = new Set(old); if (!next.delete(arm)) next.add(arm); return next; });
  return <section className="aw-dialog aw-choices" role="dialog" aria-modal="true" aria-label="Cài đặt chọn Tất Cả">
    <h2>Cài đặt chọn “Tất Cả”</h2>
    <p>Chọn các nhóm quân được gọi khi dùng lệnh “Tất Cả”</p>
    <div className="aw-switches">{ARMS.map(({arm,name}) => <button key={arm} role="switch" aria-checked={on.has(arm)} onClick={() => flip(arm)}>
      <ArmIcon arm={arm} size={26}/><span>{name}</span><i/></button>)}</div>
    {failed && <p role="alert">Thiết bị không lưu được cài đặt, chỉ áp dụng cho trận này.</p>}
    <div className="aw-menu-row">
      <button className="aw-second" onClick={back}><ArrowLeft/>Quay lại</button>
      <button className="aw-primary" disabled={!on.size} onClick={() => { if (cmd.setCall(new Set(on)) || failed) back(); else setFailed(true); }}><Check/>Lưu</button>
    </div>
  </section>;
}

// How rich the picture is. It is used at once and kept for the next match.
const PICTURES: readonly { pick: Pick; name: string; about: string }[] = [
  { pick:'auto', name:'Tự động', about:'Game tự chọn mức hợp với máy' },
  { pick:0, name:'Cao', about:'Nét nhất, viền bóng mềm' },
  { pick:1, name:'Vừa', about:'Nhẹ hơn khoảng một phần ba' },
  { pick:2, name:'Nhẹ', about:'Nhẹ hơn một nửa, cho máy đời cũ' },
];
const nameOf = (pick: Pick) => PICTURES.find(p => p.pick === pick)!.name;
function PictureSettings({ back }: { back: () => void }) {
  const [pick, setPick] = useState(picture.pick);
  return <section className="aw-dialog aw-choices" role="dialog" aria-modal="true" aria-label="Mức hình ảnh">
    <h2>Mức hình ảnh</h2>
    <p>{pick === 'auto' ? `Đang dùng mức ${LEVELS[picture.level].name}` : 'Máy nóng hoặc giật thì chọn mức thấp hơn'}</p>
    <div className="aw-switches aw-radio" role="radiogroup">{PICTURES.map(p => <button key={p.pick} role="radio" aria-checked={pick === p.pick} onClick={() => { choose(p.pick); setPick(p.pick); }}>
      <span>{p.name}<small>{p.about}</small></span><i/></button>)}</div>
    <div className="aw-menu-row"><button className="aw-primary" onClick={back}><Check/>Xong</button></div>
  </section>;
}

// The outcome in large letters, before any figures.
function Fanfare({ won, place }: { won: boolean; place: string }) {
  const text = won ? 'CHIẾN THẮNG' : 'THẤT BẠI';
  let n = 0;
  return <div className="aw-fanfare" data-won={won || undefined} role="status" aria-label={won ? 'Chiến thắng' : 'Thất bại'}>
    <u/><i/>
    <div>
      {won ? <Trophy/> : <Flag/>}
      <h2 aria-hidden="true">{text.split(' ').map(word => <b key={word}>{[...word].map(c => <span key={n} style={{ '--i':n++ } as React.CSSProperties}>{c}</span>)}</b>)}</h2>
      <small>{place}</small>
    </div>
  </div>;
}

// People talk before the first shot and once more after a victory.
type Phase = 'loading' | 'opening' | 'live' | 'pause' | 'failed' | 'closing' | 'honour' | 'end';
// Seconds the large letters have the screen to themselves, and how long the
// last blow of a match is seen before people talk about it.
const FANFARE = 3.4, AFTERMATH = 1.3;

function Mission({ audio, start, leave, play, record, career, reduced, fullscreen, turn }: Session) {
  const [, refresh] = useReducer(n => n + 1, 0);
  const [cmd] = useState(() => {
    // A save that no longer fits the game restarts its mission.
    try { return new Commander(audio, refresh, start.setup, start.saved); }
    catch { return new Commander(audio, refresh, start.setup); }
  });
  const { b, view } = cmd, {plan} = b;
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [talk, setTalk] = useState<Talk>();
  const words = useRef<Talk>(undefined);
  const [stored, setStored] = useState(true);
  const [kept, setKept] = useState(true);
  const [report, setReport] = useState<Report>();
  const [page, setPage] = useState<'menu' | 'call' | 'picture' | 'leave'>('menu');
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(() => {});
  const completed = useRef(false);
  // Since when the match is over, and whether everything has been said. The
  // outcome is announced only after the last word.
  const ending = useRef(0);
  const [spoken, setSpoken] = useState(false);
  const silent = useRef(true);
  // A promotion is celebrated before the result is shown.
  const raised = useRef(false);
  // The career as it stands now, for what is set up only once.
  const held = useRef(career);
  held.current = career;

  const pause = () => {
    if (cmd.paused || b.winner != null) return;
    cmd.paused = true;
    cmd.clearGesture();
    setKept(cmd.save());
    audio.suspend();
    setPage('menu');
    setPhase('pause');
  };
  const resume = () => {
    cmd.paused = false;
    audio.unlock(audio.enabled);
    setPhase('live');
    wake.current();
  };
  // The mission is won already and the player has seen enough.
  const settle = () => { b.winner ??= 0; resume(); };
  const praise = () => { silent.current = true; ending.current = 0; setSpoken(true); resume(); };
  // A match that is won counts even when it is started over.
  const restart = () => { if (b.secured) cmd.save(); play(plan.index); };
  // Leaving keeps the match for later, unless it has not begun.
  const quit = () => {
    if (b.time > 1 && !completed.current) cmd.save();
    leave();
  };

  useEffect(() => {
    const surface = canvas.current!, overlay = layer.current!, map = mini.current!;
    const hud = overlay.getContext('2d')!, radar = map.getContext('2d')!;
    let scene: Battlefield | undefined;
    let frame = 0, previous = 0, remaining = 0, nextHud = 0, nextRadar = 0, nextPaint = 0, nextSave = b.time + AUTOSAVE;
    let disposed = false, failed = false;
    const unbind = cmd.bind(overlay, map, pause);
    const resize = () => {
      if (!scene || disposed || failed) return;
      const w = Math.max(surface.clientWidth, 1), h = Math.max(surface.clientHeight, 1);
      const {upright} = view;
      view.resize(w, h);
      if (upright !== view.upright) cmd.turned();
      scene.resize();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
      hud.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (cmd.paused) {
        scene.render(b, 0, remaining, cmd.selected, cmd.placement, cmd.strike);
        overlays(hud, cmd);
        minimap(radar, cmd, scene.fog);
        cmd.pin?.();
      }
    };
    const fail = (reason: unknown) => {
      if (disposed || failed) return;
      failed = true;
      cancelAnimationFrame(frame);
      audio.suspend();
      cmd.paused = true;
      setError(reason instanceof Error ? reason.message : 'Không thể khởi tạo chiến trường.');
      setPhase('failed');
    };
    const lost = (e: Event) => {
      e.preventDefault();
      fail(new Error('Thiết bị đã ngắt đồ họa. Bấm Thử lại để tiếp tục trận.'));
    };
    const visibility = () => { if (document.hidden) pause(); };
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    surface.addEventListener('webglcontextlost', lost);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pause);

    const loop = (stamp: number) => {
      if (!scene || disposed || failed || cmd.paused) { previous = 0; return; }
      // Keep a rolling deadline so displays above 60 Hz don't run a second
      // full render per tick. Never queue catch-up renders after a slow frame.
      if (stamp + 1 < nextPaint) {
        frame = requestAnimationFrame(loop);
        return;
      }
      nextPaint = Math.max(nextPaint + 1000 / 60, stamp + 1);
      if (!previous) nextPaint = stamp + 1000 / 60;
      try {
        const dt = previous ? Math.min(.1, (stamp - previous) / 1000) : 0;
        previous = stamp;
        remaining += dt;
        while (remaining >= STEP) { b.step(); remaining -= STEP; }
        cmd.cleanup();
        cmd.drive(dt);
        scene.render(b, dt, remaining, cmd.selected, cmd.placement, cmd.strike);
        overlays(hud, cmd);
        cmd.pin?.();
        if (stamp >= nextRadar) {
          nextRadar = stamp + 50;
          cmd.sightings.update(b);
          minimap(radar, cmd, scene.fog);
        }
        if (stamp >= nextHud) {
          nextHud = stamp + 125;
          refresh();
        }
        if (b.time >= nextSave) {
          nextSave = b.time + AUTOSAVE;
          cmd.save();
        }
        if (b.winner != null) {
          if (!completed.current) {
            // Counted at once, whatever happens to the page from here on.
            completed.current = true;
            silent.current = b.winner !== 0 || !words.current?.closing.length;
            setSpoken(silent.current);
            cmd.clearGesture();
            dropMatch();
            const result = finish(held.current, b.setup.faction, plan.index, b.winner === 0, medalsOf(b), b.secured?.time ?? b.time);
            setReport(result.report);
            raised.current = result.report.after > result.report.before;
            setStored(record(result.next));
            audio.ping();
          }
          // By the clock, however few frames the device manages.
          ending.current ||= stamp;
          if (stamp - ending.current > (silent.current ? FANFARE : AFTERMATH)*1000) {
            cmd.paused = true;
            setPhase(!silent.current ? 'closing' : raised.current ? 'honour' : 'end');
            return;
          }
        }
        frame = requestAnimationFrame(loop);
      } catch (reason) { fail(reason); }
    };
    wake.current = () => {
      cancelAnimationFrame(frame);
      previous = nextPaint = 0;
      frame = requestAnimationFrame(loop);
    };

    void Promise.all([loadNature(plan.biome), Promise.all([loadSkins(done => { if (!disposed) setLoaded(done); }),...castOf(b.goal,b.factions).map(([kind,army]) => loadSkin(kind,army))]).then(([all]) => all), loadVolumes(), loadRuins(b.field), loadScars(),
      // Matches from before the journeys tell no story.
      plan.outcome ? loadTalk(b.setup.faction, plan.index, RANKS[b.setup.rank], held.current.hailed) : undefined]).then(([nature, skins, volumes, ruins, scars, told]) => {
      if (disposed || failed) return;
      scene = new Battlefield(surface, view, audio, reduced, nature, b.land, skins, volumes, ruins, scars);
      resize();
      words.current = told;
      setTalk(told);
      if (told?.opening.length && !b.time && !start.heard) {
        // Nobody is congratulated on the same title twice.
        const {title} = RANKS[b.setup.rank];
        if (title !== held.current.hailed) record({ ...held.current, hailed:title });
        setPhase('opening');
        // The very first frame only readies the graphics card and stays dark.
        // The one after it is the picture people talk in front of.
        frame = requestAnimationFrame(resize);
        return;
      }
      cmd.paused = document.hidden;
      setPhase(cmd.paused ? 'pause' : 'live');
      if (!cmd.paused) wake.current();
    }).catch(fail);
    return () => {
      disposed = true;
      cmd.paused = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      unbind();
      surface.removeEventListener('webglcontextlost', lost);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
      scene?.dispose();
    };
  }, [attempt, cmd]);

  const ally = b.armies[0], won = b.winner === 0;
  const attack = [...b.attacked].some(a => {
    const x = view.screenX(a.x), y = view.screenY(a.z,a.spec.height*.5);
    return x < 0 || x >= view.width || y < 0 || y >= view.height;
  });
  const incoming = b.actors.find(a => a.side && a.kind === 'super' && a.cast);
  const message = incoming?.cast ? '⚠ ' + incoming.spec.name + ' · ' + Math.ceil(incoming.cast.end - b.time) + 's' :
    cmd.mode === 'box' && cmd.filling == null ? 'Kéo khung quanh quân cần chọn' :
    cmd.mode === 'global' || cmd.mode === 'rally' ? 'Chạm nơi tập kết' :
    cmd.mode === 'mine' ? cmd.chargeHint :
    cmd.mode === 'patrol' ? 'Chạm 1–4 điểm tuần tra' :
    b.alertUntil > b.time ? b.alert : '';
  const journey = journeyOf(b.setup.faction), next = journey.missions[plan.index+1];
  const promoted = report && report.after > report.before;
  return <div className="aw-mission">
    <canvas key={attempt} className="aw-field" ref={canvas} aria-label={'Chiến trường ' + plan.name}/>
    <canvas className="aw-field aw-overlay" ref={layer} aria-label="Bản đồ điều quân"/>
    <div className="aw-hud" data-nomad={!b.hqs[0] || undefined} data-haste={b.haste > 1 && !!b.hqs[0] || undefined} hidden={phase !== 'live' || b.winner != null}>
      <RadarPanel cmd={cmd} alarm={attack} menu={pause} ref={mini}><QuickActions cmd={cmd}/><Projects cmd={cmd}/></RadarPanel>
      <Stats cmd={cmd}/>
      <Squads cmd={cmd}/>
      <div className="aw-notes" role="status">
        <Support cmd={cmd}/>
        {b.time < 6 && <div className="aw-banner"><GoalIcon type={plan.goal.type} size={26}/><span><small>Màn {plan.index+1} · {plan.name}</small><b>{goalText(plan.goal)}</b></span></div>}
        {b.secured && b.time - b.secured.time < 8 && <div className="aw-banner" data-won><Trophy size={28}/><span><small>Sở chỉ huy địch đã sụp đổ · Bạn đã thắng</small><b>Phá nốt {b.works.length} công trình, hoặc thoát bất cứ lúc nào</b></span></div>}
        {b.news.map(n => n.until > b.time && <p key={n.id} className="aw-news"><Rise size={17}/>{n.text}</p>)}
        {attack && <p className="aw-threat">Bị tấn công</p>}
        {b.readyUntil > b.time && <p className="aw-ready">{b.readyMessage}</p>}
        {message && <p>{message}</p>}
      </div>
      <Controls cmd={cmd}/>
    </div>
    {phase === 'loading' && <div className="aw-shade aw-loading">
      <small>Màn {plan.index+1}</small><h2>{plan.name}</h2>
      {plan.brief && <p className="aw-tale">{plan.brief}</p>}
      <p><GoalIcon type={plan.goal.type} size={22}/>{goalText(plan.goal)}</p>
      <Goals plan={plan} bits={career.medals[b.setup.faction][plan.index] ?? 0}/>
      <progress max={1} value={.08+loaded*.92}/>
      <button className="aw-link" onClick={quit}>Về sảnh</button>
    </div>}
    {phase === 'failed' && <div className="aw-shade"><section className="aw-dialog" role="dialog" aria-modal="true">
      <h2>Trận bị gián đoạn</h2><p role="alert">{error}</p>
      <button className="aw-primary" onClick={() => { setPhase('loading'); setAttempt(i => i + 1); }}><RotateCcw/>Thử lại</button>
      <button className="aw-link" onClick={quit}>Về sảnh</button>
    </section></div>}
    {talk && phase === 'opening' && <Dialogue rank={RANKS[b.setup.rank]} lines={talk.opening} faction={b.setup.faction} reduced={reduced} done={resume}/>}
    {talk && phase === 'closing' && <Dialogue rank={RANKS[b.setup.rank]} lines={talk.closing} faction={b.setup.faction} reduced={reduced} done={praise}/>}
    {phase === 'live' && b.winner != null && spoken && <Fanfare won={won} place={`Màn ${plan.index+1} · ${plan.name}`}/>}
    {phase === 'pause' && <div className="aw-shade" key={page} onClick={e => {
      // A tap beside the panel puts it away.
      if (e.target === e.currentTarget) page === 'menu' ? resume() : setPage('menu');
    }}>{page === 'call' ? <CallSettings cmd={cmd} back={() => setPage('menu')}/> :
      page === 'picture' ? <PictureSettings back={() => setPage('menu')}/> :
      page === 'leave' ? <section className="aw-dialog aw-leave" role="dialog" aria-modal="true" aria-label="Kết thúc trận đấu">
        <Trophy className="aw-award"/>
        <h2>Bạn muốn kết thúc trận đấu với một thắng lợi?</h2>
        <p>Địch còn {b.works.length} công trình</p>
        <button className="aw-primary" onClick={settle}><Trophy/>Kết thúc với thắng lợi</button>
        <button className="aw-second" onClick={resume}><Swords/>Tiếp tục chiến đấu</button>
      </section> :
      <section className="aw-dialog aw-pause" role="dialog" aria-modal="true" aria-label="Tạm dừng">
        <div className="aw-pause-head">
          <small>Tạm dừng · Màn {plan.index+1} · {timer(b.time)}</small>
          <h2>{plan.name}</h2>
          {b.secured && <p className="aw-target"><Trophy/>Đã thắng · Địch còn {b.works.length} công trình</p>}
          <TaskList b={b}/>
          <div className="aw-menu-row">
            <Sound audio={audio}/>
            <button className="aw-tile" aria-label="Toàn màn hình" onClick={fullscreen}><Maximize/></button>
            {turn && <button className="aw-tile" aria-label={view.upright ? 'Xoay ngang màn hình' : 'Xoay dọc màn hình'} onClick={turn}>
              <Smartphone style={view.upright ? { transform: 'rotate(90deg)' } : undefined}/></button>}
          </div>
          {kept ? <p className="aw-hint">Trận được lưu tự động</p> : <p role="alert">Thiết bị không lưu được trận này.</p>}
        </div>
        <div className="aw-pause-list">
          <button className="aw-primary" onClick={resume}><Play fill="currentColor"/>Tiếp tục</button>
          <Restart start={restart}/>
          <button className="aw-second" onClick={() => setPage('call')}><UsersRound/>Cài đặt chọn “Tất Cả”</button>
          <button className="aw-second" onClick={() => setPage('picture')}><ImageIcon/>Mức hình ảnh: {nameOf(picture.pick)}</button>
          <button className="aw-second" onClick={() => b.secured ? setPage('leave') : quit()}><LogOut/>Quay về Menu chính</button>
        </div>
      </section>}</div>}
    {phase === 'honour' && report && <Promotion from={RANKS[report.before]} to={RANKS[report.after]} stars={career.stars} audio={audio} done={() => setPhase('end')}/>}
    {phase === 'end' && report && <div className="aw-shade"><section className="aw-dialog aw-verdict" data-won={won || undefined} role="dialog" aria-modal="true" aria-label="Kết quả">
      {won ? <Trophy className="aw-award"/> : <Flag className="aw-award"/>}
      <h2>{!won ? 'Thất bại' : next ? 'Chiến thắng' : journey.finale}</h2>
      <small>Màn {plan.index+1} · {plan.name}</small>
      {won && plan.outcome && <p className="aw-tale">{plan.outcome}</p>}
      {won && <ul className="aw-triumph">{medalText(plan).map((text,i) => <li key={text} data-won={report.medals[i] || undefined}><Medal size={34}/>{text}</li>)}</ul>}
      <div className="aw-results"><span><Timer/>{timer(b.secured?.time ?? b.time)}</span><span><Swords/>{ally.kills}</span><span><Skull/>{ally.losses}</span>
        <span className="aw-earned"><FlaskConical/>+{report.earned}</span></div>
      {promoted && <p className="aw-promotion"><Insignia rank={RANKS[report.after]} size={30}/>{RANKS[report.after].name}</p>}
      {!stored && <p role="alert">Thiết bị không cho phép lưu thành tích.</p>}
      {/* The way on leads through the main menu, which already points at the next mission. */}
      <div className="aw-ways">
        <button className="aw-primary" onClick={leave}>Xác nhận</button>
        <button className="aw-second" onClick={() => play(plan.index)}><RotateCcw/>Chơi lại</button>
      </div>
    </section></div>}
  </div>;
}

async function enterFullscreen(node: HTMLElement | null) {
  try {
    if (node && document.fullscreenElement !== node) await node.requestFullscreen({ navigationUI: 'hide' });
  } catch { /* The game also fits inside the browser's own bars. */ }
}

// The game follows the way the device is held. Players who keep rotation
// switched off on their phone can turn it by hand where the browser allows.
const screenLock = () => window.screen.orientation as (ScreenOrientation & { lock?: (mode: string) => Promise<void> }) | undefined;
const canTurn = () => window.matchMedia('(pointer: coarse)').matches && !!document.fullscreenEnabled && !!screenLock()?.lock;
async function turnScreen(node: HTMLElement | null) {
  const next = window.matchMedia('(orientation: portrait)').matches ? 'landscape' : 'portrait';
  await enterFullscreen(node);
  try { await screenLock()?.lock?.(next); }
  catch { /* Turning the device still works. */ }
}

export default function AwakenScreen({ reducedMotion = false, soundEnabled = true, onBack }: Props) {
  useBodyScrollLock(true);
  const surface = useRef<HTMLDivElement>(null);
  const [audio] = useState(() => { const bus = new AudioBus(); bus.enabled = soundEnabled; return bus; });
  const [career, setCareer] = useState(loadCareer);
  const [manage, setManage] = useState<Tab | null>(null);
  const [warning, setWarning] = useState(false);
  const [advised, setAdvised] = useState(hushed);
  const [saved, setSaved] = useState(readMatch);
  const [match, setMatch] = useState<(Start & { id: number }) | null>(null);
  const [last, setLast] = useState<number>();
  // The newest record, for callers that saved one a moment ago.
  const latest = useRef(career);
  // Again after a match, which has used up those it needed.
  useEffect(() => { if (!match) preloadSkins().catch(() => {}); }, [match]);
  // Fetch the scenery of the mission on show before it is started.
  const pick = useCallback((plan: MissionPlan) => { loadNature(plan.biome).catch(() => {}); }, []);
  useEffect(() => {
    const node = surface.current;
    return () => {
      audio.dispose();
      if (node && document.fullscreenElement === node) void document.exitFullscreen().catch(() => {});
    };
  }, [audio]);

  const save = (next: Career) => {
    const kept = persist(next);
    latest.current = next;
    setCareer(next);
    setWarning(!kept);
    return kept;
  };
  const leaveFullscreen = () => {
    if (surface.current && document.fullscreenElement === surface.current) void document.exitFullscreen().catch(() => {});
  };
  const enter = (start: Start) => {
    audio.unlock(audio.enabled);
    audio.ping();
    if (window.matchMedia('(pointer: coarse)').matches) void enterFullscreen(surface.current);
    setMatch(old => ({ ...start, id: (old?.id ?? 0) + 1 }));
  };
  // Puts the stored match aside for good. One that was already won counts.
  const discard = () => {
    const old = readMatch(), won = old?.battle.battle.secured as Battle['secured'] | undefined;
    dropMatch();
    if (!old || !won) return;
    const {setup} = old.battle;
    save(finish(latest.current,setup.faction,setup.mission,true,won.medals,won.time).next);
  };
  const play = (mission: number) => {
    discard();
    const {faction,stars,upgrades} = latest.current;
    enter({ heard: match?.setup.mission === mission, setup: { mission, edition: EDITION, seed: 1 + Math.floor(Math.random() * 1e6), faction,
      rank: rankOf(stars).index, research: upgrades[faction], fund: fundOf(latest.current) } });
  };
  // A match goes on in the journey of the army it was started with.
  const resume = () => {
    if (!saved) return;
    const {setup} = saved.battle;
    if (setup.faction !== career.faction) save({ ...career, faction: setup.faction });
    enter({ setup, saved });
  };
  // The journey of the other army opens where that one stands.
  const change = (next: Career) => {
    if (next.faction !== career.faction) setLast(undefined);
    return save(next);
  };
  const faction = match?.setup.faction ?? career.faction;
  return createPortal(<div className="aw-root" data-faction={faction} ref={surface} data-game-surface="awaken" data-ui-skin="legacy" data-reduced={reducedMotion || undefined}>
    {match ? <Mission key={match.id} audio={audio} reduced={reducedMotion} start={match} play={play}
      leave={() => { audio.suspend(); leaveFullscreen(); setLast(match.setup.mission); setSaved(readMatch()); setMatch(null); }}
      career={career} record={save} fullscreen={() => document.fullscreenElement === surface.current ? leaveFullscreen() : void enterFullscreen(surface.current)}
      turn={canTurn() ? () => void turnScreen(surface.current) : undefined}/> :
      <div className="aw-lobby">
        <header>
          <button className="aw-tile" aria-label="Về Giải Trí" onClick={onBack}><ArrowLeft/></button>
          <h1><Logo/></h1>
          <Grade data={career} open={() => setManage('rank')}/>
          <Sound audio={audio}/>
        </header>
        <Campaign key={career.faction+(last ?? '')} data={career} reduced={reducedMotion} saved={saved} start={play} pick={pick}
          focus={last == null ? undefined : career.medals[career.faction][last] & 1 && last+1 < LENGTH ? last+1 : last}
          resume={resume} discard={() => { discard(); setSaved(null); }}/>
        <footer>
          <Factions data={career} save={change}/>
          <button className="aw-manage" onClick={() => setManage('troops')}><Settings2/>Quản lý<b><FlaskConical/>{credits(career)}</b></button>
        </footer>
        {manage && <Management data={career} save={change} initial={manage} close={() => setManage(null)} warning={warning}/>}
        {!advised && <Advice close={() => setAdvised(true)}/>}
      </div>}
  </div>, document.body);
}
