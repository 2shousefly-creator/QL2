import * as T from 'three';
import { COMMON, PULSE } from './forcefield';
import { COS, SIN } from './view';
import { POSED, POSE_HEAD, troupe, type Troupe } from './rig';

// Light that clings to the hull of a unit: a cool sheen on everybody the shield
// of a C4ISR covers, violet currents on whoever the jammer has switched off.
// The model is simply drawn a second time with the light instead of its paint,
// so it follows every plate, barrel and arm.
//
// Light alone is lost on the white paint of the League. What tells at a glance
// who is covered is a bright line round the whole figure with a glow outside
// it. For that the figures are first drawn into a mask, each with a number of
// its own, and a card in front of each unit looks up how far the edge is.
export type Coat = {
  ward: number; shock: number; hit: number; at: number;
  // The middle and radius of the shield it stands in.
  x: number; z: number; far: number;
};

// So many units can wear a line at the same time.
const MOST = 240;

export class Sheaths {
  private clock = { value:0 };
  private copies = new Map<T.InstancedMesh, Troupe & { home: T.InstancedBufferAttribute }>();
  private power = new T.Color();
  private paint: T.ShaderMaterial;
  private figures = new T.Scene();
  private ids: T.ShaderMaterial;
  private mask = new T.WebGLRenderTarget(1,1,{ minFilter:T.NearestFilter, magFilter:T.NearestFilter, generateMipmaps:false });
  private pixel = { value:new T.Vector2() };
  private cards: T.Mesh;
  private rows: T.InstancedBufferAttribute[];
  private count = 0;
  private clear = new T.Color();

  constructor(private scene: T.Object3D, bones: { value: T.Texture }) {
    this.paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-4,
      blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ bones, clock:this.clock },
      vertexShader:POSE_HEAD+`
        attribute vec4 home;
        varying vec3 spot,facet,place,power;
        varying vec4 post;
        void main(){
          assume();
          vec4 q=${POSED};
          spot=q.xyz;
          facet=mat3(instanceMatrix)*(mat3(pose)*normal);
          place=(instanceMatrix*q).xyz;
          power=instanceColor;
          post=home;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*q;
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec3 spot,facet,place,power;
        varying vec4 post;
        ${COMMON}
        ${PULSE}
        float cloud(vec3 p){ float i=floor(p.y),f=p.y-i; return mix(grain(p.xz+i*17.3),grain(p.xz+(i+1.)*17.3),f*f*(3.-2.*f)); }
        void main(){
          vec3 n=normalize(facet);
          float edge=1.-clamp(abs(dot(n,vec3(0.,${SIN.toFixed(4)},${COS.toFixed(4)}))),0.,1.),rim=edge*edge*(.35+.65*edge);
          vec3 c=vec3(0.);
          float cover=0.;
          if(power.x>0.) {
            // The ring of light that leaves the post washes over the hull.
            float gone=(pulseAt(clock)-length(place.xz-post.xy)/max(1.,post.z))*post.z,wash=gone>0.?exp(-gone*1.5):exp(gone*5.);
            vec2 flat2=abs(n.y)>.6?spot.xz:abs(n.x)>abs(n.z)?spot.zy:spot.xy;
            vec3 cell=comb(flat2/.2);
            float mesh=1.-smoothstep(.04,.1+fwidth(flat2.x)*4.,cell.x),flare=power.z;
            float light=.1+.8*rim+wash*(.12+.5*edge)+flare*(.12+.6*rim+.3*mesh);
            c+=mix(vec3(.13,.5,1.),vec3(.75,.94,1.),clamp(rim*.4+wash*.35+flare*.5,0.,1.))*light*power.x;
            cover+=light*.8*power.x;
          }
          if(power.y>0.) {
            // Dead metal under a violet sheen, with thin currents creeping
            // over it. Whoever is only weakened keeps no more than the sheen.
            float full=smoothstep(.45,.9,power.y),t=clock*2.6+mod(post.w*1.37,9.),beat=floor(t),f=t-beat;
            float a=cloud(spot*.85+vec3(beat*3.7,beat*1.9,-beat*2.3)),b=cloud(spot*.85+vec3((beat+1.)*3.7,(beat+1.)*1.9,-(beat+1.)*2.3)),v=mix(a,b,f)+.1*(cloud(spot*6.)-.5);
            float ridge=1.-abs(2.*v-1.),vein=smoothstep(.955,.99,ridge),glow=smoothstep(.55,1.,ridge);
            float light=power.y*(.1+.95*rim)+full*(vein*.6+glow*glow*.24);
            c+=mix(vec3(.46,.24,1.),vec3(.95,.92,1.),clamp(vein*full+rim*.3,0.,1.))*light;
            cover+=light*.35+full*.3;
          }
          gl_FragColor=vec4(c,min(.75,cover));
        }`,
    });
    this.ids = new T.ShaderMaterial({
      uniforms:{ bones },
      vertexShader:POSE_HEAD+`
        attribute vec4 home;
        varying float own;
        void main(){
          assume();
          own=home.w;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*(${POSED});
        }`,
      fragmentShader:'varying float own;\nvoid main(){ float n=floor(own+.5); gl_FragColor=vec4(mod(n,256.)/255.,floor(n/256.)/255.,1.,1.); }',
    });
    // `spot` is the middle of the unit and how far its card reaches, `state`
    // its number, how well it is covered, how far it is switched off and how
    // hard it is being hit, `post` the shield it stands in.
    const geo = new T.InstancedBufferGeometry(), card = new T.PlaneGeometry(2,2);
    geo.index = card.index;
    geo.setAttribute('position',card.getAttribute('position'));
    this.rows = ['spot','state','post'].map(name => {
      const row = new T.InstancedBufferAttribute(new Float32Array(MOST*4),4).setUsage(T.DynamicDrawUsage);
      geo.setAttribute(name,row);
      return row;
    });
    this.cards = new T.Mesh(geo,new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ clock:this.clock, mask:{ value:this.mask.texture }, pixel:this.pixel },
      vertexShader:`
        attribute vec4 spot,state,post;
        varying vec4 power,home;
        varying vec3 seat;
        void main(){
          power=state;
          home=post;
          seat=spot.xyz;
          // Towards the camera, or the ground would hide its lower half.
          vec4 at=viewMatrix*vec4(spot.xyz,1.);
          gl_Position=projectionMatrix*(at+vec4(position.xy*spot.w,spot.w*1.3,0.));
        }`,
      fragmentShader:`
        uniform float clock;
        uniform sampler2D mask;
        uniform vec2 pixel;
        varying vec4 power,home;
        varying vec3 seat;
        ${PULSE}
        float own(vec2 p){ vec3 m=texture2D(mask,p).rgb; return step(.5,m.b)*step(abs(floor(m.r*255.+.5)+256.*floor(m.g*255.+.5)-power.x),.5); }
        void main(){
          vec2 p=gl_FragCoord.xy*pixel;
          float body=own(p),mid=0.,far=0.;
          for(int i=0;i<8;i++) {
            float a=float(i)*.78539816;
            mid+=own(p+vec2(cos(a+.2),sin(a+.2))*WIDE*2.3);
            far+=own(p+vec2(cos(a+.6),sin(a+.6))*WIDE*4.4);
          }
          // Nothing to see far outside and deep inside, which is most of a card.
          if(body+mid+far<.5||body+mid+far>16.5) discard;
          for(int i=0;i<10;i++) { float a=float(i)*.62831853; body+=own(p+vec2(cos(a),sin(a))*WIDE); }
          for(int i=0;i<6;i++) { float a=float(i)*1.0471976+.3; body+=own(p+vec2(cos(a),sin(a))*WIDE*.5); }
          // How much of what is around belongs to the unit: half of it right on
          // the edge. The line follows that and has no steps.
          body/=17.; mid*=.125; far*=.125;
          float gone=(pulseAt(clock)-length(seat.xz-home.xy)/max(1.,home.z))*home.z,wash=gone>0.?exp(-gone*.9):exp(gone*3.);
          float line=smoothstep(.03,.34,body)*(1.-smoothstep(.45,.95,body)),glow=mix(mid*.5+far*.34,(1.-mid)*.3+(1.-far)*.1,smoothstep(.35,.65,body));
          float ward=power.y*(1.-.8*power.z),shock=power.z;
          float w=(line*(.82+.3*wash)+glow*(.62+.5*wash))*(1.+.5*power.w)*ward,v=(line*.85+glow*.6)*shock;
          if(w+v<.004) discard;
          vec3 c=mix(vec3(.08,.42,1.),vec3(.62,.9,1.),clamp(line*(.8+.4*wash)+power.w*.4,0.,1.))*w+mix(vec3(.42,.16,1.),vec3(.86,.74,1.),clamp(line,0.,1.))*v;
          gl_FragColor=vec4(c,min(.92,(w+v)*.8));
        }`.replace(/WIDE/g,'pixel*reach').replace('uniform vec2 pixel;','uniform vec2 pixel;\n        uniform float reach;'),
    }));
    (this.cards.material as T.ShaderMaterial).uniforms.reach = this.reach;
    this.cards.frustumCulled = false;
    this.cards.renderOrder = 1.7;
    this.cards.visible = false;
    this.scene.add(this.cards);
  }
  // How wide the line is, in pixels of the picture.
  private reach = { value:2 };
  private size = new T.Vector2(1,1);
  private ratio = 1;

  resize(w: number, h: number, ratio: number) {
    this.size.set(Math.max(1,Math.floor(w*ratio)),Math.max(1,Math.floor(h*ratio)));
    this.mask.setSize(this.size.x,this.size.y);
    this.pixel.value.set(1/this.size.x,1/this.size.y);
    this.ratio = ratio;
  }

  begin(now: number) {
    this.count = 0;
    this.clock.value = now%600;
    for (const { mesh } of this.copies.values()) { mesh.visible = false; mesh.count = 0; }
  }
  add(source: T.InstancedMesh, matrix: T.Matrix4, base: number, coat: Coat, id: number, reach: number) {
    let copy = this.copies.get(source);
    if (!copy) {
      const made = troupe(source.geometry,this.paint,source.instanceMatrix.count);
      const home = new T.InstancedBufferAttribute(new Float32Array(source.instanceMatrix.count*4),4).setUsage(T.DynamicDrawUsage);
      made.mesh.geometry.setAttribute('home',home);
      made.mesh.renderOrder = 1.6;
      this.scene.add(made.mesh);
      // The same figures once more for the mask. They share every number.
      const figure = new T.InstancedMesh(made.mesh.geometry,this.ids,source.instanceMatrix.count);
      figure.instanceMatrix = made.mesh.instanceMatrix;
      figure.frustumCulled = false;
      figure.onBeforeRender = () => { figure.count = made.mesh.count; };
      this.figures.add(figure);
      this.copies.set(source,copy = { ...made, home });
    }
    const { mesh, address, home } = copy, i = mesh.count++;
    mesh.visible = true;
    address.setX(i,base);
    home.setXYZW(i,coat.x,coat.z,coat.far,id%65521+1);
    mesh.setColorAt(i,this.power.setRGB(coat.ward,coat.shock,coat.hit));
    mesh.setMatrixAt(i,matrix);
    if (this.count >= MOST) return;
    const [spot,state,post] = this.rows, n = this.count++, e = matrix.elements;
    spot.setXYZW(n,e[12],e[13]+reach*.22,e[14],reach);
    state.setXYZW(n,id%65521+1,coat.ward,coat.shock,coat.hit);
    post.setXYZW(n,coat.x,coat.z,coat.far,0);
  }
  // Everything added since `begin` goes to the graphics card.
  finish() {
    for (const { mesh, address, home } of this.copies.values()) if (mesh.count) for (const [attr,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor!,3],[address,1],[home,4]] as const) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,mesh.count*size);
      attr.needsUpdate = true;
    }
    this.cards.visible = !!this.count;
    (this.cards.geometry as T.InstancedBufferGeometry).instanceCount = this.count;
    if (this.count) for (const row of this.rows) { row.clearUpdateRanges(); row.addUpdateRange(0,this.count*4); row.needsUpdate = true; }
  }
  // Lets go of the mask until somebody wears a line.
  rest() { this.mask.dispose(); }

  // Before the picture itself: the mask the lines are taken from.
  render(renderer: T.WebGLRenderer, camera: T.Camera, zoom: number) {
    if (!this.count) return;
    this.reach.value = T.MathUtils.clamp(zoom/11,1.15,2.1)*this.ratio;
    for (const [i,{ mesh }] of [...this.copies.values()].entries()) this.figures.children[i].visible = mesh.visible;
    renderer.getClearColor(this.clear);
    const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.mask);
    renderer.setClearColor(0,0);
    renderer.render(this.figures,camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(this.clear,alpha);
  }
  dispose() {
    this.mask.dispose();
    this.ids.dispose();
    for (const figure of this.figures.children) (figure as T.InstancedMesh).dispose();
  }
}
