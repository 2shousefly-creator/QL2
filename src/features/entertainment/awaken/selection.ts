import * as T from 'three';
import type { Actor } from './battle';

// Draw selected instances into an ID mask. The hull, gun, legs and moving
// parts share one ID, so only the outer silhouette receives a stroke.
export class SelectionStroke {
  private silhouettes = new T.Scene();
  private copies = new Map<T.InstancedMesh,T.InstancedMesh>();
  private screen = new T.Scene();
  private camera = new T.Camera();
  private ink = new T.Color();
  private clear = new T.Color();
  private mask = new T.WebGLRenderTarget(1,1,{
    minFilter:T.NearestFilter, magFilter:T.NearestFilter, generateMipmaps:false,
  });
  private ids = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 tag;
      void main(){
        tag=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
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

  constructor() {
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);
  }

  resize(w: number, h: number, dpr: number) {
    this.mask.setSize(Math.max(1,Math.floor(w*dpr)),Math.max(1,Math.floor(h*dpr)));
    this.line.uniforms.stepUV.value.set(1.08/w,1.08/h);
  }

  begin() {
    this.active = false;
    for (const copy of this.copies.values()) { copy.visible = false; copy.count = 0; }
  }

  add(source: T.InstancedMesh, matrix: T.Matrix4, a: Actor) {
    let copy = this.copies.get(source);
    if (!copy) {
      copy = new T.InstancedMesh(source.geometry,this.ids,source.instanceMatrix.count);
      copy.count = 0;
      copy.frustumCulled = false;
      this.silhouettes.add(copy);
      this.copies.set(source,copy);
    }
    this.active = copy.visible = true;
    this.ink.setRGB(a.side === 2 ? .25 : a.faction === 'ld' ? 1 : .5,(a.id & 255)/255,((a.id >> 8) & 255)/255);
    copy.setColorAt(copy.count,this.ink);
    copy.setMatrixAt(copy.count++,matrix);
  }

  render(renderer: T.WebGLRenderer, camera: T.Camera) {
    if (!this.active) return;
    for (const mesh of this.copies.values()) if (mesh.visible) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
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
    for (const copy of this.copies.values()) copy.dispose();
    this.mask.dispose();
    this.quad.geometry.dispose();
    this.ids.dispose();
    this.line.dispose();
  }
}
