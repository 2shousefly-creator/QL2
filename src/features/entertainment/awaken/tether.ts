import * as T from 'three';
import { altitude } from './arsenal';
import { visible, type Battle } from './battle';
import { doorOf } from './ropes';

// The ropes on which troops go up to a helicopter and down from it. One line
// for each of them, from the door to the ground, a hand in front of the body.
const MANY = 48, REACH = .2;

export class Tethers {
  private mesh = new T.InstancedMesh(new T.CylinderGeometry(.028,.028,1,5,1,true),new T.MeshLambertMaterial({ color:0x4a4234 }),MANY);
  private from = new T.Vector3();
  private to = new T.Vector3();
  private o = new T.Object3D();

  constructor(scene: T.Object3D) {
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  draw(b: Battle, alpha: number) {
    const {mesh,from,to,o} = this;
    let n = 0;
    for (const a of b.actors) {
      const r = a.rope;
      if (!r || n >= MANY || !visible(r.ship)) continue;
      const door = doorOf(r.ship,r), {ship} = r, back = 1-alpha, x = Math.sin(a.yaw)*REACH, z = Math.cos(a.yaw)*REACH;
      from.set(door.x-(ship.x-ship.oldX)*back,door.y+.35-(ship.lift-ship.oldLift)*back,door.z-(ship.z-ship.oldZ)*back);
      if (from.y < altitude(ship.kind)*.3) continue;
      to.set(r.x+x,b.field.height(r.x,r.z)+.05,r.z+z);
      o.position.copy(from).add(to).multiplyScalar(.5);
      o.scale.set(1,from.distanceTo(to),1);
      o.quaternion.setFromUnitVectors(o.up,from.sub(to).normalize());
      o.updateMatrix();
      mesh.setMatrixAt(n++,o.matrix);
    }
    mesh.count = n;
    mesh.visible = !!n;
    if (n) mesh.instanceMatrix.needsUpdate = true;
  }
}
