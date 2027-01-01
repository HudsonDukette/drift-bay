# Drift Bay

A small zero-gravity cargo docking game for the browser. Pilot a cargo pod across an orbital bay, line up with the dock ring, and arrive under the speed limit without touching walls, girders, tanks, or floating crates.

- Daily build: 2027-01-01
- Version: 1.1.1
- 25 short bays plus an endless mode
- Plain HTML5 canvas and JavaScript. No build step, no bundler, no external libraries, no CDN, no image files, and no audio files.
- All art is drawn in code. All sound is synthesized with WebAudio.
- Palette: deep navy, cyan, pale teal, white, warm grey hull. No yellow.

## Run

1. Open `index.html` in a current desktop browser (Chrome, Edge, Firefox, or Safari). It runs directly from `file://`; no server and no install are needed.
2. Alternatively, download `dist/drift-bay.zip`, unzip it, and open `index.html`.

The zip contains only the playable files: `index.html`, `style.css`, `levels.js`, `core.js`, `sound.js`, `paint.js`, `world.js`, `hud.js`, `screens.js`, and `game.js`.

The canvas uses a 1280 x 720 backing store and scales to fit the window at 16:9. Progress is stored in `localStorage` under `driftbay.v1`: best time and stars per bay, unlocked bays, mute state, and endless best score.

## Controls

| Action | Mouse | Touch | Keyboard |
| --- | --- | --- | --- |
| Thrust | Press and hold in the bay. Thrust points toward the pointer; drag to steer. | Press and hold anywhere in the bay. Thrust points toward your finger; slide to steer. | Arrow keys or W A S D |
| Brake | Hold the on-screen `BRAKE` button | Hold the on-screen `BRAKE` button | Space |
| Pause | Pause button, top right | Pause button, top right | P or Esc |
| Mute | Speaker button, top right | Speaker button, top right | M |
| Restart current bay | Pause panel or crash panel | Pause panel or crash panel | R |
| Menus | Click buttons and level tiles | Tap buttons and level tiles | Enter = start or continue; L = level select; E = endless when unlocked; Esc = back or resume |

- If you switch tabs or another window takes focus, the run pauses by itself. Resume from the pause panel when you come back.
- The game is fully playable with a mouse alone and fully playable with touch alone.
- Thrust is applied in the direction of the pointer. Release to stop thrusting and drift.
- The brake damps speed while held and drains brake charge. Charge recovers after a short delay when the brake is released.
- Maximum speed is 102 px/s. Each dock has its own lower arrival limit.

## Rules

- **Dock:** latch by getting the pod centre inside the inner latch radius of the dock ring while the speed is at or below the bay's limit. Arriving too fast does not latch.
- **Hull:** the pod has 3 hull pips. Each new impact with a wall, girder, tank, or crate costs one pip, followed by a short invulnerability window. At 0 pips the pod is lost and the run ends.
- **Cargo:** cargo mass is added to the pod's dry mass. Heavier cargo reduces thrust and braking force, so the pod drifts longer and needs earlier braking. The HUD shows cargo mass, rack count, and the drift multiplier.
- **Racks:** five bays carry two crates on a rigid, tether-free rack.
- **Stars:**
  - 3 stars: dock at or under the three-star time with full hull.
  - 2 stars: dock at or under the two-star time with at least 2 hull pips.
  - 1 star: any other successful dock.
- **Saving:** a docked run saves the best time (the fastest) and the best star count for that bay, then unlocks the next bay.
- **Endless:** unlocked after clearing bay 25. Each run uses generated bays with random dock and start corners, cargo, brake charge, and 3 to 6 obstacles. Each dock scores one point, repairs one hull pip (up to 3), and loads a new bay. A hull breach ends the run; the best score is saved.

## Level list

Par times are shown as three-star time / two-star time in seconds.

| # | Bay | Cargo | Brake | Par | Layout |
| --- | --- | --- | --- | --- | --- |
| 1 | FIRST DRIFT | 10 t | 100 | 20 / 30 | Open bay; one floating crate and one tank. |
| 2 | OFF AXIS | 12 t | 100 | 20 / 30 | Central girder and two crates offset from the direct line. |
| 3 | CROSSING | 12 t | 100 | 20 / 31 | Two girders and two crates across a diagonal route. |
| 4 | TWO CRATES | 9 t + 9 t | 100 | 22 / 32 | First twin-crate rack. Two tanks and three crates on a long diagonal run. |
| 5 | HOOK TURN | 12 t | 100 | 24 / 35 | One girder, one crate, one tank; dock at the top right. |
| 6 | SLUICE | 12 t | 95 | 30 / 42 | Two girders, one crate, one tank; brake charge starts to tighten. |
| 7 | RAILS | 12 t | 95 | 23 / 34 | Two girders and two crates; low lane first, then climb. |
| 8 | CHICANE | 12 t | 95 | 25 / 37 | Three girders and three crates alternate floor and ceiling. |
| 9 | SPLIT BERTH | 14 t | 90 | 20 / 30 | Central island with crates around both routes. |
| 10 | LOW CEILING | 14 t | 85 | 24 / 35 | Low clearance under a girder, plus a tank. |
| 11 | SLIDING GATE | 12 t | 95 | 34 / 46 | One gate slides vertically in the center wall gap. |
| 12 | PENDULUM | 12 t | 92 | 32 / 45 | Two sliding gates in opposite phase. |
| 13 | COUNTERWEIGHT | 22 t | 85 | 20 / 30 | Heavy single crate; two counter-sliding girders around a central tank. |
| 14 | TANDEM | 8 t + 8 t | 90 | 40 / 52 | Twin rack through two timed gates and six girders. |
| 15 | THREAD | 10 t | 80 | 25 / 36 | Narrow static gaps between six girders and a tank. |
| 16 | CROSS TRAFFIC | 12 t | 90 | 30 / 42 | Two moving gates with a tank and crates. |
| 17 | METRONOME | 12 t | 88 | 23 / 34 | Two sliding gates; dock at the lower right. |
| 18 | TWIN GATE | 9 t + 9 t | 82 | 40 / 52 | Twin rack; two timed gates and six girders. |
| 19 | TURNSTILE | 10 t | 80 | 20 / 30 | Rotating bay: three crates and three girders orbit a center dock. |
| 20 | RING ROAD | 14 t | 80 | 31 / 44 | Four crates form a ring around a central tank. |
| 21 | DRY TANK | 14 t | 50 | 26 / 38 | Low brake charge; girders, crates, and a tank. |
| 22 | NEEDLE | 12 t | 90 | 23 / 34 | Tight static slalom with two girders and two crates. |
| 23 | SHIFT CHANGE | 8 t + 8 t | 80 | 40 / 52 | Twin rack; two gates with different periods. |
| 24 | BRAKE YARD | 18 t | 58 | 37 / 50 | Heavy crate, low brake charge, and two timed gates. |
| 25 | LAST BERTH | 11 t + 11 t | 68 | 45 / 60 | Twin rack, two timed gates, and a sliding center girder. Lowest arrival limit (48 px/s). |

## Testing and tools

The tools are development-only and are not required to play. They use Node and Playwright.

```sh
npm install
npx playwright install chromium
npm test
npm run check:levels
npm run capture
npm run package
```

- `npm test` runs `tools/test.mjs` in headless Chromium from `file://`. It prints one PASS or FAIL line per check and a pass count. It covers static asset and palette checks, level JSON and schema, all 25 levels loading and drawing, the dock latch rule, fast arrivals, hull pips, stars, brake charge, fixed timesteps, mouse-only, touch-only and keyboard input, responsive fit, level select, best-time saving, reload persistence, mute persistence, the endless unlock, endless scoring and the endless crash.
- `npm run check:levels` runs `tools/autopilot.mjs`, a deterministic controller that flies every bay with the real physics and reports time, stars, hits, and solvability. Last result: 25 of 25 solvable.
- `npm run capture` runs `tools/capture.mjs` and regenerates `cover.png` (630 x 500) and the five 1280 x 720 screenshots in `screenshots/`.
- `npm run package` runs `tools/package.py` and rebuilds `dist/drift-bay.zip` from the ten playable files only.

The test suite runs the real loop and input handlers, but it does not measure display refresh rate on physical hardware, listen to audio output, or replace a play test with a real mouse, touch screen, and speakers.

## Repository contents

| Path | Purpose |
| --- | --- |
| `index.html`, `style.css`, `levels.js`, `core.js`, `sound.js`, `paint.js`, `world.js`, `hud.js`, `screens.js`, `game.js` | Playable game |
| `dist/drift-bay.zip` | Zip of the playable files only |
| `cover.png` | 630 x 500 cover image |
| `screenshots/` | Five 1280 x 720 gameplay screenshots |
| `PAGE.md` | itch page summary, description, and tags |
| `tools/` | Headless tests, solvability check, cover, screenshot capture, and zip packaging |
| `.github/workflows/build-assets.yml` | Rebuilds the cover, screenshots, and zip in the repository from the same scripts |
| `package.json`, `package-lock.json` | Development tools only |
