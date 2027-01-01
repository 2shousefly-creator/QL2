import * as T from 'three';
import { X, Z } from './arsenal';
import { ARRIVAL, SPREAD } from './gale';
import { SOLID, type Card, type Nature } from './nature';
import { paintCanvas } from './mesh';

// The wind and the blast of a superweapon bend whatever grows. A plant is held
// by its root: nothing moves there, the stem only gives a little and the tips go
// the furthest. What the ground knows of its shade goes along, so both of them
// ask here.

// The survey lies over the ground like this, with its margin all round.
const WIDE = ((X+24)*2).toFixed(1), DEEP = ((Z+20)*2).toFixed(1);
export const overGuide = (x: string, z: string) => `vec2(${x}/${WIDE}+.5,.5-${z}/${DEEP})`;

// How many shock waves are remembered, and how long one is felt.
export const GUSTS = 3, SWAYS = 13;
// How far the top of a plant gives way to a wind of one.
export const limber = (tall: number) => .017+tall*.013;
// The steepest of them all, and how far its shade can lie from its root.
const LIMBER = .2, AWAY = 24, BOW = 1.25;
// How much of that is left, by the distance from the root as a share of the
// whole plant: a pole that is held at one end. All it takes is the square.
const yields = (q: number) => Math.min(BOW,q*(.55+.45*q));
export const YIELDING = `float q=dot(arm,arm), give=min(${BOW},q*(.55+.45*q));`;

// The wind at a root, in world units at the top of a plant. Whoever reads the
// painted shade asks `unswayed` where it was painted before the wind moved it.
export const BREEZE = `
  #ifndef BREEZE
  #define BREEZE
  #ifndef SKYCLOCK
  #define SKYCLOCK
  uniform float skyClock;
  #endif
  // The shock waves that shake everything: middle, radius of the blast, start.
  uniform vec4 gusts[${GUSTS}];
  uniform float blastClock, stirred;
  uniform sampler2D swayMap;
  ${ARRIVAL}
  // As good as a sine for leaves, and nearly free.
  vec4 swings(vec4 t){ t=fract(t*.15915)*2.-1.; return t*(abs(t)-1.)*4.; }
  vec2 windAt(vec2 root, float limber){
    // Small things tremble, tall ones swing slowly.
    float own=root.x*.55+root.y*.4, beat=skyClock*mix(5.4,2.2,smoothstep(.02,.085,limber));
    // The wind comes in waves that cross the land. Everything leans with them
    // and swings back.
    float front=dot(root,vec2(.082,.031))-skyClock*.95;
    vec4 a=swings(vec4(front,front*2.3+root.y*.05,beat*.43+own,beat+own*2.)), b=swings(vec4(beat+own,beat*.71+own*1.3,0.,0.));
    float puff=max(0.,.5+.5*a.x+.28*a.y); puff*=puff*puff;
    vec2 way=vec2(.8*a.z+.4*a.w+puff*(4.2+1.7*b.x),(.35+.5*puff)*b.y);
    // A shock wave bends whatever still stands away from it, the harder the
    // closer it is. It whips back and swings until it is at rest.
    if(stirred>0.) for(int i=0;i<${GUSTS};i++) {
      vec4 g=gusts[i];
      vec2 o=root-g.xy;
      float r=length(o)/g.z, s=blastClock-g.w;
      if(s<0. || s>${SWAYS}. || r>${SPREAD.toFixed(1)}) continue;
      s-=arrival(r);
      if(s<0.) continue;
      float swing=(1.-exp(-s*15.))*(1.1*exp(-s*1.7)+.75*exp(-s*.62)*sin(s*(6.5+3.*fract(root.x*.317+root.y*.13))));
      way+=o/(r*g.z+.01)*swing*mix(30.,4.,smoothstep(.6,${SPREAD.toFixed(1)},r))*mix(1.,.55,smoothstep(.075,.095,limber));
    }
    way*=limber;
    // Nothing bends further than it could without breaking.
    float far=length(way), most=(limber-.017)*36.+.06;
    return way*(most/(most+max(0.,far-most*.4)))*step(.001,far);
  }
  vec2 unswayed(vec2 p){
    vec4 bough=texture2D(swayMap,${overGuide('p.x','p.y')});
    if(bough.r<.006) return p;
    return p-windAt(p-(bough.gb-.5)*${AWAY.toFixed(1)},bough.a*${LIMBER})*bough.r*${BOW};
  }
  #endif`;

// For every spot of the ground that lies in the shade of a plant: how much of
// the swaying of its top is felt there, where the root is and how limber it is.
// Shade of plants that are gone by now leaves nothing wrong behind, for without
// any shade there is nothing to move.
// It fades out a few steps beyond that shade. Were it cut off at the edge, the
// edge itself would be torn.
const DOTS = 2, FINE = 4, FULL = 3, EDGE = 9;
export function boughs(nature: Nature, cards: readonly Card[], halfW: number, halfH: number) {
  const wide = Math.round(halfW*2*DOTS), deep = Math.round(halfH*2*DOTS), out = new Uint8Array(wide*deep*4);
  for (let i=0;i<out.length;i+=4) out[i+1] = out[i+2] = 128;
  const {sprites} = nature.atlas, sheet = nature.shade, masks = new Map<string, { n: number; lit: Float32Array }>();
  const maskOf = (sprite: Card['sprite']) => {
    let mask = masks.get(sprite);
    if (mask) return mask;
    const [,,,,,,,,,u,v,side,half] = sprites[sprite], n = Math.round(half*2*FINE)+EDGE*2, pen = paintCanvas(n,n,true);
    pen.drawImage(sheet,u,v,side,side,EDGE,EDGE,n-EDGE*2,n-EDGE*2);
    const {data} = pen.getImageData(0,0,n,n), lit = new Float32Array(n*n);
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) if (data[(y*n+x)*4] > 46)
      for (let b=Math.max(0,y-EDGE);b<=Math.min(n-1,y+EDGE);b++) for (let a=Math.max(0,x-EDGE);a<=Math.min(n-1,x+EDGE);a++)
        lit[b*n+a] = Math.max(lit[b*n+a],Math.min(1,(EDGE-Math.hypot(a-x,b-y))/(EDGE-FULL)));
    pen.canvas.width = 0;
    masks.set(sprite,mask = { n, lit });
    return mask;
  };
  for (const card of cards) {
    const [,,,,left,bottom,width,height,tall,,,,half] = sprites[card.sprite], s = card.size, high = tall*s;
    if (card.kind === SOLID || high < .7) continue;
    const {n,lit} = maskOf(card.sprite), span = (half+EDGE/FINE)*s, give = limber(high);
    // The shade of the top lies this far from the root.
    const reach = Math.max(high*1.5,Math.max(bottom+height,-left,left+width)*s);
    const cx = (card.x+halfW)*DOTS, cy = (card.z+halfH)*DOTS, r = span*DOTS;
    for (let y=Math.max(0,Math.ceil(cy-r));y<Math.min(deep,cy+r);y++) for (let x=Math.max(0,Math.ceil(cx-r));x<Math.min(wide,cx+r);x++) {
      const dx = (x+.5-cx)/DOTS, dz = (y+.5-cy)/DOTS, a = Math.floor((dx/span+1)*n/2), b = Math.floor((dz/span+1)*n/2);
      if (a < 0 || b < 0 || a >= n || b >= n || !lit[b*n+a]) continue;
      const share = yields((dx*dx+dz*dz)/(reach*reach))/BOW*lit[b*n+a], k = ((deep-1-y)*wide+x)*4;
      if (share*give <= out[k]*out[k+3]/65025*LIMBER) continue;
      out[k] = share*255; out[k+1] = 127.5+dx/AWAY*255; out[k+2] = 127.5+dz/AWAY*255; out[k+3] = Math.min(255,give/LIMBER*255);
    }
  }
  const map = new T.DataTexture(out,wide,deep);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
