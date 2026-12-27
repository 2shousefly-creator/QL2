import * as T from 'three';
import { STRIKE_WARNING, clamp, type Point } from './arsenal';
import type { Battle } from './battle';

// Where a superweapon is about to hit, painted on the ground like the picture
// of a targeting computer: the radius of the blast with a scale of bearings,
// a hazard band, brackets that close in and lock, a radar sweep and the
// seconds that are left. The player sees the same one while taking aim.
const REACH = 1.3, CELLS = 60, LIMIT = 4;
// Half the side of the brackets once they have locked, as a part of the radius.
export const LOCK = .27;
const HOSTILE = new T.Color(1,.17,.09), OWN = new T.Color(1,.7,.18);
export type Aim = Point & { radius: number; space: boolean };

export class Strikes {
  private marks: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private used = 0;

  constructor(private scene: T.Scene, private field: Battle['field'], private sea: number) {}

  private mark() {
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false,
      uniforms:{ clock:{ value:0 }, left:{ value:1 }, aim:{ value:0 }, space:{ value:0 }, tint:{ value:new T.Color() } },
      vertexShader:`varying vec2 at; void main(){ at=uv*2.-1.; at.y=-at.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        uniform float clock, left, aim, space;
        uniform vec3 tint;
        varying vec2 at;
        float px;
        float line(float d,float w){ return 1.-smoothstep(w,w+px*1.4,abs(d)); }
        float band(float d,float a,float b){ return smoothstep(a-px,a,d)*(1.-smoothstep(b,b+px,d)); }
        void main(){
          vec2 p=at*${REACH.toFixed(2)}, q=abs(p);
          float d=length(p);
          px=fwidth(p.x)+fwidth(p.y);
          px*=.6;
          float turn=fract(atan(p.x,-p.y)/6.28318+1.), inside=1.-smoothstep(1.-px,1.,d);
          float gone=1.-left, secs=left*${STRIKE_WARNING.toFixed(1)}, live=1.-aim;
          float last=live*step(secs,3.), strobe=mix(1.,.55+.45*step(.5,fract(secs*4.)),last);
          float along=max(q.x,q.y), across=min(q.x,q.y);

          // The ground inside, darker red the closer it gets.
          float fill=inside*(.07+.12*gone*live+.12*smoothstep(.45,1.,d));
          vec2 g=abs(fract(p*6.+.5)-.5)/6.;
          float grid=line(min(g.x,g.y),.0004)*inside*.2*(1.-smoothstep(.5,1.,d));
          float tail=fract(clock*.32-turn);
          float sweep=(exp(-tail*8.)*.34+line(tail*d*6.28,.006)*.6)*inside*step(.3,d);
          float beat=1.-fract(clock*(.55+gone*1.3));
          float pulse=exp(-abs(d-beat)*46.)*.55*inside*live;

          // Rings and the scale of bearings.
          float rings=line(d-.5,.0014)*.5+line(d-.75,.0014)*.45+line(d-1.,.0055)+line(d-.985,.0012)*.6;
          float fine=abs(fract(turn*72.+.5)-.5)/72.*6.28*d, wide=abs(fract(turn*12.+.5)-.5)/12.*6.28*d;
          float ticks=line(fine,.0014)*band(d,.95,.978)*.8+line(wide,.0032)*band(d,.915,.978);

          // Hazard stripes in four slowly turning arcs.
          float spin=turn+clock*.018, arc=smoothstep(.445,.435,abs(fract(spin*4.)-.5));
          float stripe=smoothstep(.42,.5,abs(fract(spin*92.+d*14.)-.5)*2.);
          float hazard=band(d,1.022,1.062)*arc*(.16+.84*stripe);

          // The clock: one cell after the other goes out.
          float cell=smoothstep(.4,.36,abs(fract(turn*${CELLS}.)-.5));
          float count=band(d,1.09,1.122)*cell*live*(.13+.87*step(floor(turn*${CELLS}.)/${CELLS}.+.0001,left));

          // Hairs, and four pointers from outside.
          float hair=line(across,.0013)*band(d,.36,1.2)*.7+line(across,.0032)*band(d,.36,.42);
          float tip=(1.-smoothstep(0.,px,across-(along-1.15)*.6))*band(along,1.15,1.22);

          // Brackets come in from outside, stop with a click and stay.
          float lock=mix(1.-pow(1.-clamp(gone*4.4,0.,1.),3.),1.,aim), h=mix(1.24,${LOCK},lock);
          float corner=line(along-h,.0062)*(1.-smoothstep(h+.0062,h+.0062+px,along))*step(h*.6,across);
          corner=max(corner,line(along-h*1.12,.0014)*step(h*.86,across)*.8);
          corner*=.75+.25*step(.5,fract(clock*mix(1.4,5.,last)));

          // What is coming: the trefoil of a warhead or the lattice of an array.
          float s=.5, ds=d/s; vec2 qs=q/s; px/=s;
          float leaf=smoothstep(.255,.245,abs(fract(turn*3.+.5)-.5));
          float atom=band(ds,.085,.225)*leaf+1.-smoothstep(.048,.048+px,ds)+line(ds-.27,.005);
          float hex=max(qs.x*.866+qs.y*.5,qs.y);
          float array=line(hex-.225,.008)+line(hex-.13,.006)+line(abs(fract(turn*6.+.5)-.5)/6.*6.28*ds,.005)*band(hex,.13,.225)+1.-smoothstep(.042,.042+px,ds);
          float glyph=mix(atom,array,space);

          float hot=clamp(corner*.8+glyph*.25+tip*.4,0.,1.);
          float a=(fill+grid+sweep+pulse+rings*.95+ticks+hazard*.95+count+hair+tip+corner+glyph*.85)*strobe;
          if(a<.012) discard;
          // A little shade under the lines keeps them readable on snow and sand.
          vec3 c=mix(tint,vec3(1.,.96,.88),hot*.55);
          c*=mix(.62,1.,clamp(a*1.6,0.,1.));
          gl_FragColor=vec4(c,min(a,.96));
        }`,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(2,2,44,44).rotateX(-Math.PI/2),paint);
    mesh.renderOrder = -1.3;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.marks.push(mesh);
    return mesh;
  }

  // Lies on hills and on the water alike.
  private lay(mesh: T.Mesh<T.PlaneGeometry>, {x,z}: Point, radius: number) {
    const key = `${x.toFixed(2)},${z.toFixed(2)},${radius}`;
    if (mesh.name === key) return;
    mesh.name = key;
    const at = mesh.geometry.attributes.position as T.BufferAttribute, n = Math.round(Math.sqrt(at.count)), {field,sea} = this;
    for (let i=0;i<at.count;i++) {
      const u = x+((i%n)/(n-1)*2-1)*REACH*radius, v = z+(Math.floor(i/n)/(n-1)*2-1)*REACH*radius;
      at.setXYZ(i,u,field.afloat(u,v) ? Math.max(sea+.16,.05) : field.height(u,v)+.22,v);
    }
    at.needsUpdate = true;
  }

  private put(p: Point, radius: number, left: number, now: number, own: boolean, space: boolean, aim: boolean) {
    if (this.used >= LIMIT) return;
    const mesh = this.marks[this.used] ?? this.mark(), u = mesh.material.uniforms;
    this.used++;
    this.lay(mesh,p,radius);
    mesh.visible = true;
    u.clock.value = now;
    u.left.value = left;
    u.aim.value = Number(aim);
    u.space.value = Number(space);
    u.tint.value.copy(own ? OWN : HOSTILE);
  }

  draw(b: Battle, now: number, inView: (x: number, z: number) => boolean, aim: Aim | null) {
    this.used = 0;
    for (const mesh of this.marks) mesh.visible = false;
    const near = (p: Point, r: number) => [[0,0],[-1,0],[1,0],[0,-1],[0,1]].some(([i,j]) => inView(p.x+i*r,p.z+j*r));
    for (const a of b.actors) if (a.cast && a.kind === 'super' && a.cast.end > now && b.explored(a.cast) && near(a.cast,a.cast.radius))
      this.put(a.cast,a.cast.radius,clamp((a.cast.end-now)/STRIKE_WARNING,0,1),now,!a.side,a.faction === 'ld',false);
    if (aim) this.put(aim,aim.radius,1,now,true,aim.space,true);
  }
}
