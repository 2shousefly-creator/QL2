import * as T from 'three';
import { clamp } from './arsenal';
import { glsl, type Look } from './biomes';
import { fogFragment, fogVertex, type Shared } from './terrain';

// The wound a superweapon leaves: as wide as the blast itself and unlike any
// other mark. A nuclear warhead digs a terraced bowl with a lake of melted
// rock, and burns the land around it in rays, split by glowing cracks. The
// beam from orbit fuses the ground into dark glass in perfect rings, with the
// branching burns of a lightning strike.
const LIMIT = 4, FRESH = 120, GONE = 180, REACH = 1.12, SIDE = 40, PARTS = 5;

// All of that takes a lot of arithmetic for every dot, and the wound covers
// most of the screen for minutes. So it is worked out once, square by square
// while the warhead is still on its way, and kept as two pictures. The first
// holds the colour of the ground, brighter than it is so that the dark tones
// keep their steps, and how much of the ground is covered. The second holds
// what glows and what the crust on it looks like.
interface Mark {
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  sheet: T.WebGLRenderTarget;
  x: number; z: number; radius: number; cold: boolean;
  asked: number; start: number; done: number; shown: number;
}

// A flat grid with only those squares that touch the ring between two
// distances. The rest would be shaded for nothing, and it is a quarter of it.
export function ring(side: number, inner: number, outer: number) {
  const grid = new T.PlaneGeometry(2,2,side,side).rotateX(-Math.PI/2), {index} = grid, keep: number[] = [];
  for (let k=0;k<index!.count;k+=6) {
    const n = k/6, across = [n%side,n%side+1].map(i => Math.abs(i/side*2-1)*outer), down = [Math.floor(n/side),Math.floor(n/side)+1].map(i => Math.abs(i/side*2-1)*outer);
    if (Math.hypot(Math.max(...across),Math.max(...down)) < inner || Math.hypot(Math.min(...across),Math.min(...down)) > outer) continue;
    for (let i=0;i<6;i++) keep.push(index!.getX(k+i));
  }
  grid.setIndex(keep);
  return grid;
}

export class Wasteland {
  private marks: Mark[] = [];
  private last = 0;
  private stage = new T.Scene();
  private lens = new T.Camera();
  private brush: T.ShaderMaterial;
  private readonly size = window.matchMedia('(pointer: coarse)').matches ? 1024 : 1536;
  constructor(private scene: T.Object3D, track: T.Texture, private shared: Shared, {earth,ash}: Look['wound'], private height: (x: number, z: number) => number) {
    this.brush = new T.ShaderMaterial({
      glslVersion:T.GLSL3, depthTest:false, depthWrite:false, blending:T.NoBlending,
      uniforms:{ noise:shared.noise, track:{ value:track }, middle:{ value:new T.Vector3() }, cold:{ value:0 } },
      vertexShader:`out vec2 at2; void main(){ at2=vec2(position.x,-position.y)*${REACH}; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader:`
        in vec2 at2;
        layout(location=0) out vec4 ground;
        layout(location=1) out vec4 ember;
        uniform sampler2D track, noise;
        uniform vec3 middle;
        uniform float cold;
        vec2 spot(vec2 p){ p=fract(p*vec2(.1031,.1030)+.17); p+=dot(p,p.yx+33.33); return fract((p.xx+p.yx)*p.xy*vec2(7.3,11.9)); }
        // Distance to the nearest seam between cracked plates.
        float seams(vec2 p){
          vec2 cell=floor(p), f=fract(p), nearest=vec2(0.); float best=9., seam=9.;
          for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
            vec2 r=vec2(i,j)+spot(cell+vec2(i,j))-f; float d=dot(r,r);
            if(d<best){ best=d; nearest=r; }
          }
          for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
            vec2 r=vec2(i,j)+spot(cell+vec2(i,j))-f, gap=r-nearest;
            if(dot(gap,gap)>.0001) seam=min(seam,dot((nearest+r)*.5,normalize(gap)));
          }
          return seam;
        }
        // The shape of the ground, in parts of the radius.
        float relief(vec2 p, vec3 wide, vec3 close){
          float r=length(p)+(wide.r-.5)*.07, bump=(close.g-.5)*.05+(close.b-.5)*.028;
          if(cold>.5){
            float ring=sin(r*52.)*.5+.5;
            return -.2*(1.-smoothstep(.05,.24,r))+.05*exp(-pow((r-.27)*20.,2.))+ring*.02*smoothstep(.96,.7,r)*smoothstep(.2,.34,r)+.035*exp(-pow((r-.95)*26.,2.))+bump*.6;
          }
          float bowl=smoothstep(.05,.36,r), steps=floor(bowl*4.+.5*wide.g)/4.;
          return -.34*(1.-mix(bowl,steps,.55))+.12*exp(-pow((r-.4)*13.,2.))+.035*exp(-pow((r-.62)*11.,2.))+bump*(1.2-.5*smoothstep(.5,1.,r));
        }
        float at(vec2 p){
          vec2 q=middle.xy+p*middle.z;
          return relief(p,texture2D(noise,q/13.7+.37).rgb,texture2D(noise,q/3.3+.11).rgb);
        }
        void main(){
          vec2 mapXZ=middle.xy+at2*middle.z, p=at2;
          float r=length(p);
          ground=ember=vec4(0.);
          if(r>${REACH}) return;
          vec3 wide=texture2D(noise,mapXZ/13.7+.37).rgb, close=texture2D(noise,mapXZ/3.3+.11).rgb;
          float angle=atan(p.y,p.x);
          // Rays of soot that reach the rim of the blast and a little beyond.
          vec2 spoke=vec2(cos(angle),sin(angle));
          float rays=texture2D(noise,spoke*.62+vec2(r*.05,.3)).r*.62+texture2D(noise,spoke*1.9+vec2(.5,r*.09)).g*.38;
          float edge=cold>.5 ? .985+(close.r-.5)*.03 : .93+(rays-.5)*.42+(close.r-.5)*.07;
          float inside=1.-smoothstep(edge-(cold>.5 ? .035 : .16),edge,r);
          if(inside<.01) return;
          float e=.55/middle.z, h=at(p);
          vec2 fall=vec2(at(p+vec2(e,0.))-at(p-vec2(e,0.)),at(p+vec2(0.,e))-at(p-vec2(0.,e)));
          float light=clamp(1.+dot(fall,vec2(.8,-.6))*13.,.22,2.1)*(1.+min(h,0.)*1.5);
          vec3 soil=texture2D(track,mapXZ/6.3).rgb;
          vec3 bare=${glsl(earth)}*(.36+1.3*dot(soil,vec3(.3333)))*(.8+.36*close.r), soot=${glsl(ash)};
          vec3 c; float glow, cover;
          float seam=seams(p*mix(8.5,6.,cold)+(wide.gb-.5)*1.1), split=1.-smoothstep(.0,.05+.03*close.g,seam);
          if(cold>.5){
            // Dark glass, a shade lighter on every ripple, and a pale brim.
            float wave=r+(wide.r-.5)*.07, ripple=sin(wave*52.)*.5+.5;
            vec3 glass=mix(vec3(.01,.018,.03),vec3(.045,.08,.115),wide.g*.6+close.b*.4);
            c=mix(glass,vec3(.2,.27,.32),ripple*ripple*.62*smoothstep(.24,.4,r)*(.45+.8*close.g));
            c=mix(c,vec3(.42,.42,.4)*(.5+close.g),smoothstep(.88,.95,r)*.72);
            c*=1.-split*.8*smoothstep(.2,.34,r);
            // Burns that branch outwards like lightning: few trunks close to
            // the middle, more and finer ones on the way to the brim.
            float drift=(texture2D(noise,spoke*.23+vec2(r*.42,.1)).r-.5)*2.6+(texture2D(noise,spoke*.7+vec2(.3,r*1.3)).g-.5)*.8;
            float a1=angle*1.4324+drift*(.35+r), a2=angle*3.3423+drift*3.1*r+1.7, a3=angle*7.6394+drift*6.*r+.4;
            float w=.010/(r+.05);
            float vein=(1.-smoothstep(0.,w*1.5,abs(fract(a1)-.5)/1.4324*.6))*smoothstep(.2,.3,r)*smoothstep(1.,.72,r);
            vein=max(vein,(1.-smoothstep(0.,w,abs(fract(a2)-.5)/3.3423*.6))*smoothstep(.36,.5,r)*smoothstep(.98,.75,r)*.85);
            vein=max(vein,(1.-smoothstep(0.,w*.7,abs(fract(a3)-.5)/7.6394*.6))*smoothstep(.58,.7,r)*smoothstep(.97,.82,r)*.65);
            float core=1.-smoothstep(.06,.2,r+(wide.b-.5)*.08);
            glow=max(vein,max(core,split*.6*smoothstep(.62,.3,r)));
            c=mix(c,vec3(.6,.72,.8),vein*.42);
            c=mix(c,vec3(.02,.03,.045),core*.7);
            cover=inside*.97;
          } else {
            // Glassy black bowl, grey ash on the rim, bare burnt earth further out.
            float bowl=1.-smoothstep(.34,.46,r+(close.r-.5)*.05), rim=exp(-pow((r-.43+(wide.g-.5)*.05)*12.,2.));
            c=mix(bare*.62,soot*1.5+bare*.1,clamp(.34+(rays-.42)*2.1+smoothstep(.75,.4,r)*.45,0.,.96));
            c=mix(c,vec3(.33,.29,.25)*(.5+close.g*.8),rim*.62);
            c=mix(c,vec3(.024,.022,.021)*(.7+close.b),bowl*.92);
            float lake=1.-smoothstep(.1,.19,r+(wide.b-.5)*.1+(close.g-.5)*.04);
            split*=smoothstep(.86,.42,r+(wide.g-.5)*.3)*smoothstep(.25,.5,wide.b+.12);
            c*=1.-split*.75;
            glow=max(lake*(.62+.5*close.b),split*.9);
            cover=inside*mix(.9,.98,bowl);
          }
          ground=vec4(sqrt(clamp(c*light,0.,1.)),cover);
          ember=vec4(glow,close.r*.6+wide.r*.4,wide.g,1.);
        }`,
    });
    const all = new T.Mesh(new T.PlaneGeometry(2,2),this.brush);
    all.frustumCulled = false;
    this.stage.add(all);
  }

  private mark(): Mark {
    const sheet = new T.WebGLRenderTarget(this.size,this.size,{ count:2, depthBuffer:false });
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ ...this.shared, ground:{ value:sheet.textures[0] }, ember:{ value:sheet.textures[1] }, middle:{ value:new T.Vector3() }, age:{ value:0 }, cold:{ value:0 }, fade:{ value:0 } },
      vertexShader: fogVertex + `
        void main(){
          mapXZ=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position.z-=position.y>.06 ? .006*gl_Position.w : 0.;
        }`,
      fragmentShader: fogFragment + `
        uniform sampler2D ground, ember, noise;
        uniform vec3 middle;
        uniform float age, cold, fade;
        void main(){
          vec2 uv=(mapXZ-middle.xy)/(middle.z*${(REACH*2).toFixed(3)})*vec2(1.,-1.)+.5;
          vec4 a=texture2D(ground,uv);
          float cover=a.a*fade;
          if(cover<.01) discard;
          vec3 b=texture2D(ember,uv).rgb;
          // The finest grain comes from close by, however large the picture is.
          vec3 c=a.rgb*a.rgb*(.86+.28*texture2D(noise,mapXZ/1.9+.23).r);
          float cool=cold>.5 ? .85*exp(-age*.045) : exp(-age*.034);
          // The melted rock forms a dark skin that breaks up as it cools.
          float skin=smoothstep(.2,.75,b.g+cool*.5-.15);
          float heat=b.r*cool*mix(skin,1.,smoothstep(.75,1.,cool));
          heat*=.88+.12*sin(age*2.1+b.b*19.);
          vec3 fire=cold>.5 ? mix(vec3(.01,.12,.62),vec3(.4,.95,1.),smoothstep(.25,.95,heat)) : mix(vec3(.55,.045,.004),vec3(1.,.62,.16),smoothstep(.3,1.,heat));
          c=veil(c+fire*smoothstep(.03,.6,heat)*1.35);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          gl_FragColor=vec4(gl_FragColor.rgb*cover,cover);
        }`,
    });
    const mesh = new T.Mesh(ring(SIDE,0,REACH),paint);
    // Over the soot of smaller rounds, beneath the water and every shadow.
    mesh.renderOrder = -3.4;
    mesh.frustumCulled = mesh.visible = false;
    this.scene.add(mesh);
    return { mesh, sheet, x:NaN, z:NaN, radius:0, cold:false, asked:0, start:Infinity, done:0, shown:0 };
  }

  // The one for this place, begun at this moment if it has to be.
  private at(x: number, z: number, radius: number, cold: boolean, now: number) {
    let mark = this.marks.find(m => m.x === x && m.z === z && m.radius === radius && m.cold === cold && (m.start === Infinity || now < m.start+1));
    if (mark) { mark.asked = now; return mark; }
    const gone = (m: Mark) => isNaN(m.x) || now > (m.start < Infinity ? m.start+GONE : m.asked+2);
    mark = this.marks.find(gone);
    if (!mark && this.marks.length < LIMIT) this.marks.push(mark = this.mark());
    mark ??= this.marks.reduce((a,b) => b.start < a.start ? b : a);
    mark.mesh.visible = false;
    return Object.assign(mark,{ x, z, radius, cold, asked:now, start:Infinity, done:0, shown:0 });
  }

  // Somewhere a warhead is about to come down.
  await(x: number, z: number, radius: number, cold: boolean, now: number) { this.at(x,z,radius,cold,now); }

  add(x: number, z: number, radius: number, cold: boolean, now: number) {
    const mark = this.at(x,z,radius,cold,now), {mesh} = mark, at = mesh.geometry.attributes.position, n = SIDE+1, {uniforms} = mesh.material;
    for (let i=0;i<at.count;i++) {
      const u = x+((i%n)/SIDE*2-1)*REACH*radius, v = z+(Math.floor(i/n)/SIDE*2-1)*REACH*radius;
      at.setXYZ(i,u,this.height(u,v)+.035,v);
    }
    at.needsUpdate = true;
    uniforms.middle.value.set(x,z,radius);
    uniforms.cold.value = Number(cold);
    mark.start = now;
  }

  // One square of whatever is being worked on, three when it is late. Tells
  // whether there was anything to do.
  paint(renderer: T.WebGLRenderer) {
    const mark = this.marks.find(m => m.done < PARTS*PARTS && !isNaN(m.x) && m.start < Infinity) ?? this.marks.find(m => m.done < PARTS*PARTS && !isNaN(m.x));
    if (!mark) return false;
    const {sheet} = mark, step = Math.ceil(this.size/PARTS), {uniforms} = this.brush, clear = renderer.autoClear;
    uniforms.middle.value.set(mark.x,mark.z,mark.radius);
    uniforms.cold.value = Number(mark.cold);
    renderer.autoClear = false;
    sheet.scissorTest = true;
    for (let i=0;i<(mark.start < Infinity ? 3 : 1) && mark.done < PARTS*PARTS;i++) {
      sheet.scissor.set(mark.done%PARTS*step,Math.floor(mark.done/PARTS)*step,step,step);
      mark.done++;
      renderer.setRenderTarget(sheet);
      renderer.render(this.stage,this.lens);
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = clear;
    return true;
  }

  // While a mission loads, everything is built and drawn once without being
  // seen. The first warhead would hold up the picture otherwise.
  warm(renderer: T.WebGLRenderer) {
    const mark = this.mark();
    this.marks.push(mark);
    Object.assign(mark,{ x:0, z:0, radius:1 });
    this.paint(renderer);
    mark.x = NaN;
    mark.done = 0;
    mark.mesh.visible = true;
  }

  // The place smoulders for the better part of a minute.
  update(now: number, smoke: (x: number, z: number, cold: boolean) => void) {
    const puff = now-this.last > .16 || now < this.last;
    if (puff) this.last = now;
    for (const mark of this.marks) {
      const {mesh,x,z,radius,cold,start} = mark, age = now-start, {uniforms} = mesh.material;
      if (puff && age > 5 && age < 55 && Math.random() < 1-age/60) {
        const a = Math.random()*6.283, d = radius*.75*Math.sqrt(Math.random());
        smoke(x+Math.cos(a)*d,z+Math.sin(a)*d,cold);
      }
      mesh.visible = age >= 0 && age < GONE && mark.done === PARTS*PARTS;
      if (!mesh.visible) continue;
      mark.shown ||= now;
      uniforms.age.value = age;
      uniforms.fade.value = clamp((now-mark.shown)*4+(mark.shown-start < .05 ? 1 : 0),0,1)*(1-smooth((age-FRESH)/(GONE-FRESH)));
    }
  }

  dispose() { for (const {sheet} of this.marks) sheet.dispose(); this.brush.dispose(); }
}
export const smooth = (t: number) => { const k = clamp(t,0,1); return k*k*(3-2*k); };
