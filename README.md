# twin-atlas-spot-the-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/wsaddede/twin-atlas-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/wsaddede/twin-atlas-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Atlas** — **14 hand-coded worlds · 42 editions · 360 targets**.
Fourteen procedural canvas scenes (Harbor Sunrise, Bakery Window, Forest
Camp, Night Market, Snowy Village, Desert Caravan, Coral Reef, Rooftop
Garden, Library Nook, Train Station, Farm Morning, Space Observatory,
Aquarium Hall, Festival Parade), each playable in three editions:
**☀ Daylight** (classic clean-vs-flipped), **◐ Twilight** (dusk wash, half
the changes hidden in each picture) and **☾ Midnight** (both pictures
mirrored under a starfield, split flips, tighter par) — 42 levels,
360 targets, 126 stars to chase.

Every scene is drawn by code twice — the Original and its Twin — with a
seeded detail layer (grass, stars, bricks, bubbles, confetti) that matches
blade for blade except where a difference flips: objects vanish, change
colour, flip direction, shrink, or quietly leave the scene. Nothing is a
sticker pasted on top; both pictures stay coherent drawings.

## How it plays

- Click a difference on **either** picture; it rings on both, with a burst
  of particles and a floating score. Hover either picture and the **twin
  loupe** parks a synchronized 2.2× magnifier on both twins at once
  (toggle with Z) for pixel-for-pixel comparison.
- **Combo chain:** finds within about 9 seconds (a little more on later scenes) of each other climb a ×1–×5
  multiplier (200 points a find, before the multiplier), with a draining
  combo bar in the HUD. Wrong clicks cost 75 points and break the chain;
  re-clicking a ringed difference is a gentle no-op.
- **Hints:** 3 per level, −150 points each, pulsing a ring around one
  remaining difference.
- **Campaign:** clear a scene to unlock the next page of that edition's
  atlas. Earn up to 3 stars per edition (finish / tidy /
  clean-and-inside-par), chase best scores, and read the spotted-difference
  recap after every clear. Progress, stars, best scores and mute persist
  on the device.
- **📅 Daily Puzzle:** one seeded world+edition per calendar day, with a
  streak counter. **⚡ 90s Blitz:** a draining clock that hops between
  worlds — every find buys +4s, every miss burns −5s.
- **Level select** fits the whole atlas on one screen: edition tabs
  (Daylight / Twilight / Midnight), live painted thumbnails tinted per
  edition, stars, par times, best scores, plus Daily and Blitz cards.
- Pause, restart, synthesized WebAudio cues (combo finds climb a pentatonic
  ladder), full keyboard play (arrows + Enter reticle, H/Z/P/R/L/M), zero
  network requests, no build step, no external assets.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=wsaddede&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
