import { canCommitCoreOffers, planCoreAcquisition, randomGrantCandidates } from "./airCombatCoreEligibility";
import { CORE_SYSTEM_LABELS } from "./airCombatCoreSystems";
import { recordCoreMetric } from "./airCombatTelemetry";
import { CORE_DEFINITIONS, CORE_TIER_CHANCES } from "./airCombatConfig";
import { getEffectiveAircraftStats, syncEffectiveMaxHp } from "./airCombatAircraft";
import type { AircraftCombatState, CoreCard, CoreDefinition, CoreTier } from "./airCombatTypes";

const TIERS: CoreTier[] = ["silver", "gold", "diamond"];
const pick = <T>(pool: readonly T[], random: () => number): T =>
  pool[Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)))];

function weightedTier(valid: CoreTier[], random: () => number): CoreTier {
  let roll = random() * valid.reduce((sum, tier) => sum + CORE_TIER_CHANCES[tier], 0);
  return valid.find(tier => (roll -= CORE_TIER_CHANCES[tier]) < 0) ?? valid[valid.length - 1];
}

export function rollCoreTier(_selectionNumber: number, random: () => number = Math.random): CoreTier {
  return weightedTier(TIERS, random);
}

export function makeCoreCard(definition: CoreDefinition): CoreCard {
  const { id, name, description, availability, system, skillSlot, icon, category, tiers } = definition;
  return { id, name, description, availability, system, skillSlot, icon, category, tier: tiers[0],
    valueLabel: CORE_SYSTEM_LABELS[system] };
}

/** The queued milestone is authoritative. All displayed cards share one tier. */
export function generateCoreChoices(state: AircraftCombatState, selectionNumber: number, random: () => number = Math.random): CoreCard[] {
  const count = 3;
  const available = randomGrantCandidates(state);
  const ofTier = (tier: CoreTier) => available.filter(c => c.tiers[0] === tier);
  let tier = rollCoreTier(selectionNumber, random);
  if (ofTier(tier).length < count) {
    const complete = TIERS.filter(t => ofTier(t).length >= count);
    tier = complete.length ? weightedTier(complete, random)
      : TIERS.reduce((best, t) => ofTier(t).length > ofTier(best).length ? t : best, tier);
  }
  const pool = ofTier(tier), chosen: CoreDefinition[] = [];
  while (pool.length && chosen.length < count) {
    const core = pick(pool, random);
    pool.splice(pool.indexOf(core), 1);
    if (canCommitCoreOffers(state, [...chosen, core])) chosen.push(core);
  }
  for (const core of chosen) state.coreState.encounteredCoreIds.add(core.id);
  return chosen.map(makeCoreCard);
}

/** Only canonical, current cards may be acquired. Plan the entire chain before changing ownership. */
export function applyCore(
  state: AircraftCombatState, card: CoreCard, random: () => number = Math.random,
  onAcquire?: (id: string) => void, _onRemove?: (ids: string[]) => void,
): boolean {
  const first = CORE_DEFINITIONS.find(c => c.id === card.id && c.tiers[0] === card.tier);
  if (!first) return false;
  const plan = planCoreAcquisition(state, first, undefined, random);
  if (!plan) return false;
  const transactionId = state.coreState.nextAcquisitionId;
  for (const { core } of plan) state.coreState.encounteredCoreIds.add(core.id);
  for (const { core, conversionSourceCoreId } of plan) {
    state.selectedCores.push(core.id);
    if (conversionSourceCoreId) recordCoreMetric(state, Number(conversionSourceCoreId.slice(5)), "converted", 1);
    state.coreState.acquisitions.push({
      transactionId, id: state.coreState.nextAcquisitionId++, createdAtMs: performance.now(),
      kind: "core", coreId: core.id, conversionSourceCoreId,
    });
    syncEffectiveMaxHp(state);
    state.currentResource = Math.min(getEffectiveAircraftStats(state).maxResource, state.currentResource);
    onAcquire?.(core.id);
  }
  return true;
}

export { createCoreSelectionEvent, getRerollCandidates } from "./airCombatSelectionRules";
export type { CoreSelectionEvent } from "./airCombatSelectionRules";
