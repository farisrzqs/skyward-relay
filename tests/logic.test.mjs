import assert from "node:assert";
import { mulberry32, makeRow, rowIsSolvable, multiplier, rankFor, speedAt } from "../src/logic.js";

// every generated row must be passable on the ground and in the air
for (let seed = 1; seed <= 200; seed++) {
  const rng = mulberry32(seed);
  for (let i = 0; i < 300; i++) {
    const row = makeRow(rng, i / 300);
    assert(rowIsSolvable(row), `unsolvable row seed=${seed} i=${i}: ${JSON.stringify(row)}`);
    for (const lane of row.shards) assert(lane >= 0 && lane <= 2);
    for (const s of row.storms) assert(s.lane >= 0 && s.lane <= 2);
  }
}
// deterministic per seed (judges can replay a run with ?seed=)
const a = makeRow(mulberry32(42), 0.5), b = makeRow(mulberry32(42), 0.5);
assert.deepStrictEqual(a, b);
// combo multiplier caps at x8
assert.strictEqual(multiplier(0), 1);
assert.strictEqual(multiplier(4), 2);
assert.strictEqual(multiplier(100), 8);
// ranks are monotonic
assert.strictEqual(rankFor(0), "D");
assert.strictEqual(rankFor(9500), "S");
// speed ramps up across the round and never exceeds the cap
assert(speedAt(0, 60) < speedAt(60, 60));
assert(speedAt(999, 60) <= 26);
console.log("logic tests: all passed (60,000 spawn rows checked solvable)");
