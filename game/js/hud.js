// Persistent HUD: quest, compass, minimap with route, stats. Visible in every screenshot.
import { WORLD, LANDMARKS, ROUTE } from './world.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(14,28,40,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 2.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#fff', weight = 800, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function drawHud(ctx, w, h, state) {
  // title + quest panel, top-left
  panel(ctx, 18, 16, 430, 158);
  text(ctx, 'AURELIA VALE', 38, 52, 34, '#ffd166', 900);
  text(ctx, 'OPEN WORLD  •  walk, drive, discover', 38, 78, 16, '#bfe9ff', 700);
  const q = state.quest;
  if (q) {
    const d = Math.round(Math.hypot(state.pos.x - q.x, state.pos.y - q.y) / 10);
    text(ctx, `◆ QUEST ${state.questIndex + 1}/6 — ${q.title}`, 38, 112, 20, '#ffffff', 900);
    text(ctx, `${q.text}`, 38, 138, 15.5, '#d7eefc', 600);
    text(ctx, `${q.giver}  •  ${d} m  •  reward ${q.reward} gold`, 38, 162, 15.5, '#ffd166', 800);
  } else {
    text(ctx, '★ ALL QUESTS COMPLETE — free roam!', 38, 116, 20, '#8fe3a8', 900);
    text(ctx, 'The whole vale knows your name now.', 38, 142, 16, '#d7eefc', 600);
  }
  // compass, top-center
  const cx = w / 2;
  panel(ctx, cx - 190, 16, 380, 52);
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const heading = state.heading; // radians, 0 = east
  for (let i = -3; i <= 3; i++) {
    const idx = ((Math.round(heading / (Math.PI / 4)) + i) % 8 + 8) % 8;
    text(ctx, dirs[idx], cx + i * 52, 52, i === 0 ? 27 : 18, i === 0 ? '#ffd166' : '#9fc6dd', 900, 'center');
  }
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(cx - 9, 20); ctx.lineTo(cx + 9, 20); ctx.lineTo(cx, 34); ctx.closePath(); ctx.fill();
  if (q) {
    const ang = Math.atan2(q.y - state.pos.y, q.x - state.pos.x);
    let diff = ang - heading; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    const mx = cx + Math.max(-170, Math.min(170, diff * 130));
    text(ctx, '◆', mx, 52, 22, '#ffd166', 900, 'center');
  }
  // minimap, top-right: world, river, route, landmarks, player arrow, quest diamond
  const mw = 330, mh = 224, mx0 = w - mw - 18, my0 = 16;
  panel(ctx, mx0 - 8, my0 - 8, mw + 16, mh + 44);
  drawMapInto(ctx, mx0, my0, mw, mh, state, false);
  text(ctx, 'MAP — golden route  •  press M', mx0 + mw / 2, my0 + mh + 28, 16, '#ffd166', 900, 'center');
  // stats, bottom-left
  panel(ctx, 18, h - 104, 470, 88);
  text(ctx, `♥ ${state.hp}   ⚡ ${Math.round(state.stamina)}%   ◈ ${state.gold} gold   ✦ shards ${state.gotShards.size}/10`, 38, h - 66, 19, '#fff', 900);
  text(ctx, `Discovered ${state.discovered.size}/8 landmarks   •   Level ${state.level} explorer`, 38, h - 36, 16, '#bfe9ff', 700);
  // mode + speed + controls, bottom-right
  panel(ctx, w - 488, h - 104, 470, 88);
  text(ctx, state.driving ? `🚗 DRIVING CART — ${Math.round(state.speed * 3.6)} km/h` : `🚶 ON FOOT — ${Math.round(state.speed * 3.6)} km/h`, w - 468, h - 66, 20, '#ffd166', 900);
  text(ctx, 'WASD move • Shift sprint • E cart/talk • M map', w - 468, h - 36, 15.5, '#d7eefc', 700);
  // zone banner + toast + dialogue
  if (state.zone) {
    panel(ctx, w / 2 - 230, 78, 460, 66, 0.72);
    text(ctx, state.zone.name, w / 2, 108, 27, '#ffffff', 900, 'center');
    text(ctx, state.zone.blurb, w / 2, 132, 16, '#ffe9a3', 700, 'center');
  }
  if (state.toast && state.toastUntil > state.now) {
    ctx.font = '900 24px system-ui'; const tw = ctx.measureText(state.toast).width + 56;
    panel(ctx, w / 2 - tw / 2, h - 196, tw, 54, 0.9);
    text(ctx, state.toast, w / 2, h - 160, 24, '#ffd166', 900, 'center');
  }
  if (state.dialogue) {
    panel(ctx, w / 2 - 380, h - 300, 760, 92, 0.92);
    text(ctx, state.dialogue.name, w / 2 - 348, h - 262, 21, '#ffd166', 900);
    text(ctx, `“${state.dialogue.line}”`, w / 2 - 348, h - 230, 19, '#ffffff', 600);
  }
}

export function drawMapInto(ctx, x0, y0, mw, mh, state, big) {
  const sx = (x) => x0 + (x / WORLD.w) * mw, sy = (y) => y0 + (y / WORLD.h) * mh;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x0, y0, mw, mh, 12); ctx.clip();
  ctx.fillStyle = '#79c25f'; ctx.fillRect(x0, y0, mw, mh);
  ctx.fillStyle = 'rgba(232,196,124,.75)'; ctx.beginPath(); ctx.ellipse(sx(2250), sy(1520), mw * 0.13, mh * 0.13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(244,251,255,.8)'; ctx.beginPath(); ctx.ellipse(sx(2720), sy(1900), mw * 0.11, mh * 0.12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#4e8f57'; ctx.beginPath(); ctx.ellipse(sx(1050), sy(1450), mw * 0.11, mh * 0.12, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3fa7d6'; ctx.lineWidth = big ? 26 : 15; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 120) { const x = WORLD.riverX + Math.sin(y / 420) * 70; y === 0 ? ctx.moveTo(sx(x), sy(y)) : ctx.lineTo(sx(x), sy(y)); }
  ctx.stroke();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = big ? 10 : 6;
  ctx.beginPath(); ctx.moveTo(sx(WORLD.riverX - 280), sy(WORLD.bridgeY)); ctx.lineTo(sx(WORLD.riverX + 280), sy(WORLD.bridgeY)); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = big ? 6 : 4; ctx.setLineDash([2, big ? 12 : 8]);
  ctx.beginPath(); ROUTE.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))); ctx.stroke(); ctx.setLineDash([]);
  for (const lm of LANDMARKS) {
    ctx.fillStyle = lm.color; ctx.strokeStyle = '#14304a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), big ? 11 : 7, 0, 7); ctx.fill(); ctx.stroke();
    if (big) { text(ctx, lm.name, sx(lm.x) + 2, sy(lm.y) - 16, 19, 'rgba(14,28,40,.85)', 900, 'center'); text(ctx, lm.name, sx(lm.x), sy(lm.y) - 18, 19, '#ffffff', 900, 'center'); }
  }
  if (state.quest) {
    const qx = sx(state.quest.x), qy = sy(state.quest.y);
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(qx, qy - 15); ctx.lineTo(qx + 11, qy); ctx.lineTo(qx, qy + 15); ctx.lineTo(qx - 11, qy); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (state.waypoint) { text(ctx, '✕', sx(state.waypoint.x), sy(state.waypoint.y) + 7, 22, '#e63946', 900, 'center'); }
  // player arrow
  const px = sx(state.pos.x), py = sy(state.pos.y);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.heading);
  ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x0, y0, mw, mh, 12); ctx.stroke();
}

export function drawFullMap(ctx, w, h, state) {
  ctx.fillStyle = 'rgba(10,22,34,.88)'; ctx.fillRect(0, 0, w, h);
  text(ctx, 'AURELIA VALE — WORLD MAP', w / 2, 58, 38, '#ffd166', 900, 'center');
  text(ctx, 'Golden route crosses the Great Bridge • ◆ is your quest • red arrow is you • M to close', w / 2, 88, 18, '#bfe9ff', 700, 'center');
  const mw = Math.min(w - 220, (h - 210) * (WORLD.w / WORLD.h)), mh = mw * (WORLD.h / WORLD.w);
  drawMapInto(ctx, (w - mw) / 2, 112, mw, mh, state, true);
  const q = state.quest;
  if (q) text(ctx, `Quest ${state.questIndex + 1}/6: ${q.title} — ${q.text}  (${q.reward} gold)`, w / 2, 112 + mh + 42, 20, '#ffffff', 800, 'center');
}
