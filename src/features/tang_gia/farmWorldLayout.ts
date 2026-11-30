import type { FarmPoint, FarmWorkerState } from './farmWorkerTypes';
import { FARM_WALK_SPEED } from './farmWorkerConfig';
export const FARM_WORLD = { width: 1800, height: 1120 };
export const FARM_ANCHORS = { rest: { x: 12, y: 0 }, store: { x: 14, y: 4 }, warehouse: { x: 10, y: 4 }, market: { x: 16, y: 6 }, trough: { x: 10, y: 8 }, pen: { x: 12, y: 10 } };
export const FARM_PEN = { left: 10.5, right: 17.5, top: 6.5, bottom: 13.5, barn: { x: 16, y: 8 }, westGateY: 10, southGateX: 14 };
const inPen = (p: FarmPoint) => p.x > FARM_PEN.left && p.x < FARM_PEN.right && p.y > FARM_PEN.top && p.y < FARM_PEN.bottom;
export function farmCanStep(a: FarmPoint, b: FarmPoint): boolean {
  if (inPen(a) === inPen(b)) return true;
  return (a.y === FARM_PEN.westGateY && b.y === a.y && Math.min(a.x,b.x) === 10)
    || (a.x === FARM_PEN.southGateX && b.x === a.x && Math.min(a.y,b.y) === 13);
}
export const plotWorldPoint = (index: number): FarmPoint => ({ x: 1 + (index % 4) * 2, y: 11 - Math.floor(index / 4) * 2 });
export const plotWorkAnchor = (index: number): FarmPoint => { const p = plotWorldPoint(index); return { x: p.x, y: p.y + 1 }; };
export const toFarmScreen = ({ x, y }: FarmPoint): FarmPoint => ({ x: 780 + (x - y) * 51, y: 60 + (x + y) * 27 });
export function farmWalkable(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x > 17 || y > 14) return false;
  if (x >= 1 && x <= 7 && y >= 1 && y <= 11 && x % 2 === 1 && y % 2 === 1) return false;
  if (x >= 11 && x <= 15 && y >= 1 && y <= 3) return false;
  if (x >= 15 && x <= 17 && y >= 7 && y <= 9) return false;
  return true;
}
/** Fixed topology shared by drawing, input and the canonical worker. */
export function findFarmPath(from: FarmPoint, to: FarmPoint): FarmPoint[] {
  const key = (p: FarmPoint) => `${p.x},${p.y}`;
  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  const queue = [start], parent = new Map<string, FarmPoint | null>([[key(start), null]]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const p = queue[cursor];
    if (key(p) === key(to)) {
      const path: FarmPoint[] = [p]; let prev = parent.get(key(p));
      while (prev) { path.unshift(prev); prev = parent.get(key(prev)); }
      if (from.x !== start.x || from.y !== start.y) path.unshift({ ...from });
      return path;
    }
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const next = { x: p.x + dx, y: p.y + dy };
      if (farmWalkable(next.x, next.y) && farmCanStep(p,next) && !parent.has(key(next))) { parent.set(key(next), p); queue.push(next); }
    }
  }
  return [];
}
export function farmPathDuration(path: FarmPoint[], speedMultiplier: number = 1): number {
  const effectiveSpeed = FARM_WALK_SPEED * Math.max(0.5, speedMultiplier);
  return path.slice(1).reduce((total, point, index) => total + Math.hypot(point.x - path[index].x, point.y - path[index].y), 0) / effectiveSpeed * 1000;
}
export type FarmerIdleActivityKind =
  | 'cut_grass'
  | 'prune_tree'
  | 'rest_breeze'
  | 'tend_flowers'
  | 'check_well';

export type FarmerIdlePose = {
  kind: FarmerIdleActivityKind;
  label: string;
  position: FarmPoint;
  facing: FarmPoint;
  walking: boolean;
  progress: number;
};

type IdleStation = {
  kind: FarmerIdleActivityKind;
  label: string;
  position: FarmPoint;
  facing: FarmPoint;
};

const FARMER_IDLE_STATIONS: readonly IdleStation[] = [
  { kind: 'cut_grass', label: 'Cắt cỏ', position: { x: 8.6, y: 12.2 }, facing: { x: 9.2, y: 13.0 } },
  { kind: 'prune_tree', label: 'Tỉa cây', position: { x: 9.2, y: 2.8 }, facing: { x: 9.8, y: 2.0 } },
  { kind: 'rest_breeze', label: 'Ngồi hóng gió', position: { x: 12.0, y: 0.35 }, facing: { x: 12.0, y: 2.0 } },
  { kind: 'tend_flowers', label: 'Tỉa hoa', position: { x: 0.4, y: 6.2 }, facing: { x: -0.6, y: 6.2 } },
  { kind: 'check_well', label: 'Chăm giếng', position: { x: 9.0, y: 5.8 }, facing: { x: 9.0, y: 5.0 } },
];

const IDLE_CYCLE_MS = 18_000;
const IDLE_WALK_MS = 3_800;

function hashEmploymentSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % FARMER_IDLE_STATIONS.length;
}

export function getFarmerIdlePose(worker: FarmWorkerState, now: number): FarmerIdlePose {
  const count = FARMER_IDLE_STATIONS.length;
  const seedOffset = hashEmploymentSeed(worker.employmentId || 'default');
  const elapsed = Math.max(0, now);
  const slot = Math.floor(elapsed / IDLE_CYCLE_MS);
  const inSlotMs = elapsed - slot * IDLE_CYCLE_MS;
  const prevStation = FARMER_IDLE_STATIONS[(slot + count - 1 + seedOffset) % count];
  const nextStation = FARMER_IDLE_STATIONS[(slot + seedOffset) % count];

  if (inSlotMs < IDLE_WALK_MS) {
    const path = findFarmPath(prevStation.position, nextStation.position);
    if (path.length >= 2) {
      const totalLen = path
        .slice(1)
        .reduce((acc, pt, idx) => acc + Math.hypot(pt.x - path[idx].x, pt.y - path[idx].y), 0);
      const t = inSlotMs / IDLE_WALK_MS;
      const smooth = t * t * (3 - 2 * t);
      const pos = pointAlongFarmPath(path, totalLen * smooth);
      return {
        kind: nextStation.kind,
        label: nextStation.label,
        position: pos,
        facing: nextStation.position,
        walking: true,
        progress: smooth,
      };
    }
  }

  const choreProgress = Math.max(
    0,
    Math.min(1, (inSlotMs - IDLE_WALK_MS) / Math.max(1, IDLE_CYCLE_MS - IDLE_WALK_MS))
  );
  return {
    kind: nextStation.kind,
    label: nextStation.label,
    position: nextStation.position,
    facing: nextStation.facing,
    walking: false,
    progress: choreProgress,
  };
}

export function workerPositionAt(worker: FarmWorkerState, now: number): FarmPoint {
  const action = worker.action;
  if (!action) {
    if (worker.status !== 'employed') return worker.position;
    return getFarmerIdlePose(worker, now).position;
  }
  if (now >= action.arrivedAt || action.arrivedAt <= action.departedAt) return action.workAnchor;
  const totalLen = action.path.slice(1).reduce((total, point, index) => total + Math.hypot(point.x - action.path[index].x, point.y - action.path[index].y), 0);
  const progress = Math.max(0, Math.min(1, (now - action.departedAt) / (action.arrivedAt - action.departedAt)));
  return pointAlongFarmPath(action.path, totalLen * progress);
}
function pointAlongFarmPath(path: FarmPoint[], distance: number): FarmPoint {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], length = Math.hypot(b.x - a.x, b.y - a.y);
    if(length===0)continue;
    if (distance <= length) return { x: a.x + (b.x - a.x) * distance / length, y: a.y + (b.y - a.y) * distance / length };
    distance -= length;
  }
  return path[path.length-1] ?? FARM_ANCHORS.rest;
}
/** One closed route, sampled analytically: no extra offline timeline events. */
export function createFarmStroll(position: FarmPoint, at: number): NonNullable<FarmWorkerState['stroll']> | undefined {
  const path: FarmPoint[]=[position];
  const home={x:Math.round(position.x),y:Math.round(position.y)};
  for(const stop of [{x:8,y:12},{x:0,y:12},{x:0,y:0},{x:8,y:0},{x:9,y:6},home]) {
    const leg=findFarmPath(path[path.length-1],stop);
    if(leg.length)path.push(...leg.slice(1));
  }
  if(path[path.length-1].x===home.x&&path[path.length-1].y===home.y&&(home.x!==position.x||home.y!==position.y))path.push(position);
  if(path.length<2||path[path.length-1].x!==position.x||path[path.length-1].y!==position.y)return;
  return {path,startedAt:at,duration:farmPathDuration(path)*FARM_WALK_SPEED/.8};
}
