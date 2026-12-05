import { describe, it, expect } from 'vitest';
import { generate, listModels, friendly } from '../../src/services/gemini.js';

const KEY = 'AIzaSyTESTKEY_0123456789abcdefghijklmnop';

function fakeFetch(responses) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    const r = responses.shift();
    return { ok: r.status === 200, status: r.status, json: async () => r.body };
  };
  fn.calls = calls;
  return fn;
}

describe('gemini client', () => {
  it('sends the key only in the x-goog-api-key header, to the native endpoint', async () => {
    const f = fakeFetch([{ status: 200, body: { candidates: [{ content: { parts: [{ text: '## Draft' }] } }] } }]);
    const out = await generate({ model: 'gemini-3.5-flash', system: 's', user: 'u', key: KEY, fetchImpl: f });
    expect(out.text).toBe('## Draft');
    const { url, init } = f.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent');
    expect(url).not.toContain(KEY);
    expect(init.headers['x-goog-api-key']).toBe(KEY);
    expect(init.body).not.toContain(KEY);
    expect(init.credentials).toBe('omit');
  });
  it('lists only Gemini models that support generateContent', async () => {
    const f = fakeFetch([{ status: 200, body: { models: [
      { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
      { name: 'models/gemini-embedding-2', supportedGenerationMethods: ['embedContent'] },
      { name: 'models/imagen-5', supportedGenerationMethods: ['predict'] },
      { name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent'] },
    ] } }]);
    expect(await listModels({ key: KEY, fetchImpl: f })).toEqual(['gemini-3.5-flash', 'gemini-3.1-flash-lite']);
  });
  it('gives plain error messages', () => {
    expect(friendly(400, 'API key not valid').kind).toBe('key');
    expect(friendly(403).message).toMatch(/Key not accepted/);
    expect(friendly(429).message).toMatch(/2 pm Dhaka time/);
    expect(friendly(404).message).toMatch(/Model not available/);
  });
  it('reports an unreachable network plainly', async () => {
    const f = async () => { throw new TypeError('Failed to fetch'); };
    await expect(generate({ model: 'm', system: 's', user: 'u', key: KEY, fetchImpl: f })).rejects.toThrow(/Can't reach Google/);
  });
});
