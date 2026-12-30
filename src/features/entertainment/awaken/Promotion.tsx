import React, { useEffect } from 'react';
import { ArrowRight, FlaskConical, Medal } from 'lucide-react';
import type { AudioBus } from './audio';
import type { Kind } from './arsenal';
import { RANKS, capOf, type Rank } from './career';
import { Force } from './icons';
import { Insignia } from './Insignia';

// What is said when a title is worn for the first time, and in between.
const PRAISE = [
  'Khởi đầu vững vàng. Đơn vị đã tin vào lệnh của bạn.',
  'Quân dưới quyền bắt đầu truyền tai nhau tên bạn.',
  'Bạn đánh ngày càng chắc tay.',
  'Trận nào cũng có dấu ấn của bạn.',
  'Từ hôm nay, bạn đứng trong hàng sĩ quan cấp tá.',
  'Cả mặt trận đã biết tên bạn.',
  'Nhiều người đang học theo cách bạn đánh.',
  'Bộ chỉ huy đặt trọn niềm tin vào bạn.',
  'Cấp tướng đầu tiên, hoàn toàn xứng đáng.',
  'Đối phương dè chừng mỗi khi nghe tên bạn.',
  'Toàn quân trông vào quyết định của bạn.',
  'Rất ít người đi được xa như bạn.',
  'Đỉnh cao của binh nghiệp. Toàn quân nghiêm chào!',
];
const STEADY = ['Thêm một bậc, công sức của bạn đã được ghi nhận.','Bạn đã làm rất tốt. Cứ thế mà tiến!','Từng trận thắng đã đưa bạn tới đây.'];
export const CLASSES: readonly Kind[] = ['rifleman','b41','sapper'];
export const CLASS_NAMES = ['Cấp thấp','Cấp trung','Cấp cao'];

// The stars from this rank to the next one.
export function Climb({ rank, stars }: { rank: Rank; stars: number }) {
  const next = RANKS[rank.index+1];
  if (!next) return <progress max={1} value={1}/>;
  return <progress max={next.stars-rank.stars} value={Math.max(0,stars-rank.stars)}/>;
}

// Shown before the result of a mission that has earned a promotion.
export function Promotion({ from, to, stars, audio, done }: { from: Rank; to: Rank; stars: number; audio: AudioBus; done: () => void }) {
  const next = RANKS[to.index+1], raised = CLASSES.map((k,i) => ({ name:CLASS_NAMES[i], cap:capOf(k,to.index), more:capOf(k,to.index) > capOf(k,from.index) })).filter(c => c.more);
  useEffect(() => {
    const id = window.setTimeout(() => audio.honour(),420);
    return () => window.clearTimeout(id);
  },[audio]);
  return <div className="aw-shade aw-honour"><u aria-hidden="true"/>
    <section role="dialog" aria-modal="true" aria-label={'Thăng cấp ' + to.name}>
      <div className="aw-plates" aria-hidden="true">
        <span><Insignia rank={from} size={112}/></span><b><Insignia rank={to} size={132}/></b>
        {Array.from({ length:14 },(_,i) => <i key={i} style={{ '--a':i*25.7+(i%3)*7+'deg', '--r':64+(i*37%46)+'px', '--t':(i*53%30)/100+'s' } as React.CSSProperties}/>)}
      </div>
      <small>Thăng cấp</small>
      <h2>{to.name}</h2>
      <p>{to.grade === 1 ? PRAISE[to.title] : STEADY[to.index%STEADY.length]}</p>
      <ul>
        <li><Force size={16}/>+{(to.index-from.index)*3} quân số</li>
        {raised.map(c => <li key={c.name}><FlaskConical size={16}/>{c.name}: nghiên cứu tới cấp {c.cap}</li>)}
      </ul>
      {next && <div className="aw-ahead"><Climb rank={to} stars={stars}/><small>Còn {next.stars-stars} <Medal size={13} aria-label="sao"/> để lên {next.name}</small></div>}
      <button className="aw-primary" onClick={done}>Tiếp tục<ArrowRight/></button>
    </section>
  </div>;
}
