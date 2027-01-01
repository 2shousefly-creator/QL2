import * as T from 'three';
import type { Side } from './arsenal';
import { articulate, troupe, type Troupe } from './rig';
import { skinMaterial, type Skin } from './skins';
import { PITCH } from './view';
import { CLIMB, HALF, MIDDLE, TALL, type Pose } from './warhead';

// The missile is drawn once into a picture of its own, and that picture is
// smeared along the way it flies while the shutter is open.
const SIZE = 448, SAMPLES = 56, MOST = 8;
// One kind of missile: how much of the field its picture takes in, half its
// length, where its middle is in the model it is part of and how that model is
// turned for the missile to stand upright. `wide` is how far anything of it
// lies off its axis, `shutter` for how many seconds of its way it is a blur, and
// `wake` how much of that shows behind its tail, where there may be fire.
export interface Cut { reach: number; half: number; wide: number; tall?: number; shutter: number; wake: number; middle(out: T.Vector3, fit: number): T.Vector3; stand(out: T.Quaternion, p: Pose): T.Quaternion }
const UP = new T.Vector3(0,1,0);
const NUKE: Cut = { reach:5.1, half:HALF, wide:1.38, tall:TALL, shutter:4/11, wake:.18, middle:out => out.set(0,MIDDLE,0), stand:(out,p) => out.setFromAxisAngle(UP,(p.way-CLIMB)*.035) };
interface Shape extends Troupe { ghost: Troupe; paint: T.Material }
interface Plate { target: T.WebGLRenderTarget; sheet: T.Mesh<T.PlaneGeometry, T.ShaderMaterial> }

export class Warheads {
  private stage = new T.Scene();
  private camera = new T.OrthographicCamera(-1,1,1,-1,.1,60);
  private shapes = new Map<string, Shape>();
  private plates: Plate[] = [];
  private jobs: { shape: Shape; plate: Plate; base: number; reach: number; matrix: T.Matrix4; at: T.Vector3 }[] = [];
  private body = new T.Object3D();
  private way = new T.Vector3();
  private roll = new T.Quaternion();

  constructor(private scene: T.Scene, private bones: { value: T.Texture }, private depth: T.Material, private sky: T.Texture,
    light: { sky: number; ground: number; fill: number; sun: number; power: number }, from: T.Vector3) {
    const sun = new T.DirectionalLight(light.sun,light.power);
    sun.position.copy(from);
    this.stage.add(new T.HemisphereLight(light.sky,light.ground,light.fill),sun);
    this.camera.rotation.x = -PITCH;
  }

  private shapeOf(key: string, skin: Skin, side: Side) {
    let shape = this.shapes.get(key);
    if (!shape) {
      const paint = skinMaterial(skin,side,this.bones);
      paint.envMap = this.sky; paint.envMapIntensity = .5;
      const crew = troupe(skin.geometry,paint,1);
      crew.mesh.visible = false;
      this.stage.add(crew.mesh);
      // Its shadow on the ground tells how high it is. Nothing else of this
      // copy can be seen.
      const ghost = troupe(skin.coarse,articulate(new T.MeshBasicMaterial({ colorWrite:false, depthWrite:false }),this.bones),4);
      ghost.mesh.castShadow = true;
      ghost.mesh.customDepthMaterial = this.depth;
      this.scene.add(ghost.mesh);
      this.shapes.set(key,shape = { ...crew, ghost, paint });
    }
    return shape;
  }

  private plateAt(i: number) {
    let plate = this.plates[i];
    if (!plate) {
      const target = new T.WebGLRenderTarget(SIZE,SIZE,{ type:T.HalfFloatType, samples:4 });
      const sheet = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        transparent:true, depthWrite:false, premultipliedAlpha:true, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
        uniforms:{ shot:{ value:target.texture }, sweep:{ value:new T.Vector2() }, room:{ value:1 }, girth:{ value:1 }, wake:{ value:1 }, nose:{ value:new T.Vector3() } },
        // It lies along the flight and takes in what the body can touch on its
        // way and nothing else: every dot in it is dear.
        vertexShader:`
          uniform float room, girth;
          uniform vec2 sweep;
          uniform vec3 nose;
          varying vec2 at;
          void main(){
            vec2 ahead=nose.xy-.5; float run=length(ahead);
            ahead=run>.002 ? ahead/run : vec2(0.,1.);
            vec2 q=ahead*mix(-run-girth-length(sweep),run+girth,position.y*.5+.5)+vec2(ahead.y,-ahead.x)*position.x*girth;
            at=q+.5;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(q*2./room,0.,1.);
          }`,
        fragmentShader:`
          uniform sampler2D shot;
          uniform vec2 sweep;
          uniform float wake;
          // Where its nose is, and how hot the air makes it.
          uniform vec3 nose;
          varying vec2 at;
          vec4 look(vec2 p){ vec2 q=step(0.,p)*step(p,vec2(1.)); return texture2D(shot,p)*q.x*q.y; }
          // Even noise: neighbours differ, so the eye blends it to a smooth streak.
          float grit(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
          void main(){
            float shake=grit(gl_FragCoord.xy);
            // The newest moment counts most: the nose stays crisp and the rest
            // of the body is dragged out behind it.
            vec4 sum=look(at)*3.2; float all=3.2;
            for(int i=0;i<${SAMPLES};i++){
              float k=(float(i)+shake)/${SAMPLES}., w=(1.-k)*(1.-k)*.55+.12;
              sum+=look(at+sweep*k)*w; all+=w;
            }
            sum/=all;
            // Where the body was all the time, nothing shines through it.
            float solid=clamp(max(sum.a,look(at).a*.97),0.,1.);
            // Behind the bells there is fire. What the body leaves there is only a
            // faint streak, or it would put a grey veil over the flame.
            vec2 ahead=nose.xy-.5; float half_=max(length(ahead),.001);
            solid*=1.-(1.-wake)*smoothstep(-.015,.035,dot(.5-at,ahead)/half_-half_);
            if(solid<.004) discard;
            gl_FragColor=vec4(sum.rgb/max(sum.a,.001),solid);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            float far=length(at-nose.xy)*7.;
            gl_FragColor.rgb+=nose.z*(vec3(1.,.36,.08)*exp(-far*far*1.1)+vec3(.9,.75,.5)*exp(-far*far*9.));
            gl_FragColor.rgb*=gl_FragColor.a;
          }`,
      }));
      sheet.renderOrder = 4.05;
      sheet.frustumCulled = false;
      sheet.rotation.x = -PITCH;
      this.scene.add(sheet);
      this.plates[i] = plate = { target, sheet };
    }
    return plate;
  }

  begin() {
    this.jobs.length = 0;
    for (const {mesh,ghost} of this.shapes.values()) { mesh.visible = false; ghost.mesh.count = 0; ghost.mesh.visible = false; }
    for (const {sheet} of this.plates) sheet.visible = false;
  }

  // One missile in this pose, whose bones start at `base`.
  add(key: string, skin: Skin, side: Side, base: number, p: Pose, fit: number, heat = 0, cut = NUKE) {
    const shape = this.shapeOf(key,skin,side), i = this.jobs.length, m = this.body;
    if (i >= MOST) return;
    const {reach,half,wide} = cut;
    this.way.set(p.dx,p.dy,p.dz);
    m.quaternion.setFromUnitVectors(UP,this.way).multiply(cut.stand(this.roll,p));
    m.scale.set(fit,cut.tall ?? fit,fit);
    // The model has its middle well away from its own origin.
    m.position.set(p.x,p.y,p.z).sub(cut.middle(this.way,fit).applyQuaternion(m.quaternion));
    m.updateMatrix();
    const cast = shape.ghost, n = cast.mesh.count++;
    cast.mesh.setMatrixAt(n,m.matrix);
    cast.address.setX(n,base);
    cast.mesh.visible = true;
    cast.mesh.instanceMatrix.needsUpdate = cast.address.needsUpdate = true;
    const plate = this.plateAt(i), {sheet} = plate, {sweep,room,girth,wake,nose} = sheet.material.uniforms;
    const sin = Math.sin(PITCH), cos = Math.cos(PITCH), drag = Math.min(p.pace*cut.shutter,half*4.6);
    // Sampling runs back along the flight, in parts of the picture.
    sweep.value.set(p.dx,p.dy*cos-p.dz*sin).multiplyScalar(drag/(2*reach));
    room.value = 1+drag/reach;
    girth.value = wide/(2*reach);
    wake.value = cut.wake;
    nose.value.set(.5+p.dx*half/(2*reach),.5+(p.dy*cos-p.dz*sin)*half/(2*reach),heat);
    sheet.position.set(p.x,p.y,p.z);
    sheet.scale.setScalar(reach*room.value);
    sheet.visible = true;
    this.jobs.push({ shape, plate, base, reach, matrix:m.matrix.clone(), at:sheet.position });
  }

  // Before the battlefield itself is drawn.
  render(renderer: T.WebGLRenderer) {
    if (!this.jobs.length) return;
    const {camera} = this, before = renderer.getRenderTarget(), color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000,0);
    for (const {shape:{mesh,address},plate,base,reach,matrix,at} of this.jobs) {
      if (camera.right !== reach) {
        camera.right = camera.top = reach; camera.left = camera.bottom = -reach;
        camera.updateProjectionMatrix();
      }
      camera.position.set(at.x,at.y+Math.sin(PITCH)*25,at.z+Math.cos(PITCH)*25);
      mesh.setMatrixAt(0,matrix);
      address.setX(0,base);
      mesh.count = 1; mesh.visible = true;
      mesh.instanceMatrix.needsUpdate = address.needsUpdate = true;
      renderer.setRenderTarget(plate.target);
      renderer.clear();
      renderer.render(this.stage,camera);
      mesh.visible = false;
    }
    renderer.setRenderTarget(before);
    renderer.setClearColor(color,alpha);
    renderer.shadowMap.autoUpdate = shadows;
  }

  dispose() {
    for (const {mesh,ghost,paint} of this.shapes.values()) { mesh.dispose(); ghost.mesh.dispose(); paint.dispose(); }
    for (const {target} of this.plates) target.dispose();
  }
}
