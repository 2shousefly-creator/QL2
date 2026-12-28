import { GUARD, SPECS, type Base, type Point } from './arsenal';
import type { Actor, Battle, Relay, Setup, Shot } from './battle';
import type { Plot } from './enemy';
import { LENGTH, OLD_LENGTH } from './campaign';
import { profile } from './career';
import { laterState, promote } from './combat';
import { snapBuilding } from './construction';
import { footprint } from './contacts';

// A paused match as plain JSON. Actors point at each other, so every link is
// written as an index. Profiles are left out and rebuilt from the research,
// which keeps an old save in step with later balance changes.
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Fields = { [key: string]: Json };
export type Frozen = {
  version: 1; setup: Setup; actors: Fields[]; field: number[]; hqs: (number | null)[]; prize: number | null; battle: Fields;
  relays: Fields[]; camps: Fields[]; crates: Fields[]; shots: Json[]; mines?: Fields[]; waves?: Fields[]; enemy: number[];
  fog: string[]; memories: [number, number, number][];
  // What the enemy was up to. Older saves have none.
  plots?: Fields[];
  // The crate of a gathering mission.
  drops?: Fields;
  // What the mission itself keeps track of.
  task?: Fields;
  // What has become of trees, rocks, ruins and hills.
  land?: Battle['land']['state'];
};

const plain = ['time','serial','tick','captured','globalRally','score','secured','armies'] as const;

function squeeze(mask: Uint8Array) {
  const runs: string[] = [];
  for (let i=0;i<mask.length;) {
    let j = i;
    while (j < mask.length && mask[j] === mask[i]) j++;
    runs.push(mask[i].toString(36)+'.'+(j-i).toString(36));
    i = j;
  }
  return runs.join(' ');
}
function unsqueeze(text: string, mask: Uint8Array) {
  let i = 0;
  for (const run of text.split(' ')) {
    const [value,length] = run.split('.').map(n => parseInt(n,36));
    mask.fill(value,i,i += length);
  }
}

export function freeze(b: Battle): Frozen {
  const index = new Map<Actor, number>(), queue: Actor[] = [];
  const ref = (a: Actor) => {
    let i = index.get(a);
    if (i == null) { i = queue.length; index.set(a,i); queue.push(a); }
    return i;
  };
  const pack = (v: unknown): Json => {
    if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v*1e4)/1e4 : { $n: v > 0 ? 1 : -1 };
    if (v == null) return null;
    if (typeof v !== 'object') return v as Json;
    if ('spec' in v && 'hp' in v) return { $a: ref(v as Actor) };
    const site = b.relays.indexOf(v as Relay), camp = b.camps.indexOf(v as Battle['camps'][number]);
    if (site >= 0) return { $r: site };
    if (camp >= 0) return { $c: camp };
    return Array.isArray(v) ? v.map(pack) : fields(v);
  };
  const fields = (v: object, skip: readonly string[] = []): Fields =>
    Object.fromEntries(Object.entries(v).filter(([key,value]) => !skip.includes(key) && value !== undefined)
      .map(([key,value]) => [key,pack(value)]));
  const field = b.actors.map(ref);
  const frozen: Frozen = {
    version: 1, setup: b.setup, actors: [], field, hqs: b.hqs.map(a => a && ref(a)), prize: b.prize && ref(b.prize),
    battle: Object.fromEntries(plain.map(key => [key,pack(b[key])])),
    relays: b.relays.map(r => fields(r,['x','z'])), camps: b.camps.map(c => fields(c,['x','z'])),
    crates: b.crates.map(c => fields(c,['x','z'])), shots: b.shots.map(s => fields(s)), mines: b.mines.map(m => fields(m)), waves: b.waves.map(w => fields(w)),
    land: pack(b.land.state) as Frozen['land'], enemy: b.enemy.clocks, plots: b.enemy.plots.map(p => fields(p)), drops: b.drops ? fields(b.drops.state) : undefined, task: b.task ? fields(b.task.state) : undefined, fog: b.scouts.map(s => squeeze(s.mask)),
    memories: [...b.recon.buildings].map(([id,{actor,time}]) => [id,ref(actor),time]),
  };
  // Writing one actor can reveal others that are gone but still referenced.
  for (let i=0;i<queue.length;i++) frozen.actors.push(fields(queue[i],['spec','box']));
  return frozen;
}

export function thaw(b: Battle, f: Frozen) {
  // Fields added after a match was saved start from these values.
  const actors = f.actors.map(a => ({ pace:0, spin:0, ...laterState(a.kind as Actor['kind']) }) as Actor);
  const unpack = (v: Json): unknown => {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(unpack);
    if ('$n' in v) return (v.$n as number)*Infinity;
    if ('$a' in v) return actors[v.$a as number];
    if ('$r' in v) return b.relays[v.$r as number];
    if ('$c' in v) return b.camps[v.$c as number];
    return Object.fromEntries(Object.entries(v).map(([key,value]) => [key,unpack(value)]));
  };
  const fill = (target: object, source: Fields) => {
    for (const [key,value] of Object.entries(source)) (target as Record<string, unknown>)[key] = unpack(value);
  };
  const {armies,...rest} = f.battle;
  fill(b,rest);
  // The drafts decide what its troops are equipped with, so they come first.
  b.enemy.clocks = f.enemy;
  f.actors.forEach((source,i) => {
    const a = actors[i];
    fill(a,source);
    if (!SPECS[a.kind]) throw new Error('Unknown unit');
    a.spec = promote(profile(a.kind, a.side === GUARD ? undefined : b.levels(a.side,a.kind), a.faction, a.side === 1),a.elite);
    a.hp = Math.min(a.hp,a.spec.hp);
    // Headquarters used to be half as wide. In a match saved back then the
    // other buildings stand right next to it, so that one stays as it was.
    if (a.kind === 'hq' && a.radius < a.spec.radius) a.spec = { ...a.spec, size:2, radius:a.radius };
    a.radius = a.spec.radius;
    a.box = footprint(a.kind,a.radius);
    // Some buildings used to have a larger plot. Set them back on the grid.
    if (a.spec.size && a.hp > 0) Object.assign(a,snapBuilding(a.kind as Base,a));
  });
  (armies as Fields[]).forEach((army,i) => fill(b.armies[i],army));
  // A superweapon used to load itself and took its part of the army as soon
  // as it stood. What it was loading then counts as ordered.
  f.actors.forEach((source,i) => {
    const a = actors[i];
    if (a.kind !== 'super' || source.armed !== undefined || a.hp <= 0) return;
    a.armed = true;
    if (!a.guardPost) b.armies[a.side].count -= 40;
  });
  b.actors = f.field.map(i => actors[i]);
  f.hqs.forEach((i,side) => { b.hqs[side] = i == null ? null : actors[i]; });
  b.prize = f.prize == null ? null : actors[f.prize];
  f.relays.forEach((r,i) => fill(b.relays[i],r));
  f.camps.forEach((c,i) => fill(b.camps[i],c));
  f.crates.forEach((c,i) => fill(b.crates[i],c));
  b.shots = f.shots.map(s => unpack(s) as Shot);
  // A round type that no longer exists lands as its closest kin.
  for (const s of b.shots) {
    if ((s.gun as string) === 'warhead') s.gun = 'nova';
    if ((s.gun as string) === 'flak') s.gun = 'burst';
  }
  b.mines = (f.mines ?? []).map(m => unpack(m) as Battle['mines'][number]);
  b.waves = (f.waves ?? []).map(w => unpack(w) as Battle['waves'][number]);
  if (f.land) b.land.restore(f.land);
  b.enemy.plots = (f.plots ?? []).map(p => unpack(p) as Plot);
  if (b.drops && f.drops) { fill(b.drops.state,f.drops); b.grid.keep(b.drops.spot); }
  if (b.task && f.task) fill(b.task.state,f.task);
  f.fog.forEach((text,i) => unsqueeze(text,b.scouts[i].mask));
  for (const [id,actor,time] of f.memories) b.recon.buildings.set(id,{ actor:actors[actor], time });
}

// One saved match per device, with the camera and the numbered groups.
export type Saved = { battle: Frozen; view: Point & { zoom: number }; groups: number[][] };
const KEY = 'ql2.awaken.match.v1';
export function storeMatch(saved: Saved) {
  try { localStorage.setItem(KEY,JSON.stringify(saved)); return true; }
  catch { return false; }
}
export function readMatch(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as Saved | null;
    const setup = saved?.battle?.version === 1 ? saved.battle.setup : undefined, mission = setup?.mission;
    return Number.isInteger(mission) && mission! >= 0 && mission! < ((setup!.edition ?? 1) > 7 ? LENGTH : OLD_LENGTH) ? saved : null;
  } catch { return null; }
}
export function dropMatch() {
  try { localStorage.removeItem(KEY); } catch { /* Nothing was stored. */ }
}
