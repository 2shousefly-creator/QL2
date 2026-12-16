import { useLayoutEffect, useMemo, useRef } from 'react';
import type { BattleSnapshot, RegionId } from './model';
import { createActors } from './battleActors';
import { BattleVfx, layout } from './battleVfx';
import { sceneLayers } from './environment';

export interface BattleViewProps {
  snapshot:BattleSnapshot;
  region:RegionId;
  boss:boolean;
  reducedMotion:boolean;
  soundEnabled?:boolean;
  paused?:boolean;
}

const full={position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'} as const;

/** The parent owns the only combat clock. Rerender on simulation snapshots,
 * viewport changes or completed sprite loads; never tick a fight from Pixi. */
export function BattleView(props:BattleViewProps){
  const {region,boss}=props;
  const layers=useMemo(()=>sceneLayers(region,boss),[region,boss]);
  const root=useRef<HTMLDivElement>(null);
  const ground=useRef<HTMLCanvasElement>(null);
  const actors=useRef<HTMLDivElement>(null);
  const front=useRef<HTMLCanvasElement>(null);
  const distant=useRef<HTMLImageElement>(null);
  const foreground=useRef<HTMLImageElement>(null);
  const current=useRef(props);
  const draw=useRef<(()=>void)|null>(null);
  useLayoutEffect(()=>{
    const mount=root.current;
    const host=actors.current;
    const base=ground.current?.getContext('2d');
    const top=front.current?.getContext('2d');
    if(!mount||!host||!base||!top)return;
    const marks=new BattleVfx();
    let w=0,h=0,r=1,frame=0,disposed=false;
    function refresh(){
      if(!disposed&&!frame)frame=requestAnimationFrame(()=>{frame=0;if(!disposed)draw.current?.();});
    }
    const painter=createActors(host,refresh);
    draw.current=()=>{
      if(!w||!h)return;
      const {snapshot,reducedMotion,paused,soundEnabled,region}=current.current;
      const group=layout(snapshot,w,h,reducedMotion);
      marks.receive(snapshot,region,!!soundEnabled&&!paused,reducedMotion);
      const offset=reducedMotion?0:Math.sin(snapshot.elapsed*.24);
      if(distant.current)distant.current.style.transform='translateX('+(offset*2.5)+'px)';
      if(foreground.current)foreground.current.style.transform='translateX('+(-offset*4)+'px)';
      marks.ground(base,group,snapshot,region,w,h,reducedMotion);
      painter.paint(w,h,r,group);
      marks.front(top,group,snapshot,region,w,h,reducedMotion);
    };
    const fit=()=>{
      if(disposed)return;
      w=mount.clientWidth;h=mount.clientHeight;
      if(!w||!h)return;
      r=Math.max(1, Math.min(devicePixelRatio||1,2,1440/Math.max(w,h)));
      for(const ctx of [base,top]){
        ctx.canvas.width=Math.round(w*r);ctx.canvas.height=Math.round(h*r);
        ctx.setTransform(r,0,0,r,0,0);
      }
      refresh();
    };
    fit();
    const resize=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(fit);
    resize?.observe(mount);
    window.addEventListener('resize',fit);
    return ()=>{
      disposed=true;
      draw.current=null;
      resize?.disconnect();window.removeEventListener('resize',fit);
      painter.release();
      cancelAnimationFrame(frame);
    };
  },[]);
  useLayoutEffect(()=>{current.current=props;draw.current?.();});
  return <div ref={root} aria-hidden="true" style={{position:'relative',width:'100%',height:'100%',isolation:'isolate',overflow:'hidden',pointerEvents:'none',background:'#15283b'}}>
    <img ref={distant} src={layers[0]} alt="" style={{...full,maxWidth:'none',width:'104%',left:'-2%'}}/>
    <img src={layers[1]} alt="" style={full}/>
    <img ref={foreground} src={layers[2]} alt="" style={{...full,maxWidth:'none',width:'104%',left:'-2%'}}/>
    <canvas ref={ground} style={full}/>
    <div ref={actors} style={full}/>
    <canvas ref={front} style={full}/>
  </div>;
}
export default BattleView;
