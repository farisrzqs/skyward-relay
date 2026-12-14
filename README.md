# Skyward Relay

A 60-second booth mini game. One courier, one sky-road, sixty seconds:
switch lanes, jump the low storms, stay grounded under the high ones,
chain sky shards to grow your combo multiplier, and beat the booth board.

Built for **Category 3 (Event Mini Game)** of the Cloud9 x JetBrains:
Sky's The Limit Hackathon 2026 — a game a fan can walk up to at a booth,
understand in five seconds, finish in one minute, and immediately want
to run back while the next person in line watches.

- **Play online:** https://farisrzqs.github.io/skyward-relay/
  (GitHub Pages, served from this repository)
- **Code:** https://github.com/farisrzqs/skyward-relay
- **Demo video:** see the Devpost submission (public YouTube, under 3 minutes)

## Play

No install, no build step, no account. Serve the folder and open it:

```bash
git clone https://github.com/farisrzqs/skyward-relay.git
cd skyward-relay
python3 -m http.server 8000
# open http://localhost:8000
```

Any static host works (GitHub Pages, itch.io HTML5, a booth laptop).
three.js is vendored in `src/` and the sprites are embedded as data
URIs (`src/sprites-data.js`), so the game runs fully offline and even
from a plain-text snapshot of this repo — no binary files required.

**Controls**

| Action | Keyboard | Touch |
| --- | --- | --- |
| Switch lane | ← → or A / D | tap left / right third, or swipe |
| Jump | Space / ↑ / W | tap centre, or swipe up |
| Pause | P or Esc | — |
| Mute | M | — |
| Start / run it back | Enter or Space | tap the button |

**Rules in one breath:** shards are worth 100 × your combo multiplier
(up to ×8; every 4 chained shards raises it). A storm hit resets the
combo and stumbles you, unless you picked up a shield. Passing a storm
in the next lane pays a 25-point near miss. Relay gates pay 150.
At 0:00 you get a rank (D–S) and, if you earned it, a spot on the
local booth board with your initials.

Useful URL parameters: `?seed=42` replays the exact same course,
`?demo=1` runs the attract-mode autopilot (booth idle screen / video
capture), `?duration=30` shortens the round for testing.

## Why it fits a booth (methodology)

A booth game lives or dies on queue math: if a round runs long, if the
controls need explaining, or if the screen sits idle between players,
the line walks away. Skyward Relay was designed backwards from that:

- **Five-second teach:** three rule cards on the title screen, one
  control hint during play, no tutorial level.
- **Fixed 60-second rounds** keep a queue moving; the results screen
  invites the next player with one keypress.
- **Attract mode** (`?demo=1`) plays itself on an idle screen and
  doubles as a deterministic capture mode for demo video.
- **Local leaderboard** with initials gives a line of strangers a
  reason to stay, watch, and challenge the top score.
- **Runs anywhere:** one static folder, offline-capable, keyboard or
  touch, ~60 fps target on ordinary hardware (pixel ratio capped,
  pooled entities, no per-frame allocation in the hot loop).
- **Two decisions, real depth:** low storms must be jumped, high
  storms punish jumping. Reading which is which at speed — while a
  combo multiplier up to ×8 is on the line — is the whole game.

## Tech

- three.js (vendored, r187) with HD-2D presentation: hand-drawn pixel
  sprites (drawn in code by `tools_build_sprites.py`, locked palette,
  source PNGs in `assets/`) standing in a lit 3D world of floating
  islands, lanterns and clouds.
- `src/logic.js` is pure, DOM-free game logic: seeded course
  generation with a solvability invariant (every spawn row is passable
  on the ground and in the air), scoring, ranks, speed curve.
- `src/main.js` handles rendering, input, procedural WebAudio sound
  (no audio samples, no copyrighted material), particles, camera feel.
- All names, artwork and assets are original. No Cloud9/Riot IP.

## Tests

```bash
node tests/logic.test.mjs    # 60,000 generated rows checked solvable
node tests/browser.test.mjs  # headless playtest + screenshots (needs Playwright + Chrome)
```

## JetBrains workflow

The project is structured as a JetBrains WebStorm project: the `.idea/`
folder (module file + a run configuration for the logic tests in
`.idea/runConfigurations/`) is committed as supporting evidence, per
the hackathon rules. The full workflow story — including the WebStorm
session evidence — is in [`AI_SHOWCASE.md`](AI_SHOWCASE.md).

## License

MIT, see `LICENSE`. three.js is MIT-licensed by its authors.
