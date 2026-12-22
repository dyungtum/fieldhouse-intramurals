# Gamecast replays

Open Gamecast from a staff or otherwise authorized game view. Choose a shot in the play list or on the chart. Use At rim for an overhead freeze. Watch reels groups tracked shots by result, contact, value or player. Save clip records the reconstruction locally when the browser supports canvas capture and MediaRecorder. Exports can include player names. Keep them within the authorized audience.

The Pi stores paired ball coordinates and optional detector evidence in the scorebook. The viewer renders them on demand using WebGL 2. No game footage, audio, face images or rendered movies are stored by this feature. The court, net motion and ball rotation are illustrative. The renderer filters depth jitter away from the hoop, interpolates adjacent observations and hides the ball during gaps over 85 ms. A contact estimate needs a detected deflection. The highlighted rim segment is approximate, viewed facing the basket. A manual entry without a track only has details. Validation on an installed unit is still required.

## Reproduce the synthetic demo

From the repository root, use Node with node:sqlite, the vision Python environment, Playwright, Chromium and FFmpeg. Set PYTHON, CHROME_BIN and FFMPEG to the executable paths as needed. The public demo has fictional players and synthetic observations. No access to a production game is required.

```powershell
node tests/showcase.mjs src/demo-game.js
node tests/package-demo.mjs
node tests/demo-ui.cjs
node tests/practice-ui.cjs
$env:REEL='Rim contact'
$env:ANGLE='cut'
$env:VERTICAL='0'
node tests/film/render.cjs ../Fieldhouse-Rim-Breakdown.mp4
```

Omit the output path for preview frames. Other groups include Made baskets, Three-pointers, Free throws or a player's name. Set ANGLE to auto, side, rim or top and VERTICAL to 1 for portrait output. These silent films use the same renderer as Gamecast.

To seed a loopback-only practice game, set PRACTICE_REELS=1, run node tests/practice.mjs and visit /gamecast on the displayed host. This process uses its own in-memory database and an automatic practice login. Keep it on loopback.

The committed browser bundle is built from three@0.180.0 with esbuild. Retain assets/three-LICENSE.txt. To rebuild with these packages installed locally, run `esbuild tests/film/vendor.mjs --bundle --format=esm --minify --outfile=src/three.js`.
