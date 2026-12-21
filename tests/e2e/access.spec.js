// Keyboard navigation, the 390px layout on every view, and theme switching that sticks.
import { test, expect } from '@playwright/test';

const HASHES = ['new-term', 'terms', 'more-tools', 'annual-plan', 'unit-plan', 'lesson-plan', 'formative', 'summative', 'markscheme', 'worksheet', 'differentiated', 'homework', 'slides', 'saved-documents', 'curriculum', 'resources', 'resource/pf-dp-aa-integration-practice', 'resource/ib-prc-assessment', 'connect-ai', 'help'];
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const focused = (page) => page.evaluate(() => ({ id: document.activeElement?.id, text: document.activeElement?.textContent?.trim().slice(0, 60), tag: document.activeElement?.tagName }));

/** Press Tab until the focused element matches, like a keyboard user would. */
async function tabTo(page, match, limit = 80) {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press('Tab');
    const f = await focused(page);
    if (match(f)) return f;
  }
  throw new Error('Never reached the control with Tab');
}

const ringVisible = (page) => page.evaluate(() => {
  const s = getComputedStyle(document.activeElement);
  return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');
});

test('keyboard: skip link, navigation, generate, and dialogs that return focus', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  expect((await focused(page)).text).toBe('Skip to content');
  await expect(page.locator('.skip')).toBeInViewport();
  await page.keyboard.press('Enter');
  expect((await focused(page)).id).toBe('main');

  await page.goto('./');
  await tabTo(page, (f) => f.text === 'More tools');
  expect(await ringVisible(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#more-tools$/);
  await expect(page.locator('#v-more-tools')).toBeVisible();
  await tabTo(page, (f) => f.text === 'Lesson planner');
  expect(await ringVisible(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#lesson-plan$/);

  await tabTo(page, (f) => f.id === 'genBtn');
  expect(await ringVisible(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('#doc h1')).toContainText('Lesson planner');

  // Export dialog: opens from the keyboard, Escape closes it and focus returns to the button.
  await page.focus('#aDocx');
  await page.keyboard.press('Enter');
  await expect(page.locator('#exportDlg')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('#exportDlg').contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('#exportDlg')).toBeHidden();
  expect((await focused(page)).id).toBe('aDocx');

  // Donation dialog the same way.
  await page.focus('#coffeeBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#donate')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#donate')).toBeHidden();
  expect((await focused(page)).id).toBe('coffeeBtn');
});

test('keyboard: programme switch, theme and audience tabs work with Enter and Space', async ({ page }) => {
  await page.goto('./#summative');
  await page.focus('.seg [data-prog="DP"]');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-prog', 'DP');
  await page.focus('#themeBtn');
  await page.keyboard.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light/);
  await page.focus('#genBtn');
  await page.keyboard.press('Enter');
  await page.focus('#audTabs [data-aud="student"]');
  await page.keyboard.press('Enter');
  await expect(page.locator('#audTabs [data-aud="student"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#doc')).not.toContainText('Teacher markscheme');
});

for (const prog of ['MYP', 'DP']) {
  test(`390px: every view fits the screen without sideways scrolling (${prog})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((p) => localStorage.setItem('pf-prog', JSON.stringify(p)), prog);
    for (const h of HASHES) {
      await page.goto(`./#${h}`);
      if (await page.locator('#genBtn').isVisible()) await page.click('#genBtn');
      expect(await sideways(page), `${prog} #${h}`).toBe(0);
    }
    await page.goto('./#lesson-plan');
    await page.click('#aDocx');
    expect(await page.locator('#exportDlg').evaluate((d) => d.getBoundingClientRect().right <= innerWidth)).toBe(true);
    expect(await sideways(page)).toBe(0);
  });
}

test('theme choice is remembered after a reload, with the matching logo', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  const before = await page.locator('html').getAttribute('data-theme');
  await page.click('#themeBtn');
  const chosen = await page.locator('html').getAttribute('data-theme');
  expect(chosen).not.toBe(before);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', chosen);
  const visibleLogo = () => page.evaluate(() => [...document.querySelectorAll('.brand img')].find((i) => i.getBoundingClientRect().width > 0).currentSrc.split('/').pop());
  await expect.poll(visibleLogo).toBe(chosen === 'dark' ? 'logo-dark.svg' : 'logo-light.svg');
});
