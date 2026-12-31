import * as T from 'three';
import type { Actor } from './battle';
import { POSED, POSE_HEAD, troupe, type Troupe } from './rig';

// Thickness of the line in points, close up and from the overview.
const WIDTH = 1.9, SLIM = 1.15;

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
        vec3 center=texture2D(mask,p).rgb, other=vec3(0.);
        bool inside=center.r>.1;
        float far=0., near=0.;
        for(int i=0;i<12;i++){
          float t=float(i)*.52359878;
          vec2 way=vec2(cos(t),sin(t))*stepUV;
          vec3 wide=texture2D(mask,p+way).rgb, tight=texture2D(mask,p+way*.45).rgb;
          if(distance(center,wide)>.001) { far+=1.; if(wide.r>.1) other=wide; }
          if(distance(center,tight)>.001) near+=1.;
        }
        // The line hugs the outside of a model and leaves its paint alone.
        // Between two chosen units that overlap, only one of them draws it.
        bool front=inside && other.r>.1 && dot(center-other,vec3(1.,7.,53.))<0.;
        float ink=inside && !front ? smoothstep(0.,.6,near/12.)*.45 : smoothstep(.02,.3,far/12.);
        if((!inside && other.r<.1) || ink<.02) discard;
        vec3 source=inside ? center : other;
        vec3 tint=source.r<.35 ? vec3(1.,.82,.3) : source.r>.75 ? vec3(.3,.84,1.) : vec3(1.,.5,.22);
        gl_FragColor=vec4(tint,ink);
      }`,
  });
  private quad = new T.Mesh(new T.PlaneGeometry(2,2),this.line);
  private active = false;
  private size = new T.Vector2(1,1);

  constructor(bones: { value: T.Texture }) {
    this.ids.uniforms.bones = bones;
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);
  }

  resize(w: number, h: number, dpr: number) {
    this.mask.setSize(Math.max(1,Math.floor(w*dpr)),Math.max(1,Math.floor(h*dpr)));
    this.size.set(w,h);
  }

  // Lets go of the picture until somebody is chosen.
  rest() { this.mask.dispose(); }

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

  render(renderer: T.WebGLRenderer, camera: T.Camera, zoom: number) {
    if (!this.active) return;
    const width = T.MathUtils.clamp(zoom/17,SLIM,WIDTH);
    this.line.uniforms.stepUV.value.set(width/this.size.x,width/this.size.y);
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
