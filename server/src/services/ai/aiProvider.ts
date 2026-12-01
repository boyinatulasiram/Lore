export interface TokenUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AIGenerationResult {
  rawText: string;
  provider: 'gemini' | 'groq';
  modelId: string;
  tokenUsage?: TokenUsage;
}

export interface AIProvider {
  readonly name: 'gemini' | 'groq';
  readonly modelId: string;
  generateStructuredContent(systemPrompt: string, userPrompt: string): Promise<AIGenerationResult>;
  healthCheck(): Promise<{ ok: boolean; reason?: string }>;
}

export type AIErrorKind = 'TRANSIENT' | 'RATE_LIMIT' | 'PERMANENT';

export class AIProviderError extends Error {
  public readonly kind: AIErrorKind;
  public readonly provider: string;

  constructor(provider: string, kind: AIErrorKind, message: string) {
    super(message);
    this.provider = provider;
    this.kind = kind;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (err instanceof AIProviderError && err.kind === 'PERMANENT') {
        throw err;
      }
      if (attempt === maxRetries) {
        break;
      }
      const jitter = Math.floor(Math.random() * 250);
      const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
