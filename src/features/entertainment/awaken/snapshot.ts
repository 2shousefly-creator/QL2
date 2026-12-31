import { GUARD, SPECS, type Point } from './arsenal';
import { alive, demandOf, type Actor, type Battle, type Relay, type Setup, type Shot } from './battle';
import type { Plot } from './enemy';
import { EDITION, LENGTH } from './campaign';
import { profile } from './career';
import { laterState, letGo, outgrow, promote, sturdy } from './combat';

// A paused match as plain JSON. Actors point at each other, so every link is
// written as an index. Profiles are left out and rebuilt from the research,
// which keeps an old save in step with later balance changes.
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Fields = { [key: string]: Json };
export type Frozen = {
  // `sturdy` says that the levels of buildings count in their health.
  // `whole` says that they have all of it from the first day of building on,
  // and that they take twice the electricity.
  version: 1; sturdy?: boolean; whole?: boolean; setup: Setup; actors: Fields[]; field: number[]; hqs: (number | null)[]; prize: number | null; battle: Fields;
  relays: Fields[]; camps: Fields[]; shots: Json[]; mines?: Fields[]; waves?: Fields[]; pulses?: Fields[]; flights?: Fields[]; enemy: number[];
  fog: string[]; memories: [number, number, number][];
  // What the enemy was up to. Older saves have none.
  plots?: Fields[];
  // The crate of a gathering mission, and the supplies lying about.
  drops?: Fields;
  supplies: Fields;
  // What the mission itself keeps track of.
  task?: Fields;
  // What has become of trees, rocks, ruins and hills.
  land?: Battle['land']['state'];
};

const plain = ['time','serial','tick','captured','globalRally','tours','score','secured','tally','grant','armies'] as const;

function squeeze(mask: Uint8Array) {
  const runs: string[] = [], words = new Uint32Array(mask.buffer,mask.byteOffset,mask.length >> 2);
  for (let i=0;i<mask.length;) {
    // Long runs are walked four samples at a time.
    const four = mask[i]*0x01010101;
    let j = i+1;
    while (j&3 && j < mask.length && mask[j] === mask[i]) j++;
    if (!(j&3)) while (j>>2 < words.length && words[j>>2] === four) j += 4;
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
  // Written out by hand: this runs in the middle of the fighting, for every unit
  // at once, and the picture has to wait for it.
  const fields = (v: object, skip: readonly string[] = []): Fields => {
    const out: Fields = {};
    for (const key of Object.keys(v)) {
      const value = (v as Record<string, unknown>)[key];
      if (value === undefined || skip.length && skip.includes(key)) continue;
      out[key] = typeof value === 'number' && Number.isFinite(value) ? Math.round(value*1e4)/1e4 : typeof value === 'boolean' || typeof value === 'string' ? value : pack(value);
    }
    return out;
  };
  const field = b.actors.map(ref);
  const frozen: Frozen = {
    version: 1, sturdy: true, whole: true, setup: b.setup, actors: [], field, hqs: b.hqs.map(a => a && ref(a)), prize: b.prize && ref(b.prize),
    battle: Object.fromEntries(plain.map(key => [key,pack(b[key])])),
    relays: b.relays.map(r => fields(r,['x','z'])), camps: b.camps.map(c => fields(c,['x','z'])),
    supplies: fields(b.supplies.state), shots: b.shots.map(s => fields(s)), mines: b.mines.map(m => fields(m)), waves: b.waves.map(w => fields(w)), pulses: b.pulses.map(p => fields(p)), flights: b.flights.map(f => fields(f)),
    land: pack(b.land.state) as Frozen['land'], enemy: b.enemy.clocks, plots: b.enemy.plots.map(p => fields(p)), drops: b.drops ? fields(b.drops.state) : undefined, task: b.task ? fields(b.task.state) : undefined, fog: b.scouts.map(s => squeeze(s.mask)),
    memories: [...b.recon.buildings].map(([id,{actor,time}]) => [id,ref(actor),time]),
  };
  // Writing one actor can reveal others that are gone but still referenced.
  for (let i=0;i<queue.length;i++) frozen.actors.push(fields(queue[i],['spec','box']));
  return frozen;
}

export function thaw(b: Battle, f: Frozen) {
  // Fields added after a match was saved start from these values.
  const actors = f.actors.map(a => ({ pace:0, spin:0, ...laterState(a.kind as Actor['kind'],SPECS[a.kind as Actor['kind']]) }) as Actor);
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
    const plain = promote(profile(a.kind, a.side === GUARD ? undefined : b.levels(a.side,a.kind), a.faction),a.elite,a.giant);
    a.spec = sturdy(plain,a.kind,a.tier);
    // Saved before levels made buildings sturdier.
    if (!f.sturdy) a.hp += a.spec.hp-plain.hp;
    if (!f.whole && a.build > 0) a.hp += a.spec.hp*.8*a.build/a.buildTime;
    a.hp = Math.min(a.hp,a.spec.hp);
    outgrow(a);
  });
  (armies as Fields[]).forEach((army,i) => fill(b.armies[i],army));
  b.actors = f.field.map(i => actors[i]);
  f.hqs.forEach((i,side) => { b.hqs[side] = i == null ? null : actors[i]; });
  b.prize = f.prize == null ? null : actors[f.prize];
  if (!f.whole) b.grant = [0,1].map(side => b.actors.reduce((n,a) => n+(a.side === side && a.spec.size && alive(a) && !a.guardPost && a !== b.prize ? demandOf(a)/2 : 0),0)) as [number, number];
  f.relays.forEach((r,i) => fill(b.relays[i],r));
  f.camps.forEach((c,i) => fill(b.camps[i],c));
  fill(b.supplies.state,f.supplies);
  b.shots = f.shots.map(s => unpack(s) as Shot);
  b.mines = (f.mines ?? []).map(m => unpack(m) as Battle['mines'][number]);
  b.waves = (f.waves ?? []).map(w => unpack(w) as Battle['waves'][number]);
  b.pulses = (f.pulses ?? []).map(p => unpack(p) as Battle['pulses'][number]);
  b.flights = (f.flights ?? []).map(m => unpack(m) as Battle['flights'][number]);
  if (f.land) b.land.restore(f.land);
  b.enemy.plots = (f.plots ?? []).map(p => unpack(p) as Plot);
  if (b.drops && f.drops) { fill(b.drops.state,f.drops); b.grid.keep(b.drops.spot); }
  if (b.task && f.task) fill(b.task.state,f.task);
  f.fog.forEach((text,i) => unsqueeze(text,b.scouts[i].mask));
  // Saved before the fallen let go of each other.
  for (const a of actors) if (!alive(a) && !b.actors.includes(a)) letGo(a,true);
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
    return Number.isInteger(mission) && mission! >= 0 && (setup!.edition ?? 1) >= EDITION && mission! < LENGTH ? saved : null;
  } catch { return null; }
}
export function dropMatch() {
  try { localStorage.removeItem(KEY); } catch { /* Nothing was stored. */ }
}
