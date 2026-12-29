import React from 'react';
import { Ban, Video } from 'lucide-react';
import type { Faction } from './arsenal';
import { ready } from './battle';
import { loaded } from './combat';
import type { Commander } from './commander';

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

export function QuickActions({ cmd }: { cmd: Commander }) {
  const own = cmd.b.actors.filter(a => !a.side && ready(a));
  const count = own.filter(a => a.noFire).length;
  const skills = own.filter(loaded);
  const flying = own.filter(a => a.cast && a.kind === 'super');
  if (!count && !skills.length && !flying.length) return null;
  return <div className="aw-quick" role="group" aria-label="Lệnh nhanh">
    {skills.map(a => {
      const state = a.noFire ? 'Ngừng bắn' : '', label = a.spec.name + ' · ' + (state || 'Khai hỏa');
      return <button key={a.id} className="aw-shortcut" title={label} aria-label={label}
        data-super disabled={!!state} aria-pressed={cmd.mode === 'skill' && cmd.caster === a} onClick={() => cmd.quickSkill(a)}>
        <Emblem faction={a.faction}/><span>{state || 'Khai hỏa'}</span>
      </button>;
    })}
    {flying.map(a => <button key={a.id} className="aw-shortcut" data-super data-flying aria-pressed={cmd.chased === a}
      title={a.faction === 'kc' ? 'Camera bay theo tên lửa' : 'Camera tới chỗ sắp nổ'} aria-label={'Theo dõi '+a.spec.name} onClick={() => cmd.chase(a)}>
      <Video/><span>Theo dõi</span></button>)}
    {!!count && <button className="aw-release" onClick={()=>cmd.toggleCease(true)}
      aria-label={'Hủy Ngừng bắn cho '+count+' quân'} title="Cho phép tất cả khai hỏa">
      <Ban size={15}/><span>Ngừng bắn</span><b>{count}</b>
    </button>}
  </div>;
}
