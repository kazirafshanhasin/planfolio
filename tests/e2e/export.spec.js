// Word and PDF exports: settings dialog, school logo, Planfolio logo option, paper and orientation.
// The files are written to disk and opened (unzipped, or printed to PDF) so their contents are checked, not just the clicks.
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { TEST_KEY } from './helpers.js';

const LOGO = 'tests/e2e/fixtures/school-logo.png';
const keep = (from, name) => { // PF_EXPORTS=dir keeps copies for a person to open
  if (!process.env.PF_EXPORTS) return;
  mkdirSync(process.env.PF_EXPORTS, { recursive: true });
  copyFileSync(from, `${process.env.PF_EXPORTS}/${name}`);
};

async function stubPrint(page) {
  await page.addInitScript(() => { window.__printed = 0; window.print = () => { window.__printed += 1; }; });
}

test('Word export: Planfolio logo off by default, school logo and name, landscape, Arial, no key', async ({ page }, info) => {
  await page.goto('./#summative');
  await page.click('[data-prog="DP"]');
  await page.click('details.adv summary');
  await page.selectOption('#fCalc', 'Permitted (GDC)');
  await page.click('#genBtn');
  // A key saved in this tab must never reach the file.
  await page.evaluate((k) => sessionStorage.setItem('pf-gemini-key', k), TEST_KEY);
  await page.click('#aDocx');
  const dlg = page.locator('#exportDlg');
  await expect(dlg).toBeVisible();
  await expect(page.locator('#expTitle')).toHaveText('Download Word file');
  await expect(page.locator('#expWhat')).toContainText('Teacher version');
  await expect(page.locator('#expPf')).not.toBeChecked();

  await page.setInputFiles('#expLogo', LOGO);
  await expect(page.locator('#expLogoPrev')).toBeVisible();
  await expect(page.locator('#expLogoRemove')).toBeVisible();
  await page.fill('#expSchool', 'Riverside Academy');
  await page.selectOption('#expPaper', 'A4');
  await page.selectOption('#expOrient', 'landscape');
  await page.check('#expPf');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#expGo')]);
  expect(dl.suggestedFilename()).toMatch(/\.docx$/);
  const file = info.outputPath('export.docx');
  await dl.saveAs(file);
  keep(file, 'DP-summative-landscape-logos.docx');
  await expect(dlg).toBeHidden();
  await expect(page.locator('#toast')).toContainText('Word file downloaded');
  await expect(page.locator('#donate')).toBeHidden(); // never a donation prompt after an export

  const files = unzipSync(new Uint8Array(readFileSync(file)));
  const all = (re) => Object.entries(files).filter(([n]) => re.test(n)).map(([, d]) => strFromU8(d)).join('\n');
  const docXml = all(/^word\/document\.xml$/);
  const head = all(/^word\/header\d*\.xml$/);
  expect(Object.keys(files).filter((n) => n.startsWith('word/media/'))).toHaveLength(2);
  expect(head).toContain('Riverside Academy');
  expect(head).toContain('descr="Planfolio"');
  expect(docXml).toMatch(/<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"\/>/);
  expect(docXml).toContain('Calculator');
  expect(docXml).toContain('not affiliated with or endorsed by the International Baccalaureate Organization');
  for (const r of (`${docXml}${head}`.match(/<w:r>[\s\S]*?<\/w:r>/g) || []).filter((x) => x.includes('<w:t'))) expect(r).toContain('w:ascii="Arial"');
  for (const [, d] of Object.entries(files)) expect(Buffer.from(d).includes(TEST_KEY)).toBe(false);

  // Choices are remembered for the next export.
  await page.click('#aDocx');
  await expect(page.locator('#expSchool')).toHaveValue('Riverside Academy');
  await expect(page.locator('#expOrient')).toHaveValue('landscape');
  await expect(page.locator('#expPf')).toBeChecked();
  await page.click('#expLogoRemove');
  await expect(page.locator('#expLogoPrev')).toBeHidden();
  await page.click('#expCancel');
});

test('Word export without options has no header images', async ({ page }, info) => {
  await page.goto('./#lesson-plan');
  await page.click('#genBtn');
  await page.click('#aDocx');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#expGo')]);
  const file = info.outputPath('plain.docx');
  await dl.saveAs(file);
  keep(file, 'MYP-lesson-plain.docx');
  const files = unzipSync(new Uint8Array(readFileSync(file)));
  expect(Object.keys(files).some((n) => n.startsWith('word/media/'))).toBe(false);
  expect(strFromU8(files['word/document.xml'])).toContain('Curriculum record');
});

test('student version exports without teacher-only parts', async ({ page }, info) => {
  await page.goto('./#summative');
  await page.click('#genBtn');
  await page.click('#audTabs [data-aud="student"]');
  await page.click('#aDocx');
  await expect(page.locator('#expWhat')).toContainText('Student version');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#expGo')]);
  expect(dl.suggestedFilename()).toContain('student');
  const file = info.outputPath('student.docx');
  await dl.saveAs(file);
  keep(file, 'MYP-summative-student.docx');
  const doc = strFromU8(unzipSync(new Uint8Array(readFileSync(file)))['word/document.xml']);
  expect(doc).not.toContain('Teacher markscheme');
  expect(doc).not.toContain('Curriculum record');
});

test('school logo upload refuses other file types', async ({ page }) => {
  await page.goto('./#lesson-plan');
  await page.click('#genBtn');
  await page.click('#aDocx');
  await page.setInputFiles('#expLogo', 'tests/e2e/fixtures/paper.txt');
  await expect(page.locator('#toast')).toContainText('Use a PNG or JPG image');
  await expect(page.locator('#expLogoPrev')).toBeHidden();
});

test('PDF export: print layout with logos, paper and orientation, and a real PDF from it', async ({ page }, info) => {
  await stubPrint(page);
  await page.goto('./#lesson-plan');
  await page.click('#genBtn');
  await page.click('#aPdf');
  await expect(page.locator('#expTitle')).toHaveText('Print or save as PDF');
  await page.setInputFiles('#expLogo', LOGO);
  await page.fill('#expSchool', 'Riverside Academy');
  await page.selectOption('#expPaper', 'Letter');
  await page.selectOption('#expOrient', 'portrait');
  await page.check('#expPf');
  await page.click('#expGo');
  await expect.poll(() => page.evaluate(() => window.__printed)).toBe(1);

  const area = page.locator('#printArea');
  await expect(area.locator('.pschool')).toContainText('Riverside Academy');
  await expect(area.locator('.pschool img')).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect(area.locator('img.ppf')).toHaveAttribute('alt', 'Planfolio');
  await expect(area.locator('.pdisc')).toContainText('not affiliated with or endorsed by the International Baccalaureate Organization');
  expect(await page.evaluate(() => [...document.adoptedStyleSheets].map((s) => [...s.cssRules].map((r) => r.cssText).join('')).join(''))).toMatch(/size: letter( portrait)?;/);

  // Make the PDF the browser's print dialog would make, and check it.
  await page.emulateMedia({ media: 'print' });
  const pdf = await page.pdf({ preferCSSPageSize: true });
  const file = info.outputPath('lesson.pdf');
  writeFileSync(file, pdf);
  keep(file, 'MYP-lesson-letter-logos.pdf');
  const raw = pdf.toString('latin1');
  expect(raw).toMatch(/\/MediaBox \[0 0 612 792\]/); // US Letter in points
  expect(raw).toMatch(/Arial|LiberationSans/); // Arial, or its metric twin where Arial is not installed
});

test('PDF export in A4 landscape', async ({ page }, info) => {
  await stubPrint(page);
  await page.goto('./#annual-plan');
  await page.click('#genBtn');
  await page.click('#aPdf');
  await page.selectOption('#expPaper', 'A4');
  await page.selectOption('#expOrient', 'landscape');
  await page.click('#expGo');
  await expect.poll(() => page.evaluate(() => window.__printed)).toBe(1);
  await expect(page.locator('#printArea .phead')).toHaveCount(0); // no logos or name chosen
  await page.emulateMedia({ media: 'print' });
  const pdf = await page.pdf({ preferCSSPageSize: true });
  const file = info.outputPath('annual.pdf');
  writeFileSync(file, pdf);
  keep(file, 'MYP-annual-A4-landscape.pdf');
  expect(pdf.toString('latin1')).toMatch(/\/MediaBox \[0 0 841\.9\d* 594\.9\d*\]/);
});
