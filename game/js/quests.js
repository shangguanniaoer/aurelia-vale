// quests.js — the 12 quest lines as a small state machine: accept from a giver,
// follow the tracked objective (the gold route on both maps), gather, fish,
// light beacons, drive checkpoints, hand in, get paid. Also landmark
// discovery and the free-roam coins and star shards.

import { QUESTS, LANDMARKS, COINS, SHARDS, NPCS, PHOTO_SPOTS } from './world-data.js';
import { player, gainXp } from './entities.js';
import { sfx } from './audio.js';

export const questState = new Map(QUESTS.map((q) => [q.id, { stage: 'available', step: 0, got: 0 }]));
export const discovered = new Set(['town']);
export const coinsLeft = COINS.map(([x, y]) => ({ x, y, taken: false }));
export const shardsLeft = SHARDS.map(([x, y]) => ({ x, y, taken: false }));
export let trackedId = null;
export let toast = null; // { title, body, until }

const npcPos = (id) => NPCS.find((n) => n.id === id);
const now = () => performance.now() / 1000;

export function showToast(title, body, seconds = 4.2) {
  toast = { title, body, until: now() + seconds };
}
export function currentToast() {
  return toast && now() < toast.until ? toast : null;
}

export function activeQuest() {
  if (trackedId && questState.get(trackedId).stage === 'active')
    return QUESTS.find((q) => q.id === trackedId);
  const first = QUESTS.find((q) => questState.get(q.id).stage === 'active');
  return first || null;
}

export function cycleTracked() {
  const actives = QUESTS.filter((q) => questState.get(q.id).stage === 'active');
  if (!actives.length) { showToast('No active quest', 'Find a gold ! over a valley folk and press E.'); return; }
  const i = actives.findIndex((q) => q.id === trackedId);
  trackedId = actives[(i + 1) % actives.length].id;
  const q = activeQuest();
  showToast('Now tracking', q.title, 2.2);
}

// Where the gold route should point right now, or null.
export function objectiveTarget() {
  const q = activeQuest();
  if (!q) return null;
  const st = questState.get(q.id);
  const step = q.steps[st.step];
  if (!step) return null;
  if (step.type === 'talk') { const n = npcPos(step.npc); return { x: n.x, y: n.y, label: n.name }; }
  if (step.type === 'photo') {
    let best = PHOTO_SPOTS[0], bestD = Infinity;
    for (const s of PHOTO_SPOTS) {
      const d = Math.hypot(s.x - player.x, s.y - player.y);
      if (d < bestD) { best = s; bestD = d; }
    }
    return { x: best.x, y: best.y, label: `📷 ${best.name}` };
  }
  if (step.spots) {
    const spot = step.spots[st.got] || step.spots[step.spots.length - 1];
    return { x: spot[0], y: spot[1], label: step.label };
  }
  return { x: step.x, y: step.y, label: step.label };
}

export function objectiveLabel() {
  const q = activeQuest();
  if (!q) return null;
  const st = questState.get(q.id);
  const step = q.steps[st.step];
  if (!step) return null;
  return step.label.replace(/\(\d+\/(\d+)\)/, `(${st.got}/$1)`);
}

export function completeQuestStep(q, st) {
  st.step += 1; st.got = 0;
  if (st.step >= q.steps.length) {
    st.stage = 'done';
    player.coins += q.reward;
    gainXp(90, (lv) => { sfx.levelUp(); showToast(`Level ${lv}!`, 'The valley knows your name a little better.'); });
    sfx.questDone();
    showToast(`Quest complete: ${q.title}`, `${q.outro}  (+${q.reward} coins)`, 6);
    if (trackedId === q.id) trackedId = null;
  } else {
    sfx.pickup();
    showToast(q.title, q.steps[st.step].label, 3.4);
  }
}

// Talking to a giver: starts their quest, or hands in a talk step.
// Returns a dialogue object { name, text, choices } or null.
export function talkTo(npc) {
  const q = QUESTS.find((x) => x.giver === npc.id);
  if (q) {
    const st = questState.get(q.id);
    if (st.stage === 'available') {
      return { name: npc.name, text: q.intro, quest: q, action: 'accept' };
    }
    if (st.stage === 'active') {
      const step = q.steps[st.step];
      if (step.type === 'talk' && step.npc === npc.id) {
        return { name: npc.name, text: 'You made it back. Let me see… yes, that is everything.', quest: q, action: 'handin' };
      }
      return { name: npc.name, text: `Still on it? ${step.label}. The gold route on your map will guide you.`, action: 'chat' };
    }
    return { name: npc.name, text: q.outro, action: 'chat' };
  }
  const lines = {
    baker: 'Fresh ember rolls at dawn. Mind the fountain, Pip races around it.',
    kid: 'I counted twenty landmarks on the map. Have you found them all?',
    farmer: 'Sunflowers, photo spots and a tractor that never breaks. Best farm in the Vale!',
    astronomer: 'Come back at dusk — the observatory dome opens and the stars fall like snow.',
    elder: 'Roads first, shortcuts later. That is how the Vale teaches you.',
    sailor: 'Wind smells of rain. Or is that the fish? Either way, tie your boat.',
  };
  return { name: npc.name, text: lines[npc.id] || 'Fine day in the Vale, traveller.', action: 'chat' };
}

export function resolveDialogue(dlg) {
  if (!dlg || !dlg.quest) return;
  const st = questState.get(dlg.quest.id);
  if (dlg.action === 'accept') {
    st.stage = 'active'; st.step = 0; st.got = 0;
    trackedId = dlg.quest.id;
    sfx.questStart();
    showToast(`Quest accepted: ${dlg.quest.title}`, dlg.quest.steps[0].label, 4.5);
  } else if (dlg.action === 'handin') {
    completeQuestStep(dlg.quest, st);
  }
}

// Per-frame checks: arrivals, pickups, checkpoints, discovery, collectibles.
export function updateQuests(dt, hooks) {
  // Landmark discovery.
  for (const l of LANDMARKS) {
    if (!discovered.has(l.id) && Math.hypot(player.x - l.x, player.y - l.y) < 240) {
      discovered.add(l.id);
      sfx.discover();
      gainXp(35, (lv) => { sfx.levelUp(); showToast(`Level ${lv}!`, 'The valley knows your name a little better.'); });
      showToast(`Discovered: ${l.name}`, `${l.blurb}  (${discovered.size}/${LANDMARKS.length} landmarks)`, 5);
    }
  }
  // Coins and shards.
  for (const c of coinsLeft) {
    if (!c.taken && Math.hypot(player.x - c.x, player.y - c.y) < 46) {
      c.taken = true; player.coins += 5; sfx.coin();
      hooks.floatText(c.x, c.y - 30, '+5', '#ffd75e');
    }
  }
  for (const s of shardsLeft) {
    if (!s.taken && Math.hypot(player.x - s.x, player.y - s.y) < 52) {
      s.taken = true; player.shards += 1; sfx.shard();
      gainXp(50, null);
      showToast('Star shard found', `${player.shards} of ${SHARDS.length} shards gathered.`, 3);
    }
  }
  // The tracked quest's current step (only the tracked one advances by walking).
  const q = activeQuest();
  if (!q) return;
  const st = questState.get(q.id);
  const step = q.steps[st.step];
  if (!step) return;
  if (step.type === 'goto' && Math.hypot(player.x - step.x, player.y - step.y) < 95) {
    completeQuestStep(q, st);
  } else if (step.type === 'gather' || step.type === 'checkpoints') {
    const spot = step.spots[st.got];
    if (spot && Math.hypot(player.x - spot[0], player.y - spot[1]) < (step.type === 'checkpoints' ? 85 : 58)) {
      st.got += 1;
      sfx.pickup();
      hooks.floatText(spot[0], spot[1] - 46, `${st.got}/${step.spots.length}`, '#ffe9b0');
      if (st.got >= step.spots.length) completeQuestStep(q, st);
      else showToast(q.title, objectiveLabel(), 2.4);
    }
  }
}

// E-key actions inside a quest: lighting beacons and fishing.
export const fishing = { waiting: false, biteAt: 0, biteWindow: 0 };

export function questInteract() {
  const q = activeQuest();
  if (!q) return false;
  const st = questState.get(q.id);
  const step = q.steps[st.step];
  if (!step) return false;
  if (step.type === 'light') {
    const spot = step.spots[st.got];
    if (spot && Math.hypot(player.x - spot[0], player.y - spot[1]) < 95) {
      st.got += 1; sfx.pickup();
      showToast('Beacon lit', `${st.got} of ${step.spots.length} flames along the shore.`, 3);
      if (st.got >= step.spots.length) completeQuestStep(q, st);
      return true;
    }
  }
  if (step.type === 'fish' && Math.hypot(player.x - step.x, player.y - step.y) < 130) {
    if (!fishing.waiting) {
      fishing.waiting = true;
      fishing.biteAt = now() + 1.6 + Math.random() * 2.6;
      fishing.biteWindow = 0;
      sfx.splash();
      showToast('Fishing…', 'Wait for the bite, then press E again!', 3);
    } else if (fishing.biteWindow > now()) {
      fishing.waiting = false;
      st.got += 1; sfx.splash();
      showToast('Caught a lake trout!', `${st.got} of ${step.need} in the basket.`, 3);
      if (st.got >= step.need) completeQuestStep(q, st);
    } else {
      fishing.waiting = false;
      showToast('Too soon', 'The trout slipped away. Cast again with E.', 2.6);
    }
    return true;
  }
  return false;
}

export function updateFishing() {
  if (fishing.waiting && fishing.biteWindow === 0 && now() >= fishing.biteAt) {
    fishing.biteWindow = now() + 1.1;
    sfx.bite();
    showToast('A bite!', 'Press E now!', 1.2);
  }
  if (fishing.waiting && fishing.biteWindow > 0 && now() > fishing.biteWindow) {
    fishing.waiting = false; fishing.biteWindow = 0;
    showToast('It got away', 'Cast again with E.', 2.4);
  }
}

export function questMarkerFor(npc) {
  const q = QUESTS.find((x) => x.giver === npc.id);
  if (!q) return null;
  const st = questState.get(q.id);
  if (st.stage === 'available') return '!';
  if (st.stage === 'active') {
    const step = q.steps[st.step];
    if (step.type === 'talk' && step.npc === npc.id) return '?';
  }
  return null;
}

export function questSummary() {
  const done = QUESTS.filter((q) => questState.get(q.id).stage === 'done').length;
  return { done, total: QUESTS.length };
}
