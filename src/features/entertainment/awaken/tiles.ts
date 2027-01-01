import * as T from 'three';
import { X, Z } from './arsenal';

// The ground that takes up shadows, in squares. Only those that something
// throws its shadow on are drawn, so the card does not work out the shade of
// open country.
const SIZE = 4, COLS = Math.ceil((X*2+8)/SIZE), ROWS = Math.ceil((Z*2+8)/SIZE);
const col = (x: number) => Math.floor((x+X+4)/SIZE), row = (z: number) => Math.floor((z+Z+4)/SIZE);

export class Tiles {
  readonly mesh: T.InstancedMesh;
  // What stands on the map for good, and what was there in this picture.
  private readonly fixed = new Uint8Array(COLS*ROWS);
  private readonly seen = new Uint8Array(COLS*ROWS);
  private list: number[] = [];
  // Above which height something flies whose shadow falls on a square.
  private readonly loft = new Float32Array(COLS*ROWS);
  // How much height frays it, how much of it is left and how close it is. All
  // that is known about the corners of the squares, so that two shadows of
  // another kind pass into each other.
  private readonly fray = new Float32Array((COLS+1)*(ROWS+1));
  private readonly rest = new Float32Array((COLS+1)*(ROWS+1));
  private readonly near = new Float32Array((COLS+1)*(ROWS+1)).fill(Infinity);
  private corners: number[] = [];
  private readonly air: readonly (readonly [T.InstancedBufferAttribute, number])[];
  private readonly movers: { mesh: T.Mesh; center: T.Vector3; radius: number }[] = [];
  private readonly place = new T.Matrix4();
  private readonly at = new T.Vector3();

  constructor(paint: T.Material) {
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(SIZE,SIZE).rotateX(-Math.PI/2),paint,COLS*ROWS);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.air = ([['loft',1],['frays',4],['rests',4]] as const).map(([name,size]) => {
      const data = new T.InstancedBufferAttribute(new Float32Array(COLS*ROWS*size),size);
      data.setUsage(T.DynamicDrawUsage);
      this.mesh.geometry.setAttribute(name,data);
      return [data,size] as const;
    });
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
  }

  private cover(into: Uint8Array, x0: number, x1: number, z0: number, z1: number, list?: number[], low = 0) {
    const left = Math.max(0,col(x0)), right = Math.min(COLS-1,col(x1)), bottom = Math.min(ROWS-1,row(z1));
    for (let j=Math.max(0,row(z0));j<=bottom;j++) for (let i=left;i<=right;i++) {
      const k = j*COLS+i;
      if (low) this.loft[k] = Math.min(this.loft[k] || low,low);
      if (into[k]) continue;
      into[k] = 1;
      list?.push(k);
    }
  }
  begin() {
    for (const k of this.list) this.seen[k] = this.loft[k] = 0;
    for (const k of this.corners) this.near[k] = Infinity;
    this.list.length = this.corners.length = 0;
  }
  // Something `r` round at its foot, whose shadow reaches as far away from the
  // sun as it is high.
  cast(x: number, z: number, r: number, high: number) { this.cover(this.seen,x-r,x+r+high*.86,z-r-high*.64,z+r,this.list); }
  // A round thing in the air leaves a shadow half as long again as it is wide,
  // as far from under it as it is high. If it `flies`, no part of it is lower
  // than that share of its height, and its shadow is frayed and faint.
  aloft(x: number, y: number, z: number, r: number, flies = 0, fray = Math.min(y,12), rest = 1) {
    const u = x+y*.85, v = z-y*.63, wide = r*1.5+(flies ? fray*.1 : 0);
    this.cover(this.seen,u-wide,u+wide,v-wide,v+wide,this.list,y*flies);
    if (!flies) return;
    for (let j=Math.max(0,row(v-wide));j<=Math.min(ROWS,row(v+wide)+1);j++) for (let i=Math.max(0,col(u-wide));i<=Math.min(COLS,col(u+wide)+1);i++) {
      const k = j*(COLS+1)+i, far = (i*SIZE-X-4-u)**2+(j*SIZE-Z-4-v)**2;
      if (far >= this.near[k]) continue;
      if (this.near[k] === Infinity) this.corners.push(k);
      this.near[k] = far; this.fray[k] = fray; this.rest[k] = rest;
    }
  }
  // Everything in here that throws a shadow. What lies still is settled at once.
  // Small things that come, go and fly are looked up in every picture, so that
  // nobody has to say where they are.
  adopt(things: readonly T.Object3D[]) {
    for (const thing of things) thing.traverse(mesh => {
      if (!(mesh instanceof T.Mesh) || !mesh.castShadow) return;
      const geometry = mesh.geometry as T.BufferGeometry;
      if (mesh instanceof T.InstancedMesh || mesh.parent instanceof T.Group) {
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const {center,radius} = geometry.boundingSphere!;
        this.movers.push({ mesh, center, radius });
        return;
      }
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      mesh.updateMatrix();
      const {min,max} = new T.Box3().copy(geometry.boundingBox!).applyMatrix4(mesh.matrix), high = Math.max(0,max.y);
      this.cover(this.fixed,min.x,max.x+high*.86,min.z-high*.64,max.z);
    });
  }
  private follow() {
    const {place,at} = this;
    for (const {mesh,center,radius} of this.movers) {
      if (!mesh.visible || !mesh.parent?.visible) continue;
      const many = mesh instanceof T.InstancedMesh;
      if (!many) mesh.updateWorldMatrix(true,false);
      for (let i=many ? mesh.count : 1;i--;) {
        if (many) mesh.getMatrixAt(i,place); else place.copy(mesh.matrixWorld);
        at.copy(center).applyMatrix4(place);
        this.aloft(at.x,at.y,at.z,radius*place.getMaxScaleOnAxis());
      }
    }
  }
  // `wide` and `deep` are half the ground in the picture.
  finish(x: number, z: number, wide: number, deep: number) {
    const {mesh,place} = this, [[loft],[frays],[rests]] = this.air;
    this.follow();
    let n = 0;
    for (let j=Math.max(0,row(z-deep));j<=Math.min(ROWS-1,row(z+deep));j++) for (let i=Math.max(0,col(x-wide));i<=Math.min(COLS-1,col(x+wide));i++) {
      const k = j*COLS+i;
      if (!this.seen[k] && !this.fixed[k]) continue;
      loft.setX(n,this.loft[k]);
      if (this.loft[k]) {
        const c = j*(COLS+1)+i, d = c+COLS+1;
        frays.setXYZW(n,this.fray[c],this.fray[c+1],this.fray[d],this.fray[d+1]);
        rests.setXYZW(n,this.rest[c],this.rest[c+1],this.rest[d],this.rest[d+1]);
      }
      mesh.setMatrixAt(n++,place.makeTranslation((i+.5)*SIZE-X-4,0,(j+.5)*SIZE-Z-4));
    }
    mesh.count = n;
    mesh.visible = !!n;
    if (!n) return;
    for (const [data,size] of [[mesh.instanceMatrix,16],...this.air] as const) {
      data.clearUpdateRanges();
      data.addUpdateRange(0,n*size);
      data.needsUpdate = true;
    }
  }
}
