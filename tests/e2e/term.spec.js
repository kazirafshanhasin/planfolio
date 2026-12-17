// The term set: one form, a whole term drafted, each document reviewed, everything downloaded.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
import { withGemini, userText, TEST_KEY } from './helpers.js';

const FRACTIONS = { unit: 'Fractions', topics: 'Equivalent fractions; comparing and ordering; adding and subtracting; fractions in context', cls: '24', hours: '40', start: '2027-01-10', end: '2027-04-01', perWeek: '4', week: 'sun-thu' };

async function fillTerm(page, f) {
  await page.goto('./#new-term');
  if (f.prog) await page.click(`.seg [data-prog="${f.prog}"]`);
  if (f.group) await page.selectOption('#tGroup', f.group);
  if (f.subject) await page.selectOption('#tSubject', f.subject);
  if (f.year) await page.selectOption('#tYear', f.year);
  if (f.level) await page.selectOption('#tLevel', f.level);
  await page.fill('#tUnit', f.unit);
  await page.fill('#tTopics', f.topics);
  await page.fill('#tClass', f.cls);
  await page.fill('#tHours', f.hours);
  await page.fill('#tStart', f.start);
  await page.fill('#tEnd', f.end);
  await page.fill('#tPerWeek', f.perWeek);
  await page.check(`input[name="tWeek"][value="${f.week}"]`);
}
const token = (page, name) => page.evaluate((n) => {
  const i = document.createElement('i'); i.style.color = `var(${n})`; document.body.append(i);
  const c = getComputedStyle(i).color; i.remove(); return c;
}, name);

/** Answer lesson batches with the lessons asked for, other requests with a small document. */
function batchReply(body) {
  const u = userText(body);
  const asked = [...u.matchAll(/^- (## Lesson (\d+)[^\n(]*)/gm)];
  if (asked.length) return asked.map((m) => `${m[1].trim()}\n### Timing (50 minutes)\n| Time | Phase |\n| --- | --- |\n| 50 min | Whole lesson |`).join('\n');
  if (/summative/i.test(u.split('## Curriculum context')[0])) return '# Summative\n**Question 1.** Simplify 2/4. **[30 marks]**\n\n---\n\n## Teacher markscheme\n| Question | Answer | Marks |\n| --- | --- | --- |\n| 1 | 1/2 | 30 |';
  return '# Draft from Gemini\n## Task 1\nA task.\n';
}

test('demo term set, MYP: the whole term, dated, in orange', async ({ page }) => {
  await fillTerm(page, FRACTIONS);
  await page.click('#tMake');
  await expect(page).toHaveURL(/#term\//);
  await expect(page.locator('#tbBanner h1')).toHaveText('Fractions');
  await expect(page.locator('#tbStats')).toContainText('48');
  await expect(page.locator('#tbStats')).toContainText('40 h');
  await expect(page.locator('#tbStats')).toContainText('24');
  await expect(page.locator('#tbLessons .lcard')).toHaveCount(48);
  await expect(page.locator('#tbLessons .lcard').first()).toContainText('Sun 10 Jan');
  await expect(page.locator('#tbLessons .lstatus', { hasText: 'Ready to review' })).toHaveCount(48);
  await expect(page.locator('#tbTypes .tcard[data-kind="summative"]')).toContainText('Done');
  expect(await page.locator('#tbBanner').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await token(page, '--myp'));
});

test('demo term set, DP: Monday to Friday, in sky blue', async ({ page }) => {
  await fillTerm(page, { ...FRACTIONS, prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', unit: 'Differentiation', topics: 'Gradient; the power rule; tangents and normals', start: '2027-01-11', end: '2027-03-26', week: 'mon-fri' });
  await page.click('#tMake');
  await expect(page.locator('#tbLessons .lcard').first()).toContainText('Mon 11 Jan');
  expect(await page.locator('#tbBanner').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await token(page, '--dp'));
});

test('checks show on each lesson card, and an edit is kept and marked', async ({ page }) => {
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-28' });
  await page.click('#tMake');
  await expect(page.locator('#tbLessons .lcheck.ok')).toHaveCount(12);
  await page.click('#tbLessons .lcard >> nth=2');
  await expect(page).toHaveURL(/#term\/[^/]+\/lesson-3$/);
  await expect(page.locator('#toolTitle')).toContainText('Lesson 3');
  await expect(page.locator('#brief')).toBeHidden();
  await page.click('#tEdit');
  const text = await page.locator('#editor').inputValue();
  await page.fill('#editor', text.replace(/\| 5 min \|/, '| 9 min |').replace(/\| (\d+) min \| Starter/, '| 99 min | Starter'));
  await page.click('#tPrev');
  await page.click('#backToTerm');
  await expect(page.locator('#tbLessons .lcard >> nth=2')).toContainText('Edited');
  await expect(page.locator('#tbLessons .lcard').nth(2).locator('.lcheck.bad')).toContainText('check failed');
  await page.reload();
  await expect(page.locator('#tbLessons .lcard >> nth=2')).toContainText('Edited');
});

test('download everything: one ZIP named after the unit', async ({ page }, info) => {
  await fillTerm(page, FRACTIONS);
  await page.click('#tMake');
  await expect(page.locator('#tbLessons .lstatus', { hasText: 'Ready to review' })).toHaveCount(48);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#tbDownload')]);
  expect(dl.suggestedFilename()).toBe('Fractions term set.zip');
  const file = info.outputPath('term.zip');
  await dl.saveAs(file);
  expect(Object.keys(unzipSync(new Uint8Array(readFileSync(file)))).sort()).toEqual(['01 Unit planner.docx', '02 Lesson plans.docx', '03 Formative 1.docx', '03 Formative 2.docx', '03 Formative 3.docx', '04 Summative.docx']);
});

test('AI term set: waits at the free limit, then finishes; key only in the header; class size in the prompt', async ({ page }) => {
  await page.clock.install();
  let n = 0;
  const calls = await withGemini(page, (body) => { n++; return n >= 2 && n <= 4 ? { status: 429, message: 'Quota exceeded for metric: requests per minute' } : batchReply(body); });
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-28' });
  await page.click('#tMake');
  for (const sec of [15, 30, 60]) {
    await expect(page.locator('#tbNote')).toContainText(`Waiting for Gemini's free limit, about ${sec} seconds`);
    await page.clock.fastForward(sec * 1000 + 1000);
  }
  await expect(page.locator('#tbLessons .lstatus', { hasText: 'Ready to review' })).toHaveCount(12);
  const gens = calls.filter((c) => /generateContent/.test(c.url));
  expect(gens.every((c) => c.headers['x-goog-api-key'] === TEST_KEY && !c.url.includes(TEST_KEY))).toBe(true);
  expect(gens.some((c) => userText(c.body).includes('"classSize": 24'))).toBe(true);
});

test('reload mid-draft: Continue drafting picks up where it stopped', async ({ page }) => {
  let n = 0, hold = true;
  const asked = [];
  await withGemini(page, async (body) => {
    n++;
    asked.push(userText(body).match(/Write lessons (\d+) to (\d+)/)?.[0] || userText(body).slice(8, 40));
    if (n === 3 && hold) await new Promise(() => {}); // never answers: the tab is reloaded first
    return batchReply(body);
  });
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-28' });
  await page.click('#tMake');
  await expect(page.locator('#tbLessons .lstatus', { hasText: 'Ready to review' })).toHaveCount(6);
  hold = false;
  await page.reload();
  await expect(page.locator('#tbContinue')).toBeVisible();
  const before = asked.length;
  await page.click('#tbContinue');
  await expect(page.locator('#tbLessons .lstatus', { hasText: 'Ready to review' })).toHaveCount(12);
  expect(asked.slice(before).some((a) => /Write lessons 1 to 6/.test(a))).toBe(false);
});

test('impossible dates are refused before anything is sent', async ({ page }) => {
  const calls = await withGemini(page, batchReply);
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-01' });
  await page.click('#tMake');
  await expect(page.locator('#tStatus')).toContainText('The term ends before it starts');
  await expect(page).toHaveURL(/#new-term$/);
  expect(calls.filter((c) => /generateContent/.test(c.url))).toHaveLength(0);
});

test('My terms: listed, renamed, duplicated and deleted', async ({ page }) => {
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-28' });
  await page.click('#tMake');
  await expect(page.locator('#tbLessons .lcard')).toHaveCount(12);
  await page.goto('./#terms');
  await expect(page.locator('#termList .trow')).toHaveCount(1);
  await page.click('button[aria-label="Rename Fractions"]');
  await page.fill('#termList .rename input', 'Fractions, Term 2');
  await page.keyboard.press('Enter');
  await expect(page.locator('#termList .trow b')).toHaveText('Fractions, Term 2');
  await page.click('button[aria-label="Duplicate Fractions, Term 2"]');
  await expect(page.locator('#termList .trow')).toHaveCount(2);
  page.once('dialog', (d) => d.accept());
  await page.click('button[aria-label="Delete Fractions, Term 2"]');
  await expect(page.locator('#termList .trow')).toHaveCount(1);
});

test('More tools keeps the ten single tools, saved documents and curriculum resources', async ({ page }) => {
  await page.goto('./#more-tools');
  for (const name of ['Annual curriculum plan', 'Unit planner', 'Lesson planner', 'Formative assessment', 'Summative assessment', 'Markscheme', 'Worksheet', 'Differentiated tasks', 'Homework', 'Teaching slides', 'Saved documents', 'Curriculum resources']) {
    await expect(page.locator('#v-more-tools').getByRole('button', { name, exact: true })).toBeVisible();
  }
  await page.locator('#v-more-tools').getByRole('button', { name: 'Lesson planner', exact: true }).click();
  await expect(page).toHaveURL(/#lesson-plan$/);
  await expect(page.locator('#brief')).toBeVisible();
});

test('new screens fit 390px and work from the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-28' });
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await sideways()).toBe(0);
  await page.focus('#tMake');
  await page.keyboard.press('Enter');
  await expect(page.locator('#tbLessons .lcard')).toHaveCount(12);
  expect(await sideways()).toBe(0);
  await page.focus('#tbLessons .lcard >> nth=0');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/lesson-1$/);
  for (const h of ['terms', 'more-tools']) { await page.goto(`./#${h}`); expect(await sideways(), h).toBe(0); }
});

test('switching programme on the form keeps what the teacher typed', async ({ page }) => {
  await page.goto('./#new-term');
  await page.fill('#tUnit', 'Typed unit');
  await page.fill('#tTopics', 'Typed topic one; typed topic two');
  await page.fill('#tHours', '33');
  await page.click('.seg [data-prog="DP"]');
  await expect(page.locator('#tUnit')).toHaveValue('Typed unit');
  await expect(page.locator('#tTopics')).toHaveValue('Typed topic one; typed topic two');
  await expect(page.locator('#tHours')).toHaveValue('33');
  await expect(page.locator('#tYear option').first()).toHaveText('DP 1');
  // The subject follows the shared brief for that programme, not the first entry in the list.
  await expect(page.locator('#tGroup')).toHaveValue('Mathematics');
  await expect(page.locator('#tSubject')).toHaveValue('Mathematics: analysis and approaches');
});

test('deleting a term while it drafts removes it for good', async ({ page }) => {
  let n = 0;
  await withGemini(page, async (body) => { n++; if (n >= 2) await new Promise((r) => setTimeout(r, 1500)); return batchReply(body); });
  await fillTerm(page, { ...FRACTIONS, end: '2027-01-28' });
  await page.click('#tMake');
  await expect(page.locator('#tbStop')).toBeVisible();
  await page.goto('./#terms');
  page.once('dialog', (d) => d.accept());
  await page.click('button[aria-label="Delete Fractions"]');
  await expect(page.locator('#termList .trow')).toHaveCount(0);
  await page.waitForTimeout(2500); // the request that was running finishes
  await page.reload();
  await expect(page.locator('#termList .trow')).toHaveCount(0);
});

test('New term is in colour blocks: a live programme banner, numbered steps and a preview of what you get', async ({ page }) => {
  await page.goto('./#new-term');
  await page.click('.seg [data-prog="MYP"]');
  expect(await page.locator('#ntBanner').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await token(page, '--myp'));
  await page.fill('#tUnit', 'Fractions');
  await expect(page.locator('#ntTitle')).toHaveText('Fractions');
  await page.fill('#tTopics', FRACTIONS.topics);
  await page.fill('#tHours', '40');
  await page.fill('#tStart', '2027-01-10');
  await page.fill('#tEnd', '2027-04-01');
  await page.fill('#tPerWeek', '4');
  await page.check('input[name="tWeek"][value="sun-thu"]');
  await expect(page.locator('#ntStats')).toContainText('48');
  await expect(page.locator('#ntStats')).toContainText('12');
  await expect(page.locator('#ntPreview')).toContainText('48 lesson plans');
  await expect(page.locator('#ntPreview')).toContainText('3 formatives');
  await expect(page.locator('.step .stepnum')).toHaveText(['1', '2', '3', '4']);
  expect(await page.locator('.step').first().evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await token(page, '--myp-tint'));
  await page.fill('#tEnd', '2027-01-28');
  await expect(page.locator('#ntPreview')).toContainText('12 lesson plans');
  await page.click('.seg [data-prog="DP"]');
  expect(await page.locator('#ntBanner').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await token(page, '--dp'));
  await expect(page.locator('#tUnit')).toHaveValue('Fractions');
});

test('page headers are colour blocks in the programme tint', async ({ page }) => {
  await page.goto('./#terms');
  await page.click('.seg [data-prog="MYP"]');
  for (const h of ['terms', 'more-tools', 'connect-ai', 'help']) {
    await page.goto(`./#${h}`);
    const head = page.locator(`#${({ terms: 'v-terms', 'more-tools': 'v-more-tools', 'connect-ai': 'v-connect-ai', help: 'v-help' })[h]} .vhead`);
    expect(await head.evaluate((e) => getComputedStyle(e).backgroundColor), h).toBe(await token(page, '--myp-tint'));
  }
});
