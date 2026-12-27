import type { Actor } from './battle';

// The arms of the service that can be called with one touch, and which of
// them answer when the player calls for everyone.
export type Arm = 'foot' | 'armor' | 'heli' | 'jet' | 'ship';
export const ARMS: readonly { arm: Arm; name: string; groups: readonly number[] }[] = [
  { arm: 'foot', name: 'Lính', groups: [0] },
  { arm: 'armor', name: 'Xe chiến đấu', groups: [1,2] },
  { arm: 'heli', name: 'Trực Thăng', groups: [3] },
  { arm: 'jet', name: 'Tiêm Kích', groups: [4] },
  { arm: 'ship', name: 'Tàu chiến', groups: [6] },
];
// Trucks and freed prisoners go their own way and answer no call.
export const armOf = (a: Actor): Arm | undefined => a.spec.speed && a.spec.gun ? ARMS.find(s => s.groups.includes(a.spec.group))?.arm : undefined;

const KEY = 'ql2.awaken.all.v1';
// Only what was switched off is kept, so an arm added later starts out on.
export function loadCall(): Set<Arm> {
  let off: unknown;
  try { off = JSON.parse(localStorage.getItem(KEY) ?? 'null')?.off; } catch { /* Everyone answers. */ }
  return new Set(ARMS.map(s => s.arm).filter(arm => !Array.isArray(off) || !off.includes(arm)));
}
export function storeCall(on: ReadonlySet<Arm>) {
  try {
    localStorage.setItem(KEY,JSON.stringify({ off:ARMS.map(s => s.arm).filter(arm => !on.has(arm)) }));
    return true;
  } catch { return false; }
}
