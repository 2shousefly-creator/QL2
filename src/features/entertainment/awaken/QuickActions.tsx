import React from 'react';
import { Ban, Video } from 'lucide-react';
import type { Faction } from './arsenal';
import { ready, type Actor } from './battle';
import { loaded } from './combat';
import type { Commander } from './commander';
import { pending, type Flight } from './launcher';

// Bespoke silhouettes keep the superweapons recognisable on small screens.
export function Emblem({ faction }: { faction: Faction }) {
  const nuke = faction === 'kc';
  return <svg className="aw-sigil" viewBox="0 0 48 48" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {!nuke ? <>
      <ellipse cx="24" cy="36" rx="20" ry="7" stroke="#65dfff" strokeWidth="2"/>
      <ellipse cx="24" cy="36" rx="13" ry="4" fill="#3faaff" stroke="#e0fbff"/>
      <path d="M13 3h22L29 27l9 11-14-4-14 4 9-11Z" fill="#30cfff"/>
      <path d="M21 3h6l-1 26 6 7-8-3-8 3 6-7Z" fill="white"/>
      <path d="m5 18 5 5-3 1 6 7m30-17-5 8 3 1-7 7" stroke="#96ebff" strokeWidth="2"/>
    </> : <>
      <circle cx="24" cy="24" r="20" fill="#161820" stroke="#ffd769" strokeWidth="2"/>
      {[0,120,240].map(angle=><path key={angle} transform={'rotate('+angle+' 24 24)'}
        d="M9 24a15 15 0 0 1 7.5-13L21 19a6 6 0 0 0-3 5Z" fill="#ffc253"/>)}
      <circle cx="24" cy="24" r="4" fill="#fff7c3"/>
    </>}
  </svg>;
}

// The truck with its missiles up. They stand out in the colour of their army.
export function Silo({ faction }: { faction: Faction }) {
  const scud = faction === 'kc';
  return <svg className="aw-sigil" viewBox="0 0 48 48" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 31h31v-9h6l3.5 6v9H4Z" fill="#31414a" stroke="#a9c0c9" strokeWidth="1.5"/>
    <path d="M37.6 24.6h2.6l2 3.7h-4.6Z" fill="#c9e6ef"/>
    {scud ? <><path d="M10 27h9v4h-9Z" fill="#6b7f88"/><path d="M14.5 1.5c2.4 2.7 3.4 5.4 3.4 9v14.7l2.7 3.4H8.4l2.7-3.4V10.5c0-3.6 1-6.3 3.4-9Z" fill="#ffc253" stroke="#fff0c9" strokeWidth="1"/>
      <path d="M11.1 10.5h6.8M11.1 21.6h6.8" stroke="#9c6413" strokeWidth="1.4"/></> :
      <>{[7,17.2].map(x => <g key={x}><path d={`M${x} 9.5h7.6v20H${x}Z`} fill="#4a6470" stroke="#bfe9f7" strokeWidth="1.2"/>
        <path d={`M${x+1.7} 9.5v-2l2.1-6 2.1 6v2Z`} fill="#65dfff"/><path d={`M${x} 15h7.6M${x} 23.5h7.6`} stroke="#bfe9f7" strokeWidth="1"/></g>)}</>}
    {[9.5,17.5,29,39].map(x => <g key={x}><circle cx={x} cy="38.5" r="4.3" fill="#12181c" stroke="#a9c0c9" strokeWidth="1.4"/><circle cx={x} cy="38.5" r="1.3" fill="#a9c0c9"/></g>)}
  </svg>;
}

// What a truck with ballistic missiles is up to and what a touch would do.
function Truck({ cmd, a }: { cmd: Commander; a: Actor }) {
  const raising = pending(a), s = a.spec, wait = a.cooldown, busy = !!a.siege && !raising;
  const idle = a.noFire ? 'Ngừng bắn' : a.stun ? 'Bị choáng' : busy ? 'Đang phóng' : wait ? 'Nạp ' + Math.ceil(wait) + 's' : '';
  const text = raising ? 'Hủy phóng' : idle || 'Phóng', label = s.name + ' · ' + text;
  const load = raising ? a.posture : wait ? 1-wait/s.cycle : null;
  return <button className="aw-shortcut" title={label} aria-label={label} data-super data-load={load == null ? undefined : raising ? 'up' : 'in'}
    style={load == null ? undefined : { '--load':load } as React.CSSProperties} disabled={!raising && !!idle}
    aria-pressed={cmd.mode === 'skill' && cmd.caster === a} onClick={() => raising ? cmd.callOff(a) : cmd.quickSkill(a)}>
    <Silo faction={a.faction}/><span>{text}</span>
  </button>;
}

export function QuickActions({ cmd }: { cmd: Commander }) {
  const own = cmd.b.actors.filter(a => !a.side && ready(a));
  const count = own.filter(a => a.noFire).length;
  const skills = own.filter(loaded);
  const flying = own.filter(a => a.cast && a.kind === 'super');
  const trucks = own.filter(a => a.spec.launcher && !a.aboard);
  // Those of one truck go to the same place. The first to get there leads.
  const missiles = cmd.b.flights.filter((f,i,all) => !f.side && all.findIndex(o => o.source === f.source) === i);
  if (!count && !skills.length && !flying.length && !trucks.length && !missiles.length) return null;
  return <div className="aw-quick" role="group" aria-label="Lệnh nhanh">
    {skills.map(a => {
      const state = a.noFire ? 'Ngừng bắn' : '', label = a.spec.name + ' · ' + (state || 'Khai hỏa');
      return <button key={a.id} className="aw-shortcut" title={label} aria-label={label}
        data-super disabled={!!state} aria-pressed={cmd.mode === 'skill' && cmd.caster === a} onClick={() => cmd.quickSkill(a)}>
        <Emblem faction={a.faction}/><span>{state || 'Khai hỏa'}</span>
      </button>;
    })}
    {trucks.map(a => <Truck key={a.id} cmd={cmd} a={a}/>)}
    {missiles.map((f: Flight) => <button key={f.id} className="aw-shortcut" data-super data-flying aria-pressed={cmd.chased === f}
      title="Camera bay theo tên lửa" aria-label={'Theo dõi tên lửa của '+f.source.spec.name} onClick={() => cmd.chase(f)}>
      <Video/><span>Theo dõi</span></button>)}
    {flying.map(a => <button key={a.id} className="aw-shortcut" data-super data-flying aria-pressed={cmd.chased === a}
      title={a.faction === 'kc' ? 'Camera bay theo tên lửa' : 'Camera tới chỗ sắp nổ'} aria-label={'Theo dõi '+a.spec.name} onClick={() => cmd.chase(a)}>
      <Video/><span>Theo dõi</span></button>)}
    {!!count && <button className="aw-release" onClick={()=>cmd.toggleCease(true)}
      aria-label={'Hủy Ngừng bắn cho '+count+' quân'} title="Cho phép tất cả khai hỏa">
      <Ban size={15}/><span>Ngừng bắn</span><b>{count}</b>
    </button>}
  </div>;
}
