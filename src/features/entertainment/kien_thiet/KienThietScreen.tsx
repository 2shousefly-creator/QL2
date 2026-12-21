import { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { CircleHelp, LogOut, Play, RotateCcw, Vibrate, VibrateOff, Volume2, VolumeX } from 'lucide-react';
import { ExclusiveFullscreenOverlay } from '../../../components/overlay/AppOverlay';
import { Tower } from './engine';
import { TowerAudio } from './audio';
import { Scene } from './renderer/scene';
import { begin, checkpoint, readProfile, save, type Profile } from './storage';
import { Awards, Guide, HUD, Menu, Result } from './Panels';
import './kien-thiet.css';

type View = 'menu' | 'guide' | 'awards' | 'play' | 'pause' | 'rules' | 'result';
type Props = { reducedMotion: boolean; soundEnabled: boolean; onBack: () => void };

export default function KienThietScreen({ reducedMotion, soundEnabled, onBack }: Props) {
  const [view, setView] = useState<View>('menu');
  const [loaded] = useState(readProfile);
  const [writable, setWritable] = useState(loaded.writable);
  const [profile, setProfile] = useState(loaded.profile);
  const current = useRef(profile),
    before = useRef(profile);
  const [g, setGame] = useState(() => new Tower());
  const [, refreshHud] = useReducer((revision: number) => revision + 1, 0);
  const [audio] = useState(() => new TowerAudio());
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<Scene | null>(null);
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'));
  const [systemReduced, setSystemReduced] = useState(media.matches);
  const reduced = reducedMotion || systemReduced;
  const playing = view === 'play';
  const menu = view === 'menu' || view === 'guide' || view === 'awards';

  function update(next: Profile) {
    current.current = next;
    setProfile(next);
    if (writable && !save(next)) setWritable(false);
  }
  function start() {
    before.current = current.current;
    update(begin(current.current));
    setGame(new Tower());
    setView('play');
  }
  function close() {
    if (view === 'play') setView('pause');
    else if (view === 'rules') {
      update({ ...current.current, tutorial: true });
      setView('pause');
    } else if (view === 'menu') onBack();
    else if (view === 'guide') {
      update({ ...current.current, tutorial: true });
      setView('menu');
    } else if (view !== 'pause') setView('menu');
  }
  useLayoutEffect(() => {
    audio.enabled = soundEnabled && profile.sound;
    if (!audio.enabled) audio.close();
  }, [soundEnabled, profile.sound, audio]);

  useLayoutEffect(() => {
    const scene = new Scene(canvas.current!);
    drawing.current = scene;
    const changed = () => setSystemReduced(media.matches);
    media.addEventListener('change', changed);
    return () => {
      media.removeEventListener('change', changed);
      drawing.current = null;
      audio.close();
    };
  }, [audio, media]);

  useLayoutEffect(() => {
    const scene = drawing.current!;
    let frame = 0,
      previous = performance.now(),
      stopped = false;
    const pause = () => {
      if (playing) {
        stopped = true;
        setView('pause');
      }
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    const keys = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !playing || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (!e.repeat) drop();
    };
    const gameId = before.current.totalGames + 1;
    const paint = (now: number) => {
      if (menu) scene.menu(reduced ? 0 : now / 1000);
      else scene.play(g, reduced);
    };
    const render = (now: number) => {
      if (stopped) return;
      const dt = Math.max(0, Math.min(0.15, (now - previous) / 1000));
      previous = now;
      if (playing) {
        scene.budget(dt);
        const oldWind = g.windLevel;
        const oldAlert = g.unstable ? g.balance.direction : 0;
        const wasCollapsed = g.collapsed;
        const hit = g.advance(dt);
        if (hit) {
          const p = current.current;
          const next = checkpoint(p, gameId, g.stats);
          const old = before.current;
          hit.record =
            (old.bestScore > 0 && p.bestScore === old.bestScore && next.bestScore > old.bestScore) ||
            (old.bestFloor > 0 && p.bestFloor === old.bestFloor && next.bestFloor > old.bestFloor);
          audio.hit(hit, g.stats.combo, p.vibration);
          update({ ...next, tutorial: next.tutorial || g.stats.attempts >= 3 });
        } else if (!wasCollapsed && g.collapsed) {
          audio.play('Miss');
          refreshHud();
        } else if (oldWind !== g.windLevel || oldAlert !== (g.unstable ? g.balance.direction : 0)) {
          refreshHud();
        }
        if (g.phase === 'over') {
          audio.play('over');
          setView('result');
          return;
        }
      }
      paint(now);
      if (playing || (view === 'menu' && !reduced)) frame = requestAnimationFrame(render);
    };
    render(previous);
    // Redraw paused and static views on resize without running a second game loop.
    const observer = new ResizeObserver(() => {
      scene.resize();
      paint(performance.now());
    });
    observer.observe(canvas.current!);
    if (playing) {
      canvas.current?.focus({ preventScroll: true });
      document.addEventListener('visibilitychange', visibility);
      window.addEventListener('pagehide', pause);
      window.addEventListener('blur', pause);
      window.addEventListener('keydown', keys);
      visibility();
    }
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('blur', pause);
      window.removeEventListener('keydown', keys);
    };
  }, [view, g, reduced, audio, playing, menu, writable]);

  function drop() {
    if (playing && !document.hidden && g.drop()) {
      audio.unlock();
      audio.play('drop');
    }
  }
  const sound = (
    <button
      className="kt-icon kt-sound"
      aria-label={
        !soundEnabled ? 'Âm thanh đã tắt trong Quân Lộ' : profile.sound ? 'Tắt âm thanh' : 'Bật âm thanh'
      }
      disabled={!soundEnabled}
      onClick={() => {
        audio.enabled = !profile.sound;
        if (audio.enabled) {
          audio.unlock();
          audio.play('tap');
        }
        update({ ...profile, sound: !profile.sound });
      }}
    >
      {soundEnabled && profile.sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  return (
    <ExclusiveFullscreenOverlay ariaLabel="Kiến Thiết Doanh Trại" onEscape={close} className="kt-root">
      <div
        className="kt-stage"
        data-reduced={reduced}
        onClickCapture={(e) => {
          if ((e.target as Element).closest('button')) {
            audio.unlock();
            audio.play('tap');
          }
        }}
      >
        <canvas
          ref={canvas}
          tabIndex={playing ? 0 : -1}
          aria-label="Chạm hoặc nhấn Space để thả tầng"
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0) {
              e.preventDefault();
              drop();
            }
          }}
        />
        {view === 'menu' && (
          <>
            <Menu
              p={profile}
              play={start}
              back={onBack}
              guide={() => setView('guide')}
              awards={() => setView('awards')}
            />
            {sound}
          </>
        )}
        {playing && <HUD g={g} pause={() => setView('pause')} />}
        {view !== 'menu' && !playing && (
          <div className="kt-veil">
            <section role="dialog" aria-modal="true" className="kt-panel">
              {view === 'pause' ? (
                <>
                  <h2>Tạm dừng</h2>
                  <button className="kt-primary" onClick={() => setView('play')}>
                    <Play fill="currentColor" />
                    Tiếp tục
                  </button>
                  <button onClick={start}>
                    <RotateCcw />
                    Chơi lại
                  </button>
                  <div className="kt-pair">
                    <button onClick={() => setView('rules')}>
                      <CircleHelp />
                      Hướng dẫn
                    </button>
                    {sound}
                    <button
                      className="kt-icon"
                      aria-label={profile.vibration ? 'Tắt rung' : 'Bật rung'}
                      onClick={() => update({ ...profile, vibration: !profile.vibration })}
                    >
                      {profile.vibration ? <Vibrate /> : <VibrateOff />}
                    </button>
                  </div>
                  {!soundEnabled && <small>Âm thanh đã tắt trong cài đặt Quân Lộ.</small>}
                  <button onClick={onBack}>
                    <LogOut />
                    Về Khu Giải Trí
                  </button>
                </>
              ) : view === 'result' ? (
                <>
                  <Result g={g} p={profile} before={before.current} reduced={reduced} />
                  <button className="kt-primary" onClick={start}>
                    <RotateCcw />
                    Chơi lại
                  </button>
                  <button onClick={close}>Quay về</button>
                </>
              ) : (
                <>
                  {view === 'awards' ? <Awards p={profile} /> : <Guide />}
                  <button onClick={close}>{view === 'awards' ? 'Quay về' : 'Đã hiểu'}</button>
                </>
              )}
            </section>
          </div>
        )}
        {!writable && (
          <div role="status" className="kt-warning">
            Chỉ lưu tiến trình trong phiên này
          </div>
        )}
      </div>
    </ExclusiveFullscreenOverlay>
  );
}
