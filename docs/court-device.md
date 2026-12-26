# Fieldhouse court camera

One local Raspberry Pi hosts Fieldhouse, the staff interface, two OV5647 streams and one scorebook. A separate static preview or another Fieldhouse installation does not share this database. Use the local website for the tournament.

## First-time setup

A unit set up **At home** opens on Quick play and says “Can play” and “Can manage” instead of Scorekeeper and Organizer. The roles, the protection and the calibration are the same.

### At home: one tap

1. Mount the unit on the backboard near the middle, plug it in and wait about a minute. If it is not on a network yet, put it on the [home Wi-Fi](#home-wi-fi) first.
2. On a phone on the same Wi-Fi, open [basketball.local:8443](https://basketball.local:8443/). The browser warns about the certificate the first time, because the unit makes its own.
3. Tap **Add my hoop**. There is no code, name or password to enter. The unit then finds the rim and the lines by itself, in about half a minute, and shows the picture with everything it found drawn on it.
4. Tap **Shoot free throws**, **1 on 1 or 2 on 2** or **Tournament**. Counting starts right away.

One tap works only for a unit nobody owns, on its own local network, in the first 24 hours after it starts. Until then anyone on that network could add it, so do not leave a new unit on a shared network. Unplugging the unit opens those 24 hours again. Once someone has added it, other phones join through **Add a phone or tablet**. The first phone has no password. Add one under **Devices → Add a password sign-in**, so losing the phone does not mean losing the hoop. If the phone's sign-in ends before any scheduled game was added, the unit can be added again.

### At a gym or league

A new unit does not need a monitor, a password from the installer or a mount. It can sit on a table. On its first page choose **It’s for a gym or league**.

1. Plug it in and wait about a minute. If it is not on a network yet, put it on the [home Wi-Fi](#home-wi-fi) first. On a phone on the same network, open [basketball.local:8443](https://basketball.local:8443/). The browser warns about the certificate the first time, because the unit makes its own.
2. Tap **Get started** and turn the phone’s screen toward either camera, about 5 inches away. The page shows a random QR code, and the unit has to see it with its own cameras. The phone chimes when it has. That proves you are standing next to it.
3. Choose **At home** or **Gym or league** and name the hoop, then create its login. **Suggest one** makes a password of four words. The page then checks both cameras.
4. Open **Devices → Add device** and scan the code with the phone or tablet at the scorer’s table. Choose **Scorekeeper** or **Organizer** first. There is no password to type.

If the cameras cannot read the phone, make a setup link over SSH instead. On Windows, run `./device/claim.ps1`, which opens the link in the browser. On the unit, run `bash ~/.local/share/fieldhouse/current/device/claim.sh`. The link works once, for 30 minutes. It is also the way back in when every organizer has lost access.

**Devices** lists what the unit still needs, every paired device with its role and when it was last active, and every password login. **Remove** signs a device out immediately. Scores it entered stay in the scorebook under its name.

### Home Wi-Fi

A unit without a network looks for a Wi-Fi code with its cameras. It needs no hotspot, app or cable.

1. On the public site, open **Quick play → Let the cameras count → Set up a new unit**. On a computer it offers a code that opens the same guide on a phone.
2. Plug the unit in and tap **I just plugged it in**. A cold unit needs about 75 seconds before it looks for a code, so the guide counts that down while you type.
3. Enter the network name and password. The phone draws them as a QR code. They are not sent or saved. Capitals, spaces, hyphens and curly quotes in the name don’t have to match when only one network in range fits.
4. Turn the screen toward either camera, about 5 inches away, until the phone chimes. The chime is a 15 second timer. It does not mean the unit read the code.
5. Give it half a minute to join, then tap **Open my unit**. The guide shows the words your browser uses on its certificate warning. The code also proved that this phone is next to the unit, so it goes straight to naming the hoop. Any other phone has to show the unit its own code.

- A Wi-Fi code shared from a phone’s settings works too. That unit then asks for a setup code as usual.
- The unit cannot show an error. If the page does not open, go back to the guide’s tab. It asks whether the unit opened and leads to the likely fixes, the password first. The same code is tried once every 15 seconds.
- A network cable always works and needs no code. WPA2, WPA3 and open networks work. Networks with a sign-in page or a personal username, such as many campus and hotel networks, do not.
- The cameras look for a code only while the unit has no network at all: from 30 seconds after it starts, or after two minutes when it loses a network it had. After a new router or a move, show it the new Wi-Fi the same way. Someone standing next to an offline unit could put it on another network. That gives them no login.
- Frames are read in memory. The password goes to NetworkManager over D-Bus and is never logged or put on a command line. A network that refuses the password is forgotten, and earlier networks stay saved.
- The camera service needs permission to change the network. Give it once per unit, from the installed release: `sudo bash ~/.local/share/fieldhouse/current/device/wifi.sh`. Without it, everything else works and the unit ignores Wi-Fi codes.

How pairing is protected:

- The camera method works only while the unit has no organizer and no scorebook data, and only for the browser that displayed the code. Frames are read in memory and never stored or sent to that browser. Once the unit has an organizer it turns off.
- Pairing codes work once, last 10 minutes and are stored as hashes. Only an organizer can make one, and the code decides the role. Each address gets 10 tries a minute.
- A paired device has no password. It stays signed in while it is used at least once a month. Signing out unpairs it.
- The last organizer with a password cannot be removed.

The QR reading range comes from simulated pictures of a phone through the nominal lens. Lighting, focus and screen glare on a real unit can shorten it.

## Operator checklist

1. Connect to the same trusted network as the unit. Use the exact configured HTTPS hostname, normally [basketball.local](https://basketball.local:8443/). The installer creates a one-year self-signed certificate. Compare its SHA-256 fingerprint with the one printed over SSH before trusting it. Prefer a venue-managed certificate on shared networks. Do not forward the port to the internet.
2. Sign in as the organizer, or use a paired organizer device. Create the basketball tournament, divisions, teams and schedule in this instance. Check distinct jersey numbers for each roster. The database starts empty. Demo logins do not work. On a private device with a permanent staff login, select **Stay signed in** for a 30-day HTTPS session. Shared devices should use the default 12 hours and sign out after the game. Password changes invalidate all sessions for that staff account. Temporary setup access cannot be extended by remembering a browser.
3. Open [the device page](https://basketball.local:8443/device) after signing in. Organizers can also calibrate, manage profiles and restart capture. Scorekeepers can view both feeds, select games, pause and resume tracking and review shots. Anyone without a staff sign-in gets a sign-in page, and the device API refuses them. Do not use real youth data until the operator has reviewed retention, access and consent. The hosted pilot has no verified guardian linkage.
4. Open **Diagnostics**. The first card says whether the unit works and what to do if it does not. Open **Show camera pictures** to check both cameras, then run **Test processing for 60 s** from the card’s three-dot menu while tracking is stopped. The numbers are under **All readings**. Values the unit has not reported read **Not measured**. The processing rate measures the fast motion path. Player inference runs separately. Temperature, CPU and memory describe the whole device. Frame latency measures the time from sensor exposure midpoint to the end of the fast path. Browser refresh and animation add time.
5. Mount the unit and calibrate through the actual glass as described below. Recalibrate after moving the unit or changing optics, glass, focus or stream geometry.
6. Open the game from **Games** and start scoring, then go to **Game & review**. Under **Tracking setup**, choose the basket the cameras watch as seen from the scorer’s table, the team attacking it and both main jersey colors. Confirm the jersey lists. While a game is tracked, **Tracking setup** folds to one line. Open it to make changes. Use **Compare only** for initial validation. **Mark make** and **Mark miss** in this mode are separate from the official scorebook.
7. In **Review every shot**, one card at a time shows what the cameras saw and why it is waiting. **Review** opens any of the others. Fill in whatever the card leaves open, then use the **Record** button, or **Not a shot**. **Change details** opens the result, points, team and shooter. When the cameras could not confirm the ball crossing the rim, you always choose made or missed. An unknown shooter credits the team. If a similar shot was entered by hand within 15 seconds, the card says so and suggests **Already entered**. **Undo** in the message or under **Recent shots** takes a recorded or dismissed shot back to review. Use the regular scorekeeper for the opposite hoop, missed detections, corrections, voids and adjustments.
8. The bar at the top of every page shows who the cameras think is attacking. **Free throws** and **Pause tracking** are always in view. **Switch ends** and **Stop tracking** are under **More**. **Pause tracking** and **Stop tracking** always work, even if someone else just changed the settings. At halftime, tracking pauses itself when the scorekeeper starts the third quarter and asks who attacks the basket now. Pick the suggested team to resume with the same jersey colors and scoring choice. **Switch ends** asks the same question at any time. Every period, matchup or game status change pauses tracking, and it stays paused until staff resume it, even if the change is reverted.
9. Use **Post verified shots** only after approving the physical mount and testing on court. The choice is unavailable, with the reason beside it, until the calibration checks pass and both cameras have a signal. Turn **Free throws** on in the bar for that sequence only. A player near the stripe during ordinary play can take a two. The software does not infer a referee’s call. Keep a scorer watching throughout. Stop tracking at the end.

### Quick play

When setup says **both cameras lined up**, one camera follows the shot and the other helps place the ball near the rim. The unit combines positions only when both views agree and the frames are within 2 milliseconds of each other. It can still count from the primary camera alone. This does not approve the unit for automatic posting to a scheduled game.

Quick play counts shots without a schedule, teams or a tournament: shoot around, free throws, a pickup game or a mini tournament. Open **Quick play** in Fieldhouse on the unit, signed in as staff or on a paired phone, and press **Start shooting**. The cameras begin counting by themselves when they are lined up and no scheduled game is using them.

- A shot counts by itself only when the ball was clearly followed at the rim, by both cameras or by one that lined itself up. Otherwise Quick play asks "Did it go in?" Two shots within 1.4 seconds also ask, because they may be one ball seen twice.
- Add names to keep points, shooting, rebounds, assists and blocks for each player. When a game starts on the unit, Quick play asks **Which one is Ann?** and shows the clothes colors the camera sees, with how far away each person is. One tap per person. Clothes are remembered for three hours in that browser, and faces are never used. Players in similar shirts cannot be told apart, so the camera leaves their shots blank.
- A camera over the rim often cannot see who let go of the ball. It then counts the shot and asks who took it. A rebound is filled in only when the ball was seen coming to someone. Assists and blocks are always added by hand, with the names under the last shot.
- Four players in a 2 on 2 tournament rotate partners, so everyone plays with everyone and the standings are personal. More players make teams for a knockout or a round robin.
- Sessions are stored on the unit apart from the scorebook and never change a scheduled game. They hold shots, spots and ball tracks. No pictures or video are saved.
- **Finish** lets go of the cameras. A session left open lets go after six hours. A scheduled game keeps the cameras until staff stop it.
- Before the cameras are lined up, or away from the unit, tap **Make** and **Miss** by hand. On the public site sessions stay in that browser, and its demo camera plays simulated shots.

### When something goes wrong

| What you see | What happens | What to do |
|---|---|---|
| Camera 1 or 2 has no signal | Shots wait for review | Check the cable. Tracking recovers when the picture returns. |
| The camera service is not answering | The unit keeps saved shots on its own disk and sends them later for review | Score by hand until the page reconnects by itself |
| This device lost its connection | The unit may still be tracking for other staff | Check the Wi-Fi. The page reconnects by itself. |
| Your staff sign-in ended | The unit keeps running | Sign in again and reload |
| Tracking is paused after a restart | An assignment older than six hours does not resume by itself | Confirm the attacking team, or stop and set up the next game |

## Lining up by itself

A home unit lines itself up when it is added. To do it again after moving it, open **Court camera → Line up** and tap **Find the hoop**.

- It averages a few seconds of pictures, checks the focus of each camera, then looks for a ring of the right size below the lens. The size of the ring gives the distance, and the painted lane, free throw line and three-point line give the tilt, the turn and the rim height. Every backboard and lens position is worked out from the picture. Nothing has to be measured or tapped.
- If it is dark, the page asks for the lights and carries on by itself once they are on.
- One sharp camera is enough. A camera that is out of focus, unplugged or cannot see the hoop is left out, and the page says so. To bring it back, turn its lens until the picture is sharp and line up again.
- Without painted lines the rim still works. The page then asks how high the rim is, because a ring looks the same at 9 feet close up and at 10 feet farther away.
- The lines drawn on the picture are the check. If they don’t lie on the rim and the floor, use the tools under **Line up by hand**.
- Lenses without an infrared filter turn a gym pink. The unit notices and switches to the matching color table by itself.

With one camera, distance comes from how large the ball looks. That is precise near the rim and rough far away. A make counts only after the ball was seen inside the net on its way down. A shot is never counted from predicted movement. The likely flight from the shooter to the rim is drawn with dots and called estimated.

## Calibrating both cameras by hand

- Pause or stop tracking first. Open **Court size**, start from the closest preset and verify each measurement against the floor and ball. Youth is an editable example with no three-point line. Corner offset means the distance from the longitudinal centerline to the straight three-point boundary. Board presets assume a 6 × 3.5 ft board, its bottom a foot below the rim, and a 15 inch rim-center offset from the glass. Omit board points if those dimensions differ.
- Open **Lens** for each camera and use a rigid, flat [checkerboard](../assets/checkerboard.svg) with 10 by 7 squares. Print without stretching. Capture 12–30 varied, sharp views per camera across the frame, near edges as well as center, through the installed glass, then select **Measure lens**. Only corner positions are retained in RAM during capture. Fitting estimates focal lengths, optical center and four fisheye coefficients.
- Left and right are as you face midcourt from behind the monitored hoop. The page names the next landmark and shows it on the court diagram. Tap its position in the live or frozen picture, or choose **Can’t see it** to skip. Use the magnified view and arrow buttons to correct a point by one pixel. On a keyboard, arrow keys move the cursor, Shift moves ten pixels and Enter marks. Mark the rim center plus at least five other points on each camera. Prefer widely separated landmarks and include elevated points when visible. **Find the rim** suggests an orange ellipse. Verify it manually. No automatic painted-line correspondence is assumed.
- Select **Check this camera** after marking each one. It reports the average error and names any point more than 8 px off so you can mark it again. **Check both cameras** then calculates the measured lens separation and the coverage map. The nominal 136 mm spacing and angles initialize the fit. If necessary, open **Adjust by hand** and select **Keep my numbers instead of the calculated position**. A saved profile keeps those numbers. On the map, solid green is seen by both cameras, stripes by one camera only, and blank by neither. It cannot see through obstructions or infer a missing region. Check physical coverage with a helper.
- Name and save the profile. The page shows **Unsaved changes** until you do. Open **Saved profiles** at the bottom of the page to switch with **Use**. The three-dot menu beside a profile that is not in use deletes it. The device restores the active profile on restart and compares camera IDs and stream dimensions. Missing or swapped hardware can prevent activation. **Ready for automatic posting?** lists each requirement. The mount must be approved, both lens fits below 2 px RMS, both landmark fits below 4 px RMS and separation between 75 and 210 mm. These are conservative engineering gates, not measured accuracy guarantees. Verify projection against held-out points and trial shots before checking the approval box.

## What the prototype does

Picamera2 uses the full-field 1296 × 972 sensor mode and 960 × 720 output per camera at a requested 30 fps. CSI IDs bind the two roles. The software uses libcamera software synchronization where supported and pairs exposure midpoints, discarding stale frames. Independent frames preserve native pixel geometry and avoid a panorama and its resampling cost. Set VISION_SYNC=0 in the private environment file if synchronization is unavailable and retest physical timing.

The fast path looks for moving, round, orange regions. A checksum-pinned OpenCV Zoo NanoDet-Plus ONNX model at 416 × 416 provides person detections and occasional sports-ball corroboration. These classes were trained for general scenes. The ball path still requires visible color and motion. The orange rim can merge with the ball. Use a contrasting ball and test actual lighting. A narrow baseline, rolling shutters, reflections and small ball size make depth particularly unreliable at a distance.

A shared floor coordinate system, velocity prediction, uniform colors and minimum-cost matching associate player observations. Tesseract reads selected torso crops. Two agreeing roster-constrained readings are needed to label a track. Track identity expires after a short gap. The estimated shooter is an isolated nearby track during a rising approach. Foot position approximates the release location. It cannot establish whether a toe touched the stripe. No face matching or persistent appearance database is used.

One temporal state machine consumes observed ball positions, checks descending approach, rim-plane crossing and follow-through, and holds off repeats. Non-stereo observations cannot verify an automatic score. Ambiguous crossings, unknown teams and boundary locations need review. Some attempts, notably airballs, lob passes, tip-ins, obscured shots and trajectories leaving both views, may be missed or misclassified. A confidence value is a heuristic, not a calibrated probability. Assists, rebounds and defensive plays need manual entry.

### Live tracker and replay

The scoreboard, player totals and play list follow the non-voided scorebook, including corrections. Select a row to replay it at half speed or scrub through the samples. **Back to latest** resumes the live court. **Shot chart** filters located attempts by shooter. The current player overlay uses recent observed positions and fades stale readings. Live motion uses a separate staff-only endpoint. The game and assignment must still match. The live view does not fetch camera images.

A camera shot may include up to 96 synchronized ball samples in the local database. Each contains milliseconds relative to the decision, normalized x and y, and measured height in feet. The height display uses a dashed line for the rim. Gaps over 85 ms break the trace. Available replay can start after release or end before the rebound. There is no extrapolated flight through blind spots. The log retains original detections even when the scorekeeper edits the play.

A rim marker is an **experimental estimate** on a miss, oriented as a shooter at center court facing the hoop. Front is nearest the shooter. Five high-quality synchronized observations can resolve a directly sampled hit. Between exposures the detector needs six observations. It fits three positions on each side after correcting for gravity, requires the two paths to meet within 0.09 feet in the adjacent frame interval and checks the impulse against the local rim normal. Ambiguous sector boundaries and unresolved collisions have no label. Unconfirmed does not imply an airball. The estimate alone cannot award points. Validate each sector against independently observed contacts, include clean misses, and count abstentions as well as wrong sectors. At 30 fps some impacts will fall between samples. Glass, distortion and depth errors may make sector reporting unreliable even with both streams working.

The worker saves events to a local SQLite outbox and exposes a token-protected loopback service. The Node host polls every 200 ms, committing each official shot and its receipt atomically. A retry sees the same durable decision even after a correction or deletion. Older assignments, shots more than 2.5 seconds late, changed audit revisions and near-simultaneous detections require review. Staff actions are checked against the current game, and a review is refused only when that game’s own scorebook changed. A detection the scorebook cannot read is set aside in the `rejected` table and acknowledged, so it cannot hold up later shots. Receipts, profiles, trial marks and the scorebook persist. Video does not. The local scorebook continues without internet. There is no cloud synchronization.

## Install and maintain

Both cameras use the same requested 8,333 µs exposure with per-camera automatic gain on the tested Pi. This reduces midpoint differences when the two views have different illumination. Diagnostics reports actual exposure and gain. Check the mounted court for blur, underexposure and flicker. Where a shorter exposure is practical, set `VISION_EXPOSURE_US` in the device environment file and restart the vision service while stopped. Use 0 for automatic exposure. Pairs with exposure midpoints more than 2 ms apart cannot verify automatic scoring. Check the frame gap during the processing test.

From PowerShell on Windows, run `./device/deploy.ps1` in a checkout of a pushed revision to update the unit over SSH, run isolated tests and start a one-minute benchmark. `-CreateStaff` sets the passwords of the `director` and `scorer` logins. It is optional now that setup and pairing happen in the browser. For a different DNS name or login specify `-PiHost` and `-PiUser`. The alternative below runs directly on the Pi.

Use 64-bit Raspberry Pi OS Trixie with Picamera2, libcamera, Python 3.13, venv, psutil, curl, openssl, git, tar and the camera user’s usual video permissions. Run as that user. Inspect before installing. Stop other camera consumers during the smoke test.

```bash
git clone --branch feature/courtside-device https://github.com/dyungtum/fieldhouse-intramurals.git
cd fieldhouse-intramurals
bash device/inspect.sh
python3 device/capture.py
bash device/install.sh basketball.local
bash device/claim.sh
```

The installer uses a private Python environment with system camera packages, a pinned arm64 Node binary, local OCR packages and systemd user units. It enables user lingering for boot without a login. It does not replace the OS. The database, TLS key and service token stay outside the checkout under ~/.local/share/fieldhouse/data. Never publish that directory. Re-running staff.sh rotates a password and invalidates existing sessions. Back up both SQLite databases with their WAL files while stopped and secure the backup. Plan retention with the tournament operator.

To update a clean checkout during a break, stop tracking, pull the reviewed revision and run the installer again. It creates a release and switches the current symlink. The existing certificate and hostname are preserved. On a device installed from an archive, use a new checkout for updates. For rollback, repoint current to a known-good release and restart both services. Check that migrations are compatible before rollback.

```bash
git pull --ff-only
bash device/install.sh basketball.local
systemctl --user status fieldhouse fieldhouse-vision
cd ~/.local/share/fieldhouse
venv/bin/python current/device/benchmark.py 60
vcgencmd get_throttled
openssl x509 -in data/tls.pem -noout -fingerprint -sha256
```

## Verification

### Four-quarter walkthrough

Open **Watch demo** in the device toolbar, or visit `/demo` on the Pi. This route serves only fictional data, works without a staff account, and has no camera or score-writing controls. The ball samples came from the two-image simulation. Player movement, jersey observations, game clock, scorer calls, assists and rebounds are scripted. The right basket is monitored throughout. At halftime, Summit takes over that end. Select a quarter or a play, use the timeline to scrub, and filter the shot chart. Add `?play` for autoplay when reduced motion is off.

From a checkout, use `node tests/practice.mjs` and open [the interactive demo](http://127.0.0.1:8765/demo?practice). **Try a play** opens the isolated practice scorebook. To reproduce the fixture, run `node tests/showcase.mjs src/demo-game.js`. This runs both projections, the ball detector, shooter matching, assignments, review, a scorekeeper correction, deliberate duplicate deliveries, finalization and privacy checks in a disposable game using a simulated clock. Use `node tests/package-demo.mjs` to export an offline HTML file one directory above the checkout. The optional `tests/demo-ui.cjs` and `tests/render-demo.cjs` scripts require Playwright with Chromium. The latter also needs an ffmpeg executable with libx264.

Additional isolated tests include `node tests/reconnect.mjs` for a service outage and database reopening, `python tests/stress-vision.py` for lighting, blur, orange rim paint and dropped frames, and `python tests/worker-load.py` for timed synthetic capture and camera loss. The load test requires VISION_MODEL pointing to NanoDet and the worker's OCR environment. It runs real detector inference but supplies a synthetic foot location and number patch, so its scoring results cannot establish player recognition accuracy. No test requires the production database.

### Practice court on a laptop

Run `node tests/practice.mjs` from the checkout with Python, OpenCV, NumPy, SciPy and psutil installed. On Windows use PowerShell 7. Open [Practice court](http://127.0.0.1:8765/practice). This isolated loopback server has a fictional roster, temporary queue, automatic practice sign-in and its own in-memory database. It never opens the CSI cameras or uses the Pi database. Close it with Ctrl+C. Restarting it clears the practice scores.

1. Run a three-pointer. Open Gamecast to see the shooter, score and chart. Change the make to a miss in Gamecast. Use **Send last shot again** in practice and confirm the correction remains.
2. Run a shot near the line, then use **Game & review** to confirm or dismiss it. There you can also try **Compare only**, **Switch ends** and the manual mark buttons. Free throw mode follows the play selector in practice.
3. Test a pass, a rebound and blocked views. A blocked crossing must never earn automatic points. The simulator intentionally drops each first delivery acknowledgment to check retry safety.
4. Run **Front rim**, **Back rim**, **Left rim** and **Right rim**. Inspect the estimate, the trajectory and the score after each miss. Low-confidence outcomes may need review. Run `python tests/rim-study.py --phase` to test all four impact locations at eight different times between exposures in generated images.

The fixture rasterizes a moving orange ball and court lines independently for two fisheye models. The pose solver uses synthetic landmarks. The motion detector, stereo association, shot state machine, tracking, scorebook and delivery code run on those inputs. The fixture supplies person positions, colors, jersey readings and lens parameters. These runs do not measure real player detection or OCR accuracy. Diagnostics in practice describe synthetic inputs. Run `python tests/practice.py` for the scenario checks or `node tests/practice-ui.cjs` for the browser workflow with Playwright installed.

For a reproducible synthetic timing study, run `python tests/rim-study.py`. Add `--direct-only` to exclude the between-exposure fit or `--raster` to also re-render scenes with noisy landmark picks. These artificial trajectories are idealized collisions. They omit spin, net motion, glass reflections, occlusion, exposure blur and many other real effects. The results are diagnostic and cannot be used to claim on-court accuracy.

### Other checks

Run these from a checkout. The first three tests use isolated databases or generated observations. The browser fixture uses a mock device. The benchmark uses real sensors and does not create a game. Run it with tracking stopped.

```bash
node --test
python device/test_vision.py
node tests/camera-loop.cjs
# Optional, with Playwright and Chromium installed
node tests/device-ui.cjs
node tests/pairing-ui.cjs
# Also needs the static site: FIELDHOUSE_TEST_URL=http://127.0.0.1:3000/
node tests/quick-play-ui.cjs
# One camera at home, on drawn hoops: line-up and shot calls, then a whole first evening in the browser
python tests/one-camera.py
node tests/home-ui.cjs
```

`node tests/home.mjs` serves a simulated home unit that nobody owns yet, with one sharp and one blurry drawn camera. Send `{"people":[…]}` or `{"shoot":{"by":"a","made":true}}` to `/sim` to move players and shoot. On a busy computer set `HOME_SPEED=.25` to slow its clock. In simulation the tracker calls nearly every make, misses about one miss in fifteen, and names the shooter in about half of the shots of a 2 on 2. These are results on drawn pictures and say nothing about accuracy on a real court.

For court validation use a separate comparison run for each side and set of conditions. Mark every real shot promptly with the correct jersey and outcome. The latest run per game matches marks to detections within 2.5 seconds. Unmatched predictions near an existing mark are potential duplicates. Other unmatched predictions are potential false positives. Rapid putbacks and late taps can bias this comparison. Audit manually, especially for no-shot possessions. Include both uniforms, under-rim movement, passes, rebounds, occlusions, free throws, corners and line-adjacent shots. Compare scores and locations with an independent scorer. Track attempts that produce no event. The displayed ratios are correct outcomes over manual marks, not precision estimates. Test outages and restarts outside competition.

For a stronger model, obtain permission for a separate, limited training collection from the final mount. Label balls, rims, players, jersey regions, release frames, occlusions, near misses and negative sequences. Hold out complete games and venues for evaluation. Train a small ball/rim model on that view and compare against the motion baseline before considering an accelerator. A faster processor cannot recover a hidden trajectory.

## Technical references

- [Picamera2 manual](https://datasheets.raspberrypi.com/camera/picamera2-manual.pdf) covers multiple cameras, software sync and request metadata.
- [OpenCV fisheye model](https://docs.opencv.org/4.x/db/d58/group__calib3d__fisheye.html) describes the calibration and projection model.
- [OpenCV Zoo NanoDet](https://github.com/opencv/opencv_zoo/tree/48b10fa505aeb51fbd127fc60a5c660040e823b7/models/object_detection_nanodet) provides the model and its licensing information. The installer downloads weights separately.
- [ByteTrack](https://github.com/ifzhang/ByteTrack) is a useful image-space tracking baseline. This unit instead associates detections in floor coordinates to share identities across views.
- [NCAA](https://ncaaorg.s3.amazonaws.com/championships/sports/basketball/rules/men/PRXBB_CourtDiagram.pdf) and [NFHS](https://www.osaa.org/docs/bbx/NFHSBasketballCourtDiagram.pdf) court diagrams are references for verifying the floor.
