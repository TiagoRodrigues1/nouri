import assert from "node:assert/strict";
import { test } from "node:test";
import { energyProgress } from "../../frontend/src/lib/energy-progress.js";
import { totalNutrients } from "../../src/food/contract.js";

void test("a food with missing calories leaves the day's energy balance unknown", () => {
  const food = { kcal: 800, proteinG: 20, carbsG: 90, fatG: 40 };
  const entries = [food, { ...food, kcal: null }];

  assert.equal(energyProgress(totalNutrients(entries).kcal, entries.length, 2000), null);
  assert.equal(energyProgress(undefined, 0, 2000), null);
});

void test("an empty log and a known zero both leave the full target", () => {
  const empty = { consumed: 0, remaining: 2000, share: 0 };

  assert.deepEqual(energyProgress(totalNutrients([]).kcal, 0, 2000), empty);
  assert.deepEqual(energyProgress(0, 1, 2000), empty);
});

void test("known totals retain the balance below and above the goal", () => {
  assert.deepEqual(energyProgress(500, 1, 2000), { consumed: 500, remaining: 1500, share: 0.25 });
  assert.deepEqual(energyProgress(2500, 2, 2000), { consumed: 2500, remaining: -500, share: 1.25 });
});
