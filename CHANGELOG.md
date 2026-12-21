# Changelog

All notable changes to Planfolio. Dates are when the change went live at https://kazirafshanhasin.github.io/planfolio/.

## Unreleased

- Resource Hub: five more providers reviewed and listed:
  - Oxford University Press and Pearson (both IB co-publishers);
  - ThinkIB, for teachers;
  - PaperPlainz, for DP Physics;
  - IB English Guys.
  
  Cambridge, RevisionDojo and LitLearn are still held, and StudyIB was turned down.
- Sites known to share unauthorised copies of IB material can never be linked: the check is in the code and the tests.

## 0.3.0 · 21 December 2026

- **Resource Hub.** A new menu item with three tabs:
  - **Discover:** search, plus filters that follow your brief. The filters are MYP- and DP-aware: SL/HL only where it applies, MYP criteria, core and project categories only for their programme. There is a grid or list view, and each suggestion says why it is shown.
  - **Browse categories:** 20 categories, with the official route for those that have nothing hosted.
  - **My resources:** bookmarks, collections by subject, unit and academic year, recently viewed and saved documents.
- 13 original library resources, labelled as drafts for teacher review, open in the app and can be sent to a planning tool. They include a DP mathematics AA integration practice set with markscheme, MYP mathematics criteria A and C tasks, a mock exam planner, an extended essay supervision log and a personal project planner.
- Reviewed links to IB pages and outside providers, with access labels (open, account, subscription, purchase). They open safely in a new tab. Nine providers are held for review and not shown.
- A **Related resources** panel under each planning tool. It follows the brief and returns to the document.
- Backups include bookmarks and collections; older backups still import.
- For maintainers: `resources/registry.json` with validation tests, `npm run check:links`, `docs/resource-hub.md` and `resources/REVIEW_LOG.md`.

## 0.2.1 · 17 December 2026

- The colour-blocks look on every page. New term has a live banner in the programme colour (orange for MYP, sky blue for DP) with the unit name, dates and lesson, hour and week counts; the form is in three numbered, tinted steps; "What you get" previews the documents. My terms shows each term set as a card with a progress bar; More tools groups the tools in tinted blocks; page headers are tinted.
- Fixed: switching MYP/DP on New term reset the subject to the first in the list. It now follows the shared brief.
- Documentation: teacher guide, maintenance guide, curriculum-update guide, security notes, known limits and this changelog.

## 0.2.0 · 9 December 2026

- **Term sets.** One short form drafts a whole term for a unit: a landscape unit planner with a term calendar, a dated portrait lesson plan for every lesson, a formative after each topic and a summative in the last lesson, each with its markscheme. Sunday–Thursday or Monday–Friday school weeks.
- Drafting with Gemini runs one request at a time, saves after each, waits and retries at the per-minute free limit, pauses at the daily limit, and continues later without redoing finished documents. Teachers' edits are never overwritten.
- Each document opens in the familiar editor with checks, versions, AI changes, Word and PDF. "Download everything" gives a ZIP of Word files.
- New menu: New term, My terms, More tools (the ten single tools, saved documents, curriculum resources), AI connection, Help.
- Colours follow the logo: green for the site, orange for MYP, sky blue for DP. DP navy and teal retired.
- Business management and economics case-study papers name the assessment objectives (AO1–AO4, provisional) per question.
- Fixed: a term deleted while drafting no longer comes back; Word files can be built in the browser for the ZIP.
- Backups include term sets; older backups still import.
- The AI connection steps explain creating a free project when AI Studio shows "No Cloud Projects Available".

## 0.1.1 · 7 December 2026

- Live on GitHub Pages. Pages deploys from GitHub Actions on every push to `main`.
- The browser tests can run against the live site (`PF_BASE_URL`).

## 0.1.0 · 6 December 2026

- Ten planning tools for MYP and DP sharing one brief: annual plan, unit planner, lesson planner, formative and summative assessment, markscheme, worksheet, differentiated tasks, homework and teaching slides, with "Create next" between them.
- Each teacher's own Gemini key, sent from the browser to Google's native endpoint in a header; demo templates without a key.
- Automatic checks: lesson minutes, marks, markscheme matching, lab safety, formulas.
- Editing with undo and redo, section changes shown beside the old text, exact duration changes, and teacher, student and markscheme versions.
- Curriculum records for 34 DP courses and 12 MYP groups and projects, with exam-session version rules and a curriculum record on every document.
- Word exports in Arial and print-to-PDF, with paper size, orientation, a school logo and an optional Planfolio logo.
- Saved documents, backups, reference-file uploads, light and dark themes, and the "Buy a coffee for a good cause" panel for Humanity Exists.
