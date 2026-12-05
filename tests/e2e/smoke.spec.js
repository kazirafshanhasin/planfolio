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
