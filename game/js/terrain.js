// terrain.js — paints the valley floor once onto an offscreen canvas (biomes,
// lake, river, sea, roads, town plaza) and scatters every tree, rock and cactus
// with a seeded random generator, so the world is identical on every visit.

import { WORLD, BIOMES, LAKE, SEA_Y, RIVER, ROADS, LANDMARKS } from './world-data.js';

export const GROUND_SCALE = 0.5; // ground canvas is half world size, drawn scaled up

// Small deterministic RNG (mulberry32) — same valley every load.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function biomeAt(x, y) {
  let best = BIOMES[0], bestScore = -1;
  for (const b of BIOMES) {
    const dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
    const score = 1 - (dx * dx + dy * dy);
    if (score > bestScore) { bestScore = score; best = b; }
  }
  return best;
}

export function isWater(x, y) {
  if (y > SEA_Y) return true;
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  if (dx * dx + dy * dy < 1) return true;
  for (let i = 0; i < RIVER.length - 1; i++) {
    if (distToSegment(x, y, RIVER[i], RIVER[i + 1]) < 46) return true;
  }
  return false;
}

export function distToSegment(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy)));
  const dx = px - (a[0] + vx * t), dy = py - (a[1] + vy * t);
  return Math.hypot(dx, dy);
}

export function nearRoad(x, y, margin) {
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      if (distToSegment(x, y, road[i], road[i + 1]) < margin) return true;
  return false;
}

function paintGround() {
  const c = document.createElement('canvas');
  c.width = WORLD.w * GROUND_SCALE; c.height = WORLD.h * GROUND_SCALE;
  const g = c.getContext('2d');
  const S = GROUND_SCALE;
  const rnd = seededRandom(20261224);

  g.fillStyle = '#7fae56'; g.fillRect(0, 0, c.width, c.height);

  // Biome ellipses, feathered with many soft overlapping dabs.
  for (const b of BIOMES) {
    for (let i = 0; i < 260; i++) {
      const ang = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      const x = (b.x + Math.cos(ang) * r * b.rx) * S;
      const y = (b.y + Math.sin(ang) * r * b.ry) * S;
      const rad = (90 + rnd() * 190) * S;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, b.base + 'cc'); grad.addColorStop(1, b.base + '00');
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
  }
  // Ground flecks for texture.
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    g.fillStyle = biomeAt(x, y).fleck;
    g.globalAlpha = 0.25 + rnd() * 0.4;
    g.fillRect(x * S, y * S, (3 + rnd() * 7) * S, (2 + rnd() * 4) * S);
  }
  g.globalAlpha = 1;

  // Sandy shore band, then the sea.
  g.fillStyle = '#ecd9a0'; g.fillRect(0, (SEA_Y - 46) * S, c.width, 60 * S);
  const sea = g.createLinearGradient(0, SEA_Y * S, 0, c.height);
  sea.addColorStop(0, '#3d8fb5'); sea.addColorStop(1, '#1f5f83');
  g.fillStyle = sea; g.fillRect(0, SEA_Y * S, c.width, c.height - SEA_Y * S);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3 * S;
  g.beginPath();
  for (let x = 0; x <= WORLD.w; x += 60) {
    const y = (SEA_Y + 8 + Math.sin(x * 0.01) * 7) * S;
    x === 0 ? g.moveTo(x * S, y) : g.lineTo(x * S, y);
  }
  g.stroke();

  // Lake and river with pale banks.
  const paintWaterPath = (pts, width) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#e8d49a'; g.lineWidth = (width + 26) * S;
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S)); g.stroke();
    g.strokeStyle = '#4a9ec4'; g.lineWidth = width * S;
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S)); g.stroke();
  };
  paintWaterPath(RIVER, 84);
  g.fillStyle = '#e8d49a';
  g.beginPath(); g.ellipse(LAKE.x * S, LAKE.y * S, (LAKE.rx + 22) * S, (LAKE.ry + 22) * S, 0, 0, Math.PI * 2); g.fill();
  const lakeGrad = g.createRadialGradient(LAKE.x * S, LAKE.y * S, 40, LAKE.x * S, LAKE.y * S, LAKE.rx * S);
  lakeGrad.addColorStop(0, '#5db3d6'); lakeGrad.addColorStop(1, '#3583ad');
  g.fillStyle = lakeGrad;
  g.beginPath(); g.ellipse(LAKE.x * S, LAKE.y * S, LAKE.rx * S, LAKE.ry * S, 0, 0, Math.PI * 2); g.fill();

  // Dirt roads: wide pale underlay, narrower track, dashed centre stones.
  for (const road of ROADS) {
    const trace = () => { g.beginPath(); road.forEach(([x, y], i) => i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S)); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#c9b183'; g.lineWidth = 74 * S; trace(); g.stroke();
    g.strokeStyle = '#dcc491'; g.lineWidth = 58 * S; trace(); g.stroke();
    g.strokeStyle = 'rgba(150,124,80,.5)'; g.lineWidth = 4 * S;
    g.setLineDash([16 * S, 22 * S]); trace(); g.stroke(); g.setLineDash([]);
  }

  // Emberfall plaza and harbor pier deck.
  g.fillStyle = '#d8c49a';
  g.beginPath(); g.ellipse(1500 * S, 2660 * S, 300 * S, 215 * S, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b89a68'; g.lineWidth = 5 * S;
  g.beginPath(); g.ellipse(1500 * S, 2660 * S, 300 * S, 215 * S, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#a97c50'; g.fillRect(760 * S, 3400 * S, 300 * S, 190 * S);
  g.strokeStyle = 'rgba(90,60,35,.6)'; g.lineWidth = 3 * S;
  for (let x = 780; x < 1060; x += 42) { g.beginPath(); g.moveTo(x * S, 3400 * S); g.lineTo(x * S, 3590 * S); g.stroke(); }

  // Sunflower farm field stripes, grand port concrete apron, canyon gorge.
  for (let i = 0; i < 7; i++) {
    g.fillStyle = i % 2 ? '#b7c45e' : '#9db354';
    g.fillRect((2280 + i * 130) * S, 3120 * S, 130 * S, 420 * S);
  }
  g.fillStyle = '#b9b3a4'; g.fillRect(5300 * S, 3080 * S, 760 * S, 440 * S);
  g.strokeStyle = 'rgba(90,85,70,.55)'; g.lineWidth = 3 * S;
  for (let x = 5340; x < 6060; x += 90) { g.beginPath(); g.moveTo(x * S, 3080 * S); g.lineTo(x * S, 3520 * S); g.stroke(); }
  g.fillStyle = '#8a4a2a';
  g.beginPath(); g.ellipse(5480 * S, 2150 * S, 430 * S, 150 * S, 0.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#6e3517';
  g.beginPath(); g.ellipse(5480 * S, 2150 * S, 360 * S, 105 * S, 0.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a9ec4';
  g.beginPath(); g.ellipse(5480 * S, 2160 * S, 300 * S, 34 * S, 0.5, 0, Math.PI * 2); g.fill();
  // Ash field darkening around the volcano, lava cracks.
  const ash = g.createRadialGradient(5780 * S, 980 * S, 60, 5780 * S, 980 * S, 620 * S);
  ash.addColorStop(0, 'rgba(52,40,38,.85)'); ash.addColorStop(1, 'rgba(52,40,38,0)');
  g.fillStyle = ash; g.fillRect(5100 * S, 300 * S, 1300 * S, 1400 * S);
  g.strokeStyle = 'rgba(255,110,40,.8)'; g.lineWidth = 5 * S; g.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[5780, 1080, 5660, 1280], [5840, 1060, 5980, 1240], [5700, 900, 5520, 820]]) {
    g.beginPath(); g.moveTo(x1 * S, y1 * S); g.lineTo(x2 * S, y2 * S); g.stroke();
  }

  return c;
}

// Props are the y-sorted scenery: trees, rocks, cacti, glowing mushrooms, lamps.
function scatterProps() {
  const rnd = seededRandom(987654);
  const props = [];
  const clearOf = (x, y) =>
    !isWater(x, y) && !nearRoad(x, y, 78) &&
    LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > 210) &&
    Math.hypot(x - 1500, y - 2660) > 330;

  const scatter = (count, kind, test) => {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 40) {
      const x = 90 + rnd() * (WORLD.w - 180), y = 90 + rnd() * (WORLD.h - 260);
      if (!clearOf(x, y) || !test(x, y)) continue;
      props.push({ kind, x, y, s: 0.8 + rnd() * 0.55, seed: rnd() * 1000 });
      placed++;
    }
  };
  scatter(340, 'pine', (x, y) => ['pinewood', 'grove', 'snow'].includes(biomeAt(x, y).name));
  scatter(230, 'oak', (x, y) => ['meadow', 'heath', 'grove'].includes(biomeAt(x, y).name));
  scatter(90, 'cactus', (x, y) => biomeAt(x, y).name === 'desert');
  scatter(120, 'rock', () => true);
  scatter(70, 'shroom', (x, y) => Math.hypot(x - 1880, y - 740) < 620);
  scatter(160, 'flowers', (x, y) => ['meadow', 'grove', 'heath'].includes(biomeAt(x, y).name));
  scatter(70, 'palm', (x, y) => y > 3150 && y < SEA_Y - 30);
  scatter(150, 'sunflower', (x, y) => x > 2280 && x < 3200 && y > 3120 && y < 3540);
  scatter(60, 'obsidianrock', (x, y) => biomeAt(x, y).name === 'ashlands');
  scatter(80, 'cactus', (x, y) => biomeAt(x, y).name === 'canyon');
  // Town lamps ring the plaza; road lamps mark the main junctions.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    props.push({ kind: 'lamp', x: 1500 + Math.cos(a) * 265, y: 2660 + Math.sin(a) * 185, s: 1, seed: i });
  }
  for (const [x, y] of [[1980, 2780], [2600, 1800], [1100, 1240], [900, 3380], [3500, 1980], [4300, 2750]])
    props.push({ kind: 'lamp', x: x + 55, y: y - 40, s: 1, seed: x });
  return props;
}

// Buildings and landmark structures, with collision circles.
export const STRUCTURES = [
  // Emberfall Town houses around the plaza.
  { kind: 'house', x: 1290, y: 2520, w: 150, h: 110, roof: '#a8442f', wall: '#f3e2c2', label: 'Bakery' },
  { kind: 'house', x: 1500, y: 2460, w: 170, h: 120, roof: '#7a4a8f', wall: '#efe6d8', label: 'Post Office' },
  { kind: 'house', x: 1715, y: 2530, w: 150, h: 110, roof: '#31517d', wall: '#f6ead2', label: 'Inn' },
  { kind: 'house', x: 1265, y: 2790, w: 140, h: 105, roof: '#4e7d46', wall: '#f3e2c2', label: 'Smithy' },
  { kind: 'house', x: 1740, y: 2800, w: 145, h: 105, roof: '#b8860b', wall: '#f8efdb', label: 'Market' },
  { kind: 'house', x: 1500, y: 2865, w: 160, h: 100, roof: '#8f3a4a', wall: '#efe6d8', label: 'Guild Hall' },
  { kind: 'fountain', x: 1500, y: 2660, w: 90, h: 90 },
  // Landmark structures.
  { kind: 'lighthouse', x: 430, y: 3120, w: 90, h: 90 },
  { kind: 'windmill', x: 2350, y: 2860, w: 120, h: 120 },
  { kind: 'tower', x: 2600, y: 1680, w: 110, h: 110 },
  { kind: 'shrine', x: 4450, y: 610, w: 150, h: 110 },
  { kind: 'ruins', x: 4300, y: 2720, w: 260, h: 170 },
  { kind: 'cave', x: 3050, y: 920, w: 230, h: 150 },
  { kind: 'campfire', x: 1100, y: 1200, w: 80, h: 80 },
  { kind: 'tent', x: 1010, y: 1130, w: 110, h: 90 },
  { kind: 'tent', x: 1200, y: 1140, w: 110, h: 90 },
  { kind: 'stones', x: 3500, y: 1950, w: 300, h: 300 },
  { kind: 'arch', x: 4740, y: 1640, w: 320, h: 200 },
  { kind: 'boat', x: 820, y: 3500, w: 130, h: 60 },
  { kind: 'boat', x: 1000, y: 3540, w: 130, h: 60 },
  { kind: 'stall', x: 1620, y: 2620, w: 100, h: 80 },
  { kind: 'stall', x: 1390, y: 2620, w: 100, h: 80 },
  // v2 east and north landmarks.
  { kind: 'volcano', x: 5780, y: 980, w: 520, h: 380 },
  { kind: 'canyonbridge', x: 5480, y: 2150, w: 560, h: 220 },
  { kind: 'crane', x: 5450, y: 3380, w: 120, h: 160 },
  { kind: 'crane', x: 5900, y: 3360, w: 120, h: 160 },
  { kind: 'warehouse', x: 5650, y: 3180, w: 300, h: 130, label: 'Grand Port Azure' },
  { kind: 'observatory', x: 3720, y: 430, w: 170, h: 140 },
  { kind: 'waterfall', x: 2780, y: 460, w: 260, h: 200 },
  { kind: 'springs', x: 4780, y: 1120, w: 300, h: 200 },
  { kind: 'barn', x: 2720, y: 3260, w: 190, h: 130, label: 'Sunflower Farm' },
  { kind: 'wreck', x: 380, y: 2620, w: 220, h: 120 },
  { kind: 'house', x: 5550, y: 1260, w: 130, h: 100, roof: '#8f3a2a', wall: '#efe6d8', label: 'Field Lab' },
  { kind: 'house', x: 5320, y: 2320, w: 130, h: 100, roof: '#c96f3b', wall: '#f6ead2', label: 'Canyon Lodge' },
];

export const groundCanvas = paintGround();
export const props = scatterProps();

// Solid circles the player and cars slide around (structures + big trees).
export const solids = [
  ...STRUCTURES.filter((s) => !['stones', 'arch', 'ruins', 'boat', 'volcano', 'canyonbridge', 'waterfall', 'springs', 'wreck'].includes(s.kind))
    .map((s) => ({ x: s.x, y: s.y, r: Math.min(s.w, s.h) * 0.42 })),
  ...props.filter((p) => ['pine', 'oak'].includes(p.kind)).map((p) => ({ x: p.x, y: p.y, r: 16 * p.s })),
];
