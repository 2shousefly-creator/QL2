import * as T from 'three';
import { X, Z } from './arsenal';
import { COS, SIN } from './view';
import { fogFragment, fogVertex, type Shared } from './terrain';

// The fields of the two command vehicles, drawn without a single texture: the
// shield of the C4ISR and the electromagnetic waves of the jammer. All of them
// hug the ground, whose height is read from a small map, so that none is cut in
// two by a hill. What they do to the units they reach is drawn in sheath.ts.
const STEPS = 2;
function relief(height: (x: number, z: number) => number) {
  const w = X*2/STEPS+1, h = Z*2/STEPS+1, data = new Uint16Array(w*h);
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) data[j*w+i] = T.DataUtils.toHalfFloat(height(i*STEPS-X,j*STEPS-Z));
  const map = new T.DataTexture(data,w,h,T.RedFormat,T.HalfFloatType);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export const COMMON = `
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
export const VAULT = .68;
// A soft ring of light leaves every post at the same moment, crosses the ground
// and the hulls in its way, and climbs the vault when it reaches the rim. This
// is how far it has come, as a share of the radius.
export const PULSE = 'float pulseAt(float clock){ return fract(clock*.27)*1.5; }';
// So many hits show on all the shields together.
const HITS = 10, LIFE = 1.1;

export class Forcefields {
  private clock = { value:0 };
  private map: { value: T.Texture };
  private domes: Copies;
  private floors: Copies;
  private waves: Copies;
  private storms: Copies;

  private hits = Array.from({ length:HITS },() => new T.Vector4(0,0,-1,0));
  private struck = new Float64Array(HITS).fill(-9);
  private next = 0;

  constructor(scene: T.Object3D, height: (x: number, z: number) => number, fog: Shared | null = null) {
    this.map = { value:relief(height) };
    const uniforms = { clock:this.clock, relief:this.map };
    // A wave of somebody nobody sees shows only where there is light.
    const cloud = { ...uniforms, ...fog }, seen = `${fog ? fogFragment : fogVertex+'vec3 veil(vec3 c){ return c; }'}
        varying float hidden;
        float seen(){ return hidden<.5?1.:smoothstep(.4,.95,veil(vec3(1.)).g); }`;
    // The vault. `who` is its place and radius, `how` its strength and the
    // number of its post.
    this.domes = new Copies(scene,sheet(112,28),new T.ShaderMaterial({ ...blend, uniforms:{ ...uniforms, hits:{ value:this.hits } },
      vertexShader:`
        attribute vec4 who,how;
        varying vec3 at;
        varying vec4 state;
        ${GROUND}
        void main(){
          float a=position.x*6.2831853,t=(1.-position.y)*1.5707963;
          at=vec3(sin(t)*cos(a),cos(t),sin(t)*sin(a));
          vec3 p=vec3(who.x+at.x*who.w,0.,who.z+at.z*who.w);
          p.y=mix(floorAt(p.xz),who.y,at.y)+at.y*who.w*${VAULT}+.05;
          state=vec4(how.xyz,who.w);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        uniform vec4 hits[${HITS}];
        varying vec3 at;
        varying vec4 state;
        ${COMMON}
        ${PULSE}
        void main(){
          vec3 on=normalize(at),n=normalize(vec3(on.x,on.y/${VAULT},on.z)),eye=vec3(0.,${SIN.toFixed(4)},${COS.toFixed(4)}),sun=vec3(-.5846,.6863,.4321);
          float grazing=1.-clamp(dot(n,eye),0.,1.),rise=on.y*state.w*${VAULT};
          // Polished glass: next to nothing where one looks straight through
          // it, more and more towards the outline, and a slim crescent of sky
          // mirrored on the side of the sun.
          vec3 out3=n-eye*dot(n,eye),side=sun-eye*dot(sun,eye);
          float lee=dot(normalize(out3+1e-5),normalize(side)),bow=(grazing-.5)/.055,wide=(grazing-.5)/.2;
          float rim=.34*pow(grazing,3.2)+.4*pow(grazing,9.),glint=smoothstep(.72,1.,lee)*(.17*exp(-bow*bow)+.05*exp(-wide*wide));
          float sky=.035*smoothstep(-.3,1.,dot(n,vec3(-.62,.3,-.72))),foot=.2*exp(-rise*2.2)+.05*exp(-rise*.55);
          float climb=(pulseAt(clock)-1.)*1.5,line=(rise/state.w-climb*.7)*state.w,run=climb>0.?(1.-climb/.75)*(.22*exp(-line*line*14.)+.05*exp(-abs(line)*1.4)):0.;
          float light=rim+glint+sky+foot+run,hot=rim*.9+glint*1.5+run;
          // Where something hits it the cells of the field show for a moment,
          // spreading from that spot.
          float slope=acos(clamp(on.y,0.,1.));
          vec2 way=length(on.xz)>1e-4?normalize(on.xz):vec2(1.,0.),p=way*slope*state.w*1.15;
          for(int i=0;i<${HITS};i++) {
            vec4 h=hits[i];
            if(h.z<0.||abs(h.w-state.y)>.5) continue;
            float far=acos(clamp(dot(on,vec3(h.x,sqrt(max(0.,1.-h.x*h.x-h.y*h.y)),h.y)),-1.,1.))*state.w,front=4.6*(1.-exp(-h.z*3.4));
            if(far>5.6) continue;
            float left=1.-h.z/${LIFE.toFixed(1)},ring=(far-front)*1.7,body=(1.-smoothstep(front-1.1,front+.35,far))*exp(-far*.42);
            vec3 cell=comb(p/.62);
            float w=(fwidth(p.x)+fwidth(p.y))/1.24,edge=1.-smoothstep(.025,.025+max(.03,w),cell.x),own=rnd(floor(cell.yz*3.+.5)),lit=smoothstep(own*.5,1.,left);
            float glow=(edge*.75+(.1+.3*own*own))*body*lit+.26*exp(-ring*ring)*left*left+.8*exp(-far*far*3.)*exp(-h.z*13.);
            light+=glow*left; hot+=glow*left*.8;
          }
          light*=state.x;
          vec3 c=mix(vec3(.17,.5,1.),vec3(.86,.96,1.),clamp(hot*1.25,0.,1.));
          gl_FragColor=vec4(c*light,min(.6,light*.5));
        }`,
    }),['who','how'],8,2.2);
    // What it casts on the ground.
    this.floors = new Copies(scene,sheet(168,20),new T.ShaderMaterial({ ...blend, uniforms, side:T.DoubleSide,
      vertexShader:`
        attribute vec4 who,how;
        varying vec2 at;
        varying vec4 state;
        ${GROUND}
        void main(){
          float a=position.x*6.2831853,r=position.y*1.12;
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
        ${PULSE}
        float stroke(float d,float wide,float px){ return 1.-smoothstep(wide,wide+px,abs(d)); }
        void main(){
          float r=length(at),d=(1.-r)*state.w,px=max(1e-4,length(vec2(dFdx(d),dFdy(d))))*1.2,a=atan(at.y,at.x)/6.2831853,around=6.2831853*state.w;
          float inside=smoothstep(-px,px,d),fine=max(.022,px*.45);
          // One hairline, the light it gives off, and three long strokes that
          // glide along it with a tail that fades away.
          float t=fract(a*3.-clock*.045),tail=pow(smoothstep(0.,.62,t),1.6)*(1.-smoothstep(.622,.63,t));
          float hair=stroke(d-.07,fine,px),bar=stroke(d-.07,fine+.055,px)*tail;
          float bloom=(d>.07?exp(-(d-.07)*2.1)*.2+exp(-(d-.07)*.5)*.07:exp((d-.07)*8.)*.2)*(.72+.75*tail);
          // Fine marks inside it, in four short runs that glide the other way.
          float u=fract(a+clock*.008),run=smoothstep(.0,.02,fract(u*4.)-.06)*(1.-smoothstep(.0,.02,fract(u*4.)-.44)),k=u*200.,tenth=step(mod(floor(k),10.),.5);
          float mark=stroke((fract(k)-.5)*around/200.,fine*.8,px)*step(.46,d)*step(d,.6+.24*tenth)*run*(.22+.3*tenth);
          // The ring of light on its way out wakes a lattice of tiny points.
          float gone=pulseAt(clock)-r,wake=gone>0.?exp(-gone*state.w*.62):exp(gone*state.w*3.2),fade=smoothstep(1.02,.8,pulseAt(clock))*.85+.15;
          vec3 cell=comb(at*state.w/.8);
          float point=1.-smoothstep(.045,.045+px/.8,length(at*state.w/.8-cell.yz));
          float light=hair*.42+bar*.85+bloom+mark+inside*(point*(.04+.46*wake*fade)+wake*fade*.05+.012);
          light*=state.x;
          vec3 c=mix(vec3(.2,.55,1.),vec3(.88,.97,1.),clamp(hair*.5+bar+mark*1.5+point*wake,0.,1.));
          // A breath of shade keeps it legible on snow and sand.
          float shade=inside*.075+.1*exp(-abs(d-.07)*4.);
          gl_FragColor=vec4(c*light,min(.8,light*.55+shade*state.x));
        }`,
    }),['who','how'],8,-1.3);
    // A wave on its way: ripples on the ground with a curtain of light over
    // the front. `who` is where it began and which way it goes, `far` its
    // width in radians, how far it has come, how deep its ripples are and how
    // high it stands.
    this.waves = new Copies(scene,sheet(120,10,2),new T.ShaderMaterial({ ...blend, uniforms:cloud, side:T.DoubleSide,
      vertexShader:`
        attribute vec4 who,far,how;
        varying vec3 at;
        varying vec2 place;
        varying vec4 state;
        varying float deep;
        varying vec2 span;
        varying float hidden;
        ${fogVertex}
        ${GROUND}
        void main(){
          hidden=how.w;
          float a=who.w+(position.x-.5)*far.x,up=position.y*position.z;
          float r=position.z>.5?max(.05,far.y-.5-up*up*far.w*.35):max(.05,mix(far.y-far.z,far.y,position.y));
          vec2 p=who.xz+vec2(sin(a),cos(a))*r;
          at=position; mapXZ=p;
          deep=far.y-r;
          span=far.xy;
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
        varying vec2 span;
        ${COMMON}
        ${seen}
        void main(){
          float side=min(at.x,1.-at.x),fade=smoothstep(0.,.16,side);
          float light,hot;
          if(at.z<.5) {
            // A thin, smooth front that glows softly on both sides, drags silken
            // threads of light behind it and is followed by a fainter crest or
            // two, like a ripple on still water.
            float sway=(grain(vec2(place.x*.24+state.y*9.,clock*.8))-.5)*.5,d=deep-.75+sway,back=max(0.,d),ahead=max(0.,-d),px=fwidth(d);
            float flow=grain(vec2(place.x*.35+state.y*5.,clock*1.7)),silk=grain(vec2(at.x*span.x*34.+state.y*7.,back*.3-clock*1.6))*.65+grain(vec2(at.x*span.x*80.,back*.4-clock*2.3))*.35;
            float front=exp(-d*d/(.014+px*px)),bloom=exp(-ahead*5.)*exp(-back*1.5),threads=exp(-ahead*8.)*exp(-back*.36)*smoothstep(.25,.85,silk);
            float q=back/state.z-1.,echo=exp(-q*q*90.)*.3,q2=back/state.z-2.05;
            echo=(echo+exp(-q2*q2*60.)*.13)*(.6+.8*flow);
            light=front*(.62+.4*flow)+bloom*(.26+.2*flow)+threads*.34+echo;
            hot=front*(.55+.35*flow)+bloom*.12+echo*.3;
          } else {
            // A veil of light over the front that thins out upwards.
            float up=at.y,wisp=grain(vec2(place.x*.6+state.y*11.,up*.8-clock*1.6)),veil=1.-up;
            light=veil*veil*veil*(.12+.3*wisp*wisp);
            hot=veil*veil*.3*wisp;
          }
          light*=state.x*fade*seen();
          vec3 c=mix(vec3(.62,.24,1.),vec3(.95,.9,1.),clamp(hot,0.,1.));
          gl_FragColor=vec4(c*light,light*.34);
        }`,
    }),['who','far','how'],24,2.4);
    // The big one: a pulse of plasma that races outwards. A smooth, thin front
    // with a glow trailing behind it, and along it lightning finer than a wire
    // that swells and thins, strikes anew many times a second and reaches out
    // ahead. A second sheet that stands on the front gives it height. `who` is
    // its middle and radius, `how` its strength, a number of its own, its speed
    // and height.
    this.storms = new Copies(scene,sheet(192,8,2),new T.ShaderMaterial({ ...blend, uniforms:cloud, side:T.DoubleSide,
      vertexShader:`
        attribute vec4 who,how;
        varying vec4 at,state;
        varying float hidden;
        ${fogVertex}
        ${GROUND}
        void main(){
          hidden=step(how.x,0.);
          float a=position.x*6.2831853,up=position.y*position.z*how.w,off=position.z>.5?0.:mix(-8.,4.5,position.y),r=max(.02,who.w+off);
          vec2 p=who.xz+vec2(sin(a),cos(a))*r;
          at=vec4(position.x,r-who.w,up,position.z);
          state=vec4(abs(how.x),how.yz,who.w); mapXZ=p;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,mix(who.y,floorAt(p),smoothstep(0.,5.,r))+.25+up,p.y,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec4 at,state;
        ${COMMON}
        ${seen}
        // Noise that closes on itself after n steps round the ring.
        float hum(float x,float n,float s){
          float q=x*n,i=floor(q),f=q-i; f=f*f*(3.-2.*f);
          return mix(rnd(vec2(mod(i,n),s)),rnd(vec2(mod(i+1.,n),s)),f);
        }
        float silk(float x,float n,float y,float s){ float i=floor(y),f=y-i; return mix(hum(x,n,i+s),hum(x,n,i+1.+s),f*f*(3.-2.*f)); }
        vec2 jag(float x,float n,float s){
          float q=x*n,i=floor(q),a=rnd(vec2(mod(i,n),s)),b=rnd(vec2(mod(i+1.,n),s));
          return vec2(mix(a,b,q-i)-.5,(b-a)*n);
        }
        // How far a bolt is: it wanders softly at large and is ragged up close.
        float stray(float x,float off,float L,float s,float wild){
          vec2 v=jag(x,floor(L/1.7)+5.,s+17.)*.8+jag(x,floor(L/.62)+7.,s+31.)*.4+jag(x,floor(L/.3)+9.,s+53.)*.1;
          v.x+=(hum(x,floor(L/8.)+3.,s)-.5)*2.6;
          return abs(off-v.x*wild)/sqrt(1.+pow(v.y*wild/L,2.));
        }
        void main(){
          bool stands=at.w>.5;
          float x=at.x,R0=max(1.,state.w),L0=6.2831853*R0,small=min(1.,R0/8.),off=stands?at.z-.5:at.y,px=fwidth(off),w=max(.034,px*.62),light=0.,hot=0.,shade=0.;
          float flow=silk(x,floor(L0/5.)+3.,clock*2.4,state.y+3.),fine=silk(x,floor(L0/1.1)+5.,clock*7.,state.y+40.);
          for(int j=0;j<3;j++) {
            float k=float(j),t=clock*9.+k/3.+state.y,beat=floor(t),age=t-beat,R=max(1.,state.w-age*state.z/9.),L=6.2831853*R;
            float s=mod(beat*3.+k*29.,211.)+state.y+(stands?7.5:0.);
            float e=stray(x,off,L,s,small*(stands?.75:j==0?.62:1.25)),body=mix(.4,1.7,hum(x,floor(L/2.6)+4.,s+80.));
            // Only the first of them goes all the way round.
            float whole=j==0&&!stands?.55+.45*body:smoothstep(.5,.72,hum(x,floor(L/6.)+3.,s+71.));
            float glare=whole*(1.-age)*(1.-age*.4)*(j==0?1.:.8),core=exp(-e*e/(w*w*body*body)),halo=.016*body/(e*e+.018);
            light+=glare*(core*1.3+halo*.42); hot+=glare*(core*1.2+halo*.2);
          }
          if(!stands) {
            // Feelers that reach out ahead and thin out to nothing.
            float t=clock*8.+state.y,beat=floor(t),age=t-beat,R=max(1.,state.w-age*state.z/8.),L=6.2831853*R,n=floor(L/3.)+3.,q=x*n,s=mod(beat,89.)+state.y;
            for(int j=-1;j<=1;j++) {
              float i=mod(floor(q)+float(j),n),h=rnd(vec2(i,s+5.)),way=h>.78?-1.:1.,len=1.+3.2*pow(rnd(vec2(i,s+9.)),1.6),u=off*way;
              if(h<.4||u<0.||u>len) continue;
              float lean=(rnd(vec2(i,s+13.))-.5)*1.5,z=u/.34,c=floor(z),a=rnd(vec2(c+i*7.,s+21.)),b=rnd(vec2(c+1.+i*7.,s+21.)),thin=1.-u/len;
              float e=abs((fract(q)-float(j)-.5)*L/n-lean*u-(mix(a,b,z-c)-.5)*.62*min(1.,u*2.))/sqrt(1.+pow((b-a)*1.8+lean,2.)),fat=w*(.35+.85*thin);
              float glare=thin*(1.-age),core=exp(-e*e/(fat*fat));
              light+=glare*(core*1.1+.008/(e*e+.02)); hot+=glare*core;
            }
            // The front itself and the glow it drags behind, combed into fine
            // threads.
            float back=max(0.,-off),ahead=max(0.,off),edge=off+(flow-.5)*.5*small;
            float comb=silk(x,floor(L0/.5)+7.,back*.28+clock*1.5,state.y+90.),threads=.45+.9*comb*comb;
            float front=exp(-edge*edge/(.012+px*px)),bloom=exp(-abs(edge)*(edge>0.?5.5:1.7));
            light+=front*(.3+.5*flow)*(.8+.4*fine)+bloom*(.2+.22*flow)+.22*exp(-back*.42)*exp(-ahead*6.)*threads;
            hot+=front*(.3+.45*flow)+bloom*.1;
            shade=.2*exp(-back*.35)*exp(-ahead*3.);
            float ends=smoothstep(-8.,-5.,off)*(1.-smoothstep(3.3,4.5,off));
            light*=ends; shade*=ends;
          } else {
            // A veil of light that stands on the front and frays upwards.
            float up=at.z;
            light=light*smoothstep(0.,.2,up)*.8+exp(-up*1.9)*(.16+.3*flow)*(.6+.8*fine);
            hot=hot*.8+exp(-up*3.)*.25*flow;
          }
          float there=seen();
          light*=state.x*there; shade*=there;
          vec3 c=mix(mix(vec3(.3,.16,1.),vec3(.45,.55,1.),clamp(light*.9,0.,1.)),vec3(.97,.97,1.),clamp(hot,0.,1.));
          gl_FragColor=vec4(c*light,min(.8,light*.36+shade*state.x));
        }`,
    }),['who','how'],6,2.4);
  }

  // The shield over somebody. `power` runs from 0 to 1 as it comes up.
  shield(x: number, y: number, z: number, radius: number, power: number, post: number) {
    this.domes.add([x,y,z,radius],[power,post%4096,0,0]);
    this.floors.add([x,y,z,radius],[power,0,0,0]);
  }
  // Something hits the shield of this post on the side (x,z) points to.
  strike(post: number, x: number, z: number, now: number) {
    const far = Math.hypot(x,z) || 1, i = this.next = (this.next+1)%HITS;
    this.hits[i].set(x/far*.84,z/far*.84,0,post%4096);
    this.struck[i] = now;
  }
  // `gap` is the distance between two crests of its ripples. `hidden` leaves
  // only what is over ground in the light.
  wave(x: number, y: number, z: number, bearing: number, arc: number, reach: number, deep: number, high: number, power: number, seed: number, gap: number, hidden = false) {
    this.waves.add([x,y,z,bearing],[arc,reach,Math.min(deep,reach),high],[power,seed,gap,Number(hidden)]);
  }
  // A ring of lightning that has come `reach` far at `speed` metres a second.
  storm(x: number, y: number, z: number, reach: number, speed: number, high: number, power: number, seed: number, hidden = false) {
    this.storms.add([x,y,z,reach],[hidden ? -power : power,seed,speed,high]);
  }

  flush(now: number) {
    // Long matches would leave too few digits for the noise.
    this.clock.value = now%600;
    this.hits.forEach((h,i) => { const age = now-this.struck[i]; h.z = age >= 0 && age < LIFE ? age : -1; });
    for (const set of [this.domes,this.floors,this.waves,this.storms]) set.flush();
  }
  dispose() { this.map.value.dispose(); }
}
