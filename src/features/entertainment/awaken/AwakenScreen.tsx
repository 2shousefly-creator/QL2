import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, BookOpen, ChevronRight, Crosshair, Flag, Hammer, Home, Maximize, Minus, Package, Pause, Play, RotateCw, Settings2,
  Plus, Radar, RotateCcw, Shield, Target, Trophy, Users, Volume2, VolumeX, X,
} from 'lucide-react';
import { useBodyScrollLock } from '../../../components/overlay/AppOverlay';
import { BUILDINGS, CAPTURE_TIME, SITE_INCOME, SPECS, ROSTER, FACTIONS, nameOf, type Faction, X as MAP_X, Z as MAP_Z, timer } from './arsenal';
import { AudioBus } from './audio';
import { STEP } from './battle';
import { Commander } from './commander';
import { CommandBar, Portrait } from './CommandBar';
import { Grade, Management } from './Management';
import { credits, difficulty, finish, loadCareer, persist, rankOf, RANKS, type Career, type Report } from './career';
import { overlays, minimap } from './indicators';
import { Battlefield } from './scene';
import './awaken.css';

type Props = { reducedMotion?: boolean; soundEnabled?: boolean; onBack: () => void };
type Session = {
  audio: AudioBus;
  reduced: boolean;
  onReturn: () => void;
  restart: () => void;
  career: Career;
  record: (career: Career) => boolean;
  fullscreen: () => void;
};
function Sound({ audio }: { audio: AudioBus }) {
  const [enabled, setEnabled] = useState(audio.enabled);
  return <button aria-label={enabled ? 'Tắt âm thanh' : 'Bật âm thanh'} className="aw-icon"
    onClick={() => { audio.unlock(!enabled); setEnabled(audio.enabled); audio.ping(); }}>
    {enabled ? <Volume2 /> : <VolumeX />}
  </button>;
}

function Guide({ close, faction }: { faction: Faction; close: () => void }) {
  return <div className="aw-shade">
    <section className="aw-guide aw-panel" role="dialog" aria-modal="true" aria-label="Sổ tay chỉ huy">
      <div className="aw-row"><h2>Sổ tay chỉ huy</h2><button className="aw-icon" aria-label="Đóng sổ tay" onClick={close}><X /></button></div>
      <div className="aw-pages">
        <h3><Target /> Nhiệm vụ</h3>
        <p>Trinh sát để tìm và phá sở chỉ huy địch, đồng thời bảo vệ căn cứ của bạn. Quân và công trình địch chỉ hiện trong tầm nhìn của quân ta, công trình và cứ điểm đã chiếm.</p>
        <h3><Radar /> Quan sát và chọn quân</h3>
        <p>Sương đen che khu vực chưa khám phá. Trinh sát sẽ soi sáng địa hình và đối phương. Khi rời đi, sương mờ che quân địch. Công trình có dấu ◷ chỉ phản ánh lần quan sát cuối. Trở lại để cập nhật thông tin.</p>
        <p>Siêu vũ khí cần 40 QS. Chỉ được đặt tâm nổ tại vùng đã khám phá. Sau cảnh báo 10 giây, đòn đánh trúng đích. Quan sát bệ phóng và điểm ngắm trong 5 giây cuối để thấy quá trình khai hỏa.</p>
        <p>Kéo để di chuyển bản đồ. Chụm hai ngón hoặc cuộn chuột để thu phóng. Chạm bản đồ nhỏ để nhảy tới một vị trí. Chạm một quân để chọn. Chạm đúp vào quân ta để chọn tất cả quân cùng loại trên màn hình. Chạm đúp vào đất trống để chọn toàn quân. Chạm vào địch khi chưa chọn quân ta để xem thông tin. Chạm tên đơn vị trong thanh lệnh để mở thêm chỉ số. Nhấn <b>Khoanh</b> rồi kéo khung để chọn nhóm. Nhấn biểu tượng binh chủng trong nhóm để lọc.</p>
        <h3><Crosshair /> Đánh hoặc hành quân</h3>
        <p>Tầm bắn, tầm nhìn, phạm vi kỹ năng và tốc độ di chuyển đều tính theo ô lưới xây dựng. Khi chọn một quân, vòng vàng chỉ tầm bắn. Xem tầm nhìn trong bảng chỉ số.</p>
        <p>Chọn quân rồi chạm vào quân hoặc công trình địch để <b>tập trung hỏa lực</b>. Các quân có thể đánh mục tiêu đó sẽ ưu tiên tấn công. Cả nhóm vẫn được chọn để bạn ra lệnh tiếp.</p>
        <p><b>Chạm đất khi đang giao chiến</b> để cả nhóm ngừng truy đuổi và đi tới điểm mới. Quân có thể vừa đi vừa bắn vẫn khai hỏa trong tầm. Các quân khác đợi đến nơi mới bắn.</p>
        <p>Khi chưa giao chiến, chạm đất để hành quân và tự đánh dọc đường. Chọn <b>Đi thẳng</b> trước khi chạm đất để bỏ qua giao tranh ngay từ đầu. Chọn <b>Dừng</b> để giữ vị trí và bắn trong tầm, hoặc <b>Truy kích</b> để tự đuổi địch trở lại.</p>
        <h3><Hammer /> Hậu cần</h3>
        <p>HQ cấp 1 đến 5 tạo lần lượt 600, 900, 1.200, 1.500 và 1.800 tiếp tế mỗi phút. Mỗi cấp nghiên cứu tiếp tế cộng 20/phút. HQ tăng tốc độ thu gom thùng 20%. Đưa quân mặt đất đến thùng để nhận 120 tiếp tế.</p>
        <p>Các nút <b>A, B, C</b> dưới bản đồ nhỏ hiện khi bạn khám phá từng cứ điểm. Hạ cả 9 quân gác màu vàng rồi giữ quân trong vòng tròn 5 giây liên tục để nhận thêm 250 tiếp tế/phút. Bỏ trống hoặc có cả hai bên trong vòng sẽ đặt lại thời gian chiếm. Có thể chiếm lại điểm địch đang giữ.</p>
        <p>Quân và nhà tự hồi 1% máu tối đa mỗi giây sau 6 giây ngoài giao tranh. Khi nhà không trúng đạn trong 6 giây, chọn <b>Sửa chữa</b> để hồi 15% mỗi giây. Phí tính theo máu đã sửa. Trúng đạn hoặc hết tiếp tế sẽ ngắt sửa chữa.</p>
        <p>Đạn thường nhắm trúng tâm với xác suất 90%. Đổi hướng sau khi đối phương bắn có thể giúp tránh đạn. Tên lửa phòng không bám mục tiêu tối đa 6 giây. Apollo rải 10 hỏa tiễn, mỗi quả mang 10% hỏa lực của loạt.</p>
        <p>Nhấn <b>Xây dựng</b>, chọn nhà rồi chạm đất hoặc kéo mô hình. Giữ chỗ trống rồi kéo để chuyển nền tới đó. Kéo sát mép để cuộn bản đồ. Nhấn <b>Xây</b> để xác nhận. Có thể đặt sát nhà khác nếu các ô nền đều trống và tâm từng ô nằm trong vùng xây.</p>
        <p>Chọn <b>Gọi quân</b> hoặc chạm vào nhà sản xuất để xếp tối đa 5 đơn. Nhà sản xuất chỉ hiện những quân đã mở khóa. Thẻ mờ cho biết bạn còn thiếu bao nhiêu tiếp tế hoặc lý do chưa thể đào tạo. Chọn <b>Tập kết</b> rồi chạm bản đồ để đặt điểm đến cho quân mới. <b>Tập kết tất cả</b> thay đổi điểm đến cho mọi nhà hiện tại và cả nhà xây sau đó.</p>
        <p>Ô xanh là vị trí trống có thể xây. Ô đỏ trên nền bị chặn. Khi đặt <b>Xưởng Xây Dựng</b>, phần màu vàng cho biết các ô mới sẽ mở khi xây xong. HQ cấp vùng xây 6×6 ô. Xưởng mở vùng vuông 5×5 ô về phía ngoài căn cứ, mỗi cấp nghiên cứu tăng một ô mỗi chiều. Xưởng sửa các nhà lân cận trong bán kính 12 ô, tăng 0,5 ô mỗi cấp. Quân đứng trên nền xây sẽ tự dạt ra khi xác nhận. Chọn HQ để nâng từ cấp 1 đến 5, mở công nghệ và tăng quân số. Nâng doanh trại và các xưởng sản xuất đến cấp 3 để mở từng loại quân. Các cấp này chỉ có hiệu lực trong trận. Nghiên cứu ở sảnh được giữ lại.</p>
        <h3><Radar /> Trinh sát và không chiến</h3>
        <p>Lynx và Owl có thể ẩn trong rừng. Đưa trinh sát đến gần để phát hiện. Ở chế độ Đi thẳng, quân có khả năng vừa đi vừa bắn vẫn khai hỏa trong tầm. Chọn Dừng để triển khai pháo và tận dụng tầm bắn của Jaguar.</p>
        <p>Mỗi Sân Bay phục vụ 2 tiêm kích. Hết 4 tên lửa, máy bay tự quay về nạp. Trực thăng không cần Sân Bay. Chọn Leviathan, Seraphim hoặc siêu vũ khí đã nạp, nhấn kỹ năng rồi chọn điểm và xác nhận khai hỏa. Có thể ngắm bằng bản đồ nhỏ.</p>
        <h3><Trophy /> Thăng quân hàm</h3>
        <p>Thắng trận nhận 2 sao, chiếm cứ điểm và giữ sở chỉ huy còn từ 60% máu giúp nhận thêm tối đa 2 sao. Mở Quản lý ở sảnh để nâng từng chỉ số và xem giới hạn của các bậc.</p>
        <p>Trên máy tính dùng phím mũi tên để di chuyển, A chọn toàn quân, H về căn cứ và P tạm dừng. Giữ Shift để chọn thêm. Chuột phải trên bản đồ nhỏ ra lệnh từ xa.</p>
        <h3><Shield /> Biên chế</h3>
        {[...BUILDINGS, ...ROSTER[faction]].map(k => <div className="aw-reference" key={k}><Portrait kind={k} faction={faction} />
          <span><b>{nameOf(k,faction)}</b> · {SPECS[k].hp} HP<br />{SPECS[k].detail}</span></div>)}
        <button className="aw-primary" onClick={close}>Đã hiểu <ChevronRight /></button>
      </div>
    </section>
  </div>;
}

type Phase = 'loading' | 'live' | 'pause' | 'guide' | 'leave' | 'failed' | 'end';

function Mission({ audio, onReturn, restart, record, career, reduced, fullscreen }: Session) {
  const [, refresh] = useReducer(n => n + 1, 0);
  const [cmd] = useState(() => new Commander(audio, refresh, career));
  const { b, view } = cmd;
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [stored, setStored] = useState(true);
  const [report, setReport] = useState<Report>();
  const [vertical, setVertical] = useState(() => window.matchMedia('(orientation: portrait)').matches);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(() => {});
  const completed = useRef(false);

  const pause = () => {
    if (cmd.paused || b.winner != null) return;
    cmd.paused = true;
    cmd.clearGesture();
    audio.suspend();
    setPhase('pause');
  };
  const resume = () => {
    cmd.paused = false;
    audio.unlock(audio.enabled);
    setPhase('live');
    wake.current();
  };

  useEffect(() => {
    const surface = canvas.current!, overlay = layer.current!, map = mini.current!;
    const hud = overlay.getContext('2d')!, radar = map.getContext('2d')!;
    let scene: Battlefield | undefined;
    let frame = 0, previous = 0, remaining = 0, nextHud = 0, ending = 0, nextPaint = 0;
    let disposed = false, failed = false;
    const portrait = window.matchMedia('(orientation: portrait)');
    const rotate = () => {
      setVertical(portrait.matches);
      if (portrait.matches) pause();
    };
    portrait.addEventListener('change', rotate);
    const unbind = cmd.bind(overlay, map, pause);
    const resize = () => {
      if (!scene || disposed || failed) return;
      const w = Math.max(surface.clientWidth, 1), h = Math.max(surface.clientHeight, 1);
      view.resize(w, h);
      scene.resize();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
      hud.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (cmd.paused) {
        scene.render(b, 0, remaining, cmd.selected, cmd.placement);
        overlays(hud, cmd);
        minimap(radar, cmd);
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
      fail(new Error('Thiết bị đã ngắt WebGL. Hãy thử kết nối lại để tiếp tục trận.'));
    };
    const visibility = () => { if (document.hidden) pause(); };
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    surface.addEventListener('webglcontextlost', lost);
    document.addEventListener('visibilitychange', visibility);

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
        cmd.scrollPreview(dt);
        scene.render(b, dt, remaining, cmd.selected, cmd.placement);
        overlays(hud, cmd);
        if (stamp >= nextHud) {
          nextHud = stamp + 125;
          minimap(radar, cmd);
          refresh();
        }
        if (b.winner != null && (ending += dt) > 1.22) {
          cmd.paused = true;
          if (!completed.current) {
            completed.current = true;
            const hq = b.hqs[0];
            const result = finish(career, b.winner === 0, b.time, b.captured, hq.hp >= hq.spec.hp * .6);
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

    const image = new Image();
    const init = (sand: HTMLImageElement | null) => {
      if (disposed || failed) return;
      try {
        scene = new Battlefield(surface, view, audio, reduced, sand);
        resize();
        cmd.paused = document.hidden || portrait.matches;
        setPhase(cmd.paused ? 'pause' : 'live');
        if (!cmd.paused) wake.current();
      } catch (reason) { fail(reason); }
    };
    image.onload = () => init(image);
    image.onerror = () => init(null);
    image.src = '/games/awaken/sand.webp';
    return () => {
      disposed = true;
      cmd.paused = true;
      cancelAnimationFrame(frame);
      image.onload = image.onerror = null;
      observer.disconnect();
      portrait.removeEventListener('change', rotate);
      unbind();
      surface.removeEventListener('webglcontextlost', lost);
      document.removeEventListener('visibilitychange', visibility);
      scene?.dispose();
    };
  }, [attempt, cmd]);

  const ally = b.armies[0], won = b.winner === 0;
  const siteIncome = b.relays.filter(site => site.owner === 0).length * SITE_INCOME;
  const attack = b.attackUntil > b.time;
  const incoming = b.actors.find(a => a.side && a.kind === 'super' && a.cast);
  const message = incoming?.cast ? '⚠ ' + incoming.spec.name + ' · ' + Math.ceil(incoming.cast.end - b.time) + 's' :
    cmd.mode === 'box' ? 'Kéo khung quanh quân cần chọn' :
    cmd.mode === 'rush' ? 'Chọn điểm hành quân • Quân cơ động vẫn bắn trong tầm' :
    cmd.mode === 'global' ? 'Chạm đất để tập kết quân từ tất cả công trình' :
    cmd.mode === 'rally' ? 'Chạm bản đồ để đặt điểm tập kết' :
    b.alertUntil > b.time ? b.alert :
    cmd.army && !cmd.selected.some(a => a.order) && b.time < 35 ? 'Chạm đất để tiến quân • Chạm địch để bắn' :
    b.time < 8 && !cmd.menu && !cmd.placement && !cmd.selected.length ? 'Trinh sát để tìm và phá sở chỉ huy địch' : '';
  return <div className="aw-mission">
    {vertical && phase !== 'leave' && phase !== 'end' && phase !== 'failed' && <div className="aw-shade aw-rotate">
      <section className="aw-dialog aw-panel">
        <RotateCw size={45} /><h2>Xoay ngang để chơi</h2>
        <p>Trận đấu đang tạm dừng. Hãy xoay ngang thiết bị và mở khóa xoay màn hình.</p>
        <button className="aw-primary" onClick={fullscreen}><Maximize /> Toàn màn hình</button>
        <button onClick={() => b.time === 0 ? onReturn() : setPhase('leave')}>Về sảnh</button>
      </section>
    </div>}
    <canvas key={attempt} className="aw-field" ref={canvas} aria-label="Chiến trường Hẻm Cát Đỏ" />
    <canvas className="aw-field aw-overlay" ref={layer} aria-label="Bản đồ điều quân" />
    <div className="aw-hud" hidden={phase !== 'live' || b.winner != null}>
      <div className="aw-top">
        <div className="aw-stats aw-panel">
          <span title={`HQ +${ally.income-siteIncome}/phút · Cứ điểm +${siteIncome}/phút`}><Package />{Math.floor(ally.cash)} <small>+{ally.income}/phút</small></span>
          <span title="Quân đã triển khai và đang chờ"><Users />{b.reserved(0)}/{b.cap(0)} <small>QS</small></span>
           <span className="aw-hq-level">HQ {b.hqs[0].tier}{b.hqs[0].upgrading > 0 && ` ↑${Math.ceil(b.hqs[0].upgrading)}s`}</span>
          <span title="Thời gian">{timer(b.time)}</span>
        </div>
        <div className="aw-actions aw-panel">
          <button className="aw-icon" aria-label="Toàn màn hình" onClick={fullscreen}><Maximize /></button>
          <button className="aw-icon" aria-label="Tạm dừng" onClick={pause}><Pause fill="currentColor" /></button>
        </div>
      </div>
      <div className="aw-map aw-panel">
        <canvas width={MAP_X * 4} height={MAP_Z * 4} ref={mini} aria-label="Bản đồ nhỏ" />
        <div className="aw-sites">
          {b.relays.filter(site=>b.explored(site)).map(site => <button key={site.name} data-owner={b.lit(site) ? site.owner ?? 'free' : 'fog'}
            data-contested={(b.lit(site) && site.contested) || undefined} data-capturing={b.lit(site) ? site.contender ?? undefined : undefined}
            aria-label={'Đến cứ điểm ' + site.name + (!b.lit(site) ? ', khuất tầm nhìn' : site.contested ? ', đang tranh chấp' :
              site.owner == null ? ', trung lập' : site.owner ? ', địch giữ' : ', ta giữ')}
            onClick={()=>view.pan(site.x,site.z)}>{site.name}
            {b.lit(site) && site.contender != null && <progress value={site.seconds} max={CAPTURE_TIME} />}
          </button>)}
        </div>
        <button onClick={() => cmd.home()} className={attack ? 'aw-alarm' : ''}>
          <Home size={13} />{attack ? 'Bị tấn công' : 'Căn cứ'} <strong>{Math.max(0, Math.ceil(b.hqs[0].hp / b.hqs[0].spec.hp * 100))}%</strong>
        </button>
      </div>
      <div className="aw-zoom aw-panel">
        <button className="aw-icon" onClick={() => view.updateZoom(view.zoom * 1.22)} aria-label="Phóng to"><Plus /></button>
        <button className="aw-icon" onClick={() => view.updateZoom(view.zoom / 1.22)} aria-label="Thu nhỏ"><Minus /></button>
        {cmd.selected.length > 0 && <button className="aw-icon" aria-label="Tới đơn vị đang chọn"
          onClick={() => view.pan(cmd.selected[0].x, cmd.selected[0].z)}><Target /></button>}
      </div>
      {message && <div className="aw-message" role="status">{message}</div>}
      <CommandBar cmd={cmd} />
    </div>
    {phase === 'guide' && <Guide faction={career.faction} close={() => setPhase('pause')} />}
    {phase !== 'live' && phase !== 'guide' && <div className="aw-shade">
      <section className="aw-dialog aw-panel" role="dialog" aria-modal="true">
        <div className="aw-caption">MÀN {career.wins + (report?.stars ? 0 : 1)} <i /> HẺM CÁT ĐỎ</div>
        {phase === 'loading' && <><Radar className="aw-loading" /><h2>Triển khai lực lượng</h2><button onClick={onReturn}>Về sảnh</button></>}
        {phase === 'failed' && <><h2>Trận đấu bị gián đoạn</h2><p role="alert">{error}</p>
          <button className="aw-primary" onClick={() => { setPhase('loading'); setAttempt(i => i + 1); }}>Thử lại</button>
          <button onClick={onReturn}>Về sảnh</button></>}
        {phase === 'pause' && <>
          <h2>Tạm dừng</h2>
          <p>{timer(b.time)} · Máy {b.ai.label} · Đồ họa Cao</p>
          <p>{b.captured ? '✓' : '○'} Chiếm cứ điểm · {b.hqs[0].hp >= b.hqs[0].spec.hp * .6 ? '✓' : '○'} Giữ sở chỉ huy ≥ 60% HP</p>
          <button className="aw-primary" onClick={resume}><Play fill="currentColor" /> Tiếp tục</button>
          <div className="aw-pair"><button onClick={() => setPhase('guide')}><BookOpen /> Sổ tay chỉ huy</button><Sound audio={audio} /></div>
          <button onClick={() => setPhase('leave')}><ArrowLeft /> Rời trận</button>
        </>}
        {phase === 'leave' && <>
          <h2>Rời trận hiện tại?</h2><p>Tiến độ trận đang chơi sẽ mất. Lượt này không tính vào thành tích.</p>
          <button className="aw-primary" onClick={() => vertical ? setPhase('pause') : resume()}>Ở lại chiến trường</button>
          <button onClick={onReturn}>Rời trận</button>
        </>}
        {phase === 'end' && <>
          {won ? <Trophy className="aw-award" /> : <Flag className="aw-award" />}
          <h2>{won ? 'Chiến thắng' : 'Thất thủ'}</h2>
          <p>{won ? 'Đã phá sở chỉ huy địch.' : 'Sở chỉ huy của bạn đã bị phá hủy.'}</p>
          <div className="aw-results"><span><b>{timer(b.time)}</b>Thời gian</span><span><b>{ally.kills}</b>Đã hạ</span><span><b>{ally.losses}</b>Tổn thất</span></div>
          {report && won && <div className="aw-reward">
            <b>+{report.stars} ★ · +{report.earned} điểm nghiên cứu</b>
            <p>Thắng +2 · Chiếm cứ điểm +{Number(report.captured)} · Bảo toàn HQ +{Number(report.intact)}</p>
            <strong>{report.after !== report.before ? 'Thăng cấp • ' : ''}{RANKS[report.after].name}</strong>
          </div>}
          {!stored && <p>Thiết bị không cho phép lưu thành tích.</p>}
          <button className="aw-primary" onClick={restart}><RotateCcw /> Chơi lại</button>
          <button onClick={onReturn}>Về sảnh</button>
        </>}
      </section>
    </div>}
  </div>;
}

async function enterFullscreen(node: HTMLElement | null) {
  try {
    if (!node || document.fullscreenElement === node) return;
    await node.requestFullscreen({ navigationUI: 'hide' });
    const orientation = window.screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
    if (document.fullscreenElement === node) await orientation?.lock?.('landscape');
  } catch { /* Manual rotation works without the Fullscreen API. */ }
}

export default function AwakenScreen({ reducedMotion = false, soundEnabled = true, onBack }: Props) {
  useBodyScrollLock(true);
  const surface = useRef<HTMLDivElement>(null);
  const [audio] = useState(() => { const bus = new AudioBus(); bus.enabled = soundEnabled; return bus; });
  const [career, setCareer] = useState(loadCareer);
  const [manage, setManage] = useState<'troops' | 'rank' | null>(null);
  const [warning, setWarning] = useState(false);
  const rank = rankOf(career.stars);
  const [round, setRound] = useState(0);
  const [guide, setGuide] = useState(false);
  useEffect(() => {
    const node = surface.current;
    return () => {
      audio.dispose();
      if (node && document.fullscreenElement === node) void document.exitFullscreen().catch(() => {});
    };
  }, [audio]);

  const save = (next: Career) => {
    const saved = persist(next);
    setCareer(next);
    setWarning(!saved);
    return saved;
  };
  const leaveFullscreen = () => {
    if (surface.current && document.fullscreenElement === surface.current) void document.exitFullscreen().catch(() => {});
  };
  const start = () => {
    audio.unlock(audio.enabled);
    audio.ping();
    if (window.matchMedia('(pointer: coarse)').matches) void enterFullscreen(surface.current);
    setRound(i => i + 1);
  };
  return createPortal(<div className="aw-root" data-faction={career.faction} ref={surface} data-game-surface="awaken" data-ui-skin="legacy" data-reduced={reducedMotion || undefined}>
    {round ? <Mission key={round} audio={audio} reduced={reducedMotion} restart={start}
      onReturn={() => { audio.suspend(); leaveFullscreen(); setRound(0); }}
      career={career} record={save} fullscreen={() => document.fullscreenElement === surface.current ? leaveFullscreen() : void enterFullscreen(surface.current)} /> :
      <div className="aw-lobby">
        <header>
          <button onClick={onBack}><ArrowLeft /> Giải Trí</button>
          <Grade data={career} open={() => setManage('rank')} />
          <div className="aw-pair"><button aria-label="Sổ tay chỉ huy" className="aw-icon" onClick={() => setGuide(true)}><BookOpen /></button><Sound audio={audio} /></div>
        </header>
        <main>
          <div className="aw-caption"><i /> QUÂN LỘ &nbsp; / &nbsp; CHIẾN THUẬT 3D</div>
          <h1>ART OF WAR<br /><em>AWAKEN</em></h1>
          <div className="aw-brief">
            <div className="aw-caption">MÀN {career.wins + 1} <i /> MÁY {difficulty(rank.index).label.toLocaleUpperCase('vi')}</div>
            <h2>Hẻm Cát Đỏ</h2>
            <div className="aw-factions" role="group" aria-label="Chọn phe">
              {(['kc','ld'] as const).map(f => <button key={f} data-army={f} aria-pressed={career.faction === f}
                onClick={() => save({...career,faction:f})}>
                <span>{FACTIONS[f]}</span><small>{f === 'kc' ? 'Cơ động · Tầm xa' : 'Giáp dày · Hỏa lực'}</small>
              </button>)}
            </div>
            <div className="aw-landscape-note"><RotateCw size={15} /> Xoay ngang thiết bị để chơi</div>
            <button className="aw-primary" onClick={start}><Crosshair /> Vào trận <ChevronRight /></button>
            <button className="aw-manage" onClick={() => setManage('troops')}><Settings2 size={18} /> Quản lý <b>{credits(career)} điểm</b></button>
            <button className="aw-manual" onClick={() => setGuide(true)}><BookOpen size={17} /> Sổ tay chỉ huy</button>
          </div>
        </main>
        <footer><span><Trophy /> {career.wins}/{career.games} trận thắng {career.best > 0 && ' · ' + timer(career.best)}</span><span>CAO &nbsp; / &nbsp; V0.3</span></footer>
        {manage && <Management data={career} save={save} initial={manage} close={() => setManage(null)} warning={warning} />}
        {guide && <Guide faction={career.faction} close={() => setGuide(false)} />}
      </div>}
  </div>, document.body);
}
