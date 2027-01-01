import * as T from 'three';
import type { Field } from './fields';
import { fogFragment, fogVertex, type Shared } from './terrain';
import type { View } from './view';

// Now and then a few birds cross the sky: gulls over the sea, egrets above
// the jungle, crows and kites elsewhere. They mean nothing to the battle and
// stay out of sight wherever the player has no eyes.
type Flock = { x: number; z: number; way: number; turn: number; pace: number; height: number; until: number;
  birds: { x: number; z: number; y: number; beat: number; rate: number; rest: number; size: number }[] };
const TAU = Math.PI*2;
type Breed = { back: string; tip: string; belly: string; size: number; many: readonly [number, number]; every: readonly [number, number]; glide: number };
const EGRETS: Breed = { back:'vec3(.9,.91,.86)', tip:'vec3(.82,.84,.8)', belly:'vec3(.95,.94,.88)', size:.98, many:[3,7], every:[24,50], glide:.3 };
const BREEDS: Record<'sea' | Field['biome'], Breed> = {
  sea: { back:'vec3(.74,.79,.84)', tip:'vec3(.1,.11,.13)', belly:'vec3(.95)', size:.98, many:[3,8], every:[7,18], glide:.6 },
  jungle: EGRETS, que: EGRETS,
  plains: { back:'vec3(.06,.06,.075)', tip:'vec3(.03)', belly:'vec3(.09,.085,.09)', size:.76, many:[4,9], every:[26,55], glide:.25 },
  desert: { back:'vec3(.15,.1,.06)', tip:'vec3(.05,.04,.035)', belly:'vec3(.22,.15,.09)', size:1.2, many:[1,3], every:[26,55], glide:.92 },
  snow: { back:'vec3(.045,.05,.065)', tip:'vec3(.02)', belly:'vec3(.07,.07,.085)', size:.88, many:[2,5], every:[30,60], glide:.35 },
};

// Nose towards +z. `span` runs from -1 at the left wing tip to 1.
function shape() {
  const position: number[] = [], span: number[] = [], part: number[] = [];
  const face = (list: [number, number, number, number?, number?][]) => {
    for (let i=1;i<list.length-1;i++) for (const k of [0,i,i+1]) {
      const [x,y,z,w = 0,p = 0] = list[k];
      position.push(x,y,z);
      span.push(w);
      part.push(p);
    }
  };
  // Body, seen from above as a slim drop, with a fan of a tail.
  face([[0,.05,.3,0,0],[-.055,.03,.12,0,0],[-.05,.03,-.12,0,0],[0,.05,-.2,0,0],[.05,.03,-.12,0,0],[.055,.03,.12,0,0]]);
  face([[0,.045,-.12,0,0],[-.09,.02,-.36,0,0],[0,.03,-.33,0,0],[.09,.02,-.36,0,0]]);
  face([[0,.055,.4,0,2],[-.026,.045,.28,0,0],[.026,.045,.28,0,0]]);
  for (const s of [-1,1]) {
    face([[s*.03,.045,.13],[s*.27,.045,.2,s*.5],[s*.27,.045,.02,s*.5],[s*.03,.045,-.09]]);
    face([[s*.27,.045,.2,s*.5],[s*.44,.045,.12,s*.8,.35],[s*.42,.045,.0,s*.8,.35],[s*.27,.045,.02,s*.5]]);
    face([[s*.44,.045,.12,s*.8,.6],[s*.62,.045,-.05,s,1],[s*.42,.045,.0,s*.8,.6]]);
  }
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('span',new T.Float32BufferAttribute(span,1));
  geo.setAttribute('part',new T.Float32BufferAttribute(part,1));
  return geo;
}

// Room for the two largest flocks that can be under way at once.
const FLOCKS = 2, MOST = FLOCKS*Math.max(...Object.values(BREEDS).map(b => b.many[1]));

export class Birds {
  private readonly breed: Breed;
  private flocks: Flock[] = [];
  private next = 3+Math.random()*5;
  private then = -1;
  private readonly place = new Float32Array(MOST*2*4);
  private readonly pose = new Float32Array(MOST*2*4);
  private readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;

  constructor(scene: T.Scene, field: Field, shared: Shared) {
    const breed = this.breed = BREEDS[field.sea ? 'sea' : field.biome], geo = shape();
    // Where it is and which way it heads, then the wing beat, the lean into
    // the turn, its size, and whether this copy is the shadow on the ground.
    for (const [name,data] of [['place',this.place],['pose',this.pose]] as const)
      geo.setAttribute(name,new T.InstancedBufferAttribute(data,4).setUsage(T.DynamicDrawUsage));
    geo.instanceCount = 0;
    this.mesh = new T.Mesh(geo,new T.ShaderMaterial({
      transparent:true, depthWrite:false, side:T.DoubleSide, uniforms:{ ...shared },
      vertexShader: fogVertex + `
        attribute float span, part;
        attribute vec4 place, pose;
        varying vec3 ink;
        varying float veiled;
        void main(){
          float w=abs(span), beat=pose.x;
          vec3 p=position;
          // The hand trails behind the arm on every stroke.
          float lift=sin(beat)*.34*smoothstep(0.,.5,w)+sin(beat-.9)*.36*smoothstep(.45,1.,w);
          p.x*=1.-.3*abs(lift);
          p.y+=lift*.62;
          float c=cos(pose.y), s=sin(pose.y);
          p.xy=mat2(c,s,-s,c)*p.xy;
          p*=pose.z;
          float a=place.w, u=cos(a), v=sin(a);
          p=vec3(p.x*u+p.z*v,p.y,p.z*u-p.x*v);
          veiled=pose.w;
          mapXZ=place.xz;
          if(veiled>.5) {
            // The sun stands low in the south-west.
            p=vec3(p.x+place.y*.85,.2,p.z-place.y*.63);
            mapXZ+=vec2(place.y*.85,-place.y*.63);
            ink=vec3(.01,.015,.03);
          } else {
            p.y+=place.y;
            vec3 coat=mix(${breed.back},${breed.tip},smoothstep(.3,.9,part*step(part,1.5)));
            coat=mix(coat,vec3(.85,.55,.12),step(1.5,part));
            coat=mix(coat,${breed.belly},smoothstep(.03,0.,abs(position.x))*step(part,1.5)*.8);
            // The upstroke turns the wing towards the light, and the feathers darken to the rear.
            ink=coat*(.7+.2*sin(beat)*span+.12*w+.42*clamp(position.z+.18,0.,.4));
          }
          gl_Position=projectionMatrix*viewMatrix*vec4(p.x+place.x,p.y,p.z+place.z,1.);
        }`,
      fragmentShader: fogFragment + `
        varying vec3 ink;
        varying float veiled;
        void main(){
          float seen=smoothstep(.4,.95,veil(vec3(1.)).g);
          if(seen<.02) discard;
          gl_FragColor=vec4(ink,seen*(veiled>.5 ? .26 : 1.));
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    scene.add(this.mesh);
  }

  private launch(view: View, time: number) {
    const {many,glide} = this.breed, w = view.width/view.scale/2, h = view.height/view.scale/1.4;
    const from = Math.random()*TAU, reach = Math.min(46,Math.hypot(w,h)+7), aside = (Math.random()-.5)*Math.min(w,h)*1.1;
    const pace = 4.4+Math.random()*1.6, way = from+Math.PI;
    const n = many[0]+Math.floor(Math.random()*(many[1]-many[0]+1)), wedge = Math.random() < .5;
    const flock: Flock = { x:view.x+Math.sin(from)*reach+Math.cos(from)*aside, z:view.z+Math.cos(from)*reach-Math.sin(from)*aside,
      way, turn:(Math.random()-.5)*(glide > .8 ? .34 : .12), pace, height:5+Math.random()*1.6, until:time+2*reach/pace+6, birds:[] };
    for (let i=0;i<n;i++) {
      const s = i%2 ? 1 : -1, k = Math.ceil(i/2);
      flock.birds.push({ x:wedge ? s*k*1.05+(Math.random()-.5)*.4 : (Math.random()-.5)*6, z:wedge ? -k*1.15+(Math.random()-.5)*.4 : (Math.random()-.5)*5.5,
        y:(Math.random()-.5)*.7, beat:Math.random()*TAU, rate:7.2+Math.random()*1.8, rest:Math.random()*4, size:this.breed.size*(.88+Math.random()*.24) });
    }
    this.flocks.push(flock);
  }

  update(time: number, view: View) {
    const dt = this.then < 0 ? 0 : Math.min(.1,Math.max(0,time-this.then)), {every,glide} = this.breed;
    this.then = time;
    if ((this.next -= dt) <= 0) {
      this.next = every[0]+Math.random()*(every[1]-every[0]);
      if (this.flocks.length < FLOCKS) this.launch(view,time);
    }
    let n = 0;
    this.flocks = this.flocks.filter(f => time < f.until);
    for (const f of this.flocks) {
      f.way += f.turn*dt;
      f.x += Math.sin(f.way)*f.pace*dt;
      f.z += Math.cos(f.way)*f.pace*dt;
      const c = Math.cos(f.way), s = Math.sin(f.way);
      for (const b of f.birds) {
        // A few strokes and then a glide on stiff, slightly raised wings.
        const still = Math.sin(time*.9+b.rest*1.7) < glide*2-1;
        if (!still) b.beat += b.rate*dt;
        else {
          const rest = Math.round((b.beat-.45)/TAU)*TAU+.45;
          b.beat += (rest-b.beat)*Math.min(1,dt*5);
        }
        const x = b.x+Math.sin(time*.6+b.rest*3)*.35, z = b.z+Math.sin(time*.47+b.rest*5)*.4;
        const y = f.height+b.y+Math.sin(time*.8+b.rest)*.25+(still ? 0 : Math.sin(b.beat)*-.03);
        for (const shade of [1,0]) {
          this.place.set([f.x+x*c+z*s,y,f.z+z*c-x*s,f.way+Math.sin(time*.6+b.rest*3)*.06],n*4);
          this.pose.set([b.beat,-f.turn*1.5+Math.sin(time*.7+b.rest*2)*.1,b.size,shade],n*4);
          n++;
        }
      }
    }
    const geo = this.mesh.geometry;
    geo.instanceCount = n;
    if (n) for (const name of ['place','pose']) geo.getAttribute(name).needsUpdate = true;
  }
}
