# The Backward Clocktower — 逆时钟楼

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/bigmaster959-new/backward-clocktower/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/bigmaster959-new/backward-clocktower/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

An original point-and-click escape room in a rain-lashed clocktower where
midnight is running backwards. You are the keeper's apprentice: climb three
floors, solve three chained locks, gather the three hour-hand shards, and
open the star gate before time runs out — backwards.

## The three locks

1. **The Gear Loft** — find a wrench and an oil can, free the rusted hub,
   then turn four brass gears in the order the backward wall clock ticks:
   III – I – IV – II. A shard and a copper key fall from the housing.
2. **The Bell Chamber** — read the torn sheet music and strike five tuning
   forks (Mi – Do – La – Re – Mi; colour and pitch both carry the clue, so
   no ear is required). The great bell wakes and shakes loose a second
   shard and a star chart.
3. **The Observatory** — the chart names three stars in climbing order;
   set the constellation dials, fit the three shards into the star gate
   clock, and turn the hour hand to midnight.

Every clue lives inside the room — the wall clock, the sheet music, the
star chart. Wrong moves only reset that lock, hints come in three grades
(direction → detail → answer) and cost grade, never progress, and the
timer rates your escape S/A/B/C instead of failing you.

## Play

Static files, no build step, no network: serve this folder and open
`game/index.html`, or locally:

```
node serve.ts
# then open http://localhost:8080
```

Mouse or touch to explore and collect; `H` for a hint, `M` for sound,
arrow keys to move between unlocked floors, `1`–`5` to strike the forks.
All art is drawn in code (Canvas 2D: turning gears, rain-streaked glass,
candlelight, lightning) and all sound is synthesised with WebAudio —
gears, forks, the great bell, thunder and rain. Works at phone width.

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — game state, hotspots, HUD, inventory, input
- `game/src/scenes.js` — the three hand-drawn rooms, title and dawn
- `game/src/puzzles.js` — lock orders, hints, items, grading
- `game/src/audio.js` — WebAudio synthesis
- `main.ts` — hands `game/` and `screenshots/` in with a dossier

MIT licensed. Built for the make.fun escape room bounty.
