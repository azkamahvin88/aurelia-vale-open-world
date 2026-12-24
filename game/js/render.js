// Canvas renderer: oblique 2.5D valley with tall landmarks, horizon hills and depth sorting.
import { WORLD, LANDMARKS, ROADS, ROUTE, NPCS } from './world.js';

export function drawWorld(ctx, view, state, scatter, t) {
  const { camX, camY, w, h } = view;
  const X = (x) => x - camX, Y = (y) => y - camY;
  // sky band + far horizon hills (parallax) so every frame reads as a place, not a tile grid
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#8fd0ff'); sky.addColorStop(0.35, '#cdeffd'); sky.addColorStop(1, '#eaf9e2');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,244,190,.95)';
  ctx.beginPath(); ctx.arc(w - 150 - (camX * 0.02 % 60), 78, 42, 0, 7); ctx.fill();
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#7fb6d9', '#6fae8f', '#5d9c72'][layer];
    ctx.beginPath(); ctx.moveTo(0, 190 + layer * 46);
    for (let sx = 0; sx <= w; sx += 40) {
      const wx = sx + camX * (0.12 + layer * 0.1);
      ctx.lineTo(sx, 150 + layer * 48 + Math.sin(wx / 230 + layer * 2) * 42 + Math.sin(wx / 71) * 12);
    }
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  }
  // ground zones: meadow west, amber east, snow south-east, pine dark patches
  ctx.fillStyle = '#79c25f'; ctx.fillRect(X(0), Y(0), WORLD.w, WORLD.h);
  ctx.fillStyle = '#8fce6a';
  for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse(X((i * 613) % WORLD.w), Y((i * 389) % WORLD.h), 260, 110, i, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#e8c47c'; blob(ctx, X(2250), Y(1520), 620, 430);
  ctx.fillStyle = '#f4fbff'; blob(ctx, X(2720), Y(1900), 560, 400);
  ctx.fillStyle = '#4e8f57'; blob(ctx, X(1050), Y(1450), 520, 380);
  ctx.fillStyle = '#a8d97e'; blob(ctx, X(620), Y(560), 560, 400);
  // river with animated sparkle + bridge deck
  ctx.strokeStyle = '#3fa7d6'; ctx.lineWidth = WORLD.riverW; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = -80; y <= WORLD.h + 80; y += 60) { const x = WORLD.riverX + Math.sin(y / 420) * 70; y === -80 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y)); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 7;
  for (let i = 0; i < 22; i++) {
    const y = ((i * 173 + t * 60) % (WORLD.h + 100)) - 50, x = WORLD.riverX + Math.sin(y / 420) * 70 + ((i * 53) % 110) - 55;
    ctx.beginPath(); ctx.moveTo(X(x - 26), Y(y)); ctx.lineTo(X(x + 26), Y(y)); ctx.stroke();
  }
  drawBridge(ctx, X, Y);
  // roads then the golden quest route on top
  for (const road of ROADS) {
    ctx.strokeStyle = '#d9b878'; ctx.lineWidth = 46; ctx.lineJoin = 'round'; path(ctx, road, X, Y); ctx.stroke();
    ctx.strokeStyle = '#c9a35e'; ctx.lineWidth = 4; ctx.setLineDash([18, 16]); path(ctx, road, X, Y); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.strokeStyle = 'rgba(255,209,102,.95)'; ctx.lineWidth = 7; ctx.setLineDash([4, 14]); ctx.lineCap = 'round';
  path(ctx, ROUTE, X, Y); ctx.stroke(); ctx.setLineDash([]);
  // flowers + lamps under actors
  for (const f of scatter.flowers) { if (!onScreen(X(f.x), Y(f.y), w, h)) continue; ctx.fillStyle = f.c; ctx.fillRect(X(f.x), Y(f.y), 5, 5); }
  // depth-sorted props and landmarks
  const drawables = [];
  for (const tr of scatter.trees) drawables.push({ y: tr.y, fn: () => drawTree(ctx, X(tr.x), Y(tr.y), tr) });
  for (const hs of scatter.houses) drawables.push({ y: hs.y + 30, fn: () => drawHouse(ctx, X(hs.x), Y(hs.y), hs) });
  for (const rk of scatter.rocks) drawables.push({ y: rk.y, fn: () => drawRock(ctx, X(rk.x), Y(rk.y), rk.s) });
  for (const lm of LANDMARKS) drawables.push({ y: lm.y + 70, fn: () => drawLandmark(ctx, X(lm.x), Y(lm.y), lm, t) });
  for (const npc of NPCS) drawables.push({ y: npc.y, fn: () => drawPerson(ctx, X(npc.x), Y(npc.y), npc.color, 0, npc.name, t) });
  drawables.push({ y: state.cart.y, fn: () => drawCart(ctx, X(state.cart.x), Y(state.cart.y), state.cart.angle, state.driving) });
  if (!state.driving) drawables.push({ y: state.player.y, fn: () => drawPerson(ctx, X(state.player.x), Y(state.player.y), '#e63946', state.walkPhase, 'YOU', t, true) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  // shards + quest beacon
  state.shards.forEach(([sx, sy], i) => {
    if (state.gotShards.has(i) || !onScreen(X(sx), Y(sy), w, h)) return;
    const bob = Math.sin(t * 3 + i) * 6;
    ctx.fillStyle = '#ffe45e'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(sx), Y(sy) - 26 + bob); ctx.lineTo(X(sx) + 13, Y(sy) + bob); ctx.lineTo(X(sx), Y(sy) + 26 + bob); ctx.lineTo(X(sx) - 13, Y(sy) + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  const q = state.quest;
  if (q) {
    const pulse = 26 + Math.sin(t * 4) * 7;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(X(q.x), Y(q.y), pulse + 22, (pulse + 22) * 0.42, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = '900 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('!', X(q.x), Y(q.y) - 58 + Math.sin(t * 4) * 6);
  }
  // clouds drifting over the vale
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 430 + t * 14) % (w + 360)) - 180, cy = 54 + (i % 3) * 44;
    for (const [ox, oy, r] of [[0, 0, 38], [42, 6, 30], [-44, 8, 28]]) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, 7); ctx.fill(); }
  }
  // soft vignette for polish
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,40,30,.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}

function blob(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
function path(ctx, pts, X, Y) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); }
function onScreen(x, y, w, h) { return x > -160 && y > -220 && x < w + 160 && y < h + 160; }

function drawBridge(ctx, X, Y) {
  const x0 = WORLD.riverX - 280, x1 = WORLD.riverX + 280, y = WORLD.bridgeY;
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(X(x0), Y(y - 62), x1 - x0, 124);
  ctx.fillStyle = '#a9713f';
  for (let x = x0; x < x1; x += 42) ctx.fillRect(X(x), Y(y - 62), 34, 124);
  ctx.fillStyle = '#6e4525'; ctx.fillRect(X(x0), Y(y - 78), x1 - x0, 16); ctx.fillRect(X(x0), Y(y + 62), x1 - x0, 16);
  ctx.fillStyle = '#ffd166';
  for (let x = x0 + 30; x < x1; x += 90) { ctx.beginPath(); ctx.arc(X(x), Y(y - 84), 9, 0, 7); ctx.arc(X(x), Y(y + 84), 9, 0, 7); ctx.fill(); }
  label(ctx, X(WORLD.riverX), Y(y - 118), 'GREAT BRIDGE', '#7fe7ff');
}

export function label(ctx, x, y, text, color = '#fff') {
  ctx.font = '900 25px system-ui'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(18,32,44,.78)';
  ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 24, tw, 36, 18); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(text, x, y + 3);
}

function drawTree(ctx, x, y, tr) {
  const s = tr.s;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 26 * s, 9 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a24'; ctx.fillRect(x - 5 * s, y - 26 * s, 10 * s, 30 * s);
  if (tr.pine) {
    ctx.fillStyle = tr.hue > 0.5 ? '#2e7d4f' : '#35945e';
    for (let i = 0; i < 3; i++) {
      const ww = (58 - i * 14) * s, yy = y - (24 + i * 30) * s;
      ctx.beginPath(); ctx.moveTo(x - ww / 2, yy); ctx.lineTo(x + ww / 2, yy); ctx.lineTo(x, yy - 52 * s); ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = tr.hue > 0.6 ? '#e98a3c' : '#43a35c';
    for (const [ox, oy, r] of [[0, -62, 36], [-28, -42, 26], [28, -42, 26]]) { ctx.beginPath(); ctx.arc(x + ox * s, y + oy * s, r * s, 0, 7); ctx.fill(); }
  }
}
function drawHouse(ctx, x, y, hs) {
  const s = hs.s;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 34 * s, 52 * s, 13 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.fillRect(x - 42 * s, y - 34 * s, 84 * s, 68 * s);
  ctx.fillStyle = hs.roof;
  ctx.beginPath(); ctx.moveTo(x - 54 * s, y - 30 * s); ctx.lineTo(x + 54 * s, y - 30 * s); ctx.lineTo(x, y - 86 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a24'; ctx.fillRect(x - 11 * s, y + 2 * s, 22 * s, 32 * s);
  ctx.fillStyle = '#ffe9a3'; ctx.fillRect(x - 32 * s, y - 16 * s, 16 * s, 16 * s); ctx.fillRect(x + 17 * s, y - 16 * s, 16 * s, 16 * s);
}
function drawRock(ctx, x, y, s) {
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath(); ctx.moveTo(x - 24 * s, y + 8 * s); ctx.lineTo(x - 8 * s, y - 20 * s); ctx.lineTo(x + 16 * s, y - 12 * s); ctx.lineTo(x + 26 * s, y + 8 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb9c4'; ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 20 * s); ctx.lineTo(x + 16 * s, y - 12 * s); ctx.lineTo(x, y + 6 * s); ctx.closePath(); ctx.fill();
}

function drawLandmark(ctx, x, y, lm, t) {
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 58, 130, 26, 0, 0, 7); ctx.fill();
  if (lm.kind === 'tower') {
    ctx.fillStyle = '#f2e3c2'; ctx.fillRect(x - 44, y - 150, 88, 210);
    ctx.fillStyle = '#d9c08d'; ctx.fillRect(x + 12, y - 150, 32, 210);
    ctx.fillStyle = '#c65d3b'; ctx.beginPath(); ctx.moveTo(x - 66, y - 144); ctx.lineTo(x + 66, y - 144); ctx.lineTo(x, y - 222); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 108, 28, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6; ctx.stroke();
    const glow = ctx.createRadialGradient(x, y - 108, 8, x, y - 108, 130 + Math.sin(t * 2) * 16);
    glow.addColorStop(0, 'rgba(255,209,102,.75)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 108, 130, 0, 7); ctx.fill();
    label(ctx, x, y - 250, lm.name, lm.color);
  } else if (lm.kind === 'volcano' || lm.kind === 'snow') {
    const snow = lm.kind === 'snow';
    ctx.fillStyle = snow ? '#cfe6f5' : '#6b4a44';
    ctx.beginPath(); ctx.moveTo(x - 270, y + 70); ctx.lineTo(x, y - 330); ctx.lineTo(x + 270, y + 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = snow ? '#ffffff' : '#ff7a59';
    ctx.beginPath(); ctx.moveTo(x - 74, y - 222); ctx.lineTo(x, y - 330); ctx.lineTo(x + 74, y - 222); ctx.lineTo(x + 30, y - 252); ctx.lineTo(x, y - 222); ctx.lineTo(x - 34, y - 254); ctx.closePath(); ctx.fill();
    if (!snow) {
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y - 300); ctx.quadraticCurveTo(x + 44, y - 150, x + 24, y + 40); ctx.stroke();
      ctx.fillStyle = 'rgba(90,90,90,.5)';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 18 + i * 16, y - 356 - i * 34 - (t * 12 + i * 20) % 26, 24 + i * 8, 0, 7); ctx.fill(); }
    }
    label(ctx, x, y - 382, lm.name, lm.color);
  } else if (lm.kind === 'falls') {
    ctx.fillStyle = '#7d8a96'; ctx.fillRect(x - 190, y - 200, 380, 240);
    ctx.fillStyle = '#98a7b4'; ctx.fillRect(x - 190, y - 200, 120, 240);
    const grad = ctx.createLinearGradient(0, y - 200, 0, y + 70);
    grad.addColorStop(0, '#bdf3ff'); grad.addColorStop(1, '#3fa7d6');
    ctx.fillStyle = grad; ctx.fillRect(x - 58, y - 198, 116, 260);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) { const fx = x - 44 + i * 18; ctx.beginPath(); ctx.moveTo(fx, y - 240 + ((t * 190 + i * 47) % 70)); ctx.lineTo(fx, y - 140 + ((t * 190 + i * 47) % 70)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(x - 70 + i * 20, y + 62 + Math.sin(t * 5 + i) * 5, 17, 0, 7); ctx.fill(); }
    label(ctx, x, y - 238, lm.name, lm.color);
  } else if (lm.kind === 'ruins') {
    for (let i = 0; i < 6; i++) {
      const px = x - 190 + i * 76, ph = 210 - Math.abs(i - 2.5) * 34;
      ctx.fillStyle = '#e8e0cf'; ctx.fillRect(px - 20, y - ph, 40, ph + 50);
      ctx.fillStyle = '#cbbd9d'; ctx.fillRect(px - 28, y - ph - 18, 56, 20);
      ctx.strokeStyle = 'rgba(120,100,70,.5)'; ctx.lineWidth = 3;
      for (let gy = y - ph + 36; gy < y + 40; gy += 40) { ctx.beginPath(); ctx.moveTo(px - 20, gy); ctx.lineTo(px + 20, gy); ctx.stroke(); }
    }
    ctx.fillStyle = '#d8c7ff'; ctx.beginPath(); ctx.arc(x, y - 300 + Math.sin(t * 2) * 8, 30, 0, 7); ctx.fill();
    label(ctx, x, y - 372, lm.name, lm.color);
  } else if (lm.kind === 'harbor') {
    ctx.fillStyle = '#3fa7d6'; blob(ctx, x - 40, y + 90, 330, 120);
    for (let i = 0; i < 4; i++) {
      const bx = x - 220 + i * 140, by = y + 58 + (i % 2) * 54;
      ctx.fillStyle = '#8a5a33'; ctx.beginPath(); ctx.moveTo(bx - 52, by); ctx.lineTo(bx + 52, by); ctx.lineTo(bx + 32, by + 30); ctx.lineTo(bx - 32, by + 30); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 92); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#ffd166' : '#ffffff';
      ctx.beginPath(); ctx.moveTo(bx + 4, by - 90); ctx.lineTo(bx + 46, by - 18); ctx.lineTo(bx + 4, by - 18); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(x + 150, y - 210, 52, 250);
    ctx.fillStyle = '#e63946'; ctx.fillRect(x + 150, y - 168, 52, 34); ctx.fillRect(x + 150, y - 96, 52, 34);
    ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(x + 176, y - 228, 20, 0, 7); ctx.fill();
    label(ctx, x, y - 288, lm.name, lm.color);
  } else if (lm.kind === 'forest') {
    for (let i = 0; i < 9; i++) drawTree(ctx, x - 220 + (i % 3) * 210 + (i > 5 ? 60 : 0), y - 90 + Math.floor(i / 3) * 105, { s: 1.9, pine: true, hue: i / 9 });
    label(ctx, x, y - 330, lm.name, lm.color);
  } else {
    ctx.fillStyle = '#f0d08a';
    for (const [ox, oy, rx] of [[-160, 30, 260], [120, 10, 300], [0, 66, 340]]) { ctx.beginPath(); ctx.ellipse(x + ox, y + oy, rx, 86, 0, Math.PI, 7); ctx.fill(); }
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(x, y + 58, 250, 62, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    drawTree(ctx, x - 130, y - 6, { s: 1.5, pine: false, hue: 0.9 });
    drawTree(ctx, x + 170, y + 16, { s: 1.3, pine: false, hue: 0.9 });
    label(ctx, x, y - 150, lm.name, lm.color);
  }
}

export function drawPerson(ctx, x, y, color, phase, name, t, hero = false) {
  const bob = Math.abs(Math.sin(phase)) * (hero ? 7 : 2);
  const s = hero ? 1.35 : 1.05;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 24 * s, 8 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 11 * s; ctx.lineCap = 'round';
  const swing = Math.sin(phase) * 15 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 34 * s - bob); ctx.lineTo(x - 11 * s + swing, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 34 * s - bob); ctx.lineTo(x + 11 * s - swing, y); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - 19 * s, y - 78 * s - bob, 38 * s, 50 * s, 13 * s); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 10 * s;
  ctx.beginPath(); ctx.moveTo(x - 17 * s, y - 66 * s - bob); ctx.lineTo(x - 30 * s - swing * 0.6, y - 34 * s - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 17 * s, y - 66 * s - bob); ctx.lineTo(x + 30 * s + swing * 0.6, y - 34 * s - bob); ctx.stroke();
  ctx.fillStyle = '#ffcf9f'; ctx.beginPath(); ctx.arc(x, y - 96 * s - bob, 18 * s, 0, 7); ctx.fill();
  ctx.fillStyle = hero ? '#ffd166' : '#5b3a24';
  ctx.beginPath(); ctx.arc(x, y - 104 * s - bob, 18 * s, Math.PI, 7); ctx.fill();
  if (hero) { ctx.fillStyle = '#2a9d8f'; ctx.fillRect(x - 24 * s, y - 112 * s - bob, 48 * s, 9 * s); }
  if (name) {
    ctx.font = `900 ${hero ? 21 : 18}px system-ui`; ctx.textAlign = 'center';
    const tw = ctx.measureText(name).width + 18;
    ctx.fillStyle = hero ? 'rgba(230,57,70,.92)' : 'rgba(18,32,44,.8)';
    ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 148 * s - bob, tw, 27, 13); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(name, x, y - 148 * s - bob + 20);
  }
}

export function drawCart(ctx, x, y, angle, occupied) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 20, 78, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5a33'; ctx.beginPath(); ctx.roundRect(-72, -34, 144, 62, 16); ctx.fill();
  ctx.fillStyle = '#a9713f'; ctx.beginPath(); ctx.roundRect(-72, -34, 144, 24, 12); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-58, -28, 34, 26); ctx.fillStyle = '#e63946'; ctx.fillRect(-16, -28, 34, 26); ctx.fillStyle = '#2a9d8f'; ctx.fillRect(26, -28, 34, 26);
  for (const [wx, wy] of [[-46, 30], [46, 30], [-46, -36], [46, -36]]) {
    ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(wx, wy, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9d9d9'; ctx.beginPath(); ctx.arc(wx, wy, 8, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.roundRect(58, -18, 26, 36, 8); ctx.fill();
  ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(82, -10, 7, 0, 7); ctx.arc(82, 10, 7, 0, 7); ctx.fill();
  ctx.restore();
  if (!occupied) label(ctx, x, y - 74, 'CART — press E', '#ffd166');
}
