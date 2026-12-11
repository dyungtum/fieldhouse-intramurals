# Fieldhouse

An ad-free platform for running basketball competitions, in two modes:

- **Tournaments**, for tournament directors running weekend events. Coaches register and pay for whole teams, fans buy tickets in the browser, and staff check them in at the door.
- **Intramural leagues**, for campus rec and season-long leagues. Players sign up individually, build their own teams, sign waivers and check in before games.

The first time an admin opens Fieldhouse, it asks which one they're running. The answer sets the menus, roles and defaults for the whole workspace. Admins can switch later in **Settings**; nothing is deleted when they do.

Both modes share one engine: the scheduler, brackets, game sheets and standings. A live stats layer (court cameras feeding a stat engine, then game sheets) is planned and can be switched on in either mode.

## Tournament mode

Roles: **Director**, **Staff** (door check-in and scoring) and **Fan / coach**.

**Setup.** A six-step wizard: event dates, divisions with team limits and pool sizes, venues with court counts and hours for each day, game rules (game length, turnover time, rest between games, games per day, guaranteed games), bracket format (Gold and Silver, everyone, top 2 per pool, or pool play only) and the entry fee. It checks that the court time can fit the games before anything is created.

**Registration and entry fees.** Coaches register a team into a division, enter the roster one player per row (jersey number and name; numbers are needed for live stats) and pay online. Each team keeps a payment record, so directors can log any number of payments of any amount (cash, check, card in person or other, with a note). Teams show as **Paid**, **Partial** (with the balance due) or **Unpaid**, and coaches see and can pay just the remaining balance. Every payment can be undone or removed.

**Team pages.** Selecting any team opens its record, pool place, roster and every game with results. Directors also see coach contact details and the payment record, and can record payments, edit or remove the team there. "Heads up" warnings link straight to a filtered list of teams that owe fees or have no roster, with a button to copy those coaches' emails.

**Scheduling.** Draws pools, then places every game on a court and time. It respects rest time, games per day, "can't play before" requests and coaches with more than one team. It adds crossover games so every team reaches the guarantee, and can hold bracket play for the last day. Directors preview the schedule and can redraw pools before saving.

**Game day.** A court-by-court board with games colour-coded by division, live games highlighted and a "Now" line. Directors can move a game, open its game sheet, or push back every game on a court or venue with **Running late**. Tournament game sheets record only status, scores and notes; check-ins, sportsmanship ratings and the incident log are intramural-only. When pool play ends, brackets are seeded from pool finishes and winners advance automatically.

**Tickets.** One admission ticket type per tournament, good every day. Fans buy in the browser with no app, pay face value plus a Fieldhouse service fee (5% + $0.50 per ticket, set in `SVC`), and get a QR code and an 8-character code per ticket. Staff check tickets in from the Door tab: each ticket works once, codes are matched without regard to case or dashes, and a search by name covers fans whose phones died. Directors see tickets sold, revenue, service fees and check-in counts.

**Sample data.** A two-day tournament with 22 teams in three divisions on five courts, results filled in up to the current time, and ticket sales with check-ins underway.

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
- Multiple postseason brackets per league (for example, upper and lower), with automatic byes.
- Brackets drawn in classic printed style. Admins schedule every playoff game right on the bracket, seed from standings or arrange teams by hand, and winners advance automatically.

**Game day.**
- Official game sheets: check-in (blocked for suspended players, unsigned waivers or failed quizzes), scores, forfeits, sportsmanship ratings and incident logging.
- Ejections create suspensions that must be cleared by an official or admin.

**Players.**
- Create public or private teams, invite players, handle join requests, list themselves as free agents, sign waivers and take the rules quiz.
- See their next game, schedule, standings and brackets.

**Admin dashboard.** League stage progress bars, a "next step" for every league, a needs-attention list and warnings (such as a waiver that hasn't been uploaded yet).

**Sample data.** A 12-team sample season that admins can show, hide or delete.

## How it runs today

Fieldhouse is a single self-contained `index.html` built as a [Claude](https://claude.ai) artifact. It relies on the artifact runtime (`window.claude.use(...)`) for:

- `db`: the shared, real-time database
- `user`: sign-in and names
- `assets`: uploaded PDFs

Opening the file directly in a browser, or on GitHub Pages, shows a message saying the database isn't available. To run it standalone, swap those three capabilities for your own backend (for example Firebase or Supabase for data and auth, plus file storage for uploads). Everything else is plain HTML, CSS and JavaScript with no build step.

**Payments are simulated.** Entry fees and ticket checkout behave like the real thing, but no card is charged. Real payments need a payment processor (such as Stripe Connect, so fees reach directors and the service fee reaches Fieldhouse) and a backend.

**Data.** Collections: `settings` (workspace mode), `sports`, `leagues` (tournament divisions are leagues with a `tour` field), `tours`, `teams`, `games`, `tix` (one document per ticket), plus `roles`, `people`, `incidents`, `fa`, `waivers` and `quizzes` for intramurals. `settings`, `tours`, `leagues`, `sports` and `roles` are writable by admins only.

**Third-party code.** QR codes are drawn with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 by Kazuhiko Arase (MIT license), inlined in `index.html`.

## Roadmap ideas

- Standalone hosting with public tournament pages, so fans and coaches need no account
- Real payments for entry fees and tickets
- A native staff app that scans ticket QR codes with the phone camera
- Live game pages: a scorekeeper screen for points, rebounds and assists by jersey number, then court cameras feeding the same screen
- Post-tournament team and player stat dashboards
- Rainout and schedule-change notifications
- Sign-in with school accounts (SSO) for intramurals
