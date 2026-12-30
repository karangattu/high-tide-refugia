# Rail Refuge: High Tide Rising

<p align="center">
  <img src="public/assets/poster.jpg" alt="Rail Refuge: High Tide Rising" width="420" />
</p>

A conservation game about protecting endangered Ridgway's Rails during king tides. Plant vegetation to create hiding spots and guide rails to safety before the tide rises.

## Getting Started

```bash
npm install
npm run dev
```

## Download

[Download the latest APK](https://github.com/karangattu/high-tide-refugia/releases/latest/download/rail-refuge.apk) — no GitHub account required.

## License

MIT

## Playing

- Rails come out of the water at different heights and wander. When they see a plant ahead they run to it, so where you plant steers them past the hunters. On touch screens you can also drag to aim above your finger, and drag outside the marsh to cancel.
- The HUD shows seeds, rails saved, lives left (the game ends after 5 lost rails) and how far the tide has risen. Pause/Resume and reduced-motion controls work on touch screens.
- A game is three quick waves and lasts about a minute. A cat hunts first, then a fox joins it, then a harrier.
- Spotlights show what each hunter can see: yellow while searching, red while attacking. No light means it is resting. Plants hide rails even inside the light. The game explains each kind of loss the first time it happens.
- The tide rises throughout the game, running up low creeks first. Flooded plants stop hiding rails. The final king tide surges further inland.
- The game is played in landscape. Phones and tablets held upright are asked to turn, and the game pauses until they do.
- A green line marks a continuous corridor of cover to the refuge.
- Smart Cover awards 25 points per 40 pixels travelled under shelter, capped at 150 per saved rail. Using a connected corridor adds 75 points; using replacement habitat inland of flooded plants adds 25. Total planting count does not reduce these bonuses.

## Verification

Run `npm test` and `npm run build`. With the dev server running on port 3000 and Python Playwright/Chromium installed, `python3 tests/browser_gameplay.py` checks touch gestures, pause/resume, placement feedback, corridor eligibility, and wave transitions.
