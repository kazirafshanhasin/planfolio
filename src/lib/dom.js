// Small DOM helpers. Text always goes in through textContent, never innerHTML.
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

export function el(tag, text, className) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (className) e.className = className;
  return e;
}

let toastTimer;
/** One-sentence status lines are captions: no trailing full stop. Longer messages keep their punctuation. */
export const caption = (m) => (/[.!?]\s/.test(String(m)) ? String(m) : String(m).replace(/\.$/, ''));

export function toast(message) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = caption(message);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4200);
}
