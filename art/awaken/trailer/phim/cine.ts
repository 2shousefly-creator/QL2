// Film camera. Only in the copy used for the trailer.
import * as T from 'three';
export type Cam = { pos: [number,number,number]; at: [number,number,number]; fov: number; roll?: number; cull?: number; shadow?: number; haze?: number };
export const cine = { cam: null as Cam | null, pitch: 0, yaw: 0, c: 1, s: 0, reveal: false };
(window as any).__cine = cine;
export const lens = new T.PerspectiveCamera(30,16/9,.3,900);
export function turnTo(cam: Cam) {
  const [x,y,z] = cam.pos, [u,v,w] = cam.at, dx = x-u, dy = y-v, dz = z-w, flat = Math.hypot(dx,dz);
  cine.pitch = Math.atan2(dy,flat); cine.yaw = Math.atan2(dx,dz); cine.c = Math.cos(cine.yaw); cine.s = Math.sin(cine.yaw);
  return Math.hypot(flat,dy);
}
export function level() { cine.yaw = 0; cine.c = 1; cine.s = 0; }
export class Air {
  dome: T.Mesh<T.BufferGeometry,T.ShaderMaterial>; sheets: T.Mesh<T.BufferGeometry,T.ShaderMaterial>[] = [];
  rim: T.Mesh;
  constructor(scene: T.Scene, sky: readonly (readonly number[])[], ground = 0x59663a) {
    this.rim = new T.Mesh(new T.PlaneGeometry(3000,3000).rotateX(-Math.PI/2),new T.ShaderMaterial({ uniforms:{ low:{value:new T.Color(...(sky[0].map(v => Math.min(1,v*.52)) as [number,number,number]))}, own:{value:new T.Color(ground)} },
      vertexShader:'varying float d; varying vec2 q; void main(){vec4 v=modelViewMatrix*vec4(position,1.); q=v.xz; gl_Position=projectionMatrix*v;}', fragmentShader:'uniform vec3 low,own; varying vec2 q; void main(){ gl_FragColor=vec4(mix(own,low,1.-exp(-length(q)/75.)),1.);\n#include <colorspace_fragment>\n}' }));
    this.rim.position.y = -.6; this.rim.visible = false; scene.add(this.rim);
    const low = new T.Color(...(sky[0].map(v => Math.min(1,v*.52)) as [number,number,number])), high = new T.Color(sky[1][0]*.45,sky[1][1]*.5,sky[1][2]*.62);
    const gl = { low:{value:low}, high:{value:high}, haze:{value:1}, far:{value:1} };
    this.dome = new T.Mesh(new T.SphereGeometry(700,48,24),new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, uniforms:gl,
      vertexShader:'varying vec3 d; void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 low,high; varying vec3 d;
        float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}
        void main(){ vec3 r=normalize(d); float up=max(r.y,0.);
          vec3 c=mix(low,high,1.-exp(-up*4.6));
          vec3 sun=normalize(vec3(-.5846,.42,.4321)); float s=max(dot(r,sun),0.);
          c+=vec3(1.,.75,.45)*(pow(s,8.)*.18+pow(s,180.)*.8);
          vec2 q=r.xz/(up+.12)*1.5; float f=fb(q+3.),g=fb(q+3.+vec2(-.12,.1));
          float k=smoothstep(.46,.78,f)*smoothstep(.0,.16,r.y);
          c=mix(c,mix(vec3(.62,.63,.67),vec3(1.05,1.,.93),clamp(.5+(f-g)*5.,0.,1.)),k*.85);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` }));
    this.dome.renderOrder = -9; this.dome.frustumCulled = false; this.dome.visible = false; scene.add(this.dome);
    for (let i=0;i<7;i++) {
      const m = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ low:{value:low}, thick:{value:0} },
        vertexShader:'varying float h; void main(){vec4 w=modelMatrix*vec4(position,1.); h=w.y; gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:`uniform vec3 low; uniform float thick; varying float h; void main(){ gl_FragColor=vec4(low,thick*exp(-max(h,0.)*.045)); 
          #include <colorspace_fragment>
        }` }));
      m.renderOrder = .5+i*-.01; m.frustumCulled = false; m.visible = false; scene.add(m); this.sheets.push(m);
    }
  }
  show(cam: Cam | null) {
    this.dome.visible = this.rim.visible = !!cam; this.sheets.forEach(m => m.visible = !!cam && cam.haze !== 0);
    if (!cam) return;
    this.dome.position.copy(lens.position);
    const f = new T.Vector3(-cine.s,0,-cine.c);
    this.sheets.forEach((m,i) => {
      const d = [45,62,82,105,135,175,230][i];
      m.position.copy(lens.position).addScaledVector(f,d); m.position.y = 60;
      m.rotation.set(0,cine.yaw,0); m.scale.set(d*3,160,1);
      m.material.uniforms.thick.value = [.05,.07,.1,.14,.22,.4,.8][i]*(cam.haze ?? 1);
    });
  }
}
