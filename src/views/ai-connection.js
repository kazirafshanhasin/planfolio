import { $, $$, el } from '../lib/dom.js';
import { S, prefs, emit } from '../state.js';
import { GEMINI } from '../config.js';
import { getKey, saveKey, removeKey, keyPlace } from '../services/keyStore.js';
import { listModels } from '../services/gemini.js';

function fillModels() {
  const list = [...new Set([...(S.models || []), S.model])];
  $('#modelSel').replaceChildren(...list.map((m) => {
    const o = el('option', m === GEMINI.lightModel ? `${m}, lighter, higher free limits` : m);
    o.value = m;
    return o;
  }));
  $('#modelSel').value = S.model;
}

export function keyUI() {
  const k = getKey();
  $('#aiChip').classList.toggle('on', !!k);
  $('#aiChip span').textContent = k ? `Gemini · ${S.model}` : 'Demo mode';
  $('#keyCallout')?.classList.toggle('hidden', !!k);
  if (k && !$('#keyIn').value) $('#keyIn').placeholder = `Key saved: ••••${k.slice(-4)}`;
  const place = keyPlace();
  if (place) $$('input[name=keep]').forEach((r) => { r.checked = r.value === place; });
  fillModels();
}

export function initAiConnection() {
  fillModels();
  $('#aiChip').addEventListener('click', () => emit('go', 'connect-ai'));
  $('#keyShow').addEventListener('click', () => {
    const i = $('#keyIn');
    i.type = i.type === 'password' ? 'text' : 'password';
    $('#keyShow').textContent = i.type === 'password' ? 'Show' : 'Hide';
  });
  $('#modelSel').addEventListener('change', () => { S.model = $('#modelSel').value; prefs.set('pf-model', S.model); keyUI(); });
  $('#keySave').addEventListener('click', async () => {
    const v = $('#keyIn').value.trim() || getKey();
    const st = $('#keyStatus');
    if (!v) { st.className = 'status bad'; st.textContent = 'Paste your key first.'; return; }
    const place = $$('input[name=keep]').find((r) => r.checked)?.value === 'local' ? 'local' : 'session';
    saveKey(v, place);
    $('#keyIn').value = '';
    $('#keyIn').type = 'password';
    $('#keyShow').textContent = 'Show';
    keyUI();
    st.className = 'status';
    st.textContent = 'Testing the connection…';
    $('#keySave').disabled = true;
    try {
      const ms = await listModels();
      if (ms.length) {
        S.models = ms;
        prefs.set('pf-models', ms);
        if (!ms.includes(S.model)) S.model = ms.includes(GEMINI.defaultModel) ? GEMINI.defaultModel : ms.find((m) => /flash/.test(m)) || ms[0];
        prefs.set('pf-model', S.model);
      }
      st.className = 'status ok';
      st.textContent = `Connected. ${ms.length} Gemini models available; using ${S.model}.`;
      keyUI();
      emit('key');
    } catch (e) {
      st.className = 'status bad';
      st.textContent = e.message;
    } finally { $('#keySave').disabled = false; }
  });
  $('#keyRemove').addEventListener('click', () => {
    removeKey();
    $('#keyIn').value = '';
    $('#keyIn').placeholder = 'Paste your key';
    $('#keyStatus').className = 'status';
    $('#keyStatus').textContent = 'Key removed. Planfolio is in demo mode.';
    keyUI();
    emit('key');
  });
}
