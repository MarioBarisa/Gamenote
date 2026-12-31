import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

export async function checkGameDates(browser, url, handleRequest, writes) {
  const context = await browser.newContext({ locale: 'hr-HR', timezoneId: 'America/Los_Angeles' });
  await context.route('**/*', handleRequest);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const today = '2025-07-14';
  const catalog = { id: Buffer.from('Catalog').toString('base64url'), name: 'Catalog' };
  const navigate = path => page.evaluate(path => window.auditRouter.push(path), path);
  const form = page.locator('form').filter({ has: page.locator('input[type=date]') });
  const start = form.locator('input[type=date]').first();
  const end = form.locator('input[type=date]').last();
  const status = form.locator('select[id$="-4"]');
  const submit = form.locator('button[type=submit]:not([name])');
  const checkDates = async (from, to) => {
    await expect(start).toHaveValue(from);
    await expect(end).toHaveValue(to);
  };
  async function invalidRange() {
    const count = writes.length;
    await start.fill('2025-05-10');
    await end.fill('2025-05-09');
    await submit.click();
    await expect(form.getByRole('alert')).toHaveText('Datum završetka ne može biti prije datuma početka igranja.');
    await checkDates('2025-05-10', '2025-05-09');
    assert.equal(writes.length, count);
  }
  async function save(method, selected, from, to) {
    const before = writes.length;
    await submit.click();
    await expect(form).toBeHidden();
    const requests = writes.slice(before).filter(write => write.table === 'games');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, method);
    const payload = method === 'POST' ? requests[0].data[0] : requests[0].data;
    assert.deepEqual([payload.status, payload.start_date, payload.end_date], [selected, from, to]);
    if (method === 'POST') assert.equal(payload.progress_source, payload.platform);
    assert.ok(!('autoStart' in payload));
  }
  try {
    await page.clock.setFixedTime(new Date('2025-07-15T06:59:59Z'));
    await page.goto(url);
    await page.waitForFunction(() => window.auditReady);
    await navigate('/add-game');
    const api = '**/.netlify/functions/app-api';
    const groupRequests = '**/rest/v1/groups*';
    let releaseFirst;
    const pending = new Promise(resolve => { releaseFirst = resolve; });
    let groupCalls = 0;
    let detailCalls = 0;
    await page.route(api, route => {
      const first = route.request().postDataJSON().path === '/games/101/overview';
      detailCalls++;
      const names = first ? ['PC'] : ['PlayStation 5', 'Xbox One'];
      return route.fulfill({ json: { screenshots: { results: [] }, game: {
        id: first ? 101 : 102, achievements_count: first ? 99 : 13,
        platforms: names.map(name => ({ platform: { name } })),
      } } });
    });
    await page.route(groupRequests, async route => {
      const id = ++groupCalls;
      if (id === 1) await pending;
      await route.fulfill({ json: [{ id, name: 'Group ' + id }] });
    });
    await page.evaluate(() => {
      window.firstSelection = window.auditView().selectGameForCollection({ id: 101, name: 'First' });
    });
    await expect.poll(() => groupCalls).toBe(1);
    await page.evaluate(() => window.auditView().selectGameForCollection({ id: 102, name: 'Second' }));
    releaseFirst();
    await page.evaluate(() => window.firstSelection);
    assert.equal(detailCalls, 2);
    await expect(form.locator('select[id$="-2"] option:not(:disabled)')).toHaveText(['PlayStation 5', 'Xbox One', 'Other']);
    await expect(form.locator('input[id$="-1"]')).toHaveValue('Second');
    await expect(form.locator('select[id$="-2"]')).toHaveValue('');
    await expect(form.getByText('Group 2', { exact: true })).toBeVisible();
    assert.equal(await page.evaluate(() => window.auditView().apiGameForm.progress_total), 13);
    await page.keyboard.press('Escape');
    await expect(form).toBeHidden();
    await page.unroute(api);
    await page.unroute(groupRequests);

    for (const [source, selected] of [
      ['search', 'playing'], ['search', 'completed'], ['details', 'dropped'],
      ['search', 'wishlist'], ['search', 'backlog'], ['details', 'paused'],
    ]) {
      await navigate(source === 'details' ? '/api-games/' + catalog.id : '/add-game');
      async function open() {
        if (source === 'search') {
          await expect(page.getByRole('button', { name: 'Dodaj ručno' })).toHaveCount(0);
          await page.evaluate(game => window.auditView().selectGameForCollection(game), catalog);
        } else {
          await page.getByRole('button', { name: 'Dodaj u Gamenote', exact: true }).click();
        }
        await expect(form.locator('select[id$="-2"] option:not(:disabled)')).toHaveText(['PC', 'PlayStation 5', 'PlayStation 4', 'Other']);
        await form.locator('select[id$="-2"]').selectOption('PC');
      }
      await open();
      await checkDates(today, '');
      await start.fill('');
      await status.selectOption('paused');
      await checkDates('', '');
      await status.selectOption('backlog');
      await status.selectOption('playing');
      await checkDates(today, '');
      await status.selectOption('wishlist');
      await checkDates('', '');
      await status.selectOption('backlog');
      await status.selectOption('completed');
      await checkDates('', today);
      await status.selectOption('playing');
      await checkDates('', today);
      await invalidRange();
      await start.fill(today);
      await end.fill(today);
      await status.selectOption('wishlist');
      await checkDates(today, today);
      await status.selectOption('playing');
      await status.selectOption('backlog');
      await checkDates(today, today);
      if (selected === 'playing') {
        await save('POST', 'backlog', today, today);
        await expect(page).toHaveURL(/\/library$/);
        await navigate('/add-game');
      } else {
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'Nastavi uređivati' }).click();
        await checkDates(today, today);
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'Odbaci izmjene' }).click();
        await expect(form).toBeHidden();
      }
      await open();
      await checkDates(today, '');
      await status.selectOption(selected);
      if (selected === 'completed' || selected === 'dropped') {
        const platform = form.locator('select[id$="-2"]');
        await platform.selectOption('PlayStation 4');
        await platform.selectOption('PlayStation 5');
      }
      const from = ['wishlist', 'backlog'].includes(selected) ? '' : today;
      const to = ['completed', 'dropped'].includes(selected) ? today : '';
      await checkDates(from, to);
      await save('POST', selected, from || null, to || null);
      await expect(page).toHaveURL(/\/library$/);
    }
    await navigate('/game/a');
    await expect(page).toHaveTitle('Game A');
    await expect(page.getByText(/^0?1\.\s*0?1\.\s*2024\.$/).first()).toBeVisible();
    await page.locator('button.stat').filter({ hasText: 'Igranje' }).click();
    const hours = form.locator('input[id$="-3"]');
    await expect(hours).toBeFocused();
    const originalSize = page.viewportSize();
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      const shortcut = await form.getByRole('button', { name: 'Dodaj 10 h' }).boundingBox();
      const input = await hours.boundingBox();
      const stars = await form.getByRole('radiogroup').boundingBox();
      assert.ok(shortcut.x + shortcut.width <= width && stars.x + stars.width <= width);
      if (width < 640) assert.ok(Math.abs(shortcut.y - input.y) < 1 && shortcut.x >= input.x + input.width);
      else assert.ok(Math.abs(shortcut.y - stars.y) < 1 && stars.x > shortcut.x + shortcut.width);
    }
    await page.setViewportSize(originalSize);
    const beforeHours = writes.length;
    for (const step of [1, 5, 10]) await form.getByRole('button', { name: 'Dodaj ' + step + ' h', exact: true }).click();
    await expect(hours).toHaveValue('16');
    assert.equal(writes.length, beforeHours);
    await expect(status).toHaveValue('playing');
    await form.getByRole('radio').last().click();
    await expect(form.locator('[name="edit-rating"]:checked')).toHaveCount(0);
    await form.locator('select[id$="-2"]').selectOption('Nintendo Switch 2');
    const progress = form.locator('input[id$="-9"]');
    await progress.fill('30');
    await progress.press('Enter');
    const total = form.locator('input[id$="-8"]');
    await expect(total).toBeFocused();
    await total.fill('100');
    await total.press('Enter');
    await expect(hours).toBeFocused();
    await checkDates('2024-01-01', '');
    await status.selectOption('dropped');
    await status.selectOption('playing');
    await checkDates('2024-01-01', today);
    await save('PATCH', 'playing', '2024-01-01T00:00:00Z', today);
    await page.goto(url);
    await page.waitForFunction(() => window.auditReady);
    await navigate('/game/a');
    await expect(page).toHaveTitle('Game A');
    await page.evaluate(() => window.auditView().enterEditMode());
    await checkDates('2024-01-01', today);
    await expect(hours).toHaveValue('16');
    await expect(progress).toHaveValue('30');
    await expect(total).toHaveValue('100');
    await expect(form.locator('[name="edit-rating"]:checked')).toHaveCount(0);
    await expect(page.locator('.platform-icon[aria-label="Nintendo Switch 2"] g[transform]').first()).toHaveCount(1);
    await invalidRange();
    await end.fill('2025-05-10');
    await save('PATCH', 'playing', '2025-05-10', '2025-05-10');
    await navigate('/game/b');
    await expect(page).toHaveTitle('Game B');
    await page.evaluate(() => window.auditView().enterEditMode());
    await checkDates('', '');
    await form.locator('textarea').fill('Note');
    await save('PATCH', 'wishlist', null, null);
    await page.evaluate(() => window.auditView().enterEditMode());
    await page.clock.setFixedTime(new Date('2025-07-15T07:00:01Z'));
    await status.selectOption('playing');
    await checkDates('2025-07-15', '');
    await status.selectOption('backlog');
    await checkDates('', '');
    await status.selectOption('dropped');
    await save('PATCH', 'dropped', null, '2025-07-15');
    assert.deepEqual(errors, []);
    console.log('✓ Datumi igranja u katalogu, pretrazi i uređivanju, lokalna ponoć, validacija i spremljeni podaci');
  } finally {
    await context.close();
  }
}
