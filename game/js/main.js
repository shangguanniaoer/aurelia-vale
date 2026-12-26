// main.js — Aurelia Vale: an open world with 20 landmarks, 12 quest lines,
// ten drivable vehicles, 12 photo spots, 3 timed races, a day/night cycle
// and passing rain. This file owns
// the game loop, keyboard input, the camera and the screenshot presets;
// the world, quests, rendering and HUD live in their own modules.

import { WORLD } from './world-data.js';
import { player, vehicles, updatePlayer, updateNpcs, nearestVehicle, nearestNpc, enterVehicle, exitVehicle } from './entities.js';
import {
  updateQuests, talkTo, resolveDialogue, questInteract, updateFishing,
  cycleTracked, showToast, questState, discovered,
} from './quests.js';
import { LANDMARKS } from './world-data.js';
import { drawWorld, drawAtmosphere } from './render.js';
import { drawHud, drawWorldMap, drawDialogue } from './hud.js';
import { updateSky, drawRain, sky } from './weather.js';
import { snapPhoto, raceInteract, updateActivities, nearestPhotoSpot, nearestRaceStart, raceState, photoFlash } from './activities.js';
import { initAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const view = { w: canvas.width, h: canvas.height };
const cam = { x: 0, y: 0 };
const input = { up: false, down: false, left: false, right: false, sprint: false, handbrake: false };
const floatTexts = [];
let started = false;
let mapOpen = false;
let dialogue = null;
let lastTime = performance.now();

const hooks = {
  floatText(x, y, text, color) { floatTexts.push({ x, y, text, color, life: 1.4 }); },
};

function contextPrompt() {
  if (dialogue || mapOpen) return null;
  if (player.inVehicle) return `E — step out of the ${player.inVehicle.name} · Space — handbrake`;
  const npc = nearestNpc();
  const v = nearestVehicle();
  const race = raceState.active ? null : nearestRaceStart();
  const photo = nearestPhotoSpot();
  const npcD = npc ? Math.hypot(npc.x - player.x, npc.y - player.y) : Infinity;
  const vehD = v ? Math.hypot(v.x - player.x, v.y - player.y) : Infinity;
  if (race) return `E — start the ${race.name} (par ${race.par}s)`;
  if (v && vehD < npcD) return `E — drive the ${v.name}`;
  if (npc) return `E — talk to ${npc.name}`;
  if (v) return `E — drive the ${v.name}`;
  if (photo) return `F — snap 📷 ${photo.name}`;
  return null;
}

function interact() {
  initAudio();
  if (dialogue) {
    const dlg = dialogue;
    dialogue = null;
    resolveDialogue(dlg);
    return;
  }
  if (player.inVehicle) { exitVehicle(); sfx.door(); return; }
  if (questInteract()) return;
  if (raceInteract()) return;
  const npc = nearestNpc();
  const v = nearestVehicle();
  const npcD = npc ? Math.hypot(npc.x - player.x, npc.y - player.y) : Infinity;
  const vehD = v ? Math.hypot(v.x - player.x, v.y - player.y) : Infinity;
  if (npc && npcD <= vehD) { dialogue = talkTo(npc); return; }
  if (v) {
    enterVehicle(v); sfx.door();
    showToast(v.name, 'W/S drive · A/D steer · Space handbrake · E step out', 3);
  }
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'handbrake',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (!started) {
    if (e.code === 'Enter' || e.code === 'Space') startGame();
    return;
  }
  if (e.code === 'KeyE') interact();
  else if (e.code === 'KeyM') { mapOpen = !mapOpen; dialogue = null; }
  else if (e.code === 'KeyQ') cycleTracked();
  else if (e.code === 'KeyF') snapPhoto();
  else if (e.code === 'KeyH' && player.inVehicle) sfx.horn();
  else if (e.code === 'Escape') { mapOpen = false; dialogue = null; }
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
});

function startGame() {
  if (started) return;
  started = true;
  initAudio();
  document.getElementById('title-screen').style.display = 'none';
  showToast('Welcome to Aurelia Vale', 'Postmaster Wren (gold !) has work for you. Press M for the world map.', 5.5);
}
document.getElementById('start-btn').addEventListener('click', startGame);

function updateCamera(dt) {
  const lookAhead = player.inVehicle ? 130 : 40;
  const tx = player.x + (player.inVehicle ? Math.cos(player.inVehicle.angle) * lookAhead : player.vx * 0.22);
  const ty = player.y + (player.inVehicle ? Math.sin(player.inVehicle.angle) * lookAhead : player.vy * 0.22);
  cam.x += (tx - view.w / 2 - cam.x) * Math.min(1, dt * 4.2);
  cam.y += (ty - view.h / 2 - cam.y) * Math.min(1, dt * 4.2);
  cam.x = Math.max(0, Math.min(WORLD.w - view.w, cam.x));
  cam.y = Math.max(0, Math.min(WORLD.h - view.h, cam.y));
}

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  if (started && !mapOpen && !dialogue) {
    updatePlayer(dt, input);
    updateNpcs(dt);
    updateQuests(dt, hooks);
    updateFishing();
    updateActivities(dt, hooks);
    updateSky(dt);
  } else if (started) {
    updateSky(dt * 0.25);
  }
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const f = floatTexts[i];
    f.y -= dt * 42; f.life -= dt;
    if (f.life <= 0) floatTexts.splice(i, 1);
  }
  updateCamera(started ? dt : 1);
  drawWorld(g, cam, view, floatTexts);
  drawAtmosphere(g, cam, view);
  drawRain(g, view.w, view.h, dt);
  if (photoFlash > 0) {
    g.fillStyle = `rgba(255,255,255,${Math.min(0.85, photoFlash * 3)})`;
    g.fillRect(0, 0, view.w, view.h);
  }
  if (started) {
    drawHud(g, view, contextPrompt());
    if (mapOpen) drawWorldMap(g, view);
    if (dialogue) drawDialogue(g, view, dialogue);
  }
  requestAnimationFrame(frame);
}

// ---- Screenshot presets: ?shot=cover|map|drive|night&freeze=1 -------------
// Each preset puts the real game into a representative moment (quest tracked,
// route drawn) and pins the sky, so screenshots are honest renders.
function applyShotPreset(name) {
  const params = new URLSearchParams(location.search);
  if (params.get('freeze')) sky.frozen = true;
  const accept = (id) => {
    const st = questState.get(id);
    st.stage = 'active'; st.step = 0; st.got = 0;
  };
  if (name === 'cover') {
    // Morning in Emberfall Town: character, car, quest giver, tracker, minimap.
    sky.time = 0.36;
    player.x = 1585; player.y = 2668;
    accept('postcards');
    showToast('Quest accepted: Postcards of the Vale', 'Snap 3 photo spots with F (0/3)', 60);
  } else if (name === 'map') {
    // Late in a run: every landmark discovered, route to the next checkpoint.
    sky.time = 0.42;
    player.x = 1980; player.y = 2400;
    for (const l of LANDMARKS) discovered.add(l.id);
    accept('race');
    mapOpen = true;
  } else if (name === 'drive') {
    // Canyon Cup mid-race: Comet GT on the canyon road, timer running,
    // checkpoint rings ahead, quest tracker and minimap route visible.
    sky.time = 0.68;
    discovered.add('canyon'); discovered.add('port');
    const v = vehicles.find((x) => x.id === 'sport-town');
    v.x = 5320; v.y = 1960; v.angle = 0.85; v.speed = 150;
    enterVehicle(v);
    accept('grandprix');
    raceState.active = { id: 'canyon-cup', name: 'Canyon Cup', par: 80, reward: 150,
      checkpoints: [[5480, 2150], [5600, 2750], [5650, 3300], [5000, 3050], [4900, 2650], [5480, 2150]] };
    raceState.next = 0;
    raceState.startedAt = performance.now() / 1000 - 23.4;
    showToast('🏁 Canyon Cup', 'Ring 1 of 6 · par 80s', 60);
  } else if (name === 'night') {
    // Dusk at Ember Volcano: lava glow, smoke, obsidian quest tracked.
    sky.time = 0.8;
    discovered.add('volcano'); discovered.add('springs');
    player.x = 5740; player.y = 1140;
    accept('obsidian');
    showToast('Quest accepted: Obsidian Hearts', 'Collect obsidian hearts on the volcano (0/4)', 60);
  }
  if (name) {
    started = true;
    document.getElementById('title-screen').style.display = 'none';
    cam.x = Math.max(0, Math.min(WORLD.w - view.w, player.x - view.w / 2));
    cam.y = Math.max(0, Math.min(WORLD.h - view.h, player.y - view.h / 2));
  }
}

applyShotPreset(new URLSearchParams(location.search).get('shot'));
requestAnimationFrame(frame);
