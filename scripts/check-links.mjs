#!/usr/bin/env node
// Maintainer helper: checks that each external link in resources/registry.json
// still answers. It sends one HEAD request per link (GET if HEAD is refused),
// reads no page content and stores nothing. It never edits the registry:
// a person reviews the result and records the date in `lastVerified` by hand.
//
//   node scripts/check-links.mjs            active links only
//   node scripts/check-links.mjs --all      pending and disabled entries too
//
// Schema and safety checks live in tests/unit/resources.test.js (npm test).

import { readFile } from 'node:fs/promises';

const all = process.argv.includes('--all');
const reg = JSON.parse(await readFile(new URL('../resources/registry.json', import.meta.url), 'utf8'));
const entries = reg.resources.filter((r) => r.url && (all || r.active));

async function probe(url) {
  const opts = { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'resource-link-check' } };
  try {
    let res = await fetch(url, { ...opts, method: 'HEAD' });
    if (res.status === 405 || res.status === 501) res = await fetch(url, { ...opts, method: 'GET' });
    const moved = res.url && res.url !== url ? ` -> ${res.url}` : '';
    const challenge = res.headers.get('cf-mitigated') ? ' (bot protection: check by hand)' : '';
    return { ok: res.ok, line: `${res.status}${moved}${challenge}` };
  } catch (e) {
    return { ok: false, line: `failed: ${e.cause?.code || e.name}` };
  }
}

let bad = 0;
for (const r of entries) {
  const { ok, line } = await probe(r.url);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${r.id.padEnd(32)} ${line}`);
}
console.log(`\n${entries.length} checked, ${bad} need a look. A reachable link is not permission to reuse its content.`);
process.exitCode = bad ? 1 : 0;
