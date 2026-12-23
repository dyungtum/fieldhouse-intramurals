// Run in Chromium against the static sample data. Scoring writes stay in the test context.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.FIELDHOUSE_TEST_URL || 'http://127.0.0.1:3000/';

async function check(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height }, serviceWorkers: 'block', reducedMotion: 'reduce',
    colorScheme: width === 320 || width === 820 ? 'dark' : 'light'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  const plot = page.locator('.plot');
  const index = async () => Number(await plot.getAttribute('aria-valuenow'));
  // The site opens on Home, with the game that matters most one tap away. Every person gets the same places.
  const places = () => page.locator('#nav button').allInnerTexts();
  const openLead = async () => { await page.goto(base); await page.locator('.lead-game [data-act=gdOpen]').click(); };
  await page.goto(base);
  await page.locator('[data-home] .lead-game').waitFor();
  assert.deepEqual(await places(), ['Home', 'Games', 'Tournaments', 'Quick play']);
  assert.equal(await page.locator('#nav [aria-current=page]').innerText(), 'Home');
  assert.match(await page.locator('.lead-game').innerText(), /Demo live/);
  assert.equal(await page.locator('main .pri:visible').count(), 1, 'one main action on Home');
  await page.locator('#nav [data-id=games]').click();
  await page.locator('[data-games=next] .group-live').waitFor();
  assert.equal(await page.title(), 'Games | Fieldhouse');
  await page.locator('[data-act=gamesView][data-id=done]').click();
  assert.match(await page.locator('[data-games=done]').innerText(), /Final/);
  await page.locator('[data-games=done] [data-act=gdOpen]').first().click();
  await page.locator('#game-scoreboard').waitFor();
  assert.equal(await page.locator('#nav [aria-current=page]').innerText(), 'Games', 'a game sits inside Games');
  await page.locator('.back[data-id=games]').click();
  await page.locator('[data-games=done]').waitFor();
  await page.goBack();
  await page.locator('#game-scoreboard').waitFor();
  await openLead();
  assert.equal(await page.locator('meta[name=fieldhouse-api]').count(), 0, 'Only run against the static demo');
  const end = Number(await plot.getAttribute('aria-valuemax'));
  assert.ok(end > 2);
  const readout = page.locator('.play-reader');
  assert.match(await readout.innerText(), /Last score/);
  assert.doesNotMatch(await plot.getAttribute('data-steps'), /Ellis|Vale/);
  await readout.getByLabel('Previous scoring play').click();
  assert.equal(await index(), end - 1);
  const score = await readout.locator('strong').textContent();
  await page.click('[data-act=gdFlow][data-id=lead]');
  assert.equal(await index(), end - 1);
  assert.equal(await readout.locator('strong').textContent(), score);
  await plot.press('Home');
  assert.equal(await index(), 0);
  assert.equal(await readout.getByLabel('Previous scoring play').getAttribute('aria-disabled'), 'true');
  await readout.getByLabel('Next scoring play').click();
  assert.equal(await index(), 1);
  await plot.press('End');
  assert.equal(await index(), end);
  assert.equal(await readout.getByLabel('Next scoring play').getAttribute('aria-disabled'), 'true');

  // Far down the page the score takes over the top bar. On a phone the navigation stays at the bottom.
  if (width <= 680) {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.locator('.score-away .score-strip').waitFor();
    assert.equal(await page.locator('#nav [data-id=tours]').isVisible(), true);
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('html:not(.score-away)').waitFor();
  }

  // Every role finds the same views in the same order.
  const views = () => page.locator('.match-tabs button').evaluateAll(tabs => tabs.map(tab => tab.dataset.id));
  const order = ['summary', 'plays', 'box', 'teams'];
  await openLead();
  await plot.waitFor();
  assert.deepEqual(await views(), order);
  assert.ok(await page.locator('.gd-page .back[data-id=games]').isVisible());
  assert.ok(await page.locator('[data-act=gdShare]').isVisible());

  await page.goto(base + '?signin=parent&screen=history');
  const history = page.locator('.player-recent button');
  await history.first().waitFor();
  assert.equal(await history.count(), 3);
  for (const game of await history.all()) {
    const points = await game.locator('b').textContent();
    await game.click();
    assert.equal(await game.getAttribute('aria-current'), 'true');
    assert.equal(await page.locator('[data-child-points]').textContent(), points);
  }
  // The linked player's own shots open in 3D, from their own game.
  const chart = page.locator('.player-shots .court-shot:visible');
  assert.ok(await chart.count() > 1);
  await page.locator('.player-shots [data-act=gdReels]').click();
  await page.locator('dialog.fh-replays').waitFor();
  assert.match(await page.locator('.rp-who').innerText(), /Alex Ellis/i);
  await page.locator('dialog.fh-replays [data-close]').click();

  await page.goto(base + '?signin=scorekeeper');
  await page.getByRole('button', {name: 'Keep score'}).click();
  assert.deepEqual(await places(), ['Home', 'Games', 'Tournaments', 'Quick play']);
  const make = page.locator('[data-act=gdRecord][data-id=made]');
  const edit = page.locator('.gd-controls [data-act=gdEdit]:visible');
  await make.waitFor();
  // On a narrow screen scoring is its own tab, with nothing stacked under it.
  const short = width <= 960;
  assert.deepEqual(await views(), short ? ['score', ...order] : order);
  assert.equal(await page.locator('.gd-details').count(), short ? 0 : 1);
  const view = async id => { if (short || id !== 'score') await page.locator(`.match-tabs [data-id=${id}]`).click(); };
  await page.evaluate(() => document.fonts.ready);
  for (const control of [make, edit]) {
    const rect = await control.boundingBox();
    assert.ok(rect.y >= 0 && rect.y + rect.height <= height, 'Scoring action below the fold at ' + width);
  }
  if (width <= 960) {
    await page.click('.gd-compact-ledger');
    await page.locator('.gd-quarter-dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.click('.gd-compact-latest');
    await page.locator('#gd-log-plays').waitFor();
    await page.keyboard.press('Escape');
  }
  if (height >= 700) await page.locator('[data-act=gdJersey]').first().click();
  else await page.selectOption('#gdPlayer', {label:'#12 Alex Ellis'});
  await view('box');
  const pointsFor = name => page.locator('.gd-team-stats tr').filter({hasText:name}).locator('td').first();
  const home = page.locator('#game-scoreboard .home strong');
  const total = Number(await home.textContent());
  const original = Number(await pointsFor('Alex Ellis').textContent());
  const other = Number(await pointsFor('Jordan Vale').textContent());
  await view('score');
  await make.click();
  await home.filter({hasText:String(total+2)}).waitFor();
  await view('box');
  assert.equal(Number(await pointsFor('Alex Ellis').textContent()), original + 2);
  await view('score');
  await edit.click();
  await page.selectOption('#modal [name=person]', {label:'#4 Jordan Vale'});
  await page.selectOption('#modal [name=value]', '3');
  await page.getByRole('button', {name:'Save correction'}).click();
  await home.filter({hasText:String(total+3)}).waitFor();
  await view('box');
  assert.equal(Number(await pointsFor('Alex Ellis').textContent()), original);
  assert.equal(Number(await pointsFor('Jordan Vale').textContent()), other + 3);
  await view('score');
  // The rarer actions share one menu, and focus returns to it.
  const more = page.locator('.gd-controls [data-menu]');
  const choose = async name => {
    await more.click();
    await page.locator('.menu').getByRole('menuitem', {name}).click();
  };
  assert.equal(await page.locator('.gd-page [data-menu]').count(), 1);
  assert.equal(await page.locator('.gd-controls [data-act=gdStatus]:visible').count(), 0);
  for (const [name, title] of [['Adjust team score', 'Adjust team score'], ['Share game', 'Share game'], ['Camera feed', 'Camera feed (test)'],
    ['Record forfeit', 'Record a forfeit'], ['Finish game', 'Finish this game?']]) {
    await choose(name);
    await page.locator('#modal').getByRole('heading', {name: title}).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#modal .sheet').waitFor({state: 'hidden'});
    assert.equal(await more.evaluate(button => button === document.activeElement), true, name);
  }
  // With a leader in the last period, Finish game moves from the menu to the panel. It still asks first.
  await page.selectOption('#gdPeriod', '4');
  assert.equal(await page.locator('.gd-controls [data-act=gdStatus]').count(), 1);
  await page.locator('.gd-controls [data-act=gdStatus]:visible').click();
  await page.locator('#modal').getByRole('button', {name: 'Finish game'}).click();
  await page.locator('.gd-controls').getByRole('button', {name: 'Reopen game'}).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Passed game flow, player history and scoring corrections at ' + width + 'px');
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [width, height] of [[320,568],[390,844],[820,768],[1440,950]]) await check(browser, width, height);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
