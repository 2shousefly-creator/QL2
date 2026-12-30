import * as T from 'three';
import { X, Z } from './arsenal';

// The fields of the two command vehicles, drawn without a single texture: the
// shield of the C4ISR with a skin of light round everybody in it, and the
// electromagnetic waves of the jammer. All of them hug the ground, whose height
// is read from a small map, so that none is cut in two by a hill.
const STEPS = 2;
function relief(height: (x: number, z: number) => number) {
  const w = X*2/STEPS+1, h = Z*2/STEPS+1, data = new Uint16Array(w*h);
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) data[j*w+i] = T.DataUtils.toHalfFloat(height(i*STEPS-X,j*STEPS-Z));
  const map = new T.DataTexture(data,w,h,T.RedFormat,T.HalfFloatType);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const COMMON = `
  float rnd(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float grain(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.,1.)),f.x),f.y);
  }
  // Distance to the edge of the hexagon somebody is in, and which one it is.
  vec3 comb(vec2 p){
    const vec2 r=vec2(1.,1.7320508);
    vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5,g=dot(a,a)<dot(b,b)?a:b,q=abs(g);
    return vec3(.5-max(dot(q,vec2(.5,.8660254)),q.x),p-g);
  }`;
const GROUND = `
  uniform sampler2D relief;
  float floorAt(vec2 p){ return texture2D(relief,(p+vec2(${X}.,${Z}.))/${STEPS}./vec2(${X*2/STEPS+1}.,${Z*2/STEPS+1}.)+.5/vec2(${X*2/STEPS+1}.,${Z*2/STEPS+1}.)).r; }`;

// Light that also covers a little, or nothing of it would be seen on snow.
const blend = { transparent:true, depthWrite:false, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor } as const;

// Many copies of one shape, each with a few groups of four figures.
class Copies {
  private geo: T.InstancedBufferGeometry;
  private lists: T.InstancedBufferAttribute[];
  readonly mesh: T.Mesh;
  count = 0;
  constructor(scene: T.Object3D, shape: T.BufferGeometry, mat: T.ShaderMaterial, names: readonly string[], private most: number, order: number) {
    this.geo = new T.InstancedBufferGeometry();
    this.geo.index = shape.index;
    for (const [name,attr] of Object.entries(shape.attributes)) this.geo.setAttribute(name,attr);
    this.lists = names.map(name => {
      const list = new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage);
      this.geo.setAttribute(name,list);
      return list;
    });
    this.mesh = new T.Mesh(this.geo,mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  add(...rows: readonly (readonly [number, number, number, number])[]) {
    if (this.count >= this.most) return;
    rows.forEach((row,i) => this.lists[i].setXYZW(this.count,...row));
    this.count++;
  }
  flush() {
    this.mesh.visible = !!this.count;
    this.geo.instanceCount = this.count;
    if (this.count) for (const list of this.lists) { list.clearUpdateRanges(); list.addUpdateRange(0,this.count*4); list.needsUpdate = true; }
    this.count = 0;
  }
}

// A sheet of cells whose corners run from 0 to 1 both ways.
function sheet(across: number, up: number, folds = 1) {
  const at: number[] = [], index: number[] = [];
  for (let f=0;f<folds;f++) {
    const from = at.length/3;
    for (let j=0;j<=up;j++) for (let i=0;i<=across;i++) at.push(i/across,j/up,f);
    for (let j=0;j<up;j++) for (let i=0;i<across;i++) {
      const a = from+j*(across+1)+i, b = a+across+1;
      index.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(at,3));
  g.setIndex(index);
  return g;
}

// How high the shield stands over its middle, as a share of its radius.
export const VAULT = .56;
// What the skin round a unit is made of.
export const WARD = 0, SHOCK = 1;

export class Forcefields {
  private clock = { value:0 };
  private map: { value: T.Texture };
  private domes: Copies;
  private floors: Copies;
  private skins: Copies;
  private waves: Copies;
  private storms: Copies;

  constructor(scene: T.Object3D, height: (x: number, z: number) => number) {
    this.map = { value:relief(height) };
    const uniforms = { clock:this.clock, relief:this.map };
    // The vault. `who` is its place and radius, `how` its strength, how hard it
    // is being hit and a number of its own.
    this.domes = new Copies(scene,sheet(112,24),new T.ShaderMaterial({ ...blend, uniforms,
      vertexShader:`
        attribute vec4 who,how;
        varying vec3 at,normalAt;
        varying vec4 state;
        ${GROUND}
        void main(){
          float a=position.x*6.2831853,t=(1.-position.y)*1.5707963;
          at=vec3(sin(t)*cos(a),cos(t),sin(t)*sin(a));
          vec3 p=vec3(who.x+at.x*who.w,0.,who.z+at.z*who.w);
          p.y=mix(floorAt(p.xz),who.y,at.y)+at.y*who.w*${VAULT}+.05;
          normalAt=normalize(mat3(modelViewMatrix)*normalize(vec3(at.x,at.y/${VAULT},at.z)));
          state=vec4(how.xyz,who.w);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec3 at,normalAt;
        varying vec4 state;
        ${COMMON}
        void main(){
          float slope=acos(clamp(at.y,0.,1.))/1.5707963,fres=pow(1.-clamp(abs(normalize(normalAt).z),0.,1.),2.4);
          vec2 way=length(at.xz)>1e-4?normalize(at.xz):vec2(1.,0.),p=way*slope*state.w/1.9;
          vec3 h=comb(p);
          float w=fwidth(p.x)+fwidth(p.y),line=1.-smoothstep(.012,.012+max(.03,w*.9),h.x);
          // Clear glass. One soft ring of light at a time glides down from the
          // top, and only there and under fire do its cells show.
          float run=(slope-fract(clock*.2)*1.5+.2)*5.,band=exp(-run*run),foot=exp(-at.y*7.),hit=state.y;
          // The glass is a little thicker in some places than in others.
          float haze=.72+.56*grain(at.xz*state.w*.3+vec2(clock*.2,at.y*3.-clock*.3));
          float light=.014+.3*fres*haze+foot*.13*haze+band*.06+line*(.11*band+.2*hit)+.05*hit;
          light*=state.x;
          vec3 c=mix(vec3(.12,.52,1.),vec3(.62,.93,1.),clamp(line*band+fres*.4+hit*.4,0.,1.));
          gl_FragColor=vec4(c*light,light*.4);
        }`,
    }),['who','how'],8,2.2);
    // Its mark on the ground.
    this.floors = new Copies(scene,sheet(144,20),new T.ShaderMaterial({ ...blend, uniforms, side:T.DoubleSide,
      vertexShader:`
        attribute vec4 who,how;
        varying vec2 at;
        varying vec4 state;
        ${GROUND}
        void main(){
          float a=position.x*6.2831853,r=position.y*1.16;
          at=vec2(cos(a),sin(a))*r;
          vec2 p=who.xz+at*who.w;
          state=vec4(how.xyz,who.w);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,floorAt(p)+.2,p.y,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec2 at;
        varying vec4 state;
        ${COMMON}
        void main(){
          // Where the field meets the ground nothing is drawn with a line. Its
          // light is brightest at the foot, spills over the soil on both sides
          // and drifts round slowly, denser here and thinner there.
          float r=length(at),d=(1.-r)*state.w,a=atan(at.y,at.x),w=max(.14,fwidth(d)*1.25);
          vec2 p=at*state.w;
          float flow=smoothstep(.15,.85,grain(p*.34+vec2(clock*.22,-clock*.17))*.6+grain(p*.9-vec2(clock*.31,clock*.12))*.4);
          float tide=.5+.5*cos(a*2.-clock*.45+flow*1.6),e=(d-.06-(flow-.5)*.1)/w;
          float core=exp(-e*e*.55),inner=exp(-max(d,0.)*1.15),outer=exp(min(d,0.)*3.1)*smoothstep(-.155*state.w,-.03*state.w,d);
          float spill=inner*outer,body=exp(-max(d,0.)*.33)*step(0.,d);
          float light=core*(.1+.34*flow+.18*tide)+spill*(.18+.2*flow+.1*tide)+body*.05;
          light*=state.x*(1.+state.y*.35);
          vec3 c=mix(vec3(.12,.5,1.),vec3(.6,.92,1.),clamp(core*(.45+.5*flow)+spill*.15,0.,1.));
          gl_FragColor=vec4(c*light,light*.42);
        }`,
    }),['who','how'],8,-1.3);
    // A skin of light round one unit. `size` is half of its width, height and
    // length, `how` its strength, how hard it is hit, a number of its own and
    // what it is made of.
    this.skins = new Copies(scene,new T.SphereGeometry(1,20,12),new T.ShaderMaterial({ ...blend, uniforms,
      vertexShader:`
        attribute vec4 who,size,how;
        varying vec3 at,normalAt;
        varying vec4 state;
        void main(){
          float c=cos(who.w),s=sin(who.w);
          at=position;
          // Squared off a little, a box fits a vehicle better than a ball.
          vec3 p=sign(position)*pow(abs(position),vec3(.78))*size.xyz,n=normalize(position/max(size.xyz,vec3(.1)));
          p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
          n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);
          normalAt=mat3(modelViewMatrix)*n;
          state=how;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(who.xyz+p,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec3 at,normalAt;
        varying vec4 state;
        ${COMMON}
        void main(){
          float edge=1.-clamp(abs(normalize(normalAt).z),0.,1.),light;
          vec3 c;
          if(state.w<.5) {
            // No more than a soft outline of light, which flares up under fire.
            float rim=pow(edge,2.7)*(1.-.45*smoothstep(.9,1.,edge));
            light=.012+.5*rim+state.y*(.16+.55*edge);
            c=mix(vec3(.14,.58,1.),vec3(.72,.96,1.),clamp(rim*.7+state.y*.6,0.,1.));
          } else {
            // Switched off: a violet outline and two bright bands that chase
            // each other round the hull. Weakened, only the outline is left.
            float rim=pow(edge,2.6),full=smoothstep(.45,.9,state.x),a=atan(at.z,at.x)/6.2831853;
            float t=fract(a-clock*.9+state.z),tail=pow(t,2.2)*(1.-smoothstep(.97,1.,t)),u=fract(-a-clock*.7+state.z*.5),back=pow(u,2.2)*(1.-smoothstep(.97,1.,u));
            float y=at.y-.12-.2*sin(a*6.2831853+state.z),q=at.y+.3-.2*cos(a*6.2831853);
            float band=exp(-y*y*150.)*tail+exp(-q*q*150.)*back*.8,glow=exp(-y*y*18.)*tail+exp(-q*q*18.)*back*.8;
            light=.05+.75*rim+full*(band*1.3+glow*.32);
            c=mix(vec3(.5,.24,1.),vec3(.95,.92,1.),clamp(band*full+rim*.25,0.,1.));
          }
          light*=state.x;
          gl_FragColor=vec4(c*light,light*.4);
        }`,
    }),['who','size','how'],220,2.1);
    // A wave on its way: ripples on the ground with a curtain of light over
    // the front. `who` is where it began and which way it goes, `far` its
    // width in radians, how far it has come, how deep its ripples are and how
    // high it stands.
    this.waves = new Copies(scene,sheet(120,10,2),new T.ShaderMaterial({ ...blend, uniforms, side:T.DoubleSide,
      vertexShader:`
        attribute vec4 who,far,how;
        varying vec3 at;
        varying vec2 place;
        varying vec4 state;
        varying float deep;
        ${GROUND}
        void main(){
          float a=who.w+(position.x-.5)*far.x,up=position.y*position.z;
          float r=position.z>.5?max(.05,far.y-.5-up*up*far.w*.35):max(.05,mix(far.y-far.z,far.y,position.y));
          vec2 p=who.xz+vec2(sin(a),cos(a))*r;
          at=position;
          deep=max(0.,far.y-r);
          place=vec2((position.x-.5)*far.x*max(r,2.),r);
          state=how;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,mix(who.y,floorAt(p),smoothstep(0.,5.,r))+.22+up*far.w,p.y,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec3 at;
        varying vec2 place;
        varying vec4 state;
        varying float deep;
        ${COMMON}
        void main(){
          float side=min(at.x,1.-at.x),fade=smoothstep(0.,.16,side);
          float light,hot;
          if(at.z<.5) {
            // Swell after swell like water, each longer and fainter than the
            // one before. The front rises softly instead of being cut off.
            float drift=(grain(vec2(place.x*.22+state.y*9.,clock*.5))-.5)*.9,d=deep-.7+(grain(vec2(place.x*.3+state.y*5.,clock*1.3))-.5)*.55,back=max(0.,d+drift*smoothstep(0.,2.5,d));
            float phase=pow(back/state.z,.86),crest=pow(.5+.5*cos(phase*6.2831853),2.2)*exp(-phase*.36);
            float rise=d<0.?exp(-d*d*7.):1.,haze=exp(-back*.32);
            light=(crest*.95+haze*.2)*rise;
            hot=crest*exp(-phase*.9)*.58;
          } else {
            // A veil of light over the front that thins out upwards.
            float up=at.y,wisp=grain(vec2(place.x*.5+state.y*11.,up*.8-clock*1.1)),veil=1.-up;
            light=veil*veil*veil*(.3+.3*wisp);
            hot=veil*veil*.4;
          }
          light*=state.x*fade;
          vec3 c=mix(vec3(.62,.24,1.),vec3(.95,.9,1.),clamp(hot,0.,1.));
          gl_FragColor=vec4(c*light,light*.34);
        }`,
    }),['who','far','how'],24,2.4);
    // The big one: a ring of lightning that races outwards. Jagged bolts wind
    // round each other along its edge, close on themselves, strike anew many
    // times a second and throw branches to both sides. A second sheet that
    // stands on the edge lifts some of them off the ground. `who` is its middle
    // and radius, `how` its strength, a number of its own, its speed and height.
    this.storms = new Copies(scene,sheet(176,8,2),new T.ShaderMaterial({ ...blend, uniforms, side:T.DoubleSide,
      vertexShader:`
        attribute vec4 who,how;
        varying vec4 at,state;
        ${GROUND}
        void main(){
          float a=position.x*6.2831853,up=position.y*position.z*how.w,off=position.z>.5?0.:mix(-7.,5.,position.y),r=max(.02,who.w+off);
          vec2 p=who.xz+vec2(sin(a),cos(a))*r;
          at=vec4(position.x,r-who.w,up,position.z);
          state=vec4(how.xyz,who.w);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,mix(who.y,floorAt(p),smoothstep(0.,5.,r))+.25+up,p.y,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec4 at,state;
        ${COMMON}
        // A jagged line that closes on itself after n corners: how far it
        // strays and how steeply.
        vec2 jag(float x,float n,float s){
          float q=x*n,i=floor(q),a=rnd(vec2(mod(i,n),s)),b=rnd(vec2(mod(i+1.,n),s));
          return vec2(mix(a,b,q-i)-.5,(b-a)*n);
        }
        float stray(float x,float off,float L,float s,float wild){
          vec2 v=jag(x,floor(L/6.)+3.,s)*2.3+jag(x,floor(L/2.4)+5.,s+17.)*1.3+jag(x,floor(L)+7.,s+31.)*.6+jag(x,floor(L/.42)+9.,s+53.)*.22;
          return abs(off-v.x*wild)/sqrt(1.+pow(v.y*wild/L,2.));
        }
        void main(){
          bool stands=at.w>.5;
          float x=at.x,off=stands?at.z-1.15:at.y,w=max(.07,fwidth(off)*.85),light=0.,hot=0.;
          for(int j=0;j<3;j++) {
            float k=float(j),t=clock*8.+k/3.+state.y,beat=floor(t),age=t-beat,R=max(1.,state.w-age*.125*state.z),L=6.2831853*R;
            float s=mod(beat*3.+k*29.,211.)+state.y+(stands?7.5:0.);
            float e=stray(x,off,L,s,min(1.,R/7.)*(j==0&&!stands?.6:stands?.62:1.15));
            // Only the first of them goes all the way round.
            float whole=j==0&&!stands?1.:smoothstep(.02,.22,jag(x,floor(L/8.)+3.,s+71.).x+.08);
            float glare=whole*(1.-age*age*.85),core=exp(-e*e/(w*w));
            light+=glare*(core*1.15+.34*exp(-e*2.3)); hot+=glare*(core+.12*exp(-e*3.));
          }
          if(!stands) {
            float t=clock*7.+state.y,beat=floor(t),age=t-beat,R=max(1.,state.w-age*state.z/7.),L=6.2831853*R,n=floor(L/3.6)+3.,q=x*n,s=mod(beat,89.)+state.y;
            for(int j=-1;j<=1;j++) {
              float i=mod(floor(q)+float(j),n),h=rnd(vec2(i,s+5.)),way=h>.7?-1.:1.,len=1.4+3.4*rnd(vec2(i,s+9.)),u=off*way;
              if(h<.42||u<0.||u>len) continue;
              float lean=(rnd(vec2(i,s+13.))-.5)*1.7,z=u/.55,c=floor(z),a=rnd(vec2(c+i*7.,s+21.)),b=rnd(vec2(c+1.+i*7.,s+21.));
              float e=abs((fract(q)-float(j)-.5)*L/n-lean*u-(mix(a,b,z-c)-.5)*min(1.,u))/sqrt(1.+pow((b-a)*1.8+lean,2.));
              float glare=(1.-u/len)*(1.-age*age),core=exp(-e*e/(w*w*.7));
              light+=glare*(core+.22*exp(-e*3.)); hot+=glare*core;
            }
            // The air behind the edge still glows for a moment.
            light+=.13*exp(-max(0.,-off)*.75)*exp(-max(0.,off)*1.8);
            light*=smoothstep(-7.,-5.,off)*(1.-smoothstep(3.6,5.,off));
          } else light*=smoothstep(0.,.25,at.z);
          light*=state.x;
          vec3 c=mix(vec3(.42,.3,1.),vec3(.97,.95,1.),clamp(hot,0.,1.));
          gl_FragColor=vec4(c*light,min(.75,light*.34));
        }`,
    }),['who','how'],6,2.4);
  }

  // The shield over somebody. `power` runs from 0 to 1 as it comes up.
  shield(x: number, y: number, z: number, radius: number, power: number, hit: number, seed: number) {
    this.domes.add([x,y,z,radius],[power,hit,seed,0]);
    this.floors.add([x,y,z,radius],[power,hit,seed,0]);
  }
  skin(x: number, y: number, z: number, yaw: number, wide: number, high: number, long: number, power: number, hit: number, seed: number, stuff: number) {
    this.skins.add([x,y,z,yaw],[wide,high,long,0],[power,hit,seed,stuff]);
  }
  // `gap` is the distance between two crests of its ripples.
  wave(x: number, y: number, z: number, bearing: number, arc: number, reach: number, deep: number, high: number, power: number, seed: number, gap: number) {
    this.waves.add([x,y,z,bearing],[arc,reach,Math.min(deep,reach),high],[power,seed,gap,0]);
  }
  // A ring of lightning that has come `reach` far at `speed` metres a second.
  storm(x: number, y: number, z: number, reach: number, speed: number, high: number, power: number, seed: number) {
    this.storms.add([x,y,z,reach],[power,seed,speed,high]);
  }

  flush(now: number) {
    // Long matches would leave too few digits for the noise.
    this.clock.value = now%600;
    for (const set of [this.domes,this.floors,this.skins,this.waves,this.storms]) set.flush();
  }
  dispose() { this.map.value.dispose(); }
}
