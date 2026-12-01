import { env } from '../../config/env.js';
import { AIProvider } from './aiProvider.js';
import { GeminiProvider } from './geminiProvider.js';
import { GroqProvider } from './groqProvider.js';

export function getPrimaryAIProvider(): AIProvider {
  if (env.AI_PROVIDER === 'groq') {
    return new GroqProvider();
  }
  return new GeminiProvider();
}

export function getFallbackAIProvider(): AIProvider | null {
  if (env.AI_PROVIDER === 'gemini' && env.GROQ_API_KEY) {
    return new GroqProvider();
  }
  if (env.AI_PROVIDER === 'groq' && env.GEMINI_API_KEY) {
    return new GeminiProvider();
  }
  return null;
}
