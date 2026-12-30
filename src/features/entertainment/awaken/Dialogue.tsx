import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Radio, SkipForward } from 'lucide-react';
import type { Faction } from './arsenal';
import type { Rank } from './career';
import { Insignia } from './Insignia';
import { CAST, faceOf, type Line } from './story';

// Letters a second. A tap shows the rest at once.
const PACE = 62;

function Bust({ line, faction, active, mine }: { line?: Line; faction: Faction; active: boolean; mine?: true }) {
  return <div className="aw-bust" data-mine={mine} data-active={active || undefined} data-air={line?.air}>
    {line && <span key={line.who+(line.look ?? '')+(line.air === 'stranger' || line.air === 'hidden')} style={{ '--face':`url(${faceOf(line,faction)})` } as React.CSSProperties}><img src={faceOf(line,faction)} alt="" draggable={false} onError={e => { e.currentTarget.hidden = true; }}/></span>}
  </div>;
}

// People talking across the lower third of the screen: whoever is with the
// player on the left, the player on the right.
export function Dialogue({ lines, faction, rank, reduced, done }: { lines: readonly Line[]; faction: Faction; rank: Rank; reduced: boolean; done: () => void }) {
  const [at,setAt] = useState(0);
  const [shown,setShown] = useState(0);
  const line = lines[at], length = line.text.length, whole = shown >= length;
  // The last one to speak stays in sight while the player answers.
  const other = lines.slice(0,at+1).reverse().find(l => l.who !== 'me') ?? lines.find(l => l.who !== 'me');
  const mine = line.who === 'me';
  const figure = mine ? undefined : CAST[line.who as keyof typeof CAST];
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced) { setShown(Infinity); return; }
    setShown(0);
    const start = performance.now();
    const id = window.setInterval(() => {
      const n = Math.floor((performance.now()-start)/1000*PACE);
      setShown(old => Math.max(old,n));
      if (n >= length) window.clearInterval(id);
    },33);
    return () => window.clearInterval(id);
  }, [at,length,reduced]);

  const next = () => {
    if (!whole) setShown(Infinity);
    else if (at+1 < lines.length) { setShown(0); setAt(at+1); }
    else done();
  };
  useEffect(() => { box.current?.focus({ preventScroll:true }); }, []);
  const keys = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || e.repeat) return;
    if (e.key === 'Escape') done();
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') next();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  return <section className="aw-talk" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Hội thoại" onClick={next} onKeyDown={keys}>
    <button className="aw-skip" onClick={e => { e.stopPropagation(); done(); }}>Bỏ qua<SkipForward/></button>
    <div className="aw-parley">
      <Bust line={other} faction={faction} active={!mine}/>
      <Bust line={{ who:'me', text:'' }} faction={faction} active={mine} mine/>
      <div className="aw-speech" key={at} data-side={figure?.side ?? faction} data-who={line.who} data-mine={mine || undefined}>
        <h3>{line.air && <Radio/>}{!figure && <Insignia rank={rank} size={26}/>}{figure ? line.air === 'stranger' ? 'Giọng nói lạ' : figure.name : rank.name}
          <small>{figure ? line.air === 'stranger' ? 'Trên đài' : figure.role : 'Bạn'}</small></h3>
        <p aria-label={line.text}><span aria-hidden="true">{line.text.slice(0,shown)}<i>{line.text.slice(shown)}</i></span></p>
        <div className="aw-beads" aria-hidden="true">{lines.map((_,i) => <u key={i} data-on={i <= at || undefined}/>)}</div>
        {whole && <ChevronDown className="aw-onward"/>}
      </div>
    </div>
  </section>;
}
