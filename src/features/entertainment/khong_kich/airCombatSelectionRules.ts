import { createAbsorbShield } from "./airCombatExpansion";
import { isCoreOfferable, canCommitCoreOffers } from "./airCombatCoreEligibility";
import type { AircraftCombatState, CoreCard, CoreDefinition, CoreTier } from "./airCombatTypes";
import { CORE_DEFINITIONS } from "./airCombatCoreCatalog";
import { getEffectiveAircraftStats, syncEffectiveMaxHp } from "./airCombatAircraft";
import { releaseState } from "./airCombatReleaseState";
import { recordCoreMetric } from "./airCombatTelemetry";
import { makeCoreCard } from "./airCombatCoreSelection";

export interface CoreSelectionEvent {
  originalChoiceIds: string[];
  currentChoiceIds: string[];
  seenChoiceIds: string[];
  rerollUsedBySlot: boolean[];
  extraAvailable: boolean;
  extraUsed: boolean;
  context: { kind: "normal"; tier: CoreTier; guaranteedDiamond?: boolean };
}
export type RerollSource = "main" | "extra" | "reserve";
// The previous bonus-reroll cores are no longer in the pool. Keep the event shape
// shared with Solo and the HUD, without importing any old offer modifiers.
export const reserveCap = (_state: AircraftCombatState) => 0;
export function createCoreSelectionEvent(state: AircraftCombatState, choices: CoreCard[]): CoreSelectionEvent {
  const ids = choices.map(card => card.id);
  for (const id of ids) state.coreState.encounteredCoreIds.add(id);
  return {
    originalChoiceIds: ids, currentChoiceIds: [...ids], seenChoiceIds: [...ids],
    rerollUsedBySlot: choices.map(() => false), extraAvailable: false, extraUsed: false,
    context: { kind: "normal", tier: choices[0]?.tier ?? "silver" },
  };
}
export function getRerollCandidates(
  state: AircraftCombatState, event: CoreSelectionEvent, slot: number, source: RerollSource = "main",
): CoreDefinition[] {
  if (source !== "main" || !Number.isInteger(slot) || slot < 0 || slot >= event.currentChoiceIds.length || event.rerollUsedBySlot[slot]) return [];
  const displayed = CORE_DEFINITIONS.filter(c => event.currentChoiceIds.some((id, i) => i !== slot && id === c.id));
  return CORE_DEFINITIONS.filter(c => c.tiers[0] === event.context.tier && !event.seenChoiceIds.includes(c.id)
    && isCoreOfferable(state, c) && canCommitCoreOffers(state, [...displayed, c]));
}
export function spendReroll(
  state: AircraftCombatState, event: CoreSelectionEvent, slot: number, source: RerollSource, random: () => number,
): CoreCard | undefined {
  const pool = getRerollCandidates(state, event, slot, source);
  if (!pool.length) return;
  const next = pool[Math.max(0, Math.min(pool.length - 1, Math.floor(random() * pool.length)))];
  event.rerollUsedBySlot[slot] = true;
  event.currentChoiceIds[slot] = next.id;
  event.seenChoiceIds.push(next.id);
  state.coreState.encounteredCoreIds.add(next.id);
  return makeCoreCard(next);
}
export function closeCoreSelection(state: AircraftCombatState, event: CoreSelectionEvent, _slot: number) {
  for (const id of event.seenChoiceIds) state.coreState.encounteredCoreIds.add(id);
}

// Older runtime hooks still import this helper. No active core enters the legacy mode.
export function rollUnstableMode(state:AircraftCombatState,random:()=>number){
  const hpBefore=getEffectiveAircraftStats(state).maxHp,ratio=state.currentHp/hpBefore;
  const r=releaseState(state),previous=r.mode;r.mode=previous?(previous==="small"?"giant":"small"):(random()<.5?"small":"giant");r.nextMode=state.coreState.time+60;
  recordCoreMetric(state,222,r.mode==="small"?"smallRolls":"giantRolls",1);syncEffectiveMaxHp(state);
  if(previous){state.currentHp=Math.min(state.coreState.syncedMaxHp??hpBefore,(state.coreState.syncedMaxHp??hpBefore)*ratio);const sh=createAbsorbShield(state,"unstableGuard",getEffectiveAircraftStats(state).maxHp*.10,4);sh.coreRow=222;recordCoreMetric(state,222,"shieldCreated",sh.amount);}
}
