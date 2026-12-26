// entities.js — everything that moves: the player on foot (walk, sprint,
// stamina), the ten drivable vehicles (acceleration, steering, handbrake,
// off-road drag), and the valley folk who stroll or wait at their posts.

import { WORLD, NPCS, VEHICLES } from './world-data.js';
import { solids, isWater, nearRoad } from './terrain.js';
import { setEngine } from './audio.js';

export const player = {
  x: 1500, y: 2720, vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false,
  stamina: 1, coins: 0, xp: 0, level: 1, shards: 0,
  inVehicle: null, color: '#2e6f8e', hat: '#e8b13c',
};

export const vehicles = VEHICLES.map((v) => ({ ...v, speed: 0, steer: 0 }));
export const npcs = NPCS.map((n) => ({ ...n, tx: n.x, ty: n.y, wait: Math.random() * 3, phase: Math.random() * 9 }));

const clampWorld = (e, pad) => {
  e.x = Math.max(pad, Math.min(WORLD.w - pad, e.x));
  e.y = Math.max(pad, Math.min(WORLD.h - pad, e.y));
};

// Slide out of solid circles; returns true if anything pushed back.
function collide(e, radius) {
  let hit = false;
  for (const s of solids) {
    const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy), min = s.r + radius;
    if (d > 0.01 && d < min) { e.x = s.x + (dx / d) * min; e.y = s.y + (dy / d) * min; hit = true; }
  }
  return hit;
}

export function updatePlayer(dt, input) {
  const p = player;
  if (p.inVehicle) return updateDriving(dt, input);

  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const wantsSprint = input.sprint && (dx || dy) && p.stamina > 0.02;
  const speed = wantsSprint ? 335 : 205;
  p.stamina = Math.max(0, Math.min(1, p.stamina + (wantsSprint ? -dt * 0.24 : dt * 0.16)));

  const inShallows = isWater(p.x, p.y);
  const drag = inShallows ? 0.45 : 1; // wading is slow work
  p.vx += (dx * speed * drag - p.vx) * Math.min(1, dt * 10);
  p.vy += (dy * speed * drag - p.vy) * Math.min(1, dt * 10);
  p.x += p.vx * dt; p.y += p.vy * dt;
  collide(p, 15);
  clampWorld(p, 40);
  p.moving = Math.hypot(p.vx, p.vy) > 24;
  if (p.moving) {
    p.walkPhase += dt * Math.hypot(p.vx, p.vy) * 0.055;
    if (Math.abs(p.vx) > 12) p.facing = Math.sign(p.vx);
  }
  setEngine(false, 0);
}

const VEHICLE_TUNING = {
  car:   { top: 560, accel: 340, grip: 2.6 },
  truck: { top: 440, accel: 240, grip: 2.0 },
  jeep:  { top: 520, accel: 320, grip: 3.0 },
  buggy: { top: 640, accel: 420, grip: 3.4 },
  sport: { top: 760, accel: 520, grip: 3.1 },
  tractor: { top: 330, accel: 200, grip: 2.4 },
  van:   { top: 500, accel: 290, grip: 2.3 },
  snowcat: { top: 420, accel: 280, grip: 3.6 },
};

function updateDriving(dt, input) {
  const v = player.inVehicle;
  const tune = VEHICLE_TUNING[v.kind];
  const offRoad = !nearRoad(v.x, v.y, 46);
  const topSpeed = tune.top * (offRoad ? 0.55 : 1) * (isWater(v.x, v.y) ? 0.3 : 1);

  if (input.up) v.speed += tune.accel * dt;
  else if (input.down) v.speed -= (v.speed > 8 ? tune.accel * 1.7 : tune.accel * 0.55) * dt;
  else v.speed -= v.speed * dt * 0.55; // engine braking
  if (input.handbrake) v.speed -= v.speed * dt * 3.2;
  v.speed = Math.max(-topSpeed * 0.38, Math.min(topSpeed, v.speed));
  if (Math.abs(v.speed) < 2 && !input.up && !input.down) v.speed = 0;

  const steerTarget = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  v.steer += (steerTarget - v.steer) * Math.min(1, dt * 9);
  const turnRate = v.steer * tune.grip * Math.min(1, Math.abs(v.speed) / 190) * Math.sign(v.speed || 1);
  v.angle += turnRate * dt * (input.handbrake ? 1.55 : 1);

  v.x += Math.cos(v.angle) * v.speed * dt;
  v.y += Math.sin(v.angle) * v.speed * dt;
  if (collide(v, 30)) v.speed *= 0.45; // thump
  clampWorld(v, 60);
  player.x = v.x; player.y = v.y;
  player.facing = Math.cos(v.angle) >= 0 ? 1 : -1;
  setEngine(true, v.speed / tune.top);
}

export function nearestVehicle(maxDist = 85) {
  let best = null, bestD = maxDist;
  for (const v of vehicles) {
    const d = Math.hypot(v.x - player.x, v.y - player.y);
    if (d < bestD) { best = v; bestD = d; }
  }
  return best;
}

export function enterVehicle(v) {
  player.inVehicle = v;
  player.x = v.x; player.y = v.y;
}

export function exitVehicle() {
  const v = player.inVehicle;
  if (!v) return;
  v.speed = 0;
  player.inVehicle = null;
  player.x = v.x + Math.cos(v.angle + Math.PI / 2) * 52;
  player.y = v.y + Math.sin(v.angle + Math.PI / 2) * 52;
  setEngine(false, 0);
}

export function updateNpcs(dt) {
  for (const n of npcs) {
    n.phase += dt * 2;
    if (!n.wander) continue;
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 8) {
      n.wait -= dt;
      if (n.wait <= 0) {
        const [cx, cy, r] = n.wander;
        n.tx = cx + (Math.random() * 2 - 1) * r;
        n.ty = cy + (Math.random() * 2 - 1) * r * 0.7;
        n.wait = 1.5 + Math.random() * 3.5;
      }
    } else {
      n.x += (dx / d) * 52 * dt;
      n.y += (dy / d) * 52 * dt;
      n.facing = dx >= 0 ? 1 : -1;
    }
  }
}

export function nearestNpc(maxDist = 92) {
  let best = null, bestD = maxDist;
  for (const n of npcs) {
    const d = Math.hypot(n.x - player.x, n.y - player.y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export function gainXp(amount, onLevel) {
  player.xp += amount;
  const need = player.level * 120;
  if (player.xp >= need) {
    player.xp -= need; player.level += 1;
    if (onLevel) onLevel(player.level);
  }
}
