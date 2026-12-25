// Emberfall Vale — world definition: geography, biomes, roads, landmarks,
// seeded decoration and the pre-rendered painterly terrain + parchment map.
'use strict';
const WORLD_W = 5200, WORLD_H = 3800;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const dist2 = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; return dx * dx + dy * dy; };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261225);

// Value noise with smooth interpolation, a few octaves — used for biome
// edges, terrain mottling and mountain shapes so nothing looks tiled.
const NOISE_N = 256, noiseGrid = new Float32Array(NOISE_N * NOISE_N);
for (let i = 0; i < noiseGrid.length; i++) noiseGrid[i] = rng();
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const g = (i, j) => noiseGrid[((j & 255) * NOISE_N) + (i & 255)];
  return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v);
}
function fbm(x, y, oct) {
  let s = 0, amp = 0.55, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, y * f); norm += amp; amp *= 0.5; f *= 2.1; }
  return s / norm;
}
function ellipseD(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx, dy = (y - cy) / ry;
  return Math.sqrt(dx * dx + dy * dy);
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
function polyDist(px, py, pts) {
  let m = 1e9;
  for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, segDist(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return m;
}

// ---- Geography -------------------------------------------------------------
const LAKE = { x: 3650, y: 1950, rx: 980, ry: 640 };
const ISLAND = { x: 3650, y: 1950, rx: 330, ry: 225 };
const RIVER = [[2820, 2050], [2350, 2280], [1900, 2420], [1500, 2620], [1050, 2850], [620, 3000], [300, 3080]];
const BRIDGE = { x: 1500, y: 2620, r: 150 };

const LANDMARKS = [
  { id: 'village',    name: 'Emberbrook Village', x: 1550, y: 2050, icon: '⌂' },
  { id: 'windmill',   name: 'Windmill Hill',      x: 2250, y: 1350, icon: '✦' },
  { id: 'cave',       name: 'Crystal Cave',       x: 950,  y: 880,  icon: '◆' },
  { id: 'observatory',name: 'Frostpeak Observatory', x: 2750, y: 620, icon: '☾' },
  { id: 'castle',     name: 'Castle Emberfall',   x: 4450, y: 1050, icon: '♜' },
  { id: 'harbor',     name: 'Lantern Harbor',     x: 820,  y: 3150, icon: '⚓' },
  { id: 'lighthouse', name: 'The Great Lighthouse', x: 560, y: 3380, icon: '✧' },
  { id: 'shrine',     name: 'Shrine of the Lake', x: 3650, y: 1880, icon: '⛩' },
  { id: 'temple',     name: 'Sunscar Temple',     x: 4350, y: 3220, icon: '☀' },
  { id: 'stable',     name: 'Biscuit’s Stable',   x: 1850, y: 2280, icon: '♞' },
];
const LM = {}; for (const l of LANDMARKS) LM[l.id] = l;

const ROADS = [
  [[1550, 2050], [1900, 1750], [2250, 1400], [2900, 1250], [3600, 1150], [4300, 1080]],          // village→castle
  [[2250, 1400], [2450, 1050], [2680, 760]],                                                       // windmill→observatory
  [[1550, 2050], [1400, 2400], [1500, 2620], [1200, 2950], [900, 3120], [640, 3320]],              // village→harbor/lighthouse (bridge)
  [[1550, 2050], [2100, 2450], [2750, 2750], [3500, 3050], [4250, 3200]],                          // village→desert temple
  [[1550, 2050], [1300, 1600], [1080, 1150], [980, 930]],                                          // village→crystal cave
  [[1550, 2050], [1850, 2260]],                                                                    // village→stable
  [[3600, 1150], [3850, 1500], [3980, 1680]],                                                      // castle road→lake dock
  [[2750, 2750], [3050, 2450], [3220, 2280]],                                                      // temple road→south dock
];
const DOCKS = [
  { x: 4020, y: 1720, name: 'East Dock' },
  { x: 3260, y: 2330, name: 'South Dock' },
  { x: 760, y: 3220, name: 'Harbor Dock' },
];

// Terrain classification. Returns one of water|sand|grass|meadow|forest|
// snow|rock|desert. All edges are noise-warped.
function terrainAt(x, y) {
  const n = fbm(x / 420, y / 420, 3);
  const coast = 430 + 190 * Math.sin(y / 640) + (n - 0.5) * 260;
  if (x < coast) return 'water';                                            // western sea
  if (ellipseD(x, y, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry) + (n - 0.5) * 0.14 < 1 &&
      ellipseD(x, y, ISLAND.x, ISLAND.y, ISLAND.rx, ISLAND.ry) + (n - 0.5) * 0.2 > 1) return 'water';
  if (polyDist(x, y, RIVER) < 78 + (n - 0.5) * 40) return 'water';          // river
  if (x < coast + 90 || ellipseD(x, y, LAKE.x, LAKE.y, LAKE.rx + 70, LAKE.ry + 60) < 1 ||
      ellipseD(x, y, ISLAND.x, ISLAND.y, ISLAND.rx + 55, ISLAND.ry + 45) < 1) return 'sand';
  const mtn = 900 - y + (fbm(x / 500, 7.3, 3) - 0.5) * 520;
  if (mtn > 330) return 'snow';
  if (mtn > 120) return 'rock';
  if (ellipseD(x, y, 4400, 3350, 1150, 720) + (n - 0.5) * 0.25 < 1) return 'desert';
  if (ellipseD(x, y, 1150, 1050, 820, 700) < 1 || ellipseD(x, y, 4750, 1850, 620, 800) < 1 ||
      ellipseD(x, y, 2500, 900, 700, 420) < 1) return 'forest';
  if (fbm(x / 300 + 40, y / 300, 2) > 0.62) return 'meadow';
  return 'grass';
}
const isWater = (x, y) => terrainAt(x, y) === 'water';
function nearRoad(x, y, d) { for (const r of ROADS) if (polyDist(x, y, r) < d) return true; return false; }
function nearLandmark(x, y, d) { for (const l of LANDMARKS) if (dist2(x, y, l.x, l.y) < d * d) return true; return false; }

// ---- Decoration (seeded, generated once) -----------------------------------
const trees = [], rocks = [], tufts = [], flowers = [], lamps = [], fences = [];
const colliders = []; // {x,y,r}
function scatter() {
  const r = mulberry32(777);
  for (let i = 0; i < 5200; i++) {
    const x = 80 + r() * (WORLD_W - 160), y = 80 + r() * (WORLD_H - 160);
    const t = terrainAt(x, y);
    if (t === 'water' || t === 'sand') continue;
    const density = t === 'forest' ? 0.92 : t === 'snow' ? 0.4 : t === 'desert' ? 0.1 : t === 'rock' ? 0.16 : 0.34;
    if (r() > density) continue;
    if (nearRoad(x, y, 85) || nearLandmark(x, y, 240)) continue;
    let kind = 'round';
    if (t === 'forest' || t === 'snow' || t === 'rock') kind = 'pine';
    else if (t === 'desert') kind = 'palm';
    else if (dist(x, y, LM.village.x, LM.village.y) < 620 && r() < 0.45) kind = 'cherry';
    else if (r() < 0.22) kind = 'pine';
    const s = 0.8 + r() * 0.65;
    trees.push({ x, y, kind, s, hue: r(), sway: r() * TAU });
    colliders.push({ x, y: y - 4, r: 13 * s });
  }
  for (let i = 0; i < 900; i++) {
    const x = 60 + r() * (WORLD_W - 120), y = 60 + r() * (WORLD_H - 120);
    const t = terrainAt(x, y);
    if (t === 'water' || nearRoad(x, y, 60) || nearLandmark(x, y, 170)) continue;
    if (r() < (t === 'rock' || t === 'snow' ? 0.25 : 0.72)) continue;
    const s = 0.5 + r() * 1.1;
    rocks.push({ x, y, s, rot: r() * TAU, seed: r() });
    if (s > 0.85) colliders.push({ x, y, r: 20 * s });
  }
  for (let i = 0; i < 9000; i++) {
    const x = r() * WORLD_W, y = r() * WORLD_H, t = terrainAt(x, y);
    if (t === 'grass' || t === 'meadow' || t === 'forest') tufts.push({ x, y, s: 0.7 + r() * 0.8, ph: r() * TAU });
    if ((t === 'meadow' || t === 'grass') && r() < 0.5)
      flowers.push({ x, y, c: ['#ffd166', '#ff8fab', '#cdb4ff', '#ffffff', '#ff9770'][Math.floor(r() * 5)], ph: r() * TAU });
  }
  // Lantern posts along the roads — they glow at dusk and mark the routes.
  for (const road of ROADS) {
    let acc = 0;
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = dist(ax, ay, bx, by), steps = Math.floor(len / 330);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1), x = lerp(ax, bx, t), y = lerp(ay, by, t);
        const px = -(by - ay) / len, py = (bx - ax) / len, side = (acc++ % 2 ? 1 : -1) * 52;
        if (!isWater(x + px * side, y + py * side)) lamps.push({ x: x + px * side, y: y + py * side });
      }
    }
  }
}
scatter();

// Houses: hand-placed village + harbor rows (roof colours vary).
const houses = [];
(function placeHouses() {
  const r = mulberry32(42);
  const roofs = ['#b5523c', '#a03d2d', '#c96f4a', '#7d5a80', '#3f6d8e', '#b5523c'];
  const spots = [
    [1380, 1920], [1520, 1880], [1680, 1930], [1330, 2080], [1720, 2100], [1450, 2210], [1640, 2220], [1560, 2040],
    [900, 3020], [1030, 3080], [860, 3180], [990, 3260], [1120, 3180],
    [4180, 1180], [4620, 1200], [2400, 1520], [2050, 1240],
  ];
  for (const [x, y] of spots) {
    const w = 104 + r() * 46, h = 78 + r() * 26;
    houses.push({ x, y, w, h, roof: roofs[Math.floor(r() * roofs.length)], wall: ['#f3e2c2', '#eed9b8', '#e8d3ae'][Math.floor(r() * 3)], seed: r() });
    colliders.push({ x, y: y + 6, r: w * 0.42 });
  }
})();

// ---- Pre-rendered terrain (half resolution, painterly upscale) -------------
const TERRAIN_SCALE = 0.5;
const terrainCanvas = document.createElement('canvas');
terrainCanvas.width = WORLD_W * TERRAIN_SCALE; terrainCanvas.height = WORLD_H * TERRAIN_SCALE;
const PALETTE = {
  water: ['#1d5f7a', '#226a86', '#1a5670'], sand: ['#ecd9a8', '#e6cf97', '#f2e2b6'],
  grass: ['#6fae4e', '#77b657', '#67a348'], meadow: ['#84c05c', '#8ec868', '#7ab554'],
  forest: ['#4e8a42', '#548f47', '#477f3c'], snow: ['#eef4f8', '#e2edf4', '#f6fafc'],
  rock: ['#8d8a84', '#7e7b74', '#9a968e'], desert: ['#e8c07d', '#e2b66e', '#efca8d'],
};
function paintTerrain() {
  const c = terrainCanvas.getContext('2d');
  c.scale(TERRAIN_SCALE, TERRAIN_SCALE);
  const step = 10;
  for (let y = 0; y < WORLD_H; y += step) {
    for (let x = 0; x < WORLD_W; x += step) {
      const t = terrainAt(x + step / 2, y + step / 2);
      const cols = PALETTE[t];
      const n = fbm(x / 260 + 90, y / 260, 2);
      c.fillStyle = cols[n < 0.42 ? 0 : n < 0.6 ? 1 : 2];
      c.fillRect(x - 1, y - 1, step + 2, step + 2);
    }
  }
  // Soft biome blending blobs.
  const r = mulberry32(99);
  for (let i = 0; i < 2600; i++) {
    const x = r() * WORLD_W, y = r() * WORLD_H, t = terrainAt(x, y);
    c.globalAlpha = 0.10 + r() * 0.12;
    c.fillStyle = PALETTE[t][Math.floor(r() * 3)];
    c.beginPath(); c.ellipse(x, y, 40 + r() * 130, 26 + r() * 80, r() * TAU, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  // Water depth shading + sparkle flecks.
  const grad = c.createRadialGradient(LAKE.x, LAKE.y, 80, LAKE.x, LAKE.y, LAKE.rx);
  grad.addColorStop(0, 'rgba(10,50,80,0.35)'); grad.addColorStop(1, 'rgba(10,50,80,0)');
  c.fillStyle = grad; c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(190,235,255,0.5)';
  for (let i = 0; i < 1500; i++) {
    const x = r() * WORLD_W, y = r() * WORLD_H;
    if (terrainAt(x, y) === 'water') c.fillRect(x, y, 10 + r() * 22, 2.2);
  }
  // Shore foam where sand meets water.
  c.fillStyle = 'rgba(255,255,255,0.55)';
  for (let y = 0; y < WORLD_H; y += 12) for (let x = 0; x < WORLD_W; x += 12) {
    if (terrainAt(x, y) === 'sand' && (isWater(x - 26, y) || isWater(x + 26, y) || isWater(x, y - 26) || isWater(x, y + 26)))
      c.fillRect(x - 5, y - 2, 11, 3.4);
  }
  // Roads: dark underlay, sandy top, worn centre line, stone speckles.
  const drawRoad = (width, style) => {
    c.strokeStyle = style; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const road of ROADS) {
      c.beginPath(); c.moveTo(road[0][0], road[0][1]);
      for (let i = 1; i < road.length - 1; i++) {
        const mx = (road[i][0] + road[i + 1][0]) / 2, my = (road[i][1] + road[i + 1][1]) / 2;
        c.quadraticCurveTo(road[i][0], road[i][1], mx, my);
      }
      c.lineTo(road[road.length - 1][0], road[road.length - 1][1]); c.stroke();
    }
  };
  drawRoad(56, 'rgba(96,72,44,0.55)');
  drawRoad(46, '#d9bd8a');
  drawRoad(34, '#e3c996');
  c.fillStyle = 'rgba(150,118,74,0.6)';
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const len = dist(road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]);
    for (let d = 0; d < len; d += 26) {
      const t = d / len, x = lerp(road[i][0], road[i + 1][0], t) + (r() - 0.5) * 30;
      const y = lerp(road[i][1], road[i + 1][1], t) + (r() - 0.5) * 30;
      c.beginPath(); c.ellipse(x, y, 3 + r() * 5, 2 + r() * 3, r() * TAU, 0, TAU); c.fill();
    }
  }
  // Village + harbor plazas.
  for (const [px, py, pr] of [[LM.village.x, LM.village.y, 210], [920, 3130, 170], [LM.castle.x, LM.castle.y + 130, 190]]) {
    c.fillStyle = '#dcc08e'; c.beginPath(); c.ellipse(px, py, pr, pr * 0.72, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(140,108,64,0.5)'; c.lineWidth = 4;
    for (let ring = 0.35; ring < 1; ring += 0.22) { c.beginPath(); c.ellipse(px, py, pr * ring, pr * 0.72 * ring, 0, 0, TAU); c.stroke(); }
  }
  // Bridge over the river.
  c.save(); c.translate(BRIDGE.x, BRIDGE.y); c.rotate(0.62);
  c.fillStyle = '#8a6238'; c.fillRect(-150, -34, 300, 68);
  c.fillStyle = '#a67c48';
  for (let x = -146; x < 146; x += 24) c.fillRect(x, -30, 19, 60);
  c.fillStyle = '#6e4c28'; c.fillRect(-150, -40, 300, 9); c.fillRect(-150, 31, 300, 9);
  c.restore();
  // Docks.
  for (const d of DOCKS) {
    c.save(); c.translate(d.x, d.y); c.rotate(d.x > 2000 ? 2.5 : 0.5);
    c.fillStyle = '#8a6238'; c.fillRect(-14, -90, 28, 180);
    c.fillStyle = '#a67c48'; for (let y = -86; y < 86; y += 22) c.fillRect(-12, y, 24, 17);
    c.restore();
  }
}
paintTerrain();

// Parchment map (full-screen map + minimap source), painted once.
const mapCanvas = document.createElement('canvas');
mapCanvas.width = 1040; mapCanvas.height = 760;
function paintMap() {
  const c = mapCanvas.getContext('2d');
  const sx = mapCanvas.width / WORLD_W, sy = mapCanvas.height / WORLD_H;
  c.fillStyle = '#e9d8ae'; c.fillRect(0, 0, mapCanvas.width, mapCanvas.height);
  const step = 16;
  const mapPal = { water: '#7fb6c9', sand: '#eeddab', grass: '#a9c47e', meadow: '#b7cf8c', forest: '#7ba05f', snow: '#f4f7f5', rock: '#b3a894', desert: '#eac98d' };
  for (let y = 0; y < WORLD_H; y += step) for (let x = 0; x < WORLD_W; x += step) {
    c.fillStyle = mapPal[terrainAt(x + 13, y + 13)];
    c.fillRect(x * sx - 1, y * sy - 1, step * sx + 2, step * sy + 2);
  }
  c.strokeStyle = 'rgba(122,90,50,0.85)'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  c.setLineDash([7, 5]);
  for (const road of ROADS) {
    c.beginPath(); c.moveTo(road[0][0] * sx, road[0][1] * sy);
    for (const p of road.slice(1)) c.lineTo(p[0] * sx, p[1] * sy);
    c.stroke();
  }
  c.setLineDash([]);
  // Map decorations: mountain peaks, pine forests, sea waves.
  const dr = mulberry32(60606);
  for (let i = 0; i < 900; i++) {
    const x = dr() * WORLD_W, y = dr() * WORLD_H, t = terrainAt(x, y);
    const mx2 = x * sx, my2 = y * sy;
    if (t === 'snow' || t === 'rock') {
      c.strokeStyle = 'rgba(110,100,88,0.75)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(mx2 - 9, my2 + 6); c.lineTo(mx2, my2 - 9); c.lineTo(mx2 + 9, my2 + 6); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.beginPath(); c.moveTo(mx2 - 3.4, my2 - 3.6); c.lineTo(mx2, my2 - 9); c.lineTo(mx2 + 3.4, my2 - 3.6); c.closePath(); c.fill();
    } else if (t === 'forest') {
      c.fillStyle = 'rgba(62,102,52,0.8)';
      c.beginPath(); c.moveTo(mx2, my2 - 8); c.lineTo(mx2 + 5.4, my2 + 5); c.lineTo(mx2 - 5.4, my2 + 5); c.closePath(); c.fill();
    } else if (t === 'water' && dr() < 0.4) {
      c.strokeStyle = 'rgba(240,250,255,0.55)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(mx2 - 8, my2); c.quadraticCurveTo(mx2, my2 - 4, mx2 + 8, my2); c.stroke();
    } else if (t === 'desert' && dr() < 0.5) {
      c.strokeStyle = 'rgba(190,150,84,0.7)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(mx2 - 12, my2); c.quadraticCurveTo(mx2, my2 - 6, mx2 + 12, my2); c.stroke();
    }
  }
  // Compass rose + border flourishes.
  c.strokeStyle = '#8a6a3c'; c.lineWidth = 5; c.strokeRect(8, 8, mapCanvas.width - 16, mapCanvas.height - 16);
  c.lineWidth = 1.6; c.strokeRect(20, 20, mapCanvas.width - 40, mapCanvas.height - 40);
  const cx = mapCanvas.width - 86, cy = 86;
  c.save(); c.translate(cx, cy); c.fillStyle = '#8a6a3c';
  for (let i = 0; i < 8; i++) {
    c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, -44); c.lineTo(7, 0); c.lineTo(-7, 0); c.closePath();
    c.globalAlpha = i % 2 ? 0.45 : 0.9; c.fill();
  }
  c.restore(); c.globalAlpha = 1;
  c.fillStyle = '#6d5228'; c.font = 'bold 24px Georgia'; c.textAlign = 'center';
  c.fillText('N', cx, cy - 54);
  c.font = 'italic 30px Georgia'; c.fillText('~ Emberfall Vale ~', mapCanvas.width / 2, 52);
}
paintMap();
