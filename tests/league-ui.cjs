// Optional browser regression check for campus leagues: a player, an official and an organizer each finish a real job.
// Run against the static demo, never the hosted API. Everything stays in a throwaway browser profile.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.FIELDHOUSE_TEST_URL || 'http://127.0.0.1:3000/';
const shots = process.env.FIELDHOUSE_SHOTS;
const coRec = 'demo-corec-volleyball';
const names = { morgan: 'demo-player', sam: 'league-sam', casey: 'demo-official' };

async function check(browser, width, height, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

  const dialog = page.locator('#modal');
  const main = page.locator('#main');
  const toast = text => page.locator('#toast:not([hidden])').filter({ hasText: text }).waitFor();
  let count = 0;
  // Every stop on the way must fit the screen, sideways, page and dialog alike.
  const fits = async name => {
    const over = await page.evaluate(() => {
      const sheet = document.querySelector('#modal:not([hidden]) .sheet');
      return [document.documentElement.scrollWidth - innerWidth, sheet ? sheet.scrollWidth - sheet.clientWidth : 0];
    });
    assert.ok(over[0] <= 0 && over[1] <= 0, `${name} runs off the side at ${width}px: ${over}`);
    if (shots) await page.screenshot({ path: `${shots}/${String(++count).padStart(2, '0')}-${name}-${width}-${colorScheme}.png` });
  };
  const go = async id => {
    // Standings is the second view of Games, and Settings is in the account menu. Everything else is in the bar.
    const inGames = ['schedule', 'standings'].includes(id), setup = id === 'wset';
    if (setup) {
      await page.click('.top [data-act=switchRole]');
      await dialog.locator(`[data-act=gdMenuTab][data-id=${id}]`).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#nav [aria-current=page]').count(), 0);
    } else {
      await page.locator(`#nav [data-id=${inGames ? 'schedule' : id}]`).click();
      if (inGames) await main.locator(`.games-heading [data-id=${id}]`).click();
      const current = page.locator('#nav [aria-current=page]');
      assert.equal(await current.getAttribute('data-id'), inGames ? 'schedule' : id);
      // The current place has to be on screen, and there are never more than five.
      const box = await current.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width + 1, `The ${id} tab is out of view at ${width}px`);
      assert.ok(await page.locator('#nav button').count() <= 5);
    }
    await fits(id);
  };
  const account = async key => {
    await page.click('.top [data-act=switchRole]');
    const row = dialog.locator(`[data-act=switchAccount][data-id="${names[key]}"]`);
    // An organizer's demo accounts sit in a fold below the workspace.
    const fold = dialog.locator('summary', { hasText: 'Switch demo account' });
    if (await fold.count()) await fold.click();
    if (!await row.isVisible()) await dialog.getByRole('button', { name: 'Campus leagues' }).click();
    await fits('account');
    await row.click();
    await toast('Switched to');
  };
  // Opens the More menu that holds an action, then presses the action. Only one menu on the page may hold it.
  const fromMenu = async act => {
    await main.locator('.more', { has: page.locator(`.more-items [data-act=${act}]`) }).locator('[data-menu]').click();
    await page.locator(`.menu [data-act=${act}]`).click();
    await page.locator('.menu').waitFor({ state: 'detached' });
  };
  const signWaiverAndQuiz = async () => {
    await dialog.getByRole('heading', { name: /Waiver/ }).waitFor();
    await dialog.locator('input[type=checkbox]').check();
    await dialog.locator('input:not([type=checkbox])').fill('Practice Signature');
    await fits('waiver');
    await dialog.locator('.pri').click();
    await dialog.getByRole('heading', { name: /Rules quiz/ }).waitFor();
    // Submitting early says what's missing instead of failing silently.
    await dialog.locator('#qs').click();
    assert.match(await dialog.locator('#ferr').innerText(), /Answer every question/);
    for (const question of await dialog.locator('[data-q]').all()) await question.locator('input[value="0"]').check();
    await fits('quiz');
    await dialog.locator('#qs').click();
  };
  const league = id => main.locator(`[data-act=openL][data-id="${id}"]`);
  // The Leagues tab returns to the league that was open, or to the list.
  const openLeague = async id => {
    await page.locator('#league-title').or(league(id)).first().waitFor();
    if (await league(id).count()) await league(id).click();
    await page.locator(`[data-league="${id}"]`).waitFor();
  };

  /* ---------- player ---------- */
  await page.goto(new URL('?signin=morgan', base).href);
  await page.locator('[data-campus-home]').waitFor();
  assert.equal(await page.locator('meta[name=fieldhouse-api]').count(), 0, 'Only run against the static demo');
  await fits('home');
  await go('leagues');
  await main.locator(`[data-act=newTeam][data-id=${coRec}]`).click();
  await signWaiverAndQuiz();
  await dialog.locator('[name=name]').fill('Net Gains');
  await dialog.locator('form .pri').click();
  await page.locator('#campus-team-title', { hasText: 'Net Gains' }).waitFor();
  await fits('new-team');

  // A half-typed form asks before it closes.
  await fromMenu('editTeam');
  await dialog.locator('[name=name]').fill('Something else');
  await page.keyboard.press('Escape');
  await dialog.getByRole('heading', { name: 'Discard these changes?' }).waitFor();
  await dialog.getByRole('button', { name: 'Discard changes' }).click();
  await dialog.waitFor({ state: 'hidden' });
  // Closing a dialog that came from a menu puts focus back on the menu's button.
  assert.equal(await page.evaluate(() => document.activeElement.matches('.campus-team-head [data-menu]')), true);

  await main.locator('[data-act=invite]').click();
  await dialog.locator('#pq').fill('sam');
  await dialog.locator('.pick').first().click();
  await toast('Invited Sam');
  await main.locator('[data-act=uninvite]').click();
  await toast('canceled');
  await page.locator('#toast .toast-undo').click();
  await main.locator('[data-act=uninvite]').waitFor();

  // Back and forward step through the places just visited.
  await go('standings');
  await page.goBack();
  await main.locator('.games-heading [data-id=schedule][aria-pressed=true]').waitFor();
  await page.goBack();
  await page.locator('#campus-team-title').waitFor();
  await page.goForward();
  await page.goForward();
  await main.locator('.games-heading [data-id=standings][aria-pressed=true]').waitFor();

  await account('sam');
  await page.locator('#campus-invites-title').waitFor();
  await fits('invitation');
  await main.locator('[data-act=acceptInv]').click();
  await signWaiverAndQuiz();
  await toast('You joined Net Gains');
  assert.match(await main.locator('.rows').first().innerText(), /Morgan[\s\S]*Sam/);
  await fromMenu('leaveTeam');
  await dialog.getByRole('heading', { name: 'Leave Net Gains?' }).waitFor();
  await page.keyboard.press('Escape');

  await account('morgan');
  await go('team');
  await main.locator('[data-act=openTeam]', { hasText: 'Net Gains' }).click();
  await main.locator(`[data-act=member][data-p="${names.sam}"]`).click();
  await fits('member');
  await dialog.locator('[data-act=kick]').click();
  await dialog.getByRole('button', { name: 'Remove player' }).click();
  await toast('was removed');

  /* ---------- official ---------- */
  await account('casey');
  await page.locator('#official-work-title').waitFor();
  await fits('my-games');
  const pickup = main.locator('[data-act=pickup]').first();
  const picked = await pickup.getAttribute('data-id');
  await pickup.click();
  await toast('Game assigned to you');
  await main.locator(`[data-act=sheet][data-id="${picked}"]`).click();
  await fits('game-sheet');
  await dialog.locator('#st').selectOption('final');
  await dialog.locator('#hs').fill('44');
  await dialog.locator('#as').fill('40');
  await dialog.locator('#spH').selectOption('5');
  await dialog.locator('#spA').selectOption('4');
  // The league requires check-in, so a result without one is refused and the sheet says why.
  await dialog.locator('#sv').click();
  await dialog.locator('#ferr', { hasText: /Check-ins needed/ }).waitFor();
  for (const roster of await dialog.locator('#game-sheet-rosters .game-roster').all()) {
    for (const box of (await roster.locator('[data-ci]:enabled').all()).slice(0, 4)) await box.check();
  }
  await dialog.locator('#sv').click();
  await dialog.getByRole('button', { name: 'Save result' }).click();
  await dialog.waitFor({ state: 'hidden' });
  const result = main.locator('.tile', { has: page.locator(`[data-act=sheet][data-id="${picked}"]`) });
  assert.match(await result.innerText(), /44[\s\S]*40/);
  await fits('result-posted');
  await go('standings');

  /* ---------- organizer ---------- */
  await page.goto(new URL('?signin=organizer', base).href);
  await page.locator('.top [data-act=switchRole]').click();
  await fits('account-menu');
  await dialog.locator('[data-act=setMode][data-id=im]').click();
  await page.locator('[data-campus-overview]').waitFor();
  await fits('organizer-home');
  await main.locator('[data-act=setup]').click();
  const step = async (n, fill) => {
    await dialog.locator(`.wz [data-step="${n}"][aria-current=step]`).waitFor();
    await fill?.();
    await fits('wizard-' + (n + 1));
    await dialog.locator('footer .pri').click();
  };
  const choose = (key, value) => dialog.locator(`[data-w=${key}][value="${value}"]`).check();
  await step(0, () => dialog.locator('[data-w=name]').fill('Winter Open'));
  await step(1, async () => { await choose('format', 'both'); await choose('useSlots', 0); });
  await step(2);
  await step(3, async () => { await choose('limitTeams', 0); await choose('hasMin', 0); });
  await step(4, () => choose('requireCheckin', 0));
  await step(5, () => choose('waiverMode', 'none'));
  await step(6, () => choose('quizOn', 0));
  await step(7);
  await page.locator('#league-title', { hasText: 'Winter Open' }).waitFor();
  const id = await main.locator('[data-league]').getAttribute('data-league');
  await fits('new-league');

  for (const [player, name] of [['morgan', 'Fast Break'], ['sam', 'Second Half']]) {
    await account(player);
    await go('leagues');
    await main.locator(`[data-act=newTeam][data-id="${id}"]`).click();
    await dialog.locator('[name=name]').fill(name);
    await dialog.locator('form .pri').click();
    await page.locator('#campus-team-title', { hasText: name }).waitFor();
  }

  await page.goto(new URL('?signin=organizer', base).href);
  await page.locator('.top [data-act=switchRole]').click();
  if (await dialog.locator('[data-act=setMode][data-id=im][aria-pressed=true]').count()) await page.keyboard.press('Escape');
  else await dialog.locator('[data-act=setMode][data-id=im]').click();
  await go('manage');
  await openLeague(id);
  const section = async name => { await page.locator('#league-tab-' + name).click(); await fits('league-' + name); };
  await main.locator('[data-act=teamInfo]').first().click();
  await fits('team-details');
  await page.keyboard.press('Escape');
  await section('sched');
  await main.locator('[data-act=genRR]').first().click();
  await fits('generate');
  await dialog.locator('form .pri').click();
  await toast('Scheduled 1 new game');

  // Correct a result: the first score is wrong, the second is what counts.
  const game = main.locator('.tile [data-act=sheet]').first();
  for (const [home, away] of [[30, 28], [30, 38]]) {
    await game.click();
    await dialog.locator('#st').selectOption('final');
    await dialog.locator('#hs').fill(String(home));
    await dialog.locator('#as').fill(String(away));
    await dialog.locator('#sv').click();
    const early = dialog.getByRole('button', { name: 'Save result' });
    await Promise.race([early.waitFor(), dialog.waitFor({ state: 'hidden' })]);
    if (await early.count()) await early.click();
    await dialog.waitFor({ state: 'hidden' });
    await main.locator('.tile', { hasText: new RegExp(`${home}[\\s\\S]*${away}`) }).first().waitFor();
  }

  await section('post');
  await main.locator('[data-act=preset][data-k=all]').click();
  await main.locator('[data-act=schedBracket]').first().click();
  await fits('bracket-times');
  await dialog.locator('#sv').click();
  await toast('game times saved');
  await main.locator('[data-act=seedAll]:enabled').first().click();
  await fits('seed');
  await dialog.locator('#ok').click();
  await dialog.waitFor({ state: 'hidden' });
  const bracket = await main.innerText();
  assert.match(bracket, /Fast Break/);
  assert.match(bracket, /Second Half/);
  await fits('bracket');
  await section('settings');
  const slots = main.locator('details', { hasText: 'Weekly time slots' });
  await slots.locator('summary').click();
  await slots.locator('[data-act=addSlots]').waitFor();
  await fits('league-slots');

  // Suspend a player, then clear the suspension.
  await go('people');
  await main.locator('[data-act=pv][data-id=susp]').click();
  await main.locator('[data-act=addSusp]').click();
  await dialog.locator('#pq').fill('morgan player');
  await dialog.locator('.pick').first().click();
  await dialog.locator('[name=games]').fill('2');
  await dialog.locator('[name=note]').fill('Practice entry');
  await dialog.locator('form .pri').click();
  await toast('suspended for 2 games');
  await fits('discipline');
  await main.locator('[data-act=lift]').click();
  await dialog.getByRole('button', { name: 'Clear player' }).click();
  await toast('is cleared to play');
  await main.getByText('No one is suspended.').waitFor();
  await main.locator('[data-act=pv][data-id=staff]').click();
  await fits('officials');
  await go('schedule');
  await go('wset');

  // Deleting the league takes its teams and games with it.
  await go('manage');
  await openLeague(id);
  await section('settings');
  await fromMenu('delLeague');
  await fits('delete-league');
  await dialog.getByRole('button', { name: 'Delete league' }).click();
  await toast('was deleted');
  assert.equal(await league(id).count(), 0);

  assert.deepEqual(errors, []);
  await context.close();
  console.log(`Passed player, official and organizer league journeys at ${width}px (${colorScheme})`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, 390, 844, 'light');
    await check(browser, 1440, 900, 'dark');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
