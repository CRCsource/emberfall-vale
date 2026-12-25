// Emberfall Vale — all canvas painting: trees, houses, landmark structures,
// characters, animals, vehicles and HUD widgets. Everything is drawn with
// paths and gradients; there are no image assets.
'use strict';
function shadow(c, x, y, rx, ry, a) {
 c.fillStyle = `rgba(20,35,25,${a == null ? 0.25 : a})`;
 c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
}
function roundRect(c, x, y, w, h, r) {
 c.beginPath();
 c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
 c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function labelPill(c, x, y, text, opts) {
 opts = opts || {};
 c.font = `${opts.bold ? 'bold ' : ''}${opts.size || 15}px Georgia`;
 const w = c.measureText(text).width + 22;
 c.fillStyle = opts.bg || 'rgba(24,30,38,0.72)';
 roundRect(c, x - w / 2, y - 15, w, 27, 13); c.fill();
 c.strokeStyle = 'rgba(255,214,150,0.55)'; c.lineWidth = 1.2; c.stroke();
 c.fillStyle = opts.fg || '#ffe9c4'; c.textAlign = 'center'; c.textBaseline = 'middle';
 c.fillText(text, x, y - 1);
}

function drawTree(c, t, time, wind) {
 const sway = Math.sin(time * 1.1 + t.sway) * 2.2 * wind;
 shadow(c, t.x + 14 * t.s, t.y + 6, 30 * t.s, 10 * t.s, 0.22);
 c.save(); c.translate(t.x, t.y); c.scale(t.s, t.s);
 if (t.kind === 'pine') {
  c.fillStyle = '#6b4a2f'; c.fillRect(-4, -16, 8, 18);
  const greens = ['#265d36', '#2f6f44', '#398050'];
  for (let i = 0; i < 3; i++) {
   const w = 34 - i * 8, top = -78 + i * 22, bot = -18 + i * 4;
   c.fillStyle = greens[i];
   c.beginPath(); c.moveTo(sway * (i + 1) * 0.5, top);
   c.quadraticCurveTo(w, bot - 14, w * 0.82, bot);
   c.quadraticCurveTo(0, bot + 7, -w * 0.82, bot);
   c.quadraticCurveTo(-w, bot - 14, sway * (i + 1) * 0.5, top); c.fill();
  }
  if (t.y < 1050) {
   c.fillStyle = 'rgba(244,250,255,0.78)';
   c.beginPath(); c.ellipse(sway * 1.4, -71, 10, 5.5, 0, 0, TAU);
   c.ellipse(sway * 0.8 - 8, -48, 8, 3.8, -0.2, 0, TAU); c.fill();
  }
 } else if (t.kind === 'palm') {
  c.strokeStyle = '#8a6238'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -34, 20 + sway, -58); c.stroke();
  c.strokeStyle = '#3f9e57'; c.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
   const a = (i / 7) * TAU + 0.4;
   c.beginPath(); c.moveTo(20 + sway, -58);
   c.quadraticCurveTo(20 + sway + Math.cos(a) * 30, -58 + Math.sin(a) * 16 - 12,
    20 + sway + Math.cos(a) * 46, -58 + Math.sin(a) * 26 + 8); c.stroke();
  }
  c.fillStyle = '#c98a3d';
  c.beginPath(); c.arc(14 + sway, -52, 5, 0, TAU); c.arc(26 + sway, -50, 5, 0, TAU); c.fill();
 } else {
  c.fillStyle = '#75502f';
  c.beginPath(); c.moveTo(-5, 2); c.quadraticCurveTo(-3, -26, -9, -38); c.lineTo(-2, -40);
  c.quadraticCurveTo(0, -28, 3, -42); c.lineTo(9, -38); c.quadraticCurveTo(5, -24, 6, 2); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(54,34,18,0.45)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-1, -4); c.lineTo(-1, -24); c.moveTo(3, -8); c.lineTo(2, -30); c.stroke();
  const cols = t.kind === 'cherry'
   ? ['#ef9bba', '#f7bed4', '#e38dae', '#fde0eb']
   : ['#33783b', '#449247', '#2b6733', '#60b058'];
  const blobs = [[0, -66, 30], [-24, -48, 22], [24, -50, 23], [-8, -84, 21], [14, -80, 19]];
  c.fillStyle = 'rgba(18,38,24,0.22)';
  c.beginPath(); c.ellipse(4, -44, 30, 14, 0, 0, TAU); c.fill();
  blobs.forEach((b, i) => {
   c.fillStyle = cols[i % cols.length];
   c.beginPath(); c.arc(b[0] + sway * (i % 2 ? 1 : 0.6), b[1], b[2], 0, TAU); c.fill();
  });
  c.fillStyle = 'rgba(255,248,210,0.22)';
  c.beginPath(); c.arc(-11 + sway, -78, 16, 0, TAU); c.fill();
  if (t.kind === 'cherry') {
   c.fillStyle = 'rgba(255,214,231,0.9)';
   for (let i = 0; i < 7; i++) {
    const px = Math.sin(t.sway * 9 + i * 2.4) * 30, py = -60 + Math.cos(i * 3.1) * 22 + ((time * 14 + i * 17) % 34);
    c.beginPath(); c.ellipse(px, py, 3.4, 2.2, i, 0, TAU); c.fill();
   }
  } else if (t.hue > 0.72) { // fruit tree
   c.fillStyle = '#e4572e';
   for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.sin(i * 2.7 + t.sway) * 26, -58 + Math.cos(i * 1.9) * 20, 3.6, 0, TAU); c.fill(); }
  }
 }
 c.restore();
}
function drawRock(c, r) {
 shadow(c, r.x + 8 * r.s, r.y + 5, 24 * r.s, 8 * r.s, 0.2);
 c.save(); c.translate(r.x, r.y); c.scale(r.s, r.s); c.rotate(r.rot * 0.15);
 c.fillStyle = '#8f8c85';
 c.beginPath();
 c.moveTo(-24, 6); c.lineTo(-16, -14); c.lineTo(-2, -24); c.lineTo(16, -16); c.lineTo(25, 4); c.lineTo(10, 10); c.closePath(); c.fill();
 c.fillStyle = '#a5a29a';
 c.beginPath(); c.moveTo(-16, -14); c.lineTo(-2, -24); c.lineTo(8, -8); c.lineTo(-6, 2); c.closePath(); c.fill();
 c.fillStyle = 'rgba(90,140,80,0.55)';
 c.beginPath(); c.ellipse(-8, -13, 9, 4.5, -0.4, 0, TAU); c.fill();
 c.restore();
}
function drawHouse(c, h, time, night) {
 const { x, y, w } = h, hh = h.h;
 shadow(c, x + 16, y + hh * 0.42, w * 0.62, 16, 0.28);
 c.fillStyle = h.wall; c.fillRect(x - w / 2, y - hh * 0.4, w, hh * 0.85);
 c.fillStyle = '#7e766b'; c.fillRect(x - w / 2 - 2, y + hh * 0.34, w + 4, hh * 0.12);
 c.fillStyle = 'rgba(98,68,42,0.42)';
 for (let i = 0; i < 5; i++) c.fillRect(x - w / 2 + 6 + i * (w / 5), y - hh * 0.4, 3, hh * 0.75);
 c.fillStyle = 'rgba(40,22,12,0.28)'; c.fillRect(x - w / 2, y - hh * 0.4, w, 9);
 // Roof with ridge shading.
 c.fillStyle = h.roof;
 c.beginPath();
 c.moveTo(x - w / 2 - 14, y - hh * 0.36); c.lineTo(x, y - hh * 0.36 - w * 0.42);
 c.lineTo(x + w / 2 + 14, y - hh * 0.36); c.closePath(); c.fill();
 c.fillStyle = 'rgba(255,255,255,0.16)';
 c.beginPath(); c.moveTo(x - w / 2 - 14, y - hh * 0.36); c.lineTo(x, y - hh * 0.36 - w * 0.42);
 c.lineTo(x, y - hh * 0.36); c.closePath(); c.fill();
 c.strokeStyle = 'rgba(60,30,20,0.35)'; c.lineWidth = 2;
 for (let i = 1; i < 4; i++) {
  const t = i / 4, ry = y - hh * 0.36 - w * 0.42 * (1 - t);
  c.beginPath(); c.moveTo(x - (w / 2 + 14) * t, ry + w * 0.42 * t * 0); c.lineTo(x + (w / 2 + 14) * t, ry); c.stroke();
 }
 // Chimney + smoke.
 const chx = x + w * 0.28, chy = y - hh * 0.36 - w * 0.3;
 c.fillStyle = '#9a7a63'; c.fillRect(chx - 7, chy - 16, 14, 24);
 c.fillStyle = 'rgba(240,240,245,0.5)';
 for (let i = 0; i < 3; i++) {
  const p = ((time * 0.35 + h.seed + i / 3) % 1);
  c.globalAlpha = 0.4 * (1 - p);
  c.beginPath(); c.arc(chx + p * 22, chy - 24 - p * 42, 6 + p * 11, 0, TAU); c.fill();
 }
 c.globalAlpha = 1;
 // Door + windows (warm at night).
 c.fillStyle = '#6e4c28'; roundRect(c, x - 11, y + hh * 0.45 - 36, 22, 36, 9); c.fill();
 c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x + 6, y + hh * 0.45 - 18, 2.6, 0, TAU); c.fill();
 for (const wx of [x - w * 0.32, x + w * 0.32]) {
  c.fillStyle = night > 0.25 ? '#ffca6a' : '#bfe3ee';
  c.fillRect(wx - 10, y - hh * 0.12, 20, 22);
  c.strokeStyle = '#6e4c28'; c.lineWidth = 2.4; c.strokeRect(wx - 10, y - hh * 0.12, 20, 22);
  c.beginPath(); c.moveTo(wx, y - hh * 0.12); c.lineTo(wx, y - hh * 0.12 + 22); c.stroke();
  if (night > 0.25) {
   const g = c.createRadialGradient(wx, y, 2, wx, y, 44);
   g.addColorStop(0, `rgba(255,190,90,${0.35 * night})`); g.addColorStop(1, 'rgba(255,190,90,0)');
   c.fillStyle = g; c.beginPath(); c.arc(wx, y, 44, 0, TAU); c.fill();
  }
 }
 // Flower boxes.
 c.fillStyle = '#7a4a2a'; c.fillRect(x - w * 0.32 - 12, y - hh * 0.12 + 22, 24, 6);
 c.fillRect(x + w * 0.32 - 12, y - hh * 0.12 + 22, 24, 6);
 c.fillStyle = '#ff8fab';
 for (let i = 0; i < 4; i++) {
  c.beginPath(); c.arc(x - w * 0.32 - 8 + i * 6, y - hh * 0.12 + 21, 2.6, 0, TAU);
  c.arc(x + w * 0.32 - 8 + i * 6, y - hh * 0.12 + 21, 2.6, 0, TAU); c.fill();
 }
}
function drawLamp(c, l, night, time) {
 c.strokeStyle = '#4a3b2a'; c.lineWidth = 4; c.lineCap = 'round';
 c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x, l.y - 44); c.stroke();
 const flick = 0.9 + Math.sin(time * 7 + l.x) * 0.1;
 if (night > 0.08) {
  const g = c.createRadialGradient(l.x, l.y - 50, 2, l.x, l.y - 50, 66);
  g.addColorStop(0, `rgba(255,196,96,${0.55 * night * flick})`); g.addColorStop(1, 'rgba(255,196,96,0)');
  c.fillStyle = g; c.beginPath(); c.arc(l.x, l.y - 50, 66, 0, TAU); c.fill();
 }
 c.fillStyle = '#3a2f22'; roundRect(c, l.x - 8, l.y - 62, 16, 20, 4); c.fill();
 c.fillStyle = night > 0.08 ? '#ffd98a' : '#cfd8dc';
 roundRect(c, l.x - 5, l.y - 59, 10, 14, 3); c.fill();
}

// ---- Landmark structures ----------------------------------------------------
function drawWindmill(c, x, y, time, night) {
 shadow(c, x + 30, y + 14, 86, 22, 0.25);
 c.fillStyle = '#e9dcc0';
 c.beginPath(); c.moveTo(x - 46, y + 60); c.lineTo(x - 30, y - 130); c.lineTo(x + 30, y - 130); c.lineTo(x + 46, y + 60); c.closePath(); c.fill();
 c.fillStyle = 'rgba(150,120,80,0.35)';
 c.beginPath(); c.moveTo(x, y - 130); c.lineTo(x + 30, y - 130); c.lineTo(x + 46, y + 60); c.lineTo(x, y + 60); c.closePath(); c.fill();
 c.fillStyle = '#a03d2d';
 c.beginPath(); c.moveTo(x - 40, y - 128); c.lineTo(x, y - 186); c.lineTo(x + 40, y - 128); c.closePath(); c.fill();
 c.fillStyle = '#6e4c28'; roundRect(c, x - 13, y + 18, 26, 42, 11); c.fill();
 c.fillStyle = night > 0.25 ? '#ffca6a' : '#bfe3ee'; c.fillRect(x - 9, y - 92, 18, 24);
 c.strokeStyle = '#6e4c28'; c.lineWidth = 3; c.strokeRect(x - 9, y - 92, 18, 24);
 // Rotating sails.
 c.save(); c.translate(x, y - 148); c.rotate(time * 0.45);
 for (let i = 0; i < 4; i++) {
  c.rotate(TAU / 4);
  c.strokeStyle = '#7a5a36'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -118); c.stroke();
  c.fillStyle = 'rgba(250,243,224,0.95)';
  c.beginPath(); c.moveTo(4, -30); c.lineTo(34, -44); c.lineTo(34, -112); c.lineTo(4, -104); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(122,90,54,0.6)'; c.lineWidth = 2; c.stroke();
 }
 c.fillStyle = '#5a4028'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
 c.restore();
}
function drawLighthouse(c, x, y, time, night) {
 shadow(c, x + 26, y + 16, 70, 20, 0.28);
 c.fillStyle = '#7e7b74';
 c.beginPath(); c.ellipse(x, y + 58, 74, 30, 0, 0, TAU); c.fill();
 for (let i = 0; i < 5; i++) {
  const t0 = i / 5, t1 = (i + 1) / 5;
  const w0 = lerp(44, 28, t0), w1 = lerp(44, 28, t1);
  const y0 = lerp(y + 56, y - 190, t0), y1 = lerp(y + 56, y - 190, t1);
  c.fillStyle = i % 2 ? '#c0392b' : '#f5efe2';
  c.beginPath(); c.moveTo(x - w0, y0); c.lineTo(x - w1, y1); c.lineTo(x + w1, y1); c.lineTo(x + w0, y0); c.closePath(); c.fill();
 }
 c.fillStyle = '#3a3f4a'; c.fillRect(x - 36, y - 204, 72, 14);
 c.fillStyle = '#ffe9a8'; c.fillRect(x - 20, y - 236, 40, 34);
 c.strokeStyle = '#3a3f4a'; c.lineWidth = 4; c.strokeRect(x - 20, y - 236, 40, 34);
 c.fillStyle = '#c0392b';
 c.beginPath(); c.moveTo(x - 30, y - 236); c.lineTo(x, y - 272); c.lineTo(x + 30, y - 236); c.closePath(); c.fill();
 c.fillStyle = '#5a4028'; roundRect(c, x - 11, y + 20, 22, 38, 9); c.fill();
 if (night > 0.05) {
  const a = time * 0.5;
  for (const dir of [0, Math.PI]) {
   const g = c.createRadialGradient(x, y - 219, 4, x, y - 219, 460);
   g.addColorStop(0, `rgba(255,236,170,${0.4 * night})`); g.addColorStop(1, 'rgba(255,236,170,0)');
   c.fillStyle = g;
   c.beginPath(); c.moveTo(x, y - 219);
   c.arc(x, y - 219, 460, a + dir - 0.16, a + dir + 0.16); c.closePath(); c.fill();
  }
  const g2 = c.createRadialGradient(x, y - 219, 2, x, y - 219, 90);
  g2.addColorStop(0, `rgba(255,240,190,${0.8 * night})`); g2.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = g2; c.beginPath(); c.arc(x, y - 219, 90, 0, TAU); c.fill();
 }
}
function drawCastle(c, x, y, time, night) {
 shadow(c, x + 40, y + 90, 230, 40, 0.28);
 c.fillStyle = '#9aa0a8'; c.fillRect(x - 170, y - 60, 340, 150);
 c.fillStyle = '#878e98'; c.fillRect(x - 170, y + 30, 340, 60);
 c.fillStyle = 'rgba(70,76,88,0.5)';
 for (let i = 0; i < 9; i++) c.fillRect(x - 170 + i * 42, y - 84, 26, 26);
 const tower = (tx, th, tw) => {
  c.fillStyle = '#a7adb6'; c.fillRect(tx - tw / 2, y + 90 - th, tw, th);
  c.fillStyle = '#939aa4'; c.fillRect(tx, y + 90 - th, tw / 2, th);
  c.fillStyle = '#5d4a7a';
  c.beginPath(); c.moveTo(tx - tw / 2 - 12, y + 90 - th); c.lineTo(tx, y + 90 - th - 84); c.lineTo(tx + tw / 2 + 12, y + 90 - th); c.closePath(); c.fill();
  c.strokeStyle = '#4a3b2a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(tx, y + 90 - th - 84); c.lineTo(tx, y + 90 - th - 116); c.stroke();
  const wv = Math.sin(time * 4 + tx) * 5;
  c.fillStyle = '#c0392b';
  c.beginPath(); c.moveTo(tx, y + 90 - th - 116);
  c.quadraticCurveTo(tx + 22, y + 90 - th - 112 + wv, tx + 42, y + 90 - th - 104 + wv);
  c.quadraticCurveTo(tx + 20, y + 90 - th - 98, tx, y + 90 - th - 94); c.closePath(); c.fill();
  c.fillStyle = night > 0.25 ? '#ffca6a' : '#33414f';
  c.fillRect(tx - 7, y + 90 - th + 42, 14, 24);
 };
 tower(x - 185, 300, 86); tower(x + 185, 300, 86); tower(x, 392, 112);
 // Gate + portcullis + rose window + braziers + banners.
 c.fillStyle = '#4a3b2a'; roundRect(c, x - 34, y + 18, 68, 74, 30); c.fill();
 c.strokeStyle = 'rgba(200,205,215,0.7)'; c.lineWidth = 3;
 for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 13, y + 26); c.lineTo(x + i * 13, y + 90); c.stroke(); }
 c.fillStyle = night > 0.2 ? '#ffbe66' : '#5878a8';
 c.beginPath(); c.arc(x, y - 128, 17, 0, TAU); c.fill();
 c.strokeStyle = '#ffd166'; c.lineWidth = 2.6; c.stroke();
 for (const fx of [x - 54, x + 54]) {
  c.fillStyle = '#4a3b2a'; c.fillRect(fx - 7, y + 58, 14, 24);
  c.fillStyle = '#ff9d3c'; c.beginPath(); c.ellipse(fx, y + 52, 7, 11 + Math.sin(time * 8 + fx) * 2, 0, 0, TAU); c.fill();
 }
 for (const bx of [x - 96, x + 96]) {
  c.fillStyle = '#7d2a3a'; c.fillRect(bx - 17, y - 44, 34, 86);
  c.beginPath(); c.moveTo(bx - 17, y + 42); c.lineTo(bx, y + 26); c.lineTo(bx + 17, y + 42); c.closePath(); c.fill();
  c.fillStyle = '#ffd166'; c.font = '24px Georgia'; c.textAlign = 'center'; c.fillText('✦', bx, y + 2);
 }
 c.fillStyle = night > 0.25 ? '#ffca6a' : '#33414f';
 for (const wx of [x - 130, x - 60, x + 60, x + 130]) c.fillRect(wx - 8, y - 26, 16, 26);
}
function drawObservatory(c, x, y, time, night) {
 shadow(c, x + 30, y + 70, 130, 28, 0.3);
 c.fillStyle = '#8f97a3'; c.fillRect(x - 78, y - 40, 156, 112);
 c.fillStyle = '#7c8491'; c.fillRect(x, y - 40, 78, 112);
 const dome = c.createLinearGradient(x - 84, y - 150, x + 84, y - 40);
 dome.addColorStop(0, '#c8d4de'); dome.addColorStop(0.55, '#93a7b8'); dome.addColorStop(1, '#6d8296');
 c.fillStyle = dome;
 c.beginPath(); c.arc(x, y - 40, 84, Math.PI, 0); c.closePath(); c.fill();
 c.strokeStyle = 'rgba(60,80,100,0.5)'; c.lineWidth = 2.4;
 for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(x, y - 40, 84, Math.PI + (i + 2.5) * 0.42, Math.PI + (i + 2.5) * 0.42 + 0.02); c.stroke(); }
 // Telescope poking from the slit.
 c.save(); c.translate(x + 30, y - 104); c.rotate(-0.62 + Math.sin(time * 0.3) * 0.05);
 c.fillStyle = '#b08a3e'; roundRect(c, -8, -86, 16, 96, 7); c.fill();
 c.fillStyle = '#8a6a2c'; c.fillRect(-11, -92, 22, 14);
 c.fillStyle = '#aee6ff'; c.beginPath(); c.ellipse(0, -92, 9, 4, 0, 0, TAU); c.fill();
 c.restore();
 c.fillStyle = '#4a3b2a'; roundRect(c, x - 13, y + 30, 26, 42, 11); c.fill();
 c.fillStyle = night > 0.25 ? '#ffca6a' : '#bfe3ee';
 c.fillRect(x - 56, y - 14, 20, 26); c.fillRect(x + 36, y - 14, 20, 26);
}
function drawTemple(c, x, y, time) {
 shadow(c, x + 34, y + 84, 220, 36, 0.26);
 c.fillStyle = '#d9bd8a'; c.fillRect(x - 200, y + 40, 400, 44);
 c.fillStyle = '#c9a96e'; c.fillRect(x - 176, y + 14, 352, 28);
 for (let i = 0; i < 6; i++) {
  const px = x - 160 + i * 64, broken = (i === 1 || i === 4);
  const ph = broken ? 66 + (i * 23) % 40 : 168;
  c.fillStyle = '#e6cf9e'; c.fillRect(px - 13, y + 14 - ph, 26, ph);
  c.fillStyle = 'rgba(150,115,64,0.45)'; c.fillRect(px + 3, y + 14 - ph, 10, ph);
  c.fillStyle = '#d9bd8a'; c.fillRect(px - 18, y + 14 - ph - 12, 36, 13);
  if (broken) { c.fillStyle = '#cbb27f'; c.save(); c.translate(px + 30, y + 62); c.rotate(0.5); c.fillRect(-12, -8, 46, 17); c.restore(); }
 }
 c.fillStyle = '#e0c48e';
 c.beginPath(); c.moveTo(x - 196, y - 166); c.lineTo(x, y - 232); c.lineTo(x + 196, y - 166); c.closePath(); c.fill();
 c.fillStyle = '#c0392b'; c.beginPath(); c.arc(x, y - 182, 21, 0, TAU); c.fill();
 c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x, y - 182, 13, 0, TAU); c.fill();
 // Inner shrine glow.
 const g = c.createRadialGradient(x, y - 30, 4, x, y - 30, 120);
 g.addColorStop(0, `rgba(255,180,80,${0.4 + Math.sin(time * 2.4) * 0.1})`); g.addColorStop(1, 'rgba(255,180,80,0)');
 c.fillStyle = g; c.beginPath(); c.arc(x, y - 30, 120, 0, TAU); c.fill();
 c.fillStyle = '#8a5a2c'; c.fillRect(x - 30, y - 64, 60, 78);
 c.fillStyle = '#ffb347'; c.beginPath(); c.arc(x, y - 30, 13 + Math.sin(time * 3) * 2, 0, TAU); c.fill();
}
function drawShrine(c, x, y, time, night, lit) {
 shadow(c, x + 24, y + 66, 150, 30, 0.26);
 // Torii gate.
 c.fillStyle = '#b03a2e';
 c.fillRect(x - 92, y - 66, 17, 132); c.fillRect(x + 75, y - 66, 17, 132);
 c.beginPath();
 c.moveTo(x - 128, y - 96); c.quadraticCurveTo(x, y - 122, x + 128, y - 96);
 c.lineTo(x + 118, y - 74); c.quadraticCurveTo(x, y - 98, x - 118, y - 74); c.closePath(); c.fill();
 c.fillRect(x - 104, y - 52, 208, 13);
 c.fillStyle = '#8e2f24'; c.fillRect(x - 7, y - 98, 14, 46);
 // Stone lanterns + altar.
 for (const lx of [x - 140, x + 140]) {
  c.fillStyle = '#9a968e'; c.fillRect(lx - 6, y + 8, 12, 42);
  c.fillRect(lx - 15, y - 16, 30, 26);
  c.beginPath(); c.moveTo(lx - 21, y - 16); c.lineTo(lx, y - 34); c.lineTo(lx + 21, y - 16); c.closePath(); c.fill();
  if (lit || night > 0.2) {
   const g = c.createRadialGradient(lx, y - 3, 2, lx, y - 3, 60);
   g.addColorStop(0, 'rgba(255,196,96,0.65)'); g.addColorStop(1, 'rgba(255,196,96,0)');
   c.fillStyle = g; c.beginPath(); c.arc(lx, y - 3, 60, 0, TAU); c.fill();
   c.fillStyle = '#ffd98a'; c.fillRect(lx - 8, y - 11, 16, 16);
  }
 }
 c.fillStyle = '#8f8c85'; c.fillRect(x - 44, y + 26, 88, 30);
 c.fillStyle = '#a5a29a'; c.fillRect(x - 54, y + 16, 108, 13);
 if (lit) {
  const fl = 1 + Math.sin(time * 6) * 0.16;
  const g = c.createRadialGradient(x, y - 6, 2, x, y - 6, 130);
  g.addColorStop(0, 'rgba(255,190,90,0.75)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y - 6, 130, 0, TAU); c.fill();
  c.fillStyle = '#ff9d3c';
  c.beginPath(); c.ellipse(x, y - 8, 13 * fl, 24 * fl, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffe29a';
  c.beginPath(); c.ellipse(x, y - 4, 7 * fl, 14 * fl, 0, 0, TAU); c.fill();
 }
 // Cherry trees flanking.
 drawTree(c, { x: x - 210, y: y + 30, kind: 'cherry', s: 1.25, hue: 0.5, sway: 1.7 }, time, 1);
 drawTree(c, { x: x + 215, y: y + 36, kind: 'cherry', s: 1.15, hue: 0.5, sway: 4.1 }, time, 1);
}
function drawCave(c, x, y, time) {
 shadow(c, x + 30, y + 60, 170, 34, 0.3);
 c.fillStyle = '#6f6c66';
 c.beginPath();
 c.moveTo(x - 170, y + 66); c.quadraticCurveTo(x - 160, y - 110, x - 60, y - 150);
 c.quadraticCurveTo(x + 40, y - 186, x + 130, y - 110);
 c.quadraticCurveTo(x + 176, y - 30, x + 168, y + 66); c.closePath(); c.fill();
 c.fillStyle = '#83807a';
 c.beginPath();
 c.moveTo(x - 170, y + 66); c.quadraticCurveTo(x - 160, y - 110, x - 60, y - 150);
 c.quadraticCurveTo(x - 10, y - 60, x - 30, y + 66); c.closePath(); c.fill();
 const g = c.createRadialGradient(x + 24, y + 10, 6, x + 24, y + 10, 96);
 g.addColorStop(0, '#0c1420'); g.addColorStop(0.75, '#16222f'); g.addColorStop(1, 'rgba(22,34,47,0)');
 c.fillStyle = g;
 c.beginPath(); c.ellipse(x + 24, y + 16, 62, 78, 0, Math.PI, 0); c.lineTo(x + 86, y + 66); c.lineTo(x - 38, y + 66); c.closePath(); c.fill();
 // Crystals glowing at the mouth.
 const cols = ['#7fe7ff', '#cdb4ff', '#8affd1'];
 for (let i = 0; i < 9; i++) {
  const cx = x - 118 + i * 30 + Math.sin(i * 7.3) * 9, cy = y + 52 - (i % 3) * 16, s = 12 + (i % 4) * 6;
  const pulse = 0.75 + Math.sin(time * 2 + i * 1.7) * 0.25;
  c.globalAlpha = pulse; c.fillStyle = cols[i % 3];
  c.beginPath(); c.moveTo(cx, cy - s * 1.7); c.lineTo(cx + s * 0.55, cy); c.lineTo(cx - s * 0.55, cy); c.closePath(); c.fill();
  c.globalAlpha = 0.35 * pulse;
  const gg = c.createRadialGradient(cx, cy - s, 1, cx, cy - s, s * 2.6);
  gg.addColorStop(0, cols[i % 3]); gg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gg; c.beginPath(); c.arc(cx, cy - s, s * 2.6, 0, TAU); c.fill();
  c.globalAlpha = 1;
 }
}
function drawStable(c, x, y, night) {
 shadow(c, x + 24, y + 52, 130, 26, 0.26);
 c.fillStyle = '#a67c48'; c.fillRect(x - 108, y - 30, 216, 84);
 c.strokeStyle = 'rgba(90,60,32,0.55)'; c.lineWidth = 3;
 for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x - 108 + i * 36, y - 30); c.lineTo(x - 108 + i * 36, y + 54); c.stroke(); }
 c.fillStyle = '#7d5a34';
 c.beginPath(); c.moveTo(x - 128, y - 28); c.lineTo(x, y - 104); c.lineTo(x + 128, y - 28); c.closePath(); c.fill();
 c.fillStyle = '#f2deb0'; roundRect(c, x - 20, y - 56, 40, 26, 6); c.fill();
 c.strokeStyle = '#c9932c'; c.lineWidth = 3;
 c.beginPath(); c.arc(x, y - 43, 8, Math.PI * 0.2, Math.PI * 0.8, true); c.stroke();
 c.fillStyle = '#3a2c1c'; c.fillRect(x - 72, y - 8, 58, 62); c.fillRect(x + 14, y - 8, 58, 62);
 c.fillStyle = '#e8c96a';
 c.beginPath(); c.ellipse(x - 96, y + 44, 26, 14, 0, 0, TAU); c.ellipse(x + 96, y + 46, 22, 12, 0, 0, TAU); c.fill();
 c.strokeStyle = '#c9a63e'; c.lineWidth = 2;
 for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x - 96, y + 44, 6 + i * 5, 0.4, 2.6); c.stroke(); }
 // Fence paddock.
 c.strokeStyle = '#8a6238'; c.lineWidth = 5; c.lineCap = 'round';
 c.beginPath(); c.moveTo(x - 190, y + 96); c.lineTo(x + 190, y + 96); c.stroke();
 c.beginPath(); c.moveTo(x - 190, y + 122); c.lineTo(x + 190, y + 122); c.stroke();
 for (let fx = x - 190; fx <= x + 190; fx += 54) { c.beginPath(); c.moveTo(fx, y + 84); c.lineTo(fx, y + 134); c.stroke(); }
}
function drawWell(c, x, y, time) {
 shadow(c, x + 10, y + 26, 52, 14, 0.25);
 c.fillStyle = '#9a968e'; c.beginPath(); c.ellipse(x, y + 12, 44, 22, 0, 0, TAU); c.fill();
 c.fillStyle = '#22384a'; c.beginPath(); c.ellipse(x, y + 6, 34, 16, 0, 0, TAU); c.fill();
 c.fillStyle = 'rgba(160,220,255,0.7)';
 c.beginPath(); c.ellipse(x - 8 + Math.sin(time * 2) * 4, y + 3, 12, 4, 0, 0, TAU); c.fill();
 c.fillStyle = '#75502f'; c.fillRect(x - 42, y - 62, 8, 68); c.fillRect(x + 34, y - 62, 8, 68);
 c.fillStyle = '#a03d2d';
 c.beginPath(); c.moveTo(x - 56, y - 58); c.lineTo(x, y - 96); c.lineTo(x + 56, y - 58); c.closePath(); c.fill();
 c.strokeStyle = '#5a4028'; c.lineWidth = 3;
 c.beginPath(); c.moveTo(x, y - 62); c.lineTo(x, y - 22); c.stroke();
 c.fillStyle = '#8a6238'; c.fillRect(x - 10, y - 24, 20, 16);
}

// ---- Characters, animals, vehicles -------------------------------------------
function drawPerson(c, p, time) {
 const bob = p.moving ? Math.abs(Math.sin(p.walkPh)) * 3.4 : Math.sin(time * 2 + (p.seed || 0)) * 0.8;
 const x = p.x, y = p.y - bob;
 shadow(c, p.x, p.y + 4, 17, 6.5, 0.3);
 const flip = p.face < 0 ? -1 : 1;
 c.save(); c.translate(x, y); c.scale(flip, 1);
 // Legs + boots.
 const legSwing = p.moving ? Math.sin(p.walkPh) * 9 : 0;
 c.strokeStyle = p.pants || '#4a4238'; c.lineWidth = 7; c.lineCap = 'round';
 c.beginPath(); c.moveTo(-3, -16); c.lineTo(-3 + legSwing, -1); c.stroke();
 c.beginPath(); c.moveTo(4, -16); c.lineTo(4 - legSwing, -1); c.stroke();
 c.fillStyle = '#4a3421';
 c.beginPath(); c.ellipse(-2 + legSwing, 0, 6, 3.4, 0, 0, TAU); c.ellipse(5 - legSwing, 0, 6, 3.4, 0, 0, TAU); c.fill();
 // Cloak / robe body.
 const cloak = p.cloak || '#2e7d74';
 c.fillStyle = cloak;
 c.beginPath();
 c.moveTo(-13, -14); c.quadraticCurveTo(-16, -40, -8, -50);
 c.quadraticCurveTo(0, -56, 9, -50); c.quadraticCurveTo(16, -40, 13, -14);
 c.quadraticCurveTo(0, -8, -13, -14); c.closePath(); c.fill();
 c.fillStyle = 'rgba(0,0,0,0.18)';
 c.beginPath(); c.moveTo(2, -54); c.quadraticCurveTo(16, -40, 13, -14); c.quadraticCurveTo(6, -10, 2, -12); c.closePath(); c.fill();
 c.fillStyle = p.trim || '#ffd166'; c.fillRect(-12, -20, 25, 4.5); // belt/sash
 if (p.sword) { c.fillStyle = '#6e4522'; roundRect(c, -16, -24, 10, 12, 3); c.fill(); c.fillStyle = '#ffd166'; c.fillRect(-13, -20, 4, 3); }
 // Arms.
 const armSwing = p.moving ? Math.sin(p.walkPh) * 7 : Math.sin(time * 2 + (p.seed || 0)) * 1.6;
 c.strokeStyle = cloak; c.lineWidth = 7;
 c.beginPath(); c.moveTo(-9, -44); c.lineTo(-14, -26 + armSwing * 0.6); c.stroke();
 if (p.swingT > 0) { // sword arm mid-swing
  const a = -2.2 + (0.28 - p.swingT) / 0.28 * 2.6;
  const hx = 10 + Math.cos(a) * 17, hy = -42 + Math.sin(a) * 17;
  c.beginPath(); c.moveTo(9, -44); c.lineTo(hx, hy); c.stroke();
  c.strokeStyle = '#dfe6ee'; c.lineWidth = 4.4;
  c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a) * 30, hy + Math.sin(a) * 30); c.stroke();
  c.strokeStyle = 'rgba(190,230,255,0.55)'; c.lineWidth = 9;
  c.beginPath(); c.arc(9, -42, 40, a - 0.7, a + 0.15); c.stroke();
 } else {
  c.beginPath(); c.moveTo(9, -44); c.lineTo(14, -26 - armSwing * 0.6); c.stroke();
  if (p.sword) { // sheathed sword on back
   c.strokeStyle = '#8a6a3c'; c.lineWidth = 4;
   c.beginPath(); c.moveTo(-8, -52); c.lineTo(9, -28); c.stroke();
   c.fillStyle = '#ffd166'; c.beginPath(); c.arc(-9, -54, 3.6, 0, TAU); c.fill();
  }
 }
 c.fillStyle = p.skin || '#f2c49b';
 c.beginPath(); c.arc(-14, -24 + armSwing * 0.6, 4.2, 0, TAU); c.fill();
 // Head, hair / hood, scarf.
 c.fillStyle = p.skin || '#f2c49b';
 c.beginPath(); c.arc(0, -62, 12.5, 0, TAU); c.fill();
 if (p.hood) {
  c.fillStyle = cloak;
  c.beginPath(); c.arc(0, -64, 15, Math.PI * 0.95, Math.PI * 2.05); c.quadraticCurveTo(14, -50, 8, -48);
  c.quadraticCurveTo(0, -54, -9, -48); c.quadraticCurveTo(-15, -52, -14.6, -66); c.closePath(); c.fill();
  c.fillStyle = p.hair || '#5a3a22';
  c.beginPath(); c.arc(1, -70, 9.5, Math.PI, TAU); c.fill();
 } else {
  c.fillStyle = p.hair || '#5a3a22';
  c.beginPath(); c.arc(0, -65, 13, Math.PI * 0.9, Math.PI * 2.1); c.quadraticCurveTo(10, -58, 4, -60);
  c.quadraticCurveTo(-4, -64, -11, -58); c.closePath(); c.fill();
  if (p.bun) { c.beginPath(); c.arc(-8, -76, 6.4, 0, TAU); c.fill(); }
  if (p.beard) {
   c.fillStyle = p.beard;
   c.beginPath(); c.moveTo(-9, -56); c.quadraticCurveTo(0, -34, 9, -56);
   c.quadraticCurveTo(0, -50, -9, -56); c.closePath(); c.fill();
  }
  if (p.hat) {
   c.fillStyle = p.hat;
   c.beginPath(); c.ellipse(0, -70, 19, 5.4, 0, 0, TAU); c.fill();
   c.beginPath(); c.moveTo(-10, -70); c.quadraticCurveTo(0, -92, 11, -70); c.closePath(); c.fill();
  }
 }
 // Face.
 c.fillStyle = '#2c2620';
 c.beginPath(); c.arc(4.4, -62, 1.7, 0, TAU); c.arc(10.4, -62, 1.5, 0, TAU); c.fill();
 c.strokeStyle = 'rgba(120,70,50,0.8)'; c.lineWidth = 1.6;
 c.beginPath(); c.arc(7, -56.5, 3.6, 0.25, Math.PI - 0.7); c.stroke();
 c.fillStyle = 'rgba(255,140,140,0.4)';
 c.beginPath(); c.ellipse(11, -57, 3.4, 2.2, 0, 0, TAU); c.fill();
 if (p.scarf) {
  c.fillStyle = p.scarf;
  roundRect(c, -11, -52, 23, 7.5, 3.6); c.fill();
  const fl = Math.sin(time * 5 + p.walkPh) * 3;
  c.beginPath(); c.moveTo(-10, -48); c.quadraticCurveTo(-24, -42 + fl, -28, -28 + fl);
  c.lineTo(-19, -26 + fl); c.quadraticCurveTo(-15, -38, -6, -43); c.closePath(); c.fill();
 }
 if (p.lantern) { // hand lantern
  const lx = 20, ly = -30 + Math.sin(time * 3) * 2;
  const g = c.createRadialGradient(lx, ly, 2, lx, ly, 54);
  g.addColorStop(0, 'rgba(255,200,100,0.6)'); g.addColorStop(1, 'rgba(255,200,100,0)');
  c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 54, 0, TAU); c.fill();
  c.fillStyle = '#3a2f22'; roundRect(c, lx - 7, ly - 10, 14, 19, 4); c.fill();
  c.fillStyle = '#ffd98a'; roundRect(c, lx - 4.4, ly - 7, 8.8, 13, 3); c.fill();
 }
 c.restore();
 if (p.name) labelPill(c, p.x, p.y - 96, p.name, { size: 13.5 });
 if (p.questMark) {
  const bobY = Math.sin(time * 3.4) * 4;
  c.fillStyle = '#ffd166'; c.strokeStyle = 'rgba(90,60,10,0.8)'; c.lineWidth = 3;
  c.font = 'bold 30px Georgia'; c.textAlign = 'center';
  c.strokeText(p.questMark, p.x, p.y - 104 + bobY);
  c.fillText(p.questMark, p.x, p.y - 104 + bobY);
 }
}
function drawHorse(c, h, time) {
 const gallop = h.moving ? Math.sin(h.walkPh * 2) : 0;
 const bob = h.moving ? Math.abs(Math.sin(h.walkPh * 2)) * 4 : Math.sin(time * 1.6) * 0.7;
 shadow(c, h.x, h.y + 6, 46, 13, 0.3);
 c.save(); c.translate(h.x, h.y - bob); c.scale(h.face < 0 ? -1 : 1, 1);
 c.strokeStyle = '#7a4a2a'; c.lineWidth = 8; c.lineCap = 'round';
 const lp = h.moving ? h.walkPh * 2 : 0;
 for (const [lx, ph] of [[-30, 0], [-22, Math.PI], [26, Math.PI * 0.9], [34, Math.PI * 1.9]]) {
  const sw = h.moving ? Math.sin(lp + ph) * 15 : 0;
  c.beginPath(); c.moveTo(lx, -34); c.lineTo(lx + sw, -14); c.lineTo(lx + sw * 1.25, 0); c.stroke();
 }
 c.fillStyle = '#96603a';
 c.beginPath(); c.ellipse(0, -48, 48, 25, 0, 0, TAU); c.fill();
 c.fillStyle = '#a56c40';
 c.beginPath(); c.ellipse(-4, -56, 40, 18, 0, 0, TAU); c.fill();
 c.fillStyle = 'rgba(255,240,220,0.75)';
 c.beginPath(); c.ellipse(30, -40, 13, 10, 0.4, 0, TAU); c.fill(); // patch
 // Neck + head.
 c.fillStyle = '#96603a';
 c.beginPath(); c.moveTo(34, -62); c.quadraticCurveTo(58, -92, 74, -96);
 c.lineTo(94, -82); c.quadraticCurveTo(96, -72, 86, -70); c.lineTo(62, -66);
 c.quadraticCurveTo(52, -48, 44, -38); c.closePath(); c.fill();
 c.fillStyle = '#7a4a2a';
 c.beginPath(); c.moveTo(66, -98); c.lineTo(62, -114); c.lineTo(74, -102); c.closePath(); c.fill();
 c.beginPath(); c.moveTo(78, -96); c.lineTo(78, -112); c.lineTo(87, -99); c.closePath(); c.fill();
 // Mane + tail flowing.
 c.fillStyle = '#4a2e1a';
 c.beginPath();
 c.moveTo(70, -102); c.quadraticCurveTo(44, -84, 36, -52);
 c.quadraticCurveTo(48, -60, 52, -78); c.quadraticCurveTo(58, -92, 74, -94); c.closePath(); c.fill();
 const tw = Math.sin(time * 3.2) * 6 + (h.moving ? -12 : 0);
 c.beginPath(); c.moveTo(-46, -62);
 c.quadraticCurveTo(-66 + tw, -40, -60 + tw, -6);
 c.quadraticCurveTo(-50 + tw * 0.6, -34, -38, -48); c.closePath(); c.fill();
 c.fillStyle = '#2c1c10'; c.beginPath(); c.arc(76, -86, 3, 0, TAU); c.fill();
 c.fillStyle = 'rgba(60,35,20,0.8)'; c.beginPath(); c.ellipse(90, -76, 4, 3, 0, 0, TAU); c.fill();
 // Saddle + blanket + bridle.
 c.fillStyle = '#b03a2e'; roundRect(c, -22, -72, 46, 26, 6); c.fill();
 c.fillStyle = '#ffd166'; c.fillRect(-22, -52, 46, 4);
 c.fillStyle = '#6e4c28'; c.beginPath(); c.ellipse(0, -72, 19, 9, 0, 0, TAU); c.fill();
 c.strokeStyle = '#4a3421'; c.lineWidth = 3;
 c.beginPath(); c.moveTo(84, -74); c.quadraticCurveTo(50, -64, 16, -66); c.stroke();
 if (h.rider) {
  const r = h.rider;
  c.save(); c.translate(0, -46);
  drawPerson(c, { ...r, x: 0, y: 0, moving: false, walkPh: 0, name: null, questMark: null }, time);
  c.restore();
 }
 c.restore();
 if (h.name && !h.rider) labelPill(c, h.x, h.y - 132, h.name, { size: 13.5 });
}
function drawBoat(c, b, time) {
 shadow(c, b.x, b.y + 16, 58, 15, 0.25);
 // Wake rings.
 c.strokeStyle = 'rgba(220,245,255,0.5)'; c.lineWidth = 2.4;
 for (let i = 0; i < 3; i++) {
  const p = ((time * 0.55 + i / 3) % 1);
  c.globalAlpha = 0.5 * (1 - p);
  c.beginPath(); c.ellipse(b.x, b.y + 14, 34 + p * 52, 10 + p * 17, 0, 0, TAU); c.stroke();
 }
 c.globalAlpha = 1;
 const bob = Math.sin(time * 1.8) * 2.6, rock = Math.sin(time * 1.4) * 0.03 + (b.tilt || 0);
 c.save(); c.translate(b.x, b.y + bob); c.rotate(rock); c.scale(b.face < 0 ? -1 : 1, 1);
 c.fillStyle = '#8a5a34';
 c.beginPath();
 c.moveTo(-62, -8); c.quadraticCurveTo(-56, 18, -30, 24); c.lineTo(38, 24);
 c.quadraticCurveTo(66, 16, 74, -14); c.quadraticCurveTo(30, -2, -20, -2);
 c.quadraticCurveTo(-48, -2, -62, -8); c.closePath(); c.fill();
 c.fillStyle = '#a67c48';
 c.beginPath(); c.ellipse(2, -4, 58, 10, 0, 0, TAU); c.fill();
 c.fillStyle = '#75502f'; c.fillRect(-34, -10, 68, 7);
 c.strokeStyle = 'rgba(70,45,22,0.6)'; c.lineWidth = 2;
 for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-52 + i * 4, 4 + i * 6); c.quadraticCurveTo(0, 12 + i * 6, 58 - i * 6, 2 + i * 5); c.stroke(); }
 // Mast + sail with sun emblem.
 c.strokeStyle = '#6e4c28'; c.lineWidth = 5; c.lineCap = 'round';
 c.beginPath(); c.moveTo(6, -6); c.lineTo(6, -118); c.stroke();
 const billow = 14 + Math.sin(time * 2.2) * 5 + (b.moving ? 10 : 0);
 c.fillStyle = '#faf3e0';
 c.beginPath(); c.moveTo(10, -114);
 c.quadraticCurveTo(52 + billow, -76, 12, -30);
 c.quadraticCurveTo(24, -74, 10, -114); c.closePath(); c.fill();
 c.strokeStyle = 'rgba(160,130,90,0.6)'; c.lineWidth = 2; c.stroke();
 c.fillStyle = '#e8a13c'; c.beginPath(); c.arc(26 + billow * 0.4, -72, 11, 0, TAU); c.fill();
 c.strokeStyle = '#e8a13c'; c.lineWidth = 3;
 for (let i = 0; i < 8; i++) {
  const a = i / 8 * TAU;
  c.beginPath(); c.moveTo(26 + billow * 0.4 + Math.cos(a) * 14, -72 + Math.sin(a) * 14);
  c.lineTo(26 + billow * 0.4 + Math.cos(a) * 19, -72 + Math.sin(a) * 19); c.stroke();
 }
 c.fillStyle = '#b03a2e';
 c.beginPath(); c.moveTo(6, -118); c.quadraticCurveTo(26, -114 + Math.sin(time * 5) * 3, 36, -106);
 c.quadraticCurveTo(20, -104, 6, -104); c.closePath(); c.fill();
 // Lantern at the bow.
 const g = c.createRadialGradient(66, -22, 2, 66, -22, 46);
 g.addColorStop(0, 'rgba(255,200,100,0.65)'); g.addColorStop(1, 'rgba(255,200,100,0)');
 c.fillStyle = g; c.beginPath(); c.arc(66, -22, 46, 0, TAU); c.fill();
 c.fillStyle = '#3a2f22'; roundRect(c, 59, -32, 14, 18, 4); c.fill();
 c.fillStyle = '#ffd98a'; roundRect(c, 62, -29, 8, 12, 3); c.fill();
 if (b.rider) {
  c.save(); c.translate(-22, -2);
  drawPerson(c, { ...b.rider, x: 0, y: 0, moving: false, walkPh: 0, name: null, questMark: null }, time);
  c.restore();
 }
 c.restore();
}
function drawSlime(c, s, time) {
 const squash = 1 + Math.sin(time * 6 + s.seed * 9) * 0.14;
 shadow(c, s.x, s.y + 4, 20, 7, 0.28);
 c.save(); c.translate(s.x, s.y); c.scale(squash, 2 - squash > 1.18 ? 1.18 : 2 - squash);
 const g = c.createRadialGradient(-7, -26, 4, 0, -16, 34);
 g.addColorStop(0, s.color2); g.addColorStop(1, s.color);
 c.fillStyle = g;
 c.beginPath(); c.moveTo(-22, 0);
 c.quadraticCurveTo(-24, -34, 0, -38);
 c.quadraticCurveTo(24, -34, 22, 0);
 c.quadraticCurveTo(0, 6, -22, 0); c.closePath(); c.fill();
 c.fillStyle = 'rgba(255,255,255,0.55)';
 c.beginPath(); c.ellipse(-9, -28, 7, 4.4, -0.5, 0, TAU); c.fill();
 // Ember core + grumpy face.
 c.fillStyle = 'rgba(255,170,60,0.9)';
 c.beginPath(); c.arc(0, -13, 5.4 + Math.sin(time * 5 + s.seed) * 1.2, 0, TAU); c.fill();
 c.fillStyle = '#26303a';
 c.beginPath(); c.arc(-8, -22, 2.8, 0, TAU); c.arc(8, -22, 2.8, 0, TAU); c.fill();
 c.strokeStyle = '#26303a'; c.lineWidth = 2.4; c.lineCap = 'round';
 c.beginPath(); c.moveTo(-13, -29); c.lineTo(-4, -26); c.moveTo(13, -29); c.lineTo(4, -26); c.stroke();
 c.beginPath(); c.arc(0, -10, 5, Math.PI + 0.5, TAU - 0.5); c.stroke();
 // Thorn spikes.
 c.fillStyle = s.color;
 for (let i = 0; i < 5; i++) {
  const a = Math.PI + (i / 4) * Math.PI;
  const px = Math.cos(a) * 19, py = -18 + Math.sin(a) * 17;
  c.beginPath(); c.moveTo(px - 4, py); c.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9 - 4); c.lineTo(px + 4, py); c.closePath(); c.fill();
 }
 c.restore();
 if (s.hp < s.maxHp) {
  c.fillStyle = 'rgba(20,26,34,0.75)'; roundRect(c, s.x - 22, s.y - 58, 44, 7, 3.5); c.fill();
  c.fillStyle = '#ff6b5e'; roundRect(c, s.x - 20.5, s.y - 56.5, 41 * clamp(s.hp / s.maxHp, 0, 1), 4, 2); c.fill();
 }
}
function drawAnimal(c, a, time) {
 shadow(c, a.x, a.y + 3, a.kind === 'deer' ? 26 : 15, 6, 0.24);
 c.save(); c.translate(a.x, a.y); c.scale(a.face < 0 ? -1 : 1, 1);
 const hop = a.moving ? Math.abs(Math.sin(a.walkPh)) * (a.kind === 'rabbit' ? 9 : 2.4) : 0;
 c.translate(0, -hop);
 if (a.kind === 'deer') {
  c.strokeStyle = '#9a6a42'; c.lineWidth = 5.4; c.lineCap = 'round';
  for (const [lx, ph] of [[-16, 0], [-10, 3], [14, 3.1], [20, 0.2]]) {
   const sw = a.moving ? Math.sin(a.walkPh + ph) * 8 : 0;
   c.beginPath(); c.moveTo(lx, -26); c.lineTo(lx + sw, 0); c.stroke();
  }
  c.fillStyle = '#b07d4e'; c.beginPath(); c.ellipse(0, -38, 29, 16, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,244,224,0.85)';
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-16 + (i % 3) * 14, -44 + Math.floor(i / 3) * 11, 2.8, 0, TAU); c.fill(); }
  c.fillStyle = '#b07d4e';
  c.beginPath(); c.moveTo(22, -46); c.quadraticCurveTo(36, -66, 44, -68); c.lineTo(56, -60);
  c.quadraticCurveTo(52, -52, 42, -54); c.quadraticCurveTo(34, -44, 30, -34); c.closePath(); c.fill();
  c.strokeStyle = '#7a5a36'; c.lineWidth = 3;
  for (const s of [-1, 1]) {
   c.beginPath(); c.moveTo(42 + s * 3, -68); c.quadraticCurveTo(38 + s * 8, -86, 30 + s * 12, -92); c.stroke();
   c.beginPath(); c.moveTo(38 + s * 6, -80); c.lineTo(30 + s * 14, -84); c.stroke();
  }
  c.fillStyle = '#2c1c10'; c.beginPath(); c.arc(46, -62, 2.4, 0, TAU); c.fill();
  c.fillStyle = '#f5efe2'; c.beginPath(); c.ellipse(-29, -44, 6, 9, 0.5, 0, TAU); c.fill();
 } else if (a.kind === 'sheep') {
  c.strokeStyle = '#5a4a3a'; c.lineWidth = 4.6; c.lineCap = 'round';
  for (const lx of [-13, -6, 10, 16]) { c.beginPath(); c.moveTo(lx, -16); c.lineTo(lx, 0); c.stroke(); }
  c.fillStyle = '#f7f2e6';
  for (const [bx, by, br] of [[0, -30, 20], [-15, -26, 14], [15, -27, 15], [-6, -40, 14], [9, -41, 13]]) {
   c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
  }
  c.fillStyle = '#4a3b30'; c.beginPath(); c.ellipse(27, -32, 9, 7.4, 0.3, 0, TAU); c.fill();
  c.fillStyle = '#f7f2e6'; c.beginPath(); c.arc(22, -40, 7, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(29, -34, 1.8, 0, TAU); c.fill();
 } else if (a.kind === 'rabbit') {
  c.fillStyle = '#cbb9a6'; c.beginPath(); c.ellipse(0, -11, 15, 10, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(13, -17, 8, 0, TAU); c.fill();
  c.save(); c.translate(10, -23); c.rotate(-0.35 + Math.sin(time * 3 + a.seed) * 0.08);
  c.beginPath(); c.ellipse(0, -11, 3.6, 12, 0, 0, TAU); c.fill();
  c.fillStyle = '#f2b8c6'; c.beginPath(); c.ellipse(0, -11, 1.8, 8.6, 0, 0, TAU); c.fill(); c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-15, -14, 5, 0, TAU); c.fill();
  c.fillStyle = '#2c2620'; c.beginPath(); c.arc(16, -18, 1.7, 0, TAU); c.fill();
 } else if (a.kind === 'fox') {
  c.strokeStyle = '#b85c28'; c.lineWidth = 4.6; c.lineCap = 'round';
  for (const lx of [-14, -7, 11, 17]) { c.beginPath(); c.moveTo(lx, -15); c.lineTo(lx + (a.moving ? Math.sin(a.walkPh + lx) * 5 : 0), 0); c.stroke(); }
  c.fillStyle = '#d97b36'; c.beginPath(); c.ellipse(0, -26, 25, 13, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(18, -34); c.lineTo(34, -38); c.lineTo(42, -29); c.lineTo(30, -22); c.lineTo(18, -24); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(22, -36); c.lineTo(20, -48); c.lineTo(29, -39); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(31, -38); c.lineTo(33, -50); c.lineTo(38, -39); c.closePath(); c.fill();
  c.fillStyle = '#f5efe2'; c.beginPath(); c.ellipse(36, -28, 7, 4.6, 0.4, 0, TAU); c.fill();
  const tw = Math.sin(time * 4 + a.seed) * 4;
  c.fillStyle = '#d97b36';
  c.beginPath(); c.moveTo(-23, -30); c.quadraticCurveTo(-44, -26 + tw, -48, -10 + tw);
  c.quadraticCurveTo(-34, -14, -22, -20); c.closePath(); c.fill();
  c.fillStyle = '#f5efe2'; c.beginPath(); c.ellipse(-45, -13 + tw, 6, 5, 0.6, 0, TAU); c.fill();
  c.fillStyle = '#2c1c10'; c.beginPath(); c.arc(31, -33, 2.1, 0, TAU); c.fill();
 }
 c.restore();
}

function drawChest(c, ch, time, opened) {
 shadow(c, ch.x, ch.y + 8, 24, 8, 0.3);
 if (!opened) {
  const p = 0.55 + 0.45 * Math.sin(time * 3.6 + ch.x);
  const g = c.createRadialGradient(ch.x, ch.y - 12, 2, ch.x, ch.y - 12, 46);
  g.addColorStop(0, `rgba(255,214,102,${0.48 * p})`); g.addColorStop(1, 'rgba(255,214,102,0)');
  c.fillStyle = g; c.beginPath(); c.arc(ch.x, ch.y - 12, 46, 0, TAU); c.fill();
 }
 c.save(); c.translate(ch.x, ch.y);
 c.fillStyle = '#7a4b24'; roundRect(c, -21, -22, 42, 26, 4); c.fill();
 c.strokeStyle = '#3d2410'; c.lineWidth = 2; c.stroke();
 c.fillStyle = '#e0b34c'; c.fillRect(-13, -22, 5, 26); c.fillRect(8, -22, 5, 26);
 if (opened) {
  c.fillStyle = '#4a2c14'; c.fillRect(-21, -35, 42, 13);
  c.fillStyle = '#ffd166'; c.beginPath(); c.ellipse(0, -19, 14, 6, 0, 0, TAU); c.fill();
 } else {
  c.fillStyle = '#965d2d'; roundRect(c, -22, -31, 44, 13, 6); c.fill(); c.stroke();
  c.fillStyle = '#ffd166'; roundRect(c, -5, -24, 10, 9, 2); c.fill();
 }
 c.restore();
}
function drawWaystone(c, ws, time, lit) {
 shadow(c, ws.x + 8, ws.y + 8, 22, 8, 0.28);
 const pulse = 0.65 + 0.35 * Math.sin(time * 2.6 + ws.x);
 const col = lit ? 'rgba(255,204,96,' : 'rgba(110,224,255,';
 const g = c.createRadialGradient(ws.x, ws.y - 28, 2, ws.x, ws.y - 28, lit ? 58 : 40);
 g.addColorStop(0, col + (lit ? 0.55 : 0.34 * pulse) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
 c.fillStyle = g; c.beginPath(); c.arc(ws.x, ws.y - 28, lit ? 58 : 40, 0, TAU); c.fill();
 c.fillStyle = '#7e838a';
 c.beginPath(); c.moveTo(-16 + ws.x, ws.y + 8); c.lineTo(-12 + ws.x, ws.y - 44);
 c.lineTo(ws.x, ws.y - 62); c.lineTo(12 + ws.x, ws.y - 44); c.lineTo(16 + ws.x, ws.y + 8); c.closePath(); c.fill();
 c.fillStyle = 'rgba(255,255,255,0.16)';
 c.beginPath(); c.moveTo(-16 + ws.x, ws.y + 8); c.lineTo(-12 + ws.x, ws.y - 44); c.lineTo(ws.x, ws.y - 62); c.lineTo(ws.x - 2, ws.y + 8); c.closePath(); c.fill();
 c.strokeStyle = lit ? '#ffd97a' : '#8ceaff'; c.lineWidth = 2.4;
 c.beginPath(); c.arc(ws.x, ws.y - 30, 7, 0, TAU); c.moveTo(ws.x, ws.y - 38); c.lineTo(ws.x, ws.y - 12); c.stroke();
}
function drawSkyLantern(c, sl, time) {
 const sx = sl.x + Math.sin(time * 0.9 + sl.ph) * 18, sy = sl.y;
 c.save(); c.globalAlpha = sl.a;
 const g = c.createRadialGradient(sx, sy, 1, sx, sy, sl.s * 3.8);
 g.addColorStop(0, 'rgba(255,205,110,0.85)'); g.addColorStop(1, 'rgba(255,140,60,0)');
 c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sl.s * 3.8, 0, TAU); c.fill();
 c.fillStyle = sl.col;
 roundRect(c, sx - sl.s * 0.72, sy - sl.s, sl.s * 1.44, sl.s * 1.9, sl.s * 0.45); c.fill();
 c.fillStyle = '#fff5cc';
 c.beginPath(); c.arc(sx, sy + sl.s * 0.35, sl.s * 0.38, 0, TAU); c.fill();
 c.restore();
}
