# Gamecast replays

Open Gamecast from a staff or otherwise authorized game view. Tap any shot on the court or in the play log. Tracked shots play in 3D. Shots without a track show their recorded spot and say so.

- **Freeze at rim** stops on the contact estimate, seen from above. The white mark on the timeline is that moment. The striped part is time when the ball was out of view.
- **Auto** cuts from the side to the rim, then overhead. **Side**, **Rim** and **Top** hold one angle. Drag or pinch the picture to look around.
- **Play all** runs the selected reel. Reels group tracked shots by result, rim contact, value or player.
- **Save video** records one shot or the whole reel, landscape or vertical, on this device. The file has no sound. It can include player names, so keep it within the authorized audience.
- Keys: Space plays, F freezes at the rim, 1 to 4 change the angle, N and P change shots, the arrow keys step.

The Pi stores paired ball coordinates and optional detector evidence in the scorebook. The viewer renders them on demand using WebGL 2. No game footage, audio, face images or rendered movies are stored by this feature. The gym, net motion and ball rotation are illustrative. In free flight the renderer fits a short curve through neighboring observations to steady depth jitter. It leaves samples near the hoop and after contact as recorded, never fits across a gap, and hides the ball during gaps over 85 ms. A contact estimate needs a detected deflection. The lit part of the rim covers a whole side because the sector is approximate, viewed facing the basket. Validation on an installed unit is still required.

## Reproduce the synthetic demo

From the repository root, use Node with node:sqlite, the vision Python environment, Playwright, Chromium and FFmpeg. Set PYTHON, CHROME_BIN and FFMPEG to the executable paths as needed. The public demo has fictional players and synthetic observations. No access to a production game is required.

```powershell
node tests/showcase.mjs src/demo-game.js
node tests/package-demo.mjs
node tests/demo-ui.cjs
node tests/practice-ui.cjs
$env:REEL='Rim contact'
$env:VERTICAL='0'
node tests/film/render.cjs ../Fieldhouse-Review/rim-contact-landscape.mp4
```

Omit the output path for preview frames. Other groups include Made baskets, Three-pointers, Free throws or a player's name. Set VERTICAL to 1 for portrait output. These silent films use the same renderer, title cards and graphics as Save video.

The public sample game carries its own synthetic tracks. `node tests/demo-tracks.mjs` regenerates them from the sample's shot locations.

To seed a loopback-only practice game, set PRACTICE_REELS=1, run node tests/practice.mjs and visit /gamecast on the displayed host. This process uses its own in-memory database and an automatic practice login. Keep it on loopback.

The committed browser bundle is built from three@0.180.0 with esbuild. Retain assets/three-LICENSE.txt. To rebuild with these packages installed locally, run `esbuild tests/film/vendor.mjs --bundle --format=esm --minify --outfile=src/three.js`.
