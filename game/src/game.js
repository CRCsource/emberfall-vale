// Emberfall Vale — Lanterns of the Wilds.
// A complete open-world adventure in vanilla canvas: cross a 5200×3800 vale
// on foot, on horseback and by sailboat; follow the road-route to each quest
// objective, light the shrine and the three beacons, and bring the lantern
// festival back to Emberbrook Village. No assets, no network — all painted.
'use strict';
const canvas = document.getElementById('game');
// Accessibility: expose the canvas to assistive tech with a descriptive label.
if (canvas) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Emberfall Vale open-world game canvas'); }
const ctx = canvas.getContext('2d');
// Fixed logical viewport (1280x800); rendering scales to the window, gameplay coords stay stable.
const VW = 1280, VH = 800;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const S = {
 mode: 'title',           // title | play | win
 mapOpen: false, helpOpen: false, paused: false,
 time: 0, timeOfDay: 0.36, playSeconds: 0, boostT: 0,
 cam: { x: LM.village.x, y: LM.village.y, zoom: 0.92, userZoom: 0.92 },
 stage: 0, shardsGot: 0, coins: 0, slimesBeat: 0,
 beaconsLit: [false, false, false], shrineLit: false, festival: false,
 banner: null, toast: null, dialogue: null, fade: 1,
 rain: 0, rainTimer: 150, shake: 0, visited: {}, chestsGot: {}, waystonesLit: {},
 stats: { started: Date.now() },
};
const player = {
 x: LM.village.x, y: LM.village.y + 275, vx: 0, vy: 0, face: 1, moving: false, walkPh: 0,
 hp: 6, maxHp: 6, stamina: 1, swingT: 0, swingCd: 0, hurtT: 0, stepAcc: 0,
 cloak: '#1f7a72', trim: '#ffd166', scarf: '#e4572e', hood: true, hair: '#4a2e1a',
 skin: '#f2c49b', pants: '#4a4238', sword: true, seed: 1.3, name: null,
};
const horse = { x: LM.stable.x + 140, y: LM.stable.y - 80, vx: 0, vy: 0, face: -1, moving: false, walkPh: 0, rider: null, name: 'Biscuit ♞' };
const boat = { x: 3130, y: 2400, vx: 0, vy: 0, tilt: 0, face: 1, moving: false, rider: null };
let mount = null; // null | 'horse' | 'boat'
const skyLanterns = [];
let hoverLm = null;

const SHARD_SPOTS = [
 { x: 2050, y: 1620 }, { x: 1180, y: 1320 }, { x: 2550, y: 1900 },
 { x: 980, y: 1080 }, { x: 3050, y: 1420 },
];
const shards = SHARD_SPOTS.map((s, i) => ({ ...s, got: false, seed: i * 1.7 }));
const BEACONS = [
 { x: LM.windmill.x + 150, y: LM.windmill.y + 90, name: 'Windmill Beacon' },
 { x: LM.castle.x - 40, y: LM.castle.y + 210, name: 'Castle Beacon' },
 { x: LM.observatory.x + 150, y: LM.observatory.y + 90, name: 'Frostpeak Beacon' },
];
const coins = [];
(function scatterCoins() {
 const r = mulberry32(31337);
 for (let i = 0; i < 46; i++) {
  const road = ROADS[Math.floor(r() * ROADS.length)];
  const seg = Math.floor(r() * (road.length - 1)), t = r();
  coins.push({
   x: lerp(road[seg][0], road[seg + 1][0], t) + (r() - 0.5) * 130,
   y: lerp(road[seg][1], road[seg + 1][1], t) + (r() - 0.5) * 130,
   got: false, seed: r() * TAU,
  });
 }
})();

function makeNPC(name, x, y, look, lines, wander) {
 return { name, x, y, homeX: x, homeY: y, face: 1, moving: false, walkPh: 0,
  seed: Math.random() * 9, lines, wander: wander || 0, tx: x, ty: y, wait: Math.random() * 3, ...look };
}
const npcs = [
 makeNPC('Elder Mira', LM.village.x + 70, LM.village.y - 30,
  { cloak: '#7d4a80', trim: '#ffd166', hair: '#e8e4da', bun: true, skin: '#e8b48c' },
  ['Ah, Rowan. The vale has been dark too long — the Lantern Festival is tonight, and our ember shards are scattered to the winds.',
  'Find the five shards, child. Then ride, sail, and light every beacon. Bring the light home.'], 60),
 makeNPC('Bram the Smith', LM.village.x - 210, LM.village.y + 90,
  { cloak: '#6b4a2f', trim: '#c98a3d', hair: '#3a2a1c', beard: '#3a2a1c', skin: '#d99e6a' },
  ['Mind the thorn slimes in the pines. Swing with SPACE or a click — and keep your hearts full.'], 40),
 makeNPC('Pip', LM.village.x + 130, LM.village.y + 150,
  { cloak: '#e8a13c', trim: '#b03a2e', hair: '#2c1c10', skin: '#f2c49b' },
  ['I saw a shard glittering past the windmill road! Race you there!'], 260),
 makeNPC('Rosa the Merchant', LM.village.x - 90, LM.village.y - 150,
  { cloak: '#b03a5e', trim: '#ffd166', hair: '#1c1410', bun: true, skin: '#c98a5e' },
  ['Coins line the old roads, traveller. The map — press M — never lies.'], 50),
 makeNPC('Wren the Fisher', 930, 3180,
  { cloak: '#3f6d8e', trim: '#f5efe2', hair: '#5a3a22', hat: '#e8c96a', skin: '#e8b48c' },
  ['The lake boat answers to whoever needs her. Press E at the dock to sail; E again by a shore to step off.'], 90),
 makeNPC('Keeper Sol', LM.lighthouse.x + 90, LM.lighthouse.y + 40,
  { cloak: '#c0392b', trim: '#f5efe2', hair: '#e8e4da', beard: '#e8e4da', skin: '#d99e6a' },
  ['Five shards, bright as sunrise! Take them to the Shrine of the Lake, Rowan — sail from the south dock.'], 46),
 makeNPC('Lyra the Astronomer', LM.observatory.x - 120, LM.observatory.y + 80,
  { cloak: '#33456e', trim: '#cdb4ff', hair: '#22283a', bun: true, skin: '#f2d4b8' },
  ['When the Frostpeak beacon burns, I shall read the festival in the stars. Mind the snow — and the slimes.'], 60),
 makeNPC('Guard Fen', LM.castle.x - 120, LM.castle.y + 190,
  { cloak: '#4a5568', trim: '#c0392b', hair: '#2c2620', skin: '#e8b48c' },
  ['Castle Emberfall stands ready. Light our beacon and the whole east will see it.'], 70),
 makeNPC('Old Tam', LM.cave.x + 190, LM.cave.y + 120,
  { cloak: '#4e6b3a', trim: '#c9a63e', hair: '#cfc9ba', beard: '#cfc9ba', hat: '#6b7a4a', skin: '#d99e6a' },
  ['Crystals sing in the cave, aye. And thorn slimes nest where the pines grow thick.'], 80),
 makeNPC('Priestess Amara', LM.temple.x - 60, LM.temple.y + 150,
  { cloak: '#e8e0cc', trim: '#e8a13c', hair: '#1c1410', skin: '#a06a42' },
  ['The Sunscar Temple remembers older festivals. May your lanterns never gutter, Rowan.'], 70),
];
const elder = npcs[0], keeper = npcs[5];

const animals = [];
(function spawnAnimals() {
 const r = mulberry32(555);
 const herds = [
  ['deer', 2100, 1750, 5], ['deer', 3300, 900, 4], ['sheep', 1250, 2450, 6],
  ['sheep', 2400, 2350, 5], ['rabbit', 1750, 1650, 5], ['rabbit', 2900, 2900, 4],
  ['fox', 1500, 1250, 2], ['fox', 3950, 2650, 2],
 ];
 for (const [kind, hx, hy, n] of herds) for (let i = 0; i < n; i++) {
  animals.push({ kind, x: hx + (r() - 0.5) * 420, y: hy + (r() - 0.5) * 320,
   homeX: hx, homeY: hy, face: r() < 0.5 ? -1 : 1, moving: false, walkPh: r() * 9,
   seed: r() * 9, tx: 0, ty: 0, wait: r() * 4 });
 }
})();
const slimes = [];
(function spawnSlimes() {
 const r = mulberry32(808);
 const dens = [[1150, 1050], [900, 1400], [4700, 1850], [4300, 2900], [2600, 820], [3400, 1250]];
 for (const [hx, hy] of dens) for (let i = 0; i < 3; i++) {
  const desert = hx > 4000 && hy > 2600;
  slimes.push({
   x: hx + (r() - 0.5) * 460, y: hy + (r() - 0.5) * 360, homeX: hx, homeY: hy,
   hp: 3, maxHp: 3, seed: r() * 9, vx: 0, vy: 0, hurtT: 0, touchCd: 0,
   color: desert ? '#d97b36' : '#3f9e57', color2: desert ? '#f2b06a' : '#7fd68a',
  });
 }
})();
const particles = [], floaters = [], clouds = [], birds = [];
(function spawnSky() {
 const r = mulberry32(2024);
 for (let i = 0; i < 26; i++) clouds.push({ x: r() * WORLD_W, y: r() * WORLD_H, s: 0.7 + r() * 1.5, v: 9 + r() * 14 });
 for (let i = 0; i < 5; i++) birds.push({ x: r() * WORLD_W, y: 600 + r() * 2200, v: 55 + r() * 40, ph: r() * TAU, n: 5 + Math.floor(r() * 5) });
})();

// Structure colliders (landmarks you cannot walk through).
const structColliders = [
 { x: LM.windmill.x, y: LM.windmill.y + 20, r: 52 }, { x: LM.lighthouse.x, y: LM.lighthouse.y + 10, r: 50 },
 { x: LM.castle.x, y: LM.castle.y, r: 205 }, { x: LM.observatory.x, y: LM.observatory.y + 10, r: 92 },
 { x: LM.temple.x, y: LM.temple.y, r: 150 }, { x: LM.cave.x, y: LM.cave.y, r: 140 },
 { x: LM.stable.x, y: LM.stable.y, r: 105 }, { x: LM.village.x, y: LM.village.y + 40, r: 46 },
 { x: LM.shrine.x, y: LM.shrine.y + 30, r: 60 },
 ...BEACONS.map(b => ({ x: b.x, y: b.y, r: 30 })),
];

// ---- Road-graph route finding (the dotted guide line follows real roads) ---
const graphNodes = [], graphEdges = [];
(function buildGraph() {
 const key = (x, y) => Math.round(x) + ',' + Math.round(y);
 const index = new Map();
 const nodeFor = (x, y) => {
  const k = key(x, y);
  if (!index.has(k)) { index.set(k, graphNodes.length); graphNodes.push({ x, y }); graphEdges.push([]); }
  return index.get(k);
 };
 const link = (a, b, w) => {
  const d = w || dist(graphNodes[a].x, graphNodes[a].y, graphNodes[b].x, graphNodes[b].y);
  graphEdges[a].push({ to: b, d }); graphEdges[b].push({ to: a, d });
 };
 for (const road of ROADS) for (let i = 0; i < road.length - 1; i++)
  link(nodeFor(road[i][0], road[i][1]), nodeFor(road[i + 1][0], road[i + 1][1]));
 const shrineN = nodeFor(LM.shrine.x, LM.shrine.y + 120);
 for (const d of DOCKS) link(nodeFor(d.x, d.y), shrineN, 700);
 link(nodeFor(DOCKS[0].x, DOCKS[0].y), nodeFor(3775, 1308), 80);
 link(nodeFor(DOCKS[1].x, DOCKS[1].y), nodeFor(3048, 2486), 80);
 link(nodeFor(DOCKS[0].x, DOCKS[0].y), nodeFor(DOCKS[1].x, DOCKS[1].y), 650);
 link(nodeFor(LM.lighthouse.x, LM.lighthouse.y), nodeFor(640, 3320));
 link(nodeFor(LM.castle.x, LM.castle.y + 200), nodeFor(4300, 1080));
 link(nodeFor(LM.temple.x, LM.temple.y + 130), nodeFor(4250, 3200));
 link(nodeFor(LM.cave.x, LM.cave.y + 130), nodeFor(980, 930));
 link(nodeFor(LM.observatory.x, LM.observatory.y + 90), nodeFor(2680, 760));
})();
let routeCache = { key: '', path: null };
function routeTo(tx, ty) {
 const cacheKey = [Math.round(player.x / 90), Math.round(player.y / 90), Math.round(tx), Math.round(ty), mount].join(':');
 if (routeCache.key === cacheKey) return routeCache.path;
 const path = computeRoute(tx, ty);
 routeCache = { key: cacheKey, path };
 return path;
}
function computeRoute(tx, ty) {
 const nearest = (x, y) => {
  let best = 0, bd = 1e18;
  graphNodes.forEach((n, i) => { const d = dist2(x, y, n.x, n.y); if (d < bd) { bd = d; best = i; } });
  return best;
 };
 const start = nearest(player.x, player.y), goal = nearest(tx, ty);
 const distArr = new Array(graphNodes.length).fill(Infinity);
 const prev = new Array(graphNodes.length).fill(-1);
 const done = new Array(graphNodes.length).fill(false);
 distArr[start] = 0;
 for (;;) {
  let u = -1, bd = Infinity;
  for (let i = 0; i < distArr.length; i++) if (!done[i] && distArr[i] < bd) { bd = distArr[i]; u = i; }
  if (u < 0 || u === goal) break;
  done[u] = true;
  for (const e of graphEdges[u]) if (distArr[u] + e.d < distArr[e.to]) {
   distArr[e.to] = distArr[u] + e.d; prev[e.to] = u;
  }
 }
 const path = [];
 let cur = goal;
 while (cur >= 0) { path.unshift(graphNodes[cur]); if (cur === start) break; cur = prev[cur]; }
 return [{ x: player.x, y: player.y }, ...path, { x: tx, y: ty }];
}

// ---- Quest definitions -------------------------------------------------------
function objective() {
 switch (S.stage) {
  case 0: return { title: 'The Darkening Vale', desc: 'Speak with Elder Mira in Emberbrook Village.', x: elder.x, y: elder.y, mark: '!' };
  case 1: {
   const left = shards.filter(s => !s.got);
   const near = left.sort((a, b) => dist2(player.x, player.y, a.x, a.y) - dist2(player.x, player.y, b.x, b.y))[0];
   return { title: 'Five Ember Shards', desc: `Gather the scattered ember shards.  (${S.shardsGot} / 5)`, x: near.x, y: near.y, mark: '◆' };
  }
  case 2:
   if (mount !== 'horse') return { title: 'Saddle Biscuit', desc: 'Mount Biscuit the horse at the stable (E), then ride north.', x: horse.x, y: horse.y, mark: '♞' };
   return { title: 'Ride to Windmill Hill', desc: 'Gallop the north road to Windmill Hill. Shift to spur!', x: LM.windmill.x, y: LM.windmill.y + 120, mark: '✦' };
  case 3: return { title: 'The Keeper of Light', desc: 'Carry the shards south-west to Keeper Sol at the Great Lighthouse.', x: keeper.x, y: keeper.y, mark: '!' };
  case 4:
   if (mount !== 'boat') return { title: 'Sail the Mirror Lake', desc: 'Board the sailboat at a dock (E) and cross to the Shrine of the Lake.', x: boat.x, y: boat.y, mark: '⛵' };
   return { title: 'The Shrine of the Lake', desc: 'Sail to the island shrine and light its altar flame (E).', x: LM.shrine.x, y: LM.shrine.y + 90, mark: '⛩' };
  case 5: {
   const left = BEACONS.map((b, i) => ({ ...b, i })).filter(b => !S.beaconsLit[b.i]);
   const near = left.sort((a, b) => dist2(player.x, player.y, a.x, a.y) - dist2(player.x, player.y, b.x, b.y))[0];
   const lit = S.beaconsLit.filter(Boolean).length;
   return { title: 'Three Beacons', desc: `Light the beacons of Windmill, Castle and Frostpeak.  (${lit} / 3)`, x: near.x, y: near.y, mark: '✧' };
  }
  case 6: return { title: 'Bring the Light Home', desc: 'Return to Elder Mira — the Lantern Festival awaits!', x: elder.x, y: elder.y, mark: '!' };
  default: return { title: 'Lanterns of the Wilds', desc: 'The vale glows again. Explore freely — every road is yours.', x: LM.village.x, y: LM.village.y, mark: '✦' };
 }
}
function showBanner(title, sub) { S.banner = { title, sub: sub || '', t: 0, dur: 3.6 }; }
function showToast(text) { S.toast = { text, t: 0, dur: 3.4 }; }
function burst(x, y, color, n, speed, life, size) {
 for (let i = 0; i < n; i++) {
  const a = Math.random() * TAU, v = (0.3 + Math.random() * 0.7) * (speed || 120);
  particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0,
   life: (life || 0.9) * (0.6 + Math.random() * 0.7), color, size: (size || 4) * (0.6 + Math.random()) });
 }
}
function floater(x, y, text, color) { floaters.push({ x, y, text, color: color || '#ffe9c4', t: 0 }); }
function advanceStage(next, bannerTitle, bannerSub) {
 S.stage = next;
 AudioSys.quest();
 if (bannerTitle) showBanner(bannerTitle, bannerSub);
 saveGame();
}
function saveGame() {
 if (SHOT) return;
 try {
  localStorage.setItem('emberfall-vale', JSON.stringify({
   stage: S.stage, shardsGot: S.shardsGot, coins: S.coins, beaconsLit: S.beaconsLit,
   shrineLit: S.shrineLit, gotShards: shards.map(s => s.got), x: player.x, y: player.y,
   chestsGot: S.chestsGot, waystonesLit: S.waystonesLit, visited: S.visited,
   slimesBeat: S.slimesBeat, playSeconds: S.playSeconds,
   hx: horse.x, hy: horse.y, bx: boat.x, by: boat.y,
  }));
 } catch (e) { /* private mode */ }
}
function loadGame() {
 try {
  const raw = localStorage.getItem('emberfall-vale');
  if (!raw) return false;
  const d = JSON.parse(raw);
  S.stage = d.stage; S.shardsGot = d.shardsGot; S.coins = d.coins;
  S.beaconsLit = d.beaconsLit; S.shrineLit = d.shrineLit;
  shards.forEach((s, i) => s.got = !!d.gotShards[i]);
  player.x = d.x; player.y = d.y;
  if (d.chestsGot) S.chestsGot = d.chestsGot;
  if (d.waystonesLit) S.waystonesLit = d.waystonesLit;
  if (d.visited) S.visited = d.visited;
  if (d.slimesBeat) S.slimesBeat = d.slimesBeat;
  if (d.playSeconds) S.playSeconds = d.playSeconds;
  if (d.hx != null && !isWater(d.hx, d.hy)) { horse.x = d.hx; horse.y = d.hy; }
  if (d.bx != null && isWater(d.bx, d.by)) { boat.x = d.bx; boat.y = d.by; }
  if (S.stage >= 7) S.festival = true;
  return true;
 } catch (e) { return false; }
}
const hasSave = !SHOT && (() => { try { return !!localStorage.getItem('emberfall-vale'); } catch (e) { return false; } })();

// ---- Input -------------------------------------------------------------------
const keys = {};
let mouse = { x: VW / 2, y: VH / 2, down: false };
addEventListener('keydown', e => {
 const k = e.key.toLowerCase();
 if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
 if (e.repeat) return;
 keys[k] = true;
 AudioSys.unlock();
 if (S.mode === 'title') { if (k === 'enter' || k === ' ') startGame(false); if (k === 'c' && hasSave) startGame(true); return; }
 if (S.mode === 'win') { if (k === 'enter' || k === 'e') { S.mode = 'play'; } return; }
 if (S.dialogue) { if (k === 'e' || k === ' ' || k === 'enter') advanceDialogue(); return; }
 if (k === 'm' || k === 'tab') { S.mapOpen = !S.mapOpen; AudioSys.pop(); }
 else if (k === 'escape') { S.mapOpen = false; S.helpOpen = false; }
 else if (k === 'h') S.helpOpen = !S.helpOpen;
 else if (k === 'p') S.paused = !S.paused;
 else if (k === 'b' && !S.mapOpen && !S.helpOpen) whistleHorse();
 else if (k === 'e' || k === 'f') interact();
 else if (k === ' ') swing();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) {
 const r = canvas.getBoundingClientRect();
 return { x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height };
}
canvas.addEventListener('mousemove', e => {
 const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
 hoverLm = null;
 if (S.mapOpen) {
  for (const l of LANDMARKS) {
   const mx = 34 + l.x / WORLD_W * 972, my = 45 + l.y / WORLD_H * 710;
   if (S.visited[l.id] && dist(p.x, p.y, mx, my) < 26) { hoverLm = l; break; }
  }
 }
});
canvas.addEventListener('mousedown', e => {
 AudioSys.unlock();
 const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; mouse.down = true;
 if (S.mode === 'title') {
  if (p.x > VW / 2 - 130 && p.x < VW / 2 + 130 && p.y > 520 && p.y < 578) startGame(false);
  else if (hasSave && p.x > VW / 2 - 130 && p.x < VW / 2 + 130 && p.y > 590 && p.y < 640) startGame(true);
  return;
 }
 if (S.mode === 'win') { S.mode = 'play'; return; }
 if (S.dialogue) { advanceDialogue(); return; }
 if (S.mapOpen) {
  for (const l of LANDMARKS) {
   const mx = 34 + l.x / WORLD_W * 972, my = 45 + l.y / WORLD_H * 710;
   if (S.visited[l.id] && dist(p.x, p.y, mx, my) < 28) { fastTravel(l); return; }
  }
  S.mapOpen = false; return;
 }
 swing();
});
addEventListener('mouseup', () => mouse.down = false);
canvas.addEventListener('wheel', e => {
 e.preventDefault();
 S.cam.userZoom = clamp(S.cam.userZoom * (e.deltaY < 0 ? 1.09 : 0.92), 0.66, 1.4);
 S.cam.zoom = S.cam.userZoom;
}, { passive: false });
function fitCanvas() {
 const s = Math.min(innerWidth / VW, innerHeight / VH);
 canvas.style.width = Math.floor(VW * s) + 'px';
 canvas.style.height = Math.floor(VH * s) + 'px';
}
addEventListener('resize', fitCanvas); fitCanvas();

function startGame(continueSave) {
 if (continueSave) loadGame();
 S.mode = 'play';
 showBanner('Emberfall Vale', objective().title);
 AudioSys.quest();
}

// ---- Dialogue & interaction ----------------------------------------------------
function talk(npc, lines, onDone) {
 S.dialogue = { npc, lines: lines || npc.lines, idx: 0, chars: 0, onDone };
 AudioSys.pop();
}
function advanceDialogue() {
 const d = S.dialogue;
 if (!d) return;
 const line = d.lines[d.idx];
 if (d.chars < line.length) { d.chars = line.length; return; }
 d.idx++; d.chars = 0;
 if (d.idx >= d.lines.length) {
  S.dialogue = null;
  if (d.onDone) d.onDone();
 } else AudioSys.pop();
}
function nearestInteract() {
 const px = player.x, py = player.y;
 const cands = [];
 if (mount === 'horse') cands.push({ d: 0, label: 'Dismount Biscuit', act: dismount });
 else if (mount === 'boat') cands.push({ d: 0, label: 'Step ashore', act: disembark, needsShore: true });
 else {
  if (dist(px, py, horse.x, horse.y) < 105) cands.push({ d: dist(px, py, horse.x, horse.y), label: 'Mount Biscuit ♞', act: mountHorse });
  if (dist(px, py, boat.x, boat.y) < 130) cands.push({ d: dist(px, py, boat.x, boat.y), label: 'Board the sailboat ⛵', act: boardBoat });
  for (const npc of npcs) {
   const d = dist(px, py, npc.x, npc.y);
   if (d < 95) cands.push({ d, label: 'Talk to ' + npc.name, act: () => talkTo(npc) });
  }
  if (S.stage === 4 && !S.shrineLit && dist(px, py, LM.shrine.x, LM.shrine.y + 60) < 130)
   cands.push({ d: 10, label: 'Light the shrine flame ✧', act: lightShrine });
  BEACONS.forEach((b, i) => {
   if (!S.beaconsLit[i] && dist(px, py, b.x, b.y) < 115) {
    if (S.stage >= 5) cands.push({ d: 10, label: 'Light the ' + b.name + ' ✧', act: () => lightBeacon(i) });
    else cands.push({ d: 20, label: 'Inspect ' + b.name, act: () => showToast('The brazier awaits the Shrine of the Lake’s blessing') });
   }
  });
  for (const ch of CHESTS) {
   const d = dist(px, py, ch.x, ch.y);
   if (!S.chestsGot[ch.id] && d < 92) cands.push({ d, label: 'Open chest (' + ch.name + ')', act: () => openChest(ch) });
  }
  for (const ws of WAYSTONES) {
   const d = dist(px, py, ws.x, ws.y);
   if (!S.waystonesLit[ws.id] && d < 95) cands.push({ d, label: 'Read ' + ws.name, act: () => activateWaystone(ws) });
  }
 }
 cands.sort((a, b) => a.d - b.d);
 return cands[0] || null;
}
function openChest(ch) {
 if (S.chestsGot[ch.id]) return;
 S.chestsGot[ch.id] = true; S.coins += 25;
 if (player.hp < player.maxHp) player.hp++;
 burst(ch.x, ch.y - 18, '#ffd166', 32, 160, 1.1, 4.6);
 AudioSys.chest();
 const n = Object.keys(S.chestsGot).length;
 floater(ch.x, ch.y - 54, '+25 coins  +1 ♥', '#ffd166');
 showToast('Treasure Found: ' + ch.name + '  (' + n + '/' + CHESTS.length + ')');
 saveGame();
}
function activateWaystone(ws) {
 if (S.waystonesLit[ws.id]) return;
 S.waystonesLit[ws.id] = true; S.coins += 15; player.stamina = 1; S.boostT = 8;
 burst(ws.x, ws.y - 36, '#7fe7ff', 28, 140, 1.2, 4.2);
 AudioSys.waystone();
 const n = Object.keys(S.waystonesLit).length;
 floater(ws.x, ws.y - 76, 'Ancient Waystone ' + n + '/' + WAYSTONES.length, '#8ceaff');
 showBanner(ws.name, ws.lore);
 saveGame();
}
function whistleHorse() {
 if (mount) { showToast('You are already riding'); return; }
 for (let r = 64; r <= 180; r += 28) {
  for (let i = 0; i < 16; i++) {
   const a = i / 16 * TAU, x = player.x + Math.cos(a) * r, y = player.y + Math.sin(a) * r;
   if (!isWater(x, y) && !blockedAt(x, y, 26)) {
    horse.x = x; horse.y = y; horse.vx = 0; horse.vy = 0; horse.face = player.x < x ? -1 : 1;
    burst(x, y - 24, '#ffd166', 16, 80, 0.7, 3.6);
    AudioSys.whistle(); setTimeout(() => AudioSys.neigh(), 180);
    showToast('Biscuit trots to your side!');
    return;
   }
  }
 }
 showToast('No clear ground nearby for Biscuit');
}
function fastTravel(lm) {
 const destX = lm.x, destY = lm.id === 'castle' ? lm.y + 205 : lm.id === 'shrine' ? lm.y + 110 : lm.y + 135;
 let tx = destX, ty = destY;
 if (isWater(tx, ty) || blockedAt(tx, ty, 16)) {
  for (let r = 40; r <= 240; r += 24) {
   let found = false;
   for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, cx = lm.x + Math.cos(a) * r, cy = lm.y + Math.sin(a) * r;
    if (!isWater(cx, cy) && !blockedAt(cx, cy, 16)) { tx = cx; ty = cy; found = true; break; }
   }
   if (found) break;
  }
 }
 if (mount === 'boat') { mount = null; boat.rider = null; }
 player.x = tx; player.y = ty; player.vx = 0; player.vy = 0;
 if (mount === 'horse') { horse.x = tx; horse.y = ty; horse.vx = 0; horse.vy = 0; }
 S.cam.x = tx; S.cam.y = ty; S.mapOpen = false;
 AudioSys.travel();
 burst(tx, ty - 24, '#ffe29a', 26, 130, 0.9, 4.2);
 showBanner(lm.name, 'Fast travelled');
 saveGame();
}
function interact() {
 const it = nearestInteract();
 if (it) it.act();
}
function talkTo(npc) {
 if (npc === elder && S.stage === 0) {
  talk(npc, npc.lines, () => advanceStage(S.shardsGot >= 5 ? 2 : 1,
   S.shardsGot >= 5 ? 'All Five Shards!' : 'Five Ember Shards',
   S.shardsGot >= 5 ? 'Saddle Biscuit at the stable, south-east of the village' : 'Follow the dotted route — press M for the map'));
 } else if (npc === elder && S.stage === 6) {
  talk(npc, ['You did it, Rowan. Shrine, beacons, every road between — the whole vale is glowing.',
   'Look up, child. The lanterns remember your name tonight.'],
   () => { S.festival = true; S.stage = 7; S.timeOfDay = 0.96; spawnFestivalBurst(); saveGame(); setTimeout(() => { S.mode = 'win'; }, 2600); AudioSys.beacon(); });
 } else if (npc === keeper && S.stage === 3) {
  talk(npc, npc.lines, () => advanceStage(4, 'Sail the Mirror Lake', 'The boat waits at the south dock'));
 } else if (npc === elder && S.stage >= 7) {
  talk(npc, ['The festival suits you, Rowan. The vale is yours to wander.']);
 } else talk(npc);
}
function mountHorse() {
 mount = 'horse'; horse.rider = player; AudioSys.neigh();
 showToast('Biscuit is yours — Shift to gallop, E to dismount');
 burst(horse.x, horse.y - 30, '#ffd166', 14, 90, 0.7, 3.6);
}
function dismount() {
 for (let r = 52; r <= 156; r += 26) {
  for (let i = 0; i < 16; i++) {
   const a = (i / 16 * TAU) + (horse.face < 0 ? Math.PI : 0);
   const x = horse.x + Math.cos(a) * r, y = horse.y + Math.sin(a) * r;
   if (!isWater(x, y) && !blockedAt(x, y, 15)) {
    mount = null; horse.rider = null; horse.vx = 0; horse.vy = 0;
    player.x = x; player.y = y; player.vx = 0; player.vy = 0;
    AudioSys.pop(); return;
   }
  }
 }
 showToast('No clear space to dismount here');
}
function boardBoat() {
 mount = 'boat'; boat.rider = player;
 player.x = boat.x; player.y = boat.y;
 AudioSys.splash();
 showToast('Sailing! WASD to steer, E by a shore to step off');
}
function disembark() {
 // Find the nearest dry land in a ring around the boat.
 for (let r = 60; r <= 260; r += 26) {
  for (let i = 0; i < 16; i++) {
   const a = i / 16 * TAU, x = boat.x + Math.cos(a) * r, y = boat.y + Math.sin(a) * r;
   if (!isWater(x, y)) {
    mount = null; boat.rider = null;
    player.x = x; player.y = y;
    AudioSys.splash();
    return;
   }
  }
 }
 showToast('No shore in reach — sail closer to land');
}
function lightShrine() {
 S.shrineLit = true;
 burst(LM.shrine.x, LM.shrine.y, '#ffb347', 70, 190, 1.6, 5);
 burst(LM.shrine.x, LM.shrine.y - 40, '#ffe29a', 40, 130, 2, 4);
 AudioSys.beacon();
 advanceStage(5, 'The Shrine Burns Bright', 'Now light the three beacons of the vale');
}
function lightBeacon(i) {
 S.beaconsLit[i] = true;
 const b = BEACONS[i];
 burst(b.x, b.y - 60, '#ffb347', 80, 220, 1.8, 5.4);
 AudioSys.beacon(); S.shake = 0.35;
 const lit = S.beaconsLit.filter(Boolean).length;
 if (lit >= 3) advanceStage(6, 'All Beacons Lit ✦', 'Return to Emberbrook — the festival awaits');
 else showBanner(b.name + ' Lit', lit + ' of 3 beacons burning');
 saveGame();
}
function swing() {
 if (S.mode !== 'play' || mount || player.swingCd > 0) return;
 player.swingT = 0.28; player.swingCd = 0.42;
 AudioSys.swing();
 const aim = Math.atan2(mouseWorld().y - player.y, mouseWorld().x - player.x);
 player.face = Math.cos(aim) < 0 ? -1 : 1;
 for (const s of slimes) {
  if (s.hp <= 0) continue;
  const d = dist(player.x, player.y, s.x, s.y);
  const ang = Math.abs(((Math.atan2(s.y - player.y, s.x - player.x) - aim + Math.PI * 3) % TAU) - Math.PI);
  if (d < 118 && ang < 1.25) {
   s.hp--; s.hurtT = 0.25;
   s.vx += Math.cos(aim) * 340; s.vy += Math.sin(aim) * 340;
   burst(s.x, s.y - 22, s.color2, 16, 150, 0.7, 4.4);
   AudioSys.hit();
   if (s.hp <= 0) {
    S.slimesBeat++;
    burst(s.x, s.y - 20, '#ffb347', 34, 190, 1.1, 5);
    floater(s.x, s.y - 64, '+12 coins', '#ffd166');
    S.coins += 12;
    if (player.hp < player.maxHp && Math.random() < 0.55) { player.hp++; floater(player.x, player.y - 96, '+1 ♥', '#ff8fab'); }
    s.respawn = 45;
   }
  }
 }
}
function mouseWorld() {
 return {
  x: S.cam.x + (mouse.x - VW / 2) / S.cam.zoom,
  y: S.cam.y + (mouse.y - VH / 2) / S.cam.zoom,
 };
}

// ---- Movement & collision -------------------------------------------------------
function blockedAt(x, y, pr) {
 if (x < 46 || y < 46 || x > WORLD_W - 46 || y > WORLD_H - 46) return true;
 for (const col of colliders) if (dist2(x, y, col.x, col.y) < (col.r + pr) * (col.r + pr)) return true;
 for (const col of structColliders) if (dist2(x, y, col.x, col.y) < (col.r + pr) * (col.r + pr)) return true;
 return false;
}
function blocked(x, y) {
 if (x < 46 || y < 46 || x > WORLD_W - 46 || y > WORLD_H - 46) return true;
 const water = isWater(x, y);
 if (mount === 'boat') {
  if (water) return false;
  for (const d of DOCKS) if (dist(x, y, d.x, d.y) < 130) return false;
  return true; // no sailing onto land
 }
 if (water) {
  for (const br of BRIDGES) if (dist(x, y, br.x, br.y) < br.r) return false;
  for (const d of DOCKS) if (dist(x, y, d.x, d.y) < 105) return false;
  if (dist(x, y, boat.x, boat.y) < 92) return false;
  return true;
 }
 return blockedAt(x, y, mount === 'horse' ? 26 : 15);
}
function moveEntity(e, dx, dy) {
 if (!blocked(e.x + dx, e.y)) e.x += dx;
 if (!blocked(e.x, e.y + dy)) e.y += dy;
}

// ---- Update ---------------------------------------------------------------------
function nightFactor() {
 const t = S.timeOfDay;
 const sun = Math.sin((t - 0.25) / 0.5 * Math.PI); // >0 in daytime
 return clamp(0.5 - sun * 0.85, 0, 1);
}
function update(dt) {
 S.time += dt;
 if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.dur) S.banner = null; }
 if (S.toast) { S.toast.t += dt; if (S.toast.t > S.toast.dur) S.toast = null; }
 S.shake = Math.max(0, S.shake - dt);
 for (const p of particles) {
  p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.noGrav) p.vy += 130 * dt; p.vx *= 0.985;
 }
 for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > particles[i].life) particles.splice(i, 1);
 for (const f of floaters) { f.t += dt; f.y -= 42 * dt; }
 for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t > 1.5) floaters.splice(i, 1);
 for (const cl of clouds) { cl.x += cl.v * dt; if (cl.x > WORLD_W + 400) cl.x = -400; }
 for (const b of birds) { b.x += b.v * dt; b.y += Math.sin(S.time + b.ph) * 12 * dt; if (b.x > WORLD_W + 200) { b.x = -200; b.y = 500 + Math.random() * 2400; } }

 if (S.mode === 'title') {
  S.cam.x = LM.village.x + Math.sin(S.time * 0.07) * 420;
  S.cam.y = LM.village.y + 60 + Math.cos(S.time * 0.05) * 200;
  S.cam.zoom = 0.8;
  S.timeOfDay = 0.695;
  updateAmbient(dt);
  return;
 }
 if (S.paused || S.mapOpen || S.helpOpen) return;
 S.playSeconds += dt;
 S.boostT = Math.max(0, S.boostT - dt);
 if (!SHOT) S.timeOfDay = (S.timeOfDay + dt / 720) % 1;
 if (S.dialogue) S.dialogue.chars = Math.min(S.dialogue.lines[S.dialogue.idx].length, S.dialogue.chars + dt * 85);

 S.rainTimer -= dt;
 if (S.rainTimer <= 0) { S.rain = S.rain > 0 ? 0 : 26 + Math.random() * 20; S.rainTimer = S.rain > 0 ? S.rain : 130 + Math.random() * 160; }
 if (S.rain > 0) S.rain -= dt;

 // --- Smooth momentum physics for foot, horse, and sailboat
 let ix = 0, iy = 0;
 if (!S.dialogue) {
  if (keys['a'] || keys['arrowleft']) ix -= 1;
  if (keys['d'] || keys['arrowright']) ix += 1;
  if (keys['w'] || keys['arrowup']) iy -= 1;
  if (keys['s'] || keys['arrowdown']) iy += 1;
 }
 const mag = Math.hypot(ix, iy) || 1;
 ix /= mag; iy /= mag;
 const sprinting = (keys['shift']) && player.stamina > 0.02;
 const boost = S.boostT > 0 ? 1.24 : 1;
 let speed = 238 * boost;
 if (mount === 'horse') speed = (sprinting ? 545 : 405) * boost;
 else if (mount === 'boat') speed = (sprinting ? 470 : 360) * boost;
 else if (sprinting) speed = 348 * boost;
 const hasInput = !!(ix || iy);
 if (sprinting && hasInput) player.stamina = Math.max(0, player.stamina - dt * (mount ? 0.16 : 0.3));
 else player.stamina = Math.min(1, player.stamina + dt * 0.22);
 const ent = mount === 'horse' ? horse : mount === 'boat' ? boat : player;
 const accel = mount === 'boat' ? 3.8 : mount === 'horse' ? 7.5 : 16;
 const drag = mount === 'boat' ? 2.4 : mount === 'horse' ? 6.0 : 14;
 if (hasInput) {
  ent.vx = lerp(ent.vx, ix * speed, 1 - Math.exp(-accel * dt));
  ent.vy = lerp(ent.vy, iy * speed, 1 - Math.exp(-accel * dt));
 } else {
  ent.vx *= Math.exp(-drag * dt);
  ent.vy *= Math.exp(-drag * dt);
  if (Math.hypot(ent.vx, ent.vy) < 4) { ent.vx = 0; ent.vy = 0; }
 }
 const curSpd = Math.hypot(ent.vx, ent.vy);
 const moving = curSpd > 14;
 player.moving = moving && !mount;
 if (moving) {
  if (Math.abs(ent.vx) > 8) ent.face = ent.vx < 0 ? -1 : 1;
  const ox = ent.x, oy = ent.y;
  moveEntity(ent, ent.vx * dt, ent.vy * dt);
  const actuallyMoved = ent.x !== ox || ent.y !== oy;
  if (mount === 'horse') {
   horse.moving = actuallyMoved;
   horse.walkPh += dt * (curSpd / 42);
   player.x = horse.x; player.y = horse.y - 6; player.face = horse.face;
   if (actuallyMoved && Math.random() < dt * (sprinting ? 22 : 12))
    particles.push({ x: horse.x - horse.face * 34, y: horse.y + 4, vx: -ent.vx * 0.14, vy: -24, t: 0, life: 0.55, color: 'rgba(214,190,150,0.8)', size: 5 });
  } else if (mount === 'boat') {
   boat.moving = actuallyMoved;
   boat.tilt = lerp(boat.tilt, clamp(ent.vy / 460 * 0.08 + (ix * 0.05), -0.1, 0.1), 1 - Math.exp(-6 * dt));
   player.x = boat.x; player.y = boat.y; player.face = boat.face;
   if (actuallyMoved && Math.random() < dt * 20) {
    const sp = Math.hypot(ent.vx, ent.vy) || 1, nx = -ent.vy / sp, ny = ent.vx / sp;
    for (const side of [-1, 1]) {
     particles.push({ x: boat.x - ent.vx / sp * 48 + nx * side * 16, y: boat.y + 12 + ny * side * 8,
      vx: nx * side * 22, vy: 8 + ny * side * 14, t: 0, life: 0.9, color: 'rgba(225,248,255,0.78)', size: 3.8, noGrav: true });
    }
   }
  } else {
   player.walkPh += dt * (curSpd / 28);
   player.stepAcc += curSpd * dt;
   if (player.stepAcc > 92) { player.stepAcc = 0; AudioSys.step(); }
  }
 } else {
  horse.moving = false; boat.moving = false;
  boat.tilt = lerp(boat.tilt, 0, 1 - Math.exp(-5 * dt));
 }
 player.swingT = Math.max(0, player.swingT - dt);
 player.swingCd = Math.max(0, player.swingCd - dt);
 player.hurtT = Math.max(0, player.hurtT - dt);

 // Camera follows velocity + gentle mouse lookahead + speed-responsive zoom ease.
 const spdRatio = clamp(curSpd / 520, 0, 1);
 if (!SHOT) S.cam.zoom = lerp(S.cam.zoom, clamp(S.cam.userZoom - spdRatio * 0.08, 0.62, 1.4), 1 - Math.exp(-3.5 * dt));
 const mw = mouseWorld();
 const lookX = clamp((mw.x - player.x) * 0.1 + ent.vx * 0.18, -150, 150);
 const lookY = clamp((mw.y - player.y) * 0.1 + ent.vy * 0.18, -100, 100);
 const tx = clamp(player.x + lookX, VW / S.cam.zoom / 2 - 120, WORLD_W - VW / S.cam.zoom / 2 + 120);
 const ty = clamp(player.y + lookY, VH / S.cam.zoom / 2 - 120, WORLD_H - VH / S.cam.zoom / 2 + 120);
 S.cam.x = lerp(S.cam.x, tx, 1 - Math.pow(0.0018, dt));
 S.cam.y = lerp(S.cam.y, ty, 1 - Math.pow(0.0018, dt));

 // --- Pickups (shards collectible immediately in Stage 0 or Stage 1!)
 if (S.stage <= 1) for (const s of shards) {
  if (!s.got && dist(player.x, player.y, s.x, s.y) < 62) {
   s.got = true; S.shardsGot++;
   burst(s.x, s.y - 30, '#ffb347', 36, 170, 1.1, 5);
   floater(s.x, s.y - 84, `Ember Shard ${S.shardsGot} / 5`, '#ffd166');
   AudioSys.pickup();
   if (S.shardsGot >= 5 && S.stage === 1) advanceStage(2, 'All Five Shards!', 'Saddle Biscuit at the stable, south-east of the village');
   else if (S.stage === 0) showToast(`Ember Shard found early! (${S.shardsGot}/5) — visit Elder Mira`);
   saveGame();
  }
 }
 for (const cn of coins) {
  if (!cn.got && dist(player.x, player.y, cn.x, cn.y) < 46) {
   cn.got = true; S.coins += 3; AudioSys.coin();
   burst(cn.x, cn.y - 12, '#ffd166', 10, 90, 0.6, 3.4);
  }
 }
 // Stage 2 arrival at the windmill on horseback.
 if (S.stage === 2 && mount === 'horse' && dist(player.x, player.y, LM.windmill.x, LM.windmill.y + 130) < 210)
  advanceStage(3, 'Windmill Hill', 'Now carry the shards to the Great Lighthouse, far south-west');

 // --- NPC wander
 for (const npc of npcs) {
  if (S.dialogue && S.dialogue.npc === npc) { npc.moving = false; continue; }
  npc.wait -= dt;
  if (npc.wait <= 0) {
   npc.wait = 2 + Math.random() * 4;
   npc.tx = npc.homeX + (Math.random() - 0.5) * 2 * npc.wander;
   npc.ty = npc.homeY + (Math.random() - 0.5) * 2 * npc.wander;
  }
  const d = dist(npc.x, npc.y, npc.tx, npc.ty);
  if (d > 8 && !isWater(npc.tx, npc.ty)) {
   const sp = npc.name === 'Pip' ? 150 : 62;
   npc.x += (npc.tx - npc.x) / d * sp * dt;
   npc.y += (npc.ty - npc.y) / d * sp * dt;
   npc.face = npc.tx < npc.x ? -1 : 1;
   npc.moving = true; npc.walkPh += dt * 9;
  } else npc.moving = false;
 }
 // --- Animals: graze, wander, flee the player a little.
 for (const a of animals) {
  a.wait -= dt;
  if (a.wait <= 0) {
   a.wait = 2.5 + Math.random() * 5;
   a.tx = a.homeX + (Math.random() - 0.5) * 620;
   a.ty = a.homeY + (Math.random() - 0.5) * 460;
  }
  const pd = dist(a.x, a.y, player.x, player.y);
  let vx = 0, vy = 0;
  if (pd < 150 && a.kind !== 'sheep') { vx = (a.x - player.x) / pd; vy = (a.y - player.y) / pd; }
  else if (dist(a.x, a.y, a.tx, a.ty) > 10) {
   const d = dist(a.x, a.y, a.tx, a.ty);
   vx = (a.tx - a.x) / d * 0.42; vy = (a.ty - a.y) / d * 0.42;
  }
  const sp = a.kind === 'rabbit' ? 190 : a.kind === 'fox' ? 165 : 120;
  const nx = a.x + vx * sp * dt, ny = a.y + vy * sp * dt;
  if (!isWater(nx, ny)) { a.x = nx; a.y = ny; }
  a.moving = !!(vx || vy);
  if (vx) a.face = vx < 0 ? -1 : 1;
  if (a.moving) a.walkPh += dt * 11;
 }
 // --- Slimes: hop toward the player, knockback, respawn.
 for (const s of slimes) {
  if (s.hp <= 0) {
   s.respawn -= dt;
   if (s.respawn <= 0) { s.hp = s.maxHp; s.x = s.homeX; s.y = s.homeY; }
   continue;
  }
  s.hurtT = Math.max(0, s.hurtT - dt);
  s.touchCd = Math.max(0, s.touchCd - dt);
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.vx *= Math.pow(0.001, dt); s.vy *= Math.pow(0.001, dt);
  const pd = dist(s.x, s.y, player.x, player.y);
  if (pd < 340 && pd > 44 && !mount) {
   const hop = 0.55 + 0.45 * Math.sin(S.time * 5 + s.seed * 7);
   s.x += (player.x - s.x) / pd * 96 * hop * dt;
   s.y += (player.y - s.y) / pd * 96 * hop * dt;
  }
  if (pd < 52 && s.touchCd <= 0 && !mount && player.hurtT <= 0) {
   s.touchCd = 1.1; player.hurtT = 0.9; player.hp--; S.shake = 0.4;
   AudioSys.hurt();
   burst(player.x, player.y - 40, '#ff8fab', 16, 140, 0.7, 4.4);
   if (player.hp <= 0) {
    player.hp = player.maxHp;
    player.x = LM.village.x; player.y = LM.village.y + 275;
    showBanner('You wake in Emberbrook', 'Elder Mira patched you up — the quest goes on');
   }
  }
 }
 // --- Landmark discovery banners & fast-travel unlocks.
 for (const l of LANDMARKS) {
  if (!S.visited[l.id] && dist(player.x, player.y, l.x, l.y) < 330) {
   S.visited[l.id] = true; S.coins += 10; AudioSys.pickup();
   const cnt = Object.keys(S.visited).length;
   if (S.mode === 'play') {
    showToast('Discovered: ' + l.name + '  (' + cnt + '/' + LANDMARKS.length + ') · +10 coins');
    if (!S.banner) showBanner(l.name, 'Fast travel unlocked on map');
   }
   saveGame();
  }
 }
 updateAmbient(dt);
}
function spawnFestivalBurst() {
 const lcols = ['#ffbe66', '#ff9cb0', '#ffe599', '#ffc780', '#ffaa70'];
 while (skyLanterns.length < 28) {
  skyLanterns.push({
   x: LM.village.x + (Math.random() - 0.5) * 1180,
   y: LM.village.y + 380 - Math.random() * 760,
   v: 18 + Math.random() * 22, s: 7 + Math.random() * 5.5,
   ph: Math.random() * TAU, a: 0.85 + Math.random() * 0.15,
   col: lcols[Math.floor(Math.random() * lcols.length)],
  });
 }
 const cols = ['#ffd166', '#ff8fab', '#7fe7ff', '#cdb4ff', '#8affd1'];
 for (let i = 0; i < 5; i++) {
  const fx = LM.village.x + (i - 2) * 260, fy = LM.village.y - 230 - (i % 2) * 100;
  const col = cols[i % cols.length];
  for (let k = 0; k < 36; k++) {
   const a = (k / 36) * TAU, sp = 110 + (k % 2) * 85;
   particles.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
    t: 0.05, life: SHOT === 'festival' ? 9 : 2.1, color: col, size: 3.4, glow: true, noGrav: true });
  }
 }
}
function updateAmbient(dt) {
 const night = nightFactor();
 AudioSys.update(dt, night < 0.5);
 if (night > 0.35 && Math.random() < dt * 7) {
  particles.push({
   x: S.cam.x + (Math.random() - 0.5) * 1300, y: S.cam.y + (Math.random() - 0.5) * 800,
   vx: (Math.random() - 0.5) * 26, vy: -8 - Math.random() * 16, t: 0,
   life: 2.6 + Math.random() * 2, color: 'rgba(255,236,160,0.95)', size: 3, glow: true, noGrav: true,
  });
 }
 if (S.festival) {
  while (skyLanterns.length < 28) {
   const cols = ['#ffbe66', '#ff9cb0', '#ffe599', '#ffc780', '#ffaa70'];
   skyLanterns.push({
    x: LM.village.x + (Math.random() - 0.5) * 1180,
    y: LM.village.y + 380 - Math.random() * 760,
    v: 18 + Math.random() * 22, s: 7 + Math.random() * 5.5,
    ph: Math.random() * TAU, a: 0.8 + Math.random() * 0.2,
    col: cols[Math.floor(Math.random() * cols.length)],
   });
  }
  for (const sl of skyLanterns) {
   sl.y -= sl.v * dt;
   if (sl.y < LM.village.y - 480) { sl.y = LM.village.y + 380; sl.x = LM.village.x + (Math.random() - 0.5) * 1180; }
  }
  if (Math.random() < dt * 0.9) {
   const fx = LM.village.x + (Math.random() - 0.5) * 900;
   const fy = LM.village.y - 260 - Math.random() * 220;
   const cols = ['#ffd166', '#ff8fab', '#7fe7ff', '#cdb4ff', '#8affd1'];
   const col = cols[Math.floor(Math.random() * cols.length)];
   for (let k = 0; k < 34; k++) {
    const a = (k / 34) * TAU, sp = 100 + (k % 2) * 90;
    particles.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 1.9, color: col, size: 4.2, glow: true, noGrav: true });
   }
   if (Math.random() < 0.4) AudioSys.bell();
  }
 }
 // Beacon flame particles.
 BEACONS.forEach((b, i) => {
  if (S.beaconsLit[i] && Math.random() < dt * 22)
   particles.push({ x: b.x + (Math.random() - 0.5) * 26, y: b.y - 66, vx: (Math.random() - 0.5) * 22,
    vy: -70 - Math.random() * 60, t: 0, life: 0.9, color: 'rgba(255,170,70,0.9)', size: 5, glow: true, noGrav: true });
 });
}

// ---- Drawing ---------------------------------------------------------------------
function drawBeacon(c, b, lit, time, night) {
 shadow(c, b.x + 12, b.y + 8, 40, 12, 0.28);
 c.fillStyle = '#8f8c85';
 c.beginPath(); c.moveTo(b.x - 26, b.y + 12); c.lineTo(b.x - 15, b.y - 52);
 c.lineTo(b.x + 15, b.y - 52); c.lineTo(b.x + 26, b.y + 12); c.closePath(); c.fill();
 c.fillStyle = '#a5a29a'; c.fillRect(b.x - 21, b.y - 62, 42, 12);
 c.fillStyle = '#4a3b2a'; c.beginPath(); c.ellipse(b.x, b.y - 62, 24, 8, 0, 0, TAU); c.fill();
 if (lit) {
  const fl = 1 + Math.sin(time * 7 + b.x) * 0.18;
  const g = c.createRadialGradient(b.x, b.y - 84, 4, b.x, b.y - 84, 170);
  g.addColorStop(0, 'rgba(255,190,90,0.8)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y - 84, 170, 0, TAU); c.fill();
  // Light pillar so a lit beacon reads across the vale.
  const beam = c.createLinearGradient(b.x, b.y - 80, b.x, b.y - 560);
  beam.addColorStop(0, `rgba(255,205,110,${0.34 + night * 0.3})`); beam.addColorStop(1, 'rgba(255,205,110,0)');
  c.fillStyle = beam;
  c.beginPath(); c.moveTo(b.x - 15, b.y - 78); c.lineTo(b.x - 34, b.y - 560);
  c.lineTo(b.x + 34, b.y - 560); c.lineTo(b.x + 15, b.y - 78); c.closePath(); c.fill();
  c.fillStyle = '#ff9d3c';
  c.beginPath(); c.ellipse(b.x, b.y - 84, 17 * fl, 32 * fl, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffe29a';
  c.beginPath(); c.ellipse(b.x, b.y - 78, 9 * fl, 19 * fl, 0, 0, TAU); c.fill();
 } else {
  c.fillStyle = '#5a4632';
  c.save(); c.translate(b.x, b.y - 64); c.rotate(0.5); c.fillRect(-18, -4, 36, 8); c.restore();
  c.save(); c.translate(b.x, b.y - 64); c.rotate(-0.4); c.fillRect(-18, -4, 36, 8); c.restore();
 }
}
function drawShard(c, s, time) {
 const bob = Math.sin(time * 2.4 + s.seed) * 7;
 const g = c.createRadialGradient(s.x, s.y - 34 + bob, 2, s.x, s.y - 34 + bob, 74);
 g.addColorStop(0, 'rgba(255,190,90,0.75)'); g.addColorStop(1, 'rgba(255,190,90,0)');
 c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y - 34 + bob, 74, 0, TAU); c.fill();
 const beam = c.createLinearGradient(s.x, s.y - 40, s.x, s.y - 300);
 beam.addColorStop(0, 'rgba(255,205,110,0.4)'); beam.addColorStop(1, 'rgba(255,205,110,0)');
 c.fillStyle = beam; c.fillRect(s.x - 5, s.y - 300, 10, 264);
 shadow(c, s.x, s.y + 6, 16, 5, 0.28);
 c.save(); c.translate(s.x, s.y - 34 + bob); c.rotate(Math.sin(time * 1.8 + s.seed) * 0.22);
 const grad = c.createLinearGradient(0, -30, 0, 28);
 grad.addColorStop(0, '#ffe29a'); grad.addColorStop(0.55, '#ffb347'); grad.addColorStop(1, '#e4572e');
 c.fillStyle = grad;
 c.beginPath(); c.moveTo(0, -32); c.lineTo(15, -6); c.lineTo(8, 26); c.lineTo(-8, 26); c.lineTo(-15, -6); c.closePath(); c.fill();
 c.fillStyle = 'rgba(255,255,255,0.65)';
 c.beginPath(); c.moveTo(0, -32); c.lineTo(6, -8); c.lineTo(0, 18); c.lineTo(-6, -8); c.closePath(); c.fill();
 c.restore();
 for (let i = 0; i < 3; i++) {
  const a = time * 2.2 + s.seed + i * TAU / 3;
  c.fillStyle = 'rgba(255,226,154,0.95)';
  c.beginPath(); c.arc(s.x + Math.cos(a) * 30, s.y - 34 + bob + Math.sin(a) * 13, 3.2, 0, TAU); c.fill();
 }
}
function drawFestival(c, time, night, glowOnly) {
 const poles = [[-300, -190], [-110, -250], [110, -250], [300, -190], [-320, 60], [320, 60], [-210, 250], [210, 250]];
 const cx = LM.village.x, cy = LM.village.y;
 const cols = ['#ff7a9e', '#ffc84d', '#5fd8ff', '#c29eff', '#68f0b8', '#ff9f43'];
 const strings = [[0, 1], [1, 2], [2, 3], [4, 0], [3, 5], [4, 6], [6, 7], [7, 5]];
 if (!glowOnly) {
  for (const [ai, bi] of strings) {
   const ax = cx + poles[ai][0], ay = cy + poles[ai][1] - 96;
   const bx = cx + poles[bi][0], by = cy + poles[bi][1] - 96;
   c.strokeStyle = 'rgba(40,32,24,0.85)'; c.lineWidth = 2.2;
   c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 44, bx, by); c.stroke();
  }
  for (const [px, py] of poles) {
   c.strokeStyle = '#5a4632'; c.lineWidth = 5; c.lineCap = 'round';
   c.beginPath(); c.moveTo(cx + px, cy + py); c.lineTo(cx + px, cy + py - 96); c.stroke();
  }
 }
 for (const [ai, bi] of strings) {
  const ax = cx + poles[ai][0], ay = cy + poles[ai][1] - 96;
  const bx = cx + poles[bi][0], by = cy + poles[bi][1] - 96;
  const sag = 44, n = 9;
  for (let i = 1; i < n; i++) {
   const t = i / n;
   const x = lerp(lerp(ax, (ax + bx) / 2, t), lerp((ax + bx) / 2, bx, t), t);
   const y = lerp(lerp(ay, (ay + by) / 2 + sag, t), lerp((ay + by) / 2 + sag, by, t), t);
   const sway = Math.sin(time * 2 + i * 1.3 + ai) * 2.4;
   const col = cols[(i + ai * 2) % cols.length];
   if (glowOnly) {
    const g = c.createRadialGradient(x + sway, y + 13, 1, x + sway, y + 13, 28);
    g.addColorStop(0, col + '3a'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x + sway, y + 13, 28, 0, TAU); c.fill();
   } else {
    c.fillStyle = col;
    c.beginPath(); c.ellipse(x + sway, y + 14, 10, 13.5, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,250,220,0.45)';
    c.beginPath(); c.ellipse(x + sway, y + 14, 4.2, 6.5, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,48,20,0.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(x + sway, y + 14, 10, 13.5, 0, 0, TAU); c.stroke();
   }
  }
 }
}
function drawWorld() {
 const c = ctx, night = nightFactor(), time = S.time;
 const zoom = S.cam.zoom;
 const viewW = VW / zoom, viewH = VH / zoom;
 const vx = S.cam.x - viewW / 2, vy = S.cam.y - viewH / 2;
 const shakeX = S.shake ? (Math.random() - 0.5) * S.shake * 22 : 0;
 const shakeY = S.shake ? (Math.random() - 0.5) * S.shake * 22 : 0;
 c.save();
 c.translate(VW / 2 + shakeX, VH / 2 + shakeY);
 c.scale(zoom, zoom);
 c.translate(-S.cam.x, -S.cam.y);
 // Terrain slice.
 c.imageSmoothingEnabled = true;
 c.drawImage(terrainCanvas,
  clamp(vx * TERRAIN_SCALE, 0, terrainCanvas.width), clamp(vy * TERRAIN_SCALE, 0, terrainCanvas.height),
  viewW * TERRAIN_SCALE, viewH * TERRAIN_SCALE, vx, vy, viewW, viewH);
 // Animated water shimmer.
 c.strokeStyle = 'rgba(200,240,255,0.4)'; c.lineWidth = 2.2; c.lineCap = 'round';
 const wr = mulberry32(4242);
 for (let i = 0; i < 130; i++) {
  const x = vx + wr() * viewW, y = vy + wr() * viewH;
  if (!isWater(x, y)) continue;
  const ph = Math.sin(time * 1.7 + x * 0.02 + y * 0.013);
  c.globalAlpha = 0.16 + 0.2 * (ph * 0.5 + 0.5);
  c.beginPath(); c.moveTo(x - 13, y); c.quadraticCurveTo(x, y - 3.4, x + 13, y); c.stroke();
 }
 c.globalAlpha = 1;
 // Grass tufts + flowers in view.
 c.strokeStyle = 'rgba(46,110,52,0.75)'; c.lineWidth = 2; c.lineCap = 'round';
 for (const t of tufts) {
  if (t.x < vx - 20 || t.x > vx + viewW + 20 || t.y < vy - 20 || t.y > vy + viewH + 20) continue;
  const sway = Math.sin(time * 2 + t.ph) * 2.2;
  c.beginPath();
  c.moveTo(t.x, t.y); c.quadraticCurveTo(t.x - 4, t.y - 9 * t.s, t.x - 6 + sway, t.y - 14 * t.s);
  c.moveTo(t.x + 3, t.y); c.quadraticCurveTo(t.x + 4, t.y - 10 * t.s, t.x + 7 + sway, t.y - 15 * t.s);
  c.stroke();
 }
 for (const f of flowers) {
  if (f.x < vx - 16 || f.x > vx + viewW + 16 || f.y < vy - 16 || f.y > vy + viewH + 16) continue;
  c.fillStyle = f.c;
  const bob = Math.sin(time * 2.4 + f.ph) * 1.2;
  for (let i = 0; i < 4; i++) {
   const a = i / 4 * TAU;
   c.beginPath(); c.arc(f.x + Math.cos(a) * 3.4 + bob, f.y + Math.sin(a) * 3.4, 2.7, 0, TAU); c.fill();
  }
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(f.x + bob, f.y, 2.1, 0, TAU); c.fill();
 }
 // Dotted route to the objective, following the roads.
 if (S.mode === 'play' && S.stage < 7) {
  const obj = objective();
  const route = routeTo(obj.x, obj.y);
  c.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
   c.strokeStyle = pass === 0 ? 'rgba(90,50,10,0.4)' : 'rgba(255,209,102,0.95)';
   c.lineWidth = pass === 0 ? 9 : 4.6;
   c.setLineDash([2, 17]);
   c.lineDashOffset = -time * 46;
   c.beginPath();
   route.forEach((p, i) => i === 0 ? c.moveTo(p.x, p.y - 6) : c.lineTo(p.x, p.y - 6));
   c.stroke();
  }
  c.setLineDash([]);
  // Objective beam + bouncing marker.
  const bob = Math.sin(time * 3.2) * 8;
  const beam = c.createLinearGradient(obj.x, obj.y - 30, obj.x, obj.y - 340);
  beam.addColorStop(0, 'rgba(255,214,120,0.5)'); beam.addColorStop(1, 'rgba(255,214,120,0)');
  c.fillStyle = beam; c.fillRect(obj.x - 7, obj.y - 340, 14, 314);
  c.fillStyle = '#ffd166'; c.strokeStyle = 'rgba(90,60,10,0.85)'; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(obj.x, obj.y - 58 + bob); c.lineTo(obj.x + 17, obj.y - 92 + bob);
  c.lineTo(obj.x - 17, obj.y - 92 + bob); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#6d4a10'; c.font = 'bold 19px Georgia'; c.textAlign = 'center';
  c.fillText(obj.mark, obj.x, obj.y - 76 + bob);
  c.strokeStyle = `rgba(255,209,102,${0.65 + Math.sin(time * 4) * 0.3})`; c.lineWidth = 3.4;
  c.beginPath(); c.ellipse(obj.x, obj.y + 4, 40 + Math.sin(time * 4) * 7, 15 + Math.sin(time * 4) * 3, 0, 0, TAU); c.stroke();
 }
 // Coins.
 for (const cn of coins) {
  if (cn.got || cn.x < vx - 30 || cn.x > vx + viewW + 30 || cn.y < vy - 30 || cn.y > vy + viewH + 30) continue;
  const bob = Math.sin(time * 3 + cn.seed) * 3;
  const squish = Math.abs(Math.cos(time * 2.6 + cn.seed));
  shadow(c, cn.x, cn.y + 5, 9, 3.4, 0.24);
  c.fillStyle = '#ffd166';
  c.beginPath(); c.ellipse(cn.x, cn.y - 9 + bob, 3 + squish * 6.4, 9.4, 0, 0, TAU); c.fill();
  c.strokeStyle = '#c9932c'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#c9932c'; c.font = 'bold 10px Georgia'; c.textAlign = 'center';
  if (squish > 0.45) c.fillText('✦', cn.x, cn.y - 5.4 + bob);
 }
 // Y-sorted drawables.
 const drawables = [];
 const inView = (x, y, m) => x > vx - (m || 190) && x < vx + viewW + (m || 190) && y > vy - (m || 260) && y < vy + viewH + (m || 190);
 for (const t of trees) if (inView(t.x, t.y)) drawables.push({ y: t.y, fn: () => drawTree(c, t, time, 1) });
 for (const r of rocks) if (inView(r.x, r.y)) drawables.push({ y: r.y, fn: () => drawRock(c, r) });
 for (const h of houses) if (inView(h.x, h.y)) drawables.push({ y: h.y + 30, fn: () => drawHouse(c, h, time, night) });
 for (const l of lamps) if (inView(l.x, l.y, 130)) drawables.push({ y: l.y, fn: () => drawLamp(c, l, night, time) });
 if (inView(LM.windmill.x, LM.windmill.y, 320)) drawables.push({ y: LM.windmill.y + 60, fn: () => drawWindmill(c, LM.windmill.x, LM.windmill.y, time, night) });
 if (inView(LM.lighthouse.x, LM.lighthouse.y, 620)) drawables.push({ y: LM.lighthouse.y + 58, fn: () => drawLighthouse(c, LM.lighthouse.x, LM.lighthouse.y, time, night) });
 if (inView(LM.castle.x, LM.castle.y, 520)) drawables.push({ y: LM.castle.y + 92, fn: () => drawCastle(c, LM.castle.x, LM.castle.y, time, night) });
 if (inView(LM.observatory.x, LM.observatory.y, 380)) drawables.push({ y: LM.observatory.y + 74, fn: () => drawObservatory(c, LM.observatory.x, LM.observatory.y, time, night) });
 if (inView(LM.temple.x, LM.temple.y, 480)) drawables.push({ y: LM.temple.y + 86, fn: () => drawTemple(c, LM.temple.x, LM.temple.y, time) });
 if (inView(LM.shrine.x, LM.shrine.y, 520)) drawables.push({ y: LM.shrine.y + 70, fn: () => drawShrine(c, LM.shrine.x, LM.shrine.y, time, night, S.shrineLit) });
 if (inView(LM.cave.x, LM.cave.y, 420)) drawables.push({ y: LM.cave.y + 68, fn: () => drawCave(c, LM.cave.x, LM.cave.y, time) });
 if (inView(LM.stable.x, LM.stable.y, 380)) drawables.push({ y: LM.stable.y + 56, fn: () => drawStable(c, LM.stable.x, LM.stable.y, night) });
 if (inView(LM.village.x, LM.village.y + 40, 220)) drawables.push({ y: LM.village.y + 66, fn: () => drawWell(c, LM.village.x, LM.village.y + 40, time) });
 BEACONS.forEach((b, i) => { if (inView(b.x, b.y, 420)) drawables.push({ y: b.y + 14, fn: () => drawBeacon(c, b, S.beaconsLit[i], time, night) }); });
 for (const ch of CHESTS) if (inView(ch.x, ch.y, 120)) drawables.push({ y: ch.y, fn: () => drawChest(c, ch, time, !!S.chestsGot[ch.id]) });
 for (const ws of WAYSTONES) if (inView(ws.x, ws.y, 140)) drawables.push({ y: ws.y, fn: () => drawWaystone(c, ws, time, !!S.waystonesLit[ws.id]) });
 if (S.stage <= 1) for (const s of shards) if (!s.got && inView(s.x, s.y, 380)) drawables.push({ y: s.y, fn: () => drawShard(c, s, time) });
 for (const a of animals) if (inView(a.x, a.y, 140)) drawables.push({ y: a.y, fn: () => drawAnimal(c, a, time) });
 for (const s of slimes) if (s.hp > 0 && inView(s.x, s.y, 140)) drawables.push({ y: s.y, fn: () => drawSlime(c, s, time) });
 const hidePills = !!S.banner || (S.festival && SHOT === 'festival');
 for (const npc of npcs) {
  if (!inView(npc.x, npc.y, 170)) continue;
  const near = dist(player.x, player.y, npc.x, npc.y) < 300;
  const isQuest = (S.stage === 0 || S.stage === 6) && npc === elder || S.stage === 3 && npc === keeper;
  drawables.push({ y: npc.y, fn: () => drawPerson(c, {
   ...npc, name: (!hidePills && (near || isQuest)) ? npc.name : null,
   questMark: isQuest ? '!' : null, lantern: night > 0.45,
  }, time) });
 }
 if (mount !== 'horse' && inView(horse.x, horse.y, 220)) drawables.push({ y: horse.y, fn: () => drawHorse(c, horse, time) });
 if (mount !== 'boat' && inView(boat.x, boat.y, 260)) drawables.push({ y: boat.y, fn: () => drawBoat(c, boat, time) });
 if (mount === 'horse') drawables.push({ y: horse.y + 2, fn: () => drawHorse(c, { ...horse, rider: { ...player, face: horse.face } }, time) });
 else if (mount === 'boat') drawables.push({ y: boat.y + 2, fn: () => drawBoat(c, { ...boat, rider: { ...player, face: boat.face } }, time) });
 else drawables.push({ y: player.y, fn: () => {
  if (player.hurtT > 0 && Math.floor(time * 14) % 2 === 0) c.globalAlpha = 0.45;
  drawPerson(c, { ...player, lantern: night > 0.5 }, time);
  c.globalAlpha = 1;
 } });
 drawables.sort((a, b) => a.y - b.y);
 for (const d of drawables) d.fn();
 if (S.festival && inView(LM.village.x, LM.village.y, 700)) drawFestival(c, time, night, false);
 // Landmark name labels.
 for (const l of LANDMARKS) {
  if (S.banner || SHOT === 'cover' || SHOT === 'festival' || !inView(l.x, l.y, 60)) continue;
  const d = dist(player.x, player.y, l.x, l.y);
  if (d > 980) continue;
  c.globalAlpha = clamp(1.25 - d / 980, 0, 0.96);
  labelPill(c, l.x, l.y - (l.id === 'castle' ? 348 : l.id === 'lighthouse' ? 308 : l.id === 'windmill' ? 238 : 196),
   l.icon + '  ' + l.name, { size: 16, bold: true });
  c.globalAlpha = 1;
 }
 // Particles + floaters.
 for (const p of particles) {
  const a = clamp(1 - p.t / p.life, 0, 1);
  c.globalAlpha = a;
  if (p.glow) {
   const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 4.4);
   g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
   c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.size * 4.4, 0, TAU); c.fill();
  } else {
   c.fillStyle = p.color;
   c.beginPath(); c.arc(p.x, p.y, p.size * a + 0.6, 0, TAU); c.fill();
  }
 }
 c.globalAlpha = 1;
 c.font = 'bold 19px Georgia'; c.textAlign = 'center';
 for (const f of floaters) {
  c.globalAlpha = clamp(1.5 - f.t, 0, 1);
  c.strokeStyle = 'rgba(40,26,8,0.85)'; c.lineWidth = 4;
  c.strokeText(f.text, f.x, f.y);
  c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
 }
 c.globalAlpha = 1;
 // Soft ground cloud shadows only (no chalky white blobs over the village!).
 for (const cl of clouds) {
  if (!inView(cl.x, cl.y, 520)) continue;
  const sg = c.createRadialGradient(cl.x + 90, cl.y + 130, 10, cl.x + 90, cl.y + 130, 210 * cl.s);
  sg.addColorStop(0, 'rgba(15,28,42,0.085)'); sg.addColorStop(1, 'rgba(15,28,42,0)');
  c.fillStyle = sg; c.beginPath(); c.ellipse(cl.x + 90, cl.y + 130, 210 * cl.s, 72 * cl.s, 0, 0, TAU); c.fill();
 }
 // Bird flocks.
 c.strokeStyle = `rgba(38,48,60,${0.75 - night * 0.5})`; c.lineWidth = 2.6; c.lineCap = 'round';
 for (const b of birds) {
  if (!inView(b.x, b.y, 320)) continue;
  for (let i = 0; i < b.n; i++) {
   const bx = b.x - i * 34, by = b.y + Math.abs(i - b.n / 2) * 17;
   const flap = Math.sin(time * 9 + b.ph + i) * 6;
   c.beginPath();
   c.moveTo(bx - 11, by - flap); c.quadraticCurveTo(bx - 3, by + 3, bx, by);
   c.quadraticCurveTo(bx + 3, by + 3, bx + 11, by - flap); c.stroke();
  }
 }
 c.restore();
 // --- Screen-space atmosphere: dawn/dusk tint, night, rain, vignette.
 const t = S.timeOfDay;
 const dusk = Math.exp(-Math.pow((t - 0.72) / 0.055, 2)) + Math.exp(-Math.pow((t - 0.28) / 0.055, 2));
 if (dusk > 0.03) {
  const g = c.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, `rgba(255,140,70,${0.20 * dusk})`);
  g.addColorStop(0.6, `rgba(255,110,80,${0.10 * dusk})`);
  g.addColorStop(1, `rgba(90,50,110,${0.14 * dusk})`);
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  if (dusk > 0.15) {
   c.save(); c.globalCompositeOperation = 'lighter';
   for (let i = 0; i < 3; i++) {
    const bx = 240 + i * 320 + Math.sin(time * 0.3 + i) * 30;
    const sb = c.createLinearGradient(bx, 0, bx + 260, VH);
    sb.addColorStop(0, `rgba(255,205,120,${0.10 * dusk})`); sb.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = sb; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx + 150, 0); c.lineTo(bx + 430, VH); c.lineTo(bx + 190, VH); c.closePath(); c.fill();
   }
   c.restore();
  }
 }
 if (night > 0.02) {
  c.fillStyle = `rgba(10,18,44,${night * 0.54})`;
  c.fillRect(0, 0, VW, VH);
  const sr = mulberry32(777);
  c.fillStyle = '#fff';
  for (let i = 0; i < 130; i++) {
   const x = sr() * VW, y = sr() * VH * 0.62;
   c.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 + i * 2.3)));
   c.beginPath(); c.arc(x, y, sr() * 1.7 + 0.5, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  const mx = VW - 150, my = 96;
  const mg = c.createRadialGradient(mx, my, 4, mx, my, 90);
  mg.addColorStop(0, `rgba(240,244,255,${0.55 * night})`); mg.addColorStop(1, 'rgba(240,244,255,0)');
  c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 90, 0, TAU); c.fill();
  c.fillStyle = `rgba(244,247,255,${night})`;
  c.beginPath(); c.arc(mx, my, 27, 0, TAU); c.fill();
  c.fillStyle = `rgba(200,210,230,${night * 0.8})`;
  c.beginPath(); c.arc(mx - 8, my - 5, 6, 0, TAU); c.arc(mx + 9, my + 8, 4.6, 0, TAU); c.fill();
  // Post-night additive light bloom pass so lanterns, fireworks, windows & sky-lanterns truly GLOW!
  c.save();
  c.translate(VW / 2 + shakeX, VH / 2 + shakeY);
  c.scale(zoom, zoom);
  c.translate(-S.cam.x, -S.cam.y);
  c.globalCompositeOperation = 'lighter';
  const addGlow = (gx, gy, r, col) => {
   const rg = c.createRadialGradient(gx, gy, 1, gx, gy, r);
   rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
   c.fillStyle = rg; c.beginPath(); c.arc(gx, gy, r, 0, TAU); c.fill();
  };
  for (const l of lamps) if (inView(l.x, l.y, 130)) addGlow(l.x, l.y - 50, 72, `rgba(255,186,88,${0.42 * night})`);
  for (const h of houses) if (inView(h.x, h.y, 160)) {
   addGlow(h.x - h.w * 0.32, h.y, 44, `rgba(255,186,86,${0.32 * night})`);
   addGlow(h.x + h.w * 0.32, h.y, 44, `rgba(255,186,86,${0.32 * night})`);
  }
  if (S.festival && inView(LM.village.x, LM.village.y, 820)) {
   addGlow(LM.village.x, LM.village.y - 20, 380, `rgba(255,175,90,${0.18 * night})`);
   for (const sl of skyLanterns) drawSkyLantern(c, sl, time);
   drawFestival(c, time, night, true);
  }
  for (const p of particles) {
   if (!p.glow || p.t > p.life) continue;
   const a = clamp(1 - p.t / p.life, 0, 1);
   c.globalAlpha = a * 0.42;
   addGlow(p.x, p.y, p.size * 3.6, p.color);
  }
  c.globalAlpha = 1;
  c.restore();
 }
 if (S.festival && night <= 0.02) {
  c.save(); c.translate(VW / 2 + shakeX, VH / 2 + shakeY); c.scale(zoom, zoom); c.translate(-S.cam.x, -S.cam.y);
  for (const sl of skyLanterns) drawSkyLantern(c, sl, time);
  c.restore();
 }
 if (S.rain > 0) {
  c.fillStyle = 'rgba(70,90,115,0.20)'; c.fillRect(0, 0, VW, VH);
  c.strokeStyle = 'rgba(190,220,245,0.55)'; c.lineWidth = 1.7; c.lineCap = 'round';
  const rr = mulberry32(Math.floor(time * 24));
  c.beginPath();
  for (let i = 0; i < 150; i++) {
   const x = rr() * (VW + 120) - 60, y = rr() * VH;
   c.moveTo(x, y); c.lineTo(x - 7, y + 24);
  }
  c.stroke();
 }
 const vg = c.createRadialGradient(VW / 2, VH / 2, VH * 0.42, VW / 2, VH / 2, VH * 0.95);
 vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,12,20,0.34)');
 c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
}

// ---- HUD ---------------------------------------------------------------------------
function panel(c, x, y, w, h, r) {
 c.fillStyle = 'rgba(20,27,36,0.78)';
 roundRect(c, x, y, w, h, r || 14); c.fill();
 c.strokeStyle = 'rgba(255,214,150,0.5)'; c.lineWidth = 1.6; c.stroke();
 c.strokeStyle = 'rgba(255,214,150,0.16)'; c.lineWidth = 4;
 roundRect(c, x + 3, y + 3, w - 6, h - 6, (r || 14) - 3); c.stroke();
}
function heart(c, x, y, s, filled) {
 c.save(); c.translate(x, y); c.scale(s, s);
 c.fillStyle = filled ? '#ff5e6c' : 'rgba(120,130,145,0.5)';
 c.strokeStyle = filled ? '#a12c3a' : 'rgba(90,100,115,0.6)'; c.lineWidth = 1.6;
 c.beginPath();
 c.moveTo(0, 7);
 c.bezierCurveTo(-11, -3, -7, -12, 0, -6);
 c.bezierCurveTo(7, -12, 11, -3, 0, 7);
 c.fill(); c.stroke();
 if (filled) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(-3.6, -5.4, 2.6, 1.7, -0.6, 0, TAU); c.fill(); }
 c.restore();
}
function drawMinimap(c) {
 const cx = VW - 118, cy = 118, R = 96;
 const span = 2500; // world units across the minimap
 c.save();
 c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
 const sx = mapCanvas.width / WORLD_W, sy = mapCanvas.height / WORLD_H;
 const srcW = span * sx, srcH = span * sy;
 c.drawImage(mapCanvas,
  clamp(player.x * sx - srcW / 2, 0, mapCanvas.width - srcW),
  clamp(player.y * sy - srcH / 2, 0, mapCanvas.height - srcH),
  srcW, srcH, cx - R, cy - R, R * 2, R * 2);
 const toMap = (x, y) => ({
  x: cx + clamp((x - player.x) / span * R * 2, -R + 6, R - 6),
  y: cy + clamp((y - player.y) / span * R * 2, -R + 6, R - 6),
 });
 // Route on the minimap.
 if (S.stage < 7) {
  const obj = objective();
  const route = routeTo(obj.x, obj.y);
  c.strokeStyle = 'rgba(192,57,43,0.9)'; c.lineWidth = 3; c.lineCap = 'round';
  c.setLineDash([6, 6]); c.lineDashOffset = -S.time * 26;
  c.beginPath();
  route.forEach((p, i) => { const m = toMap(p.x, p.y); i === 0 ? c.moveTo(m.x, m.y) : c.lineTo(m.x, m.y); });
  c.stroke(); c.setLineDash([]);
  const om = toMap(obj.x, obj.y);
  const pulse = 1 + Math.sin(S.time * 4.4) * 0.22;
  c.fillStyle = '#ffd166'; c.strokeStyle = '#8a5f10'; c.lineWidth = 2;
  c.beginPath(); c.arc(om.x, om.y, 9 * pulse, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#6d4a10'; c.font = 'bold 12px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(obj.mark, om.x, om.y + 0.5);
 }
 for (const l of LANDMARKS) {
  const m = toMap(l.x, l.y);
  if (Math.abs(l.x - player.x) > span / 2 || Math.abs(l.y - player.y) > span / 2) continue;
  c.fillStyle = '#5a4632'; c.beginPath(); c.arc(m.x, m.y, 3.6, 0, TAU); c.fill();
  c.fillStyle = '#ffe9c4'; c.beginPath(); c.arc(m.x, m.y, 2, 0, TAU); c.fill();
 }
 // Player arrow.
 c.fillStyle = '#fff'; c.strokeStyle = '#1f7a72'; c.lineWidth = 2.4;
 c.beginPath(); c.arc(cx, cy, 8, 0, TAU); c.fill(); c.stroke();
 c.fillStyle = '#1f7a72';
 c.beginPath(); c.moveTo(cx, cy - 6.4); c.lineTo(cx + 4.6, cy + 4.4); c.lineTo(cx - 4.6, cy + 4.4); c.closePath(); c.fill();
 c.restore();
 c.strokeStyle = '#c9a63e'; c.lineWidth = 4;
 c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
 c.strokeStyle = 'rgba(60,44,20,0.85)'; c.lineWidth = 1.8;
 c.beginPath(); c.arc(cx, cy, R + 4, 0, TAU); c.stroke();
 labelPill(c, cx, cy - R - 4, 'N', { size: 14, bold: true });
 labelPill(c, cx, cy + R + 14, 'M — full map', { size: 12.5 });
}
function drawHUD() {
 const c = ctx;
 if (S.mapOpen) { drawFullMap(c); return; }
 // Hearts + stamina + purse.
 panel(c, 18, 16, 330, 74, 14);
 for (let i = 0; i < player.maxHp; i++) heart(c, 42 + i * 29, 42, 1.38, i < player.hp);
 c.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(c, 30, 64, 164, 9, 4.5); c.fill();
 const stamGrad = c.createLinearGradient(30, 0, 194, 0);
 stamGrad.addColorStop(0, S.boostT > 0 ? '#7fe7ff' : '#57c785'); stamGrad.addColorStop(1, S.boostT > 0 ? '#ffd166' : '#a8e063');
 c.fillStyle = stamGrad; roundRect(c, 30, 64, 164 * player.stamina, 9, 4.5); c.fill();
 c.fillStyle = '#ffd166'; c.font = 'bold 16.5px Georgia'; c.textAlign = 'left'; c.textBaseline = 'middle';
 c.fillText('◉ ' + S.coins, 224, 42);
 c.fillStyle = '#ffb347'; c.font = 'bold 14.5px Georgia';
 c.fillText('◆ ' + S.shardsGot + '/5', 224, 68);
 c.fillStyle = '#ffe599'; c.font = 'bold 14px Georgia';
 c.fillText('▣ ' + Object.keys(S.chestsGot).length + '/' + CHESTS.length, 286, 42);
 c.fillStyle = '#8ceaff';
 c.fillText('✧ ' + Object.keys(S.waystonesLit).length + '/' + WAYSTONES.length, 286, 68);
 // Quest card.
 const obj = objective();
 panel(c, 18, 102, 330, 112, 14);
 c.fillStyle = '#ffd166'; c.font = 'bold 12.5px Georgia'; c.textAlign = 'left';
 c.fillText('✦  STAGE ' + Math.min(S.stage + 1, 7) + '/7 — QUEST', 36, 126);
 c.fillStyle = '#fff6e0'; c.font = 'bold 21px Georgia';
 c.fillText(obj.title, 36, 152);
 c.fillStyle = 'rgba(255,240,214,0.88)'; c.font = '15.5px Georgia';
 wrapText(c, obj.desc, 36, 176, 296, 19, 3);
 const od = Math.round(dist(player.x, player.y, obj.x, obj.y) / 10);
 labelPill(c, 308, 126, od + ' m', { size: 12.5, bold: true });
 // Compass strip with objective bearing.
 const cw = 380, cx0 = VW / 2 - cw / 2;
 panel(c, cx0, 16, cw, 40, 20);
 const bearing = Math.atan2(obj.x - player.x, -(obj.y - player.y)); // 0 = north
 const dirs = ['W', 'NW', 'N', 'NE', 'E', 'SE', 'S', 'SW'];
 c.textAlign = 'center'; c.textBaseline = 'middle';
 for (let i = 0; i < 8; i++) {
  const x = cx0 + 30 + (i / 8) * (cw - 60);
  c.fillStyle = dirs[i] === 'N' ? '#ffd166' : 'rgba(255,240,214,0.75)';
  c.font = (dirs[i].length === 1 ? 'bold 16px' : '12.5px') + ' Georgia';
  c.fillText(dirs[i], x, 37);
 }
 const markerX = cx0 + 30 + ((0.25 + bearing / TAU + 1) % 1) * (cw - 60);
 c.fillStyle = '#ffd166';
 c.beginPath(); c.moveTo(markerX, 60); c.lineTo(markerX + 8, 48); c.lineTo(markerX - 8, 48); c.closePath(); c.fill();
 // Clock / day-phase pill.
 const phases = [[0.22, '🌅 Dawn'], [0.4, '☀ Morning'], [0.58, '☀ Midday'], [0.7, '🌇 Golden hour'], [0.78, '🌆 Dusk'], [1.01, '🌙 Night']];
 const phase = phases.find(p => S.timeOfDay < p[0])[1];
 labelPill(c, VW / 2, 84, phase, { size: 13.5 });
 drawMinimap(c);
 // Controls hint.
 c.font = '13.5px Georgia'; c.textAlign = 'left';
 const hint = mount === 'horse' ? 'WASD ride · Shift gallop · E dismount · M map'
  : mount === 'boat' ? 'WASD sail · Shift full sail · E step ashore · M map'
  : 'WASD move · Shift sprint · E interact · B whistle · Click swing · M map';
 panel(c, 18, VH - 46, c.measureText(hint).width + 34, 32, 16);
 c.fillStyle = 'rgba(255,240,214,0.88)'; c.fillText(hint, 35, VH - 29);
 // Interact prompt.
 const it = (S.dialogue || SHOT === 'boat' || SHOT === 'festival') ? null : nearestInteract();
 if (it) {
  c.font = 'bold 18px Georgia';
  const label = '[ E ]  ' + it.label;
  const w = c.measureText(label).width + 44;
  panel(c, VW / 2 - w / 2, VH - 104, w, 44, 22);
  c.fillStyle = '#ffe9c4'; c.textAlign = 'center';
  c.fillText(label, VW / 2, VH - 81);
 }
 // Banner.
 if (S.banner) {
  const b = S.banner;
  const a = SHOT ? 1 : clamp(Math.min(b.t / 0.5, (b.dur - b.t) / 0.7), 0, 1);
  c.globalAlpha = a;
  c.textAlign = 'center';
  c.font = 'bold 46px Georgia';
  c.strokeStyle = 'rgba(30,22,10,0.85)'; c.lineWidth = 7;
  c.strokeText(b.title, VW / 2, 168);
  const g = c.createLinearGradient(0, 130, 0, 176);
  g.addColorStop(0, '#fff6e0'); g.addColorStop(1, '#ffd166');
  c.fillStyle = g; c.fillText(b.title, VW / 2, 168);
  c.strokeStyle = 'rgba(255,209,102,0.9)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(VW / 2 - 150, 188); c.lineTo(VW / 2 - 26, 188);
  c.moveTo(VW / 2 + 26, 188); c.lineTo(VW / 2 + 150, 188); c.stroke();
  c.fillStyle = '#ffd166'; c.font = '17px Georgia'; c.fillText('✦', VW / 2, 189);
  if (b.sub) {
   c.font = 'italic 19px Georgia';
   c.strokeStyle = 'rgba(30,22,10,0.85)'; c.lineWidth = 5;
   c.strokeText(b.sub, VW / 2, 218);
   c.fillStyle = '#fff0d6'; c.fillText(b.sub, VW / 2, 218);
  }
  c.globalAlpha = 1;
 }
 if (S.toast) {
  const a = clamp(Math.min(S.toast.t / 0.3, (S.toast.dur - S.toast.t) / 0.5), 0, 1);
  c.globalAlpha = a;
  c.font = '16.5px Georgia';
  const w = c.measureText(S.toast.text).width + 40;
  panel(c, VW / 2 - w / 2, VH - 158, w, 38, 19);
  c.fillStyle = '#ffe9c4'; c.textAlign = 'center';
  c.fillText(S.toast.text, VW / 2, VH - 138);
  c.globalAlpha = 1;
 }
 if (S.paused) {
  c.fillStyle = 'rgba(10,14,22,0.55)'; c.fillRect(0, 0, VW, VH);
  c.fillStyle = '#fff6e0'; c.font = 'bold 44px Georgia'; c.textAlign = 'center';
  c.fillText('Paused', VW / 2, VH / 2);
  c.font = '18px Georgia'; c.fillText('Press P to keep exploring', VW / 2, VH / 2 + 40);
 }
 if (S.dialogue) drawDialogue(c);
 if (S.helpOpen) drawHelp(c);
}
function wrapText(c, text, x, y, maxW, lineH, maxLines) {
 const words = text.split(' ');
 let line = '', lines = 0;
 for (const w of words) {
  if (c.measureText(line + w).width > maxW && line) {
   c.fillText(line.trim(), x, y + lines * lineH);
   line = ''; lines++;
   if (lines >= maxLines) return;
  }
  line += w + ' ';
 }
 if (line && lines < maxLines) c.fillText(line.trim(), x, y + lines * lineH);
}
function drawDialogue(c) {
 const d = S.dialogue;
 panel(c, 190, VH - 196, VW - 380, 150, 18);
 // Portrait medallion.
 const px = 268, py = VH - 121;
 const g = c.createRadialGradient(px - 12, py - 14, 6, px, py, 52);
 g.addColorStop(0, '#f7e3ba'); g.addColorStop(1, '#d9b878');
 c.fillStyle = g; c.beginPath(); c.arc(px, py, 50, 0, TAU); c.fill();
 c.strokeStyle = '#c9a63e'; c.lineWidth = 3.4; c.stroke();
 c.save(); c.beginPath(); c.arc(px, py, 47, 0, TAU); c.clip();
 c.translate(px, py + 52); c.scale(1.18, 1.18);
 drawPerson(c, { ...d.npc, x: 0, y: 0, moving: false, walkPh: 0, name: null, questMark: null, face: 1 }, S.time);
 c.restore();
 c.fillStyle = '#ffd166'; c.font = 'bold 21px Georgia'; c.textAlign = 'left'; c.textBaseline = 'middle';
 c.fillText(d.npc.name, 340, VH - 168);
 c.fillStyle = '#fff6e0'; c.font = '19px Georgia';
 wrapText(c, d.lines[d.idx].slice(0, Math.floor(d.chars)), 340, VH - 134, VW - 380 - 190, 27, 3);
 c.fillStyle = 'rgba(255,209,102,0.9)'; c.font = 'bold 15px Georgia'; c.textAlign = 'right';
 c.fillText('[ E ] ▸', VW - 222, VH - 66);
}
function drawHelp(c) {
 c.fillStyle = 'rgba(10,14,22,0.62)'; c.fillRect(0, 0, VW, VH);
 panel(c, VW / 2 - 320, 120, 640, 560, 20);
 c.fillStyle = '#ffd166'; c.font = 'bold 34px Georgia'; c.textAlign = 'center';
 c.fillText('How to Explore the Vale', VW / 2, 182);
 const rows = [
  ['W A S D / Arrows', 'Move · ride · sail'],
  ['Shift', 'Sprint, gallop or full sail (stamina)'],
  ['E', 'Talk, mount Biscuit, board the boat, light flames'],
  ['Mouse + Click / Space', 'Aim and swing your sword'],
  ['M / Tab', 'Parchment map with your route'],
  ['Mouse wheel', 'Zoom the camera'],
  ['H · P · Esc', 'Help · pause · close'],
  ['', ''],
  ['The Quest', 'Five ember shards → ride to Windmill Hill →'],
  ['', 'the Lighthouse → sail to the Shrine → three beacons →'],
  ['', 'home for the Lantern Festival. Follow the dotted route!'],
 ];
 c.textAlign = 'left';
 rows.forEach((r, i) => {
  const y = 238 + i * 40;
  c.fillStyle = '#ffd166'; c.font = 'bold 17.5px Georgia';
  c.fillText(r[0], VW / 2 - 280, y);
  c.fillStyle = '#fff0d6'; c.font = '17.5px Georgia';
  c.fillText(r[1], VW / 2 - 30, y);
 });
}
function drawFullMap(c) {
 c.fillStyle = 'rgba(12,16,24,0.72)'; c.fillRect(0, 0, VW, VH);
 const mw = 972, mh = 710, mx = 34, my = 45;
 c.save();
 c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 34;
 c.drawImage(mapCanvas, mx, my, mw, mh);
 c.restore();
 const toMap = (x, y) => ({ x: mx + x / WORLD_W * mw, y: my + y / WORLD_H * mh });
 const obj = objective();
 if (S.stage < 7) {
  const route = routeTo(obj.x, obj.y);
  c.strokeStyle = 'rgba(255,248,230,0.85)'; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  route.forEach((p, i) => { const m = toMap(p.x, p.y); i === 0 ? c.moveTo(m.x, m.y) : c.lineTo(m.x, m.y); });
  c.stroke();
  c.strokeStyle = '#c0392b'; c.lineWidth = 4;
  c.setLineDash([11, 9]); c.lineDashOffset = -S.time * 34;
  c.beginPath();
  route.forEach((p, i) => { const m = toMap(p.x, p.y); i === 0 ? c.moveTo(m.x, m.y) : c.lineTo(m.x, m.y); });
  c.stroke(); c.setLineDash([]);
 }
 // Landmark pins + labels.
 c.textBaseline = 'middle';
 for (const l of LANDMARKS) {
  const m = toMap(l.x, l.y);
  const vis = !!S.visited[l.id];
  if (hoverLm === l) {
   c.strokeStyle = '#ffd166'; c.lineWidth = 3;
   c.beginPath(); c.arc(m.x, m.y, 17, 0, TAU); c.stroke();
  }
  c.fillStyle = vis ? '#fff8e6' : '#e6dcc2'; c.strokeStyle = vis ? '#2f8a78' : '#8a6a3c'; c.lineWidth = vis ? 2.8 : 2;
  c.beginPath(); c.arc(m.x, m.y, 11, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#6d4a10'; c.font = '13px Georgia'; c.textAlign = 'center';
  c.fillText(l.icon, m.x, m.y + 0.5);
  c.font = 'bold 14px Georgia';
  const tw = c.measureText(l.name).width;
  const ly = l.id === 'castle' ? m.y + 24 : m.y + 23;
  c.fillStyle = 'rgba(247,236,205,0.92)';
  roundRect(c, m.x - tw / 2 - 7, ly - 10, tw + 14, 20, 10); c.fill();
  c.fillStyle = '#5a4020';
  c.fillText(l.name, m.x, ly);
 }
 for (const ch of CHESTS) {
  const m = toMap(ch.x, ch.y);
  c.fillStyle = S.chestsGot[ch.id] ? 'rgba(130,115,85,0.55)' : '#f5b841';
  c.strokeStyle = '#5a3a10'; c.lineWidth = 1.4;
  c.fillRect(m.x - 5, m.y - 4, 10, 8); c.strokeRect(m.x - 5, m.y - 4, 10, 8);
 }
 for (const ws of WAYSTONES) {
  const m = toMap(ws.x, ws.y);
  c.fillStyle = S.waystonesLit[ws.id] ? '#ffd97a' : '#6be0ff';
  c.strokeStyle = '#244658'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(m.x, m.y - 7); c.lineTo(m.x + 5, m.y + 5); c.lineTo(m.x - 5, m.y + 5); c.closePath(); c.fill(); c.stroke();
 }
 if (S.stage <= 1) for (const s of shards) if (!s.got) {
  const m = toMap(s.x, s.y);
  c.fillStyle = '#ffb347'; c.strokeStyle = '#8a5f10'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(m.x, m.y - 10); c.lineTo(m.x + 7, m.y); c.lineTo(m.x, m.y + 10); c.lineTo(m.x - 7, m.y); c.closePath();
  c.fill(); c.stroke();
 }
 BEACONS.forEach((b, i) => {
  const m = toMap(b.x, b.y);
  c.fillStyle = S.beaconsLit[i] ? '#ffb347' : 'rgba(120,110,95,0.9)';
  c.font = '17px Georgia'; c.textAlign = 'center';
  c.fillText('✧', m.x, m.y);
 });
 if (S.stage < 7) {
  const om = toMap(obj.x, obj.y);
  const ox = obj.x === BEACONS[1].x ? om.x + 28 : om.x;
  const oy = obj.x === BEACONS[1].x ? om.y + 14 : om.y;
  const pulse = 1 + Math.sin(S.time * 4.4) * 0.16;
  c.fillStyle = '#ffd166'; c.strokeStyle = '#8a5f10'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(ox, oy, 13 * pulse, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#6d4a10'; c.font = 'bold 15px Georgia'; c.textAlign = 'center';
  c.fillText(obj.mark, ox, oy + 1);
 }
 const pm = toMap(player.x, player.y);
 c.fillStyle = '#1f7a72'; c.strokeStyle = '#fff'; c.lineWidth = 3;
 c.beginPath(); c.arc(pm.x, pm.y, 10, 0, TAU); c.fill(); c.stroke();
 c.fillStyle = '#fff'; c.font = 'bold 12px Georgia'; c.textAlign = 'center';
 c.fillText('▲', pm.x, pm.y + 1);
 labelPill(c, pm.x - 62, pm.y - 40, 'You are here', { size: 12.5, bold: true });
 // Legend / quest panel.
 panel(c, 1026, 45, 224, 710, 16);
 c.fillStyle = '#ffd166'; c.font = 'bold 19px Georgia'; c.textAlign = 'left';
 c.fillText('✦ Your Route', 1046, 84);
 c.fillStyle = '#fff6e0'; c.font = 'bold 17px Georgia';
 wrapText(c, obj.title, 1046, 116, 188, 22, 2);
 c.fillStyle = 'rgba(255,240,214,0.88)'; c.font = '14.5px Georgia';
 wrapText(c, obj.desc, 1046, 168, 188, 20, 4);
 c.strokeStyle = 'rgba(255,214,150,0.4)'; c.lineWidth = 1.4;
 c.beginPath(); c.moveTo(1046, 250); c.lineTo(1230, 250); c.stroke();
 const legend = [
  ['#c0392b', '— —  dotted route'], ['#ffd166', '✦  objective'],
  ['#1f7a72', '▲  you'], ['#f5b841', '■  treasure chest'],
  ['#6be0ff', '▲  lore waystone'], ['#ffb347', '✧  beacon'],
 ];
 legend.forEach((row, i) => {
  c.fillStyle = row[0]; c.font = 'bold 15px Georgia';
  c.fillText(row[1], 1046, 282 + i * 29);
 });
 c.strokeStyle = 'rgba(255,214,150,0.4)';
 c.beginPath(); c.moveTo(1046, 466); c.lineTo(1230, 466); c.stroke();
 c.fillStyle = '#ffd166'; c.font = 'bold 15.5px Georgia';
 c.fillText('Discovery', 1046, 496);
 c.fillStyle = 'rgba(255,240,214,0.9)'; c.font = '14px Georgia';
 c.fillText('Landmarks: ' + Object.keys(S.visited).length + ' / ' + LANDMARKS.length, 1046, 524);
 c.fillText('Chests: ' + Object.keys(S.chestsGot).length + ' / ' + CHESTS.length, 1046, 548);
 c.fillText('Waystones: ' + Object.keys(S.waystonesLit).length + ' / ' + WAYSTONES.length, 1046, 572);
 c.fillStyle = 'rgba(140,234,255,0.9)'; c.font = 'italic 13.5px Georgia';
 wrapText(c, hoverLm ? ('Click to travel → ' + hoverLm.name) : 'Click any visited landmark (teal ring) to fast travel.', 1046, 616, 188, 19, 3);
 c.fillStyle = 'rgba(255,209,102,0.9)'; c.font = 'bold 14.5px Georgia';
 c.fillText('M / Esc — close map', 1046, 716);
}

// ---- Title & victory screens ---------------------------------------------------------
function drawTitle() {
 const c = ctx;
 const g = c.createLinearGradient(0, 0, 0, VH);
 g.addColorStop(0, 'rgba(16,24,40,0.42)');
 g.addColorStop(0.55, 'rgba(16,24,40,0.10)');
 g.addColorStop(1, 'rgba(10,14,24,0.82)');
 c.fillStyle = g; c.fillRect(0, 0, VW, VH);
 c.textAlign = 'center'; c.textBaseline = 'middle';
 c.fillStyle = '#ffd166'; c.font = '19px Georgia';
 c.fillText('✦  A  N  O  P  E  N  -  W  O  R  L  D  A  D  V  E  N  T  U  R  E  ✦', VW / 2, 118);
 c.font = 'bold 92px Georgia';
 c.strokeStyle = 'rgba(30,22,10,0.9)'; c.lineWidth = 10;
 c.strokeText('Emberfall Vale', VW / 2, 196);
 const tg = c.createLinearGradient(0, 150, 0, 240);
 tg.addColorStop(0, '#fff8e6'); tg.addColorStop(0.55, '#ffe2a0'); tg.addColorStop(1, '#f0a83c');
 c.fillStyle = tg; c.fillText('Emberfall Vale', VW / 2, 196);
 c.font = 'italic 30px Georgia'; c.fillStyle = '#fff0d6';
 c.strokeStyle = 'rgba(30,22,10,0.8)'; c.lineWidth = 5;
 c.strokeText('— Lanterns of the Wilds —', VW / 2, 262);
 c.fillText('— Lanterns of the Wilds —', VW / 2, 262);
 c.font = '19px Georgia'; c.fillStyle = 'rgba(255,240,214,0.95)';
 const lines = [
  'Five ember shards are scattered across a living vale of pine forest,',
  'snow peaks, desert ruins and a mirror lake. Ride, sail, fight thorn',
  'slimes, light the shrine and three beacons — bring the festival home.',
 ];
 lines.forEach((l, i) => { c.strokeText(l, VW / 2, 322 + i * 29); c.fillText(l, VW / 2, 322 + i * 29); });
 // Buttons.
 const btn = (y, label, primary) => {
  const hover = mouse.x > VW / 2 - 130 && mouse.x < VW / 2 + 130 && mouse.y > y && mouse.y < y + 58;
  const bg = c.createLinearGradient(0, y, 0, y + 58);
  if (primary) { bg.addColorStop(0, hover ? '#ffc95e' : '#f0a83c'); bg.addColorStop(1, hover ? '#e8892a' : '#d97b26'); }
  else { bg.addColorStop(0, 'rgba(32,44,58,0.9)'); bg.addColorStop(1, 'rgba(22,30,42,0.9)'); }
  c.fillStyle = bg;
  roundRect(c, VW / 2 - 130, y, 260, 58, 29); c.fill();
  c.strokeStyle = 'rgba(255,230,180,0.85)'; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = primary ? '#4a2c08' : '#ffe9c4';
  c.font = 'bold 23px Georgia';
  c.fillText(label, VW / 2, y + 30);
 };
 btn(520, '▶  Begin the Quest', true);
 if (hasSave) btn(590, 'Continue', false);
 c.font = '15.5px Georgia'; c.fillStyle = 'rgba(255,240,214,0.88)';
 c.fillText('WASD move · E interact · Click swing · M map · Shift sprint — keyboard & mouse, fully offline', VW / 2, 706);
 c.font = '13.5px Georgia'; c.fillStyle = 'rgba(255,240,214,0.6)';
 c.fillText('An original open-world game, painted entirely in code — no assets, no network.', VW / 2, 736);
}
function drawWin() {
 const c = ctx;
 c.fillStyle = 'rgba(12,16,28,0.45)'; c.fillRect(0, 0, VW, VH);
 panel(c, VW / 2 - 330, 128, 660, 520, 22);
 c.textAlign = 'center'; c.textBaseline = 'middle';
 c.fillStyle = '#ffd166'; c.font = '20px Georgia';
 c.fillText('✦ ✦ ✦', VW / 2, 182);
 c.font = 'bold 52px Georgia';
 const g = c.createLinearGradient(0, 200, 0, 258);
 g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#f0a83c');
 c.fillStyle = g;
 c.fillText('The Lantern Festival', VW / 2, 232);
 c.font = 'italic 21px Georgia'; c.fillStyle = '#fff0d6';
 c.fillText('Every beacon burns. The vale glows again — because of you, Rowan.', VW / 2, 282);
 const mins = Math.floor(S.playSeconds / 60), secs = Math.floor(S.playSeconds % 60);
 const rows = [
  ['Quest time', mins + 'm ' + String(secs).padStart(2, '0') + 's'],
  ['Ember shards · Beacons', S.shardsGot + '/5  ·  ' + S.beaconsLit.filter(Boolean).length + '/3'],
  ['Treasure chests', Object.keys(S.chestsGot).length + ' / ' + CHESTS.length],
  ['Ancient waystones', Object.keys(S.waystonesLit).length + ' / ' + WAYSTONES.length],
  ['Coins · Slimes bested', S.coins + '  ·  ' + S.slimesBeat],
  ['Landmarks discovered', Object.keys(S.visited).length + ' / ' + LANDMARKS.length],
 ];
 rows.forEach((r, i) => {
  const y = 340 + i * 40;
  c.textAlign = 'left'; c.fillStyle = 'rgba(255,240,214,0.85)'; c.font = '19px Georgia';
  c.fillText(r[0], VW / 2 - 230, y);
  c.textAlign = 'right'; c.fillStyle = '#ffd166'; c.font = 'bold 20px Georgia';
  c.fillText(r[1], VW / 2 + 230, y);
 });
 const chCnt = Object.keys(S.chestsGot).length;
 const rank = (chCnt >= 6 && Object.keys(S.visited).length >= 9) ? 'S+ — Legend of Emberfall'
  : S.playSeconds < 420 ? 'S — Keeper of the Vale'
  : S.playSeconds < 720 ? 'A — Lantern Bearer' : 'B — Friend of Emberbrook';
 c.textAlign = 'center'; c.fillStyle = '#ffe9c4'; c.font = 'bold 24px Georgia';
 c.fillText('Rank: ' + rank, VW / 2, 596);
 c.font = '16px Georgia'; c.fillStyle = 'rgba(255,240,214,0.85)';
 c.fillText('Press Enter to keep exploring the vale freely', VW / 2, 630);
}

// ---- Screenshot staging (?shot=cover|map|boat|festival) -------------------------------
// Each shot plays the real game state forward to a representative moment:
// golden-hour village with quest + route, the parchment map, sailing at
// sunset, and the night festival. Nothing is faked — it is the live renderer.
function applyShot(name) {
 S.mode = 'play';
 S.fade = 0;
 S.visited = { village: true, stable: true };
 if (name === 'cover') {
  S.stage = 1; S.shardsGot = 2; shards[0].got = true; shards[1].got = true;
  S.coins = 64; player.hp = 6;
  S.chestsGot = { c_pine: true, c_crystal: true };
  S.waystonesLit = { w_cross: true };
  player.x = LM.village.x - 10; player.y = LM.village.y + 210; player.face = 1;
  horse.x = LM.stable.x + 125; horse.y = LM.stable.y - 25; horse.face = -1;
  elder.homeX = elder.x = LM.village.x + 95; elder.homeY = elder.y = LM.village.y + 135; elder.face = -1;
  S.timeOfDay = 0.695; S.cam.zoom = 0.80; S.cam.userZoom = 0.80;
  S.cam.x = player.x + 150; S.cam.y = player.y - 60;
  showBanner('Emberfall Vale', 'Lanterns of the Wilds');
  S.banner.dur = 999; S.banner.t = 0.9;
 } else if (name === 'map') {
  S.stage = 5; S.shardsGot = 5; shards.forEach(s => s.got = true);
  S.shrineLit = true; S.beaconsLit = [true, false, true]; S.coins = 148;
  S.visited = { village: true, stable: true, windmill: true, cave: true, observatory: true, harbor: true, lighthouse: true, shrine: true };
  S.chestsGot = { c_meadow: true, c_pine: true, c_crystal: true, c_frost: true };
  S.waystonesLit = { w_cross: true, w_wind: true, w_pine: true };
  player.x = LM.village.x; player.y = LM.village.y + 160;
  S.timeOfDay = 0.44; S.mapOpen = true;
 } else if (name === 'boat') {
  S.stage = 4; S.shardsGot = 5; shards.forEach(s => s.got = true); S.coins = 97;
  S.visited = { village: true, stable: true, windmill: true, harbor: true, lighthouse: true };
  mount = 'boat'; boat.rider = player;
  boat.x = 3350; boat.y = 2230; boat.face = 1; boat.moving = true; boat.tilt = -0.04;
  player.x = boat.x; player.y = boat.y; player.face = 1;
  S.timeOfDay = 0.715; S.cam.zoom = 0.82; S.cam.userZoom = 0.82;
  S.cam.x = 3510; S.cam.y = 2070;
  for (let k = 0; k < 14; k++) {
   particles.push({ x: boat.x - 44 - k * 14, y: boat.y + 14 + k * 7, vx: -12, vy: 10, t: k * 0.04, life: 1.4, color: 'rgba(225,248,255,0.8)', size: 4 + k * 0.15, noGrav: true });
  }
  showBanner('The Mirror Lake', 'Sail to the Shrine of the Lake');
  S.banner.dur = 999; S.banner.t = 0.9;
 } else if (name === 'festival') {
  S.stage = 7; S.shardsGot = 5; shards.forEach(s => s.got = true);
  S.shrineLit = true; S.beaconsLit = [true, true, true]; S.festival = true; S.coins = 214;
  S.visited = Object.fromEntries(LANDMARKS.map(l => [l.id, true]));
  S.chestsGot = Object.fromEntries(CHESTS.slice(0, 6).map(c => [c.id, true]));
  S.waystonesLit = Object.fromEntries(WAYSTONES.slice(0, 4).map(w => [w.id, true]));
  player.x = LM.village.x - 60; player.y = LM.village.y + 230; player.face = 1;
  horse.x = LM.stable.x + 125; horse.y = LM.stable.y - 25; horse.face = -1;
  npcs.forEach((n, i) => {
   const a = i / npcs.length * TAU;
   n.homeX = n.x = LM.village.x + Math.cos(a) * (170 + (i % 3) * 65);
   n.homeY = n.y = LM.village.y + 55 + Math.sin(a) * 115;
   n.wander = 24; n.face = n.x < LM.village.x ? 1 : -1;
  });
  S.timeOfDay = 0.965; S.cam.zoom = 0.80; S.cam.userZoom = 0.80;
  S.cam.x = LM.village.x + 40; S.cam.y = LM.village.y + 20;
  showBanner('The Lantern Festival', 'Every beacon burns — the vale glows again');
  S.banner.dur = 999; S.banner.t = 0.9;
 }
 for (let i = 0; i < 60; i++) updateAmbient(1 / 30);
 if (name === 'festival') spawnFestivalBurst();
 update(0.001);
}
if (SHOT) applyShot(SHOT);

// ---- Main loop --------------------------------------------------------------------------
let lastTs = performance.now();
function frame(ts) {
 requestAnimationFrame(frame);
 let dt = Math.min((ts - lastTs) / 1000, 0.05);
 lastTs = ts;
 update(dt);
 ctx.clearRect(0, 0, VW, VH);
 drawWorld();
 if (S.mode === 'title') drawTitle();
 else {
  drawHUD();
  if (S.mode === 'win') drawWin();
 }
 if (S.fade > 0) {
  S.fade = Math.max(0, S.fade - dt * 1.4);
  ctx.fillStyle = `rgba(8,12,20,${S.fade})`;
  ctx.fillRect(0, 0, VW, VH);
 }
}
requestAnimationFrame(frame);
