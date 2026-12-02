import { sanitizeAndMigrateState } from "../storage/migrations";
import { createDefaultFarmState, plantSeedWithFertilizer } from "../features/tang_gia/farmEngine";
import { CROP_CATALOG } from "../features/tang_gia/farmCatalog";
import { createFullAutoFarmAssignment } from "../features/tang_gia/farmWorkerEngine";
import { createFarmWorker } from "../features/tang_gia/farmWorkerConfig";
import { gameConfig } from "./config";
import { calculateMsToEarnTicksWithEnergy } from "./energyEngine";
import {
  collectProjectedFarmXpEvents,
  earnTicksOverDurationWithEnergy,
  solveEtaMsWithFarmEvents,
} from "./farmXpForecast";
import {
  getEtaDetailsToFullBar,
  getRequiredXpTicksForTransition,
} from "./xpEngine";
import { getEtaToNextRankFamily } from "./etaEngine";

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${msg}`);
  }
  console.log(`✓ ${msg}`);
}

function makeTestState(rankIndex = 0, inRankXp = 0, nowMs = 1_770_000_000_000) {
  const state = sanitizeAndMigrateState({
    player: { name: "Test Soldier", createdAt: nowMs - 86_400_000 },
    progression: {
      currentRankIndex: rankIndex,
      xpIntoCurrentRankTicks: inRankXp * gameConfig.xpTicksPerXp,
      totalXpEarnedTicks: inRankXp * gameConfig.xpTicksPerXp,
      promotionHistory: [],
    },
    time: {
      lastSettledAt: nowMs,
      currentEarningMode: "delegation",
      energyPercent: 100,
      energyUpdatedAt: nowMs,
    },
  });
  state.farm = createDefaultFarmState(nowMs);
  state.farm.plots.forEach((p) => {
    if (p.status !== "locked") {
      p.status = "empty";
      p.cropId = null;
      p.plantedAt = null;
      p.growthElapsedMs = 0;
    }
  });
  state.farm.penAnimals = [];
  return state;
}

function runTests() {
  console.log("=== RUNNING FARM XP FORECAST TESTS ===\n");
  const nowMs = 1_770_000_000_000;

  // 1. Empty farm equals pure passive delegation & online energy ETA
  {
    const state = makeTestState(0, 0, nowMs);
    const reqTicks = getRequiredXpTicksForTransition(0); // 60 XP
    const events = collectProjectedFarmXpEvents(state, nowMs, nowMs + 10 * 3_600_000);
    assert(events.length === 0, "Case 1: Empty farm produces zero projected XP events");

    const del = solveEtaMsWithFarmEvents({
      remTicks: reqTicks,
      nowMs,
      passiveRateTicksPerMs: gameConfig.delegationXpTicksPerMs,
      events,
    });
    assert(
      del.etaMs === Math.ceil(reqTicks / gameConfig.delegationXpTicksPerMs),
      `Case 1: Empty farm delegation ETA matches exact passive (${del.etaMs}ms)`
    );
    assert(!del.readyFarmCovered && del.farmSavedMs === 0, "Case 1: No farm boost on empty farm");

    const online = solveEtaMsWithFarmEvents({
      remTicks: reqTicks,
      nowMs,
      useEnergy: true,
      startEnergy: 100,
      events,
    });
    assert(
      online.etaMs === calculateMsToEarnTicksWithEnergy(100, reqTicks),
      `Case 1: Empty farm online ETA matches calculateMsToEarnTicksWithEnergy (${online.etaMs}ms)`
    );
  }

  // 2. Ready crops + stocked eggs covering remaining XP
  {
    const state = makeTestState(0, 56, nowMs); // Needs 4 XP to reach 60 XP
    const plot = state.farm!.plots[0];
    plot.status = "ready";
    plot.cropId = "carrot"; // 2.5 XP base
    plot.plantedAt = nowMs - 6 * 3_600_000;
    plot.growthCompletedAt = nowMs - 1_000;
    plot.soilMoisture = 80;
    plot.qualityPenalty = "none";

    state.farm!.inventory.eggs.chicken_egg = 2; // 2 * 1.5 = 3 XP -> total 5.5 XP >= 4 XP needed

    const eta = getEtaDetailsToFullBar(state, nowMs);
    assert(eta.farmReadyCoversRank === true, "Case 2: Ready crop + stocked eggs cover remaining rank XP");
    assert(eta.farmBoostActive === true, "Case 2: farmBoostActive is true");
    assert(eta.delegationEta === "0s", "Case 2: delegationEta is 0s");
  }

  // 3. Growing crop completing BEFORE passive ETA shortens ETA accurately
  {
    const state = makeTestState(0, 0, nowMs); // Needs 60 XP (60 min passive)
    // Inject a 20 XP crop event completing at +30 min directly in solver, plus real growing plot check
    const halfHourMs = 30 * 60_000;
    const solverRes = solveEtaMsWithFarmEvents({
      remTicks: 60 * gameConfig.xpTicksPerXp,
      nowMs,
      passiveRateTicksPerMs: 10, // 1 XP / min
      events: [{ atMs: nowMs + halfHourMs, xpTicks: 20 * gameConfig.xpTicksPerXp, source: "crop" }],
    });
    // At +30m: 30 XP passive + 20 XP crop = 50 XP; remaining 10 XP takes 10 min -> 40 min total!
    assert(
      solverRes.etaMs === 40 * 60_000,
      `Case 3: Crop event at +30m (20 XP) reduces 60m ETA to 40m (got ${solverRes.etaMs / 60_000}m)`
    );
    assert(solverRes.farmSavedMs === 20 * 60_000, "Case 3: Saved 20 minutes cleanly");

    // Real growing plot planted with plantSeedWithFertilizer and 10m work remaining on a 60m rank
    const carrotDef = CROP_CATALOG.find((c) => c.id === "carrot")!;
    state.farm!.inventory.seeds.carrot = 1;
    const planted = plantSeedWithFertilizer(state.farm!, 0, "carrot", null, nowMs, 0, "player");
    assert(planted.success, "Case 3: Plant seed helper succeeds");
    const p = state.farm!.plots[0];
    if (p.status === "growing") {
      p.plantedAt = nowMs - (carrotDef.growthMs - 600_000);
      p.growthWorkRemainingMs = 600_000;
      p.growthLastUpdatedAt = nowMs;
      p.soilMoisture = 85;
      p.soilMoistureUpdatedAt = nowMs;
      p.pestUpdatedAt = nowMs;
    }

    const etaWithCrop = getEtaDetailsToFullBar(state, nowMs);
    assert(etaWithCrop.farmBoostActive === true, "Case 3: Live growing plot activates farm boost on Home ETA");
    assert(
      etaWithCrop.delegationEta !== "1h 0m",
      `Case 3: Delegation ETA shortened from 1h 0m to ${etaWithCrop.delegationEta}`
    );
  }

  // 4. Growing crop completing AFTER passive ETA does NOT extend or affect passive ETA
  {
    const res = solveEtaMsWithFarmEvents({
      remTicks: 10 * gameConfig.xpTicksPerXp, // 10 min passive
      nowMs,
      passiveRateTicksPerMs: 10,
      events: [{ atMs: nowMs + 45 * 60_000, xpTicks: 50 * gameConfig.xpTicksPerXp, source: "crop" }],
    });
    assert(res.etaMs === 10 * 60_000, "Case 4: Future crop after passive ETA does not change ETA");
    assert(res.farmSavedMs === 0, "Case 4: farmSavedMs is 0 when passive wins first");
  }

  // 5. Energy tier integration + farm egg event precision
  {
    const check = earnTicksOverDurationWithEnergy(100, 12 * 60_000); // 12 min at x4 (40 ticks/ms) -> 60% drop? Wait: 5%/min -> 12*5 = 60% drop -> 100 -> 40
    // 100 -> 67 is 33% = 6.6 min * 40 XP/min? Wait: 4 XP/min * 6.6 min = 26.4 XP; 67 -> 40 is 27% = 5.4 min * 3 XP/min = 16.2 XP -> total 42.6 XP
    const expectedTicks = Math.round(
      (33 * 12_000 * 40) + (27 * 12_000 * 30)
    );
    assert(
      Math.abs(check.earnedTicks - expectedTicks) <= 1,
      `Case 5: Piecewise energy integral accurate across x4->x3 boundary (${check.earnedTicks})`
    );
    assert(Math.abs(check.endEnergy - 40) < 1e-6, `Case 5: End energy is 40% (got ${check.endEnergy})`);

    const onlineWithEgg = solveEtaMsWithFarmEvents({
      remTicks: 60 * gameConfig.xpTicksPerXp,
      nowMs,
      useEnergy: true,
      startEnergy: 100,
      events: [{ atMs: nowMs + 10 * 60_000, xpTicks: 25 * gameConfig.xpTicksPerXp, source: "egg" }],
    });
    const pureOnline = calculateMsToEarnTicksWithEnergy(100, 60 * gameConfig.xpTicksPerXp);
    assert(
      onlineWithEgg.etaMs < pureOnline,
      `Case 5: Online energy ETA (${onlineWithEgg.etaMs}ms) is faster than pure online (${pureOnline}ms)`
    );
  }

  // 6. Auto-worker recurring cycles + Journey ETA non-mutation
  {
    const state = makeTestState(12, 0, nowMs); // Higher rank where transition needs hundreds of XP (multi-hour/day)
    state.farm!.unlockedPlotCount = 4;
    state.farm!.plots.forEach((p, idx) => {
      if (idx < 4) p.status = "empty";
    });
    state.farm!.penAnimals = [
      {
        instanceId: "a1",
        typeId: "chicken",
        addedAt: nowMs - 1_000,
        lifeStartedAt: nowMs - 1_000,
        lifeEndsAt: nowMs + 100 * 3_600_000,
        deathAt: null,
        eggWorkRemainingMs: 60_000,
        eggLastUpdatedAt: nowMs,
        nextEggAt: nowMs + 60_000,
        isBuffed: false,
      },
    ];
    state.farm!.worker = createFarmWorker(nowMs);
    state.farm!.worker.status = "employed";
    state.farm!.worker.assignment = createFullAutoFarmAssignment();

    const snapshotBefore = JSON.stringify(state.farm);
    const events = collectProjectedFarmXpEvents(state, nowMs, nowMs + 20 * 3_600_000);
    const cropEvents = events.filter((e) => e.source === "crop");
    const eggEvents = events.filter((e) => e.source === "egg");
    assert(cropEvents.length > 0, `Case 6: Employed auto-worker schedules recurring crop events (${cropEvents.length})`);
    assert(eggEvents.length >= 2, `Case 6: Living animal schedules multiple egg events (${eggEvents.length})`);

    const journeyEtaWithFarm = getEtaToNextRankFamily(state, nowMs);
    const emptyState = makeTestState(12, 0, nowMs);
    const journeyEtaNoFarm = getEtaToNextRankFamily(emptyState, nowMs);
    assert(
      journeyEtaWithFarm !== null &&
        journeyEtaNoFarm !== null &&
        journeyEtaWithFarm.etaMs < journeyEtaNoFarm.etaMs,
      `Case 6: Journey ETA shortens with Tăng Gia (${journeyEtaWithFarm?.etaMs}ms < ${journeyEtaNoFarm?.etaMs}ms)`
    );

    const snapshotAfter = JSON.stringify(state.farm);
    assert(snapshotBefore === snapshotAfter, "Case 7: Forecast never mutates state.farm");
  }

  // 8. Regression: Multi-day rank in direct_online mode with EXP boost keeps showing crossed-out delegationEta + golden onlineEta
  {
    const state = makeTestState(40, 0, nowMs);
    state.time.currentEarningMode = "direct_online";
    state.time.energyPercent = 100;
    state.time.energyUpdatedAt = nowMs;

    const eta = getEtaDetailsToFullBar(state, nowMs);
    assert(eta.hasBoost === true, "Case 8: Multi-day rank with 100% energy preserves hasBoost = true");
    assert(eta.onlineEta !== null, `Case 8: onlineEta is shown (${eta.onlineEta})`);
    assert(
      eta.onlineEta !== eta.delegationEta,
      `Case 8: onlineEta (${eta.onlineEta}) differs visibly from delegationEta (${eta.delegationEta})`
    );
  }

  console.log("\nALL FARM XP FORECAST TESTS PASSED");
}

runTests();
