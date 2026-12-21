import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronUp,
  CircleHelp,
  Heart,
  Layers3,
  Medal,
  Pause,
  Play,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { achievements, type Profile } from './storage';
import { deckSizes, rules } from './config';
import type { Tower } from './engine';

export const format = (n: number) => n.toLocaleString('vi-VN');

export function Menu({
  p,
  back,
  play,
  guide,
  awards,
}: {
  p: Profile;
  back: () => void;
  play: () => void;
  guide: () => void;
  awards: () => void;
}) {
  return (
    <>
      <button className="kt-icon kt-back" aria-label="Quay lại" onClick={back}>
        <ArrowLeft />
      </button>
      <div className="kt-record" title="Kỷ lục điểm và số tầng">
        <Trophy size={17} />
        {format(p.bestScore)} <i /> <Layers3 size={17} />
        {p.bestFloor}
      </div>
      <h1 className="kt-title">
        <span>KIẾN THIẾT</span>
        <span>DOANH TRẠI</span>
      </h1>
      <div className="kt-actions">
        <button className="kt-primary" onClick={play}>
          <Play fill="currentColor" /> BẮT ĐẦU
        </button>
        <div className="kt-pair">
          <button onClick={awards}>
            <Award />
            Thành tích
          </button>
          <button onClick={guide}>
            <CircleHelp />
            Hướng dẫn
          </button>
        </div>
      </div>
    </>
  );
}

export function HUD({ g, pause }: { g: Tower; pause: () => void }) {
  const s = g.stats,
    hit = g.impact;
  const milestone = hit?.points && rules.milestones.includes(s.floors);
  const wind = g.windLevel;
  const strength = Math.abs(wind);
  const windLabel = wind ? `Gió sang ${wind < 0 ? 'trái' : 'phải'}, mức ${strength} trên 5` : 'Gió lặng';
  return (
    <div className={'kt-hud' + (s.boost ? ' kt-boost' : '')}>
      <div className="kt-top">
        <button aria-label="Tạm dừng" onClick={pause}>
          <Pause fill="currentColor" />
        </button>
        <div className="kt-metric">
          Điểm<b>{format(s.score)}</b>
        </div>
        <div className="kt-metric">
          Tầng<b>{s.floors}</b>
        </div>
        <div className="kt-lives" aria-label={s.lives + ' mạng'}>
          {Array.from({ length: rules.lives }, (_, i) => (
            <Heart
              key={i}
              fill={s.lives > i ? '#ff5254' : '#34515d'}
              color={s.lives > i ? '#ffc1a2' : '#769298'}
            />
          ))}
        </div>
      </div>
      <div className="kt-meter">
        <Zap fill="currentColor" size={15} />
        {s.boost ? 'Nhịp Xây Dựng' : 'Tinh thần kiến thiết'}
        <div>
          <i
            style={{ width: (s.boost ? s.boost / rules.boostDrops : s.energy / rules.capacity) * 100 + '%' }}
          />
        </div>
        {s.boost ? '×2 · ' + s.boost + ' lượt' : s.energy + '%'}
      </div>
      <div className="kt-base">
        {g.collapsed ? (
          <div className="kt-hint kt-alert" role="status">Sập từ tầng {g.balance.index}</div>
        ) : g.unstable ? (
          <div className="kt-hint kt-alert" role="status">
            {g.balance.direction < 0 ? 'Nghiêng trái · Căn sang phải →' : '← Căn sang trái · Nghiêng phải'}
          </div>
        ) : s.attempts < 3 && (
          <div className="kt-hint">
            <ChevronUp size={17} />
            Chạm để thả tầng
          </div>
        )}
        <div className="kt-info">
          <span>
            <Layers3 />
            {g.level.rank}
          </span>
          <span className="kt-wind" role="img" aria-label={windLabel} title={windLabel}>
            <b>Gió</b>
            {wind === 0 ? '–' : wind < 0 ? '←' : '→'}
            <i>
              {[1, 2, 3, 4, 5].map(level => (
                <i key={level} style={{ height: level * 18 + '%' }} data-lit={level <= strength} />
              ))}
            </i>
          </span>
          <span className={s.combo ? 'kt-lit' : ''}>
            <Star fill="currentColor" />
            Combo ×{s.combo}
          </span>
        </div>
      </div>
      {!g.unstable && !g.collapsed && (hit?.activated || milestone || hit?.record) && (
        <div key={s.attempts} className="kt-notice">
          {hit?.activated
            ? 'Nhịp Xây Dựng ×2'
            : milestone
              ? 'Chinh phục tầng ' + s.floors + '!'
              : 'Kỷ lục mới!'}
        </div>
      )}
    </div>
  );
}

export function Guide() {
  return (
    <>
      <h2>Hướng dẫn</h2>
      <p>
        Chạm vùng chơi hoặc nhấn <b>Space</b> để thả. Thả sớm một chút vì tầng nhà còn trôi theo đà.
      </p>
      <p>
        Mỗi nhóm {deckSizes.length} tầng có {deckSizes.length} kích thước theo thứ tự ngẫu nhiên.
        Tầng lớn nặng hơn nên khi đặt lệch sẽ kéo trọng tâm về phía đó nhiều hơn tầng nhỏ.
        Trượt thì bạn được thử lại cùng kích thước.
      </p>
      <p>
        <b>Gió</b> · Tháp càng cao, gió càng mạnh. Mũi tên chỉ hướng gió, năm vạch cho biết sức gió.
        Canh theo chuyển động của mái. Gió giật có thể làm tháp mất thăng bằng ngay cả khi đang chờ thả.
      </p>
      <p>
        <b>Giữ thăng bằng</b> · Nếu tâm tầng mới ra ngoài mặt đỡ, bạn mất một mạng.
        Khi thấy mép đỏ, hãy căn nhẹ về phía đối diện. Tháp đổ khi sức nặng và gió làm các tầng
        phía trên lật qua mép đỡ bên dưới.
      </p>
      <p>Độ lệch tâm và phần chồng lên nhau tính theo chiều rộng của tầng hẹp hơn.</p>
      <div className="kt-grades">
        <b>Perfect</b>
        <span>Lệch ≤ {rules.perfect * 100}%</span>
        <strong>+{rules.points.Perfect}</strong>
        <b>Rất tốt</b>
        <span>Lệch ≤ {rules.great * 100}%</span>
        <strong>+{rules.points.Great}</strong>
        <b>Tốt</b>
        <span>Chồng ≥ {rules.goodOverlap * 100}%</span>
        <strong>+{rules.points.Good}</strong>
        <b>Chênh vênh</b>
        <span>Chồng &lt; {rules.goodOverlap * 100}%</span>
        <strong>+{rules.points.Dangerous}</strong>
      </div>
      <p>
        Trượt {rules.lives} lần sẽ hết ván. Đặt thẳng để giảm rung. Mỗi Perfect liên tiếp cộng thêm{' '}
        {rules.comboStep} điểm, tối đa {rules.perfectCap} điểm mỗi tầng.
      </p>
      <p>
        <b>Nhịp Xây Dựng</b> · Perfect nạp {rules.charge.Perfect}%, Rất tốt nạp {rules.charge.Great}%. Đầy
        thanh sẽ làm chậm cần cẩu, mở rộng vùng Perfect và nhân đôi điểm trong {rules.boostDrops} lượt.
      </p>
    </>
  );
}

export function Awards({ p }: { p: Profile }) {
  return (
    <>
      <h2>
        Thành tích · {p.unlocked.length}/{achievements.length}
      </h2>
      <p>
        {format(p.totalGames)} ván · {format(p.totalFloors)} tầng · {format(p.totalPerfects)} Perfect · Combo
        cao nhất ×{p.bestCombo}
      </p>
      <div className="kt-awards">
        {achievements.map(([id, title, key, n]) => {
          const done = p.unlocked.includes(id);
          return (
            <div key={id} className={done ? 'kt-done' : ''}>
              <Medal />
              <div>
                <strong>{title}</strong>
                <small>
                  {key === 'bestCombo'
                    ? 'Perfect liên tiếp'
                    : key === 'spotless'
                      ? 'Tầng không mất mạng'
                      : key === 'totalFloors'
                        ? 'Tổng số tầng'
                        : 'Số tầng một ván'}
                </small>
              </div>
              <b>
                {format(Math.min(p[key], n))}/{format(n)}
              </b>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function Result({
  g,
  p,
  before,
  reduced,
}: {
  g: Tower;
  p: Profile;
  before: Profile;
  reduced: boolean;
}) {
  const s = g.stats,
    ref = useRef<HTMLDivElement>(null);
  const broke = s.score > before.bestScore || s.floors > before.bestFloor;
  const earned = achievements.filter(([id]) => p.unlocked.includes(id) && !before.unlocked.includes(id));
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    let id = 0;
    function count(now: number) {
      const x = Math.min(1, Math.max(0, now - start) / 780);
      if (ref.current) ref.current.textContent = format(Math.floor(s.score * (1 - (1 - x) ** 3)));
      if (x < 1) id = requestAnimationFrame(count);
    }
    id = requestAnimationFrame(count);
    return () => cancelAnimationFrame(id);
  }, [s, reduced]);
  return (
    <>
      <h2>{g.collapsed ? 'Công trình đã đổ' : 'Kết thúc ván'}</h2>
      {g.collapsed && (
        <p>
          {g.balance.windDriven ? 'Gió làm tháp lật qua mép' : 'Trọng tâm vượt mép'}{' '}
          {g.balance.direction < 0 ? 'trái' : 'phải'} ở chân tầng {g.balance.index}.{' '}
          Bạn đã xây vững {s.floors} tầng trước khi tháp đổ.
        </p>
      )}
      {broke && (
        <div className="kt-broke">
          <Trophy />
          Kỷ lục mới!
        </div>
      )}
      <div ref={ref} className="kt-total">
        {format(s.score)}
      </div>
      <div className="kt-facts">
        <span>Chiều cao</span>
        <b>{s.floors} tầng</b>
        <span>Perfect</span>
        <b>{s.perfects}</b>
        <span>Combo cao nhất</span>
        <b>×{s.bestCombo}</b>
        <span>Độ chính xác</span>
        <b>{Math.round((100 * s.floors) / s.attempts)}%</b>
        <span>Thời gian</span>
        <b>
          {Math.floor(s.seconds / 60)}′ {Math.floor(s.seconds % 60)}″
        </b>
        <span>Kỷ lục điểm</span>
        <b>
          {format(before.bestScore)} → {format(p.bestScore)}
        </b>
        <span>Kỷ lục tầng</span>
        <b>
          {before.bestFloor} → {p.bestFloor}
        </b>
      </div>
      {earned.length > 0 && (
        <p>
          <b>Mở khóa</b> · {earned.map((a) => a[1]).join(', ')}
        </p>
      )}
    </>
  );
}
