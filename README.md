# Planfolio

Free planning documents for IB MYP and DP teachers. One short form drafts a whole term for a unit: a landscape unit planner, a dated portrait lesson plan for every lesson, formative assessments and a summative assessment, each with its markscheme. Teachers review and edit each document, then download everything as Word files.

Single documents are under More tools: annual plans, unit plans, lessons, formative and summative assessments, markschemes, worksheets, differentiated tasks, homework and slide content.

The **Resource Hub** finds resources for what you are planning, in three parts:

- **Library:** original resources hosted in the app, labelled as drafts for teacher review.
- **Directory:** reviewed links to official IB pages and outside providers, each with an access label.
- **My resources:** bookmarks and collections, kept in your browser.

Suggestions follow your planning brief and say why each one is shown. A Related resources panel in each planning tool offers the same suggestions.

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
npm run check:links  # ask each Resource Hub link whether it still answers
```

## Documentation

- [Teacher guide](docs/teacher-guide.md): getting a free Gemini key, making a term set, reviewing, downloading
- [Maintenance guide](docs/maintenance.md): running, testing, deploying and changing Planfolio
- [Curriculum-update guide](docs/curriculum-updates.md): keeping the curriculum records current
- [Resource Hub guide](docs/resource-hub.md): adding, reviewing and disabling resources; how suggestions are ranked
- [Security and privacy notes](docs/security.md)
- [Known limits](docs/known-limits.md)
- [Changelog](CHANGELOG.md)

## Layout

| Path | What it holds |
| --- | --- |
| `src/lib/term.js`, `src/term/` | Term sets: the calendar, documents and prompts, the drafting queue, the ZIP download |
| `src/views/` | Screens: New term, My terms, the term page, More tools, the document workspace, settings |
| `src/modules/<tool>/` | The ten single-document generators: `prompt.js`, `schema.js`, `demo.js`, `checks.js` |
| `src/services/` | Gemini client, key store, IndexedDB storage and backups, Word and PDF export, uploads, sanitising |
| `src/lib/` | Markdown renderer, maths generators, fractions, polynomials, section handling |
| `src/styles/tokens.css` | Every colour, size and the interface font (Arial) |
| `src/config.js` | Site name, Word font, Gemini settings, charity details, disclaimer |
| `curriculum/` | Version-controlled curriculum records (public facts only) and their change log |
| `resources/` | The Resource Hub registry, original library resources and the review log |

The interface direction follows the demo's redesign pass "after unslop by Damir Sokolovsky (@heydamir)", CC BY 4.0.
