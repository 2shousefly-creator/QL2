import { ATLAS_H, ATLAS_W, SPRITES, type Sprite } from './sprites';
import { BRIDGES, CRATES, HOME, X, Z, crossingWidth, dist2, shore, type Point } from './arsenal';
import { paintCanvas, seed } from './mesh';
import type { Landscape } from './landscape';

// Path-traced scenery. Sources are in art/awaken/blender/nature.py.
const FOLDER = '/games/awaken/nature/';
const files = ['plants', 'shade', 'field', 'track', 'grove'] as const;
export type Nature = Record<typeof files[number], HTMLImageElement>;

async function fetchImage(name: string) {
  for (let attempt = 0; ; attempt++) {
    const image = new Image();
    image.src = FOLDER + name + '.webp';
    try {
      await image.decode();
      return image;
    } catch {
      if (attempt === 2) throw new Error('Không tải được cảnh vật. Hãy kiểm tra mạng rồi thử lại.');
      await new Promise(done => setTimeout(done, 400 + attempt * 900));
    }
  }
}

// The lobby starts the download. A failed attempt is forgotten so that the
// next match can try again.
let pending: Promise<Nature> | null = null;
export function loadNature(): Promise<Nature> {
  return pending ??= Promise.all(files.map(fetchImage))
    .then(images => Object.fromEntries(files.map((name,i) => [name,images[i]])) as Nature)
    .catch(reason => { pending = null; throw reason; });
}

// How a card reacts to the troops around it.
export const TALL = 0, SMALL = 1, SOLID = 2;
export type Card = Point & { sprite: Sprite; size: number; tint: number; kind: number };

const pick = <V,>(list: readonly V[], roll: number) => list[Math.floor(roll*list.length)];
const canopy: Sprite[] = ['tree0','tree1','tree2','tree3','tree0','tree3'];
const crowns: Sprite[] = ['palm0','palm1','palm2'];
const middle: Sprite[] = ['banana0','banana1','areca0','areca1','shrub1','fern1'];
const edge: Sprite[] = ['shrub0','shrub1','shrub2','fern0','fern1','areca0','shrub0'];
const tufts: Sprite[] = ['grass0','grass1','grass2','grass2','grass0'];
const cliffs: Sprite[] = ['cliff0','cliff1','cliff2','cliff3'];
const outcrops: Sprite[] = ['outcrop0','outcrop1','outcrop2'];

// Track centre lines. They wander between the points they must connect.
export type Road = { points: Point[]; width: number };
export function roads(): Road[] {
  const out: Road[] = [];
  const line = (a: Point, b: Point, width: number, phase: number, swing: number) => {
    const length = Math.hypot(b.x-a.x,b.z-a.z), n = Math.ceil(length/1.1), points: Point[] = [];
    for (let i=0;i<=n;i++) {
      const t = i/n, ease = Math.min(1,t*5,(1-t)*5);
      const off = ease*swing*(Math.sin(t*length*.13+phase)+.45*Math.sin(t*length*.31+phase*2.3));
      points.push({x:a.x+(b.x-a.x)*t-(b.z-a.z)/length*off, z:a.z+(b.z-a.z)*t+(b.x-a.x)/length*off});
    }
    out.push({points,width});
  };
  for (const s of [-1,1]) {
    const fork = Math.round(HOME*.65);
    BRIDGES.forEach((z,i) => {
      // Opposite sides are point reflections, like the rest of the map.
      const phase = s*z*.21+1.3;
      line({x:s*5,z},{x:s*fork,z},i%2 ? 1.35 : 1.75,phase,s*.85);
      line({x:s*fork,z},{x:s*(HOME-7),z:z*.06},i%2 ? 1.35 : 1.75,phase+1.7,s*1.5);
    });
  }
  return out;
}

// Everything that stands on the map, already in painter's order.
export function plant(land: Landscape, tracks: Road[]): Card[] {
  const cards: Card[] = [];
  const cell = 2, stride = Math.ceil(2*X/cell)+12, busy = new Map<number,Point[]>();
  const key = (x: number, z: number) => Math.floor((z+Z)/cell+6)*stride+Math.floor((x+X)/cell+6);
  const near = (x: number, z: number, gap: number) => {
    const reach = Math.ceil(gap/cell);
    for (let i=-reach;i<=reach;i++) for (let j=-reach;j<=reach;j++)
      if (busy.get(key(x+i*cell,z+j*cell))?.some(p => (p.x-x)**2+(p.z-z)**2 < gap*gap)) return true;
    return false;
  };
  const claim = (x: number, z: number) => {
    const k = key(x,z), list = busy.get(k);
    if (list) list.push({x,z}); else busy.set(k,[{x,z}]);
  };
  const paved = new Set<number>();
  for (const road of tracks) for (const p of road.points)
    for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) paved.add(key(p.x+i*road.width,p.z+j*road.width));
  const put = (sprite: Sprite, x: number, z: number, size: number, tint: number, kind: number) =>
    cards.push({sprite,x,z,size,tint,kind});
  const wet = (x: number, z: number, gap: number) => Math.abs(x) < shore(z)+gap;
  const crossing = (z: number, gap: number) => BRIDGES.some(b => Math.abs(z-b) < crossingWidth(b)+gap);

  let rand = seed(409);
  // Undergrowth hides the foot of a cliff and roots it in the ground.
  const skirt = (x: number, z: number, r: number) => {
    const n = Math.round(r*5.2);
    for (let i=0;i<n;i++) {
      const a = i/n*6.283+rand()*.3, d = r*(.86+rand()*.27);
      const u = x+Math.cos(a)*d, v = z+Math.sin(a)*d*.94, roll = rand();
      const sprite = roll < .3 ? pick(edge,rand()) : roll < .52 ? pick(['boulder0','boulder1','boulder2'] as const,rand()) : roll < .86 ? pick(tufts,rand()) : 'pebble0';
      put(sprite,u,v,.7+rand()*.4,.86+rand()*.24,SMALL);
    }
  };
  for (const r of land.ridges) {
    if (r.radius < 2.8) put(pick(outcrops,rand()),r.x,r.z,r.radius/2.02,.94+rand()*.14,SOLID);
    else {
      put(pick(cliffs,rand()),r.x,r.z,r.radius/4.45,.94+rand()*.13,SOLID);
      put(pick(outcrops,rand()),r.x+(rand()-.5)*r.radius,r.z+r.radius*.52,r.radius*.21,.92+rand()*.16,SOLID);
    }
    skirt(r.x,r.z,r.radius);
  }
  for (const grove of land.groves) {
    rand = seed(grove.seed);
    const inside = (x: number, z: number, margin: number) =>
      grove.patches.some(p => dist2(p,{x,z}) < (p.radius-margin)**2);
    const fill = (tries: number, margin: number, gap: number, choose: () => Card['sprite'], low: number, high: number, kind: number) => {
      for (const p of grove.patches) for (let i=0;i<tries*p.radius*p.radius;i++) {
        const a = rand()*6.283, d = Math.sqrt(rand())*p.radius;
        const x = p.x+Math.cos(a)*d, z = p.z+Math.sin(a)*d;
        if (!inside(x,z,margin) || near(x,z,gap)) continue;
        claim(x,z);
        put(choose(),x,z,low+rand()*(high-low),.84+rand()*.3,kind);
      }
    };
    const palms = .16+rand()*.3;
    fill(3,.45,1.16,() => rand() < palms ? pick(crowns,rand()) : pick(canopy,rand()),.74,1.06,TALL);
    fill(2.2,.3,.8,() => pick(middle,rand()),.78,1.16,TALL);
    fill(3.4,-.1,.5,() => pick(edge,rand()),.66,1.08,SMALL);
    // Grass and seedlings soften the line where the wood meets the meadow.
    for (const p of grove.patches) for (let i=0;i<p.radius*9;i++) {
      const a = rand()*6.283, d = p.radius+rand()*rand()*1.7-.15;
      const x = p.x+Math.cos(a)*d, z = p.z+Math.sin(a)*d;
      if (inside(x,z,.2) || wet(x,z,.2) || paved.has(key(x,z)) || near(x,z,.4)) continue;
      claim(x,z);
      put(rand() < .14 ? pick(edge,rand()) : pick(tufts,rand()),x,z,.6+rand()*.5,.86+rand()*.26,SMALL);
    }
  }
  rand = seed(7331);
  const open = (x: number, z: number) => !wet(x,z,1.2) && !paved.has(key(x,z)) && !land.inForest(x,z) &&
    !(Math.abs(x) > HOME-13 && Math.abs(x) < HOME+13 && Math.abs(z) < 12) &&
    !land.ridges.some(r => dist2(r,{x,z}) < (r.radius+.4)**2) && !(Math.abs(x) < 13 && crossing(z,.8)) &&
    !CRATES.some(c => dist2(c,{x,z}) < 2.5);
  // Meadows grow in drifts, never as an even sprinkle.
  for (let i=0;i<1500;i++) {
    const cx = (rand()*2-1)*(X-1), cz = (rand()*2-1)*(Z-1), roll = rand();
    const count = 2+Math.floor(rand()*7), spread = .7+rand()*2.2;
    for (let j=0;j<count;j++) {
      const a = rand()*6.283, d = spread*Math.sqrt(rand()), x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d;
      if (!open(x,z) || near(x,z,.36)) continue;
      claim(x,z);
      const sprite: Sprite = roll < .62 ? pick(tufts,rand()) : roll < .7 ? 'flower0' : roll < .75 ? 'flower1' :
        roll < .86 ? pick(['fern0','shrub2','grass1','grass0'] as const,rand()) : pick(['pebble0','pebble1','boulder2','boulder0','grass2'] as const,rand());
      put(sprite,x,z,.62+rand()*.48,.88+rand()*.24,SMALL);
    }
  }
  for (let i=0;i<60;i++) {
    const x = (rand()*2-1)*(X-4), z = (rand()*2-1)*(Z-4);
    if (open(x,z)) put(i%3 ? 'boulder1' : 'log0',x,z,.7+rand()*.35,.9+rand()*.2,SMALL);
  }
  // River banks: reeds in the shallows, palms and ferns above them.
  for (const s of [-1,1]) for (let z=-Z-2;z<Z+2;z+=.46+rand()*.5) {
    if (crossing(z,1.1)) continue;
    const w = shore(z), roll = rand();
    const x = s*(w+(roll < .4 ? rand()*.35-.2 : .3+rand()*1.3));
    const sprite: Sprite = roll < .4 ? 'reed0' : roll < .54 ? pick(tufts,rand()) : roll < .7 ? pick(edge,rand()) :
      roll < .8 ? pick(['boulder0','boulder1','boulder2'] as const,rand()) : roll < .93 ? 'pebble1' : pick(crowns,rand());
    put(sprite,x,z,.62+rand()*.42,.88+rand()*.24,sprite.startsWith('palm') ? TALL : SMALL);
  }
  // Jungle and cliffs wall in the arena without touching a walkable cell.
  const wall = (x: number, z: number, depth: number) => {
    const roll = rand();
    if (Math.abs(x) < shore(z)+1.6) return;
    if (depth === 1 && roll < .16) { put(pick(cliffs,rand()),x,z,.66+rand()*.5,.92+rand()*.12,SOLID); return; }
    put(roll < .32 ? pick(crowns,rand()) : roll < .82 ? pick(canopy,rand()) : pick(middle,rand()),x,z,.82+rand()*.3,.82+rand()*.26,TALL);
  };
  for (let depth=0;depth<4;depth++) {
    const out = .9+depth*1.7;
    for (const s of [-1,1]) {
      for (let x=-X-6;x<X+6;x+=1.5+rand()*.7) wall(x,s*(Z+out)+(rand()-.5),depth);
      for (let z=-Z;z<Z;z+=1.35+rand()*.6) wall(s*(X+out)+(rand()-.5),z,depth);
      if (!depth) for (let x=-X;x<X;x+=.8+rand()*.5) if (!wet(x,s*Z,.6)) put(pick(edge,rand()),x,s*(Z+.1+rand()*.5),.7+rand()*.4,.85+rand()*.25,SMALL);
      if (!depth) for (let z=-Z;z<Z;z+=.8+rand()*.5) put(pick(edge,rand()),s*(X+.1+rand()*.5),z,.7+rand()*.4,.85+rand()*.25,SMALL);
    }
  }
  return cards.sort((a,b) => a.z-b.z);
}

export const atlasRect = (sprite: Sprite) => {
  const [x,y,w,h] = SPRITES[sprite];
  return [x/ATLAS_W,y/ATLAS_H,(x+w)/ATLAS_W,(y+h)/ATLAS_H];
};

// One map-wide sheet steers the ground shader. Red is bare earth, green is
// forest floor and blue is baked shade. Screen blending keeps them apart.
export function survey(nature: Nature, land: Landscape, tracks: Road[], cards: Card[], halfW: number, halfH: number) {
  // Phones get a smaller sheet to spare memory and loading time.
  const px = window.matchMedia('(pointer: coarse)').matches ? 8 : Math.min(12,Math.floor(4096/(halfW*2)));
  const ctx = paintCanvas(halfW*2*px,halfH*2*px), rand = seed(97);
  ctx.fillStyle = '#000';
  ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.setTransform(px,0,0,px,halfW*px,halfH*px);
  ctx.globalCompositeOperation = 'screen';
  const blot = (x: number, z: number, w: number, h: number, color: string, strength: number, core = 0) => {
    const fill = ctx.createRadialGradient(0,0,core,0,0,1);
    fill.addColorStop(0,`rgba(${color},${strength})`);
    fill.addColorStop(.5,`rgba(${color},${strength*.62})`);
    fill.addColorStop(1,`rgba(${color},0)`);
    ctx.save();
    ctx.translate(x,z);
    ctx.scale(w,h);
    ctx.fillStyle = fill;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  };
  const EARTH = '255,0,0', WOOD = '0,255,0', SHADE = '0,0,255';
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const {points,width} of tracks) {
    const trace = (offset: number) => {
      ctx.beginPath();
      points.forEach((p,i) => {
        const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)], d = Math.hypot(b.x-a.x,b.z-a.z) || 1;
        ctx.lineTo(p.x-(b.z-a.z)/d*offset,p.z+(b.x-a.x)/d*offset);
      });
      ctx.stroke();
    };
    for (const [size,power] of [[2.9,.13],[2.35,.18],[1.8,.26],[1.3,.2]]) {
      ctx.lineWidth = width*size;
      ctx.strokeStyle = `rgba(${EARTH},${power})`;
      trace(0);
    }
    // Two worn ruts with a paler ridge between them.
    for (const s of [-1,1]) {
      ctx.lineWidth = .62; ctx.strokeStyle = `rgba(${EARTH},.45)`; trace(s*width*.45);
      ctx.lineWidth = .46; ctx.strokeStyle = `rgba(${SHADE},.13)`; trace(s*width*.45);
      ctx.lineWidth = .2; ctx.strokeStyle = `rgba(${SHADE},.16)`; trace(s*width*.45+.09);
    }
    for (const p of points) if (rand() < .3)
      blot(p.x+(rand()-.5)*width*2.4,p.z+(rand()-.5)*width*2.4,.8+rand()*1.6,.6+rand(),EARTH,.3+rand()*.3);
  }
  for (const s of [-1,1]) {
    // Traffic has worn the yard bare in places, with turf left between.
    for (let i=0;i<20;i++) {
      const a = i*2.4, d = 2+Math.sqrt(i/20)*11;
      blot(s*HOME+Math.cos(a)*d,Math.sin(a)*d*.85,2+rand()*2.6,1.4+rand()*1.9,EARTH,.22+rand()*.42);
    }
    for (const z of BRIDGES) blot(s*7.4,z,5.4,crossingWidth(z)+1.8,EARTH,.95,.35);
    for (let z=-halfH;z<halfH;z+=.5) {
      const w = shore(z);
      blot(s*(w-.4),z,2.2+rand()*.8,1.1,EARTH,.62);
      blot(s*(w-.5),z,1.35,.95,SHADE,.34);
    }
  }
  for (const c of CRATES) blot(c.x,c.z,2.7,2.2,EARTH,.7);
  for (let i=0;i<330;i++) blot((rand()*2-1)*X,(rand()*2-1)*Z,1.2+rand()*4.8,.9+rand()*3,EARTH,.24+rand()*.46);
  // Damp hollows and rises keep wide meadows from looking flat.
  for (let i=0;i<260;i++) blot((rand()*2-1)*X,(rand()*2-1)*Z,3+rand()*8,2+rand()*5,SHADE,.08+rand()*.2);
  for (const r of land.ridges) {
    blot(r.x,r.z,r.radius*1.55,r.radius*1.5,EARTH,.72,.4);
    blot(r.x,r.z,r.radius*1.3,r.radius*1.25,WOOD,.7,.5);
  }
  for (const grove of land.groves) for (const p of grove.patches)
    blot(p.x,p.z,p.radius*1.32,p.radius*1.28,WOOD,.95,.55);
  ctx.fillStyle = `rgba(${WOOD},1)`;
  ctx.beginPath();
  ctx.rect(-halfW,-halfH,halfW*2,halfH*2);
  ctx.rect(-X,-Z,X*2,Z*2);
  ctx.fill('evenodd');
  // Tint the grey shadow sheet blue once, then stamp it under every plant.
  const stamp = paintCanvas(nature.shade.naturalWidth,nature.shade.naturalHeight);
  stamp.drawImage(nature.shade,0,0);
  stamp.globalCompositeOperation = 'multiply';
  stamp.fillStyle = '#00f';
  stamp.fillRect(0,0,stamp.canvas.width,stamp.canvas.height);
  for (const card of cards) {
    const [,,,,,,,,,u,v,side,reach] = SPRITES[card.sprite], r = reach*card.size;
    if (Math.abs(card.x) > X+5 || Math.abs(card.z) > Z+5) continue;
    ctx.drawImage(stamp.canvas,u,v,side,side,card.x-r,card.z-r,2*r,2*r);
  }
  return ctx.canvas;
}
