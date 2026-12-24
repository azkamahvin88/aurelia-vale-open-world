// Aurelia Vale world data: one huge crossable valley, named landmarks, roads, quests.
// Everything is deterministic so screenshots and play sessions show the same living world.

export const WORLD = { w: 3400, h: 2300, riverX: 1680, riverW: 190, bridgeY: 1120, bridgeH: 150 };

export const LANDMARKS = [
  { id: 'sunspire', name: 'SUNSPIRE TOWER', x: 620, y: 520, kind: 'tower', color: '#ffd166', blurb: 'The golden beacon of the vale' },
  { id: 'falls', name: 'CRYSTAL FALLS', x: 1180, y: 380, kind: 'falls', color: '#7fe7ff', blurb: 'Water that sings in the wind' },
  { id: 'harbor', name: 'LANTERN HARBOR', x: 520, y: 1780, kind: 'harbor', color: '#ffb37f', blurb: 'Boats, bells and hot bread' },
  { id: 'ruins', name: 'SKY RUINS', x: 2380, y: 460, kind: 'ruins', color: '#d8c7ff', blurb: 'Pillars older than the river' },
  { id: 'volcano', name: 'EMBER PEAK', x: 2920, y: 820, kind: 'volcano', color: '#ff7a59', blurb: 'It breathes, slowly, in orange' },
  { id: 'snow', name: 'FROSTCROWN', x: 2620, y: 1760, kind: 'snow', color: '#eaf6ff', blurb: 'Snow that never melts' },
  { id: 'forest', name: 'WHISPER PINES', x: 1050, y: 1450, kind: 'forest', color: '#8fe3a8', blurb: 'Every pine knows a secret' },
  { id: 'dunes', name: 'AMBER DUNES', x: 2150, y: 1500, kind: 'dunes', color: '#ffcf87', blurb: 'A small desert with big mirages' },
];

export const QUESTS = [
  { title: 'Light the Sunspire', giver: 'Keeper Mira', x: 620, y: 610, reward: 120, text: 'Reach Sunspire Tower and ring the dawn bell.' },
  { title: 'Cross the Great Bridge', giver: 'Ferryman Oto', x: 1960, y: 1120, reward: 160, text: 'Take the cart east across the river bridge.' },
  { title: 'Shards of the Sky Ruins', giver: 'Archivist Pell', x: 2380, y: 560, reward: 220, text: 'Collect the sky shard among the old pillars.' },
  { title: 'Ember Peak Offering', giver: 'Smitha Rho', x: 2840, y: 980, reward: 300, text: 'Carry the ember charm to the volcano shrine.' },
  { title: 'The Frostcrown Signal', giver: 'Warden Ilo', x: 2620, y: 1850, reward: 380, text: 'Raise the signal flag above the snow line.' },
  { title: 'Home to Lantern Harbor', giver: 'Captain Sera', x: 560, y: 1680, reward: 500, text: 'Return west and tell the harbor what you saw.' },
];

export const NPCS = [
  { name: 'Keeper Mira', x: 690, y: 640, color: '#ffd166', line: 'The bell wakes the whole valley, traveler.' },
  { name: 'Ferryman Oto', x: 1480, y: 1010, color: '#7fe7ff', line: 'Cart or boots, the bridge does not mind.' },
  { name: 'Archivist Pell', x: 2300, y: 580, color: '#d8c7ff', line: 'These pillars pointed at a sky we forgot.' },
  { name: 'Smitha Rho', x: 2760, y: 1040, color: '#ff7a59', line: 'Ember Peak is grumpy, not evil. Mostly.' },
  { name: 'Captain Sera', x: 620, y: 1690, color: '#ffb37f', line: 'Every road in Aurelia ends at my harbor.' },
  { name: 'Warden Ilo', x: 2540, y: 1860, color: '#eaf6ff', line: 'Flag up, and the snow lets you pass.' },
];

// The golden route: harbor -> forest -> sunspire -> falls -> bridge -> ruins -> ember -> frostcrown.
export const ROUTE = [
  [560, 1680], [1050, 1450], [700, 950], [620, 610], [1180, 470],
  [1450, 900], [1680, 1120], [2050, 900], [2380, 560], [2840, 980],
  [2620, 1500], [2620, 1850],
];

export const ROADS = [
  [[420, 1850], [900, 1500], [1050, 1120], [760, 760], [620, 610]],
  [[620, 610], [1000, 520], [1330, 760], [1500, 1080], [1880, 1120], [2200, 820], [2380, 560]],
  [[1880, 1120], [2350, 1250], [2620, 1560], [2620, 1850]],
  [[2380, 560], [2680, 760], [2840, 980]],
];

export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildScatter() {
  const rnd = seeded(20261224);
  const trees = [], houses = [], rocks = [], flowers = [], lamps = [];
  for (let i = 0; i < 300; i++) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 120 + rnd() * (WORLD.h - 200);
    if (Math.abs(x - WORLD.riverX) < 150) continue;
    const pine = x < 1500 || y < 900;
    if (LANDMARKS.some(lm => (x-lm.x)**2 + (y-lm.y)**2 < 300*300)) continue;
    if (ROUTE.some(([rx,ry]) => (x-rx)**2 + (y-ry)**2 < 150*150)) continue;
    trees.push({ x, y, s: 0.55 + rnd() * 0.65, pine, hue: rnd() });
  }
  const villages = [[520, 1720], [980, 860], [2240, 760], [2500, 1680], [1200, 1280]];
  for (const [vx, vy] of villages) {
    for (let i = 0; i < 9; i++) {
      houses.push({ x: vx + (rnd() - 0.5) * 360, y: vy + (rnd() - 0.5) * 240, s: 0.8 + rnd() * 0.7, roof: ['#c65d3b', '#8a5aa8', '#3f7f8c', '#d9a441'][i % 4] });
    }
  }
  for (let i = 0; i < 130; i++) { const rx = 60 + rnd() * (WORLD.w - 120), ry = 100 + rnd() * (WORLD.h - 160); if (Math.abs(rx - WORLD.riverX) < 320 && Math.abs(ry - WORLD.bridgeY) < 130) continue; rocks.push({ x: rx, y: ry, s: 0.5 + rnd() * 1.3 }); }
  for (let i = 0; i < 700; i++) flowers.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, c: ['#ffd166', '#ff8fab', '#ffffff', '#b8f1ff'][i % 4] });
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    for (let t = 0.15; t < 1; t += 0.28) {
      lamps.push({ x: road[i][0] + (road[i + 1][0] - road[i][0]) * t + 26, y: road[i][1] + (road[i + 1][1] - road[i][1]) * t + 18 });
    }
  }
  return { trees, houses, rocks, flowers, lamps };
}

export const SHARDS = [
  [900, 420], [1350, 980], [2050, 620], [2380, 560], [2980, 1250],
  [2620, 1850], [760, 1950], [1800, 1720], [420, 980], [3150, 420],
];

export function inRiver(x, y) {
  const bend = Math.sin(y / 420) * 70;
  return Math.abs(x - (WORLD.riverX + bend)) < WORLD.riverW / 2;
}
export function onBridge(x, y) {
  return Math.abs(y - WORLD.bridgeY) < WORLD.bridgeH / 2 && x > WORLD.riverX - 260 && x < WORLD.riverX + 260;
}
export function blocked(x, y) {
  if (x < 50 || y < 70 || x > WORLD.w - 50 || y > WORLD.h - 50) return true;
  if (inRiver(x, y) && !onBridge(x, y)) return true;
  for (const [mx, my, r] of [[2920, 800, 210], [2620, 1740, 190], [1180, 330, 150]]) {
    if ((x - mx) ** 2 + (y - my) ** 2 < r * r && y < my + 60) return true;
  }
  return false;
}
export function zoneAt(x, y) {
  let best = null, bd = 1e12;
  for (const lm of LANDMARKS) { const d = (x - lm.x) ** 2 + (y - lm.y) ** 2; if (d < bd) { bd = d; best = lm; } }
  return bd < 560 * 560 ? best : null;
}
