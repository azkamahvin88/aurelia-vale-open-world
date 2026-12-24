// Aurelia Vale game loop: walk or drive anywhere, follow quests, discover landmarks.
import { WORLD, QUESTS, NPCS, SHARDS, LANDMARKS, buildScatter, blocked, zoneAt } from './world.js';
import { drawWorld } from './render.js';
import { drawHud, drawFullMap } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scatter = buildScatter();
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';

const state = {
  player: { x: 760, y: 900 }, cart: { x: 860, y: 960, angle: -0.5 },
  driving: false, heading: -0.7, speed: 0, walkPhase: 0,
  hp: 100, stamina: 100, gold: 40, level: 1,
  questIndex: 0, shards: SHARDS, gotShards: new Set(), discovered: new Set(),
  zone: null, toast: '', toastUntil: 0, dialogue: null, waypoint: null,
  mapOpen: false, now: 0, camBias: 0.62,
};
Object.defineProperty(state, 'pos', { get() { return state.driving ? state.cart : state.player; } });
Object.defineProperty(state, 'quest', { get() { return QUESTS[state.questIndex] || null; } });

// Deterministic screenshot staging: same real game, placed at the planned vista.
if (shot === 'cover') { state.player = { x: 560, y: 820 }; state.cart = { x: 300, y: 900, angle: -0.6 }; state.heading = -1.2; state.camBias = 0.92; state.zone = LANDMARKS[0]; state.discovered.add('sunspire'); }
if (shot === 'map') { state.player = { x: 1450, y: 1050 }; state.cart = { x: 1560, y: 1160, angle: 0 }; state.mapOpen = true; state.heading = 0; }
if (shot === 'vehicle') { state.driving = true; state.cart = { x: 1680, y: 1120, angle: 0 }; state.player = { x: 1680, y: 1120 }; state.heading = 0; state.questIndex = 1; state.speed = 9; }
if (shot === 'task') {
  state.player = { x: 1180, y: 560 }; state.cart = { x: 1030, y: 680, angle: 0.4 }; state.heading = -1.4;
  state.zone = LANDMARKS[1]; state.discovered.add('falls'); state.dialogue = { name: 'Keeper Mira — Crystal Falls', line: 'You rang the dawn bell! The falls sing your name now. +120 gold' };
  state.toast = '★ QUEST COMPLETE: Light the Sunspire  +120 gold'; state.toastUntil = 1e9; state.gold = 160;
}

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); keys.add(k);
  if (k === 'm') state.mapOpen = !state.mapOpen;
  if (k === 'e' || k === 'f') interact();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const wx = state.pos.x + (e.clientX - r.left) / r.width * canvas.width - canvas.width / 2;
  const wy = state.pos.y + (e.clientY - r.top) / r.height * canvas.height - canvas.height / 2;
  state.waypoint = { x: Math.max(60, Math.min(WORLD.w - 60, wx)), y: Math.max(80, Math.min(WORLD.h - 60, wy)) };
  toast('Waypoint set — follow the red ✕ on the minimap');
});

function toast(msg) { state.toast = msg; state.toastUntil = state.now + 3.4; }

function interact() {
  const p = state.pos;
  if (state.driving) {
    state.driving = false;
    state.player = { x: state.cart.x + 70, y: state.cart.y + 40 };
    toast('You hop out of the cart');
    return;
  }
  if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 130) {
    state.driving = true; state.dialogue = null;
    toast('Driving! WASD to steer, E to hop out');
    return;
  }
  for (const npc of NPCS) {
    if (Math.hypot(p.x - npc.x, p.y - npc.y) < 150) { state.dialogue = npc; return; }
  }
  state.dialogue = null;
}

function step(dt) {
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  const moving = dx !== 0 || dy !== 0;
  const sprint = (keys.has('shift')) && state.stamina > 1 && !state.driving;
  const base = state.driving ? 430 : sprint ? 330 : 215;
  state.speed = moving ? base / 48 : Math.max(0, state.speed - dt * 14);
  if (moving) {
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    state.heading = Math.atan2(dy, dx);
    const nx = state.pos.x + dx * base * dt, ny = state.pos.y + dy * base * dt;
    if (!blocked(nx, state.pos.y)) state.pos.x = nx;
    if (!blocked(state.pos.x, ny)) state.pos.y = ny;
    if (state.driving) { state.cart.angle = state.heading; state.player.x = state.cart.x; state.player.y = state.cart.y; }
    else state.walkPhase += dt * (sprint ? 13 : 9);
    if (sprint) state.stamina = Math.max(0, state.stamina - dt * 22);
  }
  if (!sprint) state.stamina = Math.min(100, state.stamina + dt * 13);
  // discovery + zone banner
  const zone = zoneAt(state.pos.x, state.pos.y);
  if (zone && (!state.zone || state.zone.id !== zone.id) && !state.discovered.has(zone.id)) {
    state.discovered.add(zone.id); state.gold += 25;
    toast(`✦ Discovered ${zone.name}  +25 gold`);
  }
  state.zone = zone;
  // shards
  SHARDS.forEach(([sx, sy], i) => {
    if (!state.gotShards.has(i) && Math.hypot(state.pos.x - sx, state.pos.y - sy) < 70) {
      state.gotShards.add(i); state.gold += 60; toast(`✦ Sky shard ${state.gotShards.size}/10  +60 gold`);
    }
  });
  // quest completion by reaching the beacon
  const q = state.quest;
  if (q && Math.hypot(state.pos.x - q.x, state.pos.y - q.y) < 95) {
    state.gold += q.reward; state.level = 1 + Math.floor((state.questIndex + 1) / 2);
    toast(`★ QUEST COMPLETE: ${q.title}  +${q.reward} gold`);
    state.questIndex += 1;
    if (!state.quest) toast('★★★ You are the legend of Aurelia Vale! Free roam unlocked');
  }
  if (state.waypoint && Math.hypot(state.pos.x - state.waypoint.x, state.pos.y - state.waypoint.y) < 60) {
    state.waypoint = null; toast('Waypoint reached');
  }
}

function resize() {
  canvas.width = 1280; canvas.height = 720;
}
resize();

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  state.now += dt;
  if (!state.mapOpen && !shot) step(dt); // staged screenshots hold their pose; live play steps normally
  const w = canvas.width, h = canvas.height;
  const camX = Math.max(0, Math.min(WORLD.w - w, state.pos.x - w / 2));
  const camY = Math.max(-220, Math.min(WORLD.h - h + 120, state.pos.y - h * state.camBias));
  drawWorld(ctx, { camX, camY, w, h }, state, scatter, state.now);
  if (state.mapOpen) drawFullMap(ctx, w, h, state); else drawHud(ctx, w, h, state);
  document.getElementById('status').textContent =
    `Aurelia Vale. ${state.driving ? 'Driving cart' : 'On foot'} at ${Math.round(state.pos.x)}, ${Math.round(state.pos.y)}. Quest: ${state.quest ? state.quest.title : 'all complete'}.`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
