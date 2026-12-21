# Maintenance guide

For whoever looks after Planfolio. It is a static site: plain JavaScript modules built with Vite, hosted free on GitHub Pages, with no server, database or accounts. Each teacher's browser talks to Google's Gemini API with the teacher's own key.

## Run it locally

Requires Node 20 or later.

```bash
npm ci
npm run dev        # http://localhost:5173/planfolio/
npm test           # unit tests (Vitest)
npm run build      # production build in dist/
npm run e2e        # browser tests (Playwright, Gemini mocked), against the build
```

The browser tests start `npm run preview` themselves. To run them against the live site instead:

```bash
PF_BASE_URL=https://kazirafshanhasin.github.io/planfolio/ npx playwright test --trace off
```

Gemini is always mocked in the tests; no key is needed and nothing is sent to Google.

## Deploy

- Every push to `main` runs `.github/workflows/deploy.yml`: install, unit tests, build, then publish `dist/` to GitHub Pages. A failing test stops the deploy.
- Pull requests run `.github/workflows/e2e.yml`: unit tests, build and the browser tests.
- GitHub Pages must be set to **Source: GitHub Actions** (Settings → Pages). If the deploy job fails with "Ensure GitHub Pages has been enabled", that setting is off.
- After a deploy, GitHub's cache can serve the old site for a few minutes.

To undo a bad release, revert the commit and push to `main`:

```bash
git revert <commit>
```

```bash
git push origin main
```

## Where things live

| Path | What it holds |
| --- | --- |
| `index.html` | The app shell: every view, dialog and form |
| `src/main.js` | Start-up, menu and hash routing (`#new-term`, `#terms`, `#term/<id>`, `#term/<id>/<doc>`, `#more-tools`, `#resources`, `#resource/<id>`, the tool pages) |
| `src/config.js` | Site name, Word font, author credit, Gemini settings, charity details, disclaimer |
| `src/lib/term.js` | The term calendar: lesson days, dates, topic blocks, assessment slots, lesson length |
| `src/term/` | Term sets: `jobs.js` (documents, demo drafts, prompts), `queue.js` (drafting, pauses, resume), `zip.js` (Download everything) |
| `src/views/` | Screens: `term.js` (New term, term page, My terms, More tools), `tool.js` (the document workspace), `brief.js`, `saved.js`, `ai-connection.js`, `curriculum.js`, `donate.js`, `exportDialog.js` |
| `src/modules/<tool>/` | The ten generators, each with `prompt.js`, `schema.js`, `demo.js`, `checks.js`; shared prompt rules in `src/modules/prompts.js` |
| `src/services/` | Gemini client, key store, IndexedDB storage and backups, Word and PDF export, uploads, sanitising |
| `src/styles/tokens.css` | Every colour, size and the interface font |
| `curriculum/` | Curriculum records and the change log (see `curriculum-updates.md`) |
| `resources/` | Resource Hub registry, library resources and review log (see `resource-hub.md`) |
| `src/data/resources.js`, `src/services/resourceStore.js`, `src/views/resources.js` | Resource Hub logic, bookmarks and collections, and screens |
| `tests/unit/`, `tests/e2e/` | Vitest and Playwright tests |
| `docs/` | This guide, the teacher guide, curriculum updates, security notes, known limits; design specs and plans in `docs/superpowers/` |

## Common changes

**Gemini models or limits.** `GEMINI` in `src/config.js`: `defaultModel`, `lightModel`, `maxOutputTokens`, `temperature`. Teachers pick from the models their key lists, so a model rename rarely needs a release. Lesson batch size (6 per request) is `BATCH` in `src/term/jobs.js`; the rate-limit waits (15, 30, 60 seconds) are `WAITS` in `src/term/queue.js`.

**Error messages.** `friendly()` in `src/services/gemini.js`. Keep the four plain messages the teacher guide lists.

**Charity and donation details.** `CHARITY` in `src/config.js`. `facebookUrl` stays empty (the line is hidden) until a real `https://www.facebook.com/...` address is added. `showBankDetails` is on.

**Branding.** Change the name and Word font in `src/config.js`; colours and the interface font in `src/styles/tokens.css`; the logo and icon files in `public/` (keep the file names). `index.html` and the web app manifest take the name from `config.js` at build time. The test `tests/unit/branding.test.js` fails if the name, a programme colour or the font appears anywhere else.

**Colours.** Logo green `--brand` (#3A8A6C) marks the site; `--brand-strong` (#2E7558) carries white text on buttons; MYP orange `--myp`, DP sky blue `--dp`, each with a `-tint` and a `-text` shade. Banners use dark text. `branding.test.js` checks the contrast of these pairs; keep it passing.

**Curriculum records.** See `curriculum-updates.md`.

**Resource Hub entries.** Edit `resources/registry.json` and see `resource-hub.md`. To take a resource down, set `"active": false` and deploy. `npm test` validates the registry; `npm run check:links` checks that addresses still answer.

## Dependencies

All dependencies are pinned to exact versions in `package.json` and bundled at build time; nothing is loaded from a CDN. When updating:

```bash
npm install <package>@<exact-version> --save-exact
```

Then run the unit tests, the build and the browser tests. `@playwright/test` is pinned to match the Chromium the browser tests use; update the two together. pdf.js font data is copied into the build by the `planfolio-pdfjs-assets` plugin in `vite.config.js`.

## The Content Security Policy

The built `index.html` carries a strict policy (added by `vite.config.js`, build only): scripts, styles, fonts and images from the site itself (plus `data:` and `blob:` images), and network requests only to `https://generativelanguage.googleapis.com`. Anything that needs another host, such as a new API, will be blocked until the policy is changed there, and the change is a security decision (see `security.md`).

## Checks before a release

1. `npm test`, `npm run build`, `npm run e2e` all pass. Run `npm run check:links` and review anything it flags.
2. Push to `main` and watch the deploy finish.
3. Run the browser tests against the live site (`PF_BASE_URL`, above).
4. Open the site once in light and dark mode and at phone width.
5. Add an entry to `CHANGELOG.md` and bump `version` in `package.json` and `src/config.js`.
