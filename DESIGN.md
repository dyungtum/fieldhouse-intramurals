# Fieldhouse design rules

How Fieldhouse should look and feel. **Read this before building or changing any screen.** It is written for people and for AI coding assistants alike. Match these rules instead of inventing new colors, fonts or components.

The visual reference is [`docs/style-guide.png`](docs/style-guide.png). Where the picture and this file disagree, this file wins.

## The feel

Game night at a gym: a dark navy arena, bright orange energy, clean white cards. Confident and sporty, never cluttered. Score and team names are the heroes. Everything else stays quiet.

**Every game looks like a broadcast.** The two teams light the screen: their colors, their crests, their score. The rest of the page is plain, so the games are what you see.

## Show less first

A person should know what a screen is for, and what to press, within a second. Fieldhouse has a lot of features. Most of them wait one tap away instead of all standing on the screen at once.

- **One screen answers one question.** Put that answer first and biggest: the score, the next game, what needs attention.
- **One main action, at most two others.** Anything more goes in a **More menu** (below). Things people press many times in a game, such as Make and Miss, always stay out.
- **One visible button per row.** The row itself opens the thing. Other row actions go in a three-dot More menu at the end of the row.
- **One line of filters.** Show the filter people use most. Put the others in one More menu or fold-out named "Filters," and show how many are on.
- **One line of secondary text.** Join at most three short facts with a middle dot. Don't repeat what the heading, the badge or the section already says.
- **Color and labels only when they tell things apart.** With one pool, leave out the pool color, its key and its name on every row.
- **Long sections fold away.** Use `<details data-keep-open><summary>…</summary>…</details>`, named for what's inside. The chevron comes from `shell.css`. Don't add your own.
- **Nothing gets lost.** Hide a feature one level down, never two, and never remove it. A price, a deadline that blocks someone, an error and an unpaid balance always stay in view.
- **Go deeper.** A screen with a lot of data shows one picture and one list. The charts, breakdowns and 3D replays wait underneath in closed rows under the heading "Go deeper." Gamecast and Quick play both work this way.
- Underlined text is for links inside sentences. An action is always a button or a menu item.

## Colors

Use the CSS variables, never raw hex codes, so light and dark mode both work. They are all defined once, in `:root` at the top of `assets/fieldhouse.css`. `assets/styles.css` holds the shared controls that use them.

| Name | Hex | Variable | Use it for |
|---|---|---|---|
| Stadium | `#0C1628` | `--stadium` | The top bar, event headers, scoreboards. Looks the same in light and dark mode. |
| Orange | `#FF6035` | `--brand` | The brand accent: the selected tab underline, the logo, and the **one** button that gets someone playing or in the door (Start, Shoot again, Buy tickets, Register a team). |
| Home | `#2262E9` | `--home` | The home team (left side of a scoreboard). |
| Away | `#DB334D` | `--away` | The away team (right side of a scoreboard). |
| Ink | `#111B2C` | `--ink` | Main text. |
| Secondary | `#586578` | `--mut` | Labels, hints, supporting text. |

**Surfaces**

| | Light | Dark | Variable |
|---|---|---|---|
| Page background | `#F2F4F8` | `#0A101C` | `--bg` |
| Cards | `#FFFFFF` | `#131D2D` | `--card` |
| Lines and borders | `#E0E5EC` | `#2B374B` | `--line` |

**Status colors:** `--ok` (green) for Paid, done and success. `--bad` (red) for errors, Unpaid and warnings that block something. `--warn` (amber) for something that needs attention but blocks nobody yet. `--hot` for urgent attention, such as LIVE.

**Quiet fills:** `--track` (segmented controls, neutral badges, row hover), `--raised` (the selected segment), `--field-line` (field borders), `--focus` (the focus ring; dark bands set it to white).

Rules:
- Orange is for attention, not decoration. Don't use it for large backgrounds or body text.
- Home blue and Away red only mean "home team" and "away team." Don't reuse them for other meanings.
- **Team colors** light a game or a team: `matchColors(home, away)` in `src/identity.js` sets `--c1` and `--c2` from the crests. Use them only on the stage, a live game card, a followed team and the team band, always as `--f1` and `--f2`, which are dark enough for white text on any crest color. Charts, courts and the scoring panel keep Home blue and Away red, where a color has to mean a side.
- Red only means something is wrong or live. Never use it for a normal button.

**Schedule colors** (`TCOL` in `src/app.js`): each division gets its own color on schedule cards. In a one-division tournament the color shows the pool instead. Pool games are light, tinted cards. Bracket games are dark cards with a trophy. Always pair the color with a label, and keep the key above the schedule. These colors avoid orange, home blue, away red and status green on purpose.

**Brackets** use the same page, card and line colors as the rest of the app, so they follow light and dark mode. They stand on the page, and every game in them is a card. The champion's card is a field of their team color with the trophy on the dark end. Gold (or silver for a Silver bracket) marks only the winner's path and the champion.

## Typography

| Font | Weights | Use it for |
|---|---|---|
| **Barlow Condensed** (`--display`) | Bold 700 (Semibold 600 at most) | Page titles (`h1`), event titles, scores, team names on scoreboards, and every heading: page, block, card and dialog. All of these are uppercase. |
| **Inter** (`--sans`) | Regular 400, Semibold 600 | Everything else: navigation, tables, forms, buttons, body text. |

Rules:
- Every heading speaks with one voice, Barlow Condensed: 44px for a page, 30px for a block, 28px for a dialog, 24px for a card. A row's title, a form label, a tab and a full sentence, such as the unit's status, use Inter.
- Body text is 15px. Never go below 13px for anything a person has to read.
- Score numbers use tabular figures (`font-variant-numeric: tabular-nums`) so they don't jump as they change.
- Both fonts are bundled in `assets/fonts`. Don't load fonts from the internet.

## Buttons

| Kind | Class | Looks like | Use it for |
|---|---|---|---|
| Primary | `pri` | Navy (`--action`), white text | The main next step on a screen: Save, Next, View schedule. |
| Go | `pri` in an event header, on a tournament card or in Quick play | Orange, dark text | Buy tickets, Register a team, Pay for tickets, Start, Make, Shoot again. One per area. |
| Secondary | `btn` | White, thin border | Other actions: Share, Back, Edit. |
| Quiet | `ghost` | Text only, tinted on hover | Low-priority actions: Cancel, Decline, Show all. |
| Destructive | add `dan` | Red text | Remove, Delete, Leave. With `btn` when it stands alone, `ghost` beside other buttons. |

Add `sm` for a button inside a row. Links that act as buttons (`<a class="btn">`) take the same classes and look identical.

Rules:
- One primary button per area. If two buttons compete, one becomes secondary.
- Button text is a short verb phrase: "Record payment," not "Click here."
- An icon goes before the text, with a small gap (`gap: 8px`).
- A destructive action asks for confirmation or offers Undo. Use Undo (`toast(message, undo)`) when it can be put back in one step. Use `confirmM` when it can't, name the thing ("Delete Winter Open?") and repeat the verb on the button ("Delete league").

## Navigation, tabs and switches

There are four patterns. Don't add a fifth.

| Pattern | Class | Use it for |
|---|---|---|
| Main navigation | `.tabbar` (`#nav`) | The sections of the app. Text tabs in the top bar on a computer. On a phone, a bar at the bottom with an icon and a word each. |
| Text tabs with a 3px orange underline | `.league-tabs`, `.tour-tabs`, `.match-tabs`, or any strip with `data-tabs` | Moving between sections of a league, a tournament or a game. |
| Segmented control | `.seg` | Changing what the same screen shows: a filter, a view, which of your teams. |
| More menu | `moreMenu()` in `src/menu.js` | Actions people need less often. It drops down on a computer and slides up from the bottom on a phone. |

- Every role gets the same places in the same order: Home, Games, Tournaments (or Leagues), Quick play. A league adds My team or People before Quick play. Never more than five, and never a More button in the bar.
- **Home** answers "what matters now?" The stage shows the live or next game with the one main button. Below it: the teams someone follows (or a row of crests to pick from), three games under Up next, three under Latest scores, and the tournaments as posters.
- **On a phone the top bar carries the page's name** (`nameBar()` in `src/app.js`), so the page doesn't spend a line on it. The bottom bar is light and the current place has a filled orange icon.
- **A page inside a place keeps that place lit.** A game sits inside Games, so Games stays underlined and the page has a "‹ Games" link at the top. Tapping a place always opens its list, not the last thing you had open there.
- **Setup and records live in the account menu:** Staff, Settings and Player history. They are pages people need now and then, so they don't take a place in the bar.
- **Games are listed by day.** The day is the heading (Tomorrow, then the date), so a card only says the time and the court.
- Two views of the same list are a `.seg` beside the page title, such as Schedule and Results, or Schedule and Standings.
- An event introduces itself with artwork, dates and sign-up buttons on its first tab and Event info. On the other tabs the header shrinks to the name (`.tour-heading.compact`).
- On a phone or tablet, live scoring is its own tab. Stats never stack under the scoring panel.
- Section tabs stay tabs on a phone. They scroll sideways, the current one is always in view, and a fade marks the side that has more.
- `moreMenu(items, options)` takes a list such as `{act: 'gdShare', icon: 'share', label: 'Share game'}`. Write each item as a short verb phrase. Put a destructive one last, after `'-'`, with `danger: true`. Name the menu for screen readers: `{name: 'More actions for Court 1'}`.
- Moving to another section goes through the browser history, so Back and Forward work.
- Selected tabs use `aria-selected` or `aria-current`. Selected segments use `aria-pressed`.

## Lists are rows

People and teams are rows in a card, not a table of labels. Games, leagues and tournaments are cards of their own (see Layout and cards).

- Use `<ul class="rows">`. Each row has a crest or nothing, a name (`.who-name`), one line of secondary text (`.sub-line`), and at the right (`.row-end`) the number, status or button that matters.
- If a row opens something, the whole row is tappable: put one `<button class="row-open" aria-label="…">` first in the row and `goIcon()` last. Other buttons in the row still work.
- Short label and value pairs, such as league settings, use `<dl class="facts">`.
- Real tables are for numbers people compare down a column, such as standings.

## Badges (pills)

Small rounded labels for status: `<span class="pill ...">`.

| Badge | Class | Example |
|---|---|---|
| Live | `pill hot` | ● LIVE |
| Good | `pill ok` | Paid |
| Problem | `pill bad` | Unpaid |
| Partial | `pill partial` | Partial · $20 due |
| Neutral | `pill` | Pool play |

Keep badge text to one or two words. Most badges are neutral; save the solid colors for the one that needs action. A badge reports status; it isn't a button. On the dark event header, badges use the see-through light style so they stay readable.

## Icons

- One line-icon set lives in `src/identity.js`. Call it with `icon('name')`.
- Available icons: overview, list, stats, timeline, check, close, people, user, arrow, right, scan, ticket, family, whistle, games, trophy, court, share, pin, lock, play, pause, prev, next, film, rim, expand, download, minus, eye, eyeOff, wifi, pencil, phone, tablet, computer, camera, plus, home, gear, filter, more.
- Icons are 20px and use the text color (`currentColor`). Add a new icon to `identity.js` in the same thin outline style rather than pulling one from another library.

## Keep screens short: info bubbles

Fieldhouse should look clean and professional, so screens don't carry paragraphs of explanation.
- Keep the key fact on screen, as a short heading plus numbers. For example: **Not enough court time** · 19 games needed · 18 court slots · 3 won't fit.
- Put the *why* and *how to fix it* in an **info bubble**: a small ⓘ button right after the heading. It opens on hover, keyboard focus or tap. In code: `infoTip(text, label)`.
- One bubble per heading, a few sentences at most.
- Don't hide things people must act on, such as a warning before a risky action or a price. Those stay on screen.

## Motion

Smooth and quiet. Motion shows where something came from or what changed. It never decorates, and it never makes anyone wait.

- `src/motion.js` runs it after each redraw: a new screen fades up block by block, a new tab only moves its own content, and blocks further down fade up as they scroll into view.
- The orange underline and the raised segment slide to the new choice. Menus, dialogs and fold-outs ease open. A score ticks over when it changes.
- Opening a game carries its two crests from the card to the scoreboard (`crestFlight()` in `src/app.js`, 420 milliseconds). Nothing else flies.
- Keep everything else between 120 and 380 milliseconds, and use `--ease`. Move things 12px at most, except a sheet that comes from the edge of the screen.
- A live update never replays an entrance. Nothing loops, except the LIVE dot and a picture that is waiting for the unit.
- Hover styles go inside `@media(hover:hover)`. On a touch screen they would stick to the last thing tapped.
- With "reduce motion" on, everything appears at once. Check `calm()` before any scripted motion.

## Layout and cards

A page is made of blocks (`block(title, body, more)` in `src/app.js`). The heading stands on the page and the cards sit under it. Never put cards inside a card with its own heading.

- Cards are white with 16px rounded corners and a soft shadow (`--lift`), on the light gray page. Leave 26 to 40px between blocks.
- **The game card** (`gameTile()`, used by `gameRow()` and the schedule) is the only way to show a game in a list: both crests, names and scores, then when and where after a thin line. The winner is ink, the other team is gray. A live game is a small scoreboard: each team on its own color, cut at the slant, with the clock on the dark end. Alone on its row it becomes one wide line.
- **Standings** look the same everywhere: position, crest, name, then wins and losses in the score font. Points are gray. Teams that advance have a green position and a green line under the last one in.
- **Tournament so far** (`matchup()` in `src/game-day.js`) fills a game page before the first play and after a game without stats. It only uses real results.
- **Leaders** (`leaders()` in `src/tournament-stats.js`) are one number on the team's color with the crest on the dark end. They only count finished games, and they say so when teams are tied.
- **One team's page** opens with its band: crest, name, record, then a dark strip of its averages. A number nobody recorded is left out, not shown as a dash.
- **Beside the score chart** a game page shows the score by quarter and a short Team stats card that leads to the full tab.
- **The footer** (`siteFoot()` in `src/app.js`) is for computers only: the mark, the same places as the bar, and the line that says teams and games are samples. It sits at the bottom of short pages.
- **League cards** show the name, the sport and size, the crests of its teams and its stage.
- **A ticket** (`.event-band`) starts with the event's photo and tears off at a dashed line. Checkout and the ticket in the wallet share it.
- **Registering a team** shows its crest and color while the name is typed (`.crest-preview`).
- **The account menu** drops down from its button on a computer, and comes up from the bottom on a phone.
- A list under the heading Final doesn't say "Final" on every card. The time takes that place.
- A table that would hold only dashes isn't shown. Before a team has recorded plays, its Players card is the roster.
- **Posters** (`posterRow()`) show a tournament by its photo, dates and name.
- **Fact cards** (`.fact`) answer one question each on Event info: When, Where, Teams, Format. The Teams card ends with a crest for each team, which opens that team.
- The schedule key only shows in the Courts layout, where color is the only label.
- Tables stack into rows on phones (the `table.stack` pattern).
- Dark bands (event headers, Quick play's first screen) use Stadium with a photo or the court. Text on them is white.
- All of these live in `assets/games.css`.

## Forms, dialogs and messages

- Labels sit above their field. In dialogs `form()` builds them. On a page use `<label class="field">`, or `.field.inline` for a short filter.
- On a phone every dialog comes up from the bottom, as wide as the screen. The plain ones (`src/dialog.js`) can also be pulled down or closed with a tap outside, unless something was typed.
- Pick how many with a − and +, not with a list of Add and Remove buttons. In a form use `bump()`: the number can still be typed.
- A dialog opened from a picture starts with that picture (`.pictured`), with its title on it. Quick play's setup dialogs do this.
- Signing in from a locked tab returns to that game and that tab.
- A dialog with typed changes asks before it closes (`confirmCancel`, `onDraftEscape`).
- Errors say what to fix, right under the field they are about, and move focus there. `presentFormIssue()` and `form()` do this. An error about no single field appears next to the buttons in `.err` with `role="alert"`.
- A long form is split into steps with `stepBars()`: a thin bar for each step, with names on a computer and "Step 2 of 6" on a phone.
- Ask once when the answer is usually the same, such as the same hours every day, and offer to set each one.
- Notices are plain cards with a colored border: `.warn` for "do this soon," `.alert` for "you're blocked." Put the action inside the notice.
- An empty screen (`.card.empty`) says what will show up there and gives the one button that gets things started.
- After an action, `toast()` confirms what happened, in a few words.

## Scoreboard

The stage (`src/stage.js`) is the signature piece. Home, a league's home and every game page open with it, edge to edge.
- Two solid fields, home on the left and away on the right, cut at the slant of the Fieldhouse mark. The dark gap between them holds the period, Final or the start time. The slant is the site's own shape: live cards, team bands and the champion's card use it too.
- Crest, name and score stand in one line on a computer. A phone stacks them, and both teams share the same rows. A name shrinks to fit its longest word and never breaks inside one.
- Text never crosses a slant.
- The score is the biggest thing on the screen, with the red live dot and the period between or under the numbers. A game that hasn't started shows its time there. The losing score is dimmed.
- The scorekeeper's board uses the same two fields in a smaller size, with the event on a dark strip above them.
- A team's dialog and team page open with a `.team-band`: its color, its crest, its name and its record.
- Teams get a default logo from `src/team-logos.js`. A mascot in the name picks the symbol (Wolves, a wolf). Any other name shows its own initials. Never show a letter or mascot that isn't in the team's name.
- **Drawing a new symbol:** flat facets on a 100 by 100 square, lit from the left, in five tones only: white, the accent, the accent in shadow, the dark edge and the field. Give it an outline (`out`) for the dark edge, let it break out of its badge a little, and check it at 24px before you keep it. The badge is a shield, a circle or a hexagon.
- Both names on the stage are the same size, set by the longest word of the two. While a game is live, four small bars under the period show how far along it is.
- A large Barlow Condensed score in the middle, with the LIVE badge and the period (Q2) between the two scores.
- A quiet details line underneath: date and time, court, division.

## Step-by-step guides

Setting up something physical gets the whole screen, not a pop-up form. Use `guide()` in `src/setup.js`.

- One picture, one question, one main button, and a bar that shows how far along you are. The picture shows the real unit. Between steps its parts move. It is never swapped for another picture.
- On a phone the picture is on top and the question sits on a card below it. On a computer they stand side by side. If a phone does the job better, offer a code that opens the guide there.
- When something takes time, the button itself counts down and fills, then becomes ready. Never let someone press ahead into an error.
- Say what is wrong under the field it is about, in one short line. Don't use the browser's own bubbles.
- Name the thing in the person's hands. Don't say "this phone" to someone at a computer.
- On a computer the button sits right under the words, not at the far end of the card.
- If a person can't see the screen at that moment, use sound. If the app can't know that something worked, ask instead of claiming it.

## The court

- `arena()` in `src/arena.js` draws the court from the stands: `full` for a game between two teams, `half` for one basket. Use it to show what just happened. Use the flat court in `src/gamecast.js` for a chart of many shots.
- Show one play at a time. Choosing a row in the play list puts that play on the court, and the buttons for it sit under the court, not in every row.
- Draw a ball's path only from tracked samples. A shot without a track gets a mark and no path.
- The one exception is the likely flight from a shooter to the first tracked sample. It is drawn with dots, never a line, and the words next to it say it is estimated.
- When someone shoots alone their shots are orange. Blue and red stay for two teams.
- Quick play shows your own last session on its first screen. Demo sessions are marked Demo and never count as your last time or your best.
- Quick play opens on the floor itself, with Start shooting beside it. On a computer the floor runs to the edge of the window and is cut at the slant, with the orange bar of the mark along it. The other ways to play are cards with a picture of the court they use. Those pictures never show real or invented shots as results.
- Until a court unit is connected, one of the cards shows its picture and leads to setup. After that a small button on the floor shows its state.
- On a computer the floor is on the left and everything a person presses is on the right. Go deeper only appears once there are shots.
- A pickup game scored by hand has no floor to show, so its scoreboard takes the whole width: two solid fields cut at the slant, with each team's buttons right under its side.
- The end of a session is one dark card: the result, that it was saved, and Shoot again.
- The first shot fills in the page. It never moves the buttons.
- With names, each player gets one row: name, points, two baskets and a miss. Rebound, assist and block are small name chips under the last shot, because they come after it and are often skipped.
- When the camera needs to know who is who, it shows clothes colors and how far away each person stands. Never a photo of anyone.
- When the camera did not see who shot, the page asks. It never fills in a guess.
- The camera's own picture appears only while the hoop is being lined up, with the rim in orange and the floor lines in white on top.
- Quick play uses one giant number that reads from across a driveway, and buttons at least 76px tall for Make and Miss.

## Writing

- Plain words a coach or parent understands. "Registration closes Dec 30," not "Reg. deadline: 12/30."
- Sentence case for headings and buttons ("Record payment"). Uppercase only in Barlow Condensed display text.
- Say what happened and what to do next: "Short by 2 slots. Add courts or hours." Don't stop at "Error."
- Prices always show the dollar sign: $60.
- No em dashes in the interface. Use a period, a comma or a middle dot.

## Accessibility

- Everything that can be clicked can also be reached and used with the keyboard, and shows a visible focus ring.
- Buttons and tap targets are at least 44px tall on phones.
- Text and its background have enough contrast to read in both light and dark mode.
- Don't rely on color alone. Pair a status color with a word, such as "Paid" or "Unpaid."
- Respect "reduce motion" settings for animations.

## Checklist before opening a pull request

- [ ] Colors come from the variables above. No new hex codes.
- [ ] Only Barlow Condensed and Inter are used.
- [ ] At most one orange action per area.
- [ ] Checked in light **and** dark mode, on a phone-width screen and a desktop.
- [ ] New buttons, badges and icons reuse the existing classes.
- [ ] Explanations sit in an info bubble, not in a paragraph on screen.
- [ ] One main action and at most two others are in view. The rest is in a More menu.
- [ ] It still works with "reduce motion" on.
