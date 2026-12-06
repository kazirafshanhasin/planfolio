// "Buy a coffee for a good cause". Opens only when the teacher asks; never blocks a feature.
import { $, el, toast } from '../lib/dom.js';
import { CHARITY, APP } from '../config.js';

function copyButton(value) {
  const b = el('button', 'Copy', 'ghost');
  b.type = 'button';
  b.setAttribute('aria-label', `Copy ${value}`);
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(value); toast(`Copied ${value}`); }
    catch { toast('Select the number to copy it.'); }
  });
  return b;
}

function tab(showBD) {
  $('#donBD').classList.toggle('hidden', !showBD);
  $('#donAb').classList.toggle('hidden', showBD);
  $('#dBD').setAttribute('aria-pressed', String(showBD));
  $('#dAb').setAttribute('aria-pressed', String(!showBD));
}

export function initDonate() {
  $('#donIntro').textContent = CHARITY.intro;
  $('#donNums').replaceChildren(...CHARITY.mobile.map(({ service, number }) => {
    const r = el('div', null, 'numrow');
    r.append(el('span', service), el('b', number), copyButton(number));
    return r;
  }));
  $('#donHow').textContent = CHARITY.howToSend;

  const ab = $('#donAbroad');
  ab.replaceChildren(document.createTextNode(`Send to ${CHARITY.name}' bank account in Bangladesh with `));
  CHARITY.abroad.services.forEach((s, i, arr) => {
    const a = el('a', s.name);
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const after = i < arr.length - 2 ? ', ' : i === arr.length - 2 ? ' or ' : `. ${CHARITY.abroad.steps}`;
    ab.append(a, document.createTextNode(after));
  });

  const bank = $('#donBank');
  if (CHARITY.showBankDetails) {
    const b = CHARITY.bank;
    const nums = el('div', null, 'nums');
    [['Bank', b.bank], ['Branch', b.branch], ['Account', b.account], ['Name', b.accountName], ['Routing', b.routing]].forEach(([k, v]) => {
      const r = el('div', null, 'numrow');
      r.append(el('span', k), el('b', v), /\d{6,}/.test(v) ? copyButton(v) : el('span'));
      nums.append(r);
    });
    bank.replaceChildren(nums);
  } else {
    bank.replaceChildren(el('div', `Bank details appear here once ${CHARITY.name} confirms they can be shown on ${APP.name}.`, 'status'));
  }

  const fb = $('#donFb');
  if (CHARITY.facebookUrl) {
    const a = el('a', `${CHARITY.name} on Facebook`);
    a.href = CHARITY.facebookUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    fb.replaceChildren(a);
  } else {
    fb.classList.add('hidden'); // shown once the charity's Facebook link is confirmed
  }

  document.querySelectorAll('[data-coffee]').forEach((b) => b.addEventListener('click', () => $('#donate').showModal()));
  $('#donClose').addEventListener('click', () => $('#donate').close());
  $('#donate').addEventListener('click', (e) => { if (e.target === $('#donate')) $('#donate').close(); });
  $('#dBD').addEventListener('click', () => tab(true));
  $('#dAb').addEventListener('click', () => tab(false));
}
