[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/prellxz-gm/garden-lastgreenhouse-01/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/prellxz-gm/garden-lastgreenhouse-01/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# The Last Greenhouse

A seed-vault gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

After the long winter, one greenhouse still stands, and it holds the last seeds
on earth. Outside the glass it snows; inside, warm light and a keeper with a
watering can. Restore the greenhouse bed by bed, fill the seed library, and
keep the harvests coming until the glass is whole again.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no libraries, no build step — plain HTML5 canvas 2D and
vanilla JS, with WebAudio sounds synthesized in code.

- **Plant** — pick a seed from the Seed Library (keys `1–7`) and click an empty plot.
- **Water** — `Space` for the can, then click a plot. Watered crops grow overnight.
- **Harvest** — click a ripe crop (or `H`, then click). Harvests go to the basket; `S` sells them.
- **End day** — `N` or the End Day button. Crops grow, the calendar turns, new weather rolls in.
- **Fertiliser** — `F`, then click a growing crop for an instant stage jump. Brew it from compost.

## The depth

- **Seven crops on different schedules** (2–6 days), each with a season that rewards it.
- **Cross-pollination** — harvest a ripe crop beside a ripe partner and a hybrid
  seed may sprout: Ember Pepper + Moon Melon = Dawnfruit, Frostberry + Sunroot = Glowberry.
- **Seasons and festivals** — ten days to a season; every season ends in a Harvest
  Festival where the season's crop pays double.
- **Weather** — sunny spells surge growth, blizzards dim the glass and slow it.
- **Glass repair** — spend coins to repair the roof; more light means faster growth.
- **Progression** — restore the broken third bed to unlock Star Squash, and watch
  bare soil turn into lush rows.
- **The sparrow** — it visits watered Frostberry and hints which crop the season rewards.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and DOM panels (seed library, basket, shop, calendar) |
| `game/style.css` | Warm seed-vault styling for the panels |
| `game/src/main.js` | Input, the day loop, the shop, screenshot scenes |
| `game/src/state.js` | The single source of truth for a run |
| `game/src/crops.js` | Crop definitions, growth stages, daily growth |
| `game/src/hybrids.js` | Cross-pollination recipes and rolls |
| `game/src/seasons.js` | Calendar, weather, festivals, sparrow hints |
| `game/src/render.js` | Every pixel: glass, snow, beds, crops, keeper, sparrow |
| `game/src/audio.js` | Synthesized WebAudio sounds (no audio files) |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, copied byte-for-byte |

Screenshots in `screenshots/` are real renders of the game in a headless browser:
the cover (full greenhouse, multi-stage crops, keeper mid-water), the hybrid
moment, the Harvest Festival, and a restored bed beside a bare one.
