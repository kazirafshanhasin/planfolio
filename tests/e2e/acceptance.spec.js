// The ten acceptance scenarios from the master development prompt (section 23), run through the interface.
// Each test name says how it ran: "demo" (built-in templates, no AI), "Gemini mocked" (requests answered here),
// never "live". A live Gemini run is a separate, manual check with the owner's own key.
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { withGemini, userText, systemText, TEST_KEY } from './helpers.js';
import { APP } from '../../src/config.js';

const noFailedChecks = async (page) => {
  await expect(page.locator('#checks')).toBeVisible();
  await expect(page.locator('#checks .ck.bad')).toHaveCount(0);
};

async function brief(page, f) {
  if (f.prog) await page.click(`.seg [data-prog="${f.prog}"]`);
  if (f.group) await page.selectOption('#fGroup', f.group);
  if (f.subject) await page.selectOption('#fSubject', f.subject);
  if (f.year) await page.selectOption('#fYear', f.year);
  if (f.level) await page.selectOption('#fLevel', f.level);
  if (f.session) await page.selectOption('#fSession', f.session);
  if (f.exam) await page.fill('#fExam', String(f.exam));
  if (f.unit) await page.fill('#fUnit', f.unit);
  if (f.topics) await page.fill('#fTopics', f.topics);
  if (f.dur) await page.fill('#fDur', String(f.dur));
  if (f.qty) await page.fill('#fQty', String(f.qty));
  if (f.marks || f.calc) {
    if (!(await page.locator('details.adv').evaluate((d) => d.open))) await page.click('details.adv summary');
    if (f.marks) await page.fill('#fMarks', String(f.marks));
    if (f.calc) await page.selectOption('#fCalc', f.calc);
  }
}

const generate = async (page) => {
  await page.click('#genBtn');
  await expect(page.locator('#doc')).not.toBeEmpty();
};
const next = async (page, name) => {
  await page.click(`#next button:has-text("${name}")`);
  await page.click('#genBtn');
};

test.describe('acceptance', () => {
  test('Test 01: MYP 1 Mathematics, Fractions, 60 min x 5 lessons: unit, lessons, worksheet, formative, criterion-aligned summative (demo)', async ({ page }) => {
    await page.goto('./#unit-plan');
    await brief(page, { prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', year: 'MYP 1', unit: 'Fractions', dur: 60, qty: 5 });
    await generate(page);
    await noFailedChecks(page);
    await expect(page.locator('#doc')).toContainText('Statement of inquiry');
    await expect(page.locator('#doc table').nth(2).locator('tbody tr')).toHaveCount(5);

    await page.goto('./#lesson-plan');
    await generate(page);
    for (let i = 1; i <= 5; i++) await expect(page.locator('#checks')).toContainText(`Lesson ${i} · 60 of 60 min`);
    await noFailedChecks(page);

    for (const hash of ['worksheet', 'formative']) {
      await page.goto(`./#${hash}`);
      await generate(page);
      await noFailedChecks(page);
    }

    await page.goto('./#summative');
    await generate(page);
    await noFailedChecks(page);
    const doc = page.locator('#doc');
    await expect(doc).toContainText('Criteria assessed');
    await expect(doc).toContainText('Raw marks are not criterion levels');
    await expect(doc).not.toContainText('Paper 1'); // no DP paper language in MYP
  });

  test('Test 01: the MYP 1 Fractions brief and the matching curriculum record reach Gemini (Gemini mocked)', async ({ page }) => {
    const calls = await withGemini(page, () => '# Lesson plan: Fractions\n\n## Lesson 1: Equivalent fractions\n| Time | Phase |\n| --- | --- |\n| 60 min | Whole lesson |\n');
    await page.goto('./#lesson-plan');
    await brief(page, { prog: 'MYP', group: 'Mathematics', subject: 'Mathematics', year: 'MYP 1', unit: 'Fractions', dur: 60, qty: 5 });
    await generate(page);
    const gen = calls.find((c) => /generateContent/.test(c.url));
    const u = userText(gen.body), s = systemText(gen.body);
    for (const want of ['MYP 1', 'Fractions', '60', 'Established MYP framework', 'Knowing and understanding']) expect(u).toContain(want);
    expect(u).toContain('"quantity": 5');
    expect(u).toContain('"quantityMeans": "Number of lessons"');
    expect(s).toMatch(/Never reproduce or paraphrase IB past papers/);
    expect(s).toContain('Confirm in your guide');
    expect(gen.headers['x-goog-api-key']).toBe(TEST_KEY);
    expect(gen.url).not.toContain(TEST_KEY);
    await expect(page.locator('#meta')).toContainText('AI draft');
  });

  test('Test 02: MYP interdisciplinary unit connecting Sciences, Mathematics and Design (demo)', async ({ page }) => {
    await page.goto('./#unit-plan');
    await brief(page, { prog: 'MYP', group: 'Projects and interdisciplinary', subject: 'Interdisciplinary unit', year: 'MYP 3', unit: 'Designing a water filter', topics: 'Sciences; Mathematics; Design', qty: 6 });
    await generate(page);
    await noFailedChecks(page);
    const doc = page.locator('#doc');
    await expect(doc.locator('tr', { hasText: 'Subject groups' })).toContainText('Sciences; Mathematics; Design');
    await expect(doc).toContainText('interdisciplinary criteria');
    await expect(page.locator('#doc table').last()).toContainText('Interdisciplinary unit'); // curriculum stamp
  });

  test('Test 03: DP Mathematics AA SL Differentiation, 60 min, 50 marks: non-calculator and calculator papers with matched markschemes (demo)', async ({ page }) => {
    const papers = {};
    for (const calc of ['Not permitted', 'Permitted (GDC)']) {
      await page.goto('./#summative');
      await brief(page, { prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', unit: 'Differentiation', dur: 60, marks: 50, calc });
      await generate(page);
      await expect(page.locator('#checks')).toContainText('Marks · 50 of 50');
      await noFailedChecks(page);
      const doc = page.locator('#doc');
      await expect(doc.locator('h1')).toContainText(calc === 'Not permitted' ? '(non-calculator)' : '(calculator)');
      await expect(doc).toContainText('60 minutes');
      papers[calc] = await page.locator('#audTabs [data-aud="student"]').click().then(() => doc.innerText());
      await page.click('#audTabs [data-aud="teacher"]');
      await next(page, 'Markscheme');
      await expect(page.locator('#checks')).toContainText(/Paper match · (\d+) of \1 questions/);
      await expect(page.locator('#checks')).toContainText('of 50');
      await noFailedChecks(page);
    }
    expect(papers['Not permitted']).not.toContain('graphic display calculator');
    expect(papers['Permitted (GDC)']).toContain('graphic display calculator');
    expect(papers['Not permitted']).not.toEqual(papers['Permitted (GDC)']);
  });

  test('Test 04: DP Chemistry HL: lessons with a lab activity and safety, formative with expected responses, assessment with matched markscheme (demo)', async ({ page }) => {
    await page.goto('./#lesson-plan');
    await brief(page, { prog: 'DP', group: 'Sciences', subject: 'Chemistry', year: 'DP 1', level: 'HL', unit: 'Rates of reaction', topics: 'Collision theory; measuring rate; factors affecting rate', dur: 80, qty: 3 });
    await generate(page);
    await expect(page.locator('#checks')).toContainText('Lab safety · included');
    await noFailedChecks(page);
    await expect(page.locator('#doc h3', { hasText: 'Safety' }).first()).toBeVisible();
    await expect(page.locator('#doc')).toContainText(/practical|laborator/i);

    await next(page, 'Formative');
    await expect(page.locator('#meta')).toContainText('built from Lesson plan: Rates of reaction');
    await noFailedChecks(page);
    await expect(page.locator('#doc')).toContainText('Expected response');
    await page.click('#audTabs [data-aud="student"]');
    await expect(page.locator('#doc')).not.toContainText('Expected response');

    await page.goto('./#summative');
    await generate(page);
    await noFailedChecks(page);
    await next(page, 'Markscheme');
    await expect(page.locator('#checks')).toContainText(/Paper match · (\d+) of \1 questions/);
    await noFailedChecks(page);
  });

  for (const subject of ['Business management', 'Economics']) {
    test(`Test 05: DP ${subject} case-study assessment from original source material (demo)`, async ({ page }) => {
      await page.goto('./#summative');
      await brief(page, { prog: 'DP', group: 'Individuals and societies', subject, year: 'DP 2', level: 'HL', unit: subject === 'Economics' ? 'Elasticity' : 'Finance and accounts', topics: subject === 'Economics' ? 'Price elasticity of demand; total revenue' : 'Break-even; cash flow; investment appraisal' });
      await generate(page);
      await noFailedChecks(page);
      const doc = page.locator('#doc');
      await expect(doc.locator('h2', { hasText: /Case|Source/ }).first()).toBeVisible();
      await expect(doc).toContainText(/original|fictional/i);
      await expect(doc).toContainText('Assessment objectives: AO1 Knowledge and understanding');
      for (const ao of ['AO1', 'AO2', 'AO3', 'AO4']) await expect(doc.locator('table', { hasText: 'Objective' }).locator('td', { hasText: ao }).first()).toBeVisible();
      await next(page, 'Markscheme');
      await expect(page.locator('#checks')).toContainText(/Paper match · (\d+) of \1 questions/);
      await noFailedChecks(page);
    });
  }

  test('Test 06: curriculum transition: Mathematics AA cohorts sitting November 2028 and May 2029 get different guides (demo)', async ({ page }) => {
    const stampVersion = () => page.locator('#doc table').last().locator('tbody tr td').nth(3).innerText();
    await page.goto('./#unit-plan');
    await brief(page, { prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 2', level: 'SL', session: 'November', exam: 2028, unit: 'Differentiation' });
    await expect(page.locator('#fStatus, .vhint, #versionHint').first()).toBeAttached();
    await generate(page);
    const current = await stampVersion();
    await brief(page, { session: 'May', exam: 2029 });
    await generate(page);
    const next29 = await stampVersion();
    expect(current).not.toEqual(next29);
    expect(next29).toMatch(/2029/);
    expect(current).not.toMatch(/2029/);
    await page.goto('./#curriculum');
    await expect(page.locator('#transTable')).toContainText('May 2029');
  });

  test('Test 07: export a document with tables, formulas, headings, questions and answer spaces to DOCX and PDF, and inspect both files (demo)', async ({ page }, info) => {
    await page.addInitScript(() => { window.print = () => { window.__printed = true; }; });
    await page.goto('./#summative');
    await brief(page, { prog: 'DP', group: 'Mathematics', subject: 'Mathematics: analysis and approaches', year: 'DP 1', level: 'SL', unit: 'Differentiation', marks: 50, calc: 'Not permitted' });
    await generate(page);
    await expect(page.locator('#doc .katex').first()).toBeVisible(); // formulas typeset on screen

    await page.click('#aDocx');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#expGo')]);
    const file = info.outputPath('t07.docx');
    await dl.saveAs(file);
    const files = unzipSync(new Uint8Array(readFileSync(file)));
    const doc = strFromU8(files['word/document.xml']);
    expect((doc.match(/<w:tbl>/g) || []).length).toBeGreaterThanOrEqual(3); // header, cover, blueprint, markscheme
    expect(doc).toMatch(/<w:pStyle w:val="Heading1"\/>/);
    expect(doc).toMatch(/<w:pStyle w:val="Heading2"\/>/);
    expect(doc).toMatch(/Question 1\./);
    expect(doc).toContain('working space');
    expect(doc).toMatch(/x²|x³/); // formulas written as readable text
    expect(doc).not.toMatch(/\\frac|\\dfrac|\$/);

    await page.click('#aPdf');
    await page.click('#expGo');
    await expect.poll(() => page.evaluate(() => window.__printed)).toBe(true);
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const d = await pdfjs.getDocument({ data: new Uint8Array(pdf), useSystemFonts: true, isEvalSupported: false }).promise;
    let text = '';
    for (let i = 1; i <= d.numPages; i++) text += `${(await (await d.getPage(i)).getTextContent()).items.map((t) => t.str).join(' ')}\n`;
    expect(d.numPages).toBeGreaterThanOrEqual(2);
    for (const want of ['Summative assessment', 'Question 1', 'working space', 'Teacher markscheme', 'not affiliated with or endorsed by the International Baccalaureate Organization']) expect(text).toContain(want);
    expect(text).toMatch(/\[\d marks\]/);
    expect(text).not.toMatch(/\\frac|\\dfrac/);
  });

  test('Test 08: public access: no login, works without a key, nothing sent to Google, no shared key in the site (demo)', async ({ page }) => {
    const google = [];
    page.on('request', (r) => { if (/googleapis\.com/.test(r.url())) google.push(r.url()); });
    await page.goto('./');
    await expect(page.locator('form[action*="login"]')).toHaveCount(0);
    await expect(page.locator('input[type="password"]')).toHaveCount(1); // the teacher's own Gemini key field, never a Planfolio login
    await expect(page.getByRole('button', { name: /sign in|log in|sign up|register/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /sign in|log in|sign up|register/i })).toHaveCount(0);
    await expect(page.locator('#v-dashboard')).toBeVisible();
    for (const hash of ['lesson-plan', 'summative', 'saved-documents', 'curriculum', 'help']) {
      await page.goto(`./#${hash}`);
      await expect(page.locator(`#v-${hash === 'lesson-plan' || hash === 'summative' ? 'tool' : hash.replace('-documents', '')}`)).toBeVisible();
    }
    await page.goto('./#lesson-plan');
    await generate(page);
    await expect(page.locator('#meta')).toContainText('Demo template');
    expect(google).toEqual([]);
    expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)].flat().filter((k) => /key/i.test(k)))).toEqual([]);

    // The built site carries no API key and lets the browser talk only to Google's API.
    const dir = 'dist/assets';
    for (const f of readdirSync(dir).filter((n) => /\.(js|css|html)$/.test(n))) {
      expect(readFileSync(`${dir}/${f}`, 'utf8'), f).not.toMatch(/AIza[0-9A-Za-z_-]{35}/);
    }
    const html = readFileSync('dist/index.html', 'utf8');
    expect(html).toContain("connect-src https://generativelanguage.googleapis.com;");
    expect(html).not.toMatch(/<script[^>]+src="https?:/);
  });

  test('Test 09: connected workflow: unit plan to lessons, worksheet, homework, assessment and markscheme without re-entering the brief (demo)', async ({ page }) => {
    await page.goto('./#unit-plan');
    await brief(page, { prog: 'MYP', group: 'Sciences', subject: 'Integrated sciences', year: 'MYP 2', unit: 'Forces and motion', topics: 'Balanced and unbalanced forces; speed; friction', dur: 50, qty: 4 });
    await generate(page);
    const chain = [['Lesson plan', 'Unit plan'], ['Worksheet', 'Lesson plan'], ['Homework', 'Worksheet']];
    for (const [to, from] of chain) {
      await next(page, to);
      await expect(page.locator('#meta')).toContainText(`built from ${from}: Forces and motion`);
      await expect(page.locator('#fUnit')).toHaveValue('Forces and motion');
      await expect(page.locator('#fDur')).toHaveValue('50');
      await noFailedChecks(page);
    }
    await page.goto('./#unit-plan');
    await next(page, 'Summative');
    await expect(page.locator('#meta')).toContainText('built from Unit plan: Forces and motion');
    await next(page, 'Markscheme');
    await expect(page.locator('#meta')).toContainText('built from Summative');
    await expect(page.locator('#checks')).toContainText(/Paper match · (\d+) of \1 questions/);
    await noFailedChecks(page);
    await expect(page.locator('#fSubject')).toHaveValue('Integrated sciences');
  });
  test('Test 10: branding: name, logo, favicon, colours and font come from one place and match across the interface and documents (demo)', async ({ page, request }, info) => {
    await page.addInitScript(() => { window.print = () => { window.__printed = true; }; });
    await page.goto('./#lesson-plan');
    // Name
    await expect(page).toHaveTitle(new RegExp(`· ${APP.name}$`));
    await expect(page.locator('.brand img:visible')).toHaveAttribute('alt', APP.name);
    await expect(page.locator('.crumb')).toContainText(`${APP.name} /`);
    await expect(page.locator('footer.legal')).toContainText(`${APP.name} is an independent planning tool`);
    const man = await (await request.get('./site.webmanifest')).json();
    expect([man.name, man.short_name]).toEqual([APP.name, APP.name]);
    // Logo and favicon files load from the site itself
    for (const href of await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((ls) => ls.map((l) => l.href))) {
      expect((await request.get(href)).status(), href).toBe(200);
    }
    expect(await page.locator('.brand img:visible').evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
    // Colours: the programme accent comes from the tokens
    const tokenColour = (name) => page.evaluate((n) => {
      const i = document.createElement('i'); i.style.color = `var(${n})`; document.body.append(i);
      const c = getComputedStyle(i).color; i.remove(); return c;
    }, name);
    expect(await page.locator('#genBtn').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await tokenColour('--brand-strong'));
    expect(await page.locator('.seg [data-prog="MYP"] .dot').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await tokenColour('--myp'));
    await page.click('.seg [data-prog="DP"]');
    expect(await page.locator('.seg [data-prog="DP"] .dot').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(await tokenColour('--dp'));
    await page.click('.seg [data-prog="MYP"]');
    // Typography: the interface font is the one Word exports use
    const first = new RegExp(`^"?${APP.font}"?,`);
    for (const sel of ['body', '#doc', '#genBtn']) {
      expect(await page.locator(sel).evaluate((e) => getComputedStyle(e).fontFamily), sel).toMatch(first);
    }

    // Documents carry the same name and font
    await generate(page);
    await page.click('#aDocx');
    await page.check('#expPf');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#expGo')]);
    const file = info.outputPath('t10.docx');
    await dl.saveAs(file);
    const f = unzipSync(new Uint8Array(readFileSync(file)));
    const xml = (re) => Object.entries(f).filter(([n]) => re.test(n)).map(([, d]) => strFromU8(d)).join('\n');
    expect(xml(/docProps\/core\.xml/)).toContain(`<dc:creator>${APP.name}</dc:creator>`);
    expect(xml(/footer\d*\.xml/)).toContain(`${APP.name} · independent`);
    expect(xml(/header\d*\.xml/)).toContain(`descr="${APP.name}"`);
    expect(xml(/word\/document\.xml/)).toContain(`${APP.name} is an independent planning tool`);
    expect(xml(/word\/styles\.xml/)).toContain(`w:ascii="${APP.font}"`);
    expect(Object.keys(f).filter((n) => n.startsWith('word/media/'))).toHaveLength(1); // logo-light.png

    await page.click('#aPdf');
    await page.click('#expGo');
    await expect.poll(() => page.evaluate(() => window.__printed)).toBe(true);
    await expect(page.locator('#printArea img.ppf')).toHaveAttribute('alt', APP.name);
    expect(await page.locator('#printArea img.ppf').evaluate((i) => new URL(i.src).pathname)).toBe('/planfolio/logo-light.png');
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('#printArea').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(first);
  });
});
