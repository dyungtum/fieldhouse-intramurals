// A coach shares a link, a parent asks to join for two players, and sees the schedule only once the coach says yes.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.QUANTATRACKER_TEST_URL || 'http://127.0.0.1:3000/';

(async () => {
  const browser = await chromium.launch();
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const open = async query => { await page.goto(base + query); await page.locator('#main h1').first().waitFor({ state: 'attached' }); };
    const sheet = page.locator('.sheet').last(), closed = () => page.locator('#modal').waitFor({ state: 'hidden' }), main = () => page.locator('#main').innerText();
    const see = text => page.locator('#main').getByText(text).first().waitFor();

    // Before joining, a parent sees nothing of this team, and a made-up link opens nothing.
    await open('?signin=parent');
    assert.doesNotMatch(await main(), /Harbor Middle School/);
    await open(`?signin=parent&join=${'0'.repeat(32)}`);
    await see('This link no longer works');

    await open('?signin=coach');
    assert.match(await main(), /1 request/);
    await open('?signin=coach&screen=teams');
    await page.locator('[data-act=inviteParents]').click();
    const message = await sheet.locator('[data-message]').inputValue(), link = message.split(' ').at(-1), code = new URL(link).searchParams.get('join');
    assert.match(code, /^[0-9a-f]{32}$/);
    // The message fits in one text, ends with the link, and keeps the link if the coach rewrites it.
    assert.ok(message.startsWith('Join Cedar Wolves on QuantaTracker') && message.length <= 160 && /^[\x20-\x7e]+$/.test(message));
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copied = text; } } }); });
    await sheet.locator('[data-message]').fill('Hi parents!');
    await sheet.locator('[data-copy]').click();
    await sheet.getByText('Copied.').waitFor();
    assert.equal(await page.evaluate(() => window.copied), `Hi parents! ${link}`);
    await page.goto(link);
    await see('This is your team’s link');
    await page.locator('[data-act=joinDemo]').click();
    await see('Who’s your player?');
    assert.equal(new URL(page.url()).searchParams.get('join'), code);
    const roster = /Lennon Cole|Remy Vance|Sage Holt|Ellis Ford/;
    assert.doesNotMatch(await main(), roster, 'the link never shows the roster');

    // Two players on the same team.
    for (const [player, number] of [['Remy Vance', 'a7'], ['Nico Ellis', '7']]) {
      await page.locator('#join-form [name=player]').fill(player);
      await page.locator('#join-form [name=number]').pressSequentially(number);
      assert.equal(await page.locator('#join-form [name=number]').inputValue(), '7');
      await page.locator('#join-form button').click();
      await page.locator('#main .rows').getByText(player).waitFor();
      // Saving redraws the page twice within a few hundredths of a second. Nobody types that fast.
      await page.waitForTimeout(300);
    }
    await page.locator('#join-form [name=player]').fill('remy vance');
    await page.locator('#join-form button').click();
    await see('You already asked about remy vance.');
    await open('?signin=parent');
    assert.match(await main(), /My players[\s\S]*Remy Vance[\s\S]*Waiting/);
    assert.doesNotMatch(await main(), /Harbor Middle School/, 'no schedule before the coach approves');
    await open('?signin=parent&screen=schedule');
    assert.doesNotMatch(await main(), /Harbor Middle School/);

    await open('?signin=coach&screen=teams');
    const review = async player => { await page.locator('.squad-parents li').filter({ hasText: player }).getByRole('button', { name: /^Review/ }).click(); };
    await review('Remy Vance');
    assert.equal(await sheet.locator('[name=playerId]').inputValue(), 'demo-wolves-2', 'the matching player is chosen');
    await sheet.locator('#f .pri').click();
    await closed();
    await review('Nico Ellis');
    await sheet.locator('[name=playerId]').selectOption('new');
    await sheet.locator('#f .pri').click();
    await closed();
    await page.locator('.coach-roster').getByText('Nico Ellis').first().waitFor();
    await review('Sage Holt');
    await sheet.locator('[data-decline]').click();
    await closed();
    await page.waitForFunction(() => !document.querySelector('[data-act=memberApprove]'));

    await open('?signin=parent');
    assert.match(await main(), /Upcoming games[\s\S]*Harbor Middle School/);
    assert.doesNotMatch(await main(), /Waiting/);
    await page.getByRole('button', { name: /Open Cedar Wolves’s schedule/ }).first().click();
    await page.getByRole('heading', { name: 'Schedule', exact: true, level: 1 }).waitFor({ state: 'attached' });
    assert.match(await main(), /Harbor Middle School/);
    assert.equal(await page.locator('[data-act=seasonAdd],[data-act=seasonUpload],[data-act=seasonGame]').count(), 0, 'a parent can only look');
    assert.doesNotMatch(await main(), /Lennon Cole|Sage Holt|Ellis Ford/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    // A new link stops the old one. Parents who joined stay.
    await open('?signin=coach&screen=teams');
    await page.locator('[data-act=inviteParents]').click();
    await sheet.locator('[data-new]').click();
    await sheet.locator('#ok').click();
    await page.waitForFunction(old => { const input = document.querySelector('.sheet [data-message]'); return input && !input.value.includes(old); }, code);
    await open(`?signin=guest&join=${code}`);
    await see('This link no longer works');

    // Leaving one player's spot at a time.
    for (const left of [1, 0]) {
      await open('?signin=parent');
      const row = page.locator('#main .rows li').filter({ hasText: 'Cedar Wolves' });
      await row.first().locator('[data-menu]').click();
      await page.locator('[data-act=playerLeave]:visible').click();
      await sheet.locator('#ok').click();
      await closed();
      await page.waitForFunction(count => document.querySelectorAll('#main [data-act=seasonOpen].row-open').length === count, left);
      assert.equal(/Harbor Middle School/.test(await main()), Boolean(left));
    }
    // On a phone, the share screen gets the whole message. Without one, a new text opens.
    if (width === 390) for (const share of [true, false]) {
      const phone = await browser.newContext({ viewport: { width, height: 850 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), device = await phone.newPage();
      await device.addInitScript(share => { Object.defineProperty(navigator, 'share', { configurable: true, value: share ? async data => { window.shared = data; } : undefined }); }, share);
      const asked = [];
      device.on('request', request => asked.push(request.url()));
      await device.goto(base + '?signin=coach&screen=teams');
      await device.locator('[data-act=inviteParents]').click();
      const words = await device.locator('[data-message]').inputValue();
      if (share) {
        await device.locator('[data-send]').click();
        assert.deepEqual(await device.evaluate(() => window.shared), { text: words });
      } else assert.equal(await device.locator('[data-send]').innerText(), 'Text or share');
      await phone.close();
    }
    assert.deepEqual(errors, []);
    console.log(`Passed joining a team at ${width}px`);
    await page.close();
  }
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
