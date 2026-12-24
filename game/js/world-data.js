// world-data.js — the whole valley as data: biomes, roads, the 12 landmarks,
// quest givers, parked vehicles and the 8 quest lines (3 steps each).
// Everything else in the game reads this file; nothing here draws or moves.

export const WORLD = { w: 5200, h: 3800 };

// Biome regions are soft ellipses; the ground painter blends them in order.
export const BIOMES = [
  { name: 'meadow',  x: 1500, y: 2500, rx: 1900, ry: 1300, base: '#7fae56', fleck: '#8fbc63' },
  { name: 'pinewood',x: 1150, y: 1050, rx: 1500, ry: 1150, base: '#4e7d46', fleck: '#5d8f52' },
  { name: 'desert',  x: 4450, y: 2900, rx: 1250, ry: 1050, base: '#e3c07e', fleck: '#eed094' },
  { name: 'snow',    x: 4500, y: 620,  rx: 1250, ry: 820,  base: '#eef3f6', fleck: '#ffffff' },
  { name: 'heath',   x: 3300, y: 2050, rx: 1300, ry: 950,  base: '#93a95c', fleck: '#a5ba6b' },
  { name: 'grove',   x: 1950, y: 720,  rx: 850,  ry: 620,  base: '#5f9a52', fleck: '#74b264' },
];

export const LAKE = { x: 3450, y: 1280, rx: 520, ry: 330 };
export const SEA_Y = 3520; // the southern sea starts here
export const RIVER = [
  [3450, 1560], [3380, 1900], [3480, 2250], [3360, 2620], [3420, 3000], [3380, 3520],
];

// Roads are polylines the ground painter stamps; drivers follow them by eye.
export const ROADS = [
  [[1500, 2650], [1280, 2980], [980, 3280], [900, 3380]],                    // town -> harbor
  [[900, 3380], [640, 3300], [450, 3180]],                                   // harbor -> lighthouse
  [[1500, 2650], [1980, 2780], [2350, 2900], [3050, 2960], [3750, 2880], [4300, 2780]], // town -> windmill -> ruins
  [[1500, 2650], [1980, 2280], [2600, 1800], [3050, 1900], [3500, 1980], [4150, 1820], [4720, 1680]], // town -> tower -> circle -> arch
  [[1500, 2650], [1380, 2050], [1180, 1500], [1100, 1240]],                  // town -> pinewood camp
  [[1100, 1240], [1500, 950], [1880, 760], [2450, 860], [3030, 960]],        // camp -> grove -> caves
  [[3030, 960], [3600, 820], [4200, 700], [4430, 660]],                      // caves -> shrine
  [[2600, 1800], [2620, 2400], [2620, 2880]],                                // tower -> south road
  [[3500, 1980], [3520, 1500]],                                              // circle -> lake shore
];

export const LANDMARKS = [
  { id: 'town',       name: 'Emberfall Town',   x: 1500, y: 2650, icon: '⌂', kind: 'town',
    blurb: 'Lanterns, a market square and the Vale post office.' },
  { id: 'harbor',     name: 'Harbor Docks',     x: 900,  y: 3380, icon: '⚓', kind: 'harbor',
    blurb: 'Fishing boats knock against the pier all day long.' },
  { id: 'lighthouse', name: 'Lighthouse Point', x: 430,  y: 3150, icon: '✦', kind: 'lighthouse',
    blurb: 'Its lamp has guided Vale sailors home for ninety years.' },
  { id: 'windmill',   name: 'Old Windmill',     x: 2350, y: 2900, icon: '✿', kind: 'windmill',
    blurb: 'The sails still turn whenever the south wind rises.' },
  { id: 'camp',       name: 'Pinewood Camp',    x: 1100, y: 1200, icon: '▲', kind: 'camp',
    blurb: 'Woodcutters, a fire pit and the smell of pine resin.' },
  { id: 'caves',      name: 'Crystal Caves',    x: 3050, y: 950,  icon: '◆', kind: 'caves',
    blurb: 'Amethyst clusters glow in the dark of the hill.' },
  { id: 'ruins',      name: 'Sunspire Ruins',   x: 4300, y: 2750, icon: '☀', kind: 'ruins',
    blurb: 'Broken columns of a temple the desert is slowly taking back.' },
  { id: 'shrine',     name: 'Frostpeak Shrine', x: 4450, y: 640,  icon: '❄', kind: 'shrine',
    blurb: 'Prayer flags snap in the cold wind above the snowline.' },
  { id: 'tower',      name: 'Skywatch Tower',   x: 2600, y: 1720, icon: '♜', kind: 'tower',
    blurb: 'From the top you can count every roof in the Vale.' },
  { id: 'grove',      name: 'Mushroom Grove',   x: 1880, y: 740,  icon: '🍄', kind: 'grove',
    blurb: 'Caps as wide as umbrellas, glowing faintly at dusk.' },
  { id: 'circle',     name: 'Stone Circle',     x: 3500, y: 1950, icon: '◎', kind: 'circle',
    blurb: 'Nine standing stones, older than any road in the Vale.' },
  { id: 'arch',       name: 'Dragonbone Arch',  x: 4740, y: 1640, icon: '🦴', kind: 'arch',
    blurb: 'Ribs of something enormous, bleached white by the sun.' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Quest givers stand at landmarks; wanderers stroll the town square.
export const NPCS = [
  { id: 'postmaster', name: 'Postmaster Wren', x: 1560, y: 2580, color: '#b8452e', hat: '#7a2d1d', home: 'town' },
  { id: 'shepherd',   name: 'Shepherd Bram',   x: 2070, y: 2610, color: '#5b7a3a', hat: '#3d5426', home: 'meadow' },
  { id: 'miner',      name: 'Miner Odette',    x: 2990, y: 1010, color: '#6a5acd', hat: '#463a8f', home: 'caves' },
  { id: 'racer',      name: 'Racer Kiko',      x: 1620, y: 2740, color: '#d7263d', hat: '#8f1626', home: 'town' },
  { id: 'healer',     name: 'Healer Sable',    x: 1820, y: 820,  color: '#2e8b74', hat: '#1d5c4c', home: 'grove' },
  { id: 'keeper',     name: 'Keeper Ansel',    x: 520,  y: 3090, color: '#31517d', hat: '#1f3656', home: 'lighthouse' },
  { id: 'fisher',     name: 'Fisher Marlo',    x: 3560, y: 1520, color: '#c77d2a', hat: '#8a5518', home: 'lake' },
  { id: 'scholar',    name: 'Scholar Ivo',     x: 3430, y: 2020, color: '#7d4a8f', hat: '#543261', home: 'circle' },
  { id: 'baker',      name: 'Baker June',      x: 1440, y: 2720, color: '#e0a458', hat: '#ffffff', wander: [1500, 2680, 190] },
  { id: 'kid',        name: 'Pip',             x: 1520, y: 2790, color: '#3a86c8', hat: '#d7263d', wander: [1500, 2700, 240] },
  { id: 'elder',      name: 'Elder Maud',      x: 1380, y: 2590, color: '#8a7a5c', hat: '#5c5040', wander: [1460, 2640, 150] },
  { id: 'sailor',     name: 'Sailor Tam',      x: 960,  y: 3330, color: '#2a6f8f', hat: '#f2e3c6', wander: [920, 3360, 130] },
];

export const VEHICLES = [
  { id: 'car-town',    kind: 'car',   name: 'Vale Runabout', x: 1875, y: 2745, angle: 0.4,  color: '#c0392b' },
  { id: 'truck-harbor',kind: 'truck', name: 'Harbor Hauler', x: 1010, y: 3310, angle: -0.5, color: '#2471a3' },
  { id: 'jeep-camp',   kind: 'jeep',  name: 'Pinewood Jeep', x: 1190, y: 1280, angle: 1.2,  color: '#4d7c0f' },
  { id: 'car-windmill',kind: 'car',   name: 'Miller’s Coupe',x: 2440, y: 2970, angle: 2.6,  color: '#d4a017' },
  { id: 'buggy-ruins', kind: 'buggy', name: 'Dune Buggy',    x: 4210, y: 2850, angle: -1.1, color: '#e67e22' },
  { id: 'car-shrine',  kind: 'car',   name: 'Frost Sedan',   x: 4330, y: 760,  angle: 0.9,  color: '#7fb3d5' },
];

// Step types: talk (reach an NPC and press E), goto (reach a point),
// gather (pick up `need` glowing spots), checkpoints (drive/walk through rings),
// fish (stand at the shore and press E on the bite), light (press E at braziers).
export const QUESTS = [
  { id: 'mail', title: 'The Morning Mail', giver: 'postmaster', reward: 60,
    intro: 'Three parcels, one valley, and my knee says no. Will you run the mail route?',
    steps: [
      { type: 'goto', label: 'Deliver a parcel to Harbor Docks', x: 900, y: 3380 },
      { type: 'goto', label: 'Deliver a parcel to Lighthouse Point', x: 430, y: 3150 },
      { type: 'talk', label: 'Report back to Postmaster Wren', npc: 'postmaster' },
    ],
    outro: 'Every parcel home before supper. The Vale runs on legs like yours.' },
  { id: 'sheep', title: 'Three Lost Sheep', giver: 'shepherd', reward: 50,
    intro: 'My three ewes wandered off at dawn. Follow the bells, would you?',
    steps: [
      { type: 'gather', label: 'Find the lost sheep (0/3)', need: 3, item: 'sheep',
        spots: [[2280, 2380], [2520, 2620], [2180, 2880]] },
      { type: 'talk', label: 'Tell Shepherd Bram the flock is safe', npc: 'shepherd' },
      { type: 'goto', label: 'Walk the sheep home to the Old Windmill pen', x: 2350, y: 2900 },
    ],
    outro: 'All three, and not a scratch on them. You have a shepherd’s patience.' },
  { id: 'crystals', title: 'Amethyst for the Fair', giver: 'miner', reward: 90,
    intro: 'The fair needs five good amethysts from the Crystal Caves. Mind the dark.',
    steps: [
      { type: 'gather', label: 'Collect amethyst crystals (0/5)', need: 5, item: 'crystal',
        spots: [[2980, 900], [3120, 880], [3050, 1010], [2940, 990], [3160, 990]] },
      { type: 'talk', label: 'Bring the crystals to Miner Odette', npc: 'miner' },
      { type: 'goto', label: 'Carry the crate to Emberfall Town market', x: 1500, y: 2650 },
    ],
    outro: 'Look at that colour! The fair stall will shine this year.' },
  { id: 'race', title: 'The Vale Circuit', giver: 'racer', reward: 110,
    intro: 'Four checkpoint rings, any car you like. Beat the valley, not the clock.',
    steps: [
      { type: 'checkpoints', label: 'Drive through the checkpoint rings (0/4)',
        spots: [[1980, 2780], [2600, 2400], [2600, 1800], [1980, 2280]] },
      { type: 'talk', label: 'Cross back to Racer Kiko in town', npc: 'racer' },
      { type: 'goto', label: 'Take a victory lap to Skywatch Tower', x: 2600, y: 1720 },
    ],
    outro: 'Clean lines, no fences harmed. The Circuit has a new name on it: yours.' },
  { id: 'herbs', title: 'Mooncap Medicine', giver: 'healer', reward: 70,
    intro: 'Mooncap mushrooms from the grove, please — four caps, picked gently.',
    steps: [
      { type: 'gather', label: 'Gather mooncap mushrooms (0/4)', need: 4, item: 'mushroom',
        spots: [[1790, 690], [1960, 700], [1880, 810], [2010, 800]] },
      { type: 'talk', label: 'Bring the mooncaps to Healer Sable', npc: 'healer' },
      { type: 'goto', label: 'Deliver the medicine to Pinewood Camp', x: 1100, y: 1200 },
    ],
    outro: 'Perfect caps. The camp will sleep without coughing tonight.' },
  { id: 'beacons', title: 'Light the Beacons', giver: 'keeper', reward: 100,
    intro: 'Fog is coming. Light the three shore beacons so the boats find home.',
    steps: [
      { type: 'light', label: 'Light the shore beacons (0/3)',
        spots: [[640, 3320], [1250, 3440], [1980, 3460]] },
      { type: 'talk', label: 'Tell Keeper Ansel the coast is lit', npc: 'keeper' },
      { type: 'goto', label: 'Climb to Skywatch Tower and watch the fog roll in', x: 2600, y: 1720 },
    ],
    outro: 'Three flames along the shore. Every boat home tonight, thanks to you.' },
  { id: 'fishing', title: 'Supper from the Lake', giver: 'fisher', reward: 55,
    intro: 'Catch me three lake trout and supper is on the house. Press E when one bites!',
    steps: [
      { type: 'fish', label: 'Catch lake trout at the shore (0/3)', need: 3, x: 3560, y: 1540 },
      { type: 'talk', label: 'Bring the trout to Fisher Marlo', npc: 'fisher' },
      { type: 'goto', label: 'Take the catch to Harbor Docks', x: 900, y: 3380 },
    ],
    outro: 'Three fat trout! Sit, eat, the lake provides for those who wait.' },
  { id: 'relic', title: 'The Sun Relic', giver: 'scholar', reward: 130,
    intro: 'The stones point east. Follow the old signs: circle, arch, ruins, shrine.',
    steps: [
      { type: 'goto', label: 'Stand in the Stone Circle at the centre stone', x: 3500, y: 1950 },
      { type: 'goto', label: 'Pass beneath the Dragonbone Arch', x: 4740, y: 1640 },
      { type: 'goto', label: 'Reach the Sunspire Ruins altar', x: 4300, y: 2750 },
    ],
    outro: 'The relic hums in your hands. Some roads only open for the curious.' },
];

// Free-roam collectibles scattered along roads and viewpoints.
export const COINS = [
  [1700, 2520], [1980, 2780], [1280, 2980], [640, 3300], [2350, 2780], [3050, 2960],
  [3750, 2880], [1980, 2280], [3050, 1900], [4150, 1820], [1380, 2050], [1500, 950],
  [2450, 860], [3600, 820], [2620, 2400], [3520, 1500], [900, 3200], [4300, 2600],
  [4450, 800], [1880, 900], [1100, 1400], [2600, 1600], [3500, 2100], [4740, 1800],
];
export const SHARDS = [
  [430, 3000], [2600, 1720], [4450, 640], [3050, 820], [4740, 1500], [1880, 620],
  [900, 3520], [4300, 2620], [1100, 1050], [3500, 1820], [2350, 2760], [1500, 2450],
];
