import * as T from 'three';
import { STRIKE_WARNING, clamp, type Point } from './arsenal';
import type { Battle } from './battle';

// Where a superweapon is about to hit, painted on the ground: one clean ring at
// the radius of the blast, an arc along it that runs out with the seconds, and
// a small cross in the middle. Nothing more, and nothing that moves over the
// units and buildings inside. The player sees the same one while taking aim.
const REACH = 1.12, LIMIT = 4;
// How far below the middle the seconds stand, as a part of the radius.
export const LOCK = .14;
const HOSTILE = new T.Color(1,.17,.09), OWN = new T.Color(1,.7,.18);
export type Aim = Point & { radius: number };

export class Strikes {
  private marks: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private used = 0;

  constructor(private scene: T.Scene, private field: Battle['field'], private sea: number) {}

  private mark() {
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false,
      uniforms:{ clock:{ value:0 }, left:{ value:1 }, aim:{ value:0 }, tint:{ value:new T.Color() } },
      vertexShader:`varying vec2 at; void main(){ at=uv*2.-1.; at.y=-at.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        uniform float clock, left, aim;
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
          float gone=1.-left, live=1.-aim, last=live*step(left*${STRIKE_WARNING.toFixed(1)},3.);
          float beat=mix(1.,.72+.28*cos(clock*12.566),last);

          // A breath of colour that gathers along the rim and leaves the middle free.
          float fill=inside*(.025+.16*smoothstep(.62,1.,d)*(.7+.3*gone*live));
          // The ring opens at the four points of the compass, where a short
          // stroke looks inwards.
          float cut=min(q.x,q.y), open=smoothstep(.055,.055+px,cut);
          float ring=line(d-1.,.0042)*.85*open+line(cut,.0036)*band(d,.945,1.03)*.9;
          // The time that is left, from the top round.
          float time=band(d,1.035,1.056)*live*mix(.14,.95,step(turn,left))*open;
          float cross=(line(cut,.003)*band(max(q.x,q.y),.022,.06)+1.-smoothstep(.008,.008+px,d))*.9;

          float a=(fill+ring+time+cross)*beat;
          if(a<.01) discard;
          // A little shade under the lines keeps them readable on snow and sand.
          vec3 c=mix(tint,vec3(1.,.95,.88),clamp(ring+time+cross,0.,1.)*.3);
          gl_FragColor=vec4(c,min(a,.9));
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

  private put(p: Point, radius: number, left: number, now: number, own: boolean, aim: boolean) {
    if (this.used >= LIMIT) return;
    const mesh = this.marks[this.used] ?? this.mark(), u = mesh.material.uniforms;
    this.used++;
    this.lay(mesh,p,radius);
    mesh.visible = true;
    u.clock.value = now;
    u.left.value = left;
    u.aim.value = Number(aim);
    u.tint.value.copy(own ? OWN : HOSTILE);
  }

  draw(b: Battle, now: number, inView: (x: number, z: number) => boolean, aim: Aim | null) {
    this.used = 0;
    for (const mesh of this.marks) mesh.visible = false;
    const near = (p: Point, r: number) => [[0,0],[-1,0],[1,0],[0,-1],[0,1]].some(([i,j]) => inView(p.x+i*r,p.z+j*r));
    for (const a of b.actors) if (a.cast && a.kind === 'super' && a.cast.end > now && b.explored(a.cast) && near(a.cast,a.cast.radius))
      this.put(a.cast,a.cast.radius,clamp((a.cast.end-now)/STRIKE_WARNING,0,1),now,!a.side,false);
    if (aim) this.put(aim,aim.radius,1,now,true,true);
  }
}
