# Planfolio

Free planning documents for IB MYP and DP teachers. One short form drafts a whole term for a unit: a landscape unit planner, a dated portrait lesson plan for every lesson, formative assessments and a summative assessment, each with its markscheme. Teachers review and edit each document, then download everything as Word files.

Single documents are under More tools: annual plans, unit plans, lessons, formative and summative assessments, markschemes, worksheets, differentiated tasks, homework and slide content.

- Live site: https://kazirafshanhasin.github.io/planfolio/
- No login, no server, no cost. Documents stay in the teacher's browser.
- AI drafts use each teacher's own free Gemini API key, sent from the browser straight to Google.
- Without a key, every tool produces a clearly labelled demo template.
- Term sets follow a Sunday–Thursday or Monday–Friday school week, pause at Gemini's free limit and continue later without losing finished documents.

Planfolio is an independent tool, not affiliated with or endorsed by the International Baccalaureate Organization.

## Develop

Requires Node 20 or later.

```bash
npm ci
npm run dev        # http://localhost:5173/planfolio/
npm test           # unit tests (Vitest)
npm run build      # production build in dist/
npm run e2e        # end-to-end tests (Playwright, Gemini mocked)
```

## Layout

| Path | What it holds |
| --- | --- |
| `src/modules/<tool>/` | One folder per generator: `prompt.js`, `schema.js`, `demo.js`, `checks.js` |
| `src/services/` | Gemini client, key store, IndexedDB storage, DOCX, print, uploads, sanitising |
| `src/lib/` | Markdown renderer, maths generators, fractions, polynomials |
| `src/styles/tokens.css` | Every colour, size and font (Arial only) |
| `curriculum/` | Version-controlled curriculum registry (public facts only) |
| `src/config.js` | Charity details for the donation panel |

The interface direction follows the demo's redesign pass "after unslop by Damir Sokolovsky (@heydamir)", CC BY 4.0.
