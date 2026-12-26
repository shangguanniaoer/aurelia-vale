# aurelia-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/shangguanniaoer/aurelia-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/shangguanniaoer/aurelia-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Aurelia Vale** — an open world game with **20 landmarks, 12 quest lines, 10 drivable vehicles,
12 photo spots and 3 timed race courses** in one living valley: meadow, pinewood, desert,
snowfields, a lake, a river, a southern sea — and, east of the old roads, Ember Volcano,
Redrock Canyon and Grand Port Azure.

Walk or drive anywhere. Accept quests from the valley folk (mail runs, lost sheep, crystal
gathering, checkpoint circuits, mooncap medicine, shore beacons, lake fishing, a relic hunt,
obsidian gathering on the volcano, postcard photography, the Canyon Grand Prix and the harbor
ledger), snap all 12 photo spots with **F**, beat par on 3 timed races, follow the gold route on
the minimap or the full world map, discover all 20 landmarks, collect 40 coins and 20 star
shards, and watch day turn to night while rain rolls over the pines.

Controls: **WASD / arrows** move · **Shift** sprint · **E** talk / enter car / start race ·
**F** snap photo · **M** world map · **Q** track next quest · **Space** handbrake · **H** horn.

The source is split by job: `game/js/world-data.js` (the valley as data), `terrain.js` (ground
painting and scenery scatter), `entities.js` (player, vehicles, folk), `quests.js` (the quest
engine), `render.js` (drawing the world), `hud.js` (minimap, world map, tracker), `weather.js`
(day/night and rain), `activities.js` (photo spots and timed races), `audio.js` (synthesised
sound) and `main.js` (loop and input).

## Run it

```sh
node serve.ts
# then open http://localhost:8931
```

Or open `game/index.html` in any desktop browser — it needs no network and no build step.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
