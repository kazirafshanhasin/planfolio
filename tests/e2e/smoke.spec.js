import { test, expect } from '@playwright/test';

const HASHES = ['annual-plan', 'unit-plan', 'lesson-plan', 'formative', 'summative', 'markscheme', 'worksheet', 'differentiated', 'homework', 'slides'];

test.describe('every module produces a labelled demo template', () => {
  for (const prog of ['MYP', 'DP']) {
    for (const h of HASHES) {
      test(`${prog} ${h}`, async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        await page.goto('./');
        await page.click(`.seg button[data-prog=${prog}]`);
        await page.goto(`./#${h}`);
        await page.click('#genBtn');
        await expect(page.locator('#doc blockquote').first()).toContainText('Demo template, not AI-generated');
        await expect(page.locator('#checks .ck.bad')).toHaveCount(h === 'annual-plan' && prog === 'DP' ? 1 : 0);
        await expect(page.locator('#meta')).toContainText('Demo template');
        expect(errors).toEqual([]);
      });
    }
  }
});

test('switching programme never shows the other programme\'s draft', async ({ page }) => {
  await page.goto('./#lesson-plan');
  await expect(page.locator('#meta')).toContainText('MYP');
  await page.click('.seg button[data-prog=DP]');
  await expect(page.locator('#empty')).toBeVisible();
  await page.click('#genBtn');
  await expect(page.locator('#meta')).toContainText('DP · Mathematics: analysis and approaches');
  await page.click('.seg button[data-prog=MYP]');
  await expect(page.locator('#meta')).toContainText('MYP · Mathematics');
});

test('logo follows the theme toggle and switches to the mark under 900px', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  const visibleLogo = () => page.evaluate(() => [...document.querySelectorAll('.brand img')].find((i) => i.getBoundingClientRect().width > 0).currentSrc.split('/').pop());
  expect(await visibleLogo()).toBe('logo-light.svg');
  await page.click('#themeBtn');
  expect(await visibleLogo()).toBe('logo-dark.svg');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await visibleLogo()).toBe('mark-dark.svg');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
