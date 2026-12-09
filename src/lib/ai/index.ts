/**
 * Optional "bring your own key" LLM support. Off by default. Keys live only in the
 * user's browser storage and are sent directly from the browser to the provider.
 */
export interface AskInput {
  question: string;
  /** Compact JSON stats summary (see summarizeForLLM). */
  summary: unknown;
  apiKey: string;
  model: string;
  signal?: AbortSignal;
}

export interface AIProvider {
  id: 'gemini';
  label: string;
  models: { id: string; label: string }[];
  ask(input: AskInput): Promise<string>;
}

export const SYSTEM_PROMPT = `You are Sprig, a warm, encouraging habit coach inside a habit-tracking app.
Answer the user's question using ONLY the JSON stats provided. Be concise (max ~120 words),
specific (cite numbers), kind and never shaming. Frame missed days as fresh starts.
Use short paragraphs or bullet points. If the data can't answer the question, say so briefly.`;

export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (fast, recommended)' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (fastest)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (most capable)' },
];

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
}

export const geminiProvider: AIProvider = {
  id: 'gemini',
  label: 'Google Gemini',
  models: GEMINI_MODELS,
  async ask({ question, summary, apiKey, model, signal }) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: `Stats JSON:\n${JSON.stringify(summary)}\n\nQuestion: ${question}` }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 400 },
      }),
    });
    const json = (await res.json().catch(() => ({}))) as GeminiResponse;
    if (!res.ok) throw new Error(json.error?.message ?? `Gemini request failed (${res.status})`);
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
    if (!text) throw new Error('Gemini returned an empty answer.');
    return text;
  },
};

export const PROVIDERS: Record<AIProvider['id'], AIProvider> = { gemini: geminiProvider };

export async function testConnection(apiKey: string, model: string, provider: AIProvider = geminiProvider): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) return { ok: false, message: 'Paste an API key first.' };
  try {
    await provider.ask({ question: 'Reply with the single word: ready', summary: {}, apiKey, model });
    return { ok: true, message: `Connected to ${provider.label}.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Connection failed.' };
  }
}
