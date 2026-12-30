# AI-Powered Workflow Story: Skyward Relay

Skyward Relay is a 60 second HD-2D booth mini game built with three.js
for Category 3, Event Mini Game, of the Cloud9 x JetBrains Sky's The
Limit Hackathon 2026. It was submitted on 14 December 2026.

Play it: https://farisrzqs.github.io/skyward-relay/
Source: https://github.com/farisrzqs/skyward-relay
Submission: https://devpost.com/software/skyward-relay

## The problem we designed against

A booth game lives or dies on queue math. The constraints came first,
before any code: a round ends in exactly 60 seconds, the controls teach
themselves in five seconds, the idle screen sells the game to the next
person in line, and the whole thing runs offline on whatever laptop or
tablet is at the booth. Every mechanic had to earn its place against
those four constraints.

## How AI assistance was used

Design sparring: candidate mechanics were generated and cut against the
booth constraints. The surviving core, low storms you must jump and
high storms that punish jumping, came from asking what second decision
makes a two-button game a reading game, not a reflex game. Combo risk,
where one hit resets a multiplier up to x8, and near-miss scoring were
added so a watching queue sees stakes, not just survival.

Code generation with a test gate: the rules live in a pure module with
no DOM access, `src/logic.js`. Code was written against a solvability
invariant: every generated spawn row must be passable on the ground and
in the air. That invariant is checked mechanically in
`tests/logic.test.mjs` across 60,000 generated rows. Code that failed
the invariant was rejected, not patched over.

Art pipeline: the pixel sprites are drawn in code with a locked palette
in `tools_build_sprites.py`, rather than generated as images, so every
frame is reproducible and license-clean. Silhouette checks at 32 px
verified the courier, storm, and shard read at booth distance.

Automated playtesting: a headless browser test plays the game through
the title screen, attract-mode autopilot, manual lane-switch and jump
input, a full short round to the results screen, and a phone-sized
viewport, and captures the screenshots. The attract-mode autopilot also
doubles as the deterministic capture mode for the demo video.

Kept human: the booth constraints, game-feel tuning, difficulty, art
direction, and final QA by playing the build. AI accelerated iteration.
It did not decide what fun in 60 seconds means.

## How JetBrains tools were used

WebStorm project structure: the repository is set up as a JetBrains
WebStorm project. The `.idea/` folder is committed, including a run
configuration for the logic tests, so the project opens ready to run.

Real WebStorm session, 30 December 2026: the project was opened in
WebStorm 2025.3 (build WS-253.28294.332) from the committed `.idea/`
structure, with `src/logic.js` open and the committed "logic tests" run
configuration loaded in the toolbar. The logic tests were run and
passed: all 60,000 generated spawn rows checked solvable. WebStorm
inspections were run over `src/` with the Project Default profile
through the IDE's own inspection runner (`inspect.sh`); the scan
completed and produced no problem reports for `src/`. A screenshot of
the session was captured on 30 December 2026 and is kept with the
submission evidence. Junie and JetBrains Air
were not used in this session, so no prompts or generated output from
them are claimed here. The GUI activation dialog could not reach the
JetBrains licensing server from this machine (an SSL error through the
network proxy), so the session work above was done with the IDE open on
the project plus its bundled inspection runner, and that limitation is
recorded plainly rather than smoothed over.

## What AI accelerated, and what it did not

Accelerated: exploring mechanic variants against fixed constraints,
writing the pure-logic module and its invariant tests, the sprite
pipeline, and the headless playtest harness.

Not accelerated: deciding the constraints, judging game feel, and
verifying the game is enjoyable for a stranger in a queue. Those stayed
human, on purpose.

## Evidence in the repository

- `.idea/` WebStorm project and logic-test run configuration
- `src/logic.js` and `tests/logic.test.mjs`, the 60,000-row check
- `tests/browser.test.mjs`, headless playtest and screenshots
- `tools_build_sprites.py`, sprites drawn in code, locked palette
- WebStorm session screenshot, captured 30 December 2026, kept with the submission evidence

Deadline for the bonus field: 13 January 2027, 02:00 WIB.
