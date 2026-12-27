import { ART, X, Z, dist2, type Point } from './arsenal';
import { LOOKS } from './biomes';
import type { Biome, Ridge, Road } from './fields';
import { paintCanvas, seed } from './mesh';
import { ANCIENT, type Landscape, type Tree } from './landscape';

// Path-traced scenery. Sources are in art/awaken/blender/nature.py, which
// draws the same list of names for every climate.
const FOLDER = '/games/awaken/nature/';
const files = ['plants', 'shade', 'field', 'track', 'grove'] as const;
const names = ['palm0','palm1','palm2','areca0','areca1','banana0','banana1','tree0','tree1','tree2','tree3','shrub0','shrub1','shrub2',
  'fern0','fern1','grass0','grass1','grass2','reed0','flower0','flower1','boulder0','boulder1','boulder2','pebble0','pebble1','log0',
  'cliff0','cliff1','cliff2','cliff3','outcrop0','outcrop1','outcrop2','elder0','elder1','elder2'] as const;
export type Sprite = typeof names[number];
// Atlas rectangle in pixels, then the card in world units relative to its
// root (left, bottom, width, height), its true height, and the matching
// square in the shadow sheet followed by half its size in world units.
type Cut = readonly number[];
type Atlas = { width: number; height: number; sprites: Record<Sprite, Cut> };
export type Nature = Record<typeof files[number], HTMLImageElement> & { atlas: Atlas };

async function retry<V>(load: () => Promise<V>) {
  for (let attempt = 0; ; attempt++) {
    try { return await load(); }
    catch {
      if (attempt === 2) throw new Error('Không tải được cảnh vật. Hãy kiểm tra mạng rồi thử lại.');
      await new Promise(done => setTimeout(done, 400 + attempt * 900));
    }
  }
}
const fetchImage = (path: string) => retry(async () => {
  const image = new Image();
  image.src = path;
  await image.decode();
  return image;
});
const fetchAtlas = (path: string) => retry(async () => {
  const reply = await fetch(path);
  if (!reply.ok) throw new Error(String(reply.status));
  const atlas = await reply.json() as Atlas;
  if (names.some(name => !atlas.sprites?.[name])) throw new Error('Incomplete atlas');
  return atlas;
});

// Only the climate of the next mission is downloaded. A failed attempt is
// forgotten so that the next match can try again. The last two stay in
// memory, which covers a replay and the following mission.
const loaded = new Map<Biome, Promise<Nature>>();
export function loadNature(biome: Biome): Promise<Nature> {
  let set = loaded.get(biome);
  if (set) loaded.delete(biome);
  else set = Promise.all([fetchAtlas(FOLDER+biome+'/atlas.json'+ART), ...files.map(name => fetchImage(FOLDER+biome+'/'+name+'.webp'+ART))] as const)
    .then(([atlas,...images]) => ({ atlas, ...Object.fromEntries(files.map((name,i) => [name,images[i]])) }) as Nature)
    .catch(reason => { loaded.delete(biome); throw reason; });
  loaded.set(biome,set);
  if (loaded.size > 2) loaded.delete(loaded.keys().next().value!);
  return set;
}

// How a card reacts to the troops around it.
export const TALL = 0, SMALL = 1, SOLID = 2, GIANT = 3;
// `of` is the tree or rock it stands for. `wild` ones grow in a wood, and
// `edge` ones beyond the border of the map.
export type Card = Point & { sprite: Sprite; size: number; tint: number; kind: number; of?: Tree | Ridge; wild?: boolean; edge?: boolean; rest?: boolean };
export const isStone = (sprite: Sprite) => /^(boulder|pebble|outcrop|cliff|log)/.test(sprite);

const pick = <V,>(list: readonly V[], roll: number) => list[Math.floor(roll*list.length)];
const canopy: Sprite[] = ['tree0','tree1','tree2','tree3','tree0','tree3'];
const crowns: Sprite[] = ['palm0','palm1','palm2'];
const middle: Sprite[] = ['banana0','banana1','areca0','areca1','shrub1','fern1'];
const edge: Sprite[] = ['shrub0','shrub1','shrub2','fern0','fern1','areca0','shrub0'];
const tufts: Sprite[] = ['grass0','grass1','grass2','grass2','grass0'];
const cliffs: Sprite[] = ['cliff0','cliff1','cliff2','cliff3'];
const outcrops: Sprite[] = ['outcrop0','outcrop1','outcrop2'];
const elders: Sprite[] = ['elder0','elder1','elder2'];

// Everything that stands on the map at the start of a match, already in
// painter's order. What has been destroyed since is taken away later.
export function plant(land: Landscape): Card[] {
  const {field} = land, tracks = field.roads, {flora} = LOOKS[field.biome], walls = field.ruins.flatMap(r => r.patches);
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
  let of: Card['of'], wild: boolean | undefined, edging: boolean | undefined;
  const put = (sprite: Sprite, x: number, z: number, size: number, tint: number, kind: number) =>
    cards.push({sprite,x,z,size,tint,kind,of,wild,edge:edging});
  // Beaches stay bare for a few paces.
  const beach = field.sea ? 2.4 : 0;
  const wet = (x: number, z: number, gap: number) => field.wet && field.bank(x,z) < gap+beach;

  let rand = seed(409+field.seed);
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
  for (const r of land.rocks) {
    of = r;
    if (r.radius < 2.8) put(pick(outcrops,rand()),r.x,r.z,r.radius/2.02,.94+rand()*.14,SOLID);
    else {
      put(pick(cliffs,rand()),r.x,r.z,r.radius/4.45,.94+rand()*.13,SOLID);
      put(pick(outcrops,rand()),r.x+(rand()-.5)*r.radius,r.z+r.radius*.52,r.radius*.21,.92+rand()*.16,SOLID);
    }
    skirt(r.x,r.z,r.radius);
    // Rubble that only shows once the rock has been blown to pieces.
    if (r.rank === 'rock') for (let i=Math.round(r.radius*3)+2,n=i;i--;) {
      const a = i*2.4, d = r.radius*.85*Math.sqrt((i+.4)/n), roll = (i*5+cards.length)%7;
      cards.push({ sprite:roll < 2 ? 'boulder2' : roll < 4 ? 'boulder0' : roll < 5 ? 'pebble1' : 'pebble0', x:r.x+Math.sin(a)*d, z:r.z+Math.cos(a)*d*.9,
        size:.6+roll*.07, tint:.8+roll*.05, kind:SMALL, of, rest:true });
    }
  }
  of = undefined;
  // Rocks shore up the sides of the hills one can climb, clear of the ramps.
  rand = seed(1187+field.seed);
  for (const m of field.mounds) {
    const free = (a: number, gap: number) => m.ramps.every(turn => {
      const u = Math.sin(a-turn)*(m.radius+1), v = Math.cos(a-turn);
      return v < 0 || Math.abs(u) > gap;
    });
    for (let a=0;a<6.283;a+=(.8+rand()*.9)/m.radius) {
      if (!free(a,4)) continue;
      const d = m.radius+1.25+rand()*.6, x = m.x+Math.sin(a)*d, z = m.z+Math.cos(a)*d, roll = rand();
      if (roll < .62) put(pick(outcrops,rand()),x,z,.42+rand()*.4,.9+rand()*.18,SOLID);
      else if (roll < .86) put(pick(['boulder0','boulder1','boulder2'] as const,rand()),x,z,.9+rand()*.7,.88+rand()*.2,SOLID);
      else put(pick(edge,rand()),x,z,.7+rand()*.5,.8+rand()*.3,SMALL);
      if (rand() < .6) put(rand() < .6 ? pick(tufts,rand()) : pick(edge,rand()),x+Math.sin(a)*.6,z+Math.cos(a)*.6,.6+rand()*.4,.85+rand()*.25,SMALL);
    }
    // Stones mark both edges of a ramp and the brink of the top.
    for (const turn of m.ramps) for (const s of [-1,1]) for (let d=.4;d<6.6;d+=.9+rand()*.7) {
      const x = m.x+Math.sin(turn)*(m.radius+d)+Math.cos(turn)*s*3.2, z = m.z+Math.cos(turn)*(m.radius+d)-Math.sin(turn)*s*3.2;
      put(rand() < .55 ? pick(['boulder0','boulder1','boulder2'] as const,rand()) : pick(tufts,rand()),x,z,.55+rand()*.4,.88+rand()*.2,SMALL);
    }
  }
  for (const r of field.ruins) for (const p of r.patches) for (let i=0;i<3;i++) {
    const a = rand()*6.283, x = p.x+Math.cos(a)*(p.radius+.5), z = p.z+Math.sin(a)*(p.radius+.5);
    if (r.patches.every(q => dist2(q,{x,z}) > (q.radius+.3)**2)) put(rand() < .6 ? pick(tufts,rand()) : rand() < .5 ? pick(edge,rand()) : 'pebble0',x,z,.6+rand()*.4,.8+rand()*.3,SMALL);
  }
  // Ancient trees. Some country has kept many of them and some hardly any.
  const age = [1,.45,.75][field.seed%3], giants: Point[] = [];
  const giant = (x: number, z: number, size: number, gap = 0) => {
    if (gap && giants.some(g => dist2(g,{x,z}) < gap*gap)) return false;
    giants.push({x,z});
    claim(x,z);
    put(pick(elders,rand()),x,z,size,.82+rand()*.24,GIANT);
    return true;
  };
  wild = true;
  for (const grove of land.groves) {
    rand = seed(grove.seed*3+5);
    // They rise out of the middle of the larger woods.
    const heart = grove.patches.filter(p => p.radius > 2.1), n = Math.min(5,Math.round(heart.length*.5*age));
    for (let i=0;i<n;i++) {
      const p = heart[Math.floor((i+rand())/n*heart.length)];
      if (Math.abs(p.x) < X-2 && Math.abs(p.z) < Z-2) giant(p.x+(rand()-.5)*.8,p.z+(rand()-.5)*.8,1.02+rand()*.36,7);
    }
    rand = seed(grove.seed);
    const inside = (x: number, z: number, margin: number) =>
      grove.patches.some(p => dist2(p,{x,z}) < (p.radius-margin)**2);
    const fill = (tries: number, margin: number, gap: number, choose: () => Card['sprite'], low: number, high: number, kind: number) => {
      for (const p of grove.patches) for (let i=0;i<tries*p.radius*p.radius;i++) {
        const a = rand()*6.283, d = Math.sqrt(rand())*p.radius;
        const x = p.x+Math.cos(a)*d, z = p.z+Math.sin(a)*d;
        if (!inside(x,z,margin) || near(x,z,gap)) continue;
        claim(x,z);
        put(choose(),x,z,low+rand()*(high-low),.68+rand()*.42,kind);
      }
    };
    const palms = flora.crowns[0]+rand()*flora.crowns[1];
    fill(flora.canopy,.45,1.16,() => rand() < palms ? pick(crowns,rand()) : pick(canopy,rand()),.74,1.06,TALL);
    fill(flora.middle,.3,.8,() => pick(middle,rand()),.78,1.16,TALL);
    fill(flora.edge,-.1,.5,() => pick(edge,rand()),.66,1.08,SMALL);
    // Grass and seedlings soften the line where the wood meets the meadow.
    for (const p of grove.patches) for (let i=0;i<p.radius*flora.fringe;i++) {
      const a = rand()*6.283, d = p.radius+rand()*rand()*1.7-.15;
      const x = p.x+Math.cos(a)*d, z = p.z+Math.sin(a)*d;
      if (inside(x,z,.2) || wet(x,z,.2) || paved.has(key(x,z)) || near(x,z,.4)) continue;
      claim(x,z);
      put(rand() < .14 ? pick(edge,rand()) : pick(tufts,rand()),x,z,.6+rand()*.5,.86+rand()*.26,SMALL);
    }
  }
  wild = undefined;
  rand = seed(7331+field.seed);
  // Undergrowth gives way to buildings by itself. Only the middle of a base
  // is trodden bare.
  const open = (x: number, z: number) => !wet(x,z,1.2) && !paved.has(key(x,z)) && !land.wooded(x,z) &&
    !field.homes.some(h => Math.abs(x-h.x) < 5 && Math.abs(z-h.z) < 5) &&
    !land.rocks.some(r => dist2(r,{x,z}) < (r.radius+.4)**2) && !walls.some(r => dist2(r,{x,z}) < (r.radius+.4)**2) &&
    !field.mounds.some(m => {
      // Grass grows on top. The sides are rock and the ramps are worn bare.
      const d = Math.sqrt(dist2(m,{x,z}));
      return d > m.radius-.7 && d < m.radius+2.4 || d < m.reach && m.ramps.some(turn => {
        const u = (x-m.x)*Math.sin(turn)+(z-m.z)*Math.cos(turn), v = (x-m.x)*Math.cos(turn)-(z-m.z)*Math.sin(turn);
        return u > 0 && Math.abs(v) < 3.4;
      });
    }) && !field.crossings.some(c => Math.abs(x-c.x) < 13 && Math.abs(z-c.z) < field.span(c)+.8) &&
    !field.crates.some(c => dist2(c,{x,z}) < 2.5);
  // Trees in the open, with bushes and long grass in their shade.
  const exotic = flora.crowns[0]+rand()*flora.crowns[1]*.6;
  for (const t of land.flora) {
    of = t;
    if (t.age === ANCIENT) {
      giant(t.x,t.z,t.size);
      of = undefined;
      for (let i=0;i<7;i++) {
        const a = rand()*6.283, d = 1+rand()*1.9, x = t.x+Math.cos(a)*d, z = t.z+Math.sin(a)*d;
        if (!open(x,z) || near(x,z,.6)) continue;
        claim(x,z);
        put(rand() < .5 ? pick(edge,rand()) : pick(tufts,rand()),x,z,.5+rand()*.36,.66+rand()*.3,SMALL);
      }
      continue;
    }
    claim(t.x,t.z);
    put(rand() < exotic ? pick(crowns,rand()) : pick(canopy,rand()),t.x,t.z,t.size,.7+rand()*.36,TALL);
    of = undefined;
    for (let i=0;i<3;i++) {
      const a = rand()*6.283, d = .8+rand()*1.7, x = t.x+Math.cos(a)*d, z = t.z+Math.sin(a)*d, roll = rand();
      if (!open(x,z) || near(x,z,.6)) continue;
      claim(x,z);
      put(roll < .55 ? pick(edge,rand()) : roll < .66 ? pick(middle,rand()) : pick(tufts,rand()),x,z,.6+rand()*.42,.66+rand()*.3,SMALL);
    }
  }
  // Thickets of a few bushes break up the wide meadows.
  for (let i=0;i<flora.scrub;i++) {
    const cx = (rand()*2-1)*(X-2), cz = (rand()*2-1)*(Z-2), count = 2+Math.floor(rand()*4);
    for (let j=0;j<count;j++) {
      const a = rand()*6.283, d = rand()*1.8, x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d;
      if (!open(x,z) || near(x,z,.6)) continue;
      claim(x,z);
      put(pick(edge,rand()),x,z,.55+rand()*.5,.66+rand()*.32,SMALL);
    }
  }
  // Drifts of flowers and low growth in the lawn, never an even sprinkle.
  // Long grass stays out of the open, where it would only clutter the view.
  for (let i=0;i<flora.meadow;i++) {
    const cx = (rand()*2-1)*(X-1), cz = (rand()*2-1)*(Z-1), roll = rand();
    const count = 3+Math.floor(rand()*6), spread = .7+rand()*1.7;
    for (let j=0;j<count;j++) {
      const a = rand()*6.283, d = spread*Math.sqrt(rand()), x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d;
      if (!open(x,z) || near(x,z,.36)) continue;
      claim(x,z);
      const sprite: Sprite = roll < .4 ? 'grass2' : roll < .64 ? 'flower0' : roll < .82 ? 'flower1' : pick(['fern0','shrub2'] as const,rand());
      put(sprite,x,z,.5+rand()*.34,.82+rand()*.22,SMALL);
    }
  }
  for (let i=0;i<flora.rocks;i++) {
    const x = (rand()*2-1)*(X-4), z = (rand()*2-1)*(Z-4);
    if (open(x,z)) put(i%3 ? 'boulder1' : 'log0',x,z,.7+rand()*.35,.9+rand()*.2,SMALL);
  }
  // River banks: reeds in the shallows, palms and ferns above them.
  if (field.crossings.length) for (const s of [-1,1]) for (let z=-Z-2;z<Z+2;z+=.46+rand()*.5) {
    if (field.crossed(z,1.1)) continue;
    const w = field.shore(z), roll = rand();
    const x = field.course(z)+s*(w+(roll < .4 ? rand()*.35-.2 : .3+rand()*1.3));
    const sprite: Sprite = roll < .4 ? 'reed0' : roll < .54 ? pick(tufts,rand()) : roll < .7 ? pick(edge,rand()) :
      roll < .8 ? pick(['boulder0','boulder1','boulder2'] as const,rand()) : roll < .93 ? 'pebble1' : pick(crowns,rand());
    put(sprite,x,z,.62+rand()*.42,.88+rand()*.24,sprite.startsWith('palm') ? TALL : SMALL);
  }
  // Driftwood, stones and the odd palm along the beach.
  if (field.sea) for (let i=0;i<2600;i++) {
    const x = (rand()*2-1)*(X+4), z = (rand()*2-1)*(Z+4), d = field.bank(x,z), roll = rand();
    if (d < -.7 || d > 5.5 || !field.crates.every(c => dist2(c,{x,z}) > 3) || near(x,z,.8)) continue;
    if (d < .9 ? roll > .3 : roll > .42) continue;
    claim(x,z);
    const sprite: Sprite = d < .4 ? pick(['boulder0','boulder1','boulder2','reed0'] as const,rand()) : d < 2.4 ? pick(['pebble0','pebble1','pebble1','boulder2'] as const,rand()) :
      roll < .07 ? pick(crowns,rand()) : roll < .1 ? 'log0' : pick(tufts,rand());
    put(sprite,x,z,.6+rand()*.45,.86+rand()*.24,sprite.startsWith('palm') ? TALL : SMALL);
  }
  // Jungle and cliffs wall in the arena without touching a walkable cell.
  edging = true;
  const wall = (x: number, z: number, depth: number) => {
    const roll = rand();
    if (wet(x,z,1.6)) return;
    if (depth === 1 && roll < flora.rim[0]) { put(pick(cliffs,rand()),x,z,.66+rand()*.5,.92+rand()*.12,SOLID); return; }
    if (flora.rim[1] < 1 && rand() > flora.rim[1]) return;
    // A few old ones tower over the edge of the world.
    if (depth > 1 && rand() < .14*age && giant(x,z,1.15+rand()*.4,8)) return;
    put(roll < .32 ? pick(crowns,rand()) : roll < .82 ? pick(canopy,rand()) : pick(middle,rand()),x,z,.82+rand()*.3,.68+rand()*.38,TALL);
  };
  for (let depth=0;depth<4;depth++) {
    const out = .9+depth*1.7;
    for (const s of [-1,1]) {
      for (let x=-X-6;x<X+6;x+=1.5+rand()*.7) wall(x,s*(Z+out)+(rand()-.5),depth);
      for (let z=-Z;z<Z;z+=1.35+rand()*.6) wall(s*(X+out)+(rand()-.5),z,depth);
      if (!depth) for (let x=-X;x<X;x+=.8+rand()*.5) if (!wet(x,s*Z,.6)) put(pick(edge,rand()),x,s*(Z+.1+rand()*.5),.7+rand()*.4,.85+rand()*.25,SMALL);
      if (!depth) for (let z=-Z;z<Z;z+=.8+rand()*.5) if (!wet(s*X,z,.6)) put(pick(edge,rand()),s*(X+.1+rand()*.5),z,.7+rand()*.4,.85+rand()*.25,SMALL);
    }
  }
  return cards.sort((a,b) => a.z-b.z);
}

export const atlasRect = ({width,height,sprites}: Atlas, sprite: Sprite) => {
  const [x,y,w,h] = sprites[sprite];
  return [x/width,y/height,(x+w)/width,(y+h)/height];
};

// One map-wide sheet steers the ground shader. Red is bare earth, green is
// forest floor and blue is baked shade. Screen blending keeps them apart.
export function survey(nature: Nature, land: Landscape, cards: Card[], halfW: number, halfH: number) {
  const {field} = land, tracks: Road[] = field.roads;
  // Phones get a smaller sheet to spare memory and loading time.
  const px = window.matchMedia('(pointer: coarse)').matches ? 8 : Math.min(12,Math.floor(4096/(halfW*2)));
  const ctx = paintCanvas(halfW*2*px,halfH*2*px), rand = seed(97+field.seed);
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
  // Traffic has worn every yard and post bare in places, with turf between.
  const yard = (p: Point, reach: number, n: number) => {
    for (let i=0;i<n;i++) {
      const a = i*2.4, d = 2+Math.sqrt(i/n)*reach;
      blot(p.x+Math.cos(a)*d,p.z+Math.sin(a)*d*.85,2+rand()*2.6,1.4+rand()*1.9,EARTH,.22+rand()*.42);
    }
  };
  for (const h of field.homes) yard(h,11,20);
  for (const s of field.sites) yard(s,8,14);
  for (const c of field.camps) yard(c,10,16);
  if (field.exit) yard(field.exit,8,14);
  if (field.crossings.length) for (const s of [-1,1]) {
    for (const c of field.crossings) blot(c.x+s*7.4,c.z,5.4,field.span(c)+1.8,EARTH,.95,.35);
    for (let z=-halfH;z<halfH;z+=.5) {
      const x = field.course(z), w = field.shore(z);
      blot(x+s*(w-.4),z,2.2+rand()*.8,1.1,EARTH,.62);
      blot(x+s*(w-.5),z,1.35,.95,SHADE,.34);
    }
  }
  // Sand along the shore, broader where the coast is flat.
  if (field.sea) for (let x=-halfW+1;x<halfW;x+=1.6) for (let z=-halfH+1;z<halfH;z+=1.6) {
    const d = field.bank(x,z);
    if (d < -3 || d > 4.6) continue;
    blot(x+(rand()-.5),z+(rand()-.5),2.3+rand()*1.3,1.9+rand(),EARTH,d < 2.4 ? .7 : .34);
  }
  for (const c of field.crates) blot(c.x,c.z,2.7,2.2,EARTH,.7);
  for (let i=0;i<56;i++) blot((rand()*2-1)*X,(rand()*2-1)*Z,4.4+rand()*6.5,3.2+rand()*4.4,EARTH,.16+rand()*.26);
  // Damp hollows and rises keep wide meadows from looking flat.
  for (let i=0;i<110;i++) blot((rand()*2-1)*X,(rand()*2-1)*Z,8+rand()*12,5.5+rand()*8,SHADE,.05+rand()*.08);
  for (const r of land.rocks) {
    blot(r.x,r.z,r.radius*1.55,r.radius*1.5,EARTH,.72,.4);
    blot(r.x,r.z,r.radius*1.3,r.radius*1.25,WOOD,.7,.5);
  }
  for (const m of field.mounds) {
    // Trodden ground on top and up the ramps, with a soft shade round the foot.
    blot(m.x+1.1,m.z-.8,m.radius+4.4,m.radius+4,SHADE,.34,.6);
    blot(m.x,m.z,m.radius*.9,m.radius*.85,EARTH,.34);
    for (const turn of m.ramps) for (let d=-3;d<10;d+=1.1)
      blot(m.x+Math.sin(turn)*(m.radius+d)+(rand()-.5)*.7,m.z+Math.cos(turn)*(m.radius+d)+(rand()-.5)*.7,2.7,2.7,EARTH,.42+rand()*.2);
  }
  for (const {patches} of field.ruins) for (const p of patches) {
    blot(p.x,p.z,p.radius*2,p.radius*1.9,EARTH,.5,.2);
    blot(p.x+.3,p.z-.2,p.radius*1.5,p.radius*1.45,SHADE,.4,.3);
  }
  for (const grove of land.groves) for (const p of grove.patches) {
    blot(p.x,p.z,p.radius*1.32,p.radius*1.28,WOOD,.95,.55);
    // The mass of a wood darkens the grass around it, most of all in its lee.
    blot(p.x+.7,p.z-.5,p.radius*1.8,p.radius*1.7,SHADE,.14);
  }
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
  const span = (card: Card) => nature.atlas.sprites[card.sprite][12]*card.size;
  const print = (on: CanvasRenderingContext2D, card: Card) => {
    const [,,,,,,,,,u,v,side] = nature.atlas.sprites[card.sprite], r = span(card);
    if (Math.abs(card.x) <= X+5 && Math.abs(card.z) <= Z+5) on.drawImage(stamp.canvas,u,v,side,side,card.x-r,card.z-r,2*r,2*r);
  };
  const alive = new Set(cards.filter(c => !c.rest));
  for (const card of alive) print(ctx,card);
  // Takes the shadows of plants that are gone off the sheet again. Screen
  // blending can be undone, except where a shadow was so deep that nothing
  // else came through. There the plants still standing are printed anew.
  const lift = (gone: Card[]): Patch => {
    for (const card of gone) alive.delete(card);
    const {width,height} = ctx.canvas;
    const edge = (n: number, size: number) => Math.max(0,Math.min(size,Math.round(n)));
    const west = Math.min(...gone.map(c => c.x-span(c))), east = Math.max(...gone.map(c => c.x+span(c)));
    const north = Math.min(...gone.map(c => c.z-span(c))), south = Math.max(...gone.map(c => c.z+span(c)));
    const left = edge((west+halfW)*px-1,width), right = edge((east+halfW)*px+1,width);
    const top = edge((north+halfH)*px-1,height), bottom = edge((south+halfH)*px+1,height);
    const w = Math.max(1,right-left), h = Math.max(1,bottom-top), image = ctx.getImageData(left,top,w,h), {data} = image;
    // Share of the light that gets past the shadows of all these plants.
    const passed = (list: Card[]) => {
      const lone = paintCanvas(w,h), share = new Float32Array(w*h).fill(1);
      // One by one is more exact. A whole wood is printed in one go.
      if (list.length > 6) {
        lone.fillStyle = '#000';
        lone.fillRect(0,0,w,h);
        lone.globalCompositeOperation = 'screen';
        lone.setTransform(px,0,0,px,halfW*px-left,halfH*px-top);
        for (const card of list) print(lone,card);
        const all = lone.getImageData(0,0,w,h).data;
        for (let i=0;i<share.length;i++) share[i] = 1-all[i*4+2]/255;
        return share;
      }
      for (const card of list) {
        lone.setTransform(1,0,0,1,0,0);
        lone.fillStyle = '#000';
        lone.fillRect(0,0,w,h);
        lone.setTransform(px,0,0,px,halfW*px-left,halfH*px-top);
        print(lone,card);
        const own = lone.getImageData(0,0,w,h).data;
        for (let i=0;i<share.length;i++) share[i] *= 1-own[i*4+2]/255;
      }
      return share;
    };
    const away = passed(gone), near = [...alive].filter(c => { const r = span(c); return c.x+r > west && c.x-r < east && c.z+r > north && c.z-r < south; }), kept = passed(near);
    let sum = 0, n = 0;
    for (let i=0;i<away.length;i++) if (away[i] > .4 && kept[i] > .4) { sum += (1-data[i*4+2]/255)/away[i]/kept[i]; n++; }
    const bare = n ? Math.min(1,sum/n) : .9;
    for (let i=0;i<away.length;i++) {
      if (away[i] > .995) continue;
      const sure = Math.max(0,Math.min(1,(away[i]-.12)/.25)), light = Math.min(1,(1-data[i*4+2]/255)/Math.max(.05,away[i]));
      data[i*4+2] = Math.round((1-light*sure-bare*kept[i]*(1-sure))*255);
    }
    ctx.putImageData(image,left,top);
    return { left, bottom:height-top-h, width:w, height:h, data };
  };
  // A plant that has grown back throws its shadow again.
  const lay = (back: Card[]): Patch => {
    const {width,height} = ctx.canvas, edge = (n: number, size: number) => Math.max(0,Math.min(size,Math.round(n)));
    for (const card of back) { alive.add(card); print(ctx,card); }
    const left = edge((Math.min(...back.map(c => c.x-span(c)))+halfW)*px-1,width), right = edge((Math.max(...back.map(c => c.x+span(c)))+halfW)*px+1,width);
    const top = edge((Math.min(...back.map(c => c.z-span(c)))+halfH)*px-1,height), bottom = edge((Math.max(...back.map(c => c.z+span(c)))+halfH)*px+1,height);
    const w = Math.max(1,right-left), h = Math.max(1,bottom-top);
    return { left, bottom:height-top-h, width:w, height:h, data:ctx.getImageData(left,top,w,h).data };
  };
  // What a crater has left of a hill throws a shadow of its own shape.
  const trim = (cut: Card[], {x,z,radius}: {x: number; z: number; radius: number}): Patch => {
    const patch = lift(cut), {left,bottom,width,height} = patch;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-halfW,-halfH,halfW*2,halfH*2);
    ctx.moveTo(x+radius,z);
    ctx.arc(x,z,radius,0,6.2832);
    ctx.clip('evenodd');
    for (const card of cut) print(ctx,card);
    ctx.restore();
    return { left, bottom, width, height, data:ctx.getImageData(left,ctx.canvas.height-bottom-height,width,height).data };
  };
  return { sheet:ctx.canvas, lift, lay, trim };
}
// Part of the survey that has changed, measured from its lower left corner.
export type Patch = { left: number; bottom: number; width: number; height: number; data: Uint8ClampedArray };
