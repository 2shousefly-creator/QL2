import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, ArrowRight, Check, ChevronsUp, Flag, FlaskConical, House, Maximize, Medal, Play, RotateCcw, Settings2, Skull, Smartphone, Swords, Timer, Trophy, Volume2, VolumeX,
} from 'lucide-react';
import { useBodyScrollLock } from '../../../components/overlay/AppOverlay';
import { timer } from './arsenal';
import { AudioBus } from './audio';
import { STEP, type Setup } from './battle';
import { Campaign, Factions, Goals, Grade, useSure } from './Lobby';
import { EDITION, LENGTH, goalText, journeyOf, medalText, type MissionPlan } from './campaign';
import { Commander } from './commander';
import { Controls, RadarPanel, Squads, Stats } from './Hud';
import { GoalIcon } from './icons';
import { QuickActions } from './QuickActions';
import { Management, type Tab } from './Management';
import { credits, finish, loadCareer, persist, rankOf, RANKS, type Career, type Report } from './career';
import { overlays, minimap } from './indicators';
import { medalsOf } from './rules';
import { Battlefield } from './scene';
import { loadRuins, loadSkins, preloadSkins } from './skins';
import { loadNature } from './nature';
import { loadVolumes } from './volumes';
import { dropMatch, readMatch, type Saved } from './snapshot';
import './awaken.css';

type Props = { reducedMotion?: boolean; soundEnabled?: boolean; onBack: () => void };
type Start = { setup: Setup; saved?: Saved };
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
  return <button className="aw-tile" data-sure={sure || undefined} aria-label={sure ? 'Xác nhận chơi lại từ đầu' : 'Chơi lại từ đầu'}
    onClick={() => sure ? start() : ask()}>{sure ? <Check/> : <RotateCcw/>}</button>;
}

type Phase = 'loading' | 'live' | 'pause' | 'failed' | 'end';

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
  const [stored, setStored] = useState(true);
  const [kept, setKept] = useState(true);
  const [report, setReport] = useState<Report>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(() => {});
  const completed = useRef(false);

  const pause = () => {
    if (cmd.paused || b.winner != null) return;
    cmd.paused = true;
    cmd.clearGesture();
    setKept(cmd.save());
    audio.suspend();
    setPhase('pause');
  };
  const resume = () => {
    cmd.paused = false;
    audio.unlock(audio.enabled);
    setPhase('live');
    wake.current();
  };
  // Leaving keeps the match for later, unless it has not begun.
  const quit = () => {
    if (b.time > 1 && !completed.current) cmd.save();
    leave();
  };

  useEffect(() => {
    const surface = canvas.current!, overlay = layer.current!, map = mini.current!;
    const hud = overlay.getContext('2d')!, radar = map.getContext('2d')!;
    let scene: Battlefield | undefined;
    let frame = 0, previous = 0, remaining = 0, nextHud = 0, nextRadar = 0, ending = 0, nextPaint = 0, nextSave = b.time + AUTOSAVE;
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
        scene.render(b, 0, remaining, cmd.selected, cmd.placement);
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
        scene.render(b, dt, remaining, cmd.selected, cmd.placement);
        overlays(hud, cmd);
        cmd.pin?.();
        if (stamp >= nextRadar) {
          nextRadar = stamp + 50;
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
        if (b.winner != null && (ending += dt) > 1.6) {
          cmd.paused = true;
          if (!completed.current) {
            completed.current = true;
            dropMatch();
            const result = finish(career, b.setup.faction, plan.index, b.winner === 0, medalsOf(b), b.time);
            setReport(result.report);
            setStored(record(result.next));
          }
          setPhase('end');
          return;
        }
        frame = requestAnimationFrame(loop);
      } catch (reason) { fail(reason); }
    };
    wake.current = () => {
      cancelAnimationFrame(frame);
      previous = nextPaint = 0;
      frame = requestAnimationFrame(loop);
    };

    void Promise.all([loadNature(plan.biome), loadSkins(done => { if (!disposed) setLoaded(done); }), loadVolumes(), loadRuins(b.field)]).then(([nature, skins, volumes, ruins]) => {
      if (disposed || failed) return;
      scene = new Battlefield(surface, view, audio, reduced, nature, b.land, skins, volumes, ruins);
      resize();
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
    cmd.mode === 'box' ? 'Kéo khung quanh quân cần chọn' :
    cmd.mode === 'global' || cmd.mode === 'rally' ? 'Chạm nơi tập kết' :
    cmd.mode === 'mine' ? 'Chạm nơi gài mìn · còn ' + cmd.minesLeft : 
    b.alertUntil > b.time ? b.alert : '';
  const journey = journeyOf(b.setup.faction), next = journey.missions[plan.index+1];
  const promoted = report && report.after > report.before;
  return <div className="aw-mission">
    <canvas key={attempt} className="aw-field" ref={canvas} aria-label={'Chiến trường ' + plan.name}/>
    <canvas className="aw-field aw-overlay" ref={layer} aria-label="Bản đồ điều quân"/>
    <div className="aw-hud" data-nomad={!b.hqs[0] || undefined} hidden={phase !== 'live' || b.winner != null}>
      <RadarPanel cmd={cmd} alarm={attack} menu={pause} ref={mini}><QuickActions cmd={cmd}/></RadarPanel>
      <Stats cmd={cmd}/>
      <Squads cmd={cmd}/>
      <div className="aw-notes" role="status">
        {b.time < 6 && <div className="aw-banner"><GoalIcon type={plan.goal.type} size={26}/><span><small>Màn {plan.index+1} · {plan.name}</small><b>{goalText(plan.goal)}</b></span></div>}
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
    {phase === 'pause' && <div className="aw-shade"><section className="aw-dialog" role="dialog" aria-modal="true" aria-label="Tạm dừng">
      <small>Màn {plan.index+1} · {timer(b.time)}</small>
      <h2>{plan.name}</h2>
      <p className="aw-target"><GoalIcon type={plan.goal.type}/>{goalText(plan.goal)}</p>
      <button className="aw-primary" onClick={resume}><Play fill="currentColor"/>Tiếp tục</button>
      <div className="aw-menu-row">
        <Sound audio={audio}/>
        <button className="aw-tile" aria-label="Toàn màn hình" onClick={fullscreen}><Maximize/></button>
        {turn && <button className="aw-tile" aria-label={view.upright ? 'Xoay ngang màn hình' : 'Xoay dọc màn hình'} onClick={turn}>
          <Smartphone style={view.upright ? { transform: 'rotate(90deg)' } : undefined}/></button>}
        <Restart start={() => play(plan.index)}/>
        <button className="aw-tile" aria-label="Lưu và về sảnh" onClick={quit}><House/></button>
      </div>
      {kept ? <p className="aw-hint">Trận được lưu tự động</p> : <p role="alert">Thiết bị không lưu được trận này.</p>}
    </section></div>}
    {phase === 'end' && report && <div className="aw-shade"><section className="aw-dialog aw-verdict" data-won={won || undefined} role="dialog" aria-modal="true" aria-label="Kết quả">
      {won ? <Trophy className="aw-award"/> : <Flag className="aw-award"/>}
      <h2>{!won ? 'Thất bại' : next ? 'Chiến thắng' : journey.finale}</h2>
      <small>Màn {plan.index+1} · {plan.name}</small>
      {won && plan.outcome && <p className="aw-tale">{plan.outcome}</p>}
      {won && <ul className="aw-triumph">{medalText(plan).map((text,i) => <li key={text} data-won={report.medals[i] || undefined}><Medal size={34}/>{text}</li>)}</ul>}
      <div className="aw-results"><span><Timer/>{timer(b.time)}</span><span><Swords/>{ally.kills}</span><span><Skull/>{ally.losses}</span>
        <span className="aw-earned"><FlaskConical/>+{report.earned}</span></div>
      {promoted && <p className="aw-promotion"><ChevronsUp/>{RANKS[report.after].name}</p>}
      {!stored && <p role="alert">Thiết bị không cho phép lưu thành tích.</p>}
      {won && next ? <button className="aw-primary" onClick={() => play(next.index)}>Màn tiếp theo<ArrowRight/></button> :
        <button className="aw-primary" onClick={() => play(plan.index)}><RotateCcw/>Chơi lại</button>}
      <div className="aw-menu-row">
        {won && next && <button className="aw-second" onClick={() => play(plan.index)}><RotateCcw/>Chơi lại</button>}
        <button className="aw-second" onClick={leave}><House/>Sảnh</button>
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
  const [saved, setSaved] = useState(readMatch);
  const [match, setMatch] = useState<(Start & { id: number }) | null>(null);
  const [last, setLast] = useState<number>();
  useEffect(() => { preloadSkins().catch(() => {}); }, []);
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
  const play = (mission: number) => {
    dropMatch();
    enter({ setup: { mission, edition: EDITION, seed: 1 + Math.floor(Math.random() * 1e6), faction: career.faction,
      rank: rankOf(career.stars).index, research: career.upgrades[career.faction] } });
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
          <h1>ART OF WAR <em>AWAKEN</em></h1>
          <Grade data={career} open={() => setManage('rank')}/>
          <Sound audio={audio}/>
        </header>
        <Campaign key={career.faction+(last ?? '')} data={career} saved={saved} start={play} pick={pick}
          focus={last == null ? undefined : career.medals[career.faction][last] & 1 && last+1 < LENGTH ? last+1 : last}
          resume={resume} discard={() => { dropMatch(); setSaved(null); }}/>
        <footer>
          <Factions data={career} save={change}/>
          <button className="aw-manage" onClick={() => setManage('troops')}><Settings2/>Quản lý<b><FlaskConical/>{credits(career)}</b></button>
        </footer>
        {manage && <Management data={career} save={change} initial={manage} close={() => setManage(null)} warning={warning}/>}
      </div>}
  </div>, document.body);
}
