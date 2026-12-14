import * as THREE from "three";
import { mulberry32, makeRow, SCORE, multiplier, rankFor, speedAt } from "./logic.js";
import { SPRITES } from "./sprites-data.js";

const params = new URLSearchParams(location.search);
const DEMO = params.get("demo") === "1";
const DURATION = Math.min(60, Math.max(5, Number(params.get("duration")) || 60));
const rng = mulberry32(Number(params.get("seed")) || (Math.random() * 1e9) | 0);
const LANES = [-2.3, 0, 2.3];
const $ = (id) => document.getElementById(id);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$("game").appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec9e8);
scene.fog = new THREE.Fog(0xf2c99b, 42, 115);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 300);

const sun = new THREE.DirectionalLight(0xffe3b3, 2.6);
sun.position.set(-14, 22, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -30;
scene.add(sun, new THREE.HemisphereLight(0xbfe3ff, 0x8a6a4f, 1.15));

// gradient sky dome
{
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#3a6fb5"); grad.addColorStop(0.45, "#8ec9e8");
  grad.addColorStop(0.72, "#f7cf9e"); grad.addColorStop(1, "#ffb98a");
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(220, 24, 16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false }));
  scene.add(dome);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(11, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false }));
  sunDisc.position.set(-38, 26, -150); scene.add(sunDisc);
}

const MAT = {
  stone: new THREE.MeshLambertMaterial({ color: 0xbdb2a0 }),
  stoneDark: new THREE.MeshLambertMaterial({ color: 0xa79b88 }),
  trim: new THREE.MeshLambertMaterial({ color: 0xfff6e6 }),
  wood: new THREE.MeshLambertMaterial({ color: 0x8a5a3b }),
  leaf: new THREE.MeshLambertMaterial({ color: 0x2e9e77 }),
  leafDark: new THREE.MeshLambertMaterial({ color: 0x1f7a5c }),
  rock: new THREE.MeshLambertMaterial({ color: 0x7d6a58 }),
  cloud: new THREE.MeshLambertMaterial({ color: 0xffffff }),
  coral: new THREE.MeshLambertMaterial({ color: 0xff6b57 }),
  teal: new THREE.MeshLambertMaterial({ color: 0x14b8a6 }),
  lamp: new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
};
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------- causeway segments (recycled) ----------
const SEG_LEN = 6, SEG_COUNT = 19, segments = [];
function buildSegment(i) {
  const g = new THREE.Group();
  const slab = box(8.6, 0.7, SEG_LEN - 0.18, i % 2 ? MAT.stone : MAT.stoneDark, 0, -0.36, 0);
  g.add(slab);
  for (const lx of LANES) g.add(box(0.16, 0.06, 2.6, MAT.trim, lx, 0.02, 0));
  g.add(box(8.6, 0.1, 0.35, MAT.coral, 0, 0.03, -SEG_LEN / 2 + 0.2));
  g.add(box(0.5, 0.5, SEG_LEN, MAT.stoneDark, -4.55, 0.1, 0), box(0.5, 0.5, SEG_LEN, MAT.stoneDark, 4.55, 0.1, 0));
  const under = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.5, 6), MAT.rock);
  under.rotation.x = Math.PI; under.position.y = -3.4; g.add(under);
  // lantern posts alternate sides
  const side = i % 2 ? -1 : 1;
  const post = new THREE.Group();
  post.add(box(0.16, 2.6, 0.16, MAT.wood, 0, 1.3, 0));
  post.add(box(0.55, 0.65, 0.55, MAT.lamp, 0, 2.75, 0));
  post.add(box(0.8, 0.16, 0.8, MAT.coral, 0, 3.18, 0));
  post.position.set(side * 4.55, 0, -SEG_LEN / 2 + 0.6);
  g.add(post);
  // side island with tree, randomised on recycle
  const island = new THREE.Group();
  const base = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.6, 7), MAT.rock);
  base.rotation.x = Math.PI; base.position.y = -2.2; island.add(base);
  island.add(box(4.4, 0.6, 4.4, MAT.leafDark, 0, 0.1, 0));
  island.add(box(0.34, 1.6, 0.34, MAT.wood, 0, 1.1, 0));
  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.2, 8), MAT.leaf);
  crown.position.y = 3.4; crown.castShadow = true; island.add(crown);
  const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.2, 8), MAT.leafDark);
  crown2.position.set(1.2, 2.6, 0.6); island.add(crown2);
  g.add(island); g.userData.island = island;
  placeIsland(g, rng);
  g.position.z = 10 - i * SEG_LEN;
  scene.add(g); segments.push(g);
}
function placeIsland(seg, r) {
  const isl = seg.userData.island, side = r() < 0.5 ? -1 : 1;
  isl.position.set(side * (9.5 + r() * 7), -1.2 + r() * 3.2, (r() - 0.5) * 4);
  const s = 0.8 + r() * 1.1; isl.scale.set(s, s, s);
  isl.visible = r() < 0.92;
}
for (let i = 0; i < SEG_COUNT; i++) buildSegment(i);

// clouds below and beside the road
const clouds = [];
for (let i = 0; i < 20; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 3; j++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rng() * 1.8, 10, 8), MAT.cloud);
    puff.position.set(j * 2 - 3 + rng(), rng() * 0.7, rng() * 1.6);
    puff.scale.y = 0.45; g.add(puff);
  }
  g.position.set((rng() - 0.5) * 70, -7 - rng() * 6, -rng() * 130 + 12);
  scene.add(g); clouds.push(g);
}

// distant island silhouettes on the horizon (depth layer)
for (let i = 0; i < 9; i++) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.ConeGeometry(6 + rng() * 5, 11, 7), MAT.rock);
  base.rotation.x = Math.PI; base.position.y = -5; g.add(base);
  g.add(box(11, 1.2, 11, MAT.leafDark, 0, 0.4, 0));
  const crown = new THREE.Mesh(new THREE.ConeGeometry(3.6, 8, 8), MAT.leaf);
  crown.position.y = 5; g.add(crown);
  const side = i % 2 ? -1 : 1;
  g.position.set(side * (26 + rng() * 34), -2 + rng() * 7, -95 - rng() * 25);
  scene.add(g);
}

// ---------- sprites ----------
const loader = new THREE.TextureLoader();
function spriteTex(name) {
  // Sprites are embedded as data URIs (src/sprites-data.js, generated from
  // assets/ by tools_build_sprites.py) so the game runs from a text-only
  // snapshot with no binary files; fall back to the PNG if one is missing.
  const t = loader.load(SPRITES[name] || `assets/${name}`);
  t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const TEX = {
  run: [spriteTex("courier-run0.png"), spriteTex("courier-run1.png"),
        spriteTex("courier-run2.png"), spriteTex("courier-run1.png")],
  jump: spriteTex("courier-jump.png"),
  storm: spriteTex("storm.png"), shard: spriteTex("shard.png"),
};
function billboard(tex, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}
const player = billboard(TEX.run[0], 1.95, 1.68);
scene.add(player);
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20),
  new THREE.MeshBasicMaterial({ color: 0x1b2340, transparent: true, opacity: 0.35 }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.04; scene.add(blob);

// ---------- entities (pooled) ----------
const entities = [];
function spawnEntity(kind, lane, z, high = false) {
  let e = entities.find((x) => !x.active && x.kind === kind);
  if (!e) {
    const mesh = kind === "shard" ? billboard(TEX.shard, 0.95, 0.88)
      : kind === "storm" ? billboard(TEX.storm, 1.7, 1.45)
      : (() => { const g = new THREE.Group();
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 8, 20), MAT.teal);
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), MAT.lamp);
          g.add(ring, core); return g; })();
    scene.add(mesh);
    e = { kind, mesh, active: false, lane: 0, high: false, z: 0, spin: Math.random() * 6 };
    entities.push(e);
  }
  e.active = true; e.lane = lane; e.high = high; e.z = z;
  e.mesh.visible = true;
  e.mesh.position.set(LANES[lane], kind === "storm" ? (high ? 2.05 : 0.78) : 1.05, z);
  return e;
}
// relay gates
const gates = [];
function spawnGate(z) {
  let g = gates.find((x) => !x.active);
  if (!g) {
    const grp = new THREE.Group();
    grp.add(box(0.4, 4.6, 0.4, MAT.wood, -4.4, 2.3, 0), box(0.4, 4.6, 0.4, MAT.wood, 4.4, 2.3, 0));
    grp.add(box(9.4, 0.55, 0.5, MAT.coral, 0, 4.75, 0));
    for (let i = -3; i <= 3; i++) {
      const flag = box(0.62, 0.9, 0.06, i % 2 ? MAT.teal : MAT.trim, i * 1.25, 4.0, 0);
      grp.add(flag);
    }
    scene.add(grp);
    g = { mesh: grp, active: false, z: 0 };
    gates.push(g);
  }
  g.active = true; g.z = z; g.mesh.visible = true; g.mesh.position.z = z;
}

// ---------- audio (procedural, no samples) ----------
let audio = null, muted = false;
function beep(freq, dur = 0.12, type = "sine", gain = 0.16, slide = 0) {
  if (!audio || muted) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  shard: (combo) => beep(620 + Math.min(combo, 24) * 34, 0.14, "triangle", 0.18, 260),
  jump: () => beep(300, 0.18, "sine", 0.12, 420),
  hit: () => { beep(150, 0.3, "sawtooth", 0.2, -90); beep(75, 0.35, "square", 0.14, -30); },
  near: () => beep(980, 0.08, "sine", 0.07, 200),
  gate: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.16, "triangle", 0.16), i * 70)),
  shield: () => beep(440, 0.25, "triangle", 0.16, 440),
  count: (go) => beep(go ? 880 : 440, go ? 0.35 : 0.15, "square", 0.1),
  finish: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.28, "triangle", 0.18), i * 130)),
};

// ---------- game state ----------
const S = {
  mode: "title", // title | count | run | done | paused
  lane: 1, x: 0, jumpY: 0, vy: 0, grounded: true,
  score: 0, combo: 0, bestCombo: 0, shards: 0, hits: 0, nearMisses: 0,
  timeLeft: DURATION, elapsed: 0, distSinceRow: 0, gateTimer: 0,
  stumble: 0, invuln: 0, shield: false, shake: 0, runClock: 0, squash: 0,
};
const best = () => Number(localStorage.getItem("skyward-best") || 0);
$("bestVal").textContent = best().toLocaleString();

function popup(text, cls = "") {
  const el = document.createElement("div");
  el.className = "popup " + cls; el.textContent = text;
  el.style.left = (44 + Math.random() * 12) + "%";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 850);
}
function refreshHud() {
  $("scoreVal").textContent = S.score.toLocaleString();
  $("comboVal").textContent = "×" + multiplier(S.combo);
  $("shieldTag").textContent = S.shield ? "· SHIELD" : "";
  const t = Math.max(0, S.timeLeft);
  $("timeText").textContent = Math.ceil(t);
  const bar = $("timeBar");
  bar.style.width = (t / DURATION * 100) + "%";
  bar.classList.toggle("low", t <= 10);
}
function addScore(base, label, cls) {
  const pts = base * (base === SCORE.shard ? multiplier(S.combo) : 1);
  S.score += pts;
  if (label) popup(`+${pts} ${label}`, cls);
  refreshHud();
}

function reset() {
  Object.assign(S, { lane: 1, x: 0, jumpY: 0, vy: 0, grounded: true, score: 0, combo: 0,
    bestCombo: 0, shards: 0, hits: 0, nearMisses: 0, timeLeft: DURATION, elapsed: 0,
    distSinceRow: 0, gateTimer: 11, stumble: 0, invuln: 0, shield: false, shake: 0 });
  for (const e of entities) { e.active = false; e.mesh.visible = false; }
  for (const g of gates) { g.active = false; g.mesh.visible = false; }
  // pre-fill the course so the first seconds (and the cover shot) have action
  for (const z of [-34, -48, -62, -76]) {
    const row = makeRow(rng, 0.15), seen = {};
    for (const lane of row.shards) { seen[lane] = (seen[lane] || 0) + 1; spawnEntity("shard", lane, z - (seen[lane] - 1) * 2.2); }
    for (const st of row.storms) spawnEntity("storm", st.lane, z, st.high);
  }
  spawnGate(-88);
  refreshHud();
}
function startRun() {
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; } }
  if (audio && audio.state === "suspended") audio.resume();
  reset();
  $("title").classList.add("hidden"); $("results").classList.add("hidden");
  $("hud").classList.remove("hidden");
  S.mode = "count";
  const el = $("count"); el.classList.remove("hidden");
  let n = 3; el.textContent = n; sfx.count(false);
  const step = DEMO ? 320 : 620;
  const iv = setInterval(() => {
    n--;
    if (n > 0) { el.textContent = n; sfx.count(false); }
    else if (n === 0) { el.textContent = "GO!"; sfx.count(true); S.mode = "run"; }
    else { el.classList.add("hidden"); clearInterval(iv); }
  }, step);
}
function finish() {
  S.mode = "done"; sfx.finish();
  if (S.score > best()) localStorage.setItem("skyward-best", S.score);
  $("bestVal").textContent = best().toLocaleString();
  $("rank").textContent = rankFor(S.score);
  $("finalScore").textContent = S.score.toLocaleString() + " pts";
  $("finalStats").textContent =
    `${S.shards} shards · best combo ×${multiplier(S.bestCombo)} (${S.bestCombo} chain) · ` +
    `${S.nearMisses} near misses · ${S.hits} storm hits`;
  const board = JSON.parse(localStorage.getItem("skyward-board") || "[]");
  const qualifies = S.score > 0 && (board.length < 5 || S.score > board[board.length - 1].score);
  $("initialsRow").classList.toggle("hidden", !qualifies);
  renderBoard(board, -1);
  $("hud").classList.add("hidden");
  $("results").classList.remove("hidden");
  if (qualifies && !DEMO) $("initials").focus();
  S.pendingBoard = qualifies;
}
function renderBoard(board, highlight) {
  $("boardList").innerHTML = board.length
    ? board.map((r, i) => `<li class="${i === highlight ? "me" : ""}"><span>${i + 1}. ${r.name}</span><span>${r.score.toLocaleString()}</span></li>`).join("")
    : "<li><span>No runs yet — set the bar.</span></li>";
}
function saveInitials() {
  if (!S.pendingBoard) return;
  const name = ($("initials").value || "ACE").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "ACE";
  const board = JSON.parse(localStorage.getItem("skyward-board") || "[]");
  board.push({ name, score: S.score });
  board.sort((a, b) => b.score - a.score);
  const trimmed = board.slice(0, 5);
  localStorage.setItem("skyward-board", JSON.stringify(trimmed));
  renderBoard(trimmed, trimmed.findIndex((r) => r.name === name && r.score === S.score));
  S.pendingBoard = false;
  $("initialsRow").classList.add("hidden");
}

// ---------- input ----------
function move(dir) { if (S.mode === "run") S.lane = Math.min(2, Math.max(0, S.lane + dir)); }
function jump() {
  if (S.mode === "run" && S.grounded) {
    S.vy = 8.6; S.grounded = false; sfx.jump();
  }
}
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.code;
  if (k === "ArrowLeft" || k === "KeyA") move(-1);
  else if (k === "ArrowRight" || k === "KeyD") move(1);
  else if (k === "Space" || k === "ArrowUp" || k === "KeyW") {
    e.preventDefault();
    if (S.mode === "title" || S.mode === "done") { saveInitials(); startRun(); } else jump();
  } else if (k === "Enter") {
    if (S.mode === "title" || S.mode === "done") { saveInitials(); startRun(); }
  } else if (k === "KeyM") { muted = !muted; popup(muted ? "SOUND OFF" : "SOUND ON", "good"); }
  else if (k === "KeyP" || k === "Escape") {
    if (S.mode === "run") { S.mode = "paused"; popup("PAUSED", "good"); }
    else if (S.mode === "paused") S.mode = "run";
  }
});
let touchX = null, touchY = null;
addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
addEventListener("touchend", (e) => {
  if (S.mode !== "run" || touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
  else if (dy < -36) jump();
  else {
    const third = innerWidth / 3, x = e.changedTouches[0].clientX;
    if (x < third) move(-1); else if (x > third * 2) move(1); else jump();
  }
  touchX = null;
}, { passive: true });
$("startBtn").addEventListener("click", startRun);
$("againBtn").addEventListener("click", () => { saveInitials(); startRun(); });
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- demo autopilot (attract mode / video capture) ----------
function autopilot() {
  const ahead = entities.filter((e) => e.active && e.kind === "storm" && e.z < -4 && e.z > -34)
    .sort((a, b) => b.z - a.z);
  if (!ahead.length) {
    const shard = entities.filter((e) => e.active && e.kind === "shard" && e.z < -6 && e.z > -30)
      .sort((a, b) => b.z - a.z)[0];
    if (shard) S.lane = shard.lane;
    return;
  }
  const nearestZ = ahead[0].z;
  const row = ahead.filter((e) => Math.abs(e.z - nearestZ) < 3);
  const groundSafe = [0, 1, 2].filter((l) => !row.some((e) => e.lane === l && !e.high));
  const mine = row.find((e) => e.lane === S.lane);
  if (mine && !mine.high && nearestZ > -9.5 && nearestZ < -6.5 && S.grounded &&
      !row.some((e) => e.lane === S.lane && e.high)) { jump(); return; }
  if (mine && nearestZ < -12 && groundSafe.length)
    S.lane = groundSafe.sort((a, b) => Math.abs(a - S.lane) - Math.abs(b - S.lane))[0];
}

// ---------- particles ----------
const particles = [];
const pGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
function burst(x, y, z, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    scene.add(m);
    particles.push({ m, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 4.5,
      vz: (Math.random() - 0.5) * 5, life: 0.55 });
  }
}

// ---------- main loop ----------
let last = performance.now(), frames = 0, fpsClock = 0, fps = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  frames++; fpsClock += dt;
  if (fpsClock >= 1) { fps = frames / fpsClock; frames = 0; fpsClock = 0; }

  const running = S.mode === "run";
  const attract = S.mode === "title" || S.mode === "done";
  let speed = attract ? 7 : speedAt(S.elapsed, DURATION);
  if (S.stumble > 0) { speed *= 0.45; S.stumble -= dt; }
  if (S.mode === "paused" || S.mode === "count") speed = S.mode === "count" ? 5 : 0;

  if (running) {
    if (DEMO) autopilot();
    S.elapsed += dt; S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; refreshHud(); finish(); }
    S.invuln = Math.max(0, S.invuln - dt);
    // spawn rows
    S.distSinceRow += speed * dt;
    const spacing = 12.5 - 3 * Math.min(1, S.elapsed / DURATION);
    if (S.distSinceRow >= spacing) {
      S.distSinceRow = 0;
      const row = makeRow(rng, S.elapsed / DURATION);
      const seen = {};
      for (const lane of row.shards) {
        seen[lane] = (seen[lane] || 0) + 1;
        spawnEntity("shard", lane, -92 - (seen[lane] - 1) * 2.2);
      }
      for (const st of row.storms) spawnEntity("storm", st.lane, -92, st.high);
      if (row.shield !== null && !S.shield) spawnEntity("shield", row.shield, -96);
    }
    S.gateTimer -= dt;
    if (S.gateTimer <= 0) { S.gateTimer = 12; spawnGate(-92); }
    refreshHud();
  }

  // player physics + animation
  const targetX = LANES[S.lane];
  const prevX = S.x;
  S.x += (targetX - S.x) * Math.min(1, dt * 11);
  if (!S.grounded) {
    S.vy -= 24 * dt; S.jumpY += S.vy * dt;
    if (S.jumpY <= 0) { S.jumpY = 0; S.grounded = true; S.squash = 1; burst(S.x, 0.15, 0, 0xfff6e6, 7); }
  }
  S.squash = Math.max(0, S.squash - dt * 6);
  S.runClock += dt * (running || attract ? speed / 14 : 0.4);
  player.material.map = !S.grounded ? TEX.jump : TEX.run[Math.floor(S.runClock * 9) % 4];
  player.material.needsUpdate = false;
  const bob = S.grounded ? Math.abs(Math.sin(S.runClock * 9)) * 0.09 : 0;
  player.position.set(S.x, 0.88 + S.jumpY + bob, 0);
  player.rotation.z = THREE.MathUtils.clamp((prevX - S.x) * 1.6, -0.32, 0.32);
  const sq = 1 - S.squash * 0.18;
  player.scale.set(2 - sq > 1.18 ? 1.18 : 1 / sq, sq, 1);
  player.material.transparent = true;
  player.material.opacity = S.invuln > 0 && Math.floor(now / 90) % 2 ? 0.45 : 1;
  blob.position.x = S.x;
  const blobScale = Math.max(0.45, 1 - S.jumpY * 0.32);
  blob.scale.set(blobScale, blobScale, 1);
  blob.material.opacity = 0.35 * blobScale;

  // world scroll
  for (const seg of segments) {
    seg.position.z += speed * dt;
    if (seg.position.z > 10 + SEG_LEN) { seg.position.z -= SEG_LEN * SEG_COUNT; placeIsland(seg, rng); }
  }
  for (const c of clouds) {
    c.position.z += speed * dt * 0.55;
    if (c.position.z > 18) { c.position.z = -125; c.position.x = (rng() - 0.5) * 70; }
  }

  // entities
  for (const e of entities) {
    if (!e.active) continue;
    const prevZ = e.z;
    e.z += speed * dt;
    e.spin += dt * 5;
    const baseY = e.kind === "storm" ? (e.high ? 2.05 : 0.78) : 1.05;
    e.mesh.position.z = e.z;
    e.mesh.position.y = baseY + Math.sin(e.spin * 1.4) * 0.09;
    if (e.kind === "shard") e.mesh.scale.x = Math.abs(Math.cos(e.spin)) * 0.85 + 0.15;
    if (e.kind === "shield") e.mesh.rotation.y += dt * 3;
    if (e.kind === "storm") e.mesh.rotation.z = Math.sin(e.spin * 2.2) * 0.07;
    if (running && prevZ < 0 && e.z >= 0) {
      const sameLane = Math.abs(S.x - LANES[e.lane]) < 1.05;
      if (e.kind === "shard" && sameLane) {
        S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo); S.shards++;
        addScore(SCORE.shard); sfx.shard(S.combo);
        burst(LANES[e.lane], 1.1, 0, 0xffc947, 12);
        const card = $("comboCard"); card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
        e.active = false; e.mesh.visible = false;
      } else if (e.kind === "shield" && sameLane) {
        S.shield = true; popup("SHIELD UP", "good"); sfx.shield(); refreshHud();
        burst(LANES[e.lane], 1.1, 0, 0x14b8a6, 16);
        e.active = false; e.mesh.visible = false;
      } else if (e.kind === "storm") {
        const hit = sameLane && (e.high ? S.jumpY > 0.45 : S.jumpY < 0.75);
        if (hit && S.invuln <= 0) {
          S.hits++;
          if (S.shield) {
            S.shield = false; S.invuln = 1.2; popup("SHIELD SAVED YOU", "good"); sfx.shield();
          } else {
            S.combo = 0; S.stumble = 0.7; S.invuln = 1.1; S.shake = 0.55;
            popup("STORM HIT!", "bad"); sfx.hit();
            $("flash").style.transition = "none"; $("flash").style.opacity = 0.32;
            requestAnimationFrame(() => { $("flash").style.transition = "opacity .35s"; $("flash").style.opacity = 0; });
          }
          burst(S.x, 1, 0, 0x5850a0, 18);
          refreshHud();
        } else if (!sameLane && Math.abs(S.x - LANES[e.lane]) < 3.4) {
          S.nearMisses++; addScore(SCORE.nearMiss, "NEAR MISS"); sfx.near();
        }
      }
    }
    if (e.z > 9) { e.active = false; e.mesh.visible = false; }
  }
  for (const g of gates) {
    if (!g.active) continue;
    const prevZ = g.z; g.z += speed * dt; g.mesh.position.z = g.z;
    if (running && prevZ < 0 && g.z >= 0) {
      addScore(SCORE.gate, "RELAY GATE", "good"); sfx.gate();
      burst(S.x, 2.6, 0, 0x14b8a6, 22);
    }
    if (g.z > 9) { g.active = false; g.mesh.visible = false; }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.vy -= 11 * dt;
    p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt + speed * dt * 0.4;
    p.m.rotation.x += dt * 7; p.m.rotation.y += dt * 9;
    if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); particles.splice(i, 1); }
  }

  // camera
  S.shake = Math.max(0, S.shake - dt * 1.8);
  const shX = (Math.random() - 0.5) * S.shake * 0.5, shY = (Math.random() - 0.5) * S.shake * 0.4;
  camera.position.set(S.x * 0.42 + shX, 4.6 + S.jumpY * 0.35 + shY, 8.6);
  camera.lookAt(S.x * 0.72, 1.35, -11);
  const targetFov = 56 + (running ? Math.min(1, S.elapsed / DURATION) * 7 : 0);
  if (Math.abs(camera.fov - targetFov) > 0.05) { camera.fov += (targetFov - camera.fov) * dt * 2; camera.updateProjectionMatrix(); }

  renderer.render(scene, camera);
}
requestAnimationFrame(tick);
refreshHud();
if (DEMO) setTimeout(startRun, 350);

window.__state = () => ({ mode: S.mode, score: S.score, combo: S.combo, shards: S.shards,
  hits: S.hits, nearMisses: S.nearMisses, timeLeft: Math.round(S.timeLeft * 10) / 10,
  lane: S.lane, jumpY: Math.round(S.jumpY * 100) / 100, fps: Math.round(fps),
  drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles });
window.__game = { startRun, move, jump, state: S };
