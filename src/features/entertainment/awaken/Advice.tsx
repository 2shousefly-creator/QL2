import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';

const KEY = 'ql2.awaken.advice.v1';
// The day on the player's own calendar, which turns over at midnight.
const today = () => { const d = new Date(); return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'); };
export const hushed = () => { try { return localStorage.getItem(KEY) === today(); } catch { return false; } };

// Every way into the game passes by this once. It can be put off until the next
// day begins, and the game can be played whichever way the device is held.
export function Advice({ close }: { close: () => void }) {
  const [hush, setHush] = useState(false);
  const agree = () => {
    if (hush) try { localStorage.setItem(KEY,today()); } catch { /* It is shown again next time. */ }
    close();
  };
  return <div className="aw-shade"><section className="aw-dialog aw-advice" role="dialog" aria-modal="true" aria-label="Thông báo">
    <Smartphone aria-hidden="true"/>
    <p className="aw-advice-text">Sử dụng màn hình ngang sẽ mang lại trải nghiệm tốt hơn</p>
    <label><input type="checkbox" checked={hush} onChange={e => setHush(e.target.checked)}/>Không hiển thị lại trong hôm nay</label>
    <button className="aw-primary" autoFocus onClick={agree}>Đồng Ý</button>
  </section></div>;
}
