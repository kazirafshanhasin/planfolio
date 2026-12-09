// Browser-to-Google Gemini calls with the teacher's own key, on the native endpoint.
// The key travels only in the x-goog-api-key header.
import { GEMINI } from '../config.js';
import { getKey } from './keyStore.js';

export class GeminiError extends Error {
  constructor(message, kind, status) { super(message); this.name = 'GeminiError'; this.kind = kind; this.status = status; }
}

/** Plain messages for the four things that go wrong. */
export function friendly(status, msg = '') {
  if (status === 400 && /api key|api_key|key not valid|invalid.*key/i.test(msg)) return new GeminiError('Key not accepted. Create a new key in Google AI Studio and paste it again. Standard keys stopped working in September 2026.', 'key', status);
  if (status === 401 || status === 403) return new GeminiError('Key not accepted. Create a new key in Google AI Studio and paste it again. Standard keys stopped working in September 2026.', 'key', status);
  if (status === 404) return new GeminiError('Model not available. Test the connection again and pick a model from the list.', 'model', status);
  if (status === 429) return new GeminiError(`Free limit reached on this key. It resets at 2 pm Dhaka time, or switch to ${GEMINI.lightModel}.`, /per ?day|daily/i.test(msg) ? 'limit-daily' : 'limit', status);
  return new GeminiError(`Gemini returned an error (${status}). Try again shortly.`, 'other', status);
}

async function call(path, { method = 'GET', body, signal, key = getKey(), fetchImpl = fetch } = {}) {
  if (!key) throw new GeminiError('Add your Gemini key in AI connection first.', 'nokey');
  let r;
  try {
    r = await fetchImpl(GEMINI.base + path, {
      method,
      signal,
      referrerPolicy: 'no-referrer',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new GeminiError("Can't reach Google. Check your connection or try another network.", 'network');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw friendly(r.status, j?.error?.message || '');
  return j;
}

/** Test connection: list Gemini models this key can use for generateContent. */
export async function listModels(opts = {}) {
  const out = [];
  let token = '';
  for (let page = 0; page < 5; page++) {
    const j = await call(`models?pageSize=200${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`, opts);
    for (const m of j.models || []) {
      const id = String(m.name || '').replace(/^models\//, '');
      if (/gemini/i.test(id) && (m.supportedGenerationMethods || []).includes('generateContent')) out.push(id);
    }
    token = j.nextPageToken;
    if (!token) break;
  }
  return out;
}

/** One generateContent request. Returns the draft text. */
export async function generate({ model, system, user, signal, ...opts }) {
  const j = await call(`models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    signal,
    ...opts,
    body: {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: GEMINI.temperature, maxOutputTokens: GEMINI.maxOutputTokens },
    },
  });
  const cand = (j.candidates || [])[0];
  const text = (cand?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) {
    if (j.promptFeedback?.blockReason) throw new GeminiError('Gemini declined this request. Rephrase the brief and try again.', 'blocked');
    throw new GeminiError('Gemini returned no draft. Try a smaller request.', 'empty');
  }
  return { text: stripFence(text), truncated: cand?.finishReason === 'MAX_TOKENS' };
}

/** Models sometimes wrap Markdown in a ```markdown fence. */
export function stripFence(t) {
  const m = String(t).match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/);
  return m ? m[1] : t;
}
