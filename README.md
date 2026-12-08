# Fieldhouse Intramurals

A free, ad-free platform for running college intramural sports: an alternative to tools that cover their costs with ads.

Fieldhouse has three roles:

- **Admins** set up sports and leagues, schedule games, run playoffs and handle discipline.
- **Officials** check players in, enter scores and log incidents.
- **Players** build teams, sign waivers and follow their schedule and standings.

## Features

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

- `db`: the shared, real-time league database
- `user`: sign-in and names
- `assets`: uploaded PDFs

Opening the file directly in a browser, or on GitHub Pages, shows a message saying the league database isn't available. To run it standalone, swap those three capabilities for your own backend (for example Firebase or Supabase for data and auth, plus file storage for uploads). Everything else is plain HTML, CSS and JavaScript with no build step.

## Roadmap ideas

- Sign-in with school accounts (SSO) on a standalone backend
- Rainout and schedule-change notifications
- Online payment of league fees
- Admin view of rules quiz scores
- A pool of referees that local youth and adult leagues can book
