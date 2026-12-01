import { env } from '../../config/env.js';
import { AIGenerationResult, AIProvider, AIProviderError } from './aiProvider.js';

export class GroqProvider implements AIProvider {
  public readonly name = 'groq' as const;
  public readonly modelId: string;
  private readonly apiKey: string;

  constructor(apiKey = env.GROQ_API_KEY, modelId = env.GROQ_MODEL) {
    this.apiKey = apiKey;
    this.modelId = modelId;
  }

  async generateStructuredContent(
    systemPrompt: string,
    userPrompt: string
  ): Promise<AIGenerationResult> {
    if (!this.apiKey) {
      throw new AIProviderError('groq', 'PERMANENT', 'GROQ_API_KEY is not configured.');
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(45000),
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.modelId,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (res.status === 429) {
      throw new AIProviderError('groq', 'RATE_LIMIT', 'Groq rate limit exceeded.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new AIProviderError('groq', 'PERMANENT', 'Groq API authentication failed.');
    }
    if (!res.ok) {
      throw new AIProviderError('groq', 'TRANSIENT', `Groq API returned HTTP ${res.status}.`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    const rawText = json.choices?.[0]?.message?.content ?? '';
    if (!rawText) {
      throw new AIProviderError('groq', 'TRANSIENT', 'Groq returned an empty response.');
    }

    return {
      rawText,
      provider: 'groq',
      modelId: this.modelId,
      tokenUsage: json.usage
        ? {
            promptTokens: json.usage.prompt_tokens,
            completionTokens: json.usage.completion_tokens,
            totalTokens: json.usage.total_tokens,
          }
        : undefined,
    };
  }

  async healthCheck(): Promise<{ ok: boolean; reason?: string }> {
    if (!this.apiKey) {
      return { ok: false, reason: 'GROQ_API_KEY not set' };
    }
    return { ok: true };
  }
}
