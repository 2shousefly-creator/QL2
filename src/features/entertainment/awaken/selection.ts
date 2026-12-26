import * as T from 'three';
import type { Actor } from './battle';
import { POSED, POSE_HEAD, troupe, type Troupe } from './rig';

// Draw selected instances into an ID mask. The hull, gun, legs and moving
// parts share one ID, so only the outer silhouette receives a stroke.
export class SelectionStroke {
  private silhouettes = new T.Scene();
  private copies = new Map<T.InstancedMesh,Troupe>();
  private screen = new T.Scene();
  private camera = new T.Camera();
  private ink = new T.Color();
  private clear = new T.Color();
  private mask = new T.WebGLRenderTarget(1,1,{
    minFilter:T.NearestFilter, magFilter:T.NearestFilter, generateMipmaps:false,
  });
  private ids = new T.ShaderMaterial({
    uniforms:{ bones:{ value:null as T.Texture | null } },
    vertexShader: POSE_HEAD+`
      varying vec3 tag;
      void main(){
        assume();
        tag=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*(${POSED});
      }`,
    fragmentShader: `
      varying vec3 tag;
      void main(){ gl_FragColor=vec4(tag,1.); }`,
  });
  private line = new T.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest:false,
    uniforms:{mask:{value:this.mask.texture}, stepUV:{value:new T.Vector2()}},
    vertexShader: `
      varying vec2 p;
      void main(){ p=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `
      uniform sampler2D mask;
      uniform vec2 stepUV;
      varying vec2 p;
      void main(){
        vec3 center=texture2D(mask,p).rgb;
        vec3 other=vec3(0.);
        for(int i=0;i<8;i++){
          float t=float(i)*.78539816;
          vec3 tap=texture2D(mask,p+vec2(cos(t),sin(t))*stepUV).rgb;
          if(tap.r>.1 && distance(center,tap)>.001) { other=tap; break; }
        }
        if(other.r<.1) discard;
        vec3 source=center.r>.1 ? center : other;
        vec3 tint=source.r<.35 ? vec3(1.,.82,.35) : source.r>.75 ? vec3(.44,.88,1.) : vec3(1.,.58,.48);
        gl_FragColor=vec4(tint,.96);
      }`,
  });
  private quad = new T.Mesh(new T.PlaneGeometry(2,2),this.line);
  private active = false;

  constructor(bones: { value: T.Texture }) {
    this.ids.uniforms.bones = bones;
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);
  }

  resize(w: number, h: number, dpr: number) {
    this.mask.setSize(Math.max(1,Math.floor(w*dpr)),Math.max(1,Math.floor(h*dpr)));
    this.line.uniforms.stepUV.value.set(1.08/w,1.08/h);
  }

  begin() {
    this.active = false;
    for (const { mesh } of this.copies.values()) { mesh.visible = false; mesh.count = 0; }
  }

  add(source: T.InstancedMesh, matrix: T.Matrix4, base: number, a: Actor) {
    let copy = this.copies.get(source);
    if (!copy) {
      copy = troupe(source.geometry,this.ids,source.instanceMatrix.count);
      this.silhouettes.add(copy.mesh);
      this.copies.set(source,copy);
    }
    const { mesh, address } = copy;
    this.active = mesh.visible = true;
    this.ink.setRGB(a.side === 2 ? .25 : a.faction === 'ld' ? 1 : .5,(a.id & 255)/255,((a.id >> 8) & 255)/255);
    address.setX(mesh.count,base);
    mesh.setColorAt(mesh.count,this.ink);
    mesh.setMatrixAt(mesh.count++,matrix);
  }

  render(renderer: T.WebGLRenderer, camera: T.Camera) {
    if (!this.active) return;
    for (const { mesh, address } of this.copies.values()) if (mesh.visible)
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = address.needsUpdate = true;
    renderer.getClearColor(this.clear);
    const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.mask);
    renderer.setClearColor(0,0);
    renderer.render(this.silhouettes,camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(this.clear,alpha);
    renderer.autoClear = false;
    renderer.render(this.screen,this.camera);
    renderer.autoClear = true;
  }

  dispose() {
    for (const { mesh } of this.copies.values()) mesh.dispose();
    this.mask.dispose();
    this.quad.geometry.dispose();
    this.ids.dispose();
    this.line.dispose();
  }
}
