// Optional browser regression check. Run against the static demo, never the hosted API.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.FIELDHOUSE_TEST_URL || 'http://127.0.0.1:3000/';
const river = '?event=demo-river-city';
const classic = '?event=demo-hoops-classic';

async function changes(page) {
  return page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open('fieldhouse-prototype-v1');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const request = db.transaction('changes').objectStore('changes').getAll();
    db.close();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  });
}

async function check(browser, width, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height: 820 }, colorScheme, serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/**', route => { errors.push(route.request().url()); return route.abort(); });
  const visit = async query => {
    await page.goto(new URL(query, base).href);
    await page.locator('#tour-panel').waitFor();
  };
  const switchTo = async role => {
    await page.click('.top [data-act=switchRole]');
    await page.locator('#modal summary', { hasText: 'Preview as' }).click();
    await page.click(`#modal [data-act=previewLegacyRole][data-id="${role}"]`);
  };
  const selectedTab = () => page.locator('.tour-tabs [aria-selected=true]').getAttribute('data-tab');
  const drafts = () => page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('fieldhouse-registration-draft:')));
  const fillTeam = async name => {
    await page.fill('#f [name=name]', name);
    await page.fill('#f [name=email]', 'coach@example.test');
    await page.fill('#f [name=coachName]', 'Test Coach');
    await page.locator('[data-player-name]').first().fill('Test Player');
  };
  const checkout = async () => {
    await page.click('.tour-heading [data-act=tBuy]');
    await page.click('#qp');
    await page.fill('#bn', 'Test Fan');
    await page.fill('#be', 'fan@example.test');
    assert.match(await page.innerText('#checkout-total'), /\$22/);
    await page.click('#pay');
  };

  await visit(river);
  assert.equal(await selectedTab(), 'info');
  assert.equal(await page.locator('[data-act=tRegister]').count(), 1);
  await visit(classic);
  assert.equal(await selectedTab(), 'board');
  assert.equal(await page.locator('[data-act=tRegister]').count(), 0);

  await visit(river + '&signin=organizer&tab=board');
  assert.equal(await selectedTab(), 'board');
  await switchTo('player');
  assert.equal(await selectedTab(), 'info');
  assert.equal(await page.locator('.tour-tabs [role=tab]').first().getAttribute('data-tab'), 'info');
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'info');
  await page.reload();
  await page.locator('.tour-signup').waitFor();
  assert.equal(await page.locator('[data-act=tRegister]').count(), 1);
  assert.match(await page.innerText('.tour-signup'), /\$60 per team · Register by/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const before = await changes(page);
  await page.click('.tour-signup button');
  await fillTeam('Harbor Hawks');
  assert.deepEqual(await drafts(), []);
  await page.click('#f .pri');
  assert.match(await page.innerText('#ferr'), /already has a team/);
  await page.fill('#f [name=name]', 'Test <b>Hawks</b>');
  await page.click('#f .pri');
  assert.match(await page.innerText('#modal'), /Test <b>Hawks<\/b> would be registered in 14U division with 1 player/);
  await page.getByRole('button', { name: 'Done' }).click();
  assert.deepEqual(await drafts(), []);
  await page.click('.tour-heading [data-act=tRegister]');
  assert.equal(await page.inputValue('#f [name=name]'), '');
  await page.keyboard.press('Escape');
  await page.locator('#modal').waitFor({ state: 'hidden' });
  await switchTo('official');
  assert.equal(await page.locator('[data-act=tRegister]').count(), 0);
  await switchTo('');
  assert.equal(await selectedTab(), 'info', 'organizers land on the overview');
  assert.equal(await page.locator('[data-act=tRegister]').count(), 0);

  await visit(classic + '&tab=info');
  await switchTo('player');
  assert.equal(await selectedTab(), 'board');
  await checkout();
  assert.match(await page.innerText('#modal'), /2 tickets[\s\S]*\$22/);
  assert.deepEqual(await changes(page), before);

  // The ordinary guest paths must still persist registrations, drafts and tickets.
  await visit(river + '&signin=guest');
  await page.click('.tour-signup button');
  await fillTeam('Test Falcons');
  assert.equal((await drafts()).length, 1);
  await page.click('#f .pri');
  await page.click('#pp');
  await page.locator('#modal').waitFor({ state: 'hidden' });
  assert.deepEqual(await drafts(), []);
  await visit(river + '&tab=teams');
  assert.match(await page.innerText('#tour-panel'), /Test Falcons/);
  await visit(classic);
  assert.equal(await selectedTab(), 'board');
  await checkout();
  await page.locator('.tix').first().waitFor();
  await page.reload();
  await page.locator('.tix').first().waitFor();
  assert.equal(await page.locator('.tix').count(), 2);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Passed guest preview and checkout at ${width}px (${colorScheme})`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, 1280, 'light');
    await check(browser, 360, 'dark');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
