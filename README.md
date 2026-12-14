# Fieldhouse

**Design rules:** see [DESIGN.md](DESIGN.md) for colors, fonts, buttons and badges. AI assistants are pointed there by [AGENTS.md](AGENTS.md).

A prototype for running sports competitions in two modes:

- **Tournaments**, for tournament directors running weekend events. Coaches register and pay for whole teams, fans buy tickets in the browser, and staff check them in at the door.
- **Intramural leagues**, for campus rec and season-long leagues. Players sign up individually, build their own teams, sign waivers and check in before games.

Sign in as the organizer to switch between tournament and intramural modes in **Settings**.

Both modes share scheduling, brackets, game sheets and standings. The basketball scorekeeper records shots, assists and rebounds by jersey number. Automated shot tracking is planned.

## Try game day

[Open Fieldhouse](https://dyungtum.github.io/fieldhouse-intramurals/) to browse published tournament schedules and scores. Open the [Hoops Classic event page](https://dyungtum.github.io/fieldhouse-intramurals/?event=demo-hoops-classic) for the schedule, results, teams and tickets, or [River City Invitational](https://dyungtum.github.io/fieldhouse-intramurals/?event=demo-river-city) to register a team. Neither requires sign-in. Signed-out visitors in the same browser profile share one local demo wallet and team list. Use fictional details only.

Choose **Sign in** and select a demo account for scoring, staff tools or player stats. Select **Campus leagues** for players and referees, or open **Use a username and password** to enter credentials.

| Username | Password | Access |
| --- | --- | --- |
| `scorekeeper` | `scorekeeper1` | Record and correct shots, assists and rebounds, adjust scores, record forfeits, finish or reopen games, and check tickets |
| `guest` | `guest1` | Follow scores, the box score, and play-by-play for the demo tournament |
| `parent` | `parent1` | Follow the demo tournament and see Alex Ellis’s detailed history by game |
| `organizer` | `organizer1` | Manage tournaments and intramural leagues, rosters, schedules, tickets, and scores |
| `morgan` | `morgan1` | Register or join a campus team as Morgan Player |
| `sam` | `sam1` | Register or join a campus team as Sam Rivera |
| `official` | `official1` | Pick up campus games and record check-ins and results for your assignments as Casey Referee |

**Team stats** compares shooting, rebounds and assists from recorded plays. Anyone can view team totals. For upcoming pool games, the summary shows the current standings.

**Scorekeeper** keeps the last selected shooter for each team as you switch sides. The player menu always includes an unassigned shooter. Jersey shortcuts appear when both rosters have one to six uniquely numbered players with one- or two-digit numbers and screen height allows.

**Player history** shows one game at a time. Select a game from the sidebar or tap **Games** on a phone. In Shooting, each filled circle is a make and each hollow circle is a miss.

**Game flow** plots each change to the team score in recording order. Choose **Lead** to see the margin above zero for the home team or below zero for the away team. Point to the chart, tap it, or focus it and use the arrow keys to review the score after a play. The chart starts at the opening score and excludes voided plays. The horizontal axis counts scoring changes, so the spacing does not represent elapsed time.

Open two tabs in the same browser and choose different demo accounts to see scoring updates across views. Each tab keeps its own sign-in. In campus recreation, Morgan can invite Sam to fill the sixth spot on Net Results. Sam completes the waiver and rules quiz, then Casey can open the match in My games to check in players and post the result. Game records and edits are shared within that browser. The demo uses fictional accounts and rosters. The role checks illustrate the product’s access rules in the UI. Production access control and updates across devices require a backend.

Use **Share** when both teams match the published fixture. Use **Share** in the event header to link directly to a published tournament. Staff can access this under **Event info**. Locally created events, assigned bracket matchups, and score edits stay in the browser where they were made. Use **Open guest tab** to follow a local score, register a team, or buy a ticket in another tab of the same browser. A team registration or a ticket made while signed in unlocks box scores and play-by-play for that demo guest. Anonymous orders stay in the signed-out wallet and grant no player access.

After a successful online visit in a browser that supports service workers, Fieldhouse can reopen the saved schedule and local game records without a connection. The notice shows when the browser last refreshed the published schedule. Fieldhouse retries when your connection returns, and you can also choose **Check for updates**.

A game keeps its opening score, tracked shots, team adjustments, and correction history together. The scorekeeper can record a shot for the team and assign the shooter later without changing the team total. Changing the outcome or removing the shot recalculates the totals. The linked player’s history keeps games with recorded plays, including when a correction removes the last one or the game ends in a forfeit. Scores from older games can include points without individual shot records.

## Tournament mode

Roles: **Director**, **Staff** (door check-in and scoring) and **Fan / coach**.

In the static demo, open a tournament as **Organizer** and choose **Fan / coach** from the account menu. You can preview registration and ticket checkout without saving a draft, adding a team or issuing tickets. The preview checks the current fee and remaining spots. Use the **Tournament guest** account to save a practice registration or ticket.

**Setup.** A six-step wizard: event dates, divisions with team limits and pool sizes, game rules (time per game — how often a game starts on a court, turnover included — rest between games, games per day, bracket format — Gold and Silver, everyone, top 2 per pool, or pool play only — and guaranteed pool games per team), venues with court counts and hours for each day, and the entry fee. The Game rules and Courts & hours steps show whether the courts can fit the estimated games, with the slots to spare or the shortfall. A tournament without enough court time can still be saved, but its page shows a warning to the director and team registration can't open until it's fixed. Registration can't be set to close on a past date; directors close or reopen it from the tournament page instead. A new tournament's setup can be saved part-way with **Save and finish later** (closing the wizard also keeps the draft). The Tournaments page then offers **Continue “name”**, which reopens the wizard at the same step. **Start over** deletes the draft. Drafts are kept in that browser until there is a backend. Review estimates the court time needed at the division limits. If estimated demand exceeds the available slots, the director can save the event with registration closed and open it after adjusting the setup.

**Registration and entry fees.** Coaches register a team into a division, enter the roster one player per row (jersey number and name; Enter moves to the next box, and blank rows are ignored) and try simulated checkout. An unsubmitted registration, roster included, is kept as a draft in that tab. Directors see collected and outstanding demo fees and can record payments of any amount, including partial payments, by cash, check, card in person or other, with an optional note. Teams show as **Paid**, **Partial** (with the balance due) or **Unpaid**, and coaches see and can pay just the remaining balance. Each payment can be undone from the confirmation message or removed later. Heads-up warnings on **Event info** link to a filtered list of teams that owe fees or have no roster, with a button to copy those coaches' emails. Selecting a team, in the Teams list or the pool standings, opens its page: record, pool place, roster and every game with results. Directors also see the coach's contact details and entry fee there, and can record payments, edit or remove the team. Fee changes apply to new registrations. Existing teams keep the fee recorded at registration.

**Scheduling.** Draws pools, then places games on courts. It respects rest time, games per day, "can't play before" requests and coaches with more than one team. It adds crossover games to meet the pool-play minimum where the field allows and can hold bracket play for the last day. Directors preview the proposed matchups, courts and times before saving. Every game needs a court and a time. Publishing elapsed start times requires confirmation.

**Game day.** The public schedule opens in List view with live matches first for the selected date and filters. Courts view shows the court timeline. Directors can move a game, open its game sheet, or push back games with **Running late**. An updated fixture shows the previous time or court in the same browser. Early starts in Scorekeeper and early results in Game sheet require confirmation. When pool play ends, directors can seed brackets from the standings and winners advance automatically.

**Stats.** Tournament participants can open **Game day → Play-by-play** to follow Gamecast with a running score and filter plays by period. Scorekeepers can correct individual entries in the play log. The tournament **Stats** tab includes live and final basketball games, shows public team totals and reserves player totals for tournament accounts. Records count finished games, including forfeits. Forfeited games contribute no points or player credits. A player's game count includes games with a recorded stat. Unassigned baskets and team adjustments can make the official score differ from player totals. Tournament game sheets record the result and incidents only; check-ins and sportsmanship ratings are intramural-only. Incidents identify players by team, jersey and name.

**Tickets.** Each demo admission ticket covers one person on any tournament day within the browser where it was purchased. The fan pays 5% plus $0.50 per paid ticket, rounded per admission. The listed total includes the fee. A $10 ticket costs $11 and credits the director $10. Team registration has no surcharge. No money moves.

**Door check-in.** Open a demo ticket, expand **QR code** and save a screenshot. In another tab of the same browser profile, sign in as Scorekeeper or Organizer and open the event’s **Door check-in → Scan QR code**. Choose the screenshot or allow camera access over HTTPS and point at a copy of the QR code. The browser decodes it locally and immediately attempts check-in. Staff can also enter the 8-character code or find the ticket by name. Codes accept either case and optional dashes. An admitted ticket stays used until staff undo an accidental admission from **Recent check-ins**. Directors see tickets sold, demo revenue, service fees and check-in counts.

**Sample data.** Fieldhouse Hoops Classic has pool games, a bracket, and a sample ticket. Open River City Invitational to try team registration and simulated entry fees before its schedule is built.

## Intramural mode

Roles: **Admin**, **Official** and **Player**.

**League setup.** A guided, step-by-step setup with save-as-draft:
- Formats: regular season + playoffs, regular season only, or playoffs only (one-time bracket).
- Season timeline (registration, regular season and playoff dates) that opens and closes registration automatically.
- Weekly time slots: lay out each night's game times and court availability, then link times into slots that teams sign up for.
- Team limits, sportsmanship minimums for playoffs and required check-in.
- Waivers (typed, or uploaded as PDF/Word, now or later) and rules documents.
- An optional rules quiz written by the admin, with a passing score players must reach before joining a team.

**Scheduling and playoffs.**
- Round-robin schedule generation, including per-slot scheduling.
- Game length defaults to 60 minutes and can be changed under **League settings**. The scheduler checks for team and court overlaps and keeps fixtures with recorded check-ins, results, or incidents during rebuilds.
- Multiple postseason brackets per league (for example, upper and lower), with automatic byes.
- Brackets drawn in classic printed style. Admins set a court and time for each game before seeding from the final standings or arranging eligible teams by hand. Winners advance automatically.

**Game day.**
- Official game sheets: check-in, scores, forfeits, sportsmanship ratings and incident logging. When check-in is required, each team needs the sport’s minimum number of eligible players before recording play. Suspended players and players missing required waivers or quizzes can’t check in. If the league sets a sportsmanship minimum, officials rate both teams before posting a final regular-season score.
- Ejections create suspensions that must be cleared by an official or admin.

**Players.**
- Create public or private teams, invite players, handle join requests, list themselves as free agents, sign waivers and take the rules quiz.
- See their next game, schedule, standings and brackets.

**Admin dashboard.** League stage progress bars, a "next step" for every league, a needs-attention list and warnings (such as a waiver that hasn't been uploaded yet).

**Sample data.** The prototype opens with a basketball season in progress and volleyball registration.

## Run the prototype

[Open Fieldhouse on GitHub Pages](https://dyungtum.github.io/fieldhouse-intramurals/). GitHub Pages serves the files directly from the root of `main`. To run locally, serve the repo over HTTP and visit `http://localhost:3000/`.

```sh
python3 -m http.server 3000
```

| Path | Purpose |
| --- | --- |
| `index.html` | Page shell |
| `assets/styles.css` | Styles for both workspaces |
| `assets/game-day.css` | Navigation, scoreboard, game flow and player history |
| `assets/fieldhouse.css` | Shared typography, responsive match layout, event cards and dialogs |
| `src/identity.js` | Shared icons, demo club crests and team initials |
| `src/app.js` | Workspace navigation, tournament and league management |
| `src/game-day.js` | Scoreboard, scorekeeper, game stats, and player history |
| `src/scoring.js` | Scoring commands, correction records, and stat calculations |
| `src/tournament-stats.js` | Team records and individual totals across games |
| `src/tickets.js` | Per-ticket pricing, QR validation and camera input |
| `assets/event.css` | Event pages, stat tables and ticket scanner |
| `src/demo-auth.js` | Fictional sign-in accounts and demo access rules |
| `src/prototype-store.js` | Loads sample records and saves browser edits and PDFs |
| `data/prototype.json` | Versioned, fictional sample data |

Run the scoring, tournament, access and ticket checks with Node.js 24.2 or later.

```sh
node --test
```

For browser regression checks, serve the static demo locally with `python3 -m http.server 3000 --bind 127.0.0.1`. With Playwright and Chromium available, run `node tests/guest-preview.cjs` for guest access and checkout. Run `node tests/game-day-ui.cjs` to check the scoring timeline, linked history and score corrections at four screen sizes. Set `CHROMIUM_PATH` to use a system Chromium installation.

## Update the sample data

Edit `data/prototype.json` in a pull request. Once it merges and GitHub Pages redeploys, visitors load the updated file the next time they open the app. Records are keyed by ID within each collection. Keep IDs stable and use matching IDs for references such as a team's `league` or a game's `home` and `away`. Dates can use ISO format or relative values such as `@today+3T18:00`. The app anchors relative dates on the browser’s first visit and keeps them stable across reloads. **Reset sample data** in Organizer Settings refreshes that date and restores the published samples.

Scores, registrations, tickets and other demo edits are stored in IndexedDB in the browser. Edited or deleted records take precedence over the published sample. To start over completely, clear this site's data in the browser. Test PDFs also live in the browser. Use fictional data for the demo, including roster names, contact information and uploaded documents.

## Audit notes

- **Deployment.** The original app rendered a Claude-only message on GitHub Pages because sign-in, shared records and PDFs depended on the Claude artifact runtime. The prototype uses a fictional profile, a checked-in JSON file, and browser storage. Existing Claude artifact records would need a separate export and migration.
- **Shared data.** GitHub works as a free, versioned source for sample data. A commit updates the published baseline. Live edits by referees, directors and players on different devices need a shared database and server-side authorization. The role picker is a demo control.
- **Payments and check-in.** Checkout is simulated. Live ticketing needs a payment provider and a server database that can validate and redeem a ticket once across devices.
- **Maintainability.** The UI and scheduling logic still share one JavaScript module and render HTML templates. Extract and test scheduling, scoring and bracket rules as those workflows grow. QR codes use [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT) and [jsQR](https://github.com/cozmo/jsQR) 1.4.0 (Apache 2.0). The decoder and its license are bundled under `assets/vendor`. DOCX uploads use Mammoth from jsDelivr when requested.

## Roadmap ideas

- Shared storage with public tournament pages and authenticated staff editing
- Real payments for entry fees and tickets
- Court cameras feeding the scorekeeper’s play log, with manual review and corrections
- Rainout and schedule-change notifications
- Sign-in with school accounts (SSO) for intramurals

## Reviewing a change

Cloudflare's existing Workers Builds integration posts a preview on each branch PR. In the PR description put the affected screen on a line starting with `Review screen: ` followed by a query string. The GitHub workflow pairs the current build with a **See it here** link. It runs only trusted base code. A new build refreshes the same comment.

- `?event=demo-river-city&signin=organizer&tab=teams` opens the director’s team list.
- `?event=demo-hoops-classic&signin=organizer&tab=door` opens check-in. Other event tabs include `board`, `divs`, `stats`, `teams`, `tickets`, and `info`. Unavailable tabs fall back to the role’s normal event view.
- `?signin=organizer&screen=setup` opens tournament setup. Use `screen=tournaments` for the directory or `?signin=parent&screen=history` for player history.

The static demo supports these links on previews and Pages. The optional username selects one of the public fictional accounts in the current tab and is removed from the URL immediately. Never include passwords in links.

### Director scheduling

In **Tournaments → New tournament → Divisions**, enable **Create a separate tournament for each division** to reuse the dates, venues and rules. Add teams to each event. Choose **Shared courts** on the tournament list to preview and save the schedules together. Identical venue and court names refer to the same physical court. Use distinct names for different locations. Existing games keep their times. Scheduling also checks coach email addresses for known matchups. Future bracket winners are unknown, so review those assignments when teams advance.

**Bracket only** uses single elimination, including byes. The initial seed order follows team names. **Pool + first bracket game** counts one guaranteed game only when every team advances. Pool-only guarantees retain the round-robin draw. Estimates flag problems with rest and daily limits. Check the actual draw before saving, especially for odd pools and different tournament formats sharing a venue. The scheduler searches for open slots in chronological order and cannot guarantee an optimal arrangement.

## Optional hosted pilot

GitHub Pages still runs the free browser demo. The [hosted setup guide](server/README.md) covers the same tournament screens with staff sign-in, shared SQLite data, guest registration, Stripe Connect checkout, emailed ticket codes and cross-device check-in. The server runs separately from Pages. No provider accounts or credentials are included.

Run the test suite with `node --test` on Node.js 24.2 or newer.
