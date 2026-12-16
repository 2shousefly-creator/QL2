import type { Actor } from './battleActors';
import type { BattleEvent, BattleSnapshot, CombatUnit, Effect, RegionId } from './model';
import { soundForEvent, soundForWarning } from './sound';

type Ctx=CanvasRenderingContext2D;
const tau=Math.PI*2;
const warningPalette={gate:'#ffd586',forest:'#dbff8d',harbor:'#a3f4ff',ash:'#ff9868'};
const hue:Record<Effect,string>={
  guard:'#9beaff', protect:'#7cbcff',resist:'#79ffd4',share:'#f7b175',interrupt:'#fff098',
  break:'#feb36a',slash:'#fff0ba',mark:'#ff98a4',pull:'#9ceeff',volley:'#d6f788',
  chain:'#c59bff',snipe:'#cdf8ff',burn:'#ff9959',cleanse:'#8ef8eb',heal:'#82ffaf',haste:'#ffe396',rescue:'#ffa4fa',
};
const isBoss=(unit:CombatUnit)=>unit.id.endsWith('-boss');
const clamp=(x:number)=>Math.max(0,Math.min(x,1));

/** Heroes face up from two ranks. 0–1 are front slots. During boss encounters
 * the centre is reserved for the boss, flanked by its optional objectives. */
export function layout(snapshot:BattleSnapshot,w:number,h:number,reduced:boolean):Actor[]{
  const boss=snapshot.units.some(u=>u.side==='enemy'&&isBoss(u));
  const foes=snapshot.units.filter(u=>u.side==='enemy').length;
  return snapshot.units.map(unit=>{
    const {slot,pose,side}=unit;
    const hero=side==='hero';
    const main=isBoss(unit);
    let x:number, y:number, size:number;
    if(hero){
      x=w*(slot<2 ? (slot===0?.33:.67) : (slot===2?.215:.785));
      y=h*(slot<2?.675:.922);
      size=Math.min(w*.345,h*.245);
    }else if(main){
      x=w*.50;y=h*.465;size=Math.min(w*.48,h*.358);
    }else if(boss){
      x=w*(slot%2===1?.155:.845);y=h*.412;
      size=Math.min(w*.247,h*.20);
    }else{
      // Keep the back rank separate from the front one's health bars.
      x=w*(foes===1?.5 : slot<2 ? (slot===0?.335:.665) : foes===3?.5 : foes===4?(slot===2?.209:.791):[.17,.5,.83][slot-2]??.5);
      y=h*(slot<2?.454:.237);size=Math.min(w*.287,h*.20)*(unit.id.endsWith('-elite')?1.12:1);
    }
    const pulse=reduced?0:Math.sin(snapshot.elapsed*3+slot*1.2);
    const moving=!reduced&&unit.alive;
    const charge=unit.statuses.includes('Vận sức');
    const dx=moving?(pose==='hurt'?-2.5:pose==='attack'?(x<w*.5?4:-4):0):0;
    const dy=moving?(pose==='attack'?(hero?-1:1)*size*.076:pose==='cast'?-size*(charge?.025:.053):0):0;
    const tilt=moving?(pose==='hurt'?-.057:pose==='attack'?.042:charge?-.03:0):0;
    const stretch=unit.alive?1+pulse*.014+(moving&&charge?.055:0):1;
    return {unit,x,y,size,dx,dy,tilt,stretch,opacity:unit.alive?1:.38};
  }).sort((a,b)=>a.y-b.y);
}
function ellipse(c:Ctx,rx:number,ry:number,outline:string,weight=1.6,fill?:string){
  c.beginPath();c.ellipse(0,0,rx,ry,0,0,tau);
  if(fill){c.fillStyle=fill;c.fill();}
  if(weight){c.lineWidth=weight;c.strokeStyle=outline;c.stroke();}
}
function trace(c:Ctx,points:number[],color:string,width=2,fill=false){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(fill){c.closePath();c.fillStyle=color;c.fill();}
  else{c.strokeStyle=color;c.lineWidth=width;c.stroke();}
}
function label(c:Ctx,text:string,x:number,y:number,color:string,size=11){
  c.font='800 '+size+'px system-ui,sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.strokeStyle='#0a1321';c.lineWidth=3.4;c.strokeText(text,x,y);
  c.fillStyle=color;c.fillText(text,x,y);
}
function glyph(c:Ctx,key:Effect,color:string,t:number) {
  // All drawings are local 56px marks, independent of actor size.
  const r=11+t*13;
  c.lineCap='round'; c.lineJoin='round';
  switch (key) {
    case 'guard':case 'protect':case 'resist':case 'share':{
      const wings=key==='resist'||key==='share';
      trace(c,[0,-r,r*.8,-r*.7,r*.64,r*.35,0,r,-r*.64,r*.35,-r*.8,-r*.7,0,-r],color,2.5);
      if(wings){
        trace(c,[-r*.7,-3,-r*1.6,-10,-r*1.12,3,-r*.7,6],color,2);
        trace(c,[r*.7,-3,r*1.6,-10,r*1.12,3,r*.7,6],color,2);
      }
      if(key==='guard'||key==='resist')trace(c,[0,-r*.5,0,r*.53],color,2.5);
      else ellipse(c,r*.28,r*.28,color,2);
      break;
    }
    case 'interrupt':case 'break':
      c.rotate(t*.3);
      for(let i=0;i<6;i++){
        c.rotate(tau/6);trace(c,[0,-r,4,-5,0,-9,-4,-6],color,1,true);
      }
      if(key==='break')trace(c,[6,-19,-4,-1,1,-1,-6,18],'#fff5dc',2);
      break;
    case 'slash':{
      c.rotate(-.8);
      c.beginPath();c.moveTo(-r*1.6,0);c.quadraticCurveTo(0,-22,r*1.6,0);c.quadraticCurveTo(-2,-7,-r*1.6,0);c.fillStyle=color;c.fill();break;
    }
    case 'mark': case 'snipe':
      ellipse(c,r*.7,r*.7,color,2);
      for(let i=0;i<4;i++){c.rotate(Math.PI/2);trace(c,[0,-r*1.18,0,-r*.4],color,2);}
      if(key==='snipe'){c.rotate(.72);trace(c,[0,-r*1.7,0,r*1.7],'#ffffff',2);}
      break;
    case 'pull':
      c.rotate(-.43);
      for(let i=-2;i<=2;i++){c.save();c.translate(0,i*r*.68);ellipse(c,i%2===0?4:2,7,color,1.8);c.restore();}
      break;
    case 'volley':
      c.rotate(.6);
      for(let i=-1;i<=1;i++){const x=i*11;trace(c,[x,-r,x,r*.35],color,2);trace(c,[x-4,4,x,16,x+4,4],color,1,true);}
      break;
    case 'chain':
      trace(c,[-8,-r*1.5,6,-8,-4,1,10,-3,-6,r*1.65,0,3,-13,10],color,2,true);break;
    case 'burn':
      for(let n=-1;n<=1;n++){
        c.save();c.translate(n*10,Math.abs(n)*6);
        trace(c,[-6,5,4,-r*1.5,2,-6,6,0,3,10,-4,9],color,2,true);c.restore();
      }break;
    case 'heal':case 'cleanse':case 'rescue':{
      trace(c,[-r*.54,0,r*.54,0],color,5);trace(c,[0,-r*.54,0,r*.54],color,5);
      if(key==='cleanse')ellipse(c,r,r,color,1.5);
      if(key==='rescue'){
        for(let i=0;i<6;i++){c.rotate(tau/6);trace(c,[0,-r,-3,-r*1.42,3,-r*1.42],color,1,true);}
      }break;
    }
    case 'haste':
      for(let i=0;i<3;i++)trace(c,[-13,i*9-5,0,i*9-15,13,i*9-5],color,2.6);
      break;
  }
}
function criticalStatus(u:CombatUnit){
  const important=['Hoa độc','Dây neo','Trụ lửa','Viện binh','Choáng','Bị lộ','Khiên lửa','Phẫn nộ','Độc','Phá giáp','Kháng khống chế'];
  return important.find(s=>u.statuses.includes(s))??u.statuses[0];
}
function warningMark(c:Ctx,region:RegionId,r:number,t:number) {
  c.save();c.strokeStyle=warningPalette[region];c.lineWidth=2;
  const color=warningPalette[region];
  if(region==='gate') {
    trace(c,[-r,-6,-r*.45,-r*.5,0,0,r*.45,-r*.5,r,-6],color,2.3);
  }else if(region==='forest'){
    for(let n=0;n<6;n++){c.rotate(tau/6);trace(c,[0,-9,-4,-r,0,-r*1.3,4,-r],color,1,true);}
  }else if(region==='harbor'){
    trace(c,[0,-r,0,r,-r,-1],color,2);
    trace(c,[0,r,r,-1],color,2);
    trace(c,[-r*.65,-r*.5,r*.65,-r*.5],color,2);
  }else{
    trace(c,[0,r,-r,0,-r*.5,-r*.83,-3,-r*.36,0,-r*1.25,r*.32,-r*.23,r*.6,-r*.7,r,0,0,r],color,2.4);
  }
  c.beginPath();c.arc(0,0,r*1.48,-Math.PI/2,t*tau-Math.PI/2);c.stroke();
  c.restore();
}

interface Particle { event:BattleEvent; at:number; delay:number }
export class BattleVfx {
  private last=0;
  private clock=-1;
  private queue:Particle[]=[];
  private warning='';
  private progress=0;
  receive(snapshot:BattleSnapshot,region:RegionId,sound:boolean,reduced:boolean) {
    if(snapshot.elapsed<this.clock){this.last=0;this.queue=[];this.warning='';}
    const tell=snapshot.telegraph;
    if(tell&&(this.warning!==tell.title||tell.progress<this.progress)&&sound)soundForWarning(region);
    this.warning=tell?.title??'';
    this.progress=tell?.progress??0;
    this.clock=snapshot.elapsed;
    this.queue=this.queue.filter(p=>this.clock-p.at<.76+p.delay);
    for(const event of snapshot.events){
      if(event.id<=this.last)continue;
      this.last=event.id;
      if(sound)soundForEvent(event);
      if(event.kind==='wave'||(!event.amount&&!event.text&&!event.effect))continue;
      // Aggregate repeated small contacts on the same opponent. The queue is bounded
      // independently of telegraphs, which always render as the top-most layer.
      const prev=this.queue.find(p=>p.event.kind===event.kind&&p.event.target===event.target&&this.clock-p.at<.11);
      if(prev&&typeof event.amount==='number'){
        prev.event={...prev.event,amount:(prev.event.amount??0)+event.amount};continue;
      }
      const delay=this.queue.some(p=>p.event.target===event.target&&this.clock-p.at<.09)?.07:0;
      this.queue.push({event,at:this.clock,delay});
    }
    const budget=reduced?10:24;
    if(this.queue.length>budget)this.queue.splice(0,this.queue.length-budget);
  }
  ground(c:Ctx,actors:Actor[],snapshot:BattleSnapshot,region:RegionId,w:number,h:number,reduced:boolean){
    const time=snapshot.elapsed;
    c.clearRect(0,0,w,h);
    if(!reduced){
      const col=warningPalette[region];
      for(let i=0;i<18;i++){
        const speed=3+(i%5)*1.6;
        const x=(i*107+Math.sin(time*.6+i)*8)%w;
        const y=h-((i*151+time*speed)%h);
        c.save();c.translate(x,y);c.globalAlpha=.14+.25*Math.abs(Math.sin(i+time));ellipse(c,1.6,region==='ash'?3.4:1.6,col,0,col);c.restore();
      }
    }
    for(const a of actors){
      c.save();c.translate(a.x,a.y);
      const r=a.size*.3;
      ellipse(c,r,r*.26,'transparent',0,'#090f22a6');
      const tell=snapshot.telegraph;
      if(tell&&a.unit.alive&&((tell.targetSlots.includes(a.unit.slot)&&tell.side===a.unit.side)||a.unit.statuses.includes('Dây neo'))){
        const color=a.unit.side==='hero'?'#ff825f':'#fef2a6';
        ellipse(c,r*1.4,r*.52,color,2,color+'27');
        ellipse(c,r*(1.36-.75*tell.progress),r*(.5-.28*tell.progress),color,1.75);
        trace(c,[-6,0,0,6,6,0],color,2);
      }else if(a.unit.alive&&a.unit.side==='hero'&&a.unit.energy>=100)ellipse(c,r,r*.29,'#9ee8ff',1.5);
      if(a.unit.statuses.includes('Vận sức'))ellipse(c,r*1.2,r*.38,warningPalette[region],2.3);
      c.restore();
    }
  }
  front(c:Ctx,actors:Actor[],snapshot:BattleSnapshot,region:RegionId,w:number,h:number,reduced:boolean){
    c.clearRect(0,0,w,h);
    const marks=new Map<string,number>();
    const font=Math.max(10,Math.min(14,w*.031));
    for(const {event:e,at,delay} of this.queue){
      const a=actors.find(a=>a.unit.uid===e.target);
      const t=(snapshot.elapsed-at-delay)/.76;
      if(!a||t<0||t>1)continue;
      const effect=e.effect;
      const color=effect?hue[effect]:e.kind==='heal'?'#89f7af':e.kind==='damage'?(a.unit.side==='hero'?'#ff9881':'#ffeaac'):'#efeacf';
      const lane=marks.get(e.target)??0;
      if(lane>=3)continue;
      marks.set(e.target,lane+1);
      c.save();c.translate(a.x,a.y-a.size*.55);
      c.globalAlpha=clamp((1-t)*3);
      if(effect&&t<.69&&!reduced){
        c.save();c.globalAlpha=.88-t*.8;const k=Math.min(1.6,a.size/92);c.scale(k,k);
        glyph(c,effect,color,t);
        c.restore();
      }
      if(!effect&&!reduced&&t<.32&&e.kind==='damage'){
        c.save();c.globalAlpha=.7-t*1.5;
        if(e.id%2===0)c.rotate(.9);
        glyph(c,'slash',color,t);
        c.restore();
      }
      if(!effect&&e.text==='Nhiễm độc'){
        c.save();c.globalAlpha=.8-t*.64;
        for(let i=0;i<3;i++){c.translate((i-1)*13,-5);ellipse(c,4,4,'#d1ff7b',1.5,'#639c4d');}
        c.restore();
      }
      const word=e.amount?(e.kind==='heal'?'+':e.kind==='shield'?'◆ ':'')+Math.round(e.amount):e.text;
      if(word && word!==snapshot.telegraph?.title){
        const y=-a.size*.24-(reduced?1:t*20)+lane*(font+2);
        const x=Math.min(w-a.x-49,Math.max(-a.x+49,(e.id%3-1)*8));
        label(c,word,x,Math.max(12-a.y+a.size*.55,y),color,e.kind==='cast'?font:font+1);
      }
      c.restore();
    }
    for(const a of actors){
      const u=a.unit;
      if(!u.alive)continue;
      const r=a.size*.32;
      c.save();c.translate(a.x,a.y);
      if(u.shield>0){
        c.save();c.translate(0,-a.size*.42);
        ellipse(c,a.size*.404,a.size*.45,'#aae9fc',1.45,'#86dbff18');c.restore();
      }
      const span=Math.max(31,Math.min(88,a.size*.65));
      const barY=5;
      c.fillStyle='#10162a';c.fillRect(-span/2-1,barY-1,span+2,7);
      c.fillStyle=u.side==='hero'?'#7ce9b7':isBoss(u)?'#f8b54e':'#ff877c';
      c.fillRect(-span/2,barY,span*clamp(u.hp/u.maxHp),4);
      if(u.shield>0){c.fillStyle='#bdefff';c.fillRect(-span/2,barY-2,span*clamp(u.shield/u.maxHp),2);}
      const status=criticalStatus(u);
      if(status&&status!=='Vận sức'){
        label(c,status,0,Math.min(h-a.y-8,barY+13),status==='Bị lộ'?'#ffe176':status==='Độc'?'#e5fa80':'#ffffff',font-1);
      }
      const tell=snapshot.telegraph;
      if(tell&&u.statuses.includes('Vận sức')){
        c.save();c.translate(a.size*.31,-a.size*.59);
        ellipse(c,16,16,'#112133',1.25,'#12203add');
        warningMark(c,region,10,tell.progress);
        c.restore();
      }
      if(tell&&((tell.side===u.side&&tell.targetSlots.includes(u.slot))||u.statuses.includes('Dây neo'))){
        c.save();c.translate(-r,-a.size*.56);
        if(u.side==='hero'){
          trace(c,[0,-13,12,9,-12,9],'#ff8955',1,true);
          c.font='900 13px system-ui';c.fillStyle='#1f1a27';c.textAlign='center';c.fillText('!',0,6);
        }else glyph(c,'mark','#fff09a',.07);
        c.restore();
      }
      c.restore();
    }
  }
}
