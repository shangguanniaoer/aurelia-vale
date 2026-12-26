// render.js — draws the valley: ground, y-sorted scenery and structures,
// vehicles, folk and the player, quest markers and beacons, then the
// day/night tint with lamp glow, headlights and the lighthouse beam.

import { WORLD, LANDMARKS } from './world-data.js';
import { groundCanvas, GROUND_SCALE, props, STRUCTURES } from './terrain.js';
import { player, vehicles, npcs } from './entities.js';
import { activeQuest, questState, objectiveTarget, coinsLeft, shardsLeft, questMarkerFor } from './quests.js';
import { photoState, raceState } from './activities.js';
import { RACES } from './world-data.js';
import { sunState, nightTint } from './weather.js';

const TAU = Math.PI * 2;
let frame = 0;

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(20,40,20,.28)';
  g.beginPath(); g.ellipse(x + rx * 0.35, y + ry * 0.4, rx, ry, 0, 0, TAU); g.fill();
}

function drawPine(g, p, snow) {
  const s = p.s;
  shadow(g, p.x, p.y, 30 * s, 10 * s);
  g.fillStyle = '#6b4a2f'; g.fillRect(p.x - 4 * s, p.y - 16 * s, 8 * s, 18 * s);
  const greens = snow ? ['#3d6b52', '#4a7d5f', '#5d9070'] : ['#2f6038', '#3a7444', '#478552'];
  for (let i = 0; i < 3; i++) {
    const w = (46 - i * 11) * s, top = p.y - (34 + i * 30) * s;
    g.fillStyle = greens[i];
    g.beginPath();
    g.moveTo(p.x - w / 2, top + 34 * s); g.lineTo(p.x, top); g.lineTo(p.x + w / 2, top + 34 * s);
    g.closePath(); g.fill();
    if (snow) { g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.moveTo(p.x - w * 0.22, top + 15 * s); g.lineTo(p.x, top); g.lineTo(p.x + w * 0.22, top + 15 * s);
      g.closePath(); g.fill(); }
  }
}

function drawOak(g, p) {
  const s = p.s;
  shadow(g, p.x, p.y, 34 * s, 11 * s);
  g.fillStyle = '#75522f'; g.fillRect(p.x - 5 * s, p.y - 22 * s, 10 * s, 24 * s);
  const blobs = [[0, -52, 34], [-24, -38, 24], [24, -38, 24], [0, -72, 24]];
  blobs.forEach(([dx, dy, r], i) => {
    g.fillStyle = ['#4d8a3d', '#5c9a47', '#5c9a47', '#6cab52'][i];
    g.beginPath(); g.arc(p.x + dx * s, p.y + dy * s, r * s, 0, TAU); g.fill();
  });
  g.fillStyle = 'rgba(255,240,170,.35)';
  g.beginPath(); g.arc(p.x - 12 * s, p.y - 66 * s, 13 * s, 0, TAU); g.fill();
}

function drawProp(g, p) {
  const s = p.s;
  if (p.kind === 'pine') drawPine(g, p, p.y < 1250 && p.x > 3600);
  else if (p.kind === 'oak') drawOak(g, p);
  else if (p.kind === 'cactus') {
    shadow(g, p.x, p.y, 16 * s, 6 * s);
    g.fillStyle = '#3f8a4d';
    g.beginPath(); g.roundRect(p.x - 7 * s, p.y - 46 * s, 14 * s, 48 * s, 7 * s); g.fill();
    g.beginPath(); g.roundRect(p.x - 20 * s, p.y - 34 * s, 9 * s, 22 * s, 4 * s); g.fill();
    g.beginPath(); g.roundRect(p.x + 11 * s, p.y - 40 * s, 9 * s, 26 * s, 4 * s); g.fill();
    g.fillStyle = '#e86a92'; g.beginPath(); g.arc(p.x, p.y - 48 * s, 5 * s, 0, TAU); g.fill();
  } else if (p.kind === 'rock') {
    shadow(g, p.x, p.y, 20 * s, 7 * s);
    g.fillStyle = '#8d9299';
    g.beginPath();
    g.moveTo(p.x - 20 * s, p.y); g.lineTo(p.x - 8 * s, p.y - 20 * s);
    g.lineTo(p.x + 10 * s, p.y - 24 * s); g.lineTo(p.x + 21 * s, p.y);
    g.closePath(); g.fill();
    g.fillStyle = '#a7adb5';
    g.beginPath(); g.moveTo(p.x - 8 * s, p.y - 20 * s); g.lineTo(p.x + 10 * s, p.y - 24 * s);
    g.lineTo(p.x + 4 * s, p.y - 6 * s); g.closePath(); g.fill();
  } else if (p.kind === 'shroom') {
    const glow = 0.5 + 0.5 * Math.sin(frame * 0.04 + p.seed);
    g.fillStyle = '#e8dcc0'; g.fillRect(p.x - 4 * s, p.y - 18 * s, 8 * s, 18 * s);
    g.fillStyle = '#7a4a9e';
    g.beginPath(); g.arc(p.x, p.y - 16 * s, 17 * s, Math.PI, 0); g.fill();
    g.fillStyle = `rgba(190,240,255,${0.35 + glow * 0.4})`;
    for (const [dx, dy] of [[-8, -24], [3, -30], [9, -20]]) {
      g.beginPath(); g.arc(p.x + dx * s, p.y + dy * s, 3 * s, 0, TAU); g.fill();
    }
  } else if (p.kind === 'flowers') {
    const cols = ['#e86a92', '#ffd75e', '#ffffff', '#b388eb'];
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin(p.seed + i * 2.4) * 22, dy = Math.cos(p.seed * 1.7 + i * 1.9) * 10;
      g.fillStyle = cols[i % 4];
      g.beginPath(); g.arc(p.x + dx, p.y + dy, 3.4, 0, TAU); g.fill();
    }
  } else if (p.kind === 'palm') {
    shadow(g, p.x, p.y, 26 * s, 9 * s);
    g.strokeStyle = '#8a6a45'; g.lineWidth = 7 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(p.x + 8 * s, p.y - 40 * s, p.x + 18 * s, p.y - 66 * s); g.stroke();
    g.strokeStyle = '#3f9a4d'; g.lineWidth = 5 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + p.seed;
      g.beginPath(); g.moveTo(p.x + 18 * s, p.y - 66 * s);
      g.quadraticCurveTo(p.x + 18 * s + Math.cos(a) * 30 * s, p.y - 84 * s,
        p.x + 18 * s + Math.cos(a) * 46 * s, p.y - 58 * s + Math.abs(Math.sin(a)) * 14 * s);
      g.stroke();
    }
    g.fillStyle = '#6b4a2f'; g.beginPath(); g.arc(p.x + 14 * s, p.y - 60 * s, 5 * s, 0, TAU); g.fill();
  } else if (p.kind === 'sunflower') {
    const sway = Math.sin(frame * 0.03 + p.seed) * 3;
    g.strokeStyle = '#4e7d46'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + sway, p.y - 44 * s); g.stroke();
    g.fillStyle = '#5c9a47';
    g.beginPath(); g.ellipse(p.x - 8, p.y - 20 * s, 10, 5, -0.6, 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.fillStyle = '#f7c948';
      g.beginPath(); g.ellipse(p.x + sway + Math.cos(a) * 13 * s, p.y - 48 * s + Math.sin(a) * 13 * s, 8 * s, 4.5 * s, a, 0, TAU); g.fill();
    }
    g.fillStyle = '#6b4a2f'; g.beginPath(); g.arc(p.x + sway, p.y - 48 * s, 9 * s, 0, TAU); g.fill();
  } else if (p.kind === 'obsidianrock') {
    shadow(g, p.x, p.y, 18 * s, 6 * s);
    g.fillStyle = '#2b2530';
    g.beginPath(); g.moveTo(p.x - 16 * s, p.y); g.lineTo(p.x - 4 * s, p.y - 30 * s);
    g.lineTo(p.x + 8 * s, p.y - 20 * s); g.lineTo(p.x + 17 * s, p.y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(190,160,255,.55)';
    g.beginPath(); g.moveTo(p.x - 4 * s, p.y - 30 * s); g.lineTo(p.x + 8 * s, p.y - 20 * s);
    g.lineTo(p.x + 2 * s, p.y - 4 * s); g.closePath(); g.fill();
  } else if (p.kind === 'lamp') {
    g.fillStyle = '#3c4652'; g.fillRect(p.x - 3, p.y - 52, 6, 52);
    g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(p.x, p.y - 58, 8, 0, TAU); g.fill();
    g.strokeStyle = '#3c4652'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(p.x, p.y - 58, 10, 0, TAU); g.stroke();
  }
}

function drawHouse(g, s) {
  const { x, y, w, h } = s;
  shadow(g, x, y + h / 2, w * 0.58, 16);
  g.fillStyle = s.wall; g.fillRect(x - w / 2, y - h / 2, w, h);
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x - w / 2, y + h / 2 - 14, w, 14);
  // Roof: two slabs meeting at a ridge.
  g.fillStyle = s.roof;
  g.beginPath();
  g.moveTo(x - w / 2 - 12, y - h / 2 + 6); g.lineTo(x, y - h / 2 - 46); g.lineTo(x + w / 2 + 12, y - h / 2 + 6);
  g.lineTo(x + w / 2 - 6, y - h / 2 + 22); g.lineTo(x - w / 2 + 6, y - h / 2 + 22);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)';
  g.beginPath(); g.moveTo(x, y - h / 2 - 46); g.lineTo(x + w / 2 + 12, y - h / 2 + 6);
  g.lineTo(x + w / 2 - 6, y - h / 2 + 22); g.lineTo(x, y - h / 2 - 28); g.closePath(); g.fill();
  // Door, glowing windows, sign.
  g.fillStyle = '#6b4a2f'; g.fillRect(x - 13, y + h / 2 - 44, 26, 44);
  g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(x + 7, y + h / 2 - 22, 3, 0, TAU); g.fill();
  for (const dx of [-w / 3, w / 3]) {
    g.fillStyle = '#ffe9a8'; g.fillRect(x + dx - 13, y - 8, 26, 26);
    g.strokeStyle = '#8a6a45'; g.lineWidth = 3; g.strokeRect(x + dx - 13, y - 8, 26, 26);
    g.beginPath(); g.moveTo(x + dx, y - 8); g.lineTo(x + dx, y + 18); g.stroke();
  }
  if (s.label) {
    g.font = 'bold 15px Georgia'; g.textAlign = 'center';
    g.fillStyle = 'rgba(60,40,20,.85)';
    const tw = g.measureText(s.label).width + 18;
    g.beginPath(); g.roundRect(x - tw / 2, y - h / 2 - 72, tw, 24, 6); g.fill();
    g.fillStyle = '#ffe9b0'; g.fillText(s.label, x, y - h / 2 - 55);
  }
}

function drawStructure(g, s) {
  const { x, y } = s;
  if (s.kind === 'house') return drawHouse(g, s);
  if (s.kind === 'fountain') {
    shadow(g, x, y + 30, 58, 16);
    g.fillStyle = '#9db3bd'; g.beginPath(); g.ellipse(x, y, 56, 40, 0, 0, TAU); g.fill();
    g.fillStyle = '#5db3d6'; g.beginPath(); g.ellipse(x, y - 3, 46, 31, 0, 0, TAU); g.fill();
    g.fillStyle = '#c7d6dd'; g.fillRect(x - 6, y - 52, 12, 44);
    g.strokeStyle = 'rgba(220,245,255,.85)'; g.lineWidth = 3;
    for (const dx of [-22, 0, 22]) {
      g.beginPath(); g.moveTo(x, y - 52);
      g.quadraticCurveTo(x + dx, y - 78, x + dx * 1.5, y - 12); g.stroke();
    }
  } else if (s.kind === 'lighthouse') {
    shadow(g, x, y + 40, 44, 13);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#c0392b' : '#f6f0e2';
      const wTop = 30 - i * 2.4, wBot = 32.4 - i * 2.4, yy = y + 44 - i * 34;
      g.beginPath();
      g.moveTo(x - wBot, yy); g.lineTo(x - wTop, yy - 34); g.lineTo(x + wTop, yy - 34); g.lineTo(x + wBot, yy);
      g.closePath(); g.fill();
    }
    g.fillStyle = '#2c3e50'; g.fillRect(x - 20, y - 142, 40, 16);
    g.fillStyle = '#ffe98a'; g.beginPath(); g.arc(x, y - 134, 11, 0, TAU); g.fill();
    g.fillStyle = '#c0392b';
    g.beginPath(); g.moveTo(x - 24, y - 142); g.lineTo(x, y - 168); g.lineTo(x + 24, y - 142); g.closePath(); g.fill();
  } else if (s.kind === 'windmill') {
    shadow(g, x, y + 52, 52, 15);
    g.fillStyle = '#e8dcc0';
    g.beginPath(); g.moveTo(x - 42, y + 56); g.lineTo(x - 26, y - 70); g.lineTo(x + 26, y - 70); g.lineTo(x + 42, y + 56);
    g.closePath(); g.fill();
    g.fillStyle = '#a8442f';
    g.beginPath(); g.moveTo(x - 32, y - 70); g.lineTo(x, y - 104); g.lineTo(x + 32, y - 70); g.closePath(); g.fill();
    g.fillStyle = '#6b4a2f'; g.fillRect(x - 12, y + 12, 24, 44);
    const a = frame * 0.006;
    g.save(); g.translate(x, y - 62); g.rotate(a);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = '#f3ead2'; g.fillRect(4, -9, 78, 18);
      g.strokeStyle = '#8a6a45'; g.lineWidth = 2.5; g.strokeRect(4, -9, 78, 18);
    }
    g.restore();
    g.fillStyle = '#6b4a2f'; g.beginPath(); g.arc(x, y - 62, 8, 0, TAU); g.fill();
  } else if (s.kind === 'tower') {
    shadow(g, x, y + 48, 50, 14);
    g.fillStyle = '#9a8f7d'; g.fillRect(x - 34, y - 130, 68, 178);
    g.fillStyle = '#857a66';
    for (let yy = y - 110; yy < y + 40; yy += 26) g.fillRect(x - 34, yy, 68, 3);
    g.fillStyle = '#6e6350';
    for (let i = -2; i <= 2; i++) g.fillRect(x + i * 26 - 9, y - 152, 18, 24);
    g.fillStyle = '#31517d';
    g.beginPath(); g.moveTo(x - 46, y - 128); g.lineTo(x, y - 196); g.lineTo(x + 46, y - 128); g.closePath(); g.fill();
    g.fillStyle = '#ffe9a8'; g.fillRect(x - 10, y - 96, 20, 30);
    g.fillStyle = '#d7263d';
    const wave = Math.sin(frame * 0.09) * 5;
    g.beginPath(); g.moveTo(x, y - 196); g.lineTo(x + 42, y - 186 + wave); g.lineTo(x, y - 174); g.closePath(); g.fill();
  } else if (s.kind === 'shrine') {
    shadow(g, x, y + 44, 80, 16);
    g.fillStyle = '#8a4a3a'; g.fillRect(x - 62, y - 30, 124, 78);
    g.fillStyle = '#5c3327';
    g.beginPath(); g.moveTo(x - 86, y - 30); g.lineTo(x, y - 88); g.lineTo(x + 86, y - 30); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(x - 40, y - 58); g.lineTo(x, y - 88); g.lineTo(x + 40, y - 58);
    g.lineTo(x + 18, y - 66); g.lineTo(x, y - 56); g.lineTo(x - 18, y - 66); g.closePath(); g.fill();
    g.fillStyle = '#ffd75e'; g.fillRect(x - 16, y - 12, 32, 40);
    const cols = ['#d7263d', '#f2b84b', '#2e8b74', '#31517d', '#e8e8e8'];
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = cols[i]; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - 110, y - 70 + i * 4);
      g.quadraticCurveTo(x, y - 40 + Math.sin(frame * 0.06 + i) * 6, x + 110, y - 70 + i * 4); g.stroke();
    }
  } else if (s.kind === 'ruins') {
    for (let i = 0; i < 5; i++) {
      const cx = x - 110 + i * 55, hgt = [150, 96, 168, 70, 132][i];
      shadow(g, cx, y + 60, 22, 8);
      g.fillStyle = '#e6d3a3'; g.fillRect(cx - 15, y + 60 - hgt, 30, hgt);
      g.fillStyle = '#d4bd84'; g.fillRect(cx - 19, y + 52 - hgt, 38, 12);
      g.fillStyle = 'rgba(160,130,80,.5)';
      for (let yy = y + 40 - hgt; yy < y + 56; yy += 24) g.fillRect(cx - 15, yy, 30, 3);
    }
    g.fillStyle = '#e6d3a3'; g.fillRect(x - 132, y - 118, 150, 20);
    g.fillStyle = '#c9ab6d'; g.beginPath(); g.ellipse(x, y + 66, 60, 16, 0, 0, TAU); g.fill();
    g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(x, y + 44, 13 + Math.sin(frame * 0.05) * 2, 0, TAU); g.fill();
  } else if (s.kind === 'cave') {
    shadow(g, x, y + 62, 120, 20);
    g.fillStyle = '#7d7468';
    g.beginPath(); g.ellipse(x, y + 10, 128, 86, 0, Math.PI, 0); g.lineTo(x + 128, y + 66); g.lineTo(x - 128, y + 66);
    g.closePath(); g.fill();
    g.fillStyle = '#948a7a';
    g.beginPath(); g.ellipse(x - 30, y - 6, 80, 58, 0, Math.PI, 0); g.lineTo(x + 50, y + 66); g.lineTo(x - 110, y + 66);
    g.closePath(); g.fill();
    g.fillStyle = '#17121f';
    g.beginPath(); g.ellipse(x, y + 66, 46, 62, 0, Math.PI, 0); g.closePath(); g.fill();
    for (const [dx, dy, sc] of [[-78, 40, 1], [82, 46, 0.8], [-58, 58, 0.6], [64, 60, 0.55]]) {
      g.fillStyle = '#9b6dd6';
      g.beginPath(); g.moveTo(x + dx - 10 * sc, y + dy); g.lineTo(x + dx, y + dy - 38 * sc); g.lineTo(x + dx + 10 * sc, y + dy);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(220,190,255,.8)';
      g.beginPath(); g.moveTo(x + dx, y + dy - 38 * sc); g.lineTo(x + dx + 10 * sc, y + dy); g.lineTo(x + dx + 2, y + dy);
      g.closePath(); g.fill();
    }
  } else if (s.kind === 'campfire') {
    const fl = 1 + Math.sin(frame * 0.35) * 0.16;
    g.fillStyle = '#8d9299';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      g.beginPath(); g.arc(x + Math.cos(a) * 30, y + Math.sin(a) * 20, 8, 0, TAU); g.fill();
    }
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(x - 20, y + 8); g.lineTo(x + 20, y - 4); g.moveTo(x + 20, y + 8); g.lineTo(x - 20, y - 4); g.stroke();
    g.fillStyle = '#e8762a';
    g.beginPath(); g.ellipse(x, y - 14 * fl, 15, 24 * fl, 0, 0, TAU); g.fill();
    g.fillStyle = '#ffd75e';
    g.beginPath(); g.ellipse(x, y - 9 * fl, 8, 14 * fl, 0, 0, TAU); g.fill();
  } else if (s.kind === 'tent') {
    shadow(g, x, y + 34, 58, 13);
    g.fillStyle = '#c96f3b';
    g.beginPath(); g.moveTo(x - 56, y + 36); g.lineTo(x, y - 48); g.lineTo(x + 56, y + 36); g.closePath(); g.fill();
    g.fillStyle = '#a8562c';
    g.beginPath(); g.moveTo(x, y - 48); g.lineTo(x + 56, y + 36); g.lineTo(x + 14, y + 36); g.closePath(); g.fill();
    g.fillStyle = '#4a2c18';
    g.beginPath(); g.moveTo(x - 15, y + 36); g.lineTo(x, y - 12); g.lineTo(x + 15, y + 36); g.closePath(); g.fill();
  } else if (s.kind === 'stones') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, sx = x + Math.cos(a) * 128, sy = y + Math.sin(a) * 92;
      const hgt = 74 + (i % 3) * 18;
      shadow(g, sx, sy + 6, 20, 7);
      g.fillStyle = i % 2 ? '#8d9299' : '#7c828a';
      g.beginPath(); g.roundRect(sx - 15, sy - hgt, 30, hgt, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(sx - 15, sy - hgt, 9, hgt);
    }
    g.fillStyle = '#a7adb5'; g.beginPath(); g.ellipse(x, y, 34, 20, 0, 0, TAU); g.fill();
  } else if (s.kind === 'arch') {
    for (let i = 0; i < 7; i++) {
      const t = i / 6, a = Math.PI * (1 - t);
      const rx = x + Math.cos(a) * 150, ry = y + 70 - Math.sin(a) * 190;
      g.strokeStyle = '#efe6d0'; g.lineWidth = 15; g.lineCap = 'round';
      g.beginPath(); g.moveTo(rx, ry + 66); g.quadraticCurveTo(rx, ry - 20, rx + (t - 0.5) * 60, ry - 52); g.stroke();
    }
    g.fillStyle = '#efe6d0';
    g.beginPath(); g.ellipse(x - 196, y + 66, 52, 30, -0.4, 0, TAU); g.fill();
    g.fillStyle = '#3c3428'; g.beginPath(); g.arc(x - 214, y + 56, 9, 0, TAU); g.fill();
    g.strokeStyle = '#efe6d0'; g.lineWidth = 9;
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.moveTo(x - 238 + i * 17, y + 88); g.lineTo(x - 238 + i * 17, y + 106); g.stroke();
    }
  } else if (s.kind === 'boat') {
    const bob = Math.sin(frame * 0.03 + x) * 3;
    g.fillStyle = '#8a5a34';
    g.beginPath(); g.moveTo(x - 62, y + bob); g.lineTo(x + 62, y + bob); g.lineTo(x + 40, y + 26 + bob); g.lineTo(x - 40, y + 26 + bob);
    g.closePath(); g.fill();
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, y + bob); g.lineTo(x, y - 74 + bob); g.stroke();
    g.fillStyle = '#f6f0e2';
    g.beginPath(); g.moveTo(x + 4, y - 72 + bob); g.lineTo(x + 4, y - 8 + bob); g.lineTo(x + 46, y - 8 + bob); g.closePath(); g.fill();
  } else if (s.kind === 'stall') {
    shadow(g, x, y + 34, 56, 12);
    g.fillStyle = '#a97c50'; g.fillRect(x - 46, y - 6, 92, 42);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#f6f0e2' : '#c0392b';
      g.beginPath();
      g.moveTo(x - 54 + i * 22, y - 34); g.lineTo(x - 32 + i * 22, y - 34);
      g.lineTo(x - 26 + i * 22, y - 8); g.lineTo(x - 48 + i * 22, y - 8);
      g.closePath(); g.fill();
    }
    const goods = ['#e8762a', '#d7263d', '#7fb069', '#ffd75e'];
    goods.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x - 30 + i * 20, y + 8, 8, 0, TAU); g.fill(); });
  } else if (s.kind === 'volcano') {
    shadow(g, x, y + 150, 280, 34);
    g.fillStyle = '#5c4a44';
    g.beginPath(); g.moveTo(x - 280, y + 160); g.lineTo(x - 70, y - 190); g.lineTo(x + 70, y - 190);
    g.lineTo(x + 280, y + 160); g.closePath(); g.fill();
    g.fillStyle = '#6e5a52';
    g.beginPath(); g.moveTo(x, y - 190); g.lineTo(x + 70, y - 190); g.lineTo(x + 280, y + 160);
    g.lineTo(x + 60, y + 160); g.closePath(); g.fill();
    const lava = 0.75 + 0.25 * Math.sin(frame * 0.05);
    g.fillStyle = `rgba(255,${Math.round(90 + lava * 60)},30,1)`;
    g.beginPath(); g.ellipse(x, y - 192, 72, 20, 0, 0, TAU); g.fill();
    g.fillStyle = '#ffd75e';
    g.beginPath(); g.ellipse(x, y - 194, 38, 10, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,110,40,.9)'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 30, y - 180);
    g.quadraticCurveTo(x - 90, y - 40, x - 150, y + 150); g.stroke();
    g.beginPath(); g.moveTo(x + 44, y - 178);
    g.quadraticCurveTo(x + 110, y - 20, x + 170, y + 150); g.stroke();
    g.fillStyle = 'rgba(240,240,240,.5)';
    for (let i = 0; i < 4; i++) {
      const t = (frame * 0.008 + i * 0.25) % 1;
      g.beginPath(); g.arc(x + Math.sin(t * 9 + i) * 26, y - 220 - t * 130, 20 + t * 34, 0, TAU); g.fill();
    }
  } else if (s.kind === 'canyonbridge') {
    g.strokeStyle = '#8a6a45'; g.lineWidth = 7; g.lineCap = 'round';
    for (const dy of [-46, 46]) {
      g.beginPath(); g.moveTo(x - 270, y + dy - 60);
      g.quadraticCurveTo(x, y + dy + 26, x + 270, y + dy - 60); g.stroke();
    }
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, px = x - 270 + t * 540;
      const py = y - 60 + Math.sin(t * Math.PI) * 52;
      g.fillStyle = i % 2 ? '#a97c50' : '#96693d';
      g.fillRect(px - 15, py - 52, 30, 104);
      g.strokeStyle = 'rgba(90,60,35,.8)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(px, py - 52); g.lineTo(px, py - 92); g.stroke();
    }
    for (const dx of [-282, 282]) {
      g.fillStyle = '#6b4a2f'; g.fillRect(x + dx - 9, y - 150, 18, 120);
      g.fillStyle = '#d7263d';
      g.beginPath(); g.moveTo(x + dx + 9, y - 150); g.lineTo(x + dx + 52, y - 138); g.lineTo(x + dx + 9, y - 124);
      g.closePath(); g.fill();
    }
  } else if (s.kind === 'crane') {
    shadow(g, x, y + 70, 60, 14);
    g.strokeStyle = '#31517d'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 34, y + 70); g.lineTo(x - 34, y - 130); g.stroke();
    g.beginPath(); g.moveTo(x + 34, y + 70); g.lineTo(x + 34, y - 130); g.stroke();
    g.beginPath(); g.moveTo(x - 34, y - 130); g.lineTo(x + 150, y - 150); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(x - 34, y + 20); g.lineTo(x + 34, y - 60);
    g.moveTo(x + 34, y + 20); g.lineTo(x - 34, y - 60); g.stroke();
    const sway = Math.sin(frame * 0.02 + x) * 8;
    g.strokeStyle = '#22262b'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(x + 118, y - 146); g.lineTo(x + 118 + sway, y - 40); g.stroke();
    g.fillStyle = '#c0392b'; g.fillRect(x + 78 + sway, y - 40, 80, 42);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + 78 + sway + i * 20, y - 40); g.lineTo(x + 78 + sway + i * 20, y + 2); g.stroke(); }
  } else if (s.kind === 'warehouse') {
    shadow(g, x, y + 62, 170, 18);
    g.fillStyle = '#d8cbb2'; g.fillRect(x - 150, y - 40, 300, 102);
    g.fillStyle = '#31517d';
    g.beginPath(); g.moveTo(x - 162, y - 40); g.lineTo(x, y - 96); g.lineTo(x + 162, y - 40); g.closePath(); g.fill();
    const cols = ['#c0392b', '#2471a3', '#27ae60', '#e67e22'];
    cols.forEach((c, i) => {
      g.fillStyle = c; g.fillRect(x - 138 + i * 72, y + 6, 62, 52);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; g.strokeRect(x - 138 + i * 72, y + 6, 62, 52);
    });
    g.font = 'bold 19px Georgia'; g.textAlign = 'center'; g.fillStyle = '#22384a';
    g.fillText(s.label, x, y - 52);
  } else if (s.kind === 'observatory') {
    shadow(g, x, y + 62, 96, 16);
    g.fillStyle = '#e8e2d4'; g.fillRect(x - 72, y - 26, 144, 90);
    g.fillStyle = '#cbbfa5'; g.fillRect(x - 72, y + 44, 144, 20);
    g.fillStyle = '#8fa8bd';
    g.beginPath(); g.arc(x, y - 26, 76, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = '#6e8aa3';
    g.beginPath(); g.arc(x, y - 26, 76, Math.PI * 1.5, Math.PI * 1.72); g.lineTo(x, y - 26); g.closePath(); g.fill();
    g.save(); g.translate(x + 18, y - 78); g.rotate(-0.62);
    g.fillStyle = '#31517d'; g.beginPath(); g.roundRect(-12, -78, 24, 92, 8); g.fill();
    g.fillStyle = '#bfe9ff'; g.beginPath(); g.arc(0, -78, 11, 0, TAU); g.fill();
    g.restore();
    g.fillStyle = '#ffd75e'; g.fillRect(x - 13, y + 8, 26, 56);
    for (const dx of [-48, 48]) { g.fillStyle = '#ffe9a8'; g.fillRect(x + dx - 11, y - 8, 22, 26); }
  } else if (s.kind === 'waterfall') {
    g.fillStyle = '#7d7468';
    g.beginPath(); g.moveTo(x - 150, y + 90); g.lineTo(x - 110, y - 110); g.lineTo(x + 110, y - 110);
    g.lineTo(x + 150, y + 90); g.closePath(); g.fill();
    const flow = (frame * 3) % 26;
    g.fillStyle = '#5db3d6'; g.fillRect(x - 34, y - 108, 68, 186);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(x + i * 14, y - 100 + flow);
      g.lineTo(x + i * 14, y - 40 + flow); g.stroke();
      g.beginPath(); g.moveTo(x + i * 14, y + 6 + flow);
      g.lineTo(x + i * 14, y + 66 + flow); g.stroke();
    }
    g.fillStyle = '#4a9ec4';
    g.beginPath(); g.ellipse(x, y + 92, 110, 30, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.arc(x - 52 + i * 26, y + 78 - Math.abs(Math.sin(frame * 0.06 + i)) * 12, 13, 0, TAU); g.fill();
    }
  } else if (s.kind === 'springs') {
    for (const [dx, dy, rx, ry] of [[-80, 10, 86, 46], [70, -16, 96, 52], [6, 58, 74, 38]]) {
      g.fillStyle = '#9db3bd';
      g.beginPath(); g.ellipse(x + dx, y + dy, rx + 12, ry + 10, 0, 0, TAU); g.fill();
      g.fillStyle = '#7fd4d9';
      g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 3; i++) {
        const t = ((frame * 0.01 + i * 0.33 + dx) % 1 + 1) % 1;
        g.beginPath(); g.arc(x + dx + Math.sin(t * 7 + i) * 22, y + dy - 14 - t * 66, 9 + t * 15, 0, TAU); g.fill();
      }
    }
  } else if (s.kind === 'barn') {
    shadow(g, x, y + 62, 112, 16);
    g.fillStyle = '#b03a2e'; g.fillRect(x - 95, y - 30, 190, 94);
    g.fillStyle = '#7a2d1d';
    g.beginPath(); g.moveTo(x - 108, y - 30); g.lineTo(x - 40, y - 84); g.lineTo(x + 40, y - 84);
    g.lineTo(x + 108, y - 30); g.closePath(); g.fill();
    g.fillStyle = '#8f2f24'; g.fillRect(x - 34, y - 6, 68, 70);
    g.strokeStyle = '#f6f0e2'; g.lineWidth = 6;
    g.strokeRect(x - 34, y - 6, 68, 70);
    g.beginPath(); g.moveTo(x - 34, y - 6); g.lineTo(x + 34, y + 64);
    g.moveTo(x + 34, y - 6); g.lineTo(x - 34, y + 64); g.stroke();
    g.fillStyle = '#f6f0e2'; g.beginPath(); g.arc(x, y - 52, 17, 0, TAU); g.fill();
    g.fillStyle = '#b03a2e'; g.font = 'bold 20px Georgia'; g.textAlign = 'center';
    g.fillText('🌻', x, y - 45);
  } else if (s.kind === 'wreck') {
    g.save(); g.translate(x, y); g.rotate(0.24);
    g.fillStyle = '#6e4a2c';
    g.beginPath(); g.moveTo(-110, 30); g.lineTo(110, 30); g.lineTo(70, 74); g.lineTo(-66, 74); g.closePath(); g.fill();
    g.strokeStyle = '#4a2c18'; g.lineWidth = 5;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-100 + i * 8, 40 + i * 9); g.lineTo(100 - i * 8, 40 + i * 9); g.stroke(); }
    g.strokeStyle = '#5c3d22'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-8, 30); g.lineTo(18, -118); g.stroke();
    g.fillStyle = 'rgba(246,240,226,.9)';
    g.beginPath(); g.moveTo(16, -112); g.lineTo(84, -34); g.lineTo(8, -20); g.closePath(); g.fill();
    g.fillStyle = '#22262b';
    g.beginPath(); g.moveTo(18, -118); g.lineTo(66, -106); g.lineTo(18, -92); g.closePath(); g.fill();
    g.restore();
    for (const [dx, dy] of [[-120, 66], [96, 78], [130, 40]]) {
      g.fillStyle = '#a97c50'; g.fillRect(x + dx - 20, y + dy - 20, 40, 40);
      g.strokeStyle = '#6b4a2f'; g.lineWidth = 4; g.strokeRect(x + dx - 20, y + dy - 20, 40, 40);
    }
  }
}

export function drawPerson(g, e, opts = {}) {
  const { x, y } = e;
  const phase = opts.phase ?? 0, moving = opts.moving ?? false;
  const swing = moving ? Math.sin(phase) * 9 : 0;
  shadow(g, x, y + 4, 15, 6);
  // Legs, body, arms, head, hat — a little traveller with a satchel.
  g.strokeStyle = '#4a3b2c'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + swing, y + 2); g.stroke();
  g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x - swing, y + 2); g.stroke();
  g.fillStyle = e.color;
  g.beginPath(); g.roundRect(x - 12, y - 42, 24, 30, 8); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 12, y - 42, 8, 30);
  g.strokeStyle = e.color; g.lineWidth = 6.5;
  g.beginPath(); g.moveTo(x - 11, y - 36); g.lineTo(x - 16, y - 18 - swing * 0.7); g.stroke();
  g.beginPath(); g.moveTo(x + 11, y - 36); g.lineTo(x + 16, y - 18 + swing * 0.7); g.stroke();
  g.fillStyle = '#8a5a34'; g.fillRect(x + 8, y - 26, 11, 13); // satchel
  g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(x, y - 52, 11.5, 0, TAU); g.fill();
  g.fillStyle = e.hat;
  g.beginPath(); g.ellipse(x, y - 60, 16, 5.5, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(x, y - 60, 10, Math.PI, 0); g.fill();
  if (opts.name) {
    g.font = 'bold 14px Georgia'; g.textAlign = 'center';
    g.fillStyle = 'rgba(20,30,20,.55)';
    const tw = g.measureText(opts.name).width + 14;
    g.beginPath(); g.roundRect(x - tw / 2, y - 96, tw, 21, 6); g.fill();
    g.fillStyle = '#fff8e6'; g.fillText(opts.name, x, y - 81);
  }
  if (opts.marker) {
    const bob = Math.sin(frame * 0.09) * 4;
    g.font = 'bold 30px Georgia'; g.textAlign = 'center';
    g.fillStyle = opts.marker === '!' ? '#ffd75e' : '#9be15d';
    g.strokeStyle = 'rgba(60,40,0,.8)'; g.lineWidth = 4;
    g.strokeText(opts.marker, x, y - 104 + bob);
    g.fillText(opts.marker, x, y - 104 + bob);
  }
}

function drawVehicle(g, v) {
  g.save(); g.translate(v.x, v.y); g.rotate(v.angle);
  const L = { truck: 104, van: 102, tractor: 92, snowcat: 98, sport: 94 }[v.kind] || 88;
  const W = { truck: 46, van: 46, tractor: 48, snowcat: 50, sport: 40 }[v.kind] || 42;
  g.fillStyle = 'rgba(20,40,20,.3)';
  g.beginPath(); g.ellipse(4, 7, L / 2, W / 2, 0, 0, TAU); g.fill();
  // Wheels
  g.fillStyle = '#22262b';
  for (const [dx, dy] of [[-L / 3, -W / 2], [L / 3, -W / 2], [-L / 3, W / 2], [L / 3, W / 2]]) {
    g.save(); g.translate(dx, dy);
    if (dx > 0) g.rotate(v.steer * 0.42);
    g.beginPath(); g.roundRect(-11, -6, 22, 12, 4); g.fill();
    g.restore();
  }
  // Body
  g.fillStyle = v.color;
  g.beginPath(); g.roundRect(-L / 2, -W / 2, L, W, 13); g.fill();
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.beginPath(); g.roundRect(-L / 2 + 4, -W / 2 + 3, L - 8, 10, 6); g.fill();
  if (v.kind === 'tractor') {
    g.fillStyle = '#22262b';
    for (const dy of [-W / 2 - 4, W / 2 + 4]) {
      g.beginPath(); g.arc(-L * 0.3, dy, 19, 0, TAU); g.fill();
      g.fillStyle = '#f7c948'; g.beginPath(); g.arc(-L * 0.3, dy, 8, 0, TAU); g.fill();
      g.fillStyle = '#22262b';
    }
    g.fillStyle = '#1e8449'; g.beginPath(); g.roundRect(-L * 0.34, -W / 2 + 6, L * 0.36, W - 12, 7); g.fill();
    g.fillStyle = '#bfe9ff'; g.beginPath(); g.roundRect(-L * 0.3, -W / 2 + 10, L * 0.28, W - 20, 5); g.fill();
    g.fillStyle = '#145a32'; g.fillRect(L * 0.08, -7, L * 0.36, 14);
  } else if (v.kind === 'snowcat') {
    g.fillStyle = '#22262b';
    for (const dy of [-W / 2 + 2, W / 2 - 2]) {
      g.beginPath(); g.roundRect(-L / 2 + 4, dy - 8, L - 8, 16, 8); g.fill();
    }
    g.fillStyle = '#f6f0e2'; g.beginPath(); g.roundRect(-L * 0.36, -W / 2 + 7, L * 0.62, W - 14, 8); g.fill();
    g.fillStyle = '#22384a'; g.beginPath(); g.roundRect(L * 0.02, -W / 2 + 10, L * 0.2, W - 20, 5); g.fill();
    g.fillStyle = '#d7263d'; g.fillRect(-L * 0.36, -4, L * 0.62, 8);
  } else if (v.kind === 'van') {
    g.fillStyle = '#eef6f3'; g.beginPath(); g.roundRect(-L / 2 + 4, -W / 2 + 4, L * 0.62, W - 8, 5); g.fill();
    g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.fillStyle = '#16a085';
    g.fillText('VALE POST', -L * 0.18, 5);
    g.fillStyle = '#22384a'; g.beginPath(); g.roundRect(L * 0.2, -W / 2 + 6, L * 0.18, W - 12, 5); g.fill();
  } else if (v.kind === 'sport') {
    g.fillStyle = '#5b2c6f';
    g.beginPath(); g.roundRect(-L / 2 - 4, -W / 2 - 3, 16, W + 6, 5); g.fill(); // rear wing
    g.fillStyle = '#22384a';
    g.beginPath(); g.roundRect(-L * 0.16, -W / 2 + 5, L * 0.4, W - 10, 10); g.fill();
    g.fillStyle = '#ffd75e'; g.fillRect(-L / 2 + 6, -5, L - 12, 10); // racing stripe
    if (player.inVehicle === v) {
      g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(-L * 0.02, 0, 8.5, 0, TAU); g.fill();
      g.fillStyle = player.hat; g.beginPath(); g.arc(-L * 0.02, 0, 9.5, Math.PI * 0.6, Math.PI * 1.5); g.fill();
    }
  } else if (v.kind === 'truck') {
    g.fillStyle = '#e8e0cc'; g.beginPath(); g.roundRect(-L / 2 + 4, -W / 2 + 4, L * 0.52, W - 8, 5); g.fill();
    g.fillStyle = '#2c3e50'; g.beginPath(); g.roundRect(L * 0.16, -W / 2 + 6, L * 0.2, W - 12, 5); g.fill();
  } else if (v.kind === 'buggy') {
    g.strokeStyle = '#333'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(-L * 0.22, -W / 2 + 5, L * 0.44, W - 10, 8); g.stroke();
    g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(-2, 0, 9, 0, TAU); g.fill();
    g.fillStyle = player.hat; g.beginPath(); g.arc(-2, 0, 10, Math.PI * 0.6, Math.PI * 1.5); g.fill();
  } else {
    g.fillStyle = '#22384a';
    g.beginPath(); g.roundRect(-L * 0.2, -W / 2 + 5, L * 0.46, W - 10, 9); g.fill();
    g.fillStyle = 'rgba(170,220,245,.75)';
    g.beginPath(); g.roundRect(L * 0.1, -W / 2 + 7, L * 0.13, W - 14, 5); g.fill();
    if (player.inVehicle === v) {
      g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(-L * 0.04, 0, 8.5, 0, TAU); g.fill();
      g.fillStyle = player.hat; g.beginPath(); g.arc(-L * 0.04, 0, 9.5, Math.PI * 0.6, Math.PI * 1.5); g.fill();
    }
  }
  // Headlights and tail lights
  g.fillStyle = '#fff3b0';
  g.beginPath(); g.arc(L / 2 - 3, -W / 2 + 8, 5, 0, TAU); g.arc(L / 2 - 3, W / 2 - 8, 5, 0, TAU); g.fill();
  g.fillStyle = '#e74c3c';
  g.beginPath(); g.arc(-L / 2 + 3, -W / 2 + 8, 4, 0, TAU); g.arc(-L / 2 + 3, W / 2 - 8, 4, 0, TAU); g.fill();
  g.restore();
}

function drawQuestSpots(g) {
  const q = activeQuest();
  if (!q) return;
  const st = questState.get(q.id);
  const step = q.steps[st.step];
  if (!step) return;
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.08);
  if (step.spots) {
    step.spots.forEach(([x, y], i) => {
      if (i < st.got) return;
      const isNext = i === st.got;
      if (step.type === 'checkpoints') {
        g.strokeStyle = isNext ? `rgba(255,215,94,${0.75 + pulse * 0.25})` : 'rgba(255,255,255,.45)';
        g.lineWidth = isNext ? 9 : 5;
        g.beginPath(); g.arc(x, y, 62, 0, TAU); g.stroke();
        g.font = 'bold 30px Georgia'; g.textAlign = 'center';
        g.fillStyle = '#fff8e6'; g.fillText(String(i + 1), x, y + 10);
      } else if (step.type === 'light') {
        g.fillStyle = '#5c4a36'; g.fillRect(x - 7, y - 44, 14, 44);
        g.fillStyle = '#3c4652'; g.beginPath(); g.ellipse(x, y - 48, 20, 9, 0, 0, TAU); g.fill();
        g.font = '26px Georgia'; g.textAlign = 'center';
        g.fillText('🔥', x, y - 62 - pulse * 5);
      } else {
        // Gatherables: sheep, crystals, mushrooms.
        const bob = Math.sin(frame * 0.07 + i * 1.7) * 4;
        g.fillStyle = `rgba(255,230,140,${0.3 + pulse * 0.3})`;
        g.beginPath(); g.arc(x, y - 14, 30 + pulse * 6, 0, TAU); g.fill();
        if (step.item === 'sheep') {
          g.fillStyle = '#f6f0e2';
          g.beginPath(); g.ellipse(x, y - 16 + bob * 0.3, 24, 17, 0, 0, TAU); g.fill();
          g.fillStyle = '#4a3b2c'; g.beginPath(); g.arc(x + 24, y - 20 + bob * 0.3, 9, 0, TAU); g.fill();
          g.strokeStyle = '#4a3b2c'; g.lineWidth = 4;
          g.beginPath(); g.moveTo(x - 12, y - 4); g.lineTo(x - 12, y + 6);
          g.moveTo(x + 12, y - 4); g.lineTo(x + 12, y + 6); g.stroke();
          g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(x + 20, y - 8, 4, 0, TAU); g.fill();
        } else if (step.item === 'obsidian') {
          g.fillStyle = '#241d2b';
          g.beginPath(); g.moveTo(x - 15, y + 6); g.lineTo(x, y - 48 + bob); g.lineTo(x + 15, y + 6); g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,140,60,.85)';
          g.beginPath(); g.arc(x, y - 16 + bob, 5, 0, TAU); g.fill();
          g.fillStyle = 'rgba(200,170,255,.8)';
          g.beginPath(); g.moveTo(x, y - 48 + bob); g.lineTo(x + 15, y + 6); g.lineTo(x + 4, y + 6); g.closePath(); g.fill();
        } else if (step.item === 'crate') {
          g.fillStyle = '#a97c50'; g.fillRect(x - 24, y - 34 + bob * 0.3, 48, 42);
          g.strokeStyle = '#6b4a2f'; g.lineWidth = 5;
          g.strokeRect(x - 24, y - 34 + bob * 0.3, 48, 42);
          g.beginPath(); g.moveTo(x - 24, y - 34 + bob * 0.3); g.lineTo(x + 24, y + 8 + bob * 0.3);
          g.moveTo(x + 24, y - 34 + bob * 0.3); g.lineTo(x - 24, y + 8 + bob * 0.3); g.stroke();
          g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.fillStyle = '#fff8e6';
          g.fillText('CARGO', x, y - 42 + bob * 0.3);
        } else if (step.item === 'crystal') {
          g.fillStyle = '#9b6dd6';
          g.beginPath(); g.moveTo(x - 13, y + 4); g.lineTo(x, y - 44 + bob); g.lineTo(x + 13, y + 4); g.closePath(); g.fill();
          g.fillStyle = 'rgba(230,205,255,.9)';
          g.beginPath(); g.moveTo(x, y - 44 + bob); g.lineTo(x + 13, y + 4); g.lineTo(x + 3, y + 4); g.closePath(); g.fill();
        } else {
          g.fillStyle = '#e8dcc0'; g.fillRect(x - 5, y - 16, 10, 16);
          g.fillStyle = '#2e8b74';
          g.beginPath(); g.arc(x, y - 14 + bob * 0.4, 20, Math.PI, 0); g.fill();
          g.fillStyle = '#c8f7dc';
          for (const dx of [-9, 2, 10]) { g.beginPath(); g.arc(x + dx, y - 24 + bob * 0.4, 3.4, 0, TAU); g.fill(); }
        }
      }
    });
  }
  // Objective beacon: a gold pillar of light at the current target.
  const t = objectiveTarget();
  if (t) {
    const grad = g.createLinearGradient(0, t.y - 260, 0, t.y);
    grad.addColorStop(0, 'rgba(255,215,94,0)');
    grad.addColorStop(1, `rgba(255,215,94,${0.32 + pulse * 0.18})`);
    g.fillStyle = grad;
    g.fillRect(t.x - 17, t.y - 260, 34, 260);
    g.strokeStyle = `rgba(255,215,94,${0.7 + pulse * 0.3})`; g.lineWidth = 4;
    g.beginPath(); g.ellipse(t.x, t.y, 34 + pulse * 9, 15 + pulse * 4, 0, 0, TAU); g.stroke();
    g.font = 'bold 30px Georgia'; g.textAlign = 'center';
    g.fillStyle = '#ffd75e'; g.strokeStyle = 'rgba(60,40,0,.85)'; g.lineWidth = 4;
    const dy = -118 - pulse * 9;
    g.strokeText('▼', t.x, t.y + dy); g.fillText('▼', t.x, t.y + dy);
  }
}

// Photo-spot camera markers and race start banners / checkpoint rings.
function drawActivities(g) {
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.08);
  for (const s of photoState) {
    const d = Math.hypot(player.x - s.x, player.y - s.y);
    if (d > 900) continue;
    g.strokeStyle = s.taken ? 'rgba(155,225,93,.8)' : `rgba(127,212,255,${0.65 + pulse * 0.35})`;
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(s.x, s.y, 40 + pulse * 6, 17 + pulse * 3, 0, 0, TAU); g.stroke();
    g.font = '34px Georgia'; g.textAlign = 'center';
    g.fillText(s.taken ? '✅' : '📷', s.x, s.y - 34 - pulse * 6);
    if (d < 420) {
      g.font = 'bold 16px Georgia';
      const label = `${s.name} — press F`;
      const tw = g.measureText(label).width + 22;
      g.fillStyle = 'rgba(18,34,44,.72)';
      g.beginPath(); g.roundRect(s.x - tw / 2, s.y - 96, tw, 27, 8); g.fill();
      g.fillStyle = '#dff4ff'; g.fillText(label, s.x, s.y - 77);
    }
  }
  for (const r of RACES) {
    const d = Math.hypot(player.x - r.x, player.y - r.y);
    if (d > 1100) continue;
    // Chequered start banner on two poles.
    for (const dx of [-64, 64]) {
      g.fillStyle = '#3c4652'; g.fillRect(r.x + dx - 4, r.y - 104, 8, 104);
    }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? '#22262b' : '#f6f0e2';
      g.fillRect(r.x - 64 + i * 16, r.y - 104 + j * 15, 16, 15);
    }
    g.font = 'bold 17px Georgia'; g.textAlign = 'center';
    const label = `🏁 ${r.name} · par ${r.par}s`;
    const tw = g.measureText(label).width + 24;
    g.fillStyle = 'rgba(24,24,24,.74)';
    g.beginPath(); g.roundRect(r.x - tw / 2, r.y - 140, tw, 29, 8); g.fill();
    g.fillStyle = '#ffe9b0'; g.fillText(label, r.x, r.y - 120);
  }
  const race = raceState.active;
  if (race) {
    race.checkpoints.forEach(([x, y], i) => {
      if (i < raceState.next) return;
      const isNext = i === raceState.next;
      g.strokeStyle = isNext ? `rgba(127,212,255,${0.8 + pulse * 0.2})` : 'rgba(255,255,255,.4)';
      g.lineWidth = isNext ? 10 : 5;
      g.beginPath(); g.arc(x, y, 66, 0, TAU); g.stroke();
      g.font = 'bold 32px Georgia'; g.textAlign = 'center';
      g.fillStyle = '#dff4ff'; g.fillText(String(i + 1), x, y + 11);
    });
  }
}

export function drawWorld(g, cam, view, floatTexts) {
  frame++;
  g.save();
  g.translate(-cam.x, -cam.y);
  // Ground (prerendered at half scale).
  g.drawImage(groundCanvas, 0, 0, WORLD.w, WORLD.h);
  // Animated sparkle on lake and sea.
  g.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 26; i++) {
    const x = 3050 + ((i * 197 + frame * 2) % 800), y = 1030 + ((i * 131) % 500);
    g.fillRect(x, y, 16, 3);
  }
  // Coins and shards.
  for (const c of coinsLeft) {
    if (c.taken) continue;
    const bob = Math.sin(frame * 0.08 + c.x) * 3;
    g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(c.x, c.y - 12 + bob, 10, 0, TAU); g.fill();
    g.strokeStyle = '#b8860b'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#b8860b'; g.font = 'bold 12px Georgia'; g.textAlign = 'center';
    g.fillText('¢', c.x, c.y - 8 + bob);
  }
  for (const s of shardsLeft) {
    if (s.taken) continue;
    const bob = Math.sin(frame * 0.06 + s.y) * 5;
    g.fillStyle = 'rgba(150,220,255,.35)';
    g.beginPath(); g.arc(s.x, s.y - 20 + bob, 24, 0, TAU); g.fill();
    g.fillStyle = '#bfe9ff';
    g.beginPath();
    g.moveTo(s.x, s.y - 42 + bob); g.lineTo(s.x + 10, s.y - 20 + bob);
    g.lineTo(s.x, s.y + 2 + bob); g.lineTo(s.x - 10, s.y - 20 + bob);
    g.closePath(); g.fill();
  }
  drawQuestSpots(g);
  drawActivities(g);

  // Y-sorted draw list: scenery, structures, vehicles, people.
  const items = [];
  const inView = (x, y, m = 190) =>
    x > cam.x - m && x < cam.x + view.w + m && y > cam.y - m && y < cam.y + view.h + m;
  for (const p of props) if (inView(p.x, p.y)) items.push({ y: p.y, draw: () => drawProp(g, p) });
  for (const s of STRUCTURES) if (inView(s.x, s.y, 320)) items.push({ y: s.y + s.h / 2, draw: () => drawStructure(g, s) });
  for (const v of vehicles) items.push({ y: v.y + 14, draw: () => drawVehicle(g, v) });
  for (const n of npcs) {
    if (!inView(n.x, n.y)) continue;
    items.push({ y: n.y, draw: () => drawPerson(g, n, {
      phase: n.phase, moving: !!n.wander, name: n.name, marker: questMarkerFor(n),
    }) });
  }
  if (!player.inVehicle) {
    items.push({ y: player.y, draw: () => drawPerson(g, player, {
      phase: player.walkPhase, moving: player.moving, name: 'You',
    }) });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();

  // Landmark name plates when close.
  g.font = 'bold 19px Georgia'; g.textAlign = 'center';
  for (const l of LANDMARKS) {
    const d = Math.hypot(player.x - l.x, player.y - l.y);
    if (d > 620) continue;
    const alpha = Math.max(0, 1 - d / 620);
    g.fillStyle = `rgba(24,34,28,${0.62 * alpha})`;
    const label = `${l.icon} ${l.name}`;
    const tw = g.measureText(label).width + 26;
    g.beginPath(); g.roundRect(l.x - tw / 2, l.y - 196, tw, 32, 9); g.fill();
    g.fillStyle = `rgba(255,240,200,${alpha})`;
    g.fillText(label, l.x, l.y - 174);
  }

  // Floating pickup text.
  g.font = 'bold 21px Georgia'; g.textAlign = 'center';
  for (const f of floatTexts) {
    g.fillStyle = f.color; g.strokeStyle = 'rgba(40,30,0,.7)'; g.lineWidth = 3.5;
    g.strokeText(f.text, f.x, f.y); g.fillText(f.text, f.x, f.y);
  }
  g.restore();
}

// Screen-space atmosphere: warm dusk wash, night darkness, lamp and
// headlight glow, and the rotating lighthouse beam.
export function drawAtmosphere(g, cam, view) {
  const { dark, warmth } = nightTint();
  if (warmth > 0.01) { g.fillStyle = `rgba(255,140,60,${warmth})`; g.fillRect(0, 0, view.w, view.h); }
  if (dark <= 0.02) return;
  g.fillStyle = `rgba(10,16,44,${dark})`;
  g.fillRect(0, 0, view.w, view.h);
  g.save();
  g.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, color) => {
    const sx = x - cam.x, sy = y - cam.y;
    if (sx < -r || sy < -r || sx > view.w + r || sy > view.h + r) return;
    const grad = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fill();
  };
  for (const p of props) if (p.kind === 'lamp') glow(p.x, p.y - 58, 120, 'rgba(255,200,90,.5)');
  for (const s of STRUCTURES) {
    if (s.kind === 'house') glow(s.x, s.y, 130, 'rgba(255,190,90,.34)');
    if (s.kind === 'campfire') glow(s.x, s.y - 16, 150, 'rgba(255,150,60,.55)');
    if (s.kind === 'shrine') glow(s.x, s.y - 6, 120, 'rgba(255,210,110,.4)');
    if (s.kind === 'volcano') glow(s.x, s.y - 190, 320, 'rgba(255,110,40,.55)');
    if (s.kind === 'springs') glow(s.x, s.y, 190, 'rgba(150,230,230,.35)');
    if (s.kind === 'warehouse') glow(s.x, s.y, 210, 'rgba(255,210,120,.32)');
  }
  glow(player.x, player.y - 20, player.inVehicle ? 170 : 105, 'rgba(255,225,160,.4)');
  if (player.inVehicle) {
    const v = player.inVehicle;
    glow(v.x + Math.cos(v.angle) * 190, v.y + Math.sin(v.angle) * 190, 200, 'rgba(255,240,180,.42)');
  }
  // Lighthouse beam sweeps the sea.
  const lx = 430 - cam.x, ly = 3120 - 134 - cam.y;
  if (lx > -700 && lx < view.w + 700 && ly > -700 && ly < view.h + 700) {
    const a = frame * 0.008;
    const grad = g.createLinearGradient(lx, ly, lx + Math.cos(a) * 640, ly + Math.sin(a) * 640);
    grad.addColorStop(0, 'rgba(255,240,170,.5)'); grad.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(lx, ly);
    g.lineTo(lx + Math.cos(a - 0.09) * 640, ly + Math.sin(a - 0.09) * 640);
    g.lineTo(lx + Math.cos(a + 0.09) * 640, ly + Math.sin(a + 0.09) * 640);
    g.closePath(); g.fill();
  }
  g.restore();
}

export { sunState };
