import { isActiveCoreId } from "./airCombatCoreCatalog";
import type { CoreDefinition } from "./airCombatTypes";

// Solo has one opponent, no normal mobs, pickups or mid-round kill chains.
// Keep mixed effects that still work on one target (explosions, escorts, execution).
const SOLO_EXCLUDED = new Set([
  "core_302", "core_315", "core_320", "core_321", "core_331", "core_345", "core_347", "core_348",
]);
export const COPY_CONVERSIONS = new Set(["core_050", "core_051", "core_052"]);
export const isSoloCoreEligible = (core: CoreDefinition) =>
  isActiveCoreId(core.id) && !SOLO_EXCLUDED.has(core.id);
