# twin-atlas-spot-the-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/wsaddede/twin-atlas-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/wsaddede/twin-atlas-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Atlas** — a spot-the-difference campaign of **14 hand-coded canvas
scenes** (Harbor Sunrise, Bakery Window, Forest Camp, Night Market, Snowy
Village, Desert Caravan, Coral Reef, Rooftop Garden, Library Nook, Train
Station, Farm Morning, Space Observatory, Aquarium Hall, Festival Parade)
hiding **120 differences** in total, from 6 in the opener to 12 in the
dragon-parade finale.

Every scene is drawn by code twice — the Original and its Twin — with a
seeded detail layer (grass, stars, bricks, bubbles, confetti) that matches
blade for blade except where a difference flips: objects vanish, change
colour, flip direction, shrink, or quietly leave the scene. Nothing is a
sticker pasted on top; both pictures stay coherent drawings.

## How it plays

- Click a difference on **either** picture; it rings on both, with a burst
  of particles and a floating score.
- **Combo chain:** finds within about 9 seconds (a little more on later scenes) of each other climb a ×1–×5
  multiplier (200 points a find, before the multiplier), with a draining
  combo bar in the HUD. Wrong clicks cost 75 points and break the chain;
  re-clicking a ringed difference is a gentle no-op.
- **Hints:** 3 per level, −150 points each, pulsing a ring around one
  remaining difference.
- **Campaign:** clear a scene to unlock the next page of the atlas. Earn up
  to 3 stars per scene (finish / tidy / clean-and-inside-par), chase best
  scores, and finish with a campaign-complete summary. Progress, stars,
  best scores and mute all persist on the device.
- **Level select** shows a live painted thumbnail of every scene with its
  stars, par time and your best score; locked pages stay locked.
- Pause, restart, synthesized WebAudio cues (combo finds climb a pentatonic
  ladder), full keyboard play (arrows + Enter reticle, H/P/R/L/M), zero
  network requests, no build step, no external assets.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref={owner}&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
