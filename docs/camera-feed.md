# Camera feed: sending plays from the court cameras

This is where the court cameras plug into Fieldhouse. A play sent here goes into the same scorebook as the scorekeeper screen, so the score, box score, team stats and the **Gamecast court view** all update right away.

> For a physical camera, follow the [Pi installation and court validation guide](court-device.md). The hosted scorebook uses durable event IDs, staff review and a private worker bridge. The browser API below is a separate manual test tool. The demo passwords only work on the static demo. Do not run simulated plays against an official game.

## Quick start

1. Open a game page signed in as a scorekeeper, for example:
   `https://fieldhouse.duncany12.workers.dev/?signin=scorekeeper&game=demo-pool-second`
2. Either:
   - click **Camera feed** (top right), paste plays (one JSON object per line) and click **Send plays**, or **Simulate 5 plays**; or
   - open the browser console and use `Fieldhouse.camera`:

```js
Fieldhouse.camera.games()                    // games you can send to: id, teams, time, court, status
Fieldhouse.camera.roster('demo-pool-second') // jersey numbers and names for both teams
Fieldhouse.camera.send('demo-pool-second', {
  team: 'home', jersey: '12', event: 'shot', points: 3, made: true, x: 70.5, y: 12,
})                                           // → { ok: true, play: 40, score: '25–20' }
Fieldhouse.camera.simulate('demo-pool-second', { count: 10, every: 1500 }) // fake camera plays
```

3. Open the **Gamecast** tab on the game page (or add `&section=gamecast` to the link). The newest shot plays out: the ball flies from the spot and goes in or bounces off. **Go deeper → Shot chart** shows every shot.

## Play format

| Field | Required | Values |
|---|---|---|
| `team` | yes | `"home"` or `"away"` |
| `event` | no (default `"shot"`) | `"shot"`, `"rebound"`, `"assist"` |
| `jersey` | for rebounds and assists | Jersey number as text, e.g. `"12"`. Matched against the team's roster. A shot with an unknown or missing jersey is saved as a team shot. |
| `points` | shots | `1`, `2` or `3` |
| `made` | shots | `true` or `false` |
| `x` | no | Feet along the court, **0–94**, measured from the **left baseline** as seen from the scorer's table |
| `y` | no | Feet across the court, **0–50**, measured from the **scorer's table sideline** |
| `period` | no | Quarter number (1–4, 5+ for overtime). Defaults to the game's current period; a higher number moves the game to that period. |

Rules the feed applies:
- If the game isn't live yet, the first play opens it for scoring.
- Plays from the feed are marked `source: "camera"`. The scorekeeper can still edit or remove them on the scorekeeper screen.
- Plays without `x`/`y` still count. They just don't get a dot on the court.
- Bad input is rejected with a plain message, such as "points must be 1, 2 or 3."

## Court coordinates

```
 y=50 ┌──────────────────────────────┬──────────────────────────────┐
      │                              │                              │
      │ ◯ basket (5.25, 25)          │          basket (88.75, 25) ◯│
      │                              │                              │
 y=0  └──────────────────────────────┴──────────────────────────────┘
     x=0                           x=47                           x=94
                    (scorer's table along this side)
```

- The baskets are at (5.25, 25) and (88.75, 25).
- The free-throw lines are at x = 19 and x = 75.
- The 3-point arc is 23.75 ft from the basket, and 22 ft in the corners.
- Teams switch baskets at halftime. Send where the play **really** happened, and the Gamecast draws it there.

## Where the code is

- `src/app.js`: the `CAMERA FEED` block (`Fieldhouse.camera`) and the **Camera feed** test panel (`A.cameraTest`).
- `src/scoring.js`: `spot` and `source` on plays, with validation (`COURT`, `spotFrom`).
- `src/game-day.js`: `gamecast()`, the Gamecast page. `src/arena.js` draws its court.
- `data/prototype.json`: the sample games have camera spots on every shot.
