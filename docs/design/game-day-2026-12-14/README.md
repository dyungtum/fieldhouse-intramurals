# Game day and tournament review

December 14, 2026 · Baseline [8aaca6d](https://github.com/dyungtum/fieldhouse-intramurals/tree/8aaca6d) · [Charles design references](https://github.com/LemonFace0309/charles-skills/tree/bb17884/skills/design)

## What needs to be fast

Fans need the score and a way to see when the lead changed. Officials need to correct a basket while watching the court. Families need to distinguish games from different tournaments. Coaches need the entry fee and deadline before they start registering.

The previous summary repeated the featured matchup in the fixture list and put the chart below a wide quarter table. The tournament page repeated registration controls. Small-screen scoring separated the game total from the correction controls.

## Layout trials

Three desktop layouts used the same live sample game.

- A full-width arena above the chart, with quarter scores and other games beside it, kept the score and the lead change visible together. This became the layout. Phones put the chart first and stack the quarter table below it.
- Putting quarters above a narrower arena made period comparisons fast but pushed the teams down the page.
- A horizontal strip of fixtures above the chart repeated the current game and reduced space for the selected play.

The graph uses the team colors from the arena, with a circle and square to distinguish the lines. The scoreboard keeps the live total while the chart shows the selected basket. Arrow buttons, a pointer and keyboard controls reach the same scoring plays. Changing between score and lead keeps the selection. Only team totals and scoring actions appear on the public chart.

## Shared decisions

- Keep stadium navy, the existing photography and crests, Inter for controls and Barlow Condensed for event titles and scores. Keep orange for the primary action and selected details. Color measurement on the light game view showed the neutral reading surface and navy arena dominating, with blue and red concentrated on the teams.
- Use words for registration, availability and saved schedules. Remove decorative status lights. Retain marks that encode data such as the shot attempts and team keys.
- Put the live score or remaining team capacity in the directory. Show the price and deadline with one registration action on the event page. Keep the schedule, court view, staff tools, ticketing and demo checkout.
- Show up to five recent non-forfeit games as selectable bars in the linked player profile. Keep the complete game list and individual tournament records.
- Use a 180 ms entrance for newly opened sheets. Replacing dialog content skips the entrance. Respect reduced motion and keep the scorekeeper's feedback immediate.

## Independent screenshot review

One round on the first redesign, before corrections. The reviewer gave design 8.8, usability 7.7, creativity 7.9 and content 8.1, for a weighted **8.2/10**. The strongest detail was the continuity between the arena, team identities and chart. The biggest issue was the distance between the live score and Edit on a small screen.

We moved the latest play and Edit directly beneath the compact scoreboard up to 960 px, put quarter scores behind the period button and separated Finish game from Edit. We restored the live-game arrow at 320 px, shortened the unassigned option, kept the court number together, expanded tablet team targets and distinguished Last score from Last play. No second rating was taken.

## Verification and limits

- Node tests cover scoring, scheduling, access and the public chart. The Chromium demo check exercises the timeline, linked history, score entry and correcting both shooter and value at 320, 390, 820 and 1440 px. The guest check covers entry and checkout.
- Captured 31 desktop and 31 mobile states for comparison. Checked long team names, three-digit scores, keyboard access, loading and retry, saved schedules offline and reduced motion. Automated axe checks covered 13 views at four viewport and theme combinations.
- These checks use browser emulation. Physical phones, courtside glare, screen reader announcements and timing with a working scorekeeper still need field testing. The prototype retains its existing local demo storage and account behavior.
