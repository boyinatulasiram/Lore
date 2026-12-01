import { ArticleSource } from '../types/content.js';

export interface SourceVerificationResult {
  url: string;
  validSyntax: boolean;
  reachable: boolean | null;
  statusCode?: number;
  error?: string;
}

export const researchService = {
  async verifySourceUrl(url: string): Promise<SourceVerificationResult> {
    let parsed: URL;
    try {
      parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return {
          url,
          validSyntax: false,
          reachable: false,
          error: 'Unsupported protocol',
        };
      }
    } catch {
      return {
        url,
        validSyntax: false,
        reachable: false,
        error: 'Malformed URL',
      };
    }

    try {
      const res = await fetch(parsed.toString(), {
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
        redirect: 'follow',
      });

      if (res.ok || res.status === 405) {
        return { url, validSyntax: true, reachable: true, statusCode: res.status };
      }

      return {
        url,
        validSyntax: true,
        reachable: false,
        statusCode: res.status,
        error: `HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        url,
        validSyntax: true,
        reachable: null, // Network unavailable or timeout
        error: err instanceof Error ? err.message : 'Request failed',
      };
    }
  },

  async verifySources(sources: ArticleSource[]): Promise<SourceVerificationResult[]> {
    return Promise.all(sources.map((s) => this.verifySourceUrl(s.url)));
  },
};
