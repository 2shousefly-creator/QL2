import * as T from 'three';
import { RIM } from './battle';

// Round whoever has given itself away in the fog a narrow rim comes to light
// with it. Exactly what lies within shows: the ground, what grows and stands
// there, and that much of somebody close by who is still unseen himself.
// Everything that is drawn with the fog reads the same list, filled anew for
// every picture. `at` is where he stands and how strongly it shows, `hull` his
// bearing and half his length and width.
const MOST = 16;
// It is half as bright where the rim ends and gone this much further out.
const SOFT = 2.4;
const slots = () => ({ value:Array.from({ length:MOST },() => new T.Vector4()) });
export const rims = { glimpseAt:slots(), glimpseHull:slots(), glimpseCount:{ value:0 } };

// `fit` is how much larger than life he is drawn.
export function glimpse(x: number, z: number, yaw: number, box: { length: number; width: number }, fit: number, power: number) {
  const {glimpseAt:at,glimpseHull:hull,glimpseCount:count} = rims;
  if (count.value >= MOST) return;
  at.value[count.value].set(x,z,power,0);
  hull.value[count.value++].set(Math.sin(yaw),Math.cos(yaw),box.length*fit,box.width*fit);
}
// Whether any of it may fall on somebody of this size.
export function grazed(x: number, z: number, bound: number) {
  const {glimpseAt:at,glimpseHull:hull,glimpseCount:count} = rims;
  for (let i=0;i<count.value;i++) if (Math.hypot(at.value[i].x-x,at.value[i].y-z) < Math.hypot(hull.value[i].z,hull.value[i].w)+RIM*SOFT+bound) return true;
  return false;
}

export const GLIMPSE = `
  uniform vec4 glimpseAt[${MOST}],glimpseHull[${MOST}];
  uniform int glimpseCount;
  float glimpsed(vec2 p) {
    float most = 0.;
    for (int i=0;i<${MOST};i++) {
      if (i >= glimpseCount) break;
      vec4 h = glimpseHull[i];
      // The light dies away gently from the hull outwards, round the corners.
      float turn = .8*min(h.z,h.w);
      vec2 d = p-glimpseAt[i].xy, off = abs(vec2(dot(d,h.xy),d.x*h.y-d.y*h.x))-h.zw+turn;
      float far = length(max(off,0.))+min(max(off.x,off.y),0.)-turn;
      most = max(most,glimpseAt[i].z*(1.-smoothstep(${(-RIM*.4).toFixed(2)},${(RIM*SOFT).toFixed(2)},far)));
    }
    return most;
  }
`;
