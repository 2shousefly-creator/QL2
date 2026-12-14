import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTransfer, parseTransfer } from '../../../storage/saveTransfer';
import { createInitialGameState } from '../../../storage/GameRepository';
import { classify, newStats, scoreDrop, Tower } from './engine';
import { difficulty, rules } from './config';
import { achievements, begin, checkpoint, initial, KEY, readProfile } from './storage';

test('contact boundaries are inclusive and symmetric', () => {
  for (const sign of [1, -1]) {
    const check = (ratio: number) => classify(rules.width * ratio * sign);
    assert.equal(check(0.04), 'Perfect');
    assert.equal(check(0.041), 'Great');
    assert.equal(check(0.12), 'Great');
    assert.equal(check(0.121), 'Good');
    assert.equal(check(0.4), 'Good');
    assert.equal(check(0.401), 'Dangerous');
    assert.equal(check(0.65), 'Dangerous');
    assert.equal(check(0.651), 'Miss');
    assert.equal(classify(7 * sign, true), 'Perfect');
  }
});

test('score table, combo breaks and independent peak', () => {
  const s = newStats();
  for (const [grade, n] of [
    ['Perfect', 50],
    ['Perfect', 75],
    ['Perfect', 100],
    ['Perfect', 125],
    ['Dangerous', 10],
    ['Good', 25],
    ['Great', 40],
    ['Perfect', 50],
    ['Miss', 0],
  ] as const)
    assert.equal(scoreDrop(s, grade), n);
  assert.equal(s.bestCombo, 4);
  assert.equal(s.combo, 0);
  assert.equal(s.score, 475);
  assert.equal(s.floors, 8);
  assert.equal(s.perfects, 5);
  assert.equal(s.spotless, 8);
  assert.equal(s.lives, 2);
});

test('charge, five following attempts including misses, no recursive boost', () => {
  const s = newStats();
  for (let i = 0; i < 4; i++) scoreDrop(s, 'Great');
  assert.equal(s.energy, 20);
  for (let i = 0; i < 4; i++) scoreDrop(s, 'Perfect');
  assert.equal(s.energy, 0);
  assert.equal(s.boost, 5);
  assert.equal(scoreDrop(s, 'Perfect'), 300);
  assert.equal(scoreDrop(s, 'Great'), 80);
  assert.equal(scoreDrop(s, 'Good'), 50);
  assert.equal(scoreDrop(s, 'Miss'), 0);
  assert.equal(scoreDrop(s, 'Dangerous'), 20);
  assert.equal(s.boost, 0);
  assert.equal(s.energy, 0);
  assert.equal(scoreDrop(s, 'Perfect'), 50);
  assert.equal(s.energy, 20);
});

test('Perfect capped before multiplier', () => {
  const s = newStats();
  for (let i = 1; i <= 35; i++) {
    const multiplier = s.boost ? 2 : 1;
    assert.equal(scoreDrop(s, 'Perfect'), Math.min(300, 50 + (i - 1) * 25) * multiplier);
  }
});

test('fixed timestep, one block in flight, misses preserve all floors, game over once', () => {
  function run(hz: number) {
    const g = new Tower();
    function tick(n: number) {
      for (let i = 0; i < n * hz; i++) g.advance(1 / hz);
    }
    tick(1.5);
    assert.ok(g.drop());
    assert.equal(g.drop(), false);
    tick(1.2);
    assert.equal(g.stats.perfects, 1);
    for (let lives = 2; lives >= 0; lives--) {
      assert.ok(g.drop());
      tick(1.4);
      assert.equal(g.stats.lives, lives);
      assert.equal(g.layers.length, 2);
    }
    assert.equal(g.phase, 'over');
    assert.equal(g.drop(), false);
    const end = { ...g.stats };
    tick(3);
    assert.equal(scoreDrop(g.stats, 'Perfect'), 0);
    assert.deepEqual(g.stats, end);
    return end;
  }
  assert.deepEqual(run(30), run(60));
  assert.deepEqual(run(60), run(120));
});

test('offset adds instability, accurate placement removes it without losing a life', () => {
  const g = new Tower();
  g.advance(0.63);
  g.drop();
  assert.equal(g.advance(1.2)?.grade, 'Dangerous');
  const lean = Math.abs(g.imbalance);
  assert.ok(lean > 0.4);
  for (let i = 0; i < 250 && Math.abs(g.x + 0.49 * g.vx * rules.carry) > 1; i++) g.advance(rules.step);
  g.drop();
  assert.equal(g.advance(1.2)?.grade, 'Perfect');
  assert.ok(Math.abs(g.imbalance) < lean * 0.5);
  assert.equal(g.layers[1].x, g.layers[2].x);
  assert.equal(g.stats.lives, 3);
});

test('difficulty ramps smoothly, matches rank boundaries and has a ceiling', () => {
  assert.deepEqual(
    [0, 5, 15, 30, 50, 80, 100].map((n) => difficulty(n).rank),
    ['Làm quen', 'Tân binh', 'Chuyên nghiệp', 'Tinh nhuệ', 'Chuyên gia', 'Bậc thầy', 'Huyền thoại'],
  );
  for (let i = 1; i <= 1200; i++) {
    const a = difficulty(i - 1),
      b = difficulty(i);
    assert.ok(b.speed >= a.speed && b.speed <= rules.maxSpeed && b.speed - a.speed < 0.025);
    assert.ok(b.amplitude - a.amplitude < 1);
  }
  const normal = new Tower(),
    boost = new Tower();
  boost.stats.boost = 5;
  normal.advance(0.4);
  boost.advance(0.4);
  assert.ok(Math.abs((boost.angle + Math.PI / 2) / (normal.angle + Math.PI / 2) - 0.85) < 1e-10);
});

test('endless tower retains bounded layers and has reachable Perfect windows', () => {
  const g = new Tower();
  for (let i = 0; i < 200; i++) {
    for (let j = 0; j < 300 && Math.abs(g.x + 0.49 * g.vx * rules.carry) > 1.5; j++) g.advance(rules.step);
    assert.ok(g.drop());
    const hit = g.advance(1.2);
    assert.equal(hit?.grade, 'Perfect', 'floor ' + (i + 1));
    assert.ok(g.layers.length <= 12);
  }
  assert.equal(g.stats.floors, 200);
  assert.equal(g.stats.lives, 3);
});

test('profile checkpoints survive serialization, ignore duplicated results and previous runs', () => {
  let p = begin(initial());
  const s = newStats();
  scoreDrop(s, 'Perfect');
  p = checkpoint(p, 1, s);
  assert.deepEqual(p.unlocked, ['brick']);
  for (let i = 0; i < 3; i++) scoreDrop(s, 'Miss');
  p = checkpoint(p, 1, s);
  const saved = JSON.parse(JSON.stringify(p));
  assert.equal(checkpoint(saved, 1, s), saved);
  const next = begin(saved);
  assert.equal(checkpoint(next, 1, s), next);
  assert.deepEqual(
    [next.bestScore, next.bestFloor, next.bestCombo, next.totalGames, next.totalFloors, next.totalPerfects],
    [50, 1, 1, 2, 1, 1],
  );
  assert.equal('gold' in next, false);
  assert.equal('xp' in next, false);
});

test('all ten achievements including no prior loss, cumulative floors over runs', () => {
  let p = initial();
  for (let game = 1; game <= 6; game++) {
    p = begin(p);
    const s = newStats();
    if (game === 1) scoreDrop(s, 'Miss');
    for (let i = 0; i < 180; i++) scoreDrop(s, 'Perfect');
    p = checkpoint(p, game, s);
    if (game === 1) assert.ok(!p.unlocked.includes('solid'));
    if (game === 5) assert.ok(!p.unlocked.includes('builder'));
  }
  assert.deepEqual(p.unlocked.sort(), achievements.map((a) => a[0]).sort());
  assert.equal(p.totalFloors, 1080);
});

test('export and import include the side save without changing existing saves', () => {
  const state = createInitialGameState();
  const p = begin(initial());
  const old = JSON.stringify(state);
  const side = JSON.stringify({ ...p, bestFloor: 42 });
  const result = makeTransfer(old, { getItem: (k: string) => (k === KEY ? side : null) } as Storage, 'test');
  assert.equal(parseTransfer(result).extras[KEY], side);
  assert.equal(parseTransfer(old).extras[KEY], undefined);
  assert.equal(JSON.stringify(state), old);
});

test('missing preferences get defaults, malformed or newer saves remain untouched', () => {
  let raw = '{"version":1,"bestFloor":7}';
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => (k === KEY ? raw : null) },
  });
  try {
    assert.equal(readProfile().profile.bestFloor, 7);
    assert.equal(readProfile().profile.sound, true);
    for (raw of ['{', '{"version":9}', '{"version":1,"bestFloor":-1}']) {
      assert.equal(readProfile().writable, false);
      assert.deepEqual(readProfile().profile, initial());
    }
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
