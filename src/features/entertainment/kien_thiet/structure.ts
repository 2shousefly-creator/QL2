import type { DeckSize } from './config';

export type Layer = DeckSize & {
  x: number;
  kind: number;
  // Top elevation relative to the fixed foundation.
  elevation: number;
};

export function contact(lowerWidth: number, upperWidth: number, offset: number) {
  const left = Math.max(-lowerWidth / 2, offset - upperWidth / 2);
  const right = Math.min(lowerWidth / 2, offset + upperWidth / 2);
  return { left, right, overlap: Math.max(0, right - left) };
}

// At each joint the combined centre of mass above it must stay within
// the shared footprint. Assume uniform density and depth for every deck.
export function balanceOf(stack: readonly Layer[]) {
  let mass = 0;
  let moment = 0;
  let weakest = { index: 0, edge: 0, direction: 0, risk: 0 };
  for (let i = stack.length - 1; i > 0; i--) {
    const upper = stack[i];
    const lower = stack[i - 1];
    const weight = upper.width * upper.height;
    mass += weight;
    moment += weight * upper.x;
    const center = moment / mass - lower.x;
    const { left, right } = contact(lower.width, upper.width, upper.x - lower.x);
    const direction = center - left < right - center ? -1 : 1;
    const edge = direction < 0 ? left : right;
    const margin = direction * (edge - center);
    const risk = 1 - margin / (Math.min(lower.width, upper.width) / 2);
    if (risk > weakest.risk) {
      weakest = { index: i, edge: lower.x + edge, direction, risk };
    }
  }
  return weakest;
}
