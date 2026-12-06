// One export dialog for Word and PDF: paper, orientation, school name and logo,
// and the "Show the Planfolio logo" option (off by default). Choices are kept for next time.
import { $, toast } from '../lib/dom.js';
import {
  getExportOpts, setExportOpts, getSchoolLogo, readSchoolLogo, clearSchoolLogo,
  dataUrlBytes, planfolioLogoBytes, planfolioLogoSrc,
} from '../services/exportOptions.js';
import { printDocument } from '../services/print.js';
import { APP } from '../config.js';

let job = null; // { kind: 'docx'|'pdf', view: () => { text, meta, what }, fileName: () => string, download }

function showLogo() {
  const logo = getSchoolLogo();
  const img = $('#expLogoPrev');
  img.classList.toggle('hidden', !logo);
  if (logo) img.src = logo.src; else img.removeAttribute('src');
  $('#expLogoRemove').classList.toggle('hidden', !logo);
  $('#expLogoBtn').firstChild.textContent = logo ? 'Replace logo' : 'Add logo';
}

/** Open the dialog for one export. */
export function openExport(kind, { view, fileName, download }) {
  job = { kind, view, fileName, download };
  const o = getExportOpts();
  $('#expPaper').value = o.paper;
  $('#expOrient').value = o.orientation;
  $('#expSchool').value = o.schoolName;
  $('#expPf').checked = o.planfolioLogo;
  showLogo();
  $('#expTitle').textContent = kind === 'docx' ? 'Download Word file' : 'Print or save as PDF';
  $('#expGo').textContent = kind === 'docx' ? 'Download' : 'Open print dialog';
  $('#expWhat').textContent = view().what;
  $('#expNote').textContent = kind === 'pdf'
    ? 'In the print dialog, choose Save as PDF as the destination. These settings are kept in this browser.'
    : 'Opens in Word, Google Docs, Pages or LibreOffice. These settings are kept in this browser.';
  $('#exportDlg').showModal();
}

function saveForm() {
  return setExportOpts({
    paper: $('#expPaper').value,
    orientation: $('#expOrient').value,
    schoolName: $('#expSchool').value.trim(),
    planfolioLogo: $('#expPf').checked,
  });
}

async function run() {
  const o = saveForm();
  const { kind, view, fileName, download } = job;
  const v = view();
  const school = getSchoolLogo();
  $('#exportDlg').close();
  if (kind === 'docx') {
    const go = $('#expGo');
    go.disabled = true;
    try {
      const { makeDocx } = await import('../services/docx.js');
      const planfolioLogo = o.planfolioLogo ? await planfolioLogoBytes().catch(() => null) : null;
      const blob = await makeDocx(v.text, v.meta, {
        paper: o.paper,
        orientation: o.orientation,
        schoolName: o.schoolName,
        schoolLogo: school ? { data: dataUrlBytes(school.src), w: school.w, h: school.h } : null,
        planfolioLogo,
      });
      download(blob, `${fileName()}.docx`);
      toast(o.planfolioLogo && !planfolioLogo ? `Word file downloaded, without the ${APP.name} logo, which did not load.` : 'Word file downloaded.');
    } catch (e) {
      toast('The Word file could not be made. Try Copy instead.');
      console.error(e);
    } finally { go.disabled = false; }
  } else {
    await printDocument(v.text, v.meta, {
      paper: o.paper,
      orientation: o.orientation,
      schoolName: o.schoolName,
      schoolLogoSrc: school?.src,
      planfolioLogoSrc: o.planfolioLogo ? planfolioLogoSrc() : null,
    });
  }
}

export function initExportDialog() {
  const d = $('#exportDlg');
  $('#expClose').addEventListener('click', () => d.close());
  $('#expCancel').addEventListener('click', () => d.close());
  $('#expForm').addEventListener('submit', (e) => { e.preventDefault(); run(); });
  $('#expLogo').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      await readSchoolLogo(f);
      showLogo();
      toast('School logo added. It stays in this browser.');
    } catch (err) {
      const why = { type: 'Use a PNG or JPG image.', size: 'That image is over 2 MB. Use a smaller one.', storage: 'This browser could not store the logo.' }[err.message];
      toast(why || 'That image could not be read. Try a PNG or JPG.');
    }
  });
  $('#expLogoRemove').addEventListener('click', () => {
    clearSchoolLogo();
    showLogo();
    $('#expLogoBtn').querySelector('input').focus();
    toast('School logo removed.');
  });
}
