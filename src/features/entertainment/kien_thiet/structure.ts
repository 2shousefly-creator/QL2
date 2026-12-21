import { rules, type DeckSize } from './config';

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

// Similar proportions in depth, with the standard deck as one unit of mass.
export function deckMass(size: DeckSize) {
  const area = (size.width * size.height) / (rules.width * rules.height);
  return area * Math.sqrt(area);
}

export function exposure(elevation: number) {
  return 1 - Math.exp(-elevation / (rules.height * rules.windHeightScale));
}

type Joint = {
  index: number;
  left: number;
  right: number;
  halfWidth: number;
  center: number;
  windShift: number;
};

// Geometry and the load per unit of wind pressure only change on a landing.
export function jointLoads(stack: readonly Layer[]) {
  const joints: Joint[] = [];
  let mass = 0;
  let moment = 0;
  let sideForce = 0;
  let windMoment = 0;
  for (let i = stack.length - 1; i > 0; i--) {
    const upper = stack[i];
    const lower = stack[i - 1];
    const weight = deckMass(upper);
    mass += weight;
    moment += weight * upper.x;
    // Wind acts at mid-height on the side face. Carry all higher forces
    // down another deck before evaluating the moment about this joint.
    const speed = exposure(upper.elevation - upper.height / 2);
    const sideArea = weight * rules.width / upper.width;
    const force = rules.windForceRatio * sideArea * speed ** 2;
    windMoment += (sideForce + force / 2) * upper.height;
    sideForce += force;
    const { left, right } = contact(lower.width, upper.width, upper.x - lower.x);
    joints.push({
      index: i,
      left: lower.x + left,
      right: lower.x + right,
      halfWidth: Math.min(lower.width, upper.width) / 2,
      center: moment / mass,
      windShift: rules.maxWindShift * Math.tanh(windMoment / mass / rules.maxWindShift),
    });
  }
  return joints;
}

// The resultant load can move past a support edge even with no new deck.
export function balanceOf(joints: readonly Joint[], pressure: number) {
  const weakest = { index: 0, edge: 0, direction: 0, risk: 0, windDriven: false };
  for (const joint of joints) {
    const center = joint.center + pressure * joint.windShift;
    const direction = center - joint.left < joint.right - center ? -1 : 1;
    const edge = direction < 0 ? joint.left : joint.right;
    const risk = 1 - direction * (edge - center) / joint.halfWidth;
    if (risk > weakest.risk) {
      weakest.index = joint.index;
      weakest.edge = edge;
      weakest.direction = direction;
      weakest.risk = risk;
      weakest.windDriven = joint.center > joint.left && joint.center < joint.right && risk >= 1;
    }
  }
  return weakest;
}
