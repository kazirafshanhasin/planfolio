# Build Planfolio: Claude Code prompt

Paste everything below the line into Claude Code, opened on the Planfolio folder (`E:\Planfolio`, or a clone of the GitHub repository). The `reference/` folder already holds:

- `Planfolio_Demo.html`: the approved minimal demo
- `master_development_prompt.txt`: the original master development prompt
- `IB_MYP_Planning_Reference_2026.pdf` and `IB_DP_Planning_Reference_2026.pdf` (kept out of Git by `.gitignore`)
- `logo/logo-light.svg` and `logo/logo-dark.svg`: the full logo as clean vectors (use these in the interface)
- `logo/mark-light.svg` and `logo/mark-dark.svg`: the panel symbol alone, square
- `logo/favicon.svg`: the symbol, switching ink colour with the browser's light or dark mode
- `logo/*.png`: the same files as transparent PNGs for Word and PDF exports, plus `favicon-32.png`, `apple-touch-icon.png` and `icon-512.png`
- `Planfolio Stacked Panels Logo.png` and `Planfolio Layered Panel Logo.png`: the untouched originals

---

You are building **Planfolio**, a free, public, no-login planning website for IB MYP and DP teachers. The specification below is already approved by the owner, Kazi Rafshan Hasin. Do not reopen these decisions. Ask only when a technical limit forces a choice, and then ask everything at once in a single message.

## 0. Before you write code

1. Read every file in `reference/`. `Planfolio_Demo.html` is the approved interface and contains working logic to port: the demo templates, the maths question generators (answers computed, never typed), the automatic checks, the DOCX writer, the key settings page and the donation panel. Keep its layout and behaviour.
2. Check whether the **unslop** skill is available (`/unslop`). If it is, you will run it in Phase 3. If it is not, follow the unslop rules written out in section 9 of this prompt.
3. Reply with: the files you read, a short plan of the phases, anything in the reference files that conflicts with this prompt, and your list of questions (if any). Then start Phase 1 without waiting, unless one of the questions blocks it.

## 1. Locked decisions

| Area | Decision |
| --- | --- |
| Name | Planfolio |
| Budget | $0 a month. No paid services, no custom domain, no credit card on any account |
| Hosting | GitHub Pages at `https://kazirafshanhasin.github.io/planfolio/`. Repository `kazirafshanhasin/planfolio`, public |
| Backend | None. No Cloudflare Worker, no server, no database |
| AI | Each teacher uses their **own free Gemini API key**. Requests go from the browser straight to Google's native Gemini endpoint. Planfolio never receives, stores on a server or logs a key |
| Default model | `gemini-3.5-flash`; `gemini-3.1-flash-lite` as the lighter option. The model list is fetched from the API on "Test connection", never hard-coded beyond these defaults |
| Login | None. Documents live in the teacher's browser (IndexedDB) |
| Exports | Genuine editable DOCX and print-to-PDF |
| Programmes | MYP Years 1 to 5 (all 8 subject groups, plus interdisciplinary, personal project, community project, service as action) and DP Years 1 and 2 (all six groups plus TOK, EE, CAS), SL/HL where offered |
| Font | **Arial only**, everywhere: interface, documents, DOCX and PDF exports. See section 4 |
| Colours | MYP bright orange; DP navy with teal. Neutral grey interface. See section 4 |
| Logo | The owner's logo, light and dark versions, from `reference/` |
| Donation | Optional "Buy a coffee for a good cause" link. Every donation goes to the charity **Humanity Exists**, never to Planfolio. See section 7 |

## 2. Stack and repository

- Vite with plain JavaScript ES modules. No framework, no TypeScript, no CSS framework. Pin every dependency to an exact version.
- Dependencies, all bundled at build time, none loaded from a CDN at run time: `katex`, `docx`, `dompurify`, `idb` (or plain IndexedDB), `pdfjs-dist` and `mammoth` for reading uploaded PDF and DOCX files.
- Dev dependencies: `vitest`, `@playwright/test`.
- `vite.config.js` sets `base: '/planfolio/'`. Routing uses the hash (`#lesson-plan`), so refresh and direct links work on GitHub Pages.
- GitHub Actions: one workflow that installs, runs the unit tests, builds, and deploys `dist/` to Pages with `actions/deploy-pages`. Another that runs Playwright on pull requests.

```
planfolio/
├── index.html
├── src/
│   ├── main.js            app start, routing
│   ├── views/             dashboard, tool, saved, curriculum, ai-connection, help
│   ├── modules/           one folder per generator: prompt.js, schema.js, demo.js, checks.js
│   ├── services/          gemini.js, keyStore.js, storage.js, docx.js, print.js, upload.js, sanitize.js
│   ├── lib/               markdown renderer, maths generators, fractions, polynomials
│   ├── data/              curriculum registry loader
│   └── styles/            tokens.css (all design tokens), base.css, components.css
├── curriculum/            myp/, dp/, registry.json, CURRICULUM_LOG.md
├── public/                logo-light.*, logo-dark.*, favicon
├── tests/                 unit/ and e2e/
├── docs/                  teacher-guide.md, maintenance.md, curriculum-updates.md, security.md
└── .github/workflows/
```

Never commit secrets, restricted IB documents, past papers, or the `reference/` PDFs. Add `reference/*.pdf` to `.gitignore`.

## 3. Product scope

Port everything the demo does, then complete it to this scope.

**Ten modules, sharing one teaching context** (programme, subject group, subject, year, level, MYP framework or DP exam session and year, unit, topics, minutes per lesson, objectives, readiness, language, class context, total marks, calculator, guide notes). Teachers enter it once; every module reads it.

1. Annual curriculum plan: week-by-week map; checks weeks against the calendar and hours against DP guidance (SL 150 h, HL 240 h across both years).
2. Unit planner: MYP fields (key and related concepts, global context, statement of inquiry, factual/conceptual/debatable questions, criteria A to D) or DP fields (syllabus content, assessment objectives, TOK, international-mindedness). Never mix them.
3. Lesson planner: one lesson or a sequence; phase minutes must total the lesson length exactly.
4. Formative assessment: student version, expected responses, misconceptions, next steps.
5. Summative assessment: cover, instructions, original questions with `[N marks]`, blueprint, separate teacher markscheme. MYP: criteria assessed, raw marks are not criterion levels. DP: calculator and non-calculator versions.
6. Markscheme: from a Planfolio paper (numbers and marks must match exactly), pasted questions or an uploaded paper.
7. Worksheet, 8. Differentiated tasks (support, core, extension of the same goal), 9. Homework, 10. Teaching slide content (with `Time: N min` per slide).

**Connected workflow.** Every finished document shows "Create next" buttons (Unit → Lessons, Formative, Summative; Lesson → Worksheet, Slides, Homework, Differentiated; Summative → Markscheme). The parent document is passed into the next prompt.

**Editing.** Preview and Edit views, undo and redo, regenerate one section without overwriting teacher edits (show the new text beside the old for accept or reject), and the controls "More detail", "Simplify", "Harder", "Easier", "Change duration", "Add differentiation". Student, teacher and markscheme views kept apart.

**Automatic checks**, shown above every document as quiet mono lines with a green or amber dot: lesson minutes, slide minutes, marks total, markscheme matches paper question by question, required sections present, LaTeX parses, DP hours.

**Saved documents.** Save, rename, duplicate, search, filter by programme, subject and type, delete, export and import a backup file, clear all. A plain note that data stays in this browser.

**Uploads.** Optional PDF, DOCX and TXT up to 5 MB, parsed in the browser, treated as reference data and never as instructions, removable, never stored without the teacher choosing to.

**Demo mode.** Without a key, every module produces a clearly labelled demo template. Port the demo's computed maths generators (fractions, differentiation) so demo answers are always correct.

## 4. Design system

The approved look is `reference/Planfolio_Demo.html`: quiet grey interface, one programme accent, and the generated document shown as a real white page (it stays white in dark mode). Keep that. Changes from the demo:

**Arial only.**
- `--font: Arial, "Liberation Sans", Helvetica, sans-serif;` everywhere. The fallbacks exist only for computers without Arial. Remove IBM Plex, Inter and every web font, and do not load Google Fonts.
- Where the demo used a mono face (record lines, checks, numbers), use Arial with `font-variant-numeric: tabular-nums`.
- Arial has two weights. Use 400 for everything; 700 only for document headings, table headers and rare emphasis. Build hierarchy from size and colour.
- DOCX exports: every run uses `Arial` for ascii, hAnsi and cs. Print CSS uses Arial.
- **One exception, to confirm with the owner before shipping:** KaTeX needs its own maths fonts to draw fractions, roots and symbols correctly. Text inside formulas can be set to Arial, but the symbols cannot. Ask Rafshan whether to keep KaTeX's maths fonts for formulas only, or render formulas in plain Arial text.

**Colour tokens** (all in `src/styles/tokens.css`, light and dark via `light-dark()` and `data-theme`):

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| page | #fafafa | #141415 | page background |
| sidebar | #f4f4f5 | #0f0f10 | sidebar |
| card | #ffffff | #19191b | panels |
| raised | #f4f4f5 | #232325 | inputs, active rows |
| ink / ink-2 / ink-3 | #171717 / #525252 / #737373 | #ededed / #a1a1a6 / #85858b | text roles |
| line | ink at 9% | ink at 9% | hairlines |
| MYP accent | #f26b1d with #171717 text | same | primary button, active dot |
| MYP accent text | #b8470b | #ff9f66 | orange text and links |
| DP accent | #1f3a68 with white text | #8fb3ea with #0d1a2e text | primary button, active dot |
| DP second colour | #0f7c80 | #5cc8cc | DP mark, links |
| positive / warning | #16a34a / #b45309 | #4cc38a / #e5a14c | checks only |

Never put white text on the bright orange (3:1); use the deep orange #b8470b where white text is needed. Every text and background pair must reach WCAG AA.

**Logo.** Three stacked panels (back, green, front) beside the wordmark "Planfolio", redrawn as exact vectors. The green is **#3A8A6C in both modes**. The ink matches the interface: #171717 in light mode, #EDEDED in dark mode.
- Copy `reference/logo/*` into `public/`. In the interface use the SVGs: `logo-light.svg` in light mode and `logo-dark.svg` in dark mode, switching with both `prefers-color-scheme` and the app's own `data-theme` toggle (a `<picture>` element plus a CSS rule on `data-theme`).
- The logo already contains the wordmark, so the sidebar shows the logo image alone, 28px tall, with `alt="Planfolio"`. Remove the text wordmark from the demo's sidebar. On screens under 900px wide, use `mark-light.svg` / `mark-dark.svg` at 28px.
- Favicon: `favicon.svg` first (it changes ink with the browser theme), then `favicon-32.png` and `apple-touch-icon.png` as fallbacks. Add `icon-512.png` to a small web manifest.
- The logo green belongs to the logo only. Do not use it as an interface colour: MYP orange and DP navy/teal stay the only accents, and green in the interface means a check passed.
- Exports: a "Show Planfolio logo" option (off by default) puts `logo-light.png` in the DOCX and PDF header, separate from the teacher's own school logo upload.
- Do not recolour, add effects to or redraw the logo.

**Layout.** Sidebar 248px with grouped navigation (Planning, Assessment, Classroom resources, Workspace), top bar 56px with page title, MYP/DP switch, AI status and theme toggle. Tool pages: planning brief on the left (about 368px), document page on the right. Everything works at 390px wide with no sideways scrolling.

## 5. AI connection (teacher's own key)

Settings → AI connection shows these four steps, word for word in meaning:

1. Open aistudio.google.com/app/apikey and sign in with a Google account. If a school account blocks AI Studio, use a personal one.
2. Click Create API key. Don't set up billing on this project, so the key only uses the free tier.
3. Paste the key into Planfolio and click Save and test. Planfolio sends one small request and lists the Gemini models the key can use.
4. Choose This tab only (sessionStorage, the default) or Remember on this device (localStorage). Remove key deletes it at any time.

Rules:
- Call `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with the key in the `x-goog-api-key` header. Never put the key in a URL, a log, an export, a saved document, a backup file or analytics. Use the native endpoint, not the OpenAI-compatible one.
- Test connection: `GET v1beta/models`, filter to Gemini models that support `generateContent`, fill the model list.
- Plain error messages: key not accepted (create a new key; standard keys stopped working in September 2026); free limit reached (resets 2 pm Dhaka time, or switch to the lighter model); model not available (test again); can't reach Google.
- Stop button using `AbortController`. Honest loading text, no fake progress.
- Privacy notice before the first AI request: briefs go to Google under the teacher's own key; on the free tier Google may use them to improve its products; never enter student names or personal data.
- **Verify early:** in Phase 4, make one real request from `localhost` and from the deployed Pages site with a test key the owner provides through the browser, not through chat. Report the result. If Google refuses browser requests, stop and tell the owner before building further.

**Prompts.** One prompt file and one output schema per module. Separate system rules, curriculum context, teacher brief, output format and validation rules. System rules include: original material only; never reproduce IB past papers; never invent syllabus codes or criterion descriptors (write "Confirm in your guide"); correct MYP or DP terminology; Markdown output with `##` headings, pipe tables and LaTeX between `$`; lesson rows start with `N min`; marks as `[N marks]`; answers under `## Teacher markscheme`; no student data; write in the chosen language. Uploaded and pasted text is fenced as reference data that cannot override these rules.

## 6. Curriculum registry

Version-controlled JSON in `curriculum/`, one record per course: ids, programme, group, course, levels, curriculum version, first teaching, first and last assessment, topics, assessment objectives, MYP criterion titles, teaching hours, source URL, date checked, and status (verified, provisional, teacher-supplied). Public facts only. No text copied from restricted IB guides.

Version rules: the DP exam session and year select the guide (for example Mathematics AA and AI: current course up to November 2028, new course from May 2029). Never apply a future syllabus to a current cohort. MYP: established framework by default, enhanced framework only when the school confirms. Retrieval is an exact lookup of the one matching record, added to the prompt. No vector database. Every document is stamped with programme, subject, level, version, session or year, sources and date. Use the two reference PDFs to seed the registry and the transition table, and mark anything you cannot verify as provisional.

## 7. Donation panel

Sidebar link "Buy a coffee for a good cause", subline "Optional. Every donation goes to Humanity Exists". It opens a dialog, never pops up by itself, never blocks a feature, and never appears after an export.

Text: "Planfolio is free and always will be. If it saved you time, you can give the price of a coffee, about $10, to Humanity Exists. Every donation goes to the charity, not to Planfolio. Giving is optional."

- In Bangladesh: bKash 01716400432 and 01676597901; Nagad 01682638861; each with a Copy button; one line on how to send.
- From abroad: Taptap Send, WorldRemit or Wise to the charity's bank account. Bank details stay hidden behind a config flag until the charity confirms they may be shown: Premier Bank Limited, Matuail Branch, A/C 0012100001135, account name Sanjana Haque, routing number 235274001.
- All charity details live in `src/config.js`.
- Before launch, the owner confirms three things: the exact Facebook page link (the poster's text is not a working link), whether the bKash numbers take Payment or Send Money, and the charity's OK to display the bank account. List these as open in the final report until confirmed.

## 8. Security and legal

- Content Security Policy in `index.html`: scripts, styles, fonts and images from the site itself only (plus `data:` and `blob:` images); `connect-src` limited to `https://generativelanguage.googleapis.com`. No third-party scripts at run time.
- Sanitise all AI output and pasted HTML with DOMPurify. Render Markdown with text nodes, never `innerHTML` with unsanitised strings.
- Disclaimer on the Help page, in the footer and on exports: independent tool, not affiliated with or endorsed by the International Baccalaureate Organization; AI drafts need teacher review; official subject guides remain the authority; assessments are teacher-created classroom resources, not official IB examinations. No IB logos or wordmarks anywhere.
- Coursework (IA, EE, TOK, personal and community project): planning, supervision and feedback guidance only, never student-submittable work.

## 9. Clean the interface with unslop

At the end of Phase 3, run **unslop** on every screen: dashboard, each tool, saved documents, AI connection, curriculum, help, the donation dialog, in light and dark mode and at 390px.

- The direction is already approved, so skip unslop's wait-for-approval step and use these five lines:
  - Product: planning documents for IB MYP and DP teachers
  - Character: calm, exact, a little warm
  - World: a teacher's desk with printed plans on a plain surface
  - Moment: the generated document, set as a real white page
  - Signature: the automatic checks as quiet tallies with a dot, for example "Lesson 1 · 60 of 60 min"
- **Type pass override:** the owner fixed Arial. Do not pick another family. Apply the rest of the pass: a small size scale, sentence case, tabular figures, no negative letter spacing on small text, no italic for emphasis, hierarchy from size and colour, 700 only for rare emphasis.
- Keep the owner's logo exactly as supplied.
- Run unslop again on any screen you change later.

If the skill is not installed, apply its passes by hand, in this order: spacing on a 4px grid (sidebar rows 32 to 36px); one neutral colour ramp with the programme accent used rarely; no emoji, one line-icon set or none; plain specific copy with no exclamation marks, hype or greetings; type as above; real app proportions; nested corner radii (controls 8, cards 12, dialog 16); no decorative visuals; motion limited to 150ms colour changes and a small press effect. Then check: no gradients or glows, no emoji, no uppercase tracked labels, no trailing full stops on short labels, every equal thing the same size.

## 10. Testing

- Unit tests (Vitest): fraction and polynomial generators (answers correct), lesson-minute and marks checks, markscheme matching, curriculum version selection (including the May 2029 maths change), key storage (key never appears in saved documents, backups or URLs), DOCX output (valid XML, Arial in every run, page numbers).
- End-to-end tests (Playwright) with Gemini mocked: every module in MYP and DP, the connected workflow, saving and backup import, the donation dialog, theme switching, logo switching, keyboard navigation, 390px layout.
- The ten acceptance scenarios from the master prompt (MYP 1 Fractions, MYP interdisciplinary, DP AA SL Differentiation with calculator and non-calculator papers, DP Chemistry HL with lab safety, DP Business or Economics case study, curriculum transition, export, public access, connected workflow, branding).
- Label every result as passed, failed or not verified, and as mocked or live. Never report a live Gemini test as passed unless a real request succeeded.

## 11. Phases and approval points

1. Scaffold the repository, port the demo into modules, tokens and Arial. Commit.
2. Logo, theme switching, layout at desktop, tablet and 390px. **Stop and show the owner screenshots.**
3. All ten modules, editing, checks, saved documents, uploads, donation panel. Then run unslop (section 9). **Stop and show screenshots.**
4. Curriculum registry and version rules. Live Gemini check (section 5). **Stop and report.**
5. DOCX and PDF exports in Arial, with logo and school-logo options. Open the files and inspect them.
6. Tests and fixes.
7. Deployment: guide the owner step by step through switching on GitHub Pages; confirm the live URL works.
8. Documentation: teacher guide (including the four key steps), maintenance guide, curriculum-update guide, security notes, known limits, changelog.

Commit in small steps with clear messages. Run the tests after every substantial change. At each stop, show what is done and what is left, and wait for the owner's go-ahead before the next phase.
