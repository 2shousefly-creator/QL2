import * as T from 'three';
import { ART } from './arsenal';
import { glsl, type Look, type Rgb } from './biomes';
import { fogFragment, fogVertex, type Shared } from './terrain';

// What a fight leaves on the ground: soot, craters, furrows and bullet marks.
// Each heals on its own within half a minute. The sheet comes from
// art/awaken/vfx/scars.py and holds height, soot and bare earth.
const TILES = { scorch: [0,3], site: [3,1], crater: [4,4], furrow: [8,4], pocks: [12,2], pit: [14,2] } as const;
export type Scar = keyof typeof TILES;
// Bullets mark the ground far more often than shells, so they have a pool of
// their own and never push out a crater.
const LARGE = 300, SMALL = 140, MAX = LARGE+SMALL;
// Seconds a mark stays as it is, and until it has faded away completely.
const FRESH = 7, GONE = 30;
const ALONG: ReadonlySet<Scar> = new Set<Scar>(['furrow','pocks']);

let sheet: Promise<T.Texture> | null = null;
export function loadScars() {
  return sheet ??= (async () => {
    const image = new Image();
    image.src = '/games/awaken/vfx/scars.webp'+ART;
    await image.decode();
    const map = new T.Texture(image);
    map.format = T.RedFormat;
    map.flipY = false;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  })().catch(reason => { sheet = null; throw reason; });
}

export class Scars {
  private geo = new T.InstancedBufferGeometry();
  // Middle and height of the ground, then half the size and the bearing.
  private place = this.attribute('place',4);
  private form = this.attribute('form',2);
  // Tile, strength and birth.
  private life = this.attribute('life',3);
  // Fall of the ground to the east and to the south.
  private slope = this.attribute('slope',2);
  private next = [0,0];
  private kinds: (Scar | null)[] = Array.from({length:MAX},() => null);
  private now = { value:0 };

  private attribute(name: string, size: number) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(MAX*size),size);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name,attr);
    return attr;
  }

  constructor(scene: T.Object3D, sheet: T.Texture, track: T.Texture, shared: Shared, {earth,ash}: Look['wound'], private height: (x: number, z: number) => number) {
    this.geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1, 1,0,-1, -1,0,1, 1,0,1],3));
    this.geo.setIndex([0,2,1,1,2,3]);
    this.geo.instanceCount = MAX;
    const tone = (c: Rgb) => glsl(c);
    const mat = new T.ShaderMaterial({
      transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ ...shared, scars:{value:sheet}, track:{value:track}, now:this.now },
      vertexShader: fogVertex + `
        attribute vec4 place;
        attribute vec3 life;
        attribute vec2 form, slope;
        uniform float now;
        varying vec2 at;
        varying vec3 state;
        varying vec4 turn;
        void main(){
          float s=sin(place.w), c=cos(place.w), m=sign(form.x), age=now-life.z, fade=(1.-smoothstep(${FRESH}.,${GONE}.,age))*step(0.,age);
          state=vec3(life.y*fade,age,life.x);
          // Sizes of nought keep unused marks off the screen.
          vec2 q=position.xz*form*step(.004,state.x);
          vec2 p=vec2(-q.x*c-q.y*s,q.x*s-q.y*c);
          mapXZ=place.xy+p;
          at=(vec2(mod(life.x,4.),floor(life.x*.25))+position.xz*.5+.5)*.25;
          turn=vec4(-c*m,-s,s*m,-c);
          float rise=place.z+dot(p,slope);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(mapXZ.x,rise+.03,mapXZ.y,1.);
          // A hill is rougher than this flat mark. Let it win over the bumps.
          gl_Position.z-=place.z>.01 ? .006*gl_Position.w : 0.;
        }`,
      fragmentShader: fogFragment + `
        uniform sampler2D scars, track, noise;
        varying vec2 at;
        varying vec3 state;
        varying vec4 turn;
        float sheet(vec2 p, float layer){ return texture2D(scars,vec2(p.x,(p.y+layer)/3.)).r; }
        void main(){
          float soot=sheet(at,1.), bare=sheet(at,2.), h=sheet(at,0.), k=state.x;
          if(soot+bare<.012) discard;
          // The sun stands low in the west, a little to the south.
          vec2 east=vec2(${(1.6/1024).toFixed(6)},0.), south=east.yx;
          vec2 fall=vec2(sheet(at+east,0.)-sheet(at-east,0.),sheet(at+south,0.)-sheet(at-south,0.));
          vec2 lean=vec2(fall.x*turn.x+fall.y*turn.y,fall.x*turn.z+fall.y*turn.w);
          float light=clamp(1.+dot(lean,vec2(.8,-.6))*4.6,.3,1.75)*(1.+min(h-.5,0.)*1.15);
          vec3 grit=texture2D(noise,mapXZ/3.1).rgb;
          vec3 earth=texture2D(track,mapXZ/6.3).rgb;
          earth=${tone(earth)}*(.42+1.45*dot(earth,vec3(.3333)))*(.86+.28*grit.r);
          float burnt=clamp(soot*k*(.82+.36*grit.g),0.,.94), dug=smoothstep(.1,.55,bare+(grit.b-.5)*.2)*min(1.,k*1.15);
          // Freshly burnt ground glimmers for a few seconds.
          float hot=state.z<2.5 ? .55 : state.z<7.5 ? .4 : state.z>13.5 ? .22 : 9.;
          vec2 vein=texture2D(noise,mapXZ/2.3+.2).gb;
          float ember=exp(-state.y*hot)*smoothstep(.5,.95,soot)*smoothstep(.13,.02,abs(vein.x-.5))*smoothstep(.4,.62,vein.y);
          vec3 c=earth*light*dug*(1.-burnt)+${tone(ash)}*light*burnt;
          float cover=1.-(1.-dug)*(1.-burnt);
          c=veil(c/max(cover,.001)+vec3(.9,.17,.02)*ember*k);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          gl_FragColor=vec4(gl_FragColor.rgb*cover,cover);
        }`,
    });
    const mesh = new T.Mesh(this.geo,mat);
    mesh.frustumCulled = false;
    // Beneath the water, and beneath every shadow.
    mesh.renderOrder = -3.5;
    scene.add(mesh);
  }

  update(time: number) { this.now.value = time; }

  // `size` is the full width of the mark. Furrows and bullet marks run along
  // the bearing of the round. A second hit on the same spot renews the old
  // mark, so that a long siege does not stack up black discs.
  add(kind: Scar, x: number, z: number, size: number, power = 1, bearing: number | null = null, delay = 0) {
    const {place,form,life,slope,kinds} = this, time = this.now.value+delay, small = kind === 'pocks';
    const from = small ? LARGE : 0, count = small ? SMALL : LARGE, half = size*.5;
    for (let i=from;i<from+count;i++) {
      if (kinds[i] !== kind || time-life.getZ(i) > GONE*.6) continue;
      const old = form.getY(i), near = old*(kind === 'scorch' ? .55 : .42);
      if ((place.getX(i)-x)**2+(place.getY(i)-z)**2 > near*near || old < half*.62) continue;
      const grown = Math.min(1.35,Math.max(1,half/old)*1.02);
      if (old*grown < half*1.3) form.setXY(i,form.getX(i)*grown,old*grown);
      life.setY(i,Math.min(1,Math.max(life.getY(i),power)+.06));
      // Small rounds keep an old mark alive without setting it on fire again.
      life.setZ(i,power > .6 ? time : Math.max(life.getZ(i),time-FRESH));
      this.touch();
      return;
    }
    const lane = Number(small), i = from+this.next[lane]++ % count, [first,variants] = TILES[kind];
    const turn = kind === 'site' ? Math.PI : ALONG.has(kind) && bearing != null ? bearing : Math.random()*6.283;
    const high = this.height(x,z), d = Math.max(.3,half*.5);
    kinds[i] = kind;
    place.setXYZW(i,x,z,high,turn);
    form.setXY(i,half*(Math.random() < .5 && kind !== 'site' ? -1 : 1),half);
    life.setXYZ(i,first+Math.floor(Math.random()*variants),power,time);
    slope.setXY(i,high ? (this.height(x+d,z)-this.height(x-d,z))/(2*d) : 0,high ? (this.height(x,z+d)-this.height(x,z-d))/(2*d) : 0);
    this.touch();
  }

  // The wound of a superweapon takes the place of all the others.
  wipe(x: number, z: number, radius: number) {
    for (let i=0;i<MAX;i++) if ((this.place.getX(i)-x)**2+(this.place.getY(i)-z)**2 < radius*radius) { this.life.setY(i,0); this.kinds[i] = null; }
    this.touch();
  }

  private touch() { for (const attr of [this.place,this.form,this.life,this.slope]) attr.needsUpdate = true; }
}
