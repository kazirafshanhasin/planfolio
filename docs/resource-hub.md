# Resource Hub: maintainer guide

The Resource Hub helps teachers find resources for the planning they are doing. It has four parts:

1. **Library.** Original resources written for this site. They open inside the app and can be sent to a tool.
2. **External directory.** Curated links to official and reviewed providers. The app links out to them and holds none of their content.
3. **Suggestions.** Deterministic, explainable ranking from the current planning brief. No AI is involved.
4. **My resources.** Bookmarks, collections, recently viewed items and saved documents, stored in the teacher's browser.

Everything comes from one file, `resources/registry.json`. The app has no server and makes no network requests for resources: it builds the registry into the site, and an external link is an ordinary link that opens in a new tab.

## Where things live

| Path | What it holds |
| --- | --- |
| `resources/registry.json` | Providers and every resource entry: metadata, access, licence, review status |
| `resources/library/*.md` | The text of each original resource, one Markdown file per `internal` id |
| `resources/REVIEW_LOG.md` | Review decisions: what was checked, when, how and why it was accepted, held or rejected |
| `src/data/resources.js` | Categories, objectives, validation, filters, search and ranking (pure functions, unit-tested) |
| `src/services/resourceStore.js` | Bookmarks, recently viewed and collections in `localStorage` (`pf-resources`) |
| `src/views/resources.js` | The Hub screens, the resource viewer and the Related resources panel in the workspace |
| `scripts/check-links.mjs` | `npm run check:links`: asks each external link whether it still answers |
| `tests/unit/resources.test.js`, `tests/unit/resource-store.test.js`, `tests/e2e/resources.spec.js` | The tests |

## A resource entry

```json
{
  "id": "phet-simulations",
  "title": "PhET interactive simulations",
  "description": "One or two plain sentences a teacher can act on.",
  "provider": "phet",
  "sourceType": "reviewed_external",
  "categories": ["interactive"],
  "programmes": ["MYP", "DP"],
  "subjectGroups": ["Sciences", "Mathematics"],
  "subjects": [],
  "years": [],
  "levels": [],
  "criteria": [],
  "topics": ["forces", "waves", "circuits"],
  "modules": ["lesson", "slides"],
  "tags": ["simulation"],
  "url": "https://phet.colorado.edu/",
  "access": "open",
  "licence": "What a teacher may do with it, in plain words.",
  "verification": "verified",
  "lastVerified": "2026-12-21",
  "checkNote": "How it was checked.",
  "active": true
}
```

- **Fields left out or empty mean "applies to all".** If `programmes` is empty, the entry shows for MYP and DP; if `levels` is empty, it shows for SL and HL.
- **`subjectGroups`, `subjects`, `years`, `levels` and `criteria`** use the exact names in `curriculum/registry.json`. Validation rejects names it doesn't know.
- **`firstAssessment` and `lastAssessment`** (for example `"May 2027"`) tie an entry to one version of a guide. An entry whose `lastAssessment` falls before the brief's exam session is hidden. A future `firstAssessment` is ranked lower and labelled.
- **Each entry has exactly one link target:**
  - `url`: an external HTTPS address. No credentials, ports, IP addresses or file downloads.
  - `source`: the id of an official source in the curriculum registry, such as `D1`. The address then comes from there.
  - `internal`: the name of a file in `resources/library/`.
- **`sourceType`** is one of:
  - `planfolio_original`, labelled "{site name} Original";
  - `official` (IB pages), labelled "Official Source";
  - `reviewed_external`, labelled "Reviewed External Provider".
- **`access`** is one of `open`, `free_account`, `account_required`, `subscription_required`, `purchase` or `unknown`. Teachers see it as a plain label. Never store or ask for a login.
- **`authoring: "ai-drafted"`** marks an original that started as an AI draft. The viewer then says it is a draft for teacher review.
- **`generator`** names the tool that "Use with …" opens.
- **`modules`** lists the planning tools the entry helps with. The Related resources panel uses it.

## Adding or changing a resource

1. Check the provider by hand:
   - Is it the provider's own page (not a mirror or a copy)?
   - What does access need?
   - What do the terms allow?
   - Does it name the IB? If so, does it avoid implying endorsement?

   Write the result in `resources/REVIEW_LOG.md`.
2. Add the entry to `registry.json`:
   - Set `verification` to `verified` and `lastVerified` to the day you checked. Use a real date; never a guess.
   - If anything is uncertain, set `verification: "pending"` and `active: false` instead. Pending entries are counted in the Hub, never shown.
3. For an original, add `resources/library/<internal>.md`. Start it with a quoted line saying it is original material for teacher review and not IB material.
4. Run `npm test`. The registry tests fail on unknown values (category, subject, year, level, criterion, tool, access, provider), unsafe links, duplicate ids or titles, the same link twice in one category, missing library files, orphan library files, active entries that aren't verified, and dates after the registry's `checked` date.
5. Update `checked` at the top of the registry when you finish a review pass.

## Disabling a resource

Set `"active": false` and add a `checkNote` saying why. The entry disappears from the Hub, suggestions and the workspace panel at the next deploy. Teachers' bookmarks of it are kept but hidden; in a collection it shows as "Resource no longer listed" with a Remove button. Both come back if the entry is re-enabled. Delete an entry only if it should never return. To retire a whole provider, disable each of its entries.

## Checking links

```bash
npm run check:links          # active links
npm run check:links -- --all # pending and disabled entries too
```

The check sends one HEAD request per link and reads no content. A 200 status shows the address answers. It does not show that the content may be reused, so check the provider's terms separately. ibo.org answers automated requests with a bot challenge (403), so check IB links by hand in a browser.

## How suggestions are ranked

`scoreResource()` in `src/data/resources.js` adds points for each match and records a reason for each. Teachers see these reasons as "Why":

| Match | Points |
| --- | --- |
| Same subject (otherwise same subject group) | 40 (20) |
| Same programme (an entry for both programmes) | 10 (2) |
| Same year | 8 |
| Same level (SL/HL) | 6 |
| Selected MYP criteria | 12 |
| Unit topic words in the title, topics or tags | 10 each, up to 30 |
| Helps with the open tool | 15 |
| Category fits the objective | 10 |
| Guide not yet examined for this session (in its window) | −15 (+5) |
| Official source (original) | 6 (4) |
| Open access | 2 |

A suggestion needs at least 20 points (`RECOMMEND_MIN`). Ties are broken by source (official, then original, then external), then by title, so the same brief always gives the same list. When nothing qualifies, the Hub offers the programme's official starting points instead of filling the list with weak matches.

## Privacy and safety

- External links use `target="_blank"` and `rel="noopener noreferrer external"` with no referrer, and a screen reader announces that they open in a new tab.
- Bookmarks and collections are saved in this browser only and never published. They go into the JSON backup, after `scrubKey` has removed anything that looks like a key.
- The Content Security Policy is unchanged: the Hub needs no new network access.
- Sites that share unauthorised copies are blocked in code (`BLOCKED_HOSTS` in `src/data/resources.js`). `safeUrl` refuses them and so do the registry tests, subdomains included. To block another site, add its domain there and record why in `REVIEW_LOG.md`.
- The site never scrapes, mirrors or proxies another site, and never links to unauthorised copies of IB or publisher material. A taxonomy may be borrowed as a list of category names. That does not make a source usable. See `REVIEW_LOG.md`.
