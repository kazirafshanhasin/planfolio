// Print-to-PDF through the browser's own print dialog, set in Arial.
// Paper size and orientation go in a constructed stylesheet: the page's CSP blocks inline <style>,
// but not stylesheets built through the CSSOM.
import { render } from '../lib/markdown.js';
import { DISCLAIMER, APP } from '../config.js';
import { PAPER } from './exportOptions.js';

let pageSheet = null;

/** The @page rule for this print: paper and orientation. */
export function pageRule(paper = 'A4', orientation = 'portrait') {
  return `@page { size: ${(PAPER[paper] || PAPER.A4).css} ${orientation === 'landscape' ? 'landscape' : 'portrait'}; }`;
}

function setPage(rule) {
  try {
    if (!pageSheet) {
      pageSheet = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, pageSheet];
    }
    pageSheet.replaceSync(rule);
  } catch { /* older browser: the print stylesheet's A4 portrait applies */ }
}

/** Header row: school logo and name on the left, the Planfolio logo on the right. */
function headerRow({ planfolioLogoSrc, schoolLogoSrc, schoolName }) {
  if (!planfolioLogoSrc && !schoolLogoSrc && !schoolName) return null;
  const row = document.createElement('div');
  row.className = 'phead';
  const school = document.createElement('div');
  school.className = 'pschool';
  if (schoolLogoSrc) {
    const i = document.createElement('img');
    i.src = schoolLogoSrc;
    i.alt = schoolName ? `${schoolName} logo` : 'School logo';
    school.append(i);
  }
  if (schoolName) {
    const n = document.createElement('span');
    n.textContent = schoolName;
    school.append(n);
  }
  row.append(school);
  if (planfolioLogoSrc) {
    const i = document.createElement('img');
    i.src = planfolioLogoSrc;
    i.alt = APP.name;
    i.className = 'ppf';
    row.append(i);
  }
  return row;
}

/** Fill #printArea and open the print dialog. Resolves after the dialog closes. */
export async function printDocument(text, meta, { paper, orientation, planfolioLogoSrc, schoolLogoSrc, schoolName } = {}) {
  const area = document.getElementById('printArea');
  area.className = 'doc';
  render(text, area);

  const metaLine = document.createElement('p');
  metaLine.className = 'pm';
  metaLine.textContent = meta;
  const head = headerRow({ planfolioLogoSrc, schoolLogoSrc, schoolName });
  area.prepend(...(head ? [head, metaLine] : [metaLine]));

  const foot = document.createElement('p');
  foot.className = 'pdisc';
  foot.textContent = DISCLAIMER;
  area.append(foot);

  setPage(pageRule(paper, orientation));
  area.dataset.orientation = orientation === 'landscape' ? 'landscape' : 'portrait';

  // Images must have loaded, or the first page prints without its logos.
  await Promise.all([...area.querySelectorAll('img')].map((img) => (img.complete ? null : img.decode().catch(() => null))));
  area.setAttribute('aria-hidden', 'false');
  window.print();
  area.setAttribute('aria-hidden', 'true');
}
