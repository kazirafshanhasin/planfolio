import { test, expect } from '@playwright/test';
import { withGemini, TEST_KEY } from './helpers.js';

test('connected workflow: unit to lessons to worksheet, summative to markscheme, without re-entering context', async ({ page }) => {
  await page.goto('./#unit-plan');
  await page.fill('#fUnit', 'Fractions');
  await page.click('#genBtn');
  await page.click('#next button:has-text("Lesson plan")');
  await expect(page).toHaveURL(/#lesson-plan$/);
  await expect(page.locator('#fStatus')).toContainText('Building on Unit plan: Fractions');
  await expect(page.locator('#fUnit')).toHaveValue('Fractions');
  await page.click('#genBtn');
  await expect(page.locator('#meta')).toContainText('built from Unit plan: Fractions');
  await page.click('#next button:has-text("Worksheet")');
  await page.click('#genBtn');
  await expect(page.locator('#meta')).toContainText('built from Lesson plan: Fractions');
  await page.goto('./#summative');
  await page.click('#genBtn');
  await page.click('#next button:has-text("Markscheme")');
  await page.click('#genBtn');
  await expect(page.locator('#checks')).toContainText('Paper match · 8 of 8 questions');
  await expect(page.locator('#checks .ck.bad')).toHaveCount(0);
});

test('saved documents: save, rename, filter by subject, reopen, duplicate, delete', async ({ page }) => {
  await page.goto('./#lesson-plan');
  await page.click('#genBtn');
  await page.click('#aSave');
  await expect(page.locator('#toast')).toContainText('Saved in this browser');
  await expect(page.locator('#docCount')).toHaveText('1');
  await page.goto('./#saved-documents');
  await page.click('button[aria-label^="Rename"]');
  await page.fill('.rename input', 'Fractions week 1');
  await page.keyboard.press('Enter');
  await expect(page.locator('#savedList b')).toHaveText('Fractions week 1');
  await expect(page.locator('#qSubj option')).toHaveText(['All subjects', 'Mathematics']);
  await page.selectOption('#qSubj', 'Mathematics');
  await expect(page.locator('#savedList .drow')).toHaveCount(1);
  await page.click('button[aria-label="Duplicate Fractions week 1"]');
  await expect(page.locator('#savedList .drow')).toHaveCount(2);
  await page.click('button[aria-label="Delete Fractions week 1 (copy)"]');
  await expect(page.locator('#savedList .drow')).toHaveCount(1);
  await page.click('button[aria-label="Open Fractions week 1"]');
  await expect(page).toHaveURL(/#lesson-plan$/);
  await page.click('#aSave');
  await page.goto('./#saved-documents');
  await expect(page.locator('#savedList .drow')).toHaveCount(1); // saved over the same document
  await expect(page.locator('#savedList b')).toHaveText('Fractions week 1');
});

test('backup export never contains the key, and import restores documents', async ({ page }) => {
  const KEY = TEST_KEY;
  await withGemini(page, () => `## Slide 1: Start\n- **On screen:** The key is ${KEY} oops\n- **Time:** 60 min\n`);
  await page.goto('./#slides');
  await page.click('#genBtn');
  await page.click('#aSave');
  await page.goto('./#saved-documents');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#expProj')]);
  const json = await (await dl.createReadStream()).toArray().then((c) => Buffer.concat(c).toString());
  expect(json).not.toContain(KEY);
  expect(JSON.parse(json).docs).toHaveLength(1);
  await page.click('#clearAll');
  await page.click('#clearAll');
  await expect(page.locator('#savedList')).toContainText('Nothing saved yet');
  await page.setInputFiles('#impProj', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(json) });
  await expect(page.locator('#toast')).toContainText('Imported 1 documents');
  await expect(page.locator('#savedList .drow')).toHaveCount(1);
});

test('donation dialog opens only on request and closes with Escape', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#donate')).toBeHidden();
  await page.click('#coffeeBtn');
  await expect(page.locator('#donate')).toBeVisible();
  await expect(page.locator('#donate')).toContainText('Every donation goes to the charity, not to Planfolio');
  await expect(page.locator('#donNums .numrow')).toHaveCount(3);
  await page.click('#dAb');
  await expect(page.locator('#donBank')).toContainText('Premier Bank Limited');
  await expect(page.locator('#donBank')).toContainText('0012100001135');
  await expect(page.locator('#donBank button[aria-label="Copy 235274001"]')).toBeVisible();
  await expect(page.locator('#donFb')).toBeHidden(); // no Facebook address yet
  await page.keyboard.press('Escape');
  await expect(page.locator('#donate')).toBeHidden();
});

test('every draft carries the curriculum stamp, teacher view only', async ({ page }) => {
  await page.goto('./');
  await page.click('.seg button[data-prog=DP]');
  await page.goto('./#summative');
  await page.fill('#fExam', '2029');
  await page.click('#genBtn');
  await expect(page.locator('#doc')).toContainText('Curriculum record');
  await expect(page.locator('#doc')).toContainText('Guide first assessed May 2029');
  await expect(page.locator('#doc')).toContainText('https://www.ibo.org/');
  await page.click('#audTabs [data-aud=student]');
  await expect(page.locator('#doc')).not.toContainText('Curriculum record');
});

test('the version hint follows the exam session, and the curriculum page reads the records', async ({ page }) => {
  await page.goto('./');
  await page.click('.seg button[data-prog=DP]');
  await page.goto('./#lesson-plan');
  await page.fill('#fExam', '2028');
  await page.selectOption('#fSession', 'November');
  await expect(page.locator('#verHint')).toContainText('last assessment November 2028');
  await page.selectOption('#fSession', 'May');
  await page.fill('#fExam', '2029');
  await page.locator('#fExam').dispatchEvent('input');
  await expect(page.locator('#verHint')).toContainText('first assessment May 2029');
  await page.goto('./#curriculum');
  await expect(page.locator('#recordNote')).toContainText('DP course records');
  await expect(page.locator('#transTable')).toContainText('Mathematics: analysis and approaches');
  await expect(page.locator('#transTable')).toContainText('November 2028');
  await expect(page.locator('#projTable')).toContainText('Personal project');
});
