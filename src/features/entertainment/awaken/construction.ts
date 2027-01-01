import { CELL, SITE_RADIUS, SPECS, X, Z, seaborne, type Base, type Point, type Side } from './arsenal';
import type { Actor } from './battle';
import { ANCIENT, YOUNG, type Landscape } from './landscape';

const half = CELL / 2;
const cols = Math.floor(X / CELL), rows = Math.floor(Z / CELL);
const index = (x: number, z: number) =>
  Math.floor(x / CELL) + cols + (Math.floor(z / CELL) + rows) * (cols * 2);

// Seconds before anybody can build again where a building has come down.
export const RUBBLE_TIME = 3;
export const OUTSIDE_ZONE = 'Ngoài vùng xây · Cần Xưởng Xây Dựng';
const OUT_OF_BOUNDS = 'Ngoài biên chiến trường';
const AMPLE = 9.5*CELL;
const NEEDS_YARD = 'Cần vùng xây chạm tới mặt nước';
// Bit 0 and 1 mark each side's zone.
const OCCUPIED = 4;

export function snapBuilding(kind: Base, point: Point) {
  const offset = (SPECS[kind].size % 2) * half;
  const snap = (v: number) => Math.round((v - offset) / CELL) * CELL + offset;
  return { x: snap(point.x), z: snap(point.z) };
}

// Terrain must clear the entire square. Access, in contrast, is measured
// from a completed building to the centre of each square of the foundation.
type Ground = 'dry' | 'shore' | 'water';
function terrainError(land: Landscape, x: number, z: number, ground: Ground = 'dry') {
  const {field} = land;
  if (Math.abs(x) + half > X - 1 || Math.abs(z) + half > Z - 1) return OUT_OF_BOUNDS;
  if (ground === 'water') {
    for (const dx of [-half,0,half]) for (const dz of [-half,0,half])
      if (field.bank(x+dx,z+dz) > -.5 || field.crossed(z+dz)) return 'Chỉ đặt được trên mặt nước';
  }
  if (ground === 'dry') for (let j = .5; j < CELL; j++) {
    if (field.bank(x,z - half + j) < half + 1.5) return field.sea ? 'Không thể xây trên nước' : 'Không thể xây trên sông hoặc cầu';
  }
  const distance = (p: Point) => Math.max(0,Math.abs(x-p.x)-half)**2 + Math.max(0,Math.abs(z-p.z)-half)**2;
  if (land.ridges.some(r => distance(r) < (r.radius + .9) ** 2 && (r.rank !== 'hill' || !land.levelled(x,z,half,.9)))) return 'Vướng vách núi';
  if (land.walls.some(r => distance(r) < (r.radius+.7)**2)) return 'Vướng đổ nát';
  if (field.dykes.length && [-half,0,half].some(dx => [-half,0,half].some(dz => field.rampart(x+dx,z+dz) > 0))) return 'Vướng đê';
  if (field.mounds.some(m => distance(m) < m.reach**2 && [-half,0,half].some(dx => [-half,0,half].some(dz => field.height(x+dx,z+dz) > 0)))) return 'Vướng đồi';
  if (land.inForest(x,z,half)) return 'Vướng rừng';
  const tree = land.trees.find(t => t.age !== YOUNG && distance(t) < (t.age === ANCIENT ? 2 : 1.3)**2);
  if (tree) return tree.age === ANCIENT ? 'Vướng cây cổ thụ' : 'Vướng cây lớn';
  if (field.sites.some(r => distance(r) < (SITE_RADIUS+1) ** 2)) return 'Cần chừa lối đi';
  return '';
}

// A headquarters lets people build two squares deep on every side of it: a yard
// and small buildings wherever they suit. Factories and all the rest go up
// round yards. What stands from the start leaves free a forecourt of 7×3
// squares towards the enemy.
type Bounds = { left: number; top: number; right: number; bottom: number };
const COURT = { wide:7, deep:3 }, RING = 2*CELL;
const inside = (r: Bounds, x: number, z: number) => x > r.left && x < r.right && z > r.top && z < r.bottom;
// Yards still extend outwards, with both edges aligned to the grid.
function zoneBounds(p: Point, span: number, side: Side, home: Point): Bounds {
  const sign = side ? -1 : 1;
  const dx = p.x-home.x, dz = p.z-home.z;
  const odd = Math.round(span/CELL)%2;
  const xMain = Math.abs(dx) >= Math.abs(dz);
  const offset = (delta: number, main: boolean) =>
    (Math.sign(delta) || sign) * (main ? 2-odd*.5 : odd*.5) * CELL;
  const left = p.x + offset(dx,xMain) - span/2;
  const top = p.z + offset(dz,!xMain) - span/2;
  return { left, top, right:left+span, bottom:top+span };
}

export const zoneText = (span: number) => (span/CELL) + '×' + (span/CELL) + ' ô';

// Occupancy and the two sides' coverage are independent bits. Overlapping
// yards form a union, and losing one never removes another yard's coverage.
export class ConstructionGrid {
  private mask = new Uint8Array(4*cols*rows);
  // Where a crate of the mission is about to land. Nobody builds on it.
  private clear: Point | null = null;
  keep(p: Point | null) { this.clear = p; }
  // Squares under what is left of a building, and until when they stay shut.
  private readonly rubble = new Map<number, number>();
  now = 0;
  // What stands when a match begins has been planned by people who had all the
  // time in the world. It goes up all round the headquarters and leaves the
  // forecourt free.
  ample = false;
  wreck({x,z,radius}: Actor, until: number) {
    for (const [i,end] of this.rubble) if (end <= this.now) this.rubble.delete(i);
    for (let u = x-radius+half; u < x+radius; u += CELL) for (let v = z-radius+half; v < z+radius; v += CELL) this.rubble.set(index(u,v),until);
  }
  private readonly terrain: string[];
  private readonly surveys: { ground: Ground; errors: string[] }[] = [];
  // The same for slipways, which may stand on either side of the waterline,
  // and for bastions, which float.
  private readonly shore: string[] | null;
  private readonly water: string[] | null;

  constructor(private land: Landscape) {
    const survey = (ground: Ground) => {
      const errors = Array.from({length:this.mask.length},(_,i) => this.probe(i,ground));
      this.surveys.push({ground,errors});
      return errors;
    };
    this.terrain = survey('dry');
    this.shore = land.field.sea && survey('shore');
    this.water = land.field.sea && survey('water');
  }

  private probe(i: number, ground: Ground) {
    return terrainError(this.land,(i % (2*cols) - cols)*CELL + half, (Math.floor(i / (2*cols)) - rows)*CELL + half, ground);
  }
  // The ground round a place where something has fallen, or a tree has grown
  // back, has to be looked at again. A blast that flattens a forest touches
  // hundreds of squares, so that is done a few at a time, or when somebody asks.
  private readonly stale = new Set<number>();
  private settle(i: number) {
    if (this.stale.delete(i)) for (const {ground,errors} of this.surveys) errors[i] = this.probe(i,ground);
  }
  private dry(i: number) { this.settle(i); return this.terrain[i]; }
  mend(most: number) { for (const i of this.stale) { if (most-- <= 0) return; this.settle(i); } }
  reform({x,z,radius}: Point & { radius: number }) {
    const reach = radius+CELL*2;
    for (let j=Math.max(0,Math.floor((z-reach)/CELL)+rows);j<=Math.min(2*rows-1,Math.floor((z+reach)/CELL)+rows);j++)
      for (let k=Math.max(0,Math.floor((x-reach)/CELL)+cols);k<=Math.min(2*cols-1,Math.floor((x+reach)/CELL)+cols);k++)
        this.stale.add(j*2*cols+k);
  }

  zone(p: Point, span: number, side: Side, hq = false) {
    return hq ? this.around(p) : zoneBounds(p,span,side,this.land.field.homes[side ? 1 : 0]);
  }
  private around({x,z}: Point): Bounds {
    const r = SPECS.hq.radius+RING;
    return { left:x-r, right:x+r, top:z-r, bottom:z+r };
  }
  private court(hq: Point, side: Side): Bounds {
    const face = this.land.field.facing(side ? 1 : 0), near = hq.x+face*SPECS.hq.radius, far = near+face*COURT.deep*CELL, z = COURT.wide*half;
    return { left:Math.min(near,far), right:Math.max(near,far), top:hq.z-z, bottom:hq.z+z };
  }
  private courts: Bounds[] = [];

  rebuild(actors: Actor[]) {
    this.mask.fill(0);
    this.courts = actors.filter(a => a.kind === 'hq').map(a => this.court(a,a.side));
    for (const a of actors) {
      if (!a.spec.size || a.hp <= 0) continue;
      for (let x = a.x-a.radius+half; x < a.x+a.radius; x += CELL)
        for (let z = a.z-a.radius+half; z < a.z+a.radius; z += CELL)
          this.mask[index(x,z)] |= OCCUPIED;
      if (!a.spec.zone || a.build > 0) continue;
      const zone = this.ample && a.kind === 'hq' ? { left:a.x-AMPLE, right:a.x+AMPLE, top:a.z-AMPLE, bottom:a.z+AMPLE } : this.zone(a,a.spec.zone,a.side,a.kind === 'hq');
      for (let z=zone.top+half;z<zone.bottom;z+=CELL) for (let x=zone.left+half;x<zone.right;x+=CELL) {
        if (Math.abs(x)+half<=X && Math.abs(z)+half<=Z) this.mask[index(x,z)] |= 1 << a.side;
      }
    }
  }

  cellError(side: Side, x: number, z: number, kind?: Base) {
    if (Math.abs(x) + half > X || Math.abs(z) + half > Z) return OUT_OF_BOUNDS;
    const i = index(x,z), afloat = !!kind && seaborne(kind);
    const survey = !afloat ? this.terrain : kind === 'bastion' ? this.water : this.shore;
    if (!survey) return 'Bản đồ này không có biển';
    this.settle(i);
    if (survey[i]) return survey[i];
    if (this.mask[i] & OCCUPIED) return 'Trùng nền công trình';
    if (this.ample && this.reserved(x,z)) return OUTSIDE_ZONE;
    const wait = this.rubble.size ? (this.rubble.get(i) ?? 0)-this.now : 0;
    if (wait > 0) return 'Nền vừa bị phá · chờ '+Math.ceil(wait)+' giây';
    const {clear} = this;
    if (clear && Math.max(0,Math.abs(x-clear.x)-half)**2+Math.max(0,Math.abs(z-clear.z)-half)**2 < 16) return 'Vướng điểm thu thập';
    return this.mask[i] & (1 << side) ? '' : afloat ? NEEDS_YARD : OUTSIDE_ZONE;
  }

  private reserved(x: number, z: number) { return this.courts.some(r => inside(r,x,z)); }

  footprintError(side: Side, kind: Base, p: Point) {
    if (kind === 'shipyard' && this.shore && this.land.field.bank(p.x,p.z) > 3) return 'Phải đặt ở mép nước hoặc trên biển';
    const r = SPECS[kind].radius;
    for (let z = p.z-r+half; z < p.z+r; z += CELL) for (let x = p.x-r+half; x < p.x+r; x += CELL) {
      const error = this.cellError(side,x,z,kind);
      if (error) return error;
    }
    return '';
  }

  // Whether a yard still finds room at the headquarters once a building of this
  // kind stands there as well.
  roomForYard(hq: Actor, kind: Base = 'yard', p: Point = { x:Infinity, z:Infinity }) {
    const {left,right,top,bottom} = this.around(hq), r = SPECS.yard.radius, gap = r+SPECS[kind].radius;
    for (let x = left+r; x <= right-r+.1; x += CELL) for (let z = top+r; z <= bottom-r+.1; z += CELL)
      if (!(Math.abs(x-p.x) < gap-.1 && Math.abs(z-p.z) < gap-.1) && !this.footprintError(hq.side,'yard',{x,z})) return true;
    return false;
  }

  // Nearest open foundation outside any build zone, for camps and silos.
  // Tracks stay clear so a post can never seal a pass.
  clearing(kind: Base, near: Point) {
    let best = snapBuilding(kind,near), cost = Infinity;
    const offset = (SPECS[kind].size % 2) * half, r = SPECS[kind].radius;
    const reach = (r+2.2)**2;
    for (let j = -rows; j < rows; j++) for (let i = -cols; i < cols; i++) {
      const x = i*CELL+offset, z = j*CELL+offset, d = (x-near.x)**2 + (z-near.z)**2;
      if (d >= cost) continue;
      let free = true;
      for (let v = z-r+half; free && v < z+r; v += CELL) for (let u = x-r+half; free && u < x+r; u += CELL)
        free = Math.abs(u)+half <= X && Math.abs(v)+half <= Z && !this.dry(index(u,v)) && !(this.mask[index(u,v)] & OCCUPIED) && !this.reserved(u,v);
      if (!free || this.land.field.roads.some(road => road.points.some(p => (p.x-x)**2+(p.z-z)**2 < reach))) continue;
      best = {x,z};
      cost = d;
    }
    return best;
  }

  addedCells(point: Point, span: number, side: Side = 0) {
    const zone = this.zone(point,span,side);
    let count = 0;
    for (let z=zone.top+half;z<zone.bottom;z+=CELL) for (let x=zone.left+half;x<zone.right;x+=CELL)
      if (this.cellError(side,x,z) === OUTSIDE_ZONE) count++;
    return count;
  }

  // Offer the nearest usable grid position to the camera, including yards
  // placed away from HQ. The player can still move it before committing.
  suggest(kind: Base, center: Point, side: Side = 0, expand = 0) {
    let best = snapBuilding(kind,center), cost = Infinity;
    const offset = (SPECS[kind].size % 2) * half;
    for (let j = -rows; j < rows; j++) for (let i = -cols; i < cols; i++) {
      const x = i*CELL+offset, z = j*CELL+offset;
      let d = (x-center.x)**2 + (z-center.z)**2;
      if ((!expand && d >= cost) || this.footprintError(side,kind,{x,z})) continue;
      if (expand) d -= this.addedCells({x,z},expand,side)*1000;
      if (d >= cost) continue;
      best = {x,z};
      cost = d;
    }
    return best;
  }
}
