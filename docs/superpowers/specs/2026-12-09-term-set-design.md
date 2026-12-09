# Term set: one form, the whole term drafted at once

Date: 2026-12-09 · Status: waiting for the owner's approval

## Why

Teachers find ten separate tools and a long brief confusing. They want to fill in one short form and get a whole term's planning drafted in one go. They then read each document, make basic changes in Planfolio, download everything, and make the final fixes themselves in Word. The owner also finds the current look dull, and wants the site's colours to match the logo.

## What it is

A **term set**: from one short form, Planfolio drafts every document a teacher needs for one unit taught across one term, each lesson placed on a real date.

- One **unit planner**, landscape.
- One **lesson plan per lesson**, portrait, each with its date, for the whole term.
- **Formative assessments**, each with its markscheme.
- One **summative assessment**, with its markscheme.

Teachers review each document on its own, make basic edits, then download everything at once.

## Goals

- A teacher who has never seen Planfolio makes a full term set from one form, without visiting any other screen.
- Every lesson in the term has a date that matches the school week.
- Works in demo mode with no key (instant templates), and with a Gemini key (real drafts).
- Each document can be opened, read and edited on its own.
- One download gives the teacher every document as Word files.
- The look follows the approved "colour blocks" mockup in the logo's colours.

## Non-goals

- Marking holidays, exam weeks or days off inside the term (owner's decision).
- More than one unit in a term (owner's decision: one unit per term, with several topics).
- A server, a database or accounts. Everything stays in the browser, as now.
- Sharing term sets between teachers.

## Anti-goals: these would make it a failure, even if it works

- A long or confusing form. Only the fields below are shown; everything else is optional and folded away.
- Drafting that silently overwrites a teacher's edits.
- A term set that cannot finish when the Gemini free limit is reached. It must pause, explain, and continue later from where it stopped.
- Student names or personal data in any request.
- Any break with the earlier rules: key only in the header, CSP, original material only, no past papers, the disclaimer on every export.

## Constraints

- Static site on GitHub Pages, $0, no backend. Exact-pinned dependencies, bundled at build.
- Gemini's free tier: limited requests per minute and per day. Each reply holds roughly 10–15 detailed lessons at most.
- Arial only. WCAG AA contrast.
- The curriculum rules from Phase 4 still apply: exact version lookup and the curriculum stamp on every document.

## Approaches considered

1. **A new term-set flow on top of the existing modules (chosen).** A new screen and a term calendar drive the existing unit, lesson, formative, summative and markscheme generators. They run as a queue of requests (demo or Gemini), and the results are stored as one term. Reuses the tested prompt rules, checks, exports and curriculum stamp.
2. **One giant Gemini request for the whole term.** Simplest code, but a full term doesn't fit in one reply, and one failure loses everything. Rejected.
3. **Rewrite the generators around the term.** Cleaner long term, but it throws away tested modules and their acceptance tests. Rejected.

The owner picked direction 2, "Colour blocks", from three visual mockups, in the logo's colours (canvas: https://claude.ai/artifact/GVed3USULQDFnRnGhi1KG2, artboards "2 in logo colours · MYP" and "· DP").

## Decided by the owner

- One unit per term, with several topics. No holidays or exam weeks.
- School week: Sunday–Thursday or Monday–Friday.
- Form fields: unit name, class size, total hours, topics, term start and end dates, lessons per week, school week.
- Output: landscape unit planner, portrait dated lesson plans, formatives and a summative with markschemes, all in one go.
- Teachers view each document individually, make basic changes, download everything, then finish in Word.
- Look: colour blocks. Orange for MYP, sky blue for DP; the site's colours match the logo.
- Keep Gemini (free, own key). No paid AI.

## Design

### Screens and navigation

- **New term** (home): the short form, then the term set taking shape below it, as in the mockup: a programme-coloured banner with the unit name, dates and totals; four cards (unit planner, lesson plans, formatives, summative) each with progress; then lesson cards with date, title and status.
- **My terms**: the term sets made in this browser. Open, rename, duplicate, delete.
- **A term**: the same banner and cards. Clicking a card or a lesson opens that document in the existing document view (Preview and Edit, undo and redo, the change buttons with a key, Word and PDF export).
- **More tools**: the ten single tools, Saved documents and Curriculum resources, unchanged, for teachers who want one document.
- **AI connection** and **Help**: unchanged except the colours.

### The form

Shown: programme (MYP or DP, top bar), subject, year, level (DP only), unit name, topics (one per line or separated by semicolons), class size, total hours, term starts, term ends, lessons per week, school week (Sun–Thu or Mon–Fri).

Folded under "More options": exam session (DP; default from the year, as now), language, notes for the AI, reference files, lesson length (worked out; editable).

Subject and year are not in the owner's list but are needed for the curriculum record and the stamp. They come first and are filled from the last term.

Class size goes into every prompt (for grouping and resources) and into the unit planner's header. It is a number only, never names.

### The term calendar (pure function, `src/lib/term.js`)

- Teaching days: Sun–Thu or Mon–Fri, every week from the start date to the end date, partial first and last weeks included.
- Lessons per week (1–10) go on evenly spread days of the school week. Four lessons on a five-day week skip the middle day. More than five a week gives double lessons on some days.
- Lesson count = all lesson slots in the term.
- Lesson length = total hours × 60 ÷ lesson count, rounded to the nearest 5 minutes (minimum 15). The banner shows the resulting total, so a rounding difference is visible. The teacher can override the length under More options.
- Topics are spread over the lessons in order, in blocks as even as possible.
- Formatives: one at the end of each topic block except the last. There is at least one formative when a term has at least two weeks; with a single topic, it goes at the term's midpoint. Each takes place within that topic's last lesson; that lesson plan says so.
- Summative: the final lesson of the term.
- Invalid input (end before start, no teaching days, zero hours) is refused with a plain message before anything is sent.

### Drafting

- "Make the term set" creates a term record and a queue of jobs: unit planner, lesson batches (6 lessons a request), each formative with its markscheme, the summative with its markscheme.
- **Demo mode:** the queue runs at once from the existing demo generators, with dates added.
- **With a key:** the existing privacy notice appears before the first request, as now. Then jobs run one after another through the existing prompt builder, each carrying the brief, the curriculum record, the lesson dates and topics, and, for later jobs, the unit planner's titles, so the documents stay consistent.
- After every job, its result is saved to the term in IndexedDB, so a reload or a closed tab loses at most the job that was running.
- On Google's rate limit (HTTP 429) the queue waits and retries with a growing wait, showing "Waiting for Gemini's free limit". After repeated failures it pauses, and the term shows **Continue drafting**. A daily-limit stop says to continue after 2 pm Dhaka time, as the AI page already says.
- Stop drafting is always available. Finished documents stay.
- Each lesson is a separate document with its own date, so editing one never touches another. A job never overwrites a document the teacher has edited. Making a fresh term set creates a new term; it never replaces an old one.
- The existing checks run on each document (lesson minutes, marks, paper match, lab safety, LaTeX) and show on its card as a passed or failed dot.

### Download everything

One ZIP, named after the unit, holding Word files:

- `01 Unit planner.docx`: landscape.
- `02 Lesson plans.docx`: portrait, one lesson per page, with date headings in order.
- `03 Formative 1.docx` … : student version, then the markscheme on a new page.
- `04 Summative.docx`: student paper, then the markscheme on a new page.

Each file uses the existing export settings (school name and logo, Planfolio logo option, paper size) and keeps the disclaimer. Orientation is fixed per file as above. Single documents can still be exported as Word or PDF from the document view.

### Storage

IndexedDB version 3 adds a `terms` store: `{ id, title, prog, brief, calendar, docs: [{ id, kind, index, date, title, text, status, edited, ctx }], queue, created, updated }`. The backup file gains `terms`, and older backups still import. The Gemini key is never stored in a term (the existing `scrubKey` applies).

### Look

- **Logo green #3A8A6C** for the site itself: selected menu item, AI status dot, finished progress bars, focus rings.
- **Deeper green #2E7558** for buttons, links and "Ready to review" (white text on #3A8A6C is below 4.5:1).
- **MYP orange #F26B1D** and **DP sky blue #38BDF8** for programme areas: banner, document cards, lesson progress, the lesson being written. Dark text on both.
- Ink #171717 and neutral greys for the rest. DP navy and teal are retired. Dark mode gets matching shades, checked for AA.
- Motion: cards rise in, lesson cards pop in as drafted, the active lesson pulses. All of it is off under `prefers-reduced-motion`.
- This replaces the earlier rule that the logo green belongs to the logo only (owner's decision, 2026-12-07).

## Left to the builder

- Exact batch size if 6 lessons don't fit the reply limit with real Gemini output.
- Retry timings.
- The dark-mode shades of the programme colours, as long as AA holds.
- Moving `fflate` from devDependencies to dependencies for the ZIP.
- Wording of statuses and messages, within the existing copy rules (plain, no exclamation marks).

## Calls made for the owner (check these)

1. Subject, year and level are on the form, although they weren't in the list.
2. Lessons are spread evenly across the school week; teachers can't pick the days.
3. Lesson length is worked out from total hours and is editable under More options.
4. Formatives come at the end of each topic, inside that topic's last lesson; the summative is the last lesson.
5. Download everything gives one ZIP of 4+ Word files. All lesson plans are in one file, one per page, rather than one file per lesson.
6. The ten single tools stay under More tools; the old dashboard is replaced by New term.

## Testing

- Unit tests: the calendar (both school weeks, partial weeks, 1–10 lessons a week, rounding, topic blocks, assessment placement, invalid input), the queue (resume after reload, 429 backoff, never overwriting an edited document), the ZIP contents (file names, orientation, Arial, disclaimer, no key).
- Browser tests (Gemini mocked): a demo term set end to end in MYP and DP; a mocked AI term set with one 429 and a reload in the middle; open, edit and download; My terms; colours and contrast; 390px; keyboard.
- The existing 98 unit and 66 browser tests keep passing; the tools under More tools are unchanged.
