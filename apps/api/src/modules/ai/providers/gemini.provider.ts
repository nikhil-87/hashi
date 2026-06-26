import type { AIProvider } from '../../../core/ports/ai-provider.port';
import type {
  AICompletionRequest,
  AICompletionResult,
} from '../../../core/ports/ai.types';

/**
 * Gemini adapter. Uses the REST API directly (no SDK lock-in) so the only
 * coupling to Google lives in this single file. Business logic depends on the
 * AIProvider port, never on this class.
 */
export class GeminiProvider implements AIProvider {
  readonly name = 'gemini';

  constructor(
    private readonly apiKey: string,
    private readonly model = 'gemini-2.0-flash',
  ) {}

  async complete(request: AICompletionRequest): Promise<AICompletionResult> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const body = {
      systemInstruction: request.system
        ? { parts: [{ text: request.system }] }
        : undefined,
      contents: [{ role: 'user', parts: [{ text: request.prompt }] }],
      generationConfig: {
        temperature: request.temperature ?? 0.7,
        maxOutputTokens: request.maxTokens ?? 1024,
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Gemini request failed: ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';

    if (!text) throw new Error('Gemini returned empty response');

    return { text, provider: this.name, isFallback: false };
  }

  async isHealthy(): Promise<boolean> {
    return Boolean(this.apiKey);
  }
}
