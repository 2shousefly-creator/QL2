import * as T from 'three';
import { X, Z, type Point } from './arsenal';
import type { Look } from './biomes';
import type { Field } from './fields';
import { ARRIVAL, SPREAD, SWEEP, frontAt } from './gale';
import type { Blast } from './landscape';
import { fogFragment, fogVertex, type Shared } from './terrain';
import { COS, SIN, type View } from './view';

// The shock wave of a superweapon as it is seen from above: nobody sees the
// air, but everybody sees what it carries. It tears the soil off the ground
// and drives it outwards as a wall that boils, frays into tongues and sinks
// back behind the front. Over water that is spray, over snow it is powder.
//
// The wall is a volume. It is low, so the eye needs only a few steps to get
// through it, and those are taken on a small picture of the screen. That is
// laid over the land a little above the ground, where whatever is taller
// stands out of the dust. The finest grain comes in at that point.
const LIMIT = 3, LINGER = 2.4, HIGH = 6.4, LIFT = 1.5, GRID = 26, REACH = SPREAD*1.02;
// How many dots and steps it may take, for good devices and for weak ones.
const GRADES = [{ dots:72_000, steps:9 },{ dots:40_000, steps:8 },{ dots:27_000, steps:7 }] as const;

const linear = (hex: number) => new T.Color(hex);

export class Squall {
  private stage = new T.Scene();
  private lens = new T.Camera();
  private brush: T.ShaderMaterial;
  private canvas = new T.WebGLRenderTarget(8,8,{ depthBuffer:false });
  private sheets: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private grade = -1;
  private width = 0;
  private height = 0;
  private map: T.DataTexture;
  private paint: T.ShaderMaterial;
  private ready = false;

  constructor(private scene: T.Object3D, private field: Field, {soil,sea}: Pick<Look,'soil' | 'sea'>, shared: Shared, grain: T.Texture) {
    // One dot for every square metre: is it water?
    const w = X*2, h = Z*2, wet = new Uint8Array(w*h);
    if (field.wet) for (let j=0;j<h;j++) for (let i=0;i<w;i++) wet[j*w+i] = field.afloat(i-X+.5,j-Z+.5) ? 255 : 0;
    this.map = new T.DataTexture(wet,w,h,T.RedFormat);
    this.map.minFilter = this.map.magFilter = T.LinearFilter;
    this.map.unpackAlignment = 1;
    this.map.needsUpdate = true;
    this.brush = new T.ShaderMaterial({
      depthTest:false, depthWrite:false, transparent:true,
      blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ grain:{ value:grain }, wet:{ value:this.map }, view:{ value:new T.Vector4() }, blast:{ value:new T.Vector4() }, age:{ value:0 }, cold:{ value:0 }, steps:{ value:10 },
        dust:{ value:linear(soil.dust) }, dirt:{ value:linear(soil.dirt) }, sea:{ value:new T.Color(...sea.shallow) } },
      vertexShader:`uniform vec4 view; varying vec2 at; void main(){ at=position.xy*view.zw; gl_Position=vec4(position.xy,0.,1.); }`,
      // Lengths are in metres. `at` is the place on the screen seen from the
      // middle of it, and the eye looks down at a fixed angle. The last part
      // of `blast` is how far the front has come.
      fragmentShader:`
        precision highp float;
        uniform sampler2D grain, wet;
        uniform vec4 view, blast;
        uniform vec3 dust, dirt, sea;
        uniform float age, cold, steps;
        varying vec2 at;
        const vec3 EYE=vec3(0.,${SIN.toFixed(4)},${COS.toFixed(4)}), SUN=vec3(-.46,.66,.6);
        ${ARRIVAL}
        float noise(vec3 x){
          vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f);
          vec2 uv=(p.xy+vec2(37.,17.)*p.z)+f.xy;
          vec2 rg=texture2D(grain,(uv+.5)/256.).yx;
          return mix(rg.x,rg.y,f.z);
        }
        // Round heads with creases between them, like a cauliflower.
        float heads(vec3 q){ return abs(noise(q)*2.-1.)*.62+abs(noise(q*2.17+5.)*2.-1.)*.38; }
        void main(){
          vec2 foot=vec2(view.x+at.x,view.y-at.y/${SIN.toFixed(4)})-blast.xy;
          float R=blast.z, near=length(foot), far=near/R;
          if(far>${REACH.toFixed(2)}+.2 || far<.2) discard;
          vec2 dir=foot/near;
          // The front is torn: tongues race ahead where the ground is smooth.
          float lobe=noise(vec3(dir*2.7,1.7))*.6+noise(vec3(dir*7.3,4.2))*.4-.5;
          float knob=noise(vec3(dir*17.,blast.w*.06+2.));
          float front=blast.w*(1.+lobe*.16+(knob-.5)*.05), gap=front-near;
          if(gap<-10.) discard;
          float late=max(0.,age-arrival(min(far,${SPREAD.toFixed(1)}))), reach=min(far/${SPREAD.toFixed(1)},1.), power=1.-reach*reach;
          // Where next to nothing is left of it, nothing is worked out either.
          float calm=exp(-late*.95);
          if(late>${LINGER.toFixed(1)} || calm*(.1+power)<.06) discard;
          float water=texture2D(wet,(foot+blast.xy)/vec2(${2*X}.,${2*Z}.)+.5).r;
          float tall=(1.1+${(HIGH-1.1).toFixed(1)}*pow(1.-reach,.7))*mix(1.,.8,water)*(.68+.64*knob), tail=smoothstep(8.,16.,gap);
          float top=tall*mix(1.,.42,tail), leap=top/EYE.y/steps;
          float s=top/EYE.y-leap*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+age*37.);
          vec3 sum=vec3(0.); float left=1.;
          // What it carries: turned earth close by, fine dust further out.
          vec3 body=mix(mix(dirt,dust,.35+.65*smoothstep(.3,.75,reach)),vec3(.6,.67,.72)+sea*.12,water);
          body*=min(1.,.62/max(body.r,max(body.g,body.b)));
          float ember=exp(-age*2.4)*(1.-smoothstep(.3,.7,reach));
          vec3 glow=(cold>.5 ? vec3(.08,.4,1.) : vec3(1.1,.34,.06))*ember;
          for(int i=0;i<12;i++){
            if(s<0. || left<.04) break;
            vec3 p=vec3(foot.x,0.,foot.y)+EYE*s;
            float r=length(p.xz), x=front-r+p.y*.45;
            s-=leap;
            if(x<-2.4) continue;
            // A steep face that leans forward, a crest behind it and a long
            // low tail that sinks back to the ground.
            // The billows ride along, slower than the front, and turn over.
            vec2 way=p.xz/r;
            float ride=38.+r-.72*blast.w;
            vec3 q=vec3(way.x*ride,p.y*1.15-late*2.6,way.y*ride)*.3;
            float n=heads(q); x+=(n-.42)*4.2;
            if(x<-.5) continue;
            float h=tall*(smoothstep(-.6,2.2,x)*exp(-max(0.,x-2.)*.13)+.2*smoothstep(3.,9.,x)), y=p.y/h, d=(1.-y)*.95+n*1.25-.64;
            // Behind the crest it is torn into streaks along its way.
            d-=smoothstep(4.,13.,x)*(1.05-1.25*noise(vec3(way*31.,r*.055+3.)))*.62;
            if(d<.01) continue;
            float lit=d-((1.-y-.75/h)*.95+heads(q+SUN*.34)*1.25-.64);
            float sun=clamp(.26+lit*1.25+dot(way,SUN.xz)*.24*smoothstep(5.,0.,x)+(y-.5)*.4,.02,1.3)*(.42+.75*smoothstep(.04,.42,n));
            vec3 c=body*(vec3(.13,.15,.2)+vec3(1.12,1.,.86)*sun)+glow*(.2+n)*smoothstep(-1.,9.,x);
            float a=1.-exp(-min(d*2.2,1.)*leap*mix(3.4,.62,smoothstep(3.,15.,x))*calm*(.12+power));
            sum+=c*a*left; left*=1.-a;
          }
          float fade=smoothstep(${LINGER.toFixed(1)},${(LINGER-1.5).toFixed(1)},late)*smoothstep(${REACH.toFixed(2)},${(SPREAD*.84).toFixed(2)},far)*smoothstep(.2,.55,far);
          // Its shadow runs ahead of it, away from the sun.
          float shade=smoothstep(-tall*(.35+.95*max(0.,dot(dir,vec2(.8,-.6)))),1.,gap)*(1.-smoothstep(3.,14.,gap))*.5*(1.-water*.6);
          gl_FragColor=vec4(sum,1.-left*(1.-shade))*fade;
        }`,
    });
    const all = new T.Mesh(new T.PlaneGeometry(2,2),this.brush);
    all.frustumCulled = false;
    this.stage.add(all);
    this.paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ ...shared, map:{ value:this.canvas.texture }, texel:{ value:new T.Vector4() } },
      vertexShader: fogVertex + `void main(){ mapXZ=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: fogFragment + `
        uniform sampler2D map, noise;
        uniform vec4 texel;
        void main(){
          vec2 uv=gl_FragCoord.xy*texel.xy;
          if(texture2D(map,uv).a<.004) discard;
          vec3 grit=texture2D(noise,mapXZ/2.3+.4).rgb-.5; vec2 a=texel.zw*.95, b=a*vec2(1.,-1.);
          uv+=grit.rg*texel.zw*3.4;
          vec4 c=(texture2D(map,uv+a)+texture2D(map,uv-a)+texture2D(map,uv+b)+texture2D(map,uv-b))*.25;
          if(c.a<.01) discard;
          float n=grit.g*.55+grit.b*.45;
          float full=clamp(c.a+n*2.2*c.a*(1.-c.a),0.,1.);
          gl_FragColor=vec4(veil(c.rgb/c.a*(1.+n*.38)),1.);
          #include <colorspace_fragment>
          gl_FragColor=vec4(gl_FragColor.rgb*full,full);
        }`,
    });
  }

  private sheet(i: number) {
    if (!this.sheets[i]) {
      const mesh = this.sheets[i] = new T.Mesh(new T.PlaneGeometry(2,2,GRID,GRID).rotateX(-Math.PI/2),this.paint);
      // Over everybody on the ground, beneath smoke, rounds and aircraft.
      mesh.renderOrder = 3.2;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }
    return this.sheets[i];
  }
  // Follows the hills, so that nobody on top of one is swallowed from below.
  private lay(mesh: T.Mesh<T.PlaneGeometry>, {x,z}: Point, radius: number) {
    const key = `${x},${z},${radius}`;
    if (mesh.name === key) return;
    mesh.name = key;
    const at = mesh.geometry.attributes.position as T.BufferAttribute, n = GRID+1, size = REACH*radius+4;
    for (let i=0;i<at.count;i++) {
      const u = x+((i%n)/GRID*2-1)*size, v = z+(Math.floor(i/n)/GRID*2-1)*size;
      at.setXYZ(i,u,this.field.height(u,v)+LIFT,v);
    }
    at.needsUpdate = true;
  }

  // Which of the waves of late can still be seen.
  private seen(gales: readonly Blast[], now: number, view: View) {
    const w = view.width/view.scale/2, h = view.height/view.scale/SIN/2+HIGH;
    return gales.filter(g => {
      const age = now-g.at, d = Math.hypot(Math.max(0,Math.abs(g.x-view.x)-w),Math.max(0,Math.abs(g.z-view.z)-h));
      return age >= 0 && age < SWEEP+LINGER && d < g.radius*REACH;
    }).slice(-LIMIT);
  }

  draw(gales: readonly Blast[], cold: (g: Blast) => boolean, now: number, view: View, grade: number, renderer: T.WebGLRenderer) {
    for (const mesh of this.sheets) mesh.visible = false;
    const list = this.ready ? this.seen(gales,now,view) : [{ x:view.x, z:view.z, radius:1, at:now-.5 }];
    if (!list.length) return;
    const {canvas,brush} = this, {dots,steps} = GRADES[Math.min(grade,GRADES.length-1)];
    if (grade !== this.grade || view.width !== this.width || view.height !== this.height) {
      const k = Math.min(1,Math.sqrt(dots/(view.width*view.height)));
      canvas.setSize(Math.ceil(view.width*k),Math.ceil(view.height*k));
      Object.assign(this,{ grade, width:view.width, height:view.height });
    }
    const u = brush.uniforms, clear = renderer.autoClear, buffer = renderer.getDrawingBufferSize(new T.Vector2());
    u.view.value.set(view.x+view.shakeX,view.z+view.shakeZ,view.width/view.scale/2,view.height/view.scale/2);
    u.steps.value = steps;
    renderer.setRenderTarget(canvas);
    renderer.setClearColor(0,0);
    renderer.clear();
    renderer.autoClear = false;
    list.forEach((g,i) => {
      u.blast.value.set(g.x,g.z,g.radius,frontAt(g.radius,now-g.at));
      u.age.value = now-g.at;
      u.cold.value = Number(cold(g));
      renderer.render(this.stage,this.lens);
      // One sheet is enough for all of them where they overlap.
      if (i && list.slice(0,i).some(o => o.x === g.x && o.z === g.z)) return;
      const mesh = this.sheet(i);
      this.lay(mesh,g,g.radius);
      mesh.visible = true;
    });
    renderer.autoClear = clear;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0,1);
    this.paint.uniforms.texel.value.set(1/buffer.x,1/buffer.y,1/canvas.width,1/canvas.height);
    if (!this.ready) {
      // Shown once while a mission loads, too small to be seen.
      this.ready = true;
      this.sheets[0].name = '';
    }
  }

  dispose() { this.canvas.dispose(); this.map.dispose(); this.brush.dispose(); this.paint.dispose(); }
}
