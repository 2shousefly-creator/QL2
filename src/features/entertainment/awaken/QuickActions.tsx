import React from 'react';
import { Ban } from 'lucide-react';
import { ready, type Actor } from './battle';
import { skillName } from './combat';
import type { Commander } from './commander';

// Bespoke silhouettes keep the four actions recognisable on small screens.
function Emblem({ unit }: { unit: Actor }) {
  const nuke = unit.kind === 'super' && unit.faction === 'kc';
  const salvo = unit.kind === 'seraphim';
  return <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {unit.kind === 'super' && !nuke ? <>
      <ellipse cx="24" cy="36" rx="20" ry="7" stroke="#65dfff" strokeWidth="2"/>
      <ellipse cx="24" cy="36" rx="13" ry="4" fill="#3faaff" stroke="#e0fbff"/>
      <path d="M13 3h22L29 27l9 11-14-4-14 4 9-11Z" fill="#30cfff"/>
      <path d="M21 3h6l-1 26 6 7-8-3-8 3 6-7Z" fill="white"/>
      <path d="m5 18 5 5-3 1 6 7m30-17-5 8 3 1-7 7" stroke="#96ebff" strokeWidth="2"/>
    </> : nuke ? <>
      <circle cx="24" cy="24" r="20" fill="#161820" stroke="#ffd769" strokeWidth="2"/>
      {[0,120,240].map(angle=><path key={angle} transform={'rotate('+angle+' 24 24)'}
        d="M9 24a15 15 0 0 1 7.5-13L21 19a6 6 0 0 0-3 5Z" fill="#ffc253"/>)}
      <circle cx="24" cy="24" r="4" fill="#fff7c3"/>
    </> : salvo ? <>
      <path d="M4 40h25M12 44h23" stroke="#52ceff" strokeWidth="2"/>
      {[0,1,2].map(i=><g key={i} transform={'translate('+(i*9)+' '+(i*4-4)+')'}>
        <path d="m24 7-7 15-5-4Z" fill="#60caff"/>
        <path d="M22 11 12 30" stroke="#e7fdff" strokeWidth="3"/>
        <path d="m10 24 6 4-9 10-1-9Z" fill="#59ecff" stroke="#d0fbff"/>
        <path d="m10 30-5 9" stroke="white" strokeWidth="2"/>
      </g>)}
    </> : <>
      <path d="M11 32 3 44l12-4 8-11Z" fill="#fc5a23"/>
      <path d="m16 21-10 8 9 1 4 5 1 8 8-12" fill="#ff8a43" stroke="#ffe2a0" strokeWidth="1.5"/>
      <path d="M13 26 28 9l15-5-5 15-16 15Z" fill="#ffd678" stroke="#fff3c4" strokeWidth="2"/>
      <path d="m29 9 13-4-4 13Z" fill="#ff5725"/>
      <path d="m18 26 11-12m-14 17-7 8" stroke="white" strokeWidth="3"/>
    </>}
  </svg>;
}

export function QuickActions({ cmd }: { cmd: Commander }) {
  const own = cmd.b.actors.filter(a => !a.side && ready(a));
  const count = own.filter(a => a.noFire).length;
  const skills = own.filter(a => skillName(a) && (a.kind !== 'super' || (!a.cooldown && !a.cast)));
  if (!count && !skills.length) return null;
  return <div className="aw-quick" role="group" aria-label="Lệnh nhanh">
    {skills.map(a => {
      const superweapon = a.kind === 'super';
      const label = superweapon ? 'Khai hỏa' : skillName(a);
      const state = a.noFire ? 'Ngừng bắn' : a.stance === 'silent' ? 'Im lặng' : a.skillPoint ? 'Tiếp cận' :
        a.cast ? 'Khai hỏa' : a.cooldown ? Math.ceil(a.cooldown)+'s' : '';
      const description = a.spec.name + ' · ' + label + (state ? ' · '+state : '');
      return <button key={a.id} className="aw-shortcut" title={description} aria-label={description}
        data-super={superweapon || undefined} disabled={!!state} aria-pressed={cmd.mode==='skill' && cmd.caster===a}
        onClick={()=>cmd.quickSkill(a)}>
        <Emblem unit={a}/><span>{state || label}</span>
      </button>;
    })}
    {!!count && <button className="aw-release" onClick={()=>cmd.toggleCease(true)}
      aria-label={'Hủy Ngừng bắn cho '+count+' quân'} title="Cho phép tất cả khai hỏa">
      <Ban size={15}/><span>Ngừng bắn</span><b>{count}</b>
    </button>}
  </div>;
}
