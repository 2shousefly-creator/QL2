import * as T from 'three';

// Each rigid part is one vertex-coloured geometry. Bake the transforms and
// panel colours once, then draw many copies without individual mesh nodes.
export class Kit {
  // Static scenery is split into culled sectors. Rigid actor parts keep
  // a single geometry for instancing and portrait rendering.
  private sectors = new Map<number,Kit>();
  // Moves everything added next along the river to its own bridge.
  offset = 0;
  constructor(private tile = 0) {}

  private sector(x: number,z: number) {
    const k = Math.floor(x/this.tile)*2048+Math.floor(z/this.tile);
    let kit = this.sectors.get(k);
    if (!kit) this.sectors.set(k,kit=new Kit());
    return kit;
  }

  *tiles() {
    for (const [key,kit] of this.sectors) {
      this.sectors.delete(key);
      yield kit.geometry();
    }
  }

  private positions: number[] = [];
  private colors: number[] = [];
  private point = new T.Vector3();
  private rotation = new T.Euler();
  private paint = new T.Color();

  private vertex(x: number, y: number, z: number, u: number, v: number, w: number, shade: number) {
    const p = this.point.set(u, v, w);
    if (this.rotation.x || this.rotation.y || this.rotation.z) p.applyEuler(this.rotation);
    this.positions.push(x + p.x, y + p.y, z + p.z);
    this.colors.push(this.paint.r * shade, this.paint.g * shade, this.paint.b * shade);
  }

  // Points are clockwise looking down. The lower rim has baked occlusion.
  private prism(c: number, x: number, y: number, z: number, h: number,
    rim: number[], top: number, ry: number, rx: number, rz: number) {
    if (this.tile) {
      this.sector(x+this.offset,z).prism(c,x+this.offset,y,z,h,rim,top,ry,rx,rz);
      return this;
    }
    this.paint.setHex(c);
    this.rotation.set(rx, ry, rz, 'YXZ');
    const v = (idx: number, high: boolean) => {
      const scale = high ? top : 1;
      this.vertex(x, y, z, rim[idx] * scale, (high ? .5 : -.5) * h, rim[idx + 1] * scale, high ? 1 : .7);
    };
    for (let i = 0; i < rim.length; i += 2) {
      const j = (i + 2) % rim.length;
      v(i, false); v(i, true); v(j, true);
      v(i, false); v(j, true); v(j, false);
      if (i && j) {
        v(0, true); v(j, true); v(i, true);
        v(0, false); v(i, false); v(j, false);
      }
    }
    return this;
  }

  box(c: number, x: number, y: number, z: number, width: number, h: number, depth: number, ry = 0, rx = 0, rz = 0) {
    const a = width / 2, b = depth / 2;
    return this.prism(c, x, y, z, h, [-a,-b, a,-b, a,b, -a,b], 1, ry, rx, rz);
  }

  plate(c: number, x: number, y: number, z: number, width: number, h: number, depth: number, top = .88, ry = 0, rx = 0) {
    const a = width / 2, b = depth / 2, d = Math.min(a, b) * .32;
    return this.prism(c, x, y, z, h, [-a+d,-b, a-d,-b, a,-b+d, a,b-d, a-d,b, -a+d,b, -a,b-d, -a,-b+d], top, ry, rx, 0);
  }

  tube(c: number, x: number, y: number, z: number, radius: number, h: number,
    sides = 10, top = radius, rx = 0, rz = 0, ry = 0) {
    const rim = [];
    for (let i = 0; i < sides; i++) {
      const t = i * Math.PI * 2 / sides;
      rim.push(radius * Math.cos(t), radius * Math.sin(t));
    }
    return this.prism(c, x, y, z, h, rim, top / radius, ry, rx, rz);
  }

  // Rounded profiles for canopies, helmets, tyres, fuel cells and foliage.
  shell(c:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,sides=9) {
    if (this.tile) {
      this.sector(x+this.offset,z).shell(c,x+this.offset,y,z,w,h,d,ry,rx,sides);
      return this;
    }
    this.paint.setHex(c);
    this.rotation.set(rx,ry,0,'YXZ');
    const profile = [[0,-1],[.78,-.61],[1,.04],[.84,.61],[.44,.9],[0,1]];
    const put = (layer:number,i:number) => {
      const [r,dy] = profile[layer], angle=i*2*Math.PI/sides;
      this.vertex(x,y,z,w*.5*r*Math.cos(angle),h*.5*dy,d*.5*r*Math.sin(angle),.82+dy*.22);
    };
    for (let k=0;k<profile.length-1;k++) for (let i=0;i<sides;i++) {
      if (k<profile.length-2) { put(k,i); put(k+1,i); put(k+1,i+1); }
      if (k) { put(k,i); put(k+1,i+1); put(k,i+1); }
    }
    return this;
  }

  rod(c:number,x:number,y:number,z:number,u:number,v:number,w:number,r:number,sides=5,tip=r) {
    const dx=u-x,dy=v-y,dz=w-z;
    return this.tube(c,(x+u)*.5,(y+v)*.5,(z+w)*.5,r,Math.hypot(dx,dy,dz),sides,tip,
      Math.atan2(Math.hypot(dx,dz),dy),0,Math.atan2(dx,dz));
  }

  // A swept, tapered panel with independent root and tip chord.
  fin(c:number,x:number,y:number,z:number,span:number,root:number,tip:number,sweep:number,h:number) {
    const edge=[0,-root*.5,span,sweep-tip*.5,span,sweep+tip*.5,0,root*.5];
    const mirrored=[0,root*.5,span,sweep+tip*.5,span,sweep-tip*.5,0,-root*.5];
    return this.prism(c,x,y,z,h,span>0 ? edge : mirrored,.96,0,0,0);
  }

  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

export function seed(start: number) {
  return () => {
    start = (Math.imul(start, 1664525) + 1013904223) >>> 0;
    return start / 4294967296;
  };
}

// `near` keeps it in main memory, for pictures that are read back.
export function paintCanvas(width: number, height = width, near = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d',{ willReadFrequently:near })!;
}

export function texture(ctx: CanvasRenderingContext2D) {
  const tex = new T.CanvasTexture(ctx.canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
