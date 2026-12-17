# Curriculum-update guide

Planfolio keeps public facts about each IB course in version-controlled JSON files, so every document can name the guide it was planned against. This guide explains how to keep them current.

**Public facts only.** Course names, topic and theme titles, assessment objectives' titles, assessment windows, teaching hours, criterion titles and source links. Never copy descriptors, strands, guide wording, specimen or past papers, or anything from restricted IB documents. Where a detail must come from the authorised guide, the app tells teachers to "Confirm in your guide".

## The files

| File | What it holds |
| --- | --- |
| `curriculum/registry.json` | The index: programmes, subject groups and their subjects, years, the list of sources (`id`, `title`, `url`), official links, and the date last checked |
| `curriculum/dp/<id>.json` | One record per DP course (34 today) |
| `curriculum/myp/<id>.json` | One record per MYP subject group or project (12 today) |
| `curriculum/CURRICULUM_LOG.md` | Every change, newest first, with its source |
| `curriculum/build-records.py` | The one-off seed. **Don't re-run it**: it overwrites the records. Edit the JSON files instead. |

A record looks like this (shortened):

```json
{
 "id": "dp-mathematics-analysis-and-approaches",
 "programme": "DP",
 "group": "Mathematics",
 "course": "Mathematics: analysis and approaches",
 "levels": ["SL", "HL"],
 "hours": { "SL": 150, "HL": 240 },
 "hoursStatus": "verified",
 "versions": [
  {
   "version": "Guide first assessed May 2021",
   "firstTeaching": "2019-08",
   "firstAssessment": "May 2021",
   "lastAssessment": "November 2028",
   "status": "verified",
   "topics": ["Number and algebra", "Functions", "Geometry and trigonometry", "Statistics and probability", "Calculus"],
   "topicsStatus": "provisional",
   "assessmentObjectives": ["Knowledge and understanding", "Problem solving"],
   "notes": "Window: last assessment November 2028 is verified.",
   "sources": ["D6", "D7"],
   "checked": "2026-12-05"
  },
  {
   "version": "Guide first assessed May 2029",
   "firstAssessment": "May 2029",
   "lastAssessment": null,
   "status": "verified",
   "topics": [],
   "topicsStatus": "none"
  }
 ],
 "sources": ["D1", "D2"],
 "resources": []
}
```

## Statuses

| Status | Meaning |
| --- | --- |
| `verified` | Stated by an official IB source you have checked, or by the owner's IB planning references (December 2026), which cite official IB pages |
| `provisional` | From public subject briefs or general knowledge, not yet checked against the current guide. The app labels it and asks teachers to confirm it |
| `teacher-supplied` | Entered by a teacher or school (enhanced MYP framework, custom courses). Never stored in the records |
| `none` | No topics or objectives recorded yet (`topicsStatus` only) |

`status` covers a version's assessment window; `topicsStatus` covers its topics and assessment objectives together.

## How a version is chosen

For DP, the teacher's exam session and year pick exactly one version:

- Sessions are ordered May then November in each year.
- A version applies from its `firstAssessment` session to its `lastAssessment` session.
- A version with no `lastAssessment` runs until the session before the next version's `firstAssessment`, or with no end if it is the newest. A version with no `firstAssessment` covers every session up to its end.
- A session before a course's first known version is flagged "not yet assessed", and a session no version covers is flagged "not in Planfolio's records". Planfolio never guesses, and never applies a future syllabus to a current cohort.

For MYP, the established framework applies unless the teacher chooses the enhanced framework, which is marked teacher-supplied.

The tests in `tests/unit/curriculum.test.js` and `tests/unit/registry.test.js` check these rules and the shape of every record.

## When the IB announces a change

Typical triggers: a new guide with a first assessment date, a last assessment date for the outgoing guide, new topic titles, or a course added or withdrawn. Check the IB curriculum updates page and the subject's page (the official links are in `registry.json`).

1. **Add the source** to `sources` in `registry.json` if it isn't there: a new `id` (D16, M13 and so on), a plain title and the `https://` address.
2. **Edit the course record.**
   - New guide: add a version object with `version` (for example "Guide first assessed May 2030"), `firstTeaching`, `firstAssessment`, `status`, `topics` and `topicsStatus` (use `[]` and `"none"` until the topic titles are public), `assessmentObjectives`, `notes`, `sources` and `checked` (today's date, YYYY-MM-DD).
   - Outgoing guide: set its `lastAssessment` when the IB announces it, for example `"November 2029"`.
   - Keep versions in date order, oldest first.
3. **Upgrade statuses** only when an official source confirms the fact; note the source id in `sources`.
4. **Log it** at the top of `CURRICULUM_LOG.md`: the date, what changed, why, and the source.
5. **Update `checked`** in `registry.json`.
6. **Test and deploy:** `npm test`, then push to `main` (see `maintenance.md`). Open Curriculum resources on the live site to see the change.

## Adding a course

Add a record file with a new `id` (the folder and file name must match: `dp/dp-<course>.json`), add the course name to its subject group's `subjects` in `registry.json`, and log it. The DP group's levels come from `levels`; teaching hours from `hours` (SL 150 and HL 240 unless the course differs).

## Open items to check

These are provisional today (see the log for the full list): the first assessment dates of the current mathematics, sciences, economics, business management and TOK guides; topic titles for mathematics, the sciences, economics, business management, TOK and CAS; the Group 3 assessment objectives; MYP interdisciplinary, personal project and community project criterion titles. Religion and society is listed as its own course; its relation to world religions is not confirmed.

## The `resources` list

Every record has an empty `resources` list, reserved for a future library of licensed or original resources. It must never hold IB past papers, specimen papers, markschemes or other IB copyright material.
