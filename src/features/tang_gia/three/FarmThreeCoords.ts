import type { FarmPoint } from '../farmWorkerTypes';
import { FARM_PEN } from '../farmWorldLayout';

export const TILE_SIZE = 1.35;
export const GRID_CENTER_X = 8.5;
export const GRID_CENTER_Y = 7.0;

export function gridToWorld(gx: number, gy: number): { x: number; z: number } {
  return {
    x: (gx - GRID_CENTER_X) * TILE_SIZE,
    z: (gy - GRID_CENTER_Y) * TILE_SIZE,
  };
}

export function gridPointToWorld(pt: FarmPoint): { x: number; z: number } {
  return gridToWorld(pt.x, pt.y);
}

export const FARM_THREE_BOUNDS = {
  minX: (0 - GRID_CENTER_X) * TILE_SIZE - 2.8,
  maxX: (17 - GRID_CENTER_X) * TILE_SIZE + 5.2,
  minZ: (0 - GRID_CENTER_Y) * TILE_SIZE - 5.4,
  maxZ: (14 - GRID_CENTER_Y) * TILE_SIZE + 5.4,
};

export const PEN_PADDOCK_WORLD = {
  minX: (FARM_PEN.left + 0.55 - GRID_CENTER_X) * TILE_SIZE,
  maxX: (FARM_PEN.right - 0.55 - GRID_CENTER_X) * TILE_SIZE,
  minZ: (FARM_PEN.top + 0.55 - GRID_CENTER_Y) * TILE_SIZE,
  maxZ: (FARM_PEN.bottom - 0.55 - GRID_CENTER_Y) * TILE_SIZE,
  barnBox: {
    minX: (14.6 - GRID_CENTER_X) * TILE_SIZE,
    maxX: (FARM_PEN.right - GRID_CENTER_X) * TILE_SIZE,
    minZ: (FARM_PEN.top - GRID_CENTER_Y) * TILE_SIZE,
    maxZ: (9.65 - GRID_CENTER_Y) * TILE_SIZE,
  },
  troughBox: {
    minX: (FARM_PEN.left - 0.35 - GRID_CENTER_X) * TILE_SIZE,
    maxX: (11.55 - GRID_CENTER_X) * TILE_SIZE,
    minZ: (7.15 - GRID_CENTER_Y) * TILE_SIZE,
    maxZ: (9.0 - GRID_CENTER_Y) * TILE_SIZE,
  },
};

export type FarmThreeHitTarget =
  | { type: 'plot'; index: number }
  | { type: 'animal'; id: string }
  | { type: 'trough' }
  | { type: 'pen' }
  | { type: 'eggs' }
  | { type: 'warehouse' }
  | { type: 'store' }
  | { type: 'upgrades' }
  | { type: 'worker' };
