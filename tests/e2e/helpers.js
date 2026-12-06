// Gemini is always mocked in end-to-end tests: requests to Google are answered here and never leave the machine.
export const TEST_KEY = 'AIzaSyTEST_KEY_e2e_0000000000000000000';

/**
 * Pretend the teacher has saved a key, and answer Gemini calls.
 * reply(body) returns the Markdown draft for a generateContent request.
 */
export async function withGemini(page, reply, { ackPrivacy = true } = {}) {
  const calls = [];
  await page.addInitScript(({ key, ack }) => {
    if (!sessionStorage.getItem('pf-gemini-key')) sessionStorage.setItem('pf-gemini-key', key);
    if (ack) localStorage.setItem('pf-privacy-ack', 'true');
  }, { key: TEST_KEY, ack: ackPrivacy });
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const body = req.postDataJSON?.() || null;
    calls.push({ url, headers: req.headers(), body });
    if (req.method() === 'GET' && /\/models\?/.test(url)) {
      return route.fulfill({ json: { models: [
        { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/text-embedding-9', supportedGenerationMethods: ['embedContent'] },
      ] } });
    }
    const text = await reply(body, url);
    if (text && typeof text === 'object' && text.status) return route.fulfill({ status: text.status, json: { error: { message: text.message || '' } } });
    return route.fulfill({ json: { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] } });
  });
  return calls;
}

export const userText = (body) => body.contents[0].parts[0].text;
export const systemText = (body) => body.systemInstruction.parts[0].text;
