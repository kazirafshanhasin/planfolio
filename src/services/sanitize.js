// Everything that comes from Gemini, a paste or an upload is untrusted.
// The Markdown renderer only ever creates text nodes, so stored text is never parsed as HTML.
// On top of that: control characters are removed, HTML tags in AI output are stripped,
// and pasted HTML is reduced to plain text with DOMPurify.
import DOMPurify from 'dompurify';

// Control characters (except tab and newline) and bidirectional overrides can hide text.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;

export function cleanText(s, max = 200000) {
  return String(s ?? '').replace(/\r\n?/g, '\n').replace(CONTROL, '').slice(0, max);
}

// Only real-looking tags: a known name followed by a space, "/" or ">". "$a<b$" in maths is left alone.
const TAGS = 'script|style|iframe|frame|object|embed|img|svg|math|a|div|span|p|br|hr|table|thead|tbody|tr|td|th|b|i|u|em|strong|html|body|head|link|meta|form|input|button|textarea|select|option|base|template|video|audio|source';
const BLOCK_DANGER = new RegExp(`<(script|style|iframe|template)(\\s[^<>]*)?>[\\s\\S]*?</\\1\\s*>`, 'gi');
const ANY_TAG = new RegExp(`</?(?:${TAGS})(?:\\s[^<>]*)?/?>`, 'gi');

/** AI output: Markdown text with control characters and HTML tags removed. */
export function cleanMarkdown(s) {
  return cleanText(s).replace(BLOCK_DANGER, '').replace(ANY_TAG, '');
}

/** Pasted HTML becomes plain text: every tag removed by DOMPurify, entities decoded without parsing markup. */
export function htmlToText(html) {
  const stripped = DOMPurify.sanitize(String(html ?? ''), { ALLOWED_TAGS: [], KEEP_CONTENT: true });
  const decoder = document.createElement('textarea'); // RCDATA: entities decode, tags never become elements
  decoder.innerHTML = stripped;
  return cleanText(decoder.value);
}
