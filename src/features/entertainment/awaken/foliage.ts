import * as T from 'three';
import { X, Z, type Point } from './arsenal';
import { ARRIVAL, SPREAD } from './gale';
import { glsl, type Rgb } from './biomes';
import { SOLID, TALL, atlasRect, type Card, type Nature } from './nature';
import { fogFragment, fogVertex, type Shared } from './terrain';
import { COS, SIN } from './view';

// Every plant and rock is one card of a single mesh, stored far to near so
// that soft leaf edges blend correctly. The foot of a card lies on the
// ground in front of its root and the top leans back over it, which sorts
// it against vehicles and aircraft just like the solid object would.
const LOW_FLIGHT = 3;
// How many craters can cut through a rock, and the size of a square of the
// index that finds the cards near a point.
const CUTS = 24, SQUARE = 4, WIDE = 200, GUSTS = 3;
const NEVER = 1e9, PAST = -1e9;
const square = (x: number, z: number) => Math.floor(z/SQUARE+WIDE/2)*WIDE+Math.floor(x/SQUARE+WIDE/2);

const PRESSED = 3;
export class Foliage {
  readonly mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly mood: T.BufferAttribute;
  // When a card fell, when it comes or came back, which way it topples (0 is
  // just out of the way) and the crater that has cut a piece off it.
  private readonly life: T.BufferAttribute;
  private readonly index = new Map<number, number[]>();
  private readonly cuts = Array.from({length:CUTS},() => new T.Vector3());
  private cut = 0;
  // The shock waves that shake everything: middle, radius of the blast, start.
  private readonly gusts = Array.from({length:GUSTS},() => new T.Vector4(0,0,1,NEVER));
  private gust = 0;
  // How far up the map the top of the highest one reaches from its root.
  private tallest = 0;

  constructor(readonly cards: Card[], nature: Nature, shared: Shared, gaps: T.Texture, relief: (x: number, z: number) => number, glow: Rgb) {
    const n = cards.length;
    const position = new Float32Array(n*12), uv = new Float32Array(n*8), root = new Float32Array(n*12), mood = new Float32Array(n*12), life = new Float32Array(n*16);
    const index = new Uint32Array(n*6);
    cards.forEach((card,i) => {
      const [,,,,left,bottom,width,height,tall] = nature.atlas.sprites[card.sprite], s = card.size;
      const [u0,v0,u1,v1] = atlasRect(nature.atlas,card.sprite);
      const base = relief(card.x,card.z), top = Math.min(tall*s*.95,LOW_FLIGHT), low = Math.min(0,bottom*s), high = (bottom+height)*s;
      this.tallest = Math.max(this.tallest,(high+base)/SIN+2);
      for (let k=0;k<4;k++) {
        const right = k%2, up = k > 1 ? 1 : 0, y = up ? top : .035;
        position.set([card.x+(left+right*width)*s, y+base, card.z-((up ? high : low)-y*COS)/SIN],(i*4+k)*3);
        uv.set([right ? u1 : u0, up ? v0 : v1],(i*4+k)*2);
        root.set([card.x,card.z,base],(i*4+k)*3);
        mood.set([card.tint,card.kind,up && card.kind !== SOLID ? .017+tall*s*.013 : 0],(i*4+k)*3);
        life.set([card.rest ? -9 : NEVER,PAST,0,-1],(i*4+k)*4);
      }
      index.set([0,1,2,1,3,2].map(k => k+i*4),i*6);
      const key = square(card.x,card.z), list = this.index.get(key);
      if (list) list.push(i); else this.index.set(key,[i]);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(position,3));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    geo.setAttribute('root',new T.BufferAttribute(root,3));
    geo.setAttribute('mood',this.mood = new T.BufferAttribute(mood,3));
    geo.setAttribute('life',this.life = new T.BufferAttribute(life,4));
    geo.setIndex(new T.BufferAttribute(index,1));
    // Colour multiplied by coverage keeps every mip level free of halos.
    const atlas = new T.Texture(nature.plants);
    atlas.anisotropy = 4;
    atlas.colorSpace = T.NoColorSpace;
    atlas.premultiplyAlpha = true;
    atlas.flipY = false;
    atlas.needsUpdate = true;
    const mat = new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.CustomBlending,
      blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms: { ...shared, plants:{value:atlas}, gaps:{value:gaps}, clock:{value:0}, now:{value:0}, cuts:{value:this.cuts}, gusts:{value:this.gusts} },
      vertexShader: fogVertex + `
        attribute vec3 root;
        attribute vec3 mood;
        attribute vec4 life;
        uniform float now;
        uniform sampler2D gaps;
        uniform float clock;
        uniform vec3 cuts[${CUTS}];
        uniform vec4 gusts[${GUSTS}];
        ${ARRIVAL}
        varying vec2 at;
        varying vec2 look;
        varying vec2 spot;
        varying vec3 crater;
        varying vec3 ray;
        uniform mat4 sunWay;
        float peopled(vec2 p){ return texture2D(gaps,(p+vec2(${X}.,${Z}.))/vec2(${2*X}.,${2*Z}.)).r; }
        void main(){
          // Measured from its root. The third number is the height on screen.
          vec3 foot=vec3(root.x,root.z+.035,root.y), d=position-foot;
          float up=d.y*${COS.toFixed(5)}-d.z*${SIN.toFixed(5)};
          spot=vec2(position.x,root.y-up*.62);
          crater=life.w<0. ? vec3(0.,0.,-1.) : cuts[int(life.w+.5)];
          d.x+=mood.z*(sin(clock*1.15+root.x*.37+root.y*.21)+.5*sin(clock*2.7+root.x*1.9));
          // The wind comes in waves that cross the land. Everything leans with
          // them and swings back, light things further than heavy ones.
          float front=dot(root.xy,vec2(.082,.031))-clock*.95, puff=pow(max(0.,.5+.5*sin(front)+.28*sin(front*2.3+root.y*.05)),3.);
          d.x+=mood.z*puff*(5.5+1.6*sin(clock*5.+root.x*2.1+root.y));
          // A shock wave bends whatever still stands away from it, the harder
          // the closer it is. It whips back and swings until it is at rest.
          for(int i=0;i<${GUSTS};i++) {
            vec4 g=gusts[i];
            vec2 o=root.xy-g.xy;
            float r=length(o)/g.z, s=now-g.w;
            if(s<0. || s>13. || r>${SPREAD.toFixed(1)}) continue;
            s-=arrival(r);
            if(s<0.) continue;
            float beat=6.5+3.*fract(root.x*3.17+root.y*1.3);
            float swing=(1.-exp(-s*15.))*(1.1*exp(-s*1.7)+.75*exp(-s*.62)*sin(s*beat));
            d.xz+=o/(r*g.z+.01)*mood.z*swing*mix(30.,4.,smoothstep(.6,${SPREAD.toFixed(1)},r))*(mood.y>2.5 ? .55 : 1.);
          }
          float crowd=peopled(root.xy);
          // Crowns open over troops. Undergrowth only gives way to buildings.
          float open=mood.y<.5 ? crowd : mood.y<1.5 ? max(0.,crowd*4.-3.) : 0.;
          // An ancient crown reaches far behind its foot and out to both sides.
          if(mood.y>2.5) {
            open=max(crowd,max(max(peopled(root.xy+vec2(0.,-1.9)),peopled(root.xy+vec2(-1.7,-1.5))),max(peopled(root.xy+vec2(1.7,-1.5)),
              max(peopled(root.xy+vec2(0.,-3.8)),max(peopled(root.xy+vec2(-1.8,-3.4)),peopled(root.xy+vec2(1.8,-3.4))))))*.92);
          }
          bool back=life.y>life.x && now>=life.y;
          float gone=back ? 0. : max(0.,now-life.x), left=1., press=0.;
          if(life.z>2.5) press=back ? 1.-smoothstep(0.,1.,(now-life.y)/6.) : min(1.,gone*5.);
          else if(gone>0.) {
            if(abs(life.z)>1.5) {
              // Broken rock sinks into its own dust.
              float t=min(1.,gone*2.4);
              float h=up*(1.-t*.8);
              d.y*=1.-t; d.z=-(h-d.y*${COS.toFixed(5)})/${SIN.toFixed(5)};
              left=1.-smoothstep(.3,1.,t);
            } else if(abs(life.z)>.2) {
              // A tree goes over slowly at first, crashes and lies there for
              // a few seconds.
              float t=min(1.,gone/(mood.y>2.5 ? 1.9 : 1.25)), land=t*t*t, a=life.z*1.46*(land-.045*sin(clamp((gone-1.25)*7.,0.,3.14))*step(1.,t));
              float c=cos(a), s=sin(a);
              vec2 q=vec2(d.x*c+up*s,up*c-d.x*s);
              float y=d.y*mix(1.,.2,land);
              d=vec3(q.x,y,-(q.y-y*${COS.toFixed(5)})/${SIN.toFixed(5)});
              left=1.-smoothstep(4.5,7.,gone);
            } else {
              // One that gives way to a foundation topples to its side.
              float fall=min(gone*1.7,1.);
              if(mood.z>0.) d.x+=fall*fall*(mood.z-.017)*56.*(fract(root.x*7.3)<.5 ? -1. : 1.);
              left=1.-smoothstep(.5,1.,fall);
            }
          }
          if(press>0.) {
            // Wheels have gone over it: flat and spread out, but still there.
            d.yz*=1.-.54*press;
            d.x=d.x*(1.+.2*press)+up*press*(fract(root.x*7.3)-.5)*.7;
          } else if(back) d*=mix(.04,1.,smoothstep(0.,1.,(now-life.y)/(mood.y>2.5 ? 9. : 6.)));
          look=vec2(mood.x*(1.-.2*press),(1.-open)*left);
          at=uv;
          vec3 p=foot+d;
          // Where this leaf really is in the light of the sun. Cards lean back
          // towards the camera, a tree does not.
          ray=(sunWay*vec4(p.x,root.z+max(0.,up)*.8,root.y-max(0.,up)*.25,1.)).xyz;
          mapXZ=vec2(p.x,mix(root.y,p.z,.4));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          if(left<=0.) gl_Position=vec4(2.,2.,2.,1.);
        }`,
      fragmentShader: fogFragment + `
        uniform sampler2D plants, noise;
        varying vec2 at;
        varying vec2 look;
        varying vec2 spot;
        varying vec3 crater;
        varying vec3 ray;
        uniform highp sampler2DShadow sunMap;
        void main(){
          vec4 leaf=texture2D(plants,at);
          if(leaf.a<.012) discard;
          float shade=abs(look.x);
          // A crater has torn away the part of the rock inside it.
          if(crater.z>0.) {
            float d=length(spot-crater.xy)-crater.z+(texture2D(noise,spot/5.3).g-.5)*2.6+(texture2D(noise,spot/1.3).b-.5)*.8;
            if(d<0.) discard;
            shade*=mix(.28,1.,smoothstep(0.,1.7,d));
          }
          vec3 c=pow(leaf.rgb/leaf.a,vec3(2.2))*shade;
          c.r*=1.+(shade-1.)*.5;
          // Leaves in the sun light up, those below keep to the dark.
          c*=mix(vec3(.72,.76,.86),${glsl(glow)}*1.12,smoothstep(.012,.13,dot(c,vec3(.3,.55,.15))));
          // The shadow of an aircraft or a tower runs over the crowns as well.
          if(ray.x>0. && ray.x<1. && ray.y>0. && ray.y<1. && ray.z<1.) c*=mix(gloam*1.25,vec3(1.),texture(sunMap,vec3(ray.xy,ray.z-.004)));
          // Burnt to charcoal by a superweapon.
          if(look.x<0.) c=dot(c,vec3(.3,.5,.2))*vec3(.27,.21,.18);
          gl_FragColor=vec4(veil(c),1.);
          #include <colorspace_fragment>
          gl_FragColor=vec4(gl_FragColor.rgb,1.)*leaf.a*look.y;
        }`,
    });
    this.mesh = new T.Mesh(geo,mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
  }

  // They stand in painter's order, from the far border to the near one, so
  // those in the picture are all in one row. Only that part is drawn.
  show(far: number, close: number) {
    const {cards,tallest} = this;
    const find = (z: number) => {
      let low = 0, high = cards.length;
      while (low < high) { const mid = (low+high) >> 1; if (cards[mid].z < z) low = mid+1; else high = mid; }
      return low;
    };
    const from = find(far-2), to = find(close+tallest);
    this.mesh.geometry.setDrawRange(from*6,(to-from)*6);
  }

  blow({x,z}: Point, radius: number, time: number) { this.gusts[this.gust++%GUSTS].set(x,z,radius,time); }

  // Everything rooted within reach of a point.
  near(x: number, z: number, reach: number) {
    const list: number[] = [];
    for (let v=Math.floor((z-reach)/SQUARE);v<=Math.floor((z+reach)/SQUARE);v++) for (let u=Math.floor((x-reach)/SQUARE);u<=Math.floor((x+reach)/SQUARE);u++)
      for (const i of this.index.get(square((u+.5)*SQUARE,(v+.5)*SQUARE)) ?? [])
        if ((this.cards[i].x-x)**2+(this.cards[i].z-z)**2 <= reach*reach) list.push(i);
    return list;
  }

  // Only the cards that changed go to the graphics card.
  private set(i: number, attr: T.BufferAttribute, k: number, value: number) {
    const {array,itemSize} = attr;
    for (let j=0;j<4;j++) array[(i*4+j)*itemSize+k] = value;
    if (attr.updateRanges.length < 80) attr.addUpdateRange(i*4*itemSize,4*itemSize);
    else { attr.clearUpdateRanges(); attr.addUpdateRange(0,array.length); }
    attr.needsUpdate = true;
  }
  private get(i: number, k: number) { return this.life.array[i*16+k]; }

  // What has only been pressed flat still counts.
  stands(i: number, time: number) { return this.get(i,0) > time || this.get(i,2) === PRESSED || this.get(i,1) > this.get(i,0) && this.get(i,1) <= time; }
  // Flattens what is driven over until `back`. Tells whether it was upright.
  press(i: number, time: number, back: number) {
    const flat = this.get(i,2) === PRESSED && this.get(i,0) <= time && this.get(i,1) > time;
    if (!flat) this.fell(i,time,PRESSED,back);
    else if (this.get(i,1) < back-20) this.set(i,this.life,1,back);
    return !flat;
  }

  // `lean` is how it goes down: -1 and 1 topple a tree to either side, 2
  // crumbles a rock, 0 sweeps it out of the way and 3 presses it flat. It may
  // be back later on.
  fell(i: number, time: number, lean = 0, back = PAST) {
    this.set(i,this.life,0,time);
    this.set(i,this.life,1,back);
    this.set(i,this.life,2,lean);
  }
  // Whatever was to come back here stays away.
  bury(i: number) { this.set(i,this.life,1,PAST); }
  grow(i: number, time: number) {
    if (this.stands(i,time)) return;
    this.set(i,this.life,1,time);
    this.set(i,this.mood,0,Math.abs(this.cards[i].tint));
  }
  char(i: number) { this.set(i,this.mood,0,-Math.abs(this.cards[i].tint)); }
  // Cuts off what lies inside a crater. Without a free slot the whole thing
  // goes instead.
  slice(list: number[], x: number, z: number, radius: number, time: number) {
    if (!list.length) return;
    if (this.cut >= CUTS) { for (const i of list) this.fell(i,time); return; }
    this.cuts[this.cut].set(x,z,radius);
    for (const i of list) this.set(i,this.life,3,this.cut);
    this.cut++;
  }

  // Clears the plot of a building of trees, bushes and stones, for good. What
  // stands right behind it goes too, as it would seem to grow on the roof.
  raze(x: number, z: number, half: number, time: number) {
    const gone: Card[] = [];
    for (const i of this.near(x,z,(half+1)*1.42)) {
      const card = this.cards[i], gap = half+(card.kind === TALL ? 1 : .35);
      if (card.kind >= SOLID || Math.abs(card.x-x) > gap || Math.abs(card.z-z) > gap) continue;
      if (!this.stands(i,time)) { this.bury(i); card.rest = false; continue; }
      this.fell(i,time);
      gone.push(card);
    }
    return gone;
  }
}
