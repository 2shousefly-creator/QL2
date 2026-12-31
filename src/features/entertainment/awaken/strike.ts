import * as T from 'three';
import { STRIKE_WARNING, clamp, type Point } from './arsenal';
import type { Battle } from './battle';
import { FOREWARNING } from './launcher';

// Where a superweapon is about to hit, painted on the ground: one clean ring at
// the radius of the blast, an arc along it that runs out with the seconds, and
// a small cross in the middle. Nothing more, and nothing that moves over the
// units and buildings inside. The player sees the same one while taking aim.
const REACH = 1.12, LIMIT = 10;
// How far below the middle the seconds stand, as a part of the radius.
export const LOCK = .14;
const HOSTILE = new T.Color(1,.17,.09), OWN = new T.Color(1,.7,.18);
// `foul` when some of the player's own would be caught in it.
export type Aim = Point & { radius: number; foul?: boolean };

export class Strikes {
  private marks: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private used = 0;

  constructor(private scene: T.Scene, private field: Battle['field'], private sea: number) {
    // The first one is ready before it is needed.
    this.mark().visible = false;
  }

  private mark() {
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false,
      uniforms:{ clock:{ value:0 }, left:{ value:1 }, aim:{ value:0 }, rush:{ value:0 }, tint:{ value:new T.Color() } },
      vertexShader:`varying vec2 at; void main(){ at=uv*2.-1.; at.y=-at.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        // How far this is a warning that lasts no more than a few seconds.
        uniform float clock, left, aim, rush;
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
          float gone=1.-left, live=1.-aim, last=live*max(rush,step(left*${STRIKE_WARNING.toFixed(1)},3.));
          float beat=mix(1.,.72+.28*cos(clock*mix(12.566,18.85,rush)),last);

          // A breath of colour that gathers along the rim and leaves the middle free.
          float fill=inside*(.025+.16*smoothstep(.62,1.,d)*(.7+.3*gone*live));
          // The ring opens at the four points of the compass, where a short
          // stroke looks inwards.
          float cut=min(q.x,q.y), open=smoothstep(.055,.055+px,cut);
          float ring=line(d-1.,.0042)*.85*open+line(cut,.0036)*band(d,.945,1.03)*.9;
          // The time that is left, from the top round.
          float time=band(d,1.035,1.056)*live*mix(.14,.95,step(turn,left))*open;
          float cross=(line(cut,.003)*band(max(q.x,q.y),.022,.06)+1.-smoothstep(.008,.008+px,d))*.9;

          // A second ring closes in on the middle and gets there with the missile.
          float close=rush*live*(line(d-left,.011)*.95+inside*smoothstep(left+.16,left,d)*step(left,d)*.2);
          fill+=rush*live*inside*.1;
          float a=(fill+ring*(1.+rush*.4)+time+cross+close)*beat;
          if(a<.01) discard;
          // A little shade under the lines keeps them readable on snow and sand.
          vec3 c=mix(tint,vec3(1.,.95,.88),clamp(ring+time+cross+close,0.,1.)*.3);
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

  private put(p: Point, radius: number, left: number, now: number, own: boolean, aim: boolean, rush = false) {
    if (this.used >= LIMIT) return;
    const mesh = this.marks[this.used] ?? this.mark(), u = mesh.material.uniforms;
    this.used++;
    this.lay(mesh,p,radius);
    mesh.visible = true;
    u.clock.value = now;
    u.left.value = left;
    u.aim.value = Number(aim);
    u.rush.value = Number(rush);
    u.tint.value.copy(own ? OWN : HOSTILE);
  }

  draw(b: Battle, now: number, inView: (x: number, z: number) => boolean, aim: Aim | null) {
    this.used = 0;
    for (const mesh of this.marks) mesh.visible = false;
    const near = (p: Point, r: number) => [[0,0],[-1,0],[1,0],[0,-1],[0,1]].some(([i,j]) => inView(p.x+i*r,p.z+j*r));
    for (const a of b.actors) if (a.cast && a.kind === 'super' && a.cast.end > now && (!a.side || b.explored(a.cast)) && near(a.cast,a.cast.radius))
      this.put(a.cast,a.cast.radius,clamp((a.cast.end-now)/STRIKE_WARNING,0,1),now,!a.side,false);
    // Where a ballistic missile comes down: that of the player from the order on,
    // one of the enemy only in the last seconds. Two at the same place share one.
    const known: (Point & { radius: number; left: number; own: boolean; rush: boolean })[] = [];
    for (const f of b.flights) if (f.end > now && (!f.side || f.end-now <= FOREWARNING && b.explored({ x:f.tx, z:f.tz }))) {
      const rush = f.end-now <= FOREWARNING, left = clamp((f.end-now)/(rush ? FOREWARNING : f.end-f.start),0,1);
      const same = known.find(k => k.own === !f.side && Math.abs(k.x-f.tx)+Math.abs(k.z-f.tz) < 1);
      if (!same) known.push({ x:f.tx, z:f.tz, radius:f.splash, left, own:!f.side, rush });
    }
    for (const {siege,side,spec} of b.actors) if (siege?.left && !side && !known.some(k => k.own && k.x === siege.x && k.z === siege.z))
      known.push({ x:siege.x, z:siege.z, radius:spec.splash, left:1, own:true, rush:false });
    for (const k of known) if (near(k,k.radius)) this.put(k,k.radius,k.left,now,k.own,k.left === 1 && k.own,k.rush);
    if (aim) this.put(aim,aim.radius,1,now,!aim.foul,true);
  }
}
