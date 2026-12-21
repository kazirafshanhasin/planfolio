# Known limits

What Planfolio does not do, or does not do yet, as of version 0.3.0 (21 December 2026).

## Not verified yet

- **A real Gemini term set.** The owner's key listed the models from the live site (a real request to Google, which worked). A full term drafted by Gemini has not been reported back yet. All tests use simulated Gemini replies, so the quality, length and format of real drafts, and how often lessons come back incomplete, still need a real run.
- **Microsoft Word itself.** Exported files were opened and checked in LibreOffice and by reading their XML, not in Word, Pages or Google Docs.

## Term sets

- One unit per term. A term set can't hold two units.
- Holidays, exam weeks and days off can't be marked: every school day between the dates is a lesson day.
- Lesson days are spread evenly across the week; teachers can't choose the days. All lessons in a term have the same length.
- The formative and summative are placed by rule: a formative closes each topic except the last, the summative is the final lesson.
- A full term with AI takes about 13 requests, a few minutes, and can pause at Google's free limits (per minute and per day, which resets at 2 pm Dhaka time).
- Lesson cards show the topic, not each lesson's own title.
- "Edit the brief" on a DP term while the top bar is set to MYP shows MYP subject lists until the programme is switched.

## Data and devices

- Everything is stored in one browser. Nothing syncs between devices or colleagues; clearing the browser's site data deletes term sets and saved documents. Backups are manual (More tools → Saved documents → Export backup).
- No sharing, collaboration or accounts.

## AI drafts

- Drafts need teacher review. Gemini can be wrong, uneven between lessons, or off the requested length; the automatic checks catch timing, marks and markscheme mismatches, not every error.
- The free tier allows a limited number of requests a day, and Google may use free-tier prompts to improve its products.
- Each teacher needs their own Google account and key. Some school Google accounts block AI Studio; a personal account works.
- Without a key, documents are demo templates: the right structure and dates, with generic content.

## Curriculum facts

- More than 30 curriculum facts are marked provisional: earlier guides' first assessment dates, most topic titles, the Group 3 assessment objectives and several MYP project criterion titles. They are labelled in every document's curriculum record. See `curriculum-updates.md`.
- No criterion descriptors, strands or guide wording are included, by design; teachers confirm these in their authorised guides.
- Custom courses rely entirely on what the teacher enters.

## Exports and uploads

- Formulas in Word files are plain text (for example x², 3/4), not Word equations. PDFs keep typeset formulas.
- PDF export goes through the browser's print dialog; teachers choose Save as PDF themselves.
- Arial is used where the device has it; elsewhere a matching font (Liberation Sans or Helvetica) is used.
- Uploads: PDF, DOCX or TXT up to 5 MB, and only the first 60,000 characters are used. Scanned PDFs (images of pages) have no readable text; there is no OCR.

## Resource Hub

- The library starts small: 13 original resources. Many categories (past papers, grade boundaries, subject reports, specimen papers) have no hosted items by design, because that material belongs to the IB. For those the Hub points to the official route.
- Three outside providers (Cambridge University Press, RevisionDojo and LitLearn) are held for review and not shown; StudyIB was turned down because it no longer takes new subscribers. See `resources/REVIEW_LOG.md`.
- ibo.org blocks automated checks, so IB links are re-checked by hand.
- Suggestions come from fixed rules (subject, programme, year, level, criteria, unit topic words, the open tool), not from AI. They don't read a document's text, and topic matching works only in English.
- The library text is in English only. Language A and B resources aren't filtered by language yet; a language filter appears only once entries in more than one language exist.
- Bookmarks and collections stay in one browser. They go into the backup but don't sync.

## Accessibility

- Meets WCAG AA contrast in light and dark mode and works from the keyboard and at 390px wide, as tested.
- A lesson card's spoken label doesn't yet include its check result ("1 check failed").

## Donations

- The charity's Facebook link is hidden until its exact address is added to `src/config.js`.
