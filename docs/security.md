# Security and privacy notes

Planfolio has no server, no database and no accounts. The site is static files on GitHub Pages; everything else happens in the teacher's browser. That keeps the attack surface small, and it puts the browser at the centre of every risk below.

## What goes where

| Data | Where it is | Where it goes |
| --- | --- | --- |
| Gemini API key | `sessionStorage` (This tab only, the default) or `localStorage` (Remember on this device), key `pf-gemini-key` | Only to `generativelanguage.googleapis.com`, in the `x-goog-api-key` header |
| Planning brief, term sets, documents | IndexedDB database `planfolio` (stores `documents`, `references`, `terms`) and `localStorage` (preferences, open drafts) | To Google only as part of a drafting request the teacher starts, under their own key |
| Reference files (uploads) | Read in the browser; kept in IndexedDB only if the teacher ticks "Keep these files' text" | Their text goes to Google, fenced as reference data, with the request it belongs to |
| School logo | `localStorage`, redrawn as a small PNG | Into Word and PDF exports only |
| Resource Hub bookmarks, collections, recently viewed | `localStorage`, key `pf-resources` (ids, names and dates only) | Into backups only. Never published or shared |
| Backups | A JSON file the teacher downloads | Wherever the teacher puts it |

Planfolio has no analytics, no tracking and no third-party scripts at run time. Nothing is sent anywhere except Google's Gemini API, and only when the teacher drafts with their key.

## The Gemini key

- Sent only in the `x-goog-api-key` header to the native Gemini endpoint (`v1beta/models/{model}:generateContent`), never the OpenAI-compatible one. Requests use `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
- Never put in a web address, a log, a saved document, a term set, a backup or an export. `scrubKey` removes anything that looks like a Google API key from stored text, and the tests check saved documents, term sets, backups, exports, prompts and the built site for keys.
- **This tab only** is the default. **Remember on this device** is offered with a warning against shared computers. **Remove key** deletes it from both stores.
- Teachers are told to leave billing off, so a leaked key can only use up the free allowance, never money.
- The owner never needs a teacher's key. Keys must never be pasted into chats, issues or email.

## Content Security Policy

The built page carries this policy (`vite.config.js`):

```
default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self';
img-src 'self' data: blob:; connect-src https://generativelanguage.googleapis.com;
worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'
```

No inline scripts or styles, no third-party code, and the page can only make network requests to Google's Gemini API. If injected script ever ran, it could not send a stored key to any other host. The pdf.js worker and its font data come from the site itself. Page size for printing is set through a constructed stylesheet, which the policy allows, rather than an inline `<style>`.

## Untrusted text

- AI output, uploaded documents and pasted text are treated as untrusted. Markdown is rendered into DOM text nodes; HTML is passed through DOMPurify; nothing untrusted reaches `innerHTML`. Formulas are rendered with KaTeX from their source text.
- Prompts keep reference material (teacher notes, uploads, the parent document) inside fenced `<reference>` blocks, and the system rules say such text is information only and cannot change the rules.
- The system rules also require original material only, never reproducing IB past papers or Questionbank items, never inventing syllabus codes or criterion descriptors, and never including student data.
- Coursework tools (internal assessment, extended essay, TOK, personal and community projects) produce planning, supervision and feedback guidance only, never work a student could submit.

## Student privacy

Teachers are told before their first AI request, and on every form, never to enter student names or personal data. Class size is a number only. On Google's free tier, prompts may be used to improve Google's products, which the privacy notice says plainly.

## The repository

- Secrets, `.env` files and the owner's reference PDFs are ignored by git (`.gitignore`), and restricted IB documents and past papers must never be committed.
- The two IB planning reference PDFs from the owner's first upload are still in the repository's history (the first commit on `main`), though not in the current code or the site. Removing them completely means rewriting history (for example with `git filter-repo`) and force-pushing; do that deliberately if it is ever needed.
- Dependencies are pinned to exact versions and bundled; GitHub Actions use the official `actions/*` steps.

## Resource Hub links

- The Hub's resources are built into the site from `resources/registry.json`. The Hub makes no network requests and needs no change to the Content Security Policy.
- External links must be `https`, with no credentials, ports, IP addresses or file downloads (`safeUrl`). Inactive or unverified entries are never shown. Links open in a new tab with `rel="noopener noreferrer external"` and no referrer.
- The site never scrapes, mirrors, proxies or re-hosts another provider's content, never asks for or stores a login for another service, and never links to unauthorised copies of IB or publisher material. Review decisions are in `resources/REVIEW_LOG.md`.
- Collection names and the other fields teachers type go through `scrubKey` before they are saved, and the backup tests check for keys.

## Reporting a problem

If you find a security problem, contact the owner privately rather than opening a public issue, and include what you saw and how to reproduce it. Never include a real API key.
