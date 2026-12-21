# Rendering the simulated films

The movies are generated from the fictional Winter Invitational in src/demo-game.js. They never connect to the cameras or official database. The local dashboard streams a small H.264 copy under assets. The standalone HTML embeds it for offline use.

The colored sector comes from the simulated detector output. For illustration, the renderer seats the ball against the tube at the closest observed frame. The animation does not measure a precise collision point or time. The winning three uses a gravity arc fitted to the synthetic release and rim crossing, including a gap near the apex. Net deformation and sounds are illustrative.

## Rebuild

Run from the repository root with Node, Playwright, Chromium, Three.js 0.180.0, FFmpeg, Python, NumPy and SciPy. These dependencies are for editing the films on a workstation. The Pi only serves the video.

Set CHROME_BIN if Chromium is installed outside Playwright's default location. Set FFMPEG to the executable path if needed. Run render.cjs without the output argument to render preview stills.

```powershell
$env:FILM='replay'
node tests/film/render.cjs ../rim-cut.mp4
$env:FILM='winner'
node tests/film/render.cjs ../win-cut.mp4
python tests/film/sound.py
ffmpeg -loglevel error -y -i ../rim-cut.mp4 -i ../rim.wav -c:v copy -c:a aac -b:a 160k -movflags +faststart ../Fieldhouse-Rim-Replay.mp4
ffmpeg -loglevel error -y -i ../win-cut.mp4 -i ../win.wav -c:v copy -c:a aac -b:a 160k -movflags +faststart ../Fieldhouse-Game-Winner.mp4
ffmpeg -loglevel error -y -i ../Fieldhouse-Rim-Replay.mp4 -i ../Fieldhouse-Game-Winner.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[base][a];[base]scale=1280:720[v]" -map "[v]" -map "[a]" -threads 5 -c:v libx264 -crf 22 -preset fast -g 60 -c:a aac -b:a 128k -movflags +faststart assets/shot-replay.mp4

node tests/package-demo.mjs
node tests/demo-ui.cjs
node tests/render-demo.cjs
```

The reel runs for 39 seconds. Each of the four misses runs for six seconds, followed by the winning three. Keep these chapter offsets aligned with assets/demo.html and src/demo.js.
