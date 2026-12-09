import { geminiProvider, testConnection, PROVIDERS } from './index';

describe('gemini provider', () => {
  afterEach(() => vi.restoreAllMocks());
  it('sends the key as a header and parses text', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hello!' }] } }] }), { status: 200 }));
    const out = await geminiProvider.ask({ question: 'hi', summary: { a: 1 }, apiKey: 'k', model: 'gemini-2.5-flash' });
    expect(out).toBe('Hello!');
    const [url, init] = spy.mock.calls[0];
    expect(String(url)).toContain('gemini-2.5-flash:generateContent');
    expect(String(url)).not.toContain('k=');
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('k');
  });
  it('surfaces API errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ error: { message: 'API key not valid' } }), { status: 400 }));
    await expect(geminiProvider.ask({ question: 'hi', summary: {}, apiKey: 'bad', model: 'm' })).rejects.toThrow('API key not valid');
    expect(await testConnection('bad', 'm')).toEqual({ ok: false, message: 'API key not valid' });
  });
  it('rejects empty answers and missing keys', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ candidates: [] }), { status: 200 }));
    await expect(geminiProvider.ask({ question: 'hi', summary: {}, apiKey: 'k', model: 'm' })).rejects.toThrow(/empty/);
    expect((await testConnection('  ', 'm')).ok).toBe(false);
    expect(PROVIDERS.gemini.label).toBe('Google Gemini');
  });
});
