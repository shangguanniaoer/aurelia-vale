// hud.js — everything drawn over the world: status bar, quest tracker,
// the circular minimap with its gold route line, the full world map (M),
// dialogue boxes, toasts and the context prompt.

import { WORLD, LANDMARKS, BIOMES, LAKE, SEA_Y, ROADS, QUESTS, SHARDS, PHOTO_SPOTS, RACES } from './world-data.js';
import { photosTaken, raceState, raceElapsed, raceTarget } from './activities.js';
import { player, vehicles } from './entities.js';
import {
  activeQuest, objectiveTarget, objectiveLabel, currentToast,
  discovered, questSummary,
} from './quests.js';
import { clockLabel, sky } from './weather.js';

const TAU = Math.PI * 2;

function panel(g, x, y, w, h, alpha = 0.78) {
  g.fillStyle = `rgba(22,32,26,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.strokeStyle = 'rgba(255,233,176,.4)'; g.lineWidth = 1.6; g.stroke();
}

export function drawHud(g, view, prompt) {
  // Top-left status: level, coins, shards, clock, stamina.
  panel(g, 16, 14, 318, 86);
  g.textAlign = 'left';
  g.font = 'bold 21px Georgia'; g.fillStyle = '#ffe9b0';
  g.fillText(`Lv ${player.level}`, 32, 44);
  g.font = '19px Georgia'; g.fillStyle = '#fff8e6';
  g.fillText(`🪙 ${player.coins}`, 108, 44);
  g.fillText(`✦ ${player.shards}/${SHARDS.length}`, 196, 44);
  g.fillText(clockLabel(), 256, 44);
  // XP and stamina bars.
  const xpNeed = player.level * 120;
  g.fillStyle = 'rgba(255,255,255,.18)';
  g.beginPath(); g.roundRect(32, 56, 286, 9, 4); g.fill();
  g.fillStyle = '#9be15d';
  g.beginPath(); g.roundRect(32, 56, 286 * Math.min(1, player.xp / xpNeed), 9, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)';
  g.beginPath(); g.roundRect(32, 72, 286, 9, 4); g.fill();
  g.fillStyle = player.inVehicle ? '#7fb3d5' : '#f2b84b';
  const fill = player.inVehicle ? Math.abs(player.inVehicle.speed) / 640 : player.stamina;
  g.beginPath(); g.roundRect(32, 72, 286 * Math.min(1, fill), 9, 4); g.fill();
  g.font = '13px Georgia'; g.fillStyle = 'rgba(255,248,230,.85)';
  g.fillText(player.inVehicle ? `${player.inVehicle.name} — ${Math.round(Math.abs(player.inVehicle.speed) * 0.36)} km/h` : 'stamina (Shift to sprint)', 32, 96 - 2);

  // Quest tracker under the status bar.
  const q = activeQuest();
  const summary = questSummary();
  if (q) {
    const target = objectiveTarget();
    const dist = target ? Math.round(Math.hypot(target.x - player.x, target.y - player.y) / 10) : 0;
    panel(g, 16, 112, 360, 84);
    g.font = 'bold 19px Georgia'; g.fillStyle = '#ffd75e';
    g.fillText(`◆ ${q.title}`, 32, 140);
    g.font = '16.5px Georgia'; g.fillStyle = '#fff8e6';
    wrapText(g, objectiveLabel() || '', 32, 163, 330, 20);
    g.font = '14.5px Georgia'; g.fillStyle = '#b9c9a8';
    g.fillText(`Follow the gold route · ${dist} m · Q: switch quest`, 32, 188);
  } else {
    panel(g, 16, 112, 360, 62);
    g.font = 'bold 18px Georgia'; g.fillStyle = '#ffd75e';
    g.fillText(summary.done === summary.total ? `★ All ${QUESTS.length} quest lines complete!` : 'No quest tracked', 32, 140);
    g.font = '15px Georgia'; g.fillStyle = '#fff8e6';
    g.fillText(summary.done === summary.total
      ? 'The Vale is yours. Keep exploring!'
      : 'Find a gold ! over a valley folk and press E.', 32, 163);
  }

  // Discovery counter, top centre.
  g.font = 'bold 17px Georgia'; g.textAlign = 'center';
  const label = `🗺 ${discovered.size}/${LANDMARKS.length} landmarks · ${summary.done}/${QUESTS.length} quests · 📷 ${photosTaken()}/${PHOTO_SPOTS.length}`;
  const tw = g.measureText(label).width + 34;
  panel(g, view.w / 2 - tw / 2, 14, tw, 38, 0.66);
  g.fillStyle = '#ffe9b0';
  g.fillText(label, view.w / 2, 39);

  // Timed race panel, under the quest tracker.
  if (raceState.active) {
    const race = raceState.active;
    const t = raceTarget();
    const dist = t ? Math.round(Math.hypot(t.x - player.x, t.y - player.y) / 10) : 0;
    panel(g, 16, 208, 360, 76);
    g.textAlign = 'left';
    g.font = 'bold 20px Georgia'; g.fillStyle = '#7fd4ff';
    g.fillText(`🏁 ${race.name}`, 32, 238);
    g.font = 'bold 26px Georgia'; g.fillStyle = '#fff8e6';
    g.fillText(`${raceElapsed().toFixed(1)}s`, 32, 270);
    g.font = '16px Georgia'; g.fillStyle = '#b9c9a8';
    g.fillText(`ring ${raceState.next + 1}/${race.checkpoints.length} · ${dist} m · par ${race.par}s`, 150, 270);
  }

  drawMinimap(g, view);

  // Controls reminder, bottom-left.
  g.font = '14.5px Georgia'; g.textAlign = 'left';
  g.fillStyle = 'rgba(255,248,230,.88)';
  g.fillText('WASD move · Shift sprint · E talk / car / race · F photo · M map · Q quest · H horn', 18, view.h - 16);

  // Context prompt, bottom centre.
  if (prompt) {
    g.font = 'bold 19px Georgia'; g.textAlign = 'center';
    const pw = g.measureText(prompt).width + 44;
    panel(g, view.w / 2 - pw / 2, view.h - 74, pw, 44, 0.85);
    g.fillStyle = '#fff8e6';
    g.fillText(prompt, view.w / 2, view.h - 45);
  }

  // Toast banner.
  const t = currentToast();
  if (t) {
    g.textAlign = 'center';
    g.font = 'bold 25px Georgia';
    const tw2 = Math.max(g.measureText(t.title).width, 460) + 60;
    panel(g, view.w / 2 - tw2 / 2, 64, tw2, 96, 0.86);
    g.fillStyle = '#ffd75e';
    g.fillText(t.title, view.w / 2, 100);
    g.font = '16.5px Georgia'; g.fillStyle = '#fff8e6';
    wrapText(g, t.body, view.w / 2, 126, tw2 - 44, 21, true);
  }
}

function wrapText(g, text, x, y, maxWidth, lineHeight, centred = false) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxWidth && line) {
      g.fillText(line, centred ? x : x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}

// The minimap: a circular window on the valley around the player, with
// landmarks, vehicles, the objective and the dashed gold route to it.
function drawMinimap(g, view) {
  const R = 104, cx = view.w - R - 22, cy = R + 22;
  const scale = R / 1150; // world units visible from centre to rim
  g.save();
  g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
  g.fillStyle = '#5d8a4a'; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  const toMap = (x, y) => [cx + (x - player.x) * scale, cy + (y - player.y) * scale];
  // Biomes, lake, sea.
  for (const b of BIOMES) {
    const [bx, by] = toMap(b.x, b.y);
    g.fillStyle = b.base;
    g.beginPath(); g.ellipse(bx, by, b.rx * scale, b.ry * scale, 0, 0, TAU); g.fill();
  }
  const [lx, ly] = toMap(LAKE.x, LAKE.y);
  g.fillStyle = '#4a9ec4';
  g.beginPath(); g.ellipse(lx, ly, LAKE.rx * scale, LAKE.ry * scale, 0, 0, TAU); g.fill();
  const [, seaY] = toMap(0, SEA_Y);
  g.fillStyle = '#2f7ba3'; g.fillRect(cx - R, seaY, R * 2, cy + R - seaY);
  // Roads.
  g.strokeStyle = '#e3cd9a'; g.lineWidth = 3; g.lineCap = 'round';
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([x, y], i) => { const [mx, my] = toMap(x, y); i ? g.lineTo(mx, my) : g.moveTo(mx, my); });
    g.stroke();
  }
  // Gold route to the objective.
  const target = objectiveTarget();
  if (target) {
    const [tx, ty] = toMap(target.x, target.y);
    g.strokeStyle = '#ffd75e'; g.lineWidth = 3.4;
    g.setLineDash([8, 7]); g.lineDashOffset = -performance.now() / 40;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, ty); g.stroke();
    g.setLineDash([]);
  }
  // Landmarks (discovered named, others as faint dots), vehicles, objective.
  for (const l of LANDMARKS) {
    const [mx, my] = toMap(l.x, l.y);
    if (Math.hypot(mx - cx, my - cy) > R - 6) continue;
    const known = discovered.has(l.id);
    g.fillStyle = known ? '#fff8e6' : 'rgba(255,248,230,.45)';
    g.beginPath(); g.arc(mx, my, known ? 5 : 3.4, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,50,30,.8)'; g.lineWidth = 1.4; g.stroke();
  }
  g.fillStyle = '#7fd4ff';
  for (const v of vehicles) {
    const [mx, my] = toMap(v.x, v.y);
    if (Math.hypot(mx - cx, my - cy) > R - 6) continue;
    g.fillRect(mx - 3.4, my - 3.4, 6.8, 6.8);
  }
  if (target) {
    let [tx, ty] = toMap(target.x, target.y);
    const d = Math.hypot(tx - cx, ty - cy);
    if (d > R - 16) { tx = cx + ((tx - cx) / d) * (R - 16); ty = cy + ((ty - cy) / d) * (R - 16); }
    const pulse = 1 + Math.sin(performance.now() / 160) * 0.25;
    g.font = `${Math.round(24 * pulse)}px Georgia`; g.textAlign = 'center';
    g.fillStyle = '#ffd75e'; g.strokeStyle = 'rgba(60,40,0,.85)'; g.lineWidth = 3.5;
    g.strokeText('◆', tx, ty + 8); g.fillText('◆', tx, ty + 8);
  }
  // Player arrow.
  const ang = player.inVehicle ? player.inVehicle.angle : Math.atan2(player.vy, player.vx);
  g.save(); g.translate(cx, cy); g.rotate(player.moving || player.inVehicle ? ang : -Math.PI / 2);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2c4a2c'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -7); g.lineTo(-3, 0); g.lineTo(-7, 7); g.closePath();
  g.fill(); g.stroke();
  g.restore();
  g.restore();
  // Rim and compass.
  g.strokeStyle = 'rgba(255,233,176,.75)'; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.font = 'bold 16px Georgia'; g.textAlign = 'center'; g.fillStyle = '#ffe9b0';
  g.fillText('N', cx, cy - R - 6);
  g.font = '14px Georgia'; g.fillStyle = 'rgba(255,248,230,.9)';
  g.fillText('M — world map', cx, cy + R + 22);
}

// Full world map: every biome, road and landmark, the gold route, legend.
export function drawWorldMap(g, view) {
  g.fillStyle = 'rgba(12,20,16,.72)';
  g.fillRect(0, 0, view.w, view.h);
  const mw = 980, mh = 600, mx = (view.w - mw) / 2, my = (view.h - mh) / 2 + 16;
  panel(g, mx - 14, my - 14, mw + 28, mh + 28, 0.94);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  const P = (x, y) => [mx + x * sx, my + y * sy];
  g.save();
  g.beginPath(); g.roundRect(mx, my, mw, mh, 10); g.clip();
  g.fillStyle = '#7fae56'; g.fillRect(mx, my, mw, mh);
  for (const b of BIOMES) {
    const [bx, by] = P(b.x, b.y);
    g.fillStyle = b.base;
    g.beginPath(); g.ellipse(bx, by, b.rx * sx, b.ry * sy, 0, 0, TAU); g.fill();
  }
  const [lx, ly] = P(LAKE.x, LAKE.y);
  g.fillStyle = '#4a9ec4';
  g.beginPath(); g.ellipse(lx, ly, LAKE.rx * sx, LAKE.ry * sy, 0, 0, TAU); g.fill();
  g.fillStyle = '#2f7ba3';
  g.fillRect(mx, my + SEA_Y * sy, mw, mh - SEA_Y * sy);
  g.strokeStyle = '#e3cd9a'; g.lineWidth = 3.4; g.lineCap = 'round';
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([x, y], i) => { const [px, py] = P(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); });
    g.stroke();
  }
  // Gold route.
  const target = objectiveTarget();
  if (target) {
    const [px, py] = P(player.x, player.y), [tx, ty] = P(target.x, target.y);
    g.strokeStyle = '#ffd75e'; g.lineWidth = 4;
    g.setLineDash([11, 8]); g.lineDashOffset = -performance.now() / 36;
    g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke();
    g.setLineDash([]);
    g.font = '30px Georgia'; g.textAlign = 'center';
    g.fillStyle = '#ffd75e'; g.strokeStyle = 'rgba(60,40,0,.85)'; g.lineWidth = 4;
    g.strokeText('◆', tx, ty + 10); g.fillText('◆', tx, ty + 10);
  }
  // Landmarks with names.
  g.textAlign = 'center';
  for (const l of LANDMARKS) {
    const [px, py] = P(l.x, l.y);
    const known = discovered.has(l.id);
    g.fillStyle = known ? '#fff8e6' : 'rgba(255,248,230,.5)';
    g.beginPath(); g.arc(px, py, 7, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,50,30,.9)'; g.lineWidth = 2; g.stroke();
    g.font = '15px Georgia'; g.fillStyle = '#22301f';
    g.fillText(l.icon, px, py + 5);
    g.font = 'bold 13.5px Georgia';
    g.fillStyle = known ? '#1e2b1a' : 'rgba(30,43,26,.62)';
    g.fillText(known ? l.name : '· ? ·', px, py - 14);
  }
  // Photo spots and race start banners.
  g.font = '15px Georgia'; g.textAlign = 'center';
  for (const s of PHOTO_SPOTS) {
    const [sx2, sy2] = P(s.x, s.y);
    g.fillText('📷', sx2 + 13, sy2 + 16);
  }
  g.font = 'bold 14px Georgia';
  for (const r of RACES) {
    const [rx, ry] = P(r.x, r.y);
    g.fillStyle = '#22262b';
    g.beginPath(); g.arc(rx, ry, 10, 0, TAU); g.fill();
    g.fillStyle = '#fff8e6'; g.fillText('🏁', rx, ry + 5);
    g.fillStyle = '#1e2b1a'; g.fillText(r.name, rx, ry + 28);
  }
  // Player.
  const [px, py] = P(player.x, player.y);
  g.fillStyle = '#d7263d'; g.strokeStyle = '#fff'; g.lineWidth = 2.6;
  g.beginPath(); g.arc(px, py, 8.5, 0, TAU); g.fill(); g.stroke();
  g.font = 'bold 15px Georgia'; g.fillStyle = '#d7263d';
  g.fillText('YOU', px, py + 26);
  g.restore();

  g.textAlign = 'left';
  g.font = 'bold 27px Georgia'; g.fillStyle = '#ffe9b0';
  g.fillText(`AURELIA VALE — ${LANDMARKS.length} landmarks, ${QUESTS.length} quest lines, ${PHOTO_SPOTS.length} photo spots, ${RACES.length} races`, mx + 4, my - 26);
  g.font = '16px Georgia'; g.fillStyle = '#fff8e6';
  const q = activeQuest();
  g.fillText(q ? `◆ ${q.title}: ${objectiveLabel()}` : 'No quest tracked — find a gold !', mx + 4, my + mh + 40);
  g.textAlign = 'right';
  g.fillText('M / Esc — close map', mx + mw, my + mh + 40);
  g.textAlign = 'left';
}

export function drawDialogue(g, view, dlg) {
  const w = 760, h = 168, x = (view.w - w) / 2, y = view.h - h - 34;
  panel(g, x, y, w, h, 0.92);
  g.textAlign = 'left';
  g.font = 'bold 23px Georgia'; g.fillStyle = '#ffd75e';
  g.fillText(dlg.name, x + 30, y + 42);
  if (dlg.quest) {
    g.font = 'italic 16px Georgia'; g.fillStyle = '#b9c9a8';
    g.fillText(`— ${dlg.quest.title} · reward ${dlg.quest.reward} coins`, x + 30 + g.measureText(dlg.name).width + 190, y + 42);
  }
  g.font = '19px Georgia'; g.fillStyle = '#fff8e6';
  wrapText(g, dlg.text, x + 30, y + 78, w - 60, 26);
  g.font = 'bold 16.5px Georgia'; g.fillStyle = '#9be15d';
  const hint = dlg.action === 'accept' ? 'E — accept quest      Esc — not now'
    : dlg.action === 'handin' ? 'E — hand in      Esc — wait'
    : 'E — close';
  g.fillText(hint, x + 30, y + h - 22);
}

export { sky };
