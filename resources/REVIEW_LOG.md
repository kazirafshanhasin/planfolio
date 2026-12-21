# Resource review log

Newest first. Each pass records what was checked, how, and the decision. Dates are the days the checks were actually made; nothing here is back-dated. A link that answers is not permission to reuse what it points to, so licences and terms are recorded separately.

## 21 December 2026: review of the held providers

**Method.** The same automated requests as the first pass, plus a search for each provider's current IB page and a reader that loads pages as a browser does. No content was downloaded or kept, no logins were used, and no site's registration for automated readers was accepted.

**The test applied.** A provider is listed only if:
- the page is its own;
- its content is its own, not copies of IB papers, markschemes or guides;
- it doesn't present itself as the IB.

Where any of these couldn't be confirmed, the provider stays held.

### Accepted (now active)

| Entry | Evidence |
| --- | --- |
| `oup-ib` → Oxford Resources for IB (`global.oup.com/education/secondary/curricula/oxford-ib/`) | Page read. Covers DP, MYP and PYP. Says it has published "in cooperation with the IB" for over twenty years. Purchase. |
| `pearson-ib` → IB curriculum page (`pearson.com/international-schools/international-baccalaureate-curriculum.html`) | Page read. Covers PYP, MYP, DP and CP, and calls itself "an official co-publisher for the IB… since 2022". Purchase. The old homepage link was replaced. |
| `thinkib` (InThinking subject sites) | Page read. Subject sites for IB teachers, "written by expert practitioners and not by AI". Free trial, then a school subscription. No sign of IB papers. |
| `paperplainz` | Pages read. **DP Physics** (with some mathematics AA), not English as first assumed. Its FAQ says it cannot provide IB past papers or show past exam questions "due to copyright laws". Its footer says it is "developed independently of the IBO, and is not endorsed by it". Free account, then paid. Tagged for practice only (worksheets, homework), like Revision Village. |
| `ib-english-guys` (`ibenglishguys.com`) | The address works without `www`. Two IB English teachers share free videos and handouts (Google Docs) on the IO, Paper 1, Paper 2, the HL essay and the EE. No sign of IB papers. The handouts were not opened one by one. |

### Still held

| Entry | Why |
| --- | --- |
| `cup-ib` | The IB Diploma page (`cambridge.org/education/qualification/ib-diploma`) exists, but it refused every automated request (403). Check it in a browser. |
| `revision-dojo` | It has a "Past Papers" feature with walkthroughs of past-paper questions and mark schemes. Whether IB papers are reproduced, and under what permission, could not be confirmed. Its site asks automated readers to register a name, email and machine details, which was declined. |
| `litlearn` | A paid IB English course with its own practice papers and "IB Past Paper Solutions". Not yet clear whether the IB's Paper 1 texts are reproduced. No statement on its relationship with the IB was found. |

### Rejected

| Source | Decision |
| --- | --- |
| `studyib` | The site says it is no longer accepting new subscribers. |
| `dl.pirateib.su`, `dl.ibdocs.re` | **Not used, not linked, not visited.** They are of the same kind as `dl.pirateib.sh` (below): sites that offer copies of IB or publisher material without permission. These three domains, and their subdomains, are now blocked in code (`BLOCKED_HOSTS` in `src/data/resources.js`): no link to them can be shown, and the registry tests fail if one is added. |

## 21 December 2026: first registry

**Method.** One automated request per address from a cloud container (HTTP status, redirects, page title), plus reading each provider's public pages where they loaded without JavaScript. No content was downloaded or kept. No logins were used.

### Accepted (active)

| Entry | Check | Notes |
| --- | --- | --- |
| `ib-store-past-papers` (Follett IB store) | 200, title "Follett IB Store" | The IB's official seller of past papers. Purchase required. |
| `phet-simulations` | 200 | Free. The licence page renders with JavaScript and could not be read automatically, so the licence is worded cautiously. |
| `desmos-graphing` (`/calculator`) | 200 | Free calculator; no account needed. |
| `geogebra-calculator` (`/calculator`) | 200 | Free; an account is optional. |
| `khan-calculus`, `khan-academy` | 200 | Free; an account is optional. |
| `openstax-textbooks` (`/subjects`) | 200 | Open textbooks. The licence wording is cautious for the same reason as PhET. |
| `revision-village-math` (`/ib-math/`) | 200, IB maths page title | Independent; part is free, part needs a subscription. |
| `save-my-exams-dp` (`/dp/`) | 200 | Independent; part is free, part needs a subscription. |
| `litcharts-guides` (`/lit`) | 200 (202 on a later check) | Independent literature guides; part is free. |
| `hachette-learning-ib` | 200 | Hodder Education's IB page (`hoddereducation.com/ib`) now redirects here; the entry links to the destination. A publisher's catalogue; purchase required. |

### Official IB pages (active, checked by hand earlier)

The IB entries (`source` ids from `curriculum/registry.json`, plus `ib-prc-guides` and `ib-prc-assessment` at `https://resources.ibo.org/`) carry the date of the curriculum registry's last check, 5 December 2026 (`checked` in `curriculum/registry.json`). On 21 December, ibo.org answered every automated request with a Cloudflare bot challenge (403, `cf-mitigated: challenge`), so these addresses could not be re-checked automatically. Re-check them by hand in a browser. The Programme Resource Centre needs a school login; the Hub says so and never asks for one.

### Held (inactive, pending)

| Entry | Why |
| --- | --- |
| `oup-ib` (Oxford University Press) | Empty 202 reply; needs a manual check and the current IB page. |
| `cup-ib` (Cambridge University Press) | Refused automated requests (403); needs a manual check. |
| `pearson-ib` | The homepage answered; the IB pages tried returned "not found". The current IB page is needed. |
| `revision-dojo`, `thinkib`, `studyib` | Reachable. Content rights, access terms and how they describe their relationship to the IB are not yet reviewed. |
| `paperplainz`, `litlearn` | Reachable. Content rights not yet reviewed. |
| `ib-english-guys` | The address did not resolve. The current address is needed before review. |

The Hub counts held entries ("N more sources are waiting for review and are not shown") but never shows them.

### Rejected

| Source | Decision |
| --- | --- |
| `dl.pirateib.sh` | **Not used and not linked.** The specification named it only as a reference for the shape of a category list. It was not visited, fetched or indexed for this work. The 20 categories come from the list in the specification and the IB's own public category names. A site that offers copies of IB or publisher material without permission is never an acceptable source, and no entry, search result or suggestion may lead to one. |

### Originals

Thirteen originals were written for the library in `resources/library/`. Each starts as a draft for teacher review, says it is not IB material, and quotes no guide wording, criterion descriptors or past-paper questions. In the DP mathematics AA practice set, the answers and the markscheme were worked by hand, and the tests check that the question numbering matches the markscheme (11 rows, 39 marks).

## Next review

- Re-check the IB pages by hand.
- Review the held providers one at a time; accept only those whose terms allow linking and whose content is their own.
- Run `npm run check:links` and update `lastVerified` only for entries checked on that day.
