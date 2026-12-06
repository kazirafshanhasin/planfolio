# Curriculum log

Every change to the curriculum records is listed here, newest first. Each entry says what changed, why, and the source.

Status meanings used in the records:

| Status | Meaning |
| --- | --- |
| verified | Stated in Planfolio's IB planning references (December 2026), which cite official IB pages |
| provisional | From public IB subject briefs or general knowledge; not yet checked against the current guide |
| teacher-supplied | Entered by the teacher or school (enhanced MYP framework, custom courses) |

`topicsStatus` applies to a version's topics and assessment objectives together. Public facts only: no descriptors, strands or guide wording are stored.

## 2026-12-05 · Version 2 of the registry (Planfolio Phase 4)

- Split the registry into an index (`registry.json`: programmes, subject groups, sources) and one record per course: 34 DP records in `dp/`, 12 MYP records in `myp/`.
- Seeded with `build-records.py`. From now on, edit the JSON files directly and log the change here; re-running the seed overwrites `dp/` and `myp/`.
- Verified (DP reference, section 03, update hub last updated 24 March 2026):
  - First assessment May 2026: environmental systems and societies, global politics, sports, exercise and health science
  - First assessment May 2027: computer science, design technology, psychology, visual arts, extended essay
  - First assessment May 2028: history
  - First assessment May 2029: dance, language ab initio, language B, religion and society, mathematics AA and AI
  - Current mathematics courses: last assessment November 2028; 2029 AA SL papers have 75 marks rather than 80
  - SL 150 hours, HL 240 hours (DP reference, section 01)
  - MYP: at least 50 hours per subject group per year; established framework by default; enhanced framework opt-in (MYP reference, section 01)
- Provisional (public subject briefs, to check against current guides):
  - First assessment dates of the current mathematics (May 2021), sciences (May 2025), economics (May 2022), business management (May 2024) and TOK (May 2022) guides
  - Topic titles for mathematics, biology, chemistry, physics, economics, business management, TOK and CAS; mathematics assessment objectives
  - MYP interdisciplinary, personal project and community project criterion titles
- Last assessment of outgoing guides is unknown except mathematics; the app shows "Confirm in your guide".
- Added religion and society as its own course. Its relation to world religions is not confirmed.
- Every record has an empty `resources` list, reserved for a future licensed resource library. IB past papers must not be added there.

## 2026-12-06: Group 3 assessment objectives

- Added to economics and business management: AO1 Knowledge and understanding, AO2 Application and analysis, AO3 Synthesis and evaluation, AO4 Use and application of appropriate skills.
- Source: the public subject briefs (D12). Status: provisional. Neither reference PDF lists them; check the wording against the current guides.
- Why: acceptance Test 05 asks for case-study assessments with appropriate assessment objectives. Case-study questions and the blueprint now name the objective each question assesses.
