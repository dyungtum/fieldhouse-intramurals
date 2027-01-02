// A parent who just signed in: the demo, then their team, then a request, then their player once the coach says yes.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.QUANTATRACKER_TEST_URL || 'http://127.0.0.1:3000/';
const names = /Remy Vance|Lennon Cole|Sage Holt|Ellis Ford|Noel Banks/;

(async () => {
  const browser = await chromium.launch();
  for (const width of [390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const open = async query => { await page.goto(base + query); await page.locator('#main h1').first().waitFor({ state: 'attached' }); };
    const hero = page.locator('.home-hero'), season = page.locator('.home-season'), sheet = page.locator('.sheet').last(), source = () => page.locator('#main').innerHTML();
    const fits = async where => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${where} fits at ${width}px`);
    const home = async () => { await open('?signin=newparent'); await hero.waitFor(); };

    await home();
    assert.match(await hero.innerText(), /tracked[\s\S]*Demo|Demo[\s\S]*tracked/, 'a new parent sees the demo');
    await hero.getByRole('button', { name: 'Find your team' }).click();
    await page.locator('#follow-query').fill('nobody here');
    await sheet.getByRole('button', { name: 'Invite the coach' }).click();
    assert.match(await sheet.locator('[data-message]').inputValue(), /^Hi Coach! Can you add our team[\s\S]*http/);
    await sheet.getByRole('button', { name: 'Close' }).click();

    await hero.getByRole('button', { name: 'Find your team' }).click();
    await page.locator('#follow-query').fill('wolves');
    await page.getByRole('button', { name: 'Follow Cedar Wolves' }).click();
    await hero.getByRole('heading', { name: 'Cedar Wolves' }).waitFor();
    assert.equal(await page.locator('.sheet:visible').count(), 0, 'the page itself changes');
    assert.match(await hero.innerText(), /Next: Tomorrow, 9:00 AM[\s\S]*Add your player/);
    assert.match(await season.innerText(), /Team averages[\s\S]*#7/);
    assert.doesNotMatch(await source(), names, 'players are numbers until the coach says yes');
    await fits('a team without a player');

    await hero.getByRole('button', { name: 'Add your player' }).click();
    await page.getByText('Coach Rowan Example will see your name and email, dana.vance@example.com.').waitFor();
    assert.doesNotMatch(await source(), names);
    await page.reload();
    await page.locator('#join-form [name=player]').fill('Remy Vance');
    await page.locator('#join-form [name=number]').fill('7');
    await page.locator('#join-form button').click();
    await hero.getByText('Sent to the coach').waitFor();
    assert.doesNotMatch(await season.innerHTML(), names, 'asking shows nothing new');
    await fits('a request');

    await open('?signin=coach&screen=teams');
    const row = page.locator('.squad-parents li').filter({ hasText: 'Dana Vance' });
    assert.match(await row.innerText(), /dana\.vance@example\.com · Verified/);
    await row.getByRole('button', { name: /^Review/ }).click();
    assert.match(await sheet.innerText(), /says Remy Vance #7 is their kid\. That name is on your roster\./);
    await sheet.locator('#f .pri').click();
    await page.locator('#modal').waitFor({ state: 'hidden' });

    await home();
    assert.match(await hero.locator('[data-hl=player]').innerText(), /Remy Vance/i);
    assert.equal(await hero.locator('.seg').count(), 0, 'one team has nothing to switch');
    assert.match(await season.innerText(), /Player stats[\s\S]*Remy Vance[\s\S]*Lennon Cole/i, 'teammates have names now');
    assert.doesNotMatch(await source(), /Noel Banks/, 'the other team stays numbers');
    await fits('an approved player');
    await season.getByRole('button', { name: 'Last game' }).click();
    await page.waitForFunction(() => document.querySelector('[data-hz=player-points]')?.textContent === '15');
    await season.getByRole('button', { name: 'All stats' }).click();
    assert.match(await page.locator('.player-page h1').innerText(), /Remy Vance/i);

    // A team whose coach has no account: invite them.
    await home();
    await page.getByRole('button', { name: 'Add a team' }).click();
    await page.getByRole('button', { name: 'Follow Lakeside Lightning' }).click();
    await hero.getByRole('heading', { name: 'Lakeside Lightning' }).waitFor();
    assert.match(await hero.innerText(), /Playing now/);
    await hero.getByRole('button', { name: 'Invite the coach' }).click();
    assert.match(await sheet.locator('[data-message]').inputValue(), /Lakeside Lightning is on QuantaTracker/);
    await sheet.getByRole('button', { name: 'Close' }).click();
    await hero.locator('.seg').getByRole('button', { name: 'Cedar Wolves' }).click();
    await hero.getByRole('heading', { name: 'Cedar Wolves' }).waitFor();
    await fits('two teams');
    assert.deepEqual(errors, []);
    console.log(`Passed a new parent at ${width}px`);
    await page.close();
  }
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
