import * as T from 'three';

// Smoke, fire and glows fill a third to a half of the square they are painted
// on. The rest costs as much to draw as what can be seen, many times over where
// clouds overlap. So each of them is drawn as an octagon that hugs what is
// painted: its extent along both axes and along both diagonals.
export const SIDES = 8;
// Where the diagonal of the square leaves the outline at the top and below.
const HIGH = 8, LOW = 9;

// Reads one square of a sheet. `solid` tells whether there is paint at a dot.
// Writes left, bottom, right and top, then the least x+y and x-y and the most
// of both, all from -1 to 1 with y upwards.
export function measure(out: Float32Array, at: number, tile: number, solid: (x: number, y: number) => boolean) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, s0 = Infinity, s1 = -Infinity, d0 = Infinity, d1 = -Infinity;
  for (let j=0;j<tile;j++) {
    let a = 0, b = tile-1;
    while (a < tile && !solid(a,j)) a++;
    if (a === tile) continue;
    while (!solid(b,j)) b--;
    if (a < x0) x0 = a; if (b > x1) x1 = b;
    if (j < y0) y0 = j; y1 = j;
    if (a+j < s0) s0 = a+j; if (b+j > s1) s1 = b+j;
    if (a-j < d0) d0 = a-j; if (b-j > d1) d1 = b-j;
  }
  if (x1 < 0) { out.fill(0,at,at+SIDES); return; }
  // A dot shows as far as the middle of the next one.
  const k = 2/tile, side = (v: number) => Math.min(1,Math.max(-1,v*k-1));
  const left = side(x0-.5), right = side(x1+1.5), top = -side(y0-.5), low = -side(y1+1.5);
  out.set([left,low,right,top,
    Math.max(left+low,(d0-2)*k), Math.min(0,Math.max(left-top,(s0-1)*k-2)),
    Math.min(right+top,(d1+2)*k), Math.max(0,Math.min(right-low,(s1+3)*k-2))],at);
}

// The octagon around two of them.
export function join(a: ArrayLike<number>, i: number, j: number, k: number) {
  return k%4 < 2 ? Math.min(a[i+k],a[j+k]) : Math.max(a[i+k],a[j+k]);
}

// The corners are only numbered. Where they are follows from the outline. It is
// drawn in two halves along the diagonal of the square, because the depth that
// `spread` gives has a crease there.
export function octagon(geo: T.BufferGeometry) {
  const below = [LOW,5,6,7,0,1,2,3,HIGH], above = [HIGH,1,2,3,4,5,6,7,LOW], n = below.length;
  geo.setAttribute('position',new T.Float32BufferAttribute([...below.flatMap(i => [i,1,0]),...above.flatMap(i => [i,-1,0])],3));
  geo.setIndex([0,n].flatMap(from => Array.from({ length:n-2 },(_,i) => [from,from+i+1,from+i+2]).flat()));
}
// `corner` is the outline's own. `spread` takes a value that belongs to the
// four corners of the whole square, from the lower left one counterclockwise,
// and gives it at this place, as the two triangles of a square would.
export const OUTLINE = `
  vec2 corner(vec4 box, vec4 cut, int i) {
    if(i==0) return vec2(box.z,box.z-cut.w);
    if(i==1) return vec2(box.z,cut.z-box.z);
    if(i==2) return vec2(cut.z-box.w,box.w);
    if(i==3) return vec2(cut.y+box.w,box.w);
    if(i==4) return vec2(box.x,box.x-cut.y);
    if(i==5) return vec2(box.x,cut.x-box.x);
    if(i==6) return vec2(cut.x-box.y,box.y);
    return vec2(cut.w+box.y,box.y);
  }
  vec2 corner(vec4 box, vec4 cut) {
    int i=int(position.x+.5);
    if(i<8) {
      vec2 at=corner(box,cut,i);
      if((at.x-at.y)*position.y>=0.) return at;
    }
    // What belongs to the other half moves to the nearer end of the diagonal.
    return i==8 || i>0 && i<4 ? vec2(min(min(box.z,box.w),cut.z*.5)) : vec2(max(max(box.x,box.y),cut.x*.5));
  }
  float spread(vec2 at, vec4 v) {
    vec2 k=at*.5+.5;
    return k.x>k.y ? v.y+(v.x-v.y)*(1.-k.x)+(v.z-v.y)*k.y : v.w+(v.z-v.w)*k.x+(v.x-v.w)*(1.-k.y);
  }
`;
