# Planfolio teacher guide

Planfolio drafts a whole term's planning for one IB MYP or DP unit from one short form: a unit planner, a dated lesson plan for every lesson, formative assessments and a summative assessment, each with its markscheme. You check and edit each document, download everything as Word files and finish them in Word.

It is free, needs no account, and keeps everything in your own browser.

Site: https://kazirafshanhasin.github.io/planfolio/

> Planfolio is an independent planning tool, not affiliated with or endorsed by the International Baccalaureate Organization. AI drafts need teacher review, and official subject guides remain the authority. Generated assessments are teacher-created classroom resources, not official IB examinations.

## Before you start: demo mode or your own Gemini key

Without a key, Planfolio works in **demo mode**. Every document is a clearly labelled template, built straight away, which shows the structure, the dates and the checks.

For real drafts written for your unit, add your own free Gemini API key. It takes about two minutes:

1. **Open Google AI Studio.** Go to aistudio.google.com/app/apikey and sign in with a Google account. If your school account blocks AI Studio, use a personal one.
2. **Create a key.** Click Create API key. If it says *No Cloud Projects Available*, first create a free project under Projects in AI Studio, then create the key in that project. Don't set up billing, so the key only uses the free tier.
3. **Paste it into Planfolio and click Save and test.** Open **AI connection** in the menu, paste the key and click **Save and test**. Planfolio sends one small request and lists the Gemini models your key can use.
4. **Choose how the key is kept.** **This tab only** forgets it when the tab closes; this is the default. **Remember on this device** keeps it in this browser; don't use it on a shared computer. **Remove key** deletes it at any time.

The key goes only from your browser to Google, in a request header. It never reaches Planfolio and is never put in a web address, a saved document, a backup or an export. With billing off, a leaked key can only use up your free allowance, never money.

The first time you draft with a key, Planfolio explains what is sent to Google. On the free tier, Google may use what you send to improve its products. **Never enter student names or any personal data.**

## Make a term set

1. Pick **MYP** or **DP** in the top bar.
2. Open **New term** (the home page) and fill in the form:
   - **What you teach:** subject group, subject, year and, for DP, level.
   - **The unit:** unit name, class size, total teaching hours, and the topics in teaching order (one per line, or separated by semicolons).
   - **The term:** start and end dates, lessons per week, and your school week, **Sun–Thu** or **Mon–Fri**.
3. Watch the orange (MYP) or sky-blue (DP) banner and **What you get**: they show how many lessons, hours and weeks the term holds, and which documents you will get. If a date or number doesn't work, the line under the dates says why.
4. Click **Make the term set**.

How Planfolio lays out the term:

- **Lesson days.** Lessons are spread evenly across your school week. Four lessons on a five-day week skip the middle day, for example Sunday, Monday, Wednesday and Thursday. More than five a week gives double lessons on some days.
- **Partial weeks.** The first lesson is on the first school day on or after the start date. Nothing is placed after the end date.
- **Lesson length.** Your total hours are shared across all the lessons and rounded to the nearest 5 minutes (at least 15). The banner shows the resulting total. To set the length yourself, open **More options** under What you get.
- **Topics.** Topics are taught in your order, in blocks of lessons that are as even as possible.
- **Assessments.** A formative takes place in the last lesson of each topic except the last; with a single topic, it comes halfway through the term. The summative takes place in the final lesson. Terms shorter than two weeks get no formative.
- **Holidays and exam weeks** can't be marked. Every school day between the dates counts.

**More options** also holds the MYP framework, or for DP the exam session and year (filled in from the year group), the lesson length, the language, and notes for the AI such as guide wording or school requirements.

## While it drafts

In demo mode the whole term appears at once. With a key, documents arrive one by one: the unit planner first, then lessons six at a time, then the formatives and the summative. A full term is about 13 requests and usually takes a few minutes.

- You can open any document that is ready while the rest are drafting.
- **Stop drafting** stops straight away. The request in progress is cancelled and its documents go back to waiting; finished documents stay.
- If Google's per-minute free limit is reached, Planfolio waits and tries again (15, 30, then 60 seconds) and tells you it is waiting.
- If the daily free limit is used up, drafting pauses with a message. It resets at 2 pm Dhaka time. Come back and click **Continue drafting**.
- If you close the tab or reload, nothing finished is lost. Open the term again from **My terms** and click **Continue drafting**.

## Review and edit each document

On the term page, the cards show the unit planner, the lesson plans, the formatives and the summative. Each lesson card shows its number, date, topic, length and status:

- **Ready to review:** drafted, not yet edited.
- **Writing…:** being drafted now.
- **Waiting:** still to come.
- **Edited:** you have changed it. Planfolio never overwrites an edited document.
- **Failed:** Gemini didn't return it. Continue drafting tries again.

A green dot means the document's automatic checks passed. An amber dot says how many failed, for example when a lesson's timings don't add up to its length.

Click a card to open the document:

- **Preview** and **Edit**. Edits are saved as soon as you go back to Preview or leave the editor. **Undo** and **Redo** work as you expect.
- The checks under the toolbar: lesson minutes, total marks, markscheme matches paper, lab safety for practicals, formulas that parse.
- **Teacher**, **Student** and **Markscheme** versions for assessments. The student version leaves out answers and the curriculum record.
- With a key, change one part: pick a section, then **Regenerate**, **More detail**, **Simplify**, **Harder**, **Easier** or **Add differentiation**. The new text appears beside the old; **Accept** or **Reject** it.
- **Change duration** rescales a lesson's timings exactly, with or without a key.
- **Word** and **PDF** export just this document.
- **Back to term** returns to the term page.

Every document ends with a **curriculum record**: programme, subject, level, guide version, year and session, whether the curriculum facts are verified or provisional, the sources and the date. If it says provisional, confirm those details in your authorised subject guide.

## Download everything

**Download everything** on the term page gives one ZIP file named after the unit:

| File | Contents |
| --- | --- |
| `01 Unit planner.docx` | Landscape. The unit plan, the class and term details and a week-by-week term calendar |
| `02 Lesson plans.docx` | Portrait. Every lesson, one per page, with its date |
| `03 Formative N.docx` | Portrait. The student version, then the expected responses on a new page |
| `04 Summative.docx` | Portrait. The student paper, then the markscheme on a new page |

The files are ordinary Word documents in Arial. They open in Word, Google Docs, Pages or LibreOffice for your final changes. Formulas are written as readable text, for example x² or 3/4. Each file carries the disclaimer and page numbers. A document that wasn't drafted yet is marked "not drafted yet" in the files.

Export settings (paper size, school name and logo, and whether to show the Planfolio logo) are set in the **Word** or **PDF** dialog of any document and are used for the ZIP too. Upload a PNG or JPG school logo up to 2 MB; it stays in your browser.

For a PDF, open a document and click **PDF**, then choose *Save as PDF* in your browser's print dialog.

## My terms

**My terms** lists the term sets made in this browser. Open, rename, duplicate or delete each one; the bar shows how much is drafted.

Term sets and saved documents live only in this browser. They don't sync between devices and are lost if the browser's site data is cleared. Export a backup now and then: **More tools → Saved documents → Export backup**. The backup includes your term sets and never includes your key. **Import backup** brings them back on any device.

## More tools: one document at a time

**More tools** keeps the ten single tools for when you need one document rather than a term: annual curriculum plan, unit planner, lesson planner, formative assessment, summative assessment, markscheme, worksheet, differentiated tasks, homework and teaching slides. They share one planning brief, and **Create next** builds the next document from the one you have. Here you can also add reference files (PDF, DOCX or TXT up to 5 MB), which Gemini reads as reference only, never as instructions.

**Curriculum resources** (under More tools) lists DP syllabus changes, MYP criteria titles and official sources.

## Resource Hub

**Resource Hub** in the menu finds resources for what you are planning.

- **Discover** starts from your planning brief: programme, subject, year, level and unit. Change the filters, choose what you are doing (plan a unit, prepare a lesson, create an assessment…) or search. Each card says where the resource comes from, what access it needs, and *why* it was suggested. **Reset filters** goes back to your brief.
- **Browse categories** shows every category for your programme, with how many resources each has. Where there are none, it tells you the official route, for example the Programme Resource Centre for grade boundaries.
- **My resources** holds your bookmarks, your collections and what you viewed recently. Collections can be organised by subject, unit and academic year, and can include your saved documents. Everything here stays in this browser and is included in your backup.

Resources come in three kinds:

- **Originals** open inside the app. Some began as AI drafts; they are labelled as drafts for you to review, never as IB material. **Use with …** sends one to a planning tool.
- **Official Source** links go to the IB. Guides need your school's IB login.
- **Reviewed External Provider** links go to outside sites. Their access label tells you whether they are free, need an account, or are paid.

Links open in a new tab. The site never asks for, or stores, a login for another site.

In each planning tool, the **Related resources** panel under the document suggests a few resources for that tool and your brief. **Open in Resource Hub** shows them all; **Back** returns to your document.

## If something goes wrong

| Message | What to do |
| --- | --- |
| Key not accepted | Create a new key in AI Studio and paste it again. Older standard keys stopped working in September 2026. |
| Free limit reached | Wait until 2 pm Dhaka time, or choose the lighter model, gemini-3.1-flash-lite, in AI connection. |
| Model not available | Click Save and test again and pick a model from the new list. |
| Can't reach Google | Check your connection, or try another network. |
| No Cloud Projects Available (in AI Studio) | Create a free project under Projects in AI Studio first, then create the key. |
| A file has no readable text | Scanned pages are images. Use a PDF with real text, a DOCX or a TXT file. |

## Support a good cause

Planfolio is free and always will be. If it saves you time, you can buy a coffee for a good cause: every donation goes to Humanity Exists, not to Planfolio. Use **Buy a coffee for a good cause** in the menu. It is entirely optional.
