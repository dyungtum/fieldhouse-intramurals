// A coach puts in a season at gyms without cameras, by hand and from a file, and sees it with their tournament games.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.QUANTATRACKER_TEST_URL || 'http://127.0.0.1:3000/';
const day = add => { const date = new Date(Date.now() + add * 864e5); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };

(async () => {
  const browser = await chromium.launch();
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const open = async query => { await page.goto(base + query); await page.locator('#main h1').first().waitFor({ state: 'attached' }); };
    const sheet = page.locator('.sheet').last(), closed = () => page.locator('#modal').waitFor({ state: 'hidden' }), main = () => page.locator('#main').innerText();

    await open('?signin=coach');
    assert.match(await main(), /Oakwood Rockets[\s\S]*Upcoming games[\s\S]*Harbor Hawks/, 'the next game on top, then tournament games and the coach’s own, in order');
    await open('?signin=coach&screen=schedule');
    assert.match(await main(), /Oakwood Rockets[\s\S]*Harbor Hawks[\s\S]*Time TBD/);

    // Two in a row by hand. The second keeps the time and league.
    await page.locator('[data-act=seasonAdd]').first().click();
    await sheet.locator('[name=opponent]').fill('Lincoln Lions');
    await sheet.locator('[name=day]').fill(day(8));
    await sheet.locator('[name=time]').fill('17:15');
    await sheet.locator('[name=event]').fill('Friendly');
    await sheet.locator('[data-another]').click();
    await page.waitForFunction(() => document.querySelector('.sheet [name=opponent]')?.value === '');
    assert.equal(await sheet.locator('[name=time]').inputValue(), '17:15');
    await sheet.locator('[name=opponent]').fill('Pine Panthers');
    await sheet.locator('[name=day]').fill(day(9));
    await sheet.locator('#f .pri').click();
    await closed();
    assert.match(await main(), /Lincoln Lions[\s\S]*Pine Panthers/);

    // A score for a finished game, then an undo of a deleted one.
    await page.getByRole('button', { name: /Northside Falcons/ }).click();
    await sheet.locator('[name=them]').fill('');
    await sheet.locator('#f .pri').click();
    await sheet.getByRole('alert').getByText('Enter both scores').waitFor();
    await sheet.locator('[name=them]').fill('39');
    await sheet.locator('#f .pri').click();
    await closed();
    await page.getByRole('button', { name: /Pine Panthers/ }).click();
    await sheet.locator('[data-remove]').click();
    await closed();
    await page.waitForFunction(() => !document.querySelector('#main').innerText.includes('Pine Panthers'));

    const file = `Date,Time,Opponent,Location\n${day(8)},5:15 PM,Lincoln Lions,Lincoln High\n${day(15)},6:00 PM,@ Valley Vipers,Valley Gym\n${day(22)},,vs Summit Stars,\n`;
    const upload = async () => {
      await page.locator('[data-act=seasonUpload]').click();
      await page.locator('[data-ctl=seasonFile]').setInputFiles({ name: 'season.csv', mimeType: 'text/csv', buffer: Buffer.from(file) });
      await page.getByRole('heading', { name: 'Check your schedule' }).waitFor();
    };
    await upload();
    assert.match(await main(), /3 games for Cedar Wolves/);
    await page.locator('[data-act=seasonSave]').click();
    await page.getByRole('heading', { name: 'Schedule', exact: true }).waitFor();
    assert.match(await main(), /Lincoln High[\s\S]*Valley Vipers[\s\S]*Summit Stars/);
    await upload();
    assert.match(await main(), /Nothing new to add/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await open('?signin=coach');
    await page.locator('.gd-nav, nav').getByRole('button', { name: 'Games' }).first().click();
    assert.match(await main(), /Valley Vipers/);
    // Nobody else sees it.
    await open('?signin=parent');
    assert.doesNotMatch(await main(), /Lincoln Lions|Maple Grove Bears/);
    assert.deepEqual(errors, []);
    console.log(`Passed a coach’s season at ${width}px`);
    await page.close();
  }
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
