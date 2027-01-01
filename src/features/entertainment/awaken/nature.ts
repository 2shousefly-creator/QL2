import { ART, X, Z, dist2, type Point } from './arsenal';
import { LOOKS } from './biomes';
import { bulge, type Biome, type Ridge, type Road } from './fields';
import { paintCanvas, seed } from './mesh';
import { ANCIENT, type Landscape, type Tree } from './landscape';

// Path-traced scenery. Sources are in art/awaken/blender/nature.py, which
// draws the same list of names for every climate.
const FOLDER = '/games/awaken/nature/';
// Goes up when only the scenery has changed, so nothing else is fetched again.
const ISSUE = ART+'.1';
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
export type Nature = Record<typeof files[number], HTMLImageElement> & { atlas: Atlas; crops?: HTMLImageElement[] };
// Only the countryside has fields to look at from close by.
const CROPS = ['green', 'ripe', 'young'] as const;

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
  else set = Promise.all([biome === 'que' ? Promise.all(CROPS.map(name => fetchImage(FOLDER+biome+'/'+name+'.webp'+ISSUE))) : undefined,fetchAtlas(FOLDER+biome+'/atlas.json'+ISSUE), ...files.map(name => fetchImage(FOLDER+biome+'/'+name+'.webp'+ISSUE))] as const)
    .then(([crops,atlas,...images]) => ({ atlas, crops, ...Object.fromEntries(files.map((name,i) => [name,images[i]])) }) as Nature)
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
const bushes: Sprite[] = ['shrub0','shrub1','shrub2'];
const stones: Sprite[] = ['boulder0','boulder1','boulder2'];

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
      const sprite = roll < .3 ? pick(edge,rand()) : roll < .52 ? pick(stones,rand()) : roll < .86 ? pick(tufts,rand()) : 'pebble0';
      put(sprite,u,v,.7+rand()*.4,.86+rand()*.24,SMALL);
    }
    // Stones that came down lie below it, the largest nearest to the foot.
    for (let i=Math.round(r*2.4);i--;) {
      const a = (rand()-.5)*3.4, far = rand()*rand(), u = x+Math.sin(a)*(r+.25+far*2.6), v = z+Math.cos(a)*(r*.96+.25+far*2.6);
      if (wet(u,v,.6) || paved.has(key(u,v)) || near(u,v,.45)) continue;
      claim(u,v);
      put(far < .3 ? pick(stones,rand()) : rand() < .7 ? 'pebble1' : 'pebble0',u,v,.95-far*.6+rand()*.2,.86+rand()*.22,SMALL);
    }
  };
  for (const r of land.rocks) {
    of = r;
    if (r.radius < 2.8) put(pick(outcrops,rand()),r.x,r.z,r.radius/2.02,.94+rand()*.14,SOLID);
    else {
      put(pick(cliffs,rand()),r.x,r.z,r.radius/4.45,.94+rand()*.13,SOLID);
      put(pick(outcrops,rand()),r.x+(rand()-.5)*r.radius,r.z+r.radius*.52,r.radius*.21,.92+rand()*.16,SOLID);
    }
    // Out at sea nothing grows. The swell has left a few stones at its foot.
    if (field.sea && field.bank(r.x,r.z) < 1.4) {
      for (let i=Math.round(r.radius*4);i--;) {
        const a = rand()*6.283, d = r.radius*(.8+rand()*.5);
        put(pick(stones,rand()),r.x+Math.cos(a)*d,r.z+Math.sin(a)*d*.94,.6+rand()*.5,.78+rand()*.2,SMALL);
      }
      continue;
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
    if (!m.round) for (let a=0;a<6.283;a+=(.55+rand()*.7)/m.radius) {
      if (!free(a,4.4)) continue;
      // The rock comes out in places where the side is steep. Between them it is
      // a grassy slope.
      const bare = Math.sin(a*2+m.z*.9)+.7*Math.sin(a*3+m.x*.5)+.3*Math.sin(a*7+m.z), steep = .5-.5*Math.sin(a+m.z);
      const d = m.radius*bulge(m,a)+.3+rand()*(1.3+steep), x = m.x+Math.sin(a)*d, z = m.z+Math.cos(a)*d;
      if (field.biome === 'que') {
        const roll = rand();
        if (roll < .55) put(roll < .1 ? pick(['banana0','banana1'] as const,rand()) : pick(roll < .34 ? bushes : tufts,rand()),x,z,.6+rand()*.5,.82+rand()*.26,SMALL);
      } else if (bare > .12) {
        const big = Math.min(1,bare)*(.45+rand()*.6);
        put(pick(outcrops,rand()),x,z,.34+big*.75,.88+rand()*.2,SOLID);
        if (rand() < .6) put(pick(stones,rand()),x+Math.sin(a)*(1+rand()*1.6),z+Math.cos(a)*(1+rand()*1.6),.6+rand()*.6,.88+rand()*.2,SMALL);
        if (rand() < .5) put(pick(edge,rand()),x+Math.sin(a)*.8,z+Math.cos(a)*.8+.1,.6+rand()*.5,.8+rand()*.3,SMALL);
      } else if (rand() < (bare > -.35 ? .6 : .22)) put(pick(rand() < .6 ? tufts : edge,rand()),x,z,.5+rand()*.5,.85+rand()*.25,SMALL);
    } else for (let a=0;a<6.283;a+=(.8+rand()*.9)/m.radius) {
      if (!free(a,4)) continue;
      const d = m.radius+1.25+rand()*.6, x = m.x+Math.sin(a)*d, z = m.z+Math.cos(a)*d, roll = rand();
      if (roll < .62) put(pick(outcrops,rand()),x,z,.42+rand()*.4,.9+rand()*.18,SOLID);
      else if (roll < .86) put(pick(stones,rand()),x,z,.9+rand()*.7,.88+rand()*.2,SOLID);
      else put(pick(edge,rand()),x,z,.7+rand()*.5,.8+rand()*.3,SMALL);
      if (rand() < .6) put(rand() < .6 ? pick(tufts,rand()) : pick(edge,rand()),x+Math.sin(a)*.6,z+Math.cos(a)*.6,.6+rand()*.4,.85+rand()*.25,SMALL);
    }
    // Stones mark both edges of a ramp and the brink of the top.
    for (const turn of m.ramps) for (const s of [-1,1]) for (let d=.4;d<6.6;d+=.9+rand()*.7) {
      const x = m.x+Math.sin(turn)*(m.radius+d)+Math.cos(turn)*s*3.2, z = m.z+Math.cos(turn)*(m.radius+d)-Math.sin(turn)*s*3.2;
      put(rand() < .55 ? pick(stones,rand()) : pick(tufts,rand()),x,z,.55+rand()*.4,.88+rand()*.2,SMALL);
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
    put(pick(field.biome === 'que' ? ['elder0','elder2','elder0','elder2','elder1','elder2','elder0'] as const : elders,rand()),x,z,size,.82+rand()*.24,GIANT);
    return true;
  };
  wild = true;
  for (const grove of land.groves) {
    rand = seed(grove.seed*3+5);
    const patches = grove.whole ?? grove.patches;
    // They rise out of the middle of the larger woods.
    const heart = patches.filter(p => p.radius > 2.1), n = Math.min(5,Math.round(heart.length*.5*age));
    for (let i=0;i<n;i++) {
      const p = heart[Math.floor((i+rand())/n*heart.length)];
      if (Math.abs(p.x) < X-2 && Math.abs(p.z) < Z-2) giant(p.x+(rand()-.5)*.8,p.z+(rand()-.5)*.8,1.02+rand()*.36,7);
    }
    rand = seed(grove.seed);
    const inside = (x: number, z: number, margin: number) =>
      patches.some(p => dist2(p,{x,z}) < (p.radius-margin)**2);
    const fill = (tries: number, margin: number, gap: number, choose: () => Card['sprite'], low: number, high: number, kind: number) => {
      for (const p of patches) for (let i=0;i<tries*p.radius*p.radius;i++) {
        const a = rand()*6.283, d = Math.sqrt(rand())*p.radius;
        const x = p.x+Math.cos(a)*d, z = p.z+Math.sin(a)*d;
        if (!inside(x,z,margin) || near(x,z,gap)) continue;
        claim(x,z);
        put(choose(),x,z,low+rand()*(high-low),.68+rand()*.42,kind);
      }
    };
    const palms = flora.crowns[0]+rand()*flora.crowns[1];
    // In the countryside two of the trees are clumps of bamboo.
    const {bamboo} = field;
    fill(flora.canopy,.45,1.16,() => bamboo ? rand() < .9 ? pick(['tree0','tree2'] as const,rand()) : 'tree3' : rand() < palms ? pick(crowns,rand()) : pick(canopy,rand()),
      bamboo ? .62 : .74,bamboo ? .88 : 1.06,TALL);
    fill(bamboo ? .5 : flora.middle,.3,.8,() => pick(middle,rand()),.78,1.16,TALL);
    fill(flora.edge,-.1,.5,() => pick(edge,rand()),.66,1.08,SMALL);
    // Grass and seedlings soften the line where the wood meets the meadow.
    for (const p of patches) for (let i=0;i<p.radius*flora.fringe;i++) {
      const a = rand()*6.283, d = p.radius+rand()*rand()*1.7-.15;
      const x = p.x+Math.cos(a)*d, z = p.z+Math.sin(a)*d;
      if (inside(x,z,.2) || wet(x,z,.2) || paved.has(key(x,z)) || near(x,z,.4)) continue;
      claim(x,z);
      put(rand() < .14 ? pick(edge,rand()) : pick(tufts,rand()),x,z,.6+rand()*.5,.86+rand()*.26,SMALL);
    }
  }
  wild = undefined;
  rand = seed(7331+field.seed);
  const farmed = (x: number, z: number) => field.ploughed({x,z},.6);
  // What is grown there stands in rows, unless the country bears nothing.
  for (const f of field.farms) {
    const crop = (field.biome === 'jungle' ? ['reed0','grass1'] : field.biome === 'plains' ? ['grass2','reed0'] : field.biome === 'desert' ? ['shrub2','grass0'] : ['grass0','grass0'] as const)[Math.floor(rand()*2)] as Sprite;
    const sin = Math.sin(f.turn), cos = Math.cos(f.turn), bare = field.biome === 'snow' ? .72 : field.biome === 'desert' ? .5 : .1;
    for (let v=-f.deep/2+.7;v<f.deep/2-.3;v+=1.18) for (let u=-f.wide/2+.6;u<f.wide/2-.3;u+=.62) {
      if (rand() < bare) continue;
      const p = u+(rand()-.5)*.24, q = v+(rand()-.5)*.16;
      put(crop,f.x+p*cos+q*sin,f.z-p*sin+q*cos,.62+rand()*.2,.84+rand()*.2,SMALL);
    }
  }
  if (field.biome === 'que') {
    const clear = (x: number, z: number, gap: number) => !paved.has(key(x,z)) && !near(x,z,gap) && !walls.some(w => dist2(w,{x,z}) < (w.radius+.5)**2) &&
      !field.sites.some(o => dist2(o,{x,z}) < 80) && !field.homes.some(o => dist2(o,{x,z}) < 500);
    const plant = (list: readonly Sprite[], x: number, z: number, size: number, gap: number) => {
      if (!clear(x,z,gap) || wet(x,z,.3)) return;
      claim(x,z);
      put(pick(list,rand()),x,z,size*(.85+rand()*.3),.84+rand()*.22,SMALL);
    };
    // Bananas grow behind a house and betel palms by its gate.
    for (const r of field.ruins) if (r.kind === 'house' || r.kind === 'shed') {
      const sin = Math.sin(r.turn), cos = Math.cos(r.turn);
      for (const [u,v,list,size] of [[-2.4,-3.9,['banana0','banana1'],1],[1.4,-4.2,['banana1','banana0'],.9],[3.9,2.9,['areca0','areca1'],1],[-3.9,2.5,['areca1','shrub1'],.95],[3.8,-2.2,['shrub1','fern1','flower1'],1]] as const) {
        if (rand() < .22) continue;
        const a = u+(rand()-.5)*.9, b = v+(rand()-.5)*.8, x = r.x+a*cos+b*sin, z = r.z-a*sin+b*cos;
        if (paved.has(key(x,z)) || wet(x,z,1) || near(x,z,1)) continue;
        claim(x,z);
        put(pick(list as readonly Sprite[],rand()),x,z,size*(.85+rand()*.3),.86+rand()*.2,SMALL);
      }
    }
    const {soil} = field;
    if (soil) for (let z=-Z+3;z<Z-3;z+=1.5) for (let x=-X+3;x<X-3;x+=1.5) {
      const u = x+(rand()-.5)*1.4, v = z+(rand()-.5)*1.4, dug = soil.brook(u,v), deep = soil.depth(u,v), roll = rand(), clump = .5+.5*Math.sin(u*.09+field.seed)*Math.cos(v*.11+1.3);
      // Along a ditch it is all long grass, with bananas and taro in clumps.
      if (dug > 1.1 && dug < 2.3) {
        if (roll < .34) plant(['grass1','reed0','grass2','shrub2'],u,v,.8,.9);
        else if (roll < .34+.2*clump*clump) plant(['banana0','shrub1','shrub0','banana1','shrub1'],u,v,.85,2.2);
      // Bushes keep to the edge of a field. Nothing stands in the middle.
      } else if (deep > -1.6 && deep < .2) {
        if (roll < .1) plant(tufts,u,v,.8,1);
        else if (roll < .1+.14*clump**3) plant(['shrub0','banana0','shrub2','shrub1'],u,v,.85,2.6);
      }
    }
    for (const p of field.ponds) for (let i=0;i<46;i++) {
      const a = rand()*6.283, k = 1.1+rand()*.28, x = p.x+Math.cos(a)*p.wide*k, z = p.z+Math.sin(a)*p.deep*k, roll = rand();
      if (field.bank(x,z) < .1) continue;
      plant(roll < .55 ? ['reed0','grass1','grass2'] : roll < .8 ? ['shrub1','fern1'] : ['banana1','areca1','banana0'],x,z,roll < .55 ? .85 : .9,roll < .55 ? .7 : 1.8);
    }
    // The gardens of a village fill whatever is free between the houses.
    for (const y of field.yards) for (let i=0;i<y.wide*y.deep*.13;i++) {
      const a = rand()*6.283, d = Math.sqrt(rand()), x = y.x+Math.cos(a)*d*y.wide, z = y.z+Math.sin(a)*d*y.deep, roll = rand();
      if (walls.some(w => dist2(w,{x,z}) < (w.radius+1.4)**2)) continue;
      plant(roll < .3 ? ['banana0','banana1'] : roll < .46 ? ['areca0','areca1'] : roll < .8 ? bushes : ['flower1','fern1','grass2'],x,z,roll < .46 ? .95 : .8,roll < .46 ? 2.6 : 1.7);
    }
  }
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
    !field.clearings.some(c => dist2(c,{x,z}) < 2.5) && !farmed(x,z);
  // Trees in the open, with bushes and long grass in their shade.
  const exotic = flora.crowns[0]+rand()*flora.crowns[1]*.6;
  for (const t of land.flora) {
    of = t;
    if (t.look && t.age !== ANCIENT) {
      claim(t.x,t.z);
      put(t.look as Sprite,t.x,t.z,t.size,.82+rand()*.2,TALL);
      of = undefined;
      continue;
    }
    if (t.age === ANCIENT) {
      if (t.look) {
        giants.push(t);
        claim(t.x,t.z);
        put(t.look as Sprite,t.x,t.z,t.size,.9+rand()*.14,GIANT);
      } else giant(t.x,t.z,t.size);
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
  // Whatever grows or lies about keeps to the foot of cliffs, ruins, hills
  // and woods and to their corners. The open ground between them, where the
  // armies meet, stays quiet: most of what is put there belongs to a spot of
  // cover, and `far` of all the rest is left out.
  const lees: (Point & { radius: number })[] = [...land.rocks,...land.rocks,...walls,...field.mounds,...land.groves.flatMap(g => g.whole ?? g.patches)];
  const spot = (share: number, far: number, deep: number): Point | null => {
    if (lees.length && rand() < share) {
      const s = lees[Math.floor(rand()*lees.length)], a = rand()*6.283, d = s.radius+.7+rand()*rand()*deep;
      return { x:s.x+Math.cos(a)*d, z:s.z+Math.sin(a)*d };
    }
    const p = { x:(rand()*2-1)*(X-2), z:(rand()*2-1)*(Z-2) };
    return rand() < Math.max(.82,far) ? null : p;
  };
  // Thickets of a few bushes.
  for (let i=0;i<flora.scrub*2.5;i++) {
    const at = spot(.8,.45,4), count = 2+Math.floor(rand()*5);
    if (!at) continue;
    const cx = at.x, cz = at.z;
    for (let j=0;j<count;j++) {
      const a = rand()*6.283, d = rand()*1.8, x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d;
      if (!open(x,z) || near(x,z,.6)) continue;
      claim(x,z);
      put(pick(edge,rand()),x,z,.55+rand()*.5,.66+rand()*.32,SMALL);
    }
  }
  // Drifts of flowers and low growth in the lawn, never an even sprinkle.
  // Long grass stays out of the open, where it would only clutter the view.
  for (let i=0;i<flora.meadow*2;i++) {
    const at = spot(.62,.6,6), roll = rand();
    const count = 3+Math.floor(rand()*7), spread = .7+rand()*1.7;
    if (!at) continue;
    const cx = at.x, cz = at.z;
    for (let j=0;j<count;j++) {
      const a = rand()*6.283, d = spread*Math.sqrt(rand()), x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d;
      if (!open(x,z) || near(x,z,.36)) continue;
      claim(x,z);
      const sprite: Sprite = roll < .4 ? 'grass2' : roll < .64 ? 'flower0' : roll < .82 ? 'flower1' : pick(['fern0','shrub2'] as const,rand());
      put(sprite,x,z,.5+rand()*.34,.82+rand()*.22,SMALL);
    }
  }
  for (let i=0;i<flora.rocks*2;i++) {
    const at = spot(.85,.4,5);
    if (!at) continue;
    const {x,z} = at;
    if (open(x,z)) put(i%3 ? 'boulder1' : 'log0',x,z,.7+rand()*.35,.9+rand()*.2,SMALL);
  }
  // River banks: reeds in the shallows, palms and ferns above them.
  if (field.crossings.length) for (const s of [-1,1]) for (let z=-Z-2;z<Z+2;z+=.46+rand()*.5) {
    if (field.crossed(z,1.1)) continue;
    const w = field.shore(z), roll = rand();
    const x = field.course(z)+s*(w+(roll < .4 ? rand()*.35-.2 : .3+rand()*1.3));
    const sprite: Sprite = roll < .4 ? 'reed0' : roll < .54 ? pick(tufts,rand()) : roll < .7 ? pick(edge,rand()) :
      roll < .8 ? pick(stones,rand()) : roll < .93 ? 'pebble1' : pick(crowns,rand());
    put(sprite,x,z,.62+rand()*.42,.88+rand()*.24,sprite.startsWith('palm') ? TALL : SMALL);
  }
  // Driftwood, stones and the odd palm along the beach.
  if (field.sea) for (let i=0;i<5200;i++) {
    const x = (rand()*2-1)*(X+4), z = (rand()*2-1)*(Z+4), d = field.bank(x,z), roll = rand();
    if (d < -.7 || d > 5.5 || !field.clearings.every(c => dist2(c,{x,z}) > 3) || near(x,z,.8)) continue;
    if (d < .9 ? roll > .3 : roll > .42) continue;
    claim(x,z);
    const sprite: Sprite = d < .4 ? pick(['boulder0','boulder1','boulder2','reed0'] as const,rand()) : d < 2.4 ? pick(['pebble0','pebble1','pebble1','boulder2'] as const,rand()) :
      roll < .07 ? pick(crowns,rand()) : roll < .1 ? 'log0' : pick(tufts,rand());
    put(sprite,x,z,.6+rand()*.45,.86+rand()*.24,sprite.startsWith('palm') ? TALL : SMALL);
  }
  // How far the forest outside comes in over the border here, from 0 to 1. It
  // has bays and tongues, never a straight edge.
  const tongue = (x: number, z: number) => {
    const along = Math.abs(z) > Z-4 ? x+(z > 0 ? 90 : 0) : z+(x > 0 ? 400 : 700);
    return Math.max(0,Math.min(1,.42+.34*Math.sin(along*.083+field.seed)+.24*Math.sin(along*.21+field.seed*1.7)+.16*Math.sin(along*.53)));
  };
  // Bushes and saplings thin out towards the field. Nobody has to go round them.
  const lace = (x: number, z: number, nx: number, nz: number) => {
    const reach = tongue(x,z), deep = .8+8*reach**1.8;
    for (let n=Math.round(.6+reach*6);n--;) {
      const d = rand()**1.5*deep, u = x+nx*d+(rand()-.5)*1.6, v = z+nz*d+(rand()-.5)*1.6, roll = rand();
      if (wet(u,v,.9) || tracks.some(r => r.points.some(q => dist2(q,{ x:u, z:v }) < (r.width+.8)**2))) continue;
      put(pick(d < deep*.45 && roll < .5 ? edge : roll < .62 ? bushes : tufts,rand()),u,v,(1.15-.5*d/deep)*(.7+rand()*.5),.84+rand()*.26,SMALL);
    }
  };
  for (const s of [-1,1]) {
    for (let x=-X+1;x<X-1;x+=1.1+rand()*.7) lace(x,s*(Z-.2),0,-s);
    for (let z=-Z+1;z<Z-1;z+=1.1+rand()*.7) lace(s*(X-.2),z,-s,0);
  }
  // Jungle and cliffs wall in the arena without touching a walkable cell.
  edging = true;
  const wall = (x: number, z: number, depth: number) => {
    const roll = rand();
    if (depth < 3) {
      const push = Math.max(.75-1.5*tongue(x,z)+(rand()-.5)*.9,.15-depth*1.7);
      if (Math.abs(z) > Z) z += Math.sign(z)*push; else x += Math.sign(x)*push;
    }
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
  // One kind of desert only: thorn trees, dry bushes and straw. Date palms and
  // reeds keep to the water.
  if (field.biome === 'desert') for (const c of cards) {
    const damp = field.wet && field.bank(c.x,c.z) < 12, roll = (Math.abs(Math.sin(c.x*12.9+c.z*78.2))*43758.5)%1;
    if (/^palm/.test(c.sprite) && !damp) c.sprite = (['tree0','tree1','tree3','tree2'] as const)[Math.floor(roll*4)];
    else if (/^areca/.test(c.sprite)) c.sprite = damp ? 'palm2' : roll < .5 ? 'tree2' : 'shrub1';
    else if (/^(banana|fern|flower)/.test(c.sprite)) c.sprite = damp ? 'reed0' : (['shrub0','shrub1','grass0','shrub2'] as const)[Math.floor(roll*4)];
    else if (c.sprite === 'elder0' || c.sprite === 'elder2' && !damp) c.sprite = 'elder1';
    if (damp || c.edge || isStone(c.sprite)) continue;
    // Smaller, paler and fewer of them.
    c.size *= /^(tree|palm)/.test(c.sprite) && !c.of && roll < .35 ? 0 : .8;
    c.tint *= 1.08;
  }
  return cards.filter(c => c.size > 0).sort((a,b) => a.z-b.z);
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
  const px = window.matchMedia('(pointer: coarse)').matches ? 8 : 10;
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
  // Tracked vehicles have ground the yard of a base down to bare earth, most of
  // all in the middle.
  for (const h of field.homes) for (let i=0;i<90;i++) {
    const a = i*2.4, d = Math.sqrt(i/90)*23;
    blot(h.x+Math.cos(a)*d*1.12,h.z+Math.sin(a)*d*.9,3.4+rand()*3.8,2.5+rand()*2.8,EARTH,(.8-.6*d/23)*(.55+rand()*.6),.1);
  }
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
  for (const y of field.yards) for (let i=0;i<y.wide*y.deep*.07;i++) {
    const a = rand()*6.283, d = Math.sqrt(rand())*.95;
    blot(y.x+Math.cos(a)*d*y.wide,y.z+Math.sin(a)*d*y.deep,3+rand()*3.4,2.2+rand()*2.4,EARTH,.26+rand()*.3);
  }
  for (const p of field.ponds) for (let a=0;a<6.28;a+=.16) {
    const x = p.x+Math.cos(a)*p.wide*1.02, z = p.z+Math.sin(a)*p.deep*1.02;
    blot(x,z,1.7+rand()*.6,1.2,EARTH,.5);
    blot(x,z,1.2,.9,SHADE,.3);
  }
  // Furrows of ploughed land.
  for (const f of field.farms) {
    ctx.save();
    ctx.translate(f.x,f.z);
    ctx.rotate(-f.turn);
    ctx.fillStyle = `rgba(${EARTH},.62)`;
    ctx.beginPath();
    ctx.roundRect(-f.wide/2,-f.deep/2,f.wide,f.deep,1.1);
    ctx.fill();
    for (let v=-f.deep/2+.1;v<f.deep/2-.4;v+=1.18) {
      ctx.fillStyle = `rgba(${SHADE},.3)`; ctx.fillRect(-f.wide/2+.4,v,f.wide-.8,.34);
      ctx.fillStyle = `rgba(${EARTH},.4)`; ctx.fillRect(-f.wide/2+.3,v+.42,f.wide-.6,.5);
    }
    ctx.restore();
  }
  // Sand along the shore, broader where the coast is flat.
  if (field.sea) for (let x=-halfW+1;x<halfW;x+=1.6) for (let z=-halfH+1;z<halfH;z+=1.6) {
    const d = field.bank(x,z);
    if (d < -3 || d > 4.6) continue;
    blot(x+(rand()-.5),z+(rand()-.5),2.3+rand()*1.3,1.9+rand(),EARTH,d < 2.4 ? .7 : .34);
  }
  for (let i=0;i<114;i++) blot((rand()*2-1)*X,(rand()*2-1)*Z,4.4+rand()*6.5,3.2+rand()*4.4,EARTH,.16+rand()*.26);
  // Damp hollows and rises keep wide meadows from looking flat.
  for (let i=0;i<222;i++) blot((rand()*2-1)*X,(rand()*2-1)*Z,8+rand()*12,5.5+rand()*8,SHADE,.05+rand()*.08);
  // Old trees stand in the litter of many autumns, darkest at the foot.
  for (const t of land.flora) if (t.age === ANCIENT) {
    blot(t.x,t.z,1.9*t.size,1.6*t.size,WOOD,.9,.3);
    blot(t.x,t.z,.95*t.size,.75*t.size,SHADE,.5,.35);
  }
  for (const r of land.rocks) {
    blot(r.x,r.z,r.radius*1.55,r.radius*1.5,EARTH,.72,.4);
    blot(r.x,r.z,r.radius*1.3,r.radius*1.25,WOOD,.7,.5);
  }
  for (const m of field.mounds) {
    // Trodden ground on top and up the ramps, with a soft shade round the foot.
    blot(m.x+1.1,m.z-.8,m.radius+4.4,m.radius+4,SHADE,.13,.6);
    blot(m.x,m.z,m.radius*.9,m.radius*.85,EARTH,.34);
    for (const turn of m.ramps) for (let d=-3;d<10;d+=1.1)
      blot(m.x+Math.sin(turn)*(m.radius+d)+(rand()-.5)*.7,m.z+Math.cos(turn)*(m.radius+d)+(rand()-.5)*.7,2.7,2.7,EARTH,.42+rand()*.2);
  }
  for (const {patches} of field.ruins) for (const p of patches) {
    blot(p.x,p.z,p.radius*2,p.radius*1.9,EARTH,.5,.2);
    blot(p.x+.3,p.z-.2,p.radius*1.5,p.radius*1.45,SHADE,.4,.3);
  }
  for (const grove of land.groves) for (const p of grove.patches) {
    // Five smaller ones, or the edge of the litter would show as an arc.
    for (let i=0;i<5;i++) {
      const a = i*1.257+p.x, d = p.radius*(.25+rand()*.45);
      blot(p.x+Math.cos(a)*d,p.z+Math.sin(a)*d,p.radius*(.75+rand()*.5),p.radius*(.7+rand()*.45),WOOD,.5,.1);
    }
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
  const print = (on: CanvasRenderingContext2D, from: HTMLCanvasElement, card: Card) => {
    const [,,,,,,,,,u,v,side] = nature.atlas.sprites[card.sprite], r = span(card);
    if (Math.abs(card.x) <= X+5 && Math.abs(card.z) <= Z+5) on.drawImage(from,u,v,side,side,card.x-r,card.z-r,2*r,2*r);
  };
  // The ground as it is without a single plant, and a second set of shadows,
  // kept where the processor can get at them. To read anything back from the
  // graphics card would stop the picture until the card has caught up.
  const {width,height} = ctx.canvas, near = (canvas: HTMLCanvasElement) => {
    const copy = paintCanvas(canvas.width,canvas.height,true);
    copy.drawImage(canvas,0,0);
    return copy.canvas;
  };
  const bare = near(ctx.canvas), seal = near(stamp.canvas), brush = paintCanvas(TILE,TILE,true);
  const alive = new Set(cards.filter(c => !c.rest)), torn = new Map<Card, Crater[]>();
  for (const card of alive) print(ctx,stamp.canvas,card);
  // Canvases only leave the memory of a phone for certain once they are empty.
  stamp.canvas.width = 0;
  const reach = (list: Card[]): Rect => {
    const edge = (n: number, size: number) => Math.max(0,Math.min(size,Math.round(n)));
    const side = (of: (c: Card) => number, best: (...n: number[]) => number) => best(...list.map(of));
    const left = edge((side(c => c.x-span(c),Math.min)+halfW)*px-1,width), top = edge((side(c => c.z-span(c),Math.min)+halfH)*px-1,height);
    return { left, top, right:Math.max(left+1,edge((side(c => c.x+span(c),Math.max)+halfW)*px+1,width)), bottom:Math.max(top+1,edge((side(c => c.z+span(c),Math.max)+halfH)*px+1,height)) };
  };
  return {
    sheet:ctx.canvas,
    // Plants that are gone take their shadows along, and those that have grown
    // back throw them again. What a crater has left of a hill throws a shadow
    // of its own shape. All three tell which part of the sheet has changed.
    lift(gone: Card[]) { for (const card of gone) { alive.delete(card); torn.delete(card); } return reach(gone); },
    lay(back: Card[]) { for (const card of back) alive.add(card); return reach(back); },
    trim(cut: Card[], crater: Crater) { for (const card of cut) torn.set(card,[...torn.get(card) ?? [],crater]); return reach(cut); },
    // Paints that part anew, one small square at a time.
    *paint({left,top,right,bottom}: Rect): Generator<Patch, void> {
      const list: { card: Card; x: number; y: number; r: number }[] = [];
      for (const card of alive) {
        const r = span(card)*px, x = (card.x+halfW)*px, y = (card.z+halfH)*px;
        if (x+r > left && x-r < right && y+r > top && y-r < bottom) list.push({ card, x, y, r });
      }
      for (let v=top;v<bottom;v+=TILE) for (let u=left;u<right;u+=TILE) {
        const w = Math.min(TILE,right-u), h = Math.min(TILE,bottom-v);
        brush.setTransform(1,0,0,1,0,0);
        brush.globalCompositeOperation = 'copy';
        brush.drawImage(bare,u,v,w,h,0,0,w,h);
        brush.globalCompositeOperation = 'screen';
        brush.setTransform(px,0,0,px,halfW*px-u,halfH*px-v);
        for (const {card,x,y,r} of list) {
          if (x+r < u || x-r > u+w || y+r < v || y-r > v+h) continue;
          const cuts = torn.get(card);
          if (!cuts) { print(brush,seal,card); continue; }
          brush.save();
          for (const {x,z,radius} of cuts) {
            brush.beginPath();
            brush.rect(-halfW,-halfH,halfW*2,halfH*2);
            brush.moveTo(x+radius,z);
            brush.arc(x,z,radius,0,6.2832);
            brush.clip('evenodd');
          }
          print(brush,seal,card);
          brush.restore();
        }
        yield { left:u, bottom:height-v-h, width:w, height:h, data:brush.getImageData(0,0,w,h).data, last:u+TILE >= right && v+TILE >= bottom };
      }
    },
  };
}
// A part of the survey, in its dots.
export type Rect = { left: number; top: number; right: number; bottom: number };
type Crater = { x: number; z: number; radius: number };
// One square of it that has changed, measured from the lower left corner, and
// whether it is the last of its part.
export type Patch = { left: number; bottom: number; width: number; height: number; data: Uint8ClampedArray; last: boolean };
const TILE = 96;
