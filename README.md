# aurelia-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/shangguanniaoer/aurelia-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/shangguanniaoer/aurelia-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Aurelia Vale** — an open world game with **12 landmarks, 8 quest lines and 6 drivable vehicles**
in one living valley: meadow, pinewood, desert, snowfields, a lake, a river and a southern sea.

Walk or drive anywhere. Accept quests from the valley folk (mail runs, lost sheep, crystal
gathering, a checkpoint circuit, mooncap medicine, shore beacons, lake fishing and a relic hunt),
follow the gold route on the minimap or the full world map, discover all 12 landmarks, collect
coins and star shards, and watch day turn to night while rain rolls over the pines.

Controls: **WASD / arrows** move · **Shift** sprint · **E** talk / enter car · **M** world map ·
**Q** track next quest · **Space** handbrake · **H** horn.

The source is split by job: `game/js/world-data.js` (the valley as data), `terrain.js` (ground
painting and scenery scatter), `entities.js` (player, vehicles, folk), `quests.js` (the quest
engine), `render.js` (drawing the world), `hud.js` (minimap, world map, tracker), `weather.js`
(day/night and rain), `audio.js` (synthesised sound) and `main.js` (loop and input).

## Run it

```sh
node serve.ts
# then open http://localhost:8931
```

Or open `game/index.html` in any desktop browser — it needs no network and no build step.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
