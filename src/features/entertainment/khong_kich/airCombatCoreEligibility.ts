import { CORE_DEFINITIONS, isActiveCoreId } from "./airCombatCoreCatalog";
import { isSoloCoreEligible } from "./airCombatDuelCorePolicy";
import { EQUIPMENT_POWER } from "./airCombatEquipmentBalance";
import { equipmentScale, type CoreConversionSource } from "./airCombatEquipmentState";
import type { AircraftCombatState, CoreDefinition, CoreTier } from "./airCombatTypes";

const EMPTY: ReadonlySet<string> = new Set();
const SHIELD_PROVIDERS = new Set(["core_312", "core_336", "core_343", "core_347", "core_349"]);
const PROJECTILE_AIRCRAFT = new Set(["astra", "black_eagle", "sylva", "argent", "riptide"]);

// Symmetric exclusions. Cards shown together are alternatives, not co-owned cores.
const conflicts = new Map<string, Set<string>>();
function exclude(id: string, ...others: string[]) {
  for (const other of others) {
    for (const [a, b] of [[id, other], [other, id]]) {
      const values = conflicts.get(a) ?? new Set<string>();
      values.add(b);
      conflicts.set(a, values);
    }
  }
}
exclude("core_356", "core_302", "core_305", "core_306", "core_323", "core_326", "core_353", "core_355");
exclude("core_353", "core_326", "core_355");
exclude("core_355", "core_326");
exclude("core_362", "core_305", "core_333", "core_361");
exclude("core_363", "core_343");
exclude("core_371", "core_316");

function canCreateShield(state: AircraftCombatState, minimum: number) {
  // Titan's damage reduction is not a breakable absorb shield.
  if (state.aircraftId === "cinder" || state.aircraftId === "terra" || state.selectedCores.some(id => SHIELD_PROVIDERS.has(id))) return true;
  const amplification = state.selectedCores.includes("core_338") ? 1.35 : 1;
  return ([4, 17, 23, 25, 29] as const).some(family => {
    const scale = equipmentScale(state, family);
    return scale > 0 && EQUIPMENT_POWER[family].shield * scale * amplification >= minimum;
  });
}

/** Applies to normal, Solo, copies, rerolls and every random conversion. */
export function isCoreEligible(state: AircraftCombatState, core: CoreDefinition): boolean {
  if (!isActiveCoreId(core.id) || core.skillId || (core.aircraftIds && !core.aircraftIds.includes(state.aircraftId))) return false;
  if (state.duel && (!isSoloCoreEligible(core) || (state.duel.allowedCoreIds && !state.duel.allowedCoreIds.has(core.id)))) return false;
  if (state.selectedCores.some(id => conflicts.get(core.id)?.has(id))) return false;
  switch (core.id) {
    // Only Pháo Quét supplies three originals. Side shots, echoes and escorts do not count.
    case "core_305": return state.aircraftId === "breaker";
    case "core_339":
    case "core_340": return canCreateShield(state, 0);
    case "core_365": return canCreateShield(state, .08);
    case "core_351": return PROJECTILE_AIRCRAFT.has(state.aircraftId);
    default: return true;
  }
}

type Request = { source: CoreConversionSource; tier?: CoreTier };
type Grant = { core: CoreDefinition; conversionSourceCoreId?: CoreConversionSource };
function requests(id: string): Request[] {
  switch (id) {
    case "core_050": return [{ source: id, tier: "gold" }];
    case "core_051": return [{ source: id, tier: "diamond" }];
    case "core_052": return [{ source: id }, { source: id }];
    default: return [];
  }
}

const chaosWeights = { silver: .20, gold: .30, diamond: .50 };
function draw(pool: CoreDefinition[], request: Request, random: () => number): CoreDefinition {
  let choices = pool;
  if (!request.tier) {
    const tiers = (["silver", "gold", "diamond"] as const).filter(t => pool.some(c => c.tiers[0] === t));
    let roll = random() * tiers.reduce((sum, tier) => sum + chaosWeights[tier], 0);
    const tier = tiers.find(t => (roll -= chaosWeights[t]) < 0) ?? tiers[tiers.length - 1];
    choices = pool.filter(c => c.tiers[0] === tier);
  }
  return choices[Math.max(0, Math.min(choices.length - 1, Math.floor(random() * choices.length)))];
}

/**
 * Probe and draw from the exact same complete transactions. Resolve both Chaos
 * slots before nested conversions. No mutation, callbacks or RNG during probes.
 * Each of the three converters can occur only once, so depth is at most four.
 */
export function planCoreAcquisition(
  state: AircraftCombatState, first: CoreDefinition, reserved: ReadonlySet<string> = EMPTY, random?: () => number,
): Grant[] | null {
  if (!isCoreEligible(state, first) || state.selectedCores.includes(first.id)) return null;
  const pending = requests(first.id);
  const initial = [{ core: first }];
  if (!pending.length) return initial;
  const pool = CORE_DEFINITIONS.filter(c => c.id !== first.id && !reserved.has(c.id) &&
    !state.selectedCores.includes(c.id) && !state.coreState.encounteredCoreIds.has(c.id) && isCoreEligible(state, c));

  function search(chosen: Grant[], todo: Request[], rng?: () => number): Grant[] | null {
    if (!todo.length) return chosen;
    const [next, ...rest] = todo;
    const viable: CoreDefinition[] = [];
    const take = (core: CoreDefinition, stream?: () => number) =>
      search([...chosen, { core, conversionSourceCoreId: next.source }], [...rest, ...requests(core.id)], stream);
    for (const core of pool) {
      if (next.tier && next.tier !== core.tiers[0]) continue;
      if (chosen.some(g => g.core.id === core.id || conflicts.get(core.id)?.has(g.core.id))) continue;
      const complete = take(core);
      if (!complete) continue;
      if (!rng) return complete;
      viable.push(core);
    }
    return rng && viable.length ? take(draw(viable, next, rng), rng) : null;
  }
  const plan = search(initial, pending, random);
  if (!plan) return null;
  // Preserve the acquisition log / callback order: owner, its rewards, next sibling.
  const ordered: Grant[] = [];
  function append(grant: Grant) {
    ordered.push(grant);
    for (const reward of plan!) if (reward.conversionSourceCoreId === grant.core.id) append(reward);
  }
  append(plan[0]);
  return ordered;
}

export function hasCoreRewardCapacity(state: AircraftCombatState, core: CoreDefinition, reserved: ReadonlySet<string> = EMPTY): boolean {
  return planCoreAcquisition(state, core, reserved) !== null;
}

export function isCoreOfferable(state: AircraftCombatState, core: CoreDefinition, reserved: ReadonlySet<string> = EMPTY): boolean {
  return !reserved.has(core.id) && !state.coreState.encounteredCoreIds.has(core.id) && hasCoreRewardCapacity(state, core, reserved);
}

export function randomGrantCandidates(state: AircraftCombatState, tier?: string, reserved: ReadonlySet<string> = EMPTY): CoreDefinition[] {
  return CORE_DEFINITIONS.filter(c => (!tier || c.tiers[0] === tier) && isCoreOfferable(state, c, reserved));
}

/** Other cards on the screen spend encounters, but only one will be acquired. */
export function canCommitCoreOffers(state: AircraftCombatState, cards: readonly CoreDefinition[], excluded: ReadonlySet<string> = EMPTY): boolean {
  const reserved = new Set([...excluded, ...cards.map(c => c.id)]);
  return cards.every(c => hasCoreRewardCapacity(state, c, reserved));
}
