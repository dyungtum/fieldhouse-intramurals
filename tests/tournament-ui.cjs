// Optional browser check of tournament mode: a director, a coach, a fan and the door, on a phone and a desktop.
// Run against the static demo, never the hosted API. Everything it creates stays in its own throwaway browser.
// FIELDHOUSE_TEST_URL=http://127.0.0.1:3000/ node tests/tournament-ui.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.FIELDHOUSE_TEST_URL || 'http://127.0.0.1:3000/';
const river = '?event=demo-river-city';
const classic = '?event=demo-hoops-classic';
const event = 'Lakeside Winter Shootout';

const dayFromNow = days => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('en-CA');
};

async function check(browser, { name, width, height, colorScheme }) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

  const visit = async query => {
    await page.goto(new URL(query, base).href);
    await page.locator('#main h1').waitFor();
  };
  // Nothing may scroll sideways: not the page, and not the sheet on top of it.
  const fits = async where => {
    const wide = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.sheet, .sheet .form-scroll, .schedule-builder-body')]
      .filter(box => box.scrollWidth > box.clientWidth + 1).map(box => `${box.className || box.tagName} ${box.scrollWidth} > ${box.clientWidth}`));
    assert.deepEqual(wide, [], `${where} is wider than ${width}px`);
  };
  const closed = () => page.locator('#modal').waitFor({ state: 'hidden' });
  // Actions people need less often sit in a More menu. Open it, then press the one that is wanted.
  const fromMenu = async (menu, item) => {
    // A scroll closes an open menu, so bring its button into view first.
    await page.locator(menu).scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.click(menu);
    await page.locator(`.menu [role^=menuitem]${item}`).click();
    await page.locator('.menu-layer:not([inert])').waitFor({ state: 'detached' });
  };
  const openTab = async key => {
    if (await page.locator(`#tour-tab-${key}`).isVisible()) await page.click(`#tour-tab-${key}`);
    else await fromMenu('.tour-tabs-more', `[data-tab=${key}]`);
    await page.locator(`#tour-tab-${key}[aria-selected=true]`).waitFor();
    await fits(`The ${key} tab`);
  };
  const focused = selector => page.waitForFunction(query => document.activeElement?.matches(query), selector);
  const toast = async (pattern, undo) => {
    await page.waitForFunction(source => new RegExp(source).test(document.querySelector('#toast:not([hidden])')?.textContent || ''), pattern.source);
    if (undo) await page.click('#toast .toast-undo');
  };
  // A toast can land a frame before the list redraws.
  const settles = async expected => {
    for (let i = 0; i < 30 && JSON.stringify(await rows()) !== JSON.stringify(expected); i++) await page.waitForTimeout(100);
    assert.deepEqual(await rows(), expected);
  };
  const rows = () => page.locator('.court-agenda-game').evaluateAll(games => games.map(game => game.innerText.replace(/\s+/g, ' ')).sort());

  /* ---- Director: create, fill, schedule, change, score, seed, finish ---- */
  await visit('?screen=tournaments&signin=organizer');
  await fits('The tournament list');
  await page.click('[data-act=tNew]');
  await page.click('[data-x=next]');
  await focused('[data-k=name]');
  assert.equal(await page.innerText('.field-err'), 'Name the tournament.', 'the error sits under its field');
  await page.fill('[data-k=name]', event);
  await page.fill('[data-k=city]', 'Lakeside, IL');
  await page.fill('[data-k=start]', dayFromNow(0));
  await page.fill('[data-k=end]', dayFromNow(1));
  await page.click('[data-x=next]');
  // Courts come first, so the Divisions step can show how much of them each team limit uses.
  await page.fill('[data-vn="0:name"]', 'Lakeside Gym');
  await page.fill('[data-vn="0:courts"]', '3');
  assert.equal(await page.locator('.field-err').count(), 0);
  // The buttons land on round numbers, and typing still works.
  await page.fill('[data-k=gameLen]', '52');
  await page.locator('.court-time [data-bump="5"]').click();
  assert.equal(await page.inputValue('[data-k=gameLen]'), '55');
  await page.fill('[data-k=gameLen]', '50');
  // Every day shares its hours until someone sets them one by one.
  assert.equal(await page.locator('[data-dy$=":start"]').count(), 1);
  await page.fill('[data-dy="all:start"]', '09:00');
  await page.click('[data-x=eachDay]');
  assert.deepEqual(await page.locator('[data-dy$=":start"]').evaluateAll(all => all.map(one => one.value)), ['09:00', '09:00']);
  await page.fill('[data-dy="1:start"]', '10:00');
  await page.click('[data-x=everyDay]');
  await page.fill('[data-dy="all:start"]', '08:00');
  await fits('Setup: courts');
  await page.click('[data-x=next]');
  await page.fill('[data-dv="0:name"]', '14U Boys');
  await page.fill('[data-dv="0:maxTeams"]', '8');
  await page.locator('.cap-meter', { hasText: 'games needed' }).waitFor();
  await fits('Setup: divisions');
  await page.click('[data-x=next]');
  // Leaving part way keeps the draft.
  await page.click('[data-x=later]');
  await closed();
  await page.click('[data-act=tNew]');
  await fits('Setup: resumed');
  await page.click('[data-x=next]');
  await page.fill('[data-k=fee]', '395');
  await page.click('[data-x=next]');
  await fits('Setup: review');
  await page.click('[data-x=next]');
  await page.locator('.tour-heading').waitFor();
  await focused('#main h1');
  assert.match(await page.innerText('#main h1'), new RegExp(event, 'i'));

  await fromMenu('.tour-team-head [data-menu]', '[data-act=tTestTeams][data-n=all]');
  await toast(/Added \d+ test teams/);
  await fits('The director’s teams');
  await page.locator('[data-act=tGen]').first().click();
  // Build a draft on the Schedule tab, take one game off, put it back, then publish.
  await page.click('[data-act=tBuild][data-b=random]');
  await page.locator('.schedule-draft').waitFor();
  await toast(/Draft built/);
  await fits('The schedule draft');
  await page.locator('.tour-panel [data-act=tGame]').first().click();
  await page.click('[data-draft=off]');
  await page.locator('.schedule-draft .unplaced-games').waitFor();
  assert.equal(await page.locator('[data-act=tDraftPublish]').isDisabled(), true, 'a draft with a game to place cannot be published');
  await fits('A draft with a game to place');
  await page.click('[data-act=tDraftFill]');
  await page.locator('.schedule-draft .unplaced-games').waitFor({ state: 'detached' });
  await openTab('divs');
  await page.locator('.bracket-plan').first().waitFor();
  await openTab('board');
  await page.click('[data-act=tDraftPublish]');
  // Publishing asks once more before it closes registration.
  const confirm = page.locator('#modal #ok');
  await page.waitForTimeout(300);
  if (await confirm.count()) await confirm.click();
  await closed();
  await page.locator('#tour-tab-board[aria-selected=true]').waitFor();
  await page.click('.tour-schedule-disclosure > summary');
  await page.click('[data-act=tLayout][data-id=courts]');
  await page.locator('.court-board, .cb').first().waitFor();
  await fits('The Courts view');
  await page.click('[data-act=tLayout][data-id=list]');

  // Pool play is on the first day, so its games can move without breaking the bracket order.
  await page.locator('[data-act=tday]').first().click();
  const planned = await rows();
  assert.ok(planned.length > 1, 'the first day has games to change');
  const firstGame = page.locator('.court-agenda-game[data-act=tGame]').first();
  await firstGame.click();
  await fits('Game actions');
  await page.click('#gm');
  await page.fill('#f [name=time]', '19:10');
  await page.click('#f .pri');
  await page.waitForTimeout(200);
  if (await confirm.count()) await confirm.click();
  await toast(/^Moved to/);
  assert.notDeepEqual(await rows(), planned);
  await toast(/^Moved to/, true);
  await toast(/Schedule restored/);
  await settles(planned);
  await fromMenu('#tour-more', '[data-act=tLate]');
  await fits('Running late');
  await page.fill('#lf', '08:00');
  await page.click('#lok');
  await toast(/^Pushed back/, true);
  await toast(/Schedule restored/);
  await settles(planned);

  // Looking at the result boxes and leaving is not an edit.
  await firstGame.click();
  await page.click('#gs');
  await focused('#hs');
  assert.equal(await page.inputValue('#st'), 'scheduled');
  await page.keyboard.press('Escape');
  await closed();
  // Typing a score marks the game final. Then play out pool play and the bracket.
  let entered = 0;
  const enterResults = async (poolOnly = false) => {
    await openTab('board');
    for (const day of [0, 1]) {
      const days = page.locator('[data-act=tday]');
      if (await days.count()) await days.nth(day).click();
      for (;;) {
        const id = await page.evaluate(poolOnly => [...document.querySelectorAll('.court-agenda-game[data-act=tGame]')]
          .find(row => !row.querySelector('strong') && !/Seed|Winner of/.test(row.innerText) && !(poolOnly && row.matches('.playoff-game')))?.dataset.id, poolOnly);
        if (!id) break;
        assert.ok(++entered < 60, 'results stop being asked for once they are entered');
        await page.click(`.court-agenda-game[data-id="${id}"]`);
        await page.click('#gs');
        await page.fill('#hs', String(30 + (entered * 7) % 23));
        assert.equal(await page.inputValue('#st'), 'final');
        await page.fill('#as', String(60 + (entered * 5) % 19));
        await page.click('#sv');
        await page.waitForTimeout(80);
        if (await confirm.count()) await confirm.click();
        await closed();
      }
    }
  };
  await enterResults(true);
  const poolResults = entered;
  assert.ok(poolResults >= 8, `entered ${poolResults} pool results`);
  await openTab('divs');
  // The last pool result fills the brackets. The director can still change the teams.
  assert.equal(await page.locator('[data-act=tSeed]').count(), 0, 'brackets fill in without being asked');
  await page.locator('[data-act=arrange]').first().click();
  await fits('Editing bracket teams');
  await page.locator('#modal [data-act=close]').first().click();
  await closed();
  await enterResults();
  assert.ok(entered > poolResults, 'bracket games follow from the pools');
  for (const key of ['divs', 'stats', 'teams', 'info']) await openTab(key);
  await openTab('stats');
  assert.equal(await page.locator('th[aria-label=Rebounds]').count(), 0, 'typed scores have no rebounds to total');

  /* ---- Coach: register, lose the page, fix mistakes, pay, go back ---- */
  await visit('?screen=tournaments&signin=guest');
  await page.locator('[data-act=tRegister]').first().click();
  await fits('Registration');
  await page.fill('#f [name=name]', 'Harbor Hawks');
  await page.fill('#f [name=coachName]', 'Test Coach');
  await page.fill('#f [name=email]', 'coach@example.test');
  await page.locator('[data-player-name]').first().fill('Test Player');
  await page.reload();
  await page.locator('[data-act=tRegister]').first().click();
  assert.equal(await page.inputValue('#f [name=name]'), 'Harbor Hawks', 'a reload keeps the draft');
  await page.click('#f .pri');
  await page.locator('#ferr', { hasText: 'already has a team' }).waitFor();
  await page.fill('#f [name=name]', 'Test Falcons');
  await page.click('#f .pri');
  await page.locator('#pp').waitFor();
  await page.locator('#modal [data-act=close]').click();
  await page.locator('#tour-tab-teams[aria-selected=true]').waitFor();
  await fits('My teams');
  await page.click('[data-act=tPay]');
  assert.match(await page.innerText('#modal'), /No card is charged/);
  await page.click('#pp');
  await closed();
  await focused('.coach-team h2');
  assert.equal(await page.locator('[data-act=tPay]').count(), 0);
  await page.goBack();
  await page.locator('#main h1', { hasText: /^tournaments$/i }).waitFor();

  /* ---- Parent: the next game comes first ---- */
  await visit(classic + '&signin=parent');
  await fits('The parent’s schedule');

  /* ---- Fan: buy, keep the codes ---- */
  await visit(classic + '&signin=guest');
  await page.click('.tour-heading [data-act=tBuy]');
  await page.click('#pay');
  await page.locator('#ferr', { hasText: 'Enter' }).waitFor();
  await page.click('#qp');
  await page.fill('#bn', 'Test Fan');
  await page.fill('#be', 'fan@example.test');
  await fits('Checkout');
  await page.click('#pay');
  await page.locator('.tix').first().waitFor();
  await fits('My tickets');
  assert.equal(await page.locator('.tix .tix-qr').count(), 2, 'both QR codes are on screen without another tap');
  const codes = await page.locator('.tix-code').allInnerTexts();

  /* ---- Door: good, duplicate, unknown, malformed, by name, undo, wrong event ---- */
  await visit(classic + '&signin=scorekeeper&tab=door');
  const present = async (code, title) => {
    await page.fill('#dcode', code);
    await page.keyboard.press('Enter');
    await page.locator('.dres b', { hasText: title }).waitFor();
    await focused('#dcode');
    await fits(`Door: ${title}`);
  };
  await present(codes[0], 'Checked in');
  assert.equal(await page.inputValue('#dcode'), '', 'ready for the next ticket');
  await present(codes[0], 'Already used');
  await present('ZZZZ-ZZZZ', 'Ticket not found');
  await present('12', 'Check the ticket code');
  await page.fill('#dq', 'test fan');
  await page.click('[data-act=tAdmit]');
  await page.locator('.dres b', { hasText: 'Checked in' }).waitFor();
  assert.equal(await page.locator('[data-act=tAdmit]').count(), 0);
  await page.locator('[data-act=tUndoAdmission]').first().click();
  await page.locator('#modal #ok').click();
  await closed();
  assert.equal(await page.locator('[data-act=tAdmit]').count(), 1, 'an undone ticket can be admitted again');
  await fits('Door after undo');

  // An event made in this browser has no link of its own, so open it from the list.
  await visit('?screen=tournaments&signin=organizer');
  await page.locator('.tcard', { hasText: event }).locator('[data-act=tOpen]').click();
  await openTab('door');
  await present(codes[1], 'Wrong event');
  assert.match(await page.innerText('.dres'), /Fieldhouse Hoops Classic/);
  // The Tournaments tab always leads back to the list.
  await page.click('.top [data-act=tab][data-id=tours]');
  await page.locator('.tcard', { hasText: event }).waitFor();

  /* ---- Signed out ---- */
  await page.click('.top [data-act=switchRole]');
  await page.click('#modal [data-act=signOut]');
  await page.locator('[data-act=signIn]:visible').first().waitFor();
  for (const query of ['?screen=tournaments', river, classic]) {
    await visit(query);
    await fits(`Signed out ${query}`);
  }

  assert.deepEqual(errors, []);
  await context.close();
  console.log(`Passed director (${entered} results), coach, fan and door at ${width}x${height} (${name}, ${colorScheme})`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, { name: 'phone', width: 390, height: 844, colorScheme: 'light' });
    await check(browser, { name: 'desktop', width: 1440, height: 900, colorScheme: 'dark' });
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
