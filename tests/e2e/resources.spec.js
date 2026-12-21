// The Resource Hub end to end: MYP and DP filters, recommendations in the workspace, safe external links,
// the original-resource viewer, bookmarks and collections that survive a reload, empty states and the keyboard.
import { test, expect } from '@playwright/test';

const noErrors = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
};
const options = (page, sel) => page.locator(`${sel} option`).allTextContents();
const prog = (page, p) => page.addInitScript((x) => localStorage.setItem('pf-prog', JSON.stringify(x)), p);

test('MYP: criteria and MYP categories appear, DP-only choices never do', async ({ page }) => {
  const errors = noErrors(page);
  await prog(page, 'MYP');
  await page.goto('./#resources');
  await expect(page.locator('#hubResults .rcard').first()).toBeVisible();
  // A first visit starts from the planning brief (the MYP mathematics example).
  await expect(page.locator('#hubGroup')).toHaveValue('Mathematics');
  await page.click('#hubReset');
  expect(await options(page, '#hubCategory')).toContain('MYP personal project');
  expect(await options(page, '#hubCategory')).not.toContain('Theory of knowledge');
  await expect(page.locator('#hubSubject')).toBeDisabled();
  await page.selectOption('#hubGroup', 'Mathematics');
  await expect(page.locator('#hubSubject')).toBeEnabled();
  await page.selectOption('#hubSubject', 'Mathematics');
  await expect(page.locator('#hubCrit')).toBeVisible();
  await expect(page.locator('#hubCritList label')).toHaveText(['A Knowing and understanding', 'B Investigating patterns', 'C Communicating', 'D Applying mathematics in real-life contexts']);
  expect(await options(page, '#hubLevel')).toEqual(['All levels', 'Standard', 'Extended']);
  await page.selectOption('#hubYear', 'MYP 3');
  await page.check('#hubCritList input[value="A"]');
  await page.check('#hubCritList input[value="C"]');
  await page.selectOption('#hubObjective', 'create-assessment');
  const first = page.locator('#hubResults .rcard').first();
  await expect(first.locator('h3')).toHaveText('MYP mathematics: planning a Criterion A and C assessment');
  await expect(first.locator('.rwhy')).toContainText('Supports criterion A and C');
  await expect(page.locator('#hubResults .rcard', { hasText: 'Programme Resource Centre' }).first()).toBeVisible();
  // No DP-only resource: a card may name DP only alongside MYP (a resource for both programmes).
  for (const meta of await page.locator('#hubResults .rcard .rmeta').allTextContents()) {
    expect(!/\bDP\b/.test(meta) || /\bMYP\b/.test(meta), meta).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('DP: AA and AI, SL and HL, and the core without levels', async ({ page }) => {
  await prog(page, 'DP');
  await page.goto('./#resources');
  await page.click('#hubReset');
  expect(await options(page, '#hubCategory')).toEqual(expect.arrayContaining(['Theory of knowledge', 'CAS', 'Extended essay', 'Internal assessment']));
  await expect(page.locator('#hubCrit')).toBeHidden();
  await page.selectOption('#hubGroup', 'Mathematics');
  await page.selectOption('#hubSubject', 'Mathematics: analysis and approaches');
  expect(await options(page, '#hubLevel')).toEqual(['All levels', 'SL', 'HL']);
  await page.selectOption('#hubLevel', 'HL');
  await expect(page.locator('#hubResults .rcard', { hasText: 'DP mathematics AA: integration practice' })).toHaveCount(1);
  await page.selectOption('#hubSubject', 'Mathematics: applications and interpretation');
  await expect(page.locator('#hubResults .rcard', { hasText: 'DP mathematics AA: integration practice' })).toHaveCount(0);
  await expect(page.locator('#hubResults .rcard', { hasText: 'applications and interpretation, updates' })).toHaveCount(1);
  await page.selectOption('#hubGroup', 'DP core');
  await expect(page.locator('#hubLevelWrap')).toBeHidden();
  await page.selectOption('#hubSubject', 'Extended essay');
  await expect(page.locator('#hubResults .rcard').first().locator('h3')).toHaveText('Extended essay supervision planner and meeting log');
});

test('the workspace suggests resources for the brief, and the Hub keeps the planning context', async ({ page }) => {
  const errors = noErrors(page);
  await prog(page, 'DP');
  await page.goto('./#lesson-plan');
  await page.fill('#fUnit', 'Integration');
  await page.fill('#fTopics', 'Antiderivatives; definite integrals; area under a curve');
  await page.locator('#fTopics').blur();
  await page.selectOption('#fLevel', 'HL'); // a change event refreshes the suggestions
  const related = page.locator('#related');
  await expect(related).toHaveAttribute('open', '');
  await expect(related.locator('.rcard')).toHaveCount(4);
  await expect(related.locator('.rcard', { hasText: 'Introducing integration as reverse differentiation' })).toBeVisible();
  await expect(related.locator('.rwhy').first()).not.toBeEmpty();

  await page.click('#relAll');
  await expect(page).toHaveURL(/#resources$/);
  await expect(page.locator('#hubGroup')).toHaveValue('Mathematics');
  await expect(page.locator('#hubSubject')).toHaveValue('Mathematics: analysis and approaches');
  await expect(page.locator('#hubLevel')).toHaveValue('HL');
  await expect(page.locator('#hubObjective')).toHaveValue('prepare-lesson');
  await expect(page.locator('#hubContext')).toContainText('unit “Integration” from your brief');
  await expect(page.locator('#hubBack')).toHaveText('Back to Lesson planner');
  await page.click('#hubBack');
  await expect(page).toHaveURL(/#lesson-plan$/);
  await expect(page.locator('#fUnit')).toHaveValue('Integration');
  await expect(page.locator('#fLevel')).toHaveValue('HL');

  // The panel folds away and remembers it.
  await related.locator('summary').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pf-related-open'))).toBe('false');
  await page.reload();
  await expect(page.locator('#related')).not.toHaveAttribute('open', '');
  expect(errors).toEqual([]);
});

test('every external link is attributed and opens safely in a new tab', async ({ page }) => {
  for (const p of ['MYP', 'DP']) {
    await page.goto('./#resources');
    await page.click(`.seg button[data-prog=${p}]`);
    await page.click('#hubReset');
    const links = page.locator('#v-resources a[data-ext]');
    expect(await links.count()).toBeGreaterThan(10);
    for (const a of await links.all()) {
      expect(await a.getAttribute('href')).toMatch(/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//);
      await expect(a).toHaveAttribute('target', '_blank');
      expect(await a.getAttribute('rel')).toMatch(/noopener/);
      expect(await a.getAttribute('rel')).toMatch(/noreferrer/);
      await expect(a).toContainText('(opens in a new tab)');
    }
    for (const card of await page.locator('#hubResults .rcard').all()) {
      await expect(card.locator('.rsrc')).toHaveText(/^(Official Source|Reviewed External Provider|.+ Original · Draft for teacher review)$/);
      await expect(card.locator('.racc')).toHaveText(/(Open Access|Subscription Required|School Account Required|Purchase Required|Free Account)/);
    }
  }
});

test('an original resource opens inside the site and can start a generator', async ({ page }) => {
  const errors = noErrors(page);
  await page.goto('./#resource/pf-dp-aa-integration-practice');
  await expect(page.locator('#rvLabel')).toContainText('Draft for teacher review');
  await expect(page.locator('#rvDoc h1')).toHaveText('DP mathematics AA: integration practice');
  await expect(page.locator('#rvDoc .katex').first()).toBeVisible();
  await page.click('text=Use with Markscheme');
  await expect(page).toHaveURL(/#markscheme$/);
  await expect(page.locator('#fStatus')).toContainText('Building on DP mathematics AA: integration practice');
  await page.click('#genBtn');
  await expect(page.locator('#doc')).toContainText('question numbers and marks match it exactly');
  await expect(page.locator('#checks .ck.bad')).toHaveCount(0);
  // A resource that is not listed goes back to the Hub instead of showing a blank page.
  await page.goto('./#resource/no-such-resource');
  await expect(page).toHaveURL(/#resources$/);
  expect(errors).toEqual([]);
});

test('bookmarks, recently viewed and collections survive a reload, and backups carry them', async ({ page }) => {
  await prog(page, 'DP');
  await page.goto('./#resources');
  await page.click('#hubReset');
  const card = page.locator('#hubResults .rcard', { hasText: 'Desmos graphing calculator' });
  await card.locator('button.bm').click();
  await expect(card.locator('button.bm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#hubMineCount')).toHaveText('1');
  await page.goto('./#resource/pf-dp-mock-exam-planner');
  await page.reload();

  await page.goto('./#resources');
  await page.click('[data-hubtab=mine]');
  await expect(page.locator('#mineBookmarks .rcard h3')).toHaveText(['Desmos graphing calculator']);
  await expect(page.locator('#mineRecent .row').first()).toContainText('DP mock examination planner');

  await page.fill('#colName', 'Calculus term 2');
  await page.fill('#colSubject', 'Mathematics: analysis and approaches');
  await page.fill('#colYear', '2026–27');
  await page.click('#colForm button[type=submit]');
  await expect(page.locator('.colcard')).toHaveCount(1);
  await page.locator('#mineBookmarks .rcard select.colpick').selectOption({ label: 'Calculus term 2' });
  await page.click('[data-hubtab=mine]');
  await expect(page.locator('.colcard .row')).toContainText(['Desmos graphing calculator']);
  await page.click('.colcard button:has-text("Rename")');
  await page.fill('.colcard .rename input', 'Integration unit');
  await page.keyboard.press('Enter');
  await page.reload();
  await expect(page.locator('.colcard b')).toHaveText('Integration unit');
  await expect(page.locator('.colcard .psub').first()).toContainText('2026–27');

  await page.fill('#mineQ', 'zzzz');
  await expect(page.locator('#mineBookmarks')).toContainText('No bookmarks match this search.');
  await page.fill('#mineQ', '');

  await page.goto('./#saved-documents');
  const dl = page.waitForEvent('download');
  await page.click('#expProj');
  const json = JSON.parse(await (await (await dl).createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8')));
  expect(json.resources.bookmarks.map((b) => b.id)).toEqual(['desmos-graphing']);
  expect(json.resources.collections[0].name).toBe('Integration unit');

  await page.goto('./#resources');
  await page.click('[data-hubtab=mine]');
  page.once('dialog', (d) => d.accept());
  await page.click('.colcard button:has-text("Delete")');
  await expect(page.locator('.colcard')).toHaveCount(0);
  await expect(page.locator('#mineCollections')).toContainText('No collections yet');
});

test('empty states: a search with no match, and a category with nothing approved', async ({ page }) => {
  await prog(page, 'MYP');
  await page.goto('./#resources');
  await page.fill('#hubQ', 'zzzz nothing like this');
  await expect(page.locator('.hubempty h3').first()).toHaveText('No approved resources match these filters');
  await expect(page.locator('.hubempty .rcard')).toHaveCount(3);
  await expect(page.locator('#hubCount')).toHaveText('No resources');
  await page.click('.hubempty button:has-text("Clear the search")');
  await expect(page.locator('#hubResults .rcard').first()).toBeVisible();

  await page.click('[data-hubtab=browse]');
  const tiles = page.locator('.cattile');
  await expect(tiles).toHaveCount(16); // the twenty categories less the four that are DP only
  await tiles.filter({ hasText: 'Grade boundaries' }).click();
  await expect(page.locator('#hubCategory')).toHaveValue('grade-boundaries');
  await page.selectOption('#hubSource', 'reviewed_external');
  await expect(page.locator('.hubempty h3').first()).toHaveText('Nothing approved in grade boundaries for this selection yet');
  await expect(page.locator('.hubempty')).toContainText('Grade boundaries for each session are published to schools in the Programme Resource Centre.');
  await expect(page.locator('.hubempty .rcard').first()).toContainText('Official Source');
});

test('keyboard: reach the Hub, search, open a resource and bookmark it', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.nav', { hasText: 'Resource Hub' })).toBeVisible();
  let reached = false;
  for (let i = 0; i < 40 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = (await page.evaluate(() => document.activeElement?.textContent?.trim())) === 'Resource Hub';
  }
  expect(reached).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#resources$/);
  await expect(page.locator('#hubResults .rcard').first()).toBeVisible();
  await page.focus('#hubReset');
  await page.keyboard.press('Enter');
  await expect(page.locator('#hubQ')).toBeFocused();
  await page.keyboard.type('personal project');
  const view = page.locator('#hubResults .rcard', { hasText: 'supervisor planning template' }).locator('button:has-text("View")');
  await view.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#resource\/pf-myp-personal-project-planner$/);
  await page.locator('#rvActs button.bm').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#rvActs button.bm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.nav[aria-current="page"]')).toHaveText('Resource Hub');
});
