import React, { useEffect, useRef, useState } from 'react';
import { Check, Crosshair, Medal, X } from 'lucide-react';
import type { Battle } from './battle';
import { goalText } from './campaign';
import type { Commander } from './commander';
import { openTasks, tasksOf } from './feats';
import { Orders } from './icons';
import { progressOf } from './rules';

// The main task and the two beside it, one star each. What has to be kept up
// until the end stays green for as long as it holds.
export function TaskList({ b, find }: { b: Battle; find?: () => void }) {
  const goal = progressOf(b);
  return <ul className="aw-tasks">{tasksOf(b).map((t,i) => <li key={i} data-state={t.state} data-safe={t.safe || undefined}>
    <Medal size={20}/>
    <span><small>{i ? 'Nhiệm vụ phụ' : 'Nhiệm vụ chính'}</small>{i ? t.text : goalText(b.goal)}</span>
    {t.state === 'won' ? <Check size={17} aria-label="Đã đạt"/> : t.state === 'lost' ? <X size={17} aria-label="Đã lỡ"/> : (i ? t.value : goal.value) ? <b>{i ? t.value : goal.value}</b> : <b/>}
    {!i && find && <button aria-label="Xem vị trí mục tiêu" title="Xem vị trí" onClick={find}><Crosshair size={18}/></button>}
  </li>)}</ul>;
}

// The button in the top bar with the number of stars still to be earned.
export function TaskButton({ cmd }: { cmd: Commander }) {
  const {b} = cmd, goal = progressOf(b), left = openTasks(b), box = useRef<HTMLDivElement>(null), [open,setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    // A touch anywhere else puts the list away and still does its own work.
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown',away,true);
    return () => document.removeEventListener('pointerdown',away,true);
  },[open]);
  return <div className="aw-duty" ref={box}>
    <button className="aw-goal" style={{ '--part':Math.max(0,Math.min(1,goal.part)) } as React.CSSProperties} data-urgent={goal.urgent || undefined} data-won={b.secured ? true : undefined}
      aria-expanded={open} aria-label={'Nhiệm vụ' + (left ? ', còn '+left : '')} title="Nhiệm vụ" onClick={() => setOpen(o => !o)}>
      <Orders size={20}/>{goal.value && <b>{goal.value}</b>}{goal.foe && <em>{goal.foe}</em>}
    </button>
    {left > 0 && <i aria-hidden="true">{left}</i>}
    {open && <section aria-label="Nhiệm vụ"><TaskList b={b} find={() => { setOpen(false); cmd.tour(); }}/></section>}
  </div>;
}
