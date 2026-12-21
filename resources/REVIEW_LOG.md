# Resource review log

Newest first. Each pass records what was checked, how, and the decision. Dates are the days the checks were actually made; nothing here is back-dated. A link that answers is not permission to reuse what it points to, so licences and terms are recorded separately.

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
