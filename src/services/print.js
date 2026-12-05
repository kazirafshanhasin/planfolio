// Print-to-PDF through the browser's own print dialog, set in Arial on A4.
import { render } from '../lib/markdown.js';
import { DISCLAIMER } from '../config.js';

export function printDocument(text, meta, { logoSrc, schoolLogoSrc, schoolName } = {}) {
  const area = document.getElementById('printArea');
  area.className = 'doc';
  render(text, area);
  const head = document.createElement('div');
  head.className = 'pm';
  if (schoolLogoSrc) { const i = document.createElement('img'); i.src = schoolLogoSrc; i.alt = ''; i.className = 'plogo'; head.append(i); }
  if (schoolName) head.append(document.createTextNode(`${schoolName} · `));
  head.append(document.createTextNode(meta));
  if (logoSrc) { const i = document.createElement('img'); i.src = logoSrc; i.alt = 'Planfolio'; i.className = 'plogo pf'; head.append(i); }
  area.prepend(head);
  const foot = document.createElement('p');
  foot.className = 'pf';
  foot.textContent = DISCLAIMER;
  area.append(foot);
  area.setAttribute('aria-hidden', 'false');
  window.print();
  area.setAttribute('aria-hidden', 'true');
}
