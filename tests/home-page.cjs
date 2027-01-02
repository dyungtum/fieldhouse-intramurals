// The top of Home: a visitor, an organizer, a coach and a parent, on a phone and a computer. Needs the site on port 3000.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.QUANTATRACKER_TEST_URL || 'http://127.0.0.1:3000/';

(async () => {
  const browser = await chromium.launch();
  const still = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await still.goto(base);
  await still.waitForTimeout(2500);
  assert.match(await still.locator('.hl-bug').innerText(), /22[\s\S]*20/, 'with reduced motion it stands still on the latest score');
  await still.close();
  for (const [width, height] of [[360, 780], [768, 1024], [1024, 768], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' }), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() === 404) errors.push(`missing ${response.url()}`); });
    const open = async query => { await page.goto(base + query); await page.locator('.home-hero').waitFor(); };
    const fits = async where => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${where} fits at ${width}px`);
    const hero = page.locator('.home-hero');

    await open('');
    assert.match(await hero.locator('h2').innerText(), /Every shot,\s*tracked\./);
    assert.match(await hero.locator('.hl-bug').innerText(), /Demo/);
    assert.ok(await hero.locator('.ar-shot').count() > 10, 'the court shows the game’s own shots');
    assert.equal(await hero.locator('.ar-flight .ar-arc').count() > 0, true, 'and the newest tracked one');
    assert.ok(await page.locator('.poster').count() >= 2);
    assert.equal(await page.locator('.poster').first().locator('.event-crests > *').count(), 8, 'a tournament shows its teams');
    await fits('a visitor’s Home');
    const stats = page.locator('.home-stats'), play = hero.locator('[data-hl=feed] li').first(), points = hero.locator('.hl-panels dd').first();
    assert.equal(await stats.count(), 0, 'a visitor gets the story, not a stats page');
    if (width >= 1024) assert.ok(await hero.evaluate(node => node.getBoundingClientRect().bottom) <= height, 'the whole story is above the fold');
    await page.waitForFunction(() => document.querySelector('.hl-panels dd em')?.textContent === '+2');
    assert.match(await play.innerText(), /Cameron Reed makes a 2[\s\S]*10–9/);
    assert.match(await points.innerText(), /^2/);
    // A miss is two plays: the shot, then whoever gets the ball.
    await page.waitForFunction(() => /Riley Hayes misses a 3/.test(document.querySelector('[data-hl=feed] li').textContent));
    await page.waitForFunction(() => /Cameron Reed gets the rebound/.test(document.querySelector('[data-hl=feed] li').textContent));
    await page.waitForFunction(() => /Cameron Reed[\s\S]*Rebounds1\+1/.test(document.querySelector('[data-hl=player]').textContent));
    await page.waitForFunction(() => /Alex Ellis makes a 3/.test(document.querySelector('[data-hl=feed] li').textContent));
    assert.equal(await hero.locator('[data-hl=home]').innerText(), '13', 'the score follows the play');
    await hero.getByRole('button', { name: 'Pause the demo' }).click();
    await page.waitForTimeout(3600);
    assert.match(await play.innerText(), /Alex Ellis/, 'Pause holds it');
    await hero.getByRole('button', { name: 'Play the demo' }).waitFor();
    const season = page.locator('.home-season'), panels = async () => [await season.locator('.hz-numbers').innerText(), await season.locator('.hz-team').innerText(), await season.locator('.hz-box').innerText(), await season.locator('.shot-heat path').count()];
    await season.scrollIntoViewIfNeeded();
    assert.match(await season.locator('.hz-team').innerText(), /5–1 this season/, 'it opens on the season');
    await season.getByRole('button', { name: 'One game' }).click();
    await page.waitForFunction(() => /Beat /.test(document.querySelector('.hz-team').textContent));
    await page.waitForTimeout(900);
    const oneGame = await panels();
    await season.getByRole('button', { name: 'Whole season' }).click();
    await page.waitForFunction(() => /5–1 this season/.test(document.querySelector('.hz-team').textContent));
    await page.waitForTimeout(900);
    const whole = await panels();
    oneGame.forEach((before, i) => assert.notEqual(whole[i], before, `the season changes panel ${i}`));
    assert.equal(await season.locator('[data-hz=player-points]').innerText(), '16.0', 'the number settles on the average');
    assert.ok(whole[3] > oneGame[3], 'a season fills more of the heat map than one game');
    assert.ok(await page.evaluate(() => document.querySelector('.home-live').getBoundingClientRect().bottom <= document.querySelector('.home-season').getBoundingClientRect().top && document.querySelector('.home-season').getBoundingClientRect().bottom <= document.querySelector('.follow-prompt').getBoundingClientRect().top), 'it stands between the demo and Follow your team');
    await fits('the season');

    await open('?signin=organizer');
    assert.equal(await page.locator('.home-season').count(), 0, 'only visitors see the demo season');
    assert.equal(await hero.locator('[data-score=home]').innerText(), '22');
    await hero.getByRole('button', { name: 'Keep score' }).waitFor();
    // Long names wrap beside the score and stay off the court.
    await hero.locator('.tile-team b').evaluateAll(names => names.forEach(name => { name.textContent = 'Minneapolis Northside Lakers Elite 16U Black'; }));
    await fits('long team names');
    if (width >= 900) assert.ok(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.home-hero-teams strong')].map(node => node.getBoundingClientRect().right)) < document.querySelector('.home-court').getBoundingClientRect().left + 40), 'the score stays off the court');

    await open('?signin=coach');
    assert.match(await hero.innerText(), /next game[\s\S]*9:00 AM/i);
    assert.equal(await hero.locator('.ar-shot').count(), 0, 'no shots are made up before a game');
    await fits('a coach’s Home');
assert.match(await stats.locator('.hs-right header').innerText(), /Cedar Wolves/);
    await stats.getByRole('button', { name: 'Westgate Kings' }).click();
    assert.match(await stats.locator('.hs-box').innerText(), /#\d+/, 'a coach sees numbers for the other team');
    assert.doesNotMatch(await stats.locator('.hs-box').innerText(), /Banks/);
    await fits('a coach’s stats');
    await open('?signin=parent');
    const own = page.locator('.home-season.own');
    assert.deepEqual(await hero.locator('.seg button').allInnerTexts(), ['Lakeside Lightning', 'Southport Sharks'], 'a parent picks between their teams');
    assert.match(await own.locator('.hz-who').innerText(), /Alex Ellis/i);
    await hero.getByRole('button', { name: 'Southport Sharks' }).click();
    assert.match(await own.locator('.hz-who').innerText(), /Finley Ellis/i);
    await hero.getByRole('button', { name: 'Lakeside Lightning' }).click();
    await fits('a parent’s Home');
    await own.getByRole('button', { name: 'All stats' }).click();
    assert.match(await page.locator('.player-page h1').innerText(), /Alex Ellis/i);
    await page.getByRole('button', { name: 'Home' }).first().click();
    await hero.getByRole('button', { name: 'Watch the game' }).click();
    await page.locator('#game-scoreboard').waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Passed Home for a visitor, an organizer, a coach and a parent');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
