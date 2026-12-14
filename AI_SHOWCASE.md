# AI-Powered Workflow Story — Skyward Relay

Skyward Relay is a 60-second HD-2D booth mini game (three.js, vendored
for offline play) built for Category 3 (Event Mini Game) of the
Cloud9 x JetBrains Sky's The Limit Hackathon 2026. This page is the
honest record of how AI assistance and JetBrains tooling were used.
Anything not yet done is marked as such — nothing here is claimed
before it happens.

## The problem we designed against

A booth game lives or dies on queue math. The design constraints came
first, before any code: a round must end in exactly 60 seconds, the
controls must teach themselves in five seconds, the idle screen must
sell the game to the next person in line, and the whole thing must run
offline on whatever laptop or tablet is at the booth. Every mechanic
had to earn its place against those four constraints.

## How AI assistance was used

- **Design sparring:** candidate mechanics were generated and cut
  against the booth constraints. The surviving core — low storms you
  must jump, high storms that punish jumping — came from asking "what
  second decision makes a two-button game a reading game, not a
  reflex game?" Combo risk (one hit resets a multiplier up to ×8) and
  near-miss scoring were added so a watching queue sees stakes, not
  just survival.
- **Code generation with a test gate:** the game was split so the
  rules live in a pure, DOM-free module (`src/logic.js`). AI wrote
  code against a solvability invariant — every generated spawn row
  must be passable on the ground and in the air — and that invariant
  is verified mechanically: `tests/logic.test.mjs` checks 60,000
  generated rows. Generated code that failed the invariant was
  rejected, not patched over.
- **Art pipeline:** the pixel sprites are drawn in code
  (`tools_build_sprites.py`, locked palette) rather than generated as
  images, so every frame is reproducible, diffable, and license-clean.
  Silhouette checks at 32 px verified the courier, storm and shard
  read at booth distance.
- **Automated playtesting:** a headless browser test
  (`tests/browser.test.mjs`) plays the game — title, attract-mode
  autopilot, manual lane-switch and jump input, a full short round to
  the results screen, and a phone-sized viewport — and captures the
  screenshots. The attract-mode autopilot (`?demo=1`) doubles as the
  deterministic capture mode for the demo video.
- **Kept human:** the booth constraints themselves, game-feel tuning
  (speed curve, jump timing, camera), difficulty, art direction, and
  final QA by playing the build. AI accelerated iteration; it did not
  decide what "fun in 60 seconds" means.

## How JetBrains tools were used

- **WebStorm project structure:** the repository is set up as a
  JetBrains WebStorm project. `.idea/` is committed, including a run
  configuration for the logic tests
  (`.idea/runConfigurations/logic_tests.xml`), so the project opens
  ready to run and test.
- **[TO COMPLETE BEFORE SUBMISSION — the real WebStorm session:**
  date, what was opened/edited/run in the IDE (project opened from
  `.idea/`, logic tests run from the committed run configuration,
  inspections run on `src/`), with a screenshot attached. This section
  is filled in only after that session actually happens.]
- **Junie / JetBrains Air:** [only if actually used — prompts given,
  what it produced, what was kept vs rewritten. Otherwise this line
  is removed before submission.]

## What AI accelerated, what it did not

- Accelerated: exploring mechanic variants against fixed constraints,
  writing the pure-logic module and its invariant tests, the sprite
  pipeline, and the headless playtest harness.
- Not accelerated: deciding the constraints, judging game feel,
  and verifying the game is actually enjoyable for a stranger in a
  queue. Those stayed human, on purpose.

## Evidence in this repo

- `.idea/` WebStorm project + logic-test run configuration
- `src/logic.js` + `tests/logic.test.mjs` (60,000-row solvability check)
- `tests/browser.test.mjs` (headless playtest + screenshots)
- `tools_build_sprites.py` (sprites drawn in code, locked palette)
- [IDE screenshot — added after the WebStorm session]
