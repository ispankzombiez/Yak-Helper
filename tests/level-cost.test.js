import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LEVEL_CAPS, levelCharmCost, levelPlan, analyzeInventory } from '../level-cost.js';

const data = JSON.parse(await readFile(new URL('../yakkamon-catalog.json', import.meta.url), 'utf8'));
// Totals sampled from the game client's level-cost functions, December 6, 2026.
const cases = [
  ['slolie', 'fighter', 4, 10, { 'grass.common': 14 }],
  ['slolie', 'fighter', 1, 30, { 'grass.common': 127, 'grass.uncommon': 20, 'grass.exotic': 10 }],
  ['slolie', 'farmer', 1, 10, { 'grass.common': 21, 'grass.uncommon': 6, 'grass.exotic': 3 }],
  ['placeholder50', 'fighter', 1, 30, { 'psychic.common': 254, 'fire.uncommon': 40, 'water.exotic': 20 }],
  ['placeholder50', 'farmer', 1, 10, { 'psychic.common': 42, 'fire.uncommon': 12, 'water.exotic': 6 }],
  ['woogett', 'fighter', 10, 24, { 'water.common': 66, 'bug.uncommon': 14, 'wind.exotic': 4 }],
  ['placeholder42', 'fighter', 1, 25, { 'water.common': 105, 'dark.exotic': 5 }],
  ['placeholder44', 'fighter', 1, 25, { 'water.common': 105, 'spirit.exotic': 5 }],
  ['waddla', 'fighter', 1, 11, { 'normal.common': 20, 'normal.uncommon': 1 }],
  ['abab', 'farmer', 4, 8, { 'water.common': 10, 'water.uncommon': 4, 'water.exotic': 1 }],
  ['placeholder52', 'fighter', 1, 30, { 'fire.common': 83, 'water.common': 84, 'grass.common': 87, 'fire.uncommon': 14, 'grass.uncommon': 13, 'rock.uncommon': 13, 'electric.exotic': 7, 'water.exotic': 7, 'wind.exotic': 6 }],
  ['placeholder52', 'farmer', 1, 10, { 'fire.common': 14, 'water.common': 14, 'grass.common': 14, 'fire.uncommon': 4, 'grass.uncommon': 4, 'rock.uncommon': 4, 'electric.exotic': 2, 'water.exotic': 2, 'wind.exotic': 2 }],
  ['placeholder29', 'fighter', 1, 25, { 'water.common': 90, 'rock.uncommon': 15, 'water.exotic': 5 }]
];
for (const [id, role, from, to, expected] of cases) {
  test(`client charm fixture ${id} ${role} ${from}–${to}`, () => {
    const plan = levelPlan(data.species[id], role, from, to);
    assert.deepEqual(plan.total, expected);
    assert.equal(plan.steps.length, to - from);
  });
}
test('caps, milestones, equal levels, and invalid ranges', () => {
  assert.deepEqual(LEVEL_CAPS, { fighter: 30, farmer: 10 });
  assert.deepEqual(levelCharmCost(data.species.slolie, 'fighter', 11), { 'grass.common': 3, 'grass.uncommon': 1 });
  assert.deepEqual(levelCharmCost(data.species.slolie, 'fighter', 21), { 'grass.common': 6, 'grass.uncommon': 1, 'grass.exotic': 1 });
  assert.deepEqual(levelCharmCost(data.species.slolie, 'farmer', 4), { 'grass.common': 2 });
  assert.deepEqual(levelCharmCost(data.species.slolie, 'farmer', 5), { 'grass.common': 2, 'grass.uncommon': 1 });
  assert.deepEqual(levelCharmCost(data.species.slolie, 'farmer', 8), { 'grass.common': 3, 'grass.uncommon': 1, 'grass.exotic': 1 });
  assert.deepEqual(levelPlan(data.species.slolie, 'fighter', 10, 10), { total: {}, steps: [] });
  assert.throws(() => levelPlan(data.species.slolie, 'farmer', 1, 11), RangeError);
  assert.throws(() => levelPlan(data.species.slolie, 'fighter', 20, 10), RangeError);
  assert.throws(() => levelPlan(data.species.slolie, 'fighter', 1.5, 10), RangeError);
  assert.throws(() => levelPlan(null, 'fighter', 10, 10), RangeError);
});
test('inventory computes shortages and sequential maximum without mutating input', () => {
  const owned = { 'grass.common': 7 };
  const result = analyzeInventory(data.species.slolie, 'fighter', 1, 10, owned);
  assert.deepEqual(result.required, { 'grass.common': 17 });
  assert.deepEqual(result.missing, { 'grass.common': 10 });
  assert.equal(result.maxLevel, 6);
  assert.deepEqual(owned, { 'grass.common': 7 });
  assert.equal(analyzeInventory(data.species.slolie, 'fighter', 1, 10, { 'grass.common': 17 }).maxLevel, 10);
  assert.deepEqual(analyzeInventory(data.species.slolie, 'farmer', 1, 10, { 'grass.common': 21, 'grass.uncommon': 6, 'grass.exotic': 3 }).missing, {});
  assert.throws(() => analyzeInventory(data.species.slolie, 'fighter', 1, 10, { 'grass.common': -1 }), RangeError);
  assert.throws(() => analyzeInventory(data.species.slolie, 'fighter', 1, 10, { 'grass.common': 1.5 }), RangeError);
});
