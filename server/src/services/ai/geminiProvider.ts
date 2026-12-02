import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { AIGenerationResult, AIProvider, AIProviderError } from './aiProvider.js';

export class GeminiProvider implements AIProvider {
  public readonly name = 'gemini' as const;
  public readonly modelId: string;
  private readonly apiKey: string;

  constructor(apiKey = env.GEMINI_API_KEY, modelId = env.GEMINI_MODEL) {
    this.apiKey = apiKey;
    this.modelId = modelId;
  }

  async generateStructuredContent(
    systemPrompt: string,
    userPrompt: string
  ): Promise<AIGenerationResult> {
    if (!this.apiKey) {
      throw new AIProviderError('gemini', 'PERMANENT', 'GEMINI_API_KEY is not configured.');
    }

    const ai = new GoogleGenAI({ apiKey: this.apiKey });

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);

      try {
        const response = await ai.models.generateContent({
          model: this.modelId,
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            temperature: 0.4,
            abortSignal: controller.signal,
          },
        });

        const rawText = response.text ?? '';
        if (!rawText) {
          throw new AIProviderError('gemini', 'TRANSIENT', 'Gemini returned an empty response.');
        }

        const usage = response.usageMetadata;
        return {
          rawText,
          provider: 'gemini',
          modelId: this.modelId,
          tokenUsage: usage
            ? {
                promptTokens: usage.promptTokenCount,
                completionTokens: usage.candidatesTokenCount,
                totalTokens: usage.totalTokenCount,
              }
            : undefined,
        };
      } finally {
        clearTimeout(timeout);
      }
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
        throw new AIProviderError('gemini', 'RATE_LIMIT', 'Gemini rate limit exceeded.');
      }
      if (msg.includes('401') || msg.includes('403') || msg.toLowerCase().includes('api key')) {
        throw new AIProviderError(
          'gemini',
          'PERMANENT',
          `Gemini API authentication/permission failed: ${msg}`
        );
      }
      throw new AIProviderError('gemini', 'TRANSIENT', `Gemini request failed: ${msg}`);
    }
  }

  async healthCheck(): Promise<{ ok: boolean; reason?: string }> {
    if (!this.apiKey) {
      return { ok: false, reason: 'GEMINI_API_KEY not set' };
    }
    return { ok: true };
  }
}
