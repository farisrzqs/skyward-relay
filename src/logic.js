// Pure game logic for Skyward Relay — no DOM, no three.js. Unit-tested in tests/.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Spawn rows. Each row: {shards:[lane], storms:[{lane,high}], shield:lane|null}
// Invariant: at least one lane is always passable on the ground AND at least
// one lane is passable while airborne, so no row is impossible.
const PATTERNS = [
  { shards: [0, 1, 2], storms: [] },
  { shards: [1], storms: [{ lane: 0, high: false }] },
  { shards: [0], storms: [{ lane: 2, high: false }] },
  { shards: [2, 2], storms: [{ lane: 1, high: true }] },
  { shards: [0, 0], storms: [{ lane: 1, high: false }, { lane: 2, high: false }] },
  { shards: [2], storms: [{ lane: 0, high: false }, { lane: 1, high: true }] },
  { shards: [1, 1, 1], storms: [{ lane: 0, high: true }, { lane: 2, high: true }] },
  { shards: [0, 2], storms: [{ lane: 1, high: false }] },
  { shards: [1], storms: [{ lane: 0, high: false }, { lane: 2, high: false }] },
  { shards: [0, 1], storms: [{ lane: 2, high: true }] },
];
export function makeRow(rng, difficulty) {
  const pool = difficulty < 0.25 ? PATTERNS.slice(0, 5) : PATTERNS;
  const p = pool[Math.floor(rng() * pool.length)];
  const flip = rng() < 0.5;
  const L = (lane) => (flip ? 2 - lane : lane);
  return {
    shards: p.shards.map(L),
    storms: p.storms.map((s) => ({ lane: L(s.lane), high: s.high })),
    shield: rng() < 0.06 ? Math.floor(rng() * 3) : null,
  };
}
export function rowIsSolvable(row) {
  const groundBlocked = new Set(row.storms.filter((s) => !s.high).map((s) => s.lane));
  const airBlocked = new Set(row.storms.filter((s) => s.high).map((s) => s.lane));
  return groundBlocked.size < 3 && airBlocked.size < 3;
}

export const SCORE = { shard: 100, nearMiss: 25, gate: 150 };
export function multiplier(combo) { return Math.min(8, 1 + Math.floor(combo / 4)); }
export function rankFor(score) {
  if (score >= 9000) return "S";
  if (score >= 6500) return "A";
  if (score >= 4200) return "B";
  if (score >= 2200) return "C";
  return "D";
}
export function speedAt(elapsed, duration) {
  const t = Math.min(1, elapsed / duration);
  return 14 + 12 * t; // units/sec, ramps across the round
}
