// activities.js — the two free-roam systems beyond questing: 12 photo
// spots (stand at a camera marker, press F, snap the view for coins and XP)
// and 3 timed checkpoint race courses (press E at a start banner, clear
// every ring against the clock, beat par for a bonus).

import { PHOTO_SPOTS, RACES } from './world-data.js';
import { player, gainXp } from './entities.js';
import { showToast, activeQuest, questState, completeQuestStep } from './quests.js';
import { sfx } from './audio.js';

export const photoState = PHOTO_SPOTS.map((s) => ({ ...s, taken: false }));
export let photoFlash = 0; // seconds of white flash left after a snap

export const raceState = {
  active: null,      // the RACES entry being run
  next: 0,           // index of the next checkpoint ring
  startedAt: 0,      // performance.now() at the start banner
  best: {},          // race id -> best seconds
  finishedAt: 0,     // last finish time, for the HUD banner
  lastResult: null,  // { name, seconds, par, reward }
};

const now = () => performance.now() / 1000;

export function nearestPhotoSpot(maxDist = 110) {
  let best = null, bestD = maxDist;
  for (const s of photoState) {
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

export function photosTaken() {
  return photoState.filter((s) => s.taken).length;
}

// F key: snap the nearest photo spot. Also advances a 'photo' quest step.
export function snapPhoto() {
  const spot = nearestPhotoSpot();
  if (!spot) {
    showToast('No photo spot here', 'Find a 📷 camera marker at a viewpoint and press F.', 2.6);
    return false;
  }
  photoFlash = 0.28;
  sfx.shutter();
  const q = activeQuest();
  if (q) {
    const st = questState.get(q.id);
    const step = q.steps[st.step];
    if (step && step.type === 'photo') {
      st.got += 1;
      if (st.got >= step.need) completeQuestStep(q, st);
      else showToast(`📷 ${spot.name}`, `Postcard shot ${st.got} of ${step.need}.`, 3);
    }
  }
  if (!spot.taken) {
    spot.taken = true;
    player.coins += 15;
    gainXp(30, null);
    showToast(`📷 Photo spot: ${spot.name}`, `${photosTaken()} of ${PHOTO_SPOTS.length} views snapped · +15 coins`, 3.6);
  } else {
    showToast(`📷 ${spot.name}`, 'Already in your album — still a lovely view.', 2.4);
  }
  return true;
}

export function nearestRaceStart(maxDist = 120) {
  let best = null, bestD = maxDist;
  for (const r of RACES) {
    const d = Math.hypot(r.x - player.x, r.y - player.y);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

// E key at a start banner: begin (or abandon) a timed race.
export function raceInteract() {
  if (raceState.active) return false;
  const race = nearestRaceStart();
  if (!race) return false;
  raceState.active = race;
  raceState.next = 0;
  raceState.startedAt = now();
  raceState.lastResult = null;
  sfx.questStart();
  showToast(`🏁 ${race.name}`, `Clear ${race.checkpoints.length} rings! Par ${race.par}s for a bonus.`, 4);
  return true;
}

export function raceElapsed() {
  return raceState.active ? now() - raceState.startedAt : 0;
}

export function raceTarget() {
  if (!raceState.active) return null;
  const cp = raceState.active.checkpoints[raceState.next];
  return cp ? { x: cp[0], y: cp[1] } : null;
}

// Per-frame: checkpoint rings, finish line, photo flash decay.
export function updateActivities(dt, hooks) {
  if (photoFlash > 0) photoFlash = Math.max(0, photoFlash - dt);
  const race = raceState.active;
  if (!race) return;
  const cp = race.checkpoints[raceState.next];
  if (!cp) return;
  if (Math.hypot(player.x - cp[0], player.y - cp[1]) < 95) {
    raceState.next += 1;
    sfx.pickup();
    hooks.floatText(cp[0], cp[1] - 60, `${raceState.next}/${race.checkpoints.length}`, '#7fd4ff');
    if (raceState.next >= race.checkpoints.length) {
      const seconds = raceElapsed();
      const beatPar = seconds <= race.par;
      const reward = race.reward + (beatPar ? 50 : 0);
      player.coins += reward;
      gainXp(70, null);
      if (!raceState.best[race.id] || seconds < raceState.best[race.id])
        raceState.best[race.id] = seconds;
      raceState.lastResult = { name: race.name, seconds, par: race.par, reward };
      raceState.finishedAt = now();
      raceState.active = null;
      sfx.questDone();
      showToast(`🏁 ${race.name} — ${seconds.toFixed(1)}s`,
        `${beatPar ? 'Under par! ' : ''}+${reward} coins · best ${raceState.best[race.id].toFixed(1)}s`, 5.5);
    } else {
      showToast(race.name, `Ring ${raceState.next} of ${race.checkpoints.length} · ${raceElapsed().toFixed(1)}s`, 1.8);
    }
  }
}
