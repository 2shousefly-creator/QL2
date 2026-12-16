import { isGameWriter } from '../../../storage/gameWriter';
import { HEROES, SIGILS, STAGES, STARTERS } from './catalog';
import type { CampaignProgress, Stage } from './model';

const SAVE_KEY = 'quan-lo.tran-ai.campaign.v1';
const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);
const dictionary = (x: unknown): Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : {};
const int = (x: unknown, min: number, max: number) =>
  typeof x === 'number' && Number.isSafeInteger(x) ? Math.max(min, Math.min(max, x)) : min;
const unique = (x: unknown, valid: (k: string) => boolean): string[] =>
  Array.isArray(x) ? [...new Set<string>(x.filter((v): v is string => typeof v === 'string' && valid(v)))] : [];
const validRun = (s: string) => /^[a-zA-Z0-9_-]{12,128}$/.test(s);

function fresh(): CampaignProgress {
  return { version: 1, cleared: {}, unlocked: [...STARTERS], team: ['h01','h05','h09','h13'], gold: 90, books: 0, ranks: {}, ownedSigils: [], equipped: {}, processedRuns: [] };
}

function readSave(): { progress: CampaignProgress; safe: boolean } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null) return { progress: fresh(), safe: true };
    const p = dictionary(JSON.parse(raw) as unknown);
    if (p.version !== 1) return { progress: fresh(), safe: false };
    const result = fresh();
    const marks = dictionary(p.cleared);
    for (const id of Object.keys(STAGES)) {
      if (own(marks,id) && int(marks[id],0,3)) result.cleared[id] = int(marks[id],0,3);
    }
    // Only the deterministic roster and stage rewards unlock heroes, including after a migration.
    result.unlocked = [...new Set([...STARTERS, ...Object.values(STAGES).filter(s => result.cleared[s.id] && s.unlock && own(HEROES,s.unlock)).map(s => s.unlock!)])];
    const chosen = unique(p.team, id => result.unlocked.includes(id)).slice(0,4);
    result.team = [...chosen, ...result.unlocked.filter(id => !chosen.includes(id))].slice(0,4);
    result.gold = int(p.gold,0,999_999_999);
    result.books = int(p.books,0,999_999_999);
    const ranks = dictionary(p.ranks);
    for (const id of result.unlocked) if (own(ranks,id)) result.ranks[id] = int(ranks[id],1,3);
    result.ownedSigils = unique(p.ownedSigils, k => own(SIGILS,k));
    const equipped = dictionary(p.equipped);
    const inUse = new Set<string>();
    for (const id of result.unlocked) {
      const sigil = equipped[id];
      if (typeof sigil === 'string' && result.ownedSigils.includes(sigil) && !inUse.has(sigil)) {
        inUse.add(sigil);
        result.equipped[id] = sigil;
      }
    }
    result.processedRuns = unique(p.processedRuns, validRun);
    if (typeof p.lastStage === 'string' && own(STAGES,p.lastStage)) result.lastStage = p.lastStage;
    return { progress: result, safe: true };
  } catch { return { progress: fresh(), safe: false }; }
}

export const loadProgress = () => readSave().progress;
export const canWriteProgress = () => isGameWriter() && readSave().safe;

function write(p: CampaignProgress) {
  if (!isGameWriter()) return false;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(p)); return true; }
  catch { return false; }
}
export const isStageOpen = (p: CampaignProgress, stage: Stage) =>
  own(STAGES,stage.id) && STAGES[stage.id].requires.every(id => !!p.cleared[id]);
export const getTeamLevel = (p: CampaignProgress) => Math.min(30, 1 + Object.keys(p.cleared).length + Number(!!p.cleared['ash-6']));

export function recordWin(stage: Stage, runId: string, stars: number): {progress:CampaignProgress; saved:boolean; first:boolean; gold:number; books:number; unlock?:string} {
  const { progress, safe } = readSave();
  const refused = { progress, saved:false, first:false, gold:0, books:0 };
  if (!safe || !validRun(runId) || !isStageOpen(progress,stage) || !isGameWriter()) return refused;
  if (progress.processedRuns.includes(runId)) return { ...refused, saved:true };
  const s = STAGES[stage.id];
  const next = { ...progress, cleared: { ...progress.cleared }, processedRuns: [...progress.processedRuns,runId], unlocked: [...progress.unlocked], lastStage: s.id };
  const first = !next.cleared[s.id];
  const gold = first ? s.gold : Math.max(1,Math.floor(s.gold * 0.25));
  const books = first ? s.books : 0;
  const unlock = first && s.unlock && !next.unlocked.includes(s.unlock) ? s.unlock : undefined;
  next.cleared[s.id] = Math.max(int(stars,1,3),next.cleared[s.id] || 0);
  next.gold = Math.min(999_999_999,next.gold + gold);
  next.books = Math.min(999_999_999,next.books + books);
  if (unlock) next.unlocked.push(unlock);
  return write(next) ? {progress:next,saved:true,first,gold,books,unlock} : refused;
}

function mutate(fn: (p:CampaignProgress) => boolean): CampaignProgress|null {
  const {progress,safe} = readSave();
  return safe && isGameWriter() && fn(progress) && write(progress) ? progress : null;
}

export const setTeam = (team: string[]) => mutate(p => {
  if (team.length !== 4 || new Set(team).size !== 4 || team.some(id => !p.unlocked.includes(id))) return false;
  p.team = [...team];
  return true;
});

export const buySigil = (id: string) => mutate(p => {
  if (!own(SIGILS,id) || p.ownedSigils.includes(id) || p.gold < SIGILS[id].price) return false;
  p.gold -= SIGILS[id].price;
  p.ownedSigils.push(id);
  return true;
});

export const equipSigil = (hero: string, sigil: string|null) => mutate(p => {
  if (!p.unlocked.includes(hero) || (sigil !== null && !p.ownedSigils.includes(sigil))) return false;
  if (sigil === null) { delete p.equipped[hero]; return true; }
  for (const id of Object.keys(p.equipped)) if (p.equipped[id] === sigil) delete p.equipped[id];
  p.equipped[hero] = sigil;
  return true;
});

export const rankUpgradeCost = (rank: number):number => rank === 1 ? 2 : rank === 2 ? 4 : 0;

export const upgradeHero = (hero:string) => mutate(p => {
  if (!p.unlocked.includes(hero)) return false;
  const rank = p.ranks[hero] ?? 1, cost = rankUpgradeCost(rank);
  if (!cost || p.books < cost) return false;
  p.books -= cost; p.ranks[hero] = rank + 1;
  return true;
});

export const refundHero = (hero:string) => mutate(p => {
  const rank = p.ranks[hero] ?? 1;
  if (!p.unlocked.includes(hero) || rank <= 1) return false;
  p.books = Math.min(999_999_999,p.books + (rank === 3 ? 6 : 2));
  delete p.ranks[hero];
  return true;
});
