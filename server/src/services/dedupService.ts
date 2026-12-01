import { ArticleCategory } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { createTopicFingerprint } from '../utils/crypto.js';

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'how',
  'why',
  'what',
  'when',
  'where',
  'does',
  'do',
  'is',
  'are',
  'in',
  'on',
  'of',
  'to',
  'for',
  'and',
  'or',
  'with',
  'works',
  'work',
  'understanding',
  'explained',
]);

export function normalizeTopic(topic: string): string {
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSignificantTokens(topic: string): Set<string> {
  const normalized = normalizeTopic(topic);
  const tokens = normalized.split(' ').filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;

  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DedupCheckResult {
  isDuplicate: boolean;
  reason?: string;
  matchedTopic?: string;
  similarityScore: number;
}

export interface TopicCandidate {
  title: string;
  category: ArticleCategory;
  tags: string[];
}

export interface HistoryRecord {
  normalizedTopic: string;
  originalTopic: string;
  category: ArticleCategory;
  topicFingerprint: string;
  tags: string[];
}

/**
 * Pure, testable layered deduplication check.
 * Allows related topics at different levels of detail (e.g. "How TCP works" vs
 * "How TCP congestion control works"), while rejecting exact or substantially repetitive topics.
 */
export function evaluateTopicAgainstHistory(
  candidate: TopicCandidate,
  history: HistoryRecord[]
): DedupCheckResult {
  const normalized = normalizeTopic(candidate.title);
  const fingerprint = createTopicFingerprint(normalized);
  const candidateTokens = extractSignificantTokens(candidate.title);

  let maxScore = 0;
  let maxMatchedTopic: string | undefined;

  for (const item of history) {
    // Layer 1: Exact normalized topic or fingerprint match
    if (item.topicFingerprint === fingerprint || item.normalizedTopic === normalized) {
      return {
        isDuplicate: true,
        reason: `Exact topic match with previously published "${item.originalTopic}".`,
        matchedTopic: item.originalTopic,
        similarityScore: 1,
      };
    }

    // Layer 2: Significant token + tag overlap within same category
    if (item.category === candidate.category) {
      const existingTokens = extractSignificantTokens(item.originalTopic);
      const titleSim = jaccardSimilarity(candidateTokens, existingTokens);

      const candidateTags = new Set(candidate.tags.map((t) => t.toLowerCase()));
      const existingTags = new Set(item.tags.map((t) => t.toLowerCase()));
      const tagSim = jaccardSimilarity(candidateTags, existingTags);

      const combinedScore = titleSim * 0.75 + tagSim * 0.25;
      if (combinedScore > maxScore) {
        maxScore = combinedScore;
        maxMatchedTopic = item.originalTopic;
      }

      // High threshold (0.78) so specialized subtopics like
      // "How TCP congestion control works" vs "How TCP works" (tokens: {tcp} vs {tcp, congestion, control})
      // are allowed (titleSim = 0.33), while near-paraphrases are rejected.
      if (titleSim >= 0.8 || combinedScore >= 0.78) {
        return {
          isDuplicate: true,
          reason: `Substantially similar to "${item.originalTopic}" (similarity ${(combinedScore * 100).toFixed(0)}%).`,
          matchedTopic: item.originalTopic,
          similarityScore: combinedScore,
        };
      }
    }
  }

  return {
    isDuplicate: false,
    matchedTopic: maxMatchedTopic,
    similarityScore: maxScore,
  };
}

export const dedupService = {
  async checkTopic(candidate: TopicCandidate): Promise<DedupCheckResult> {
    const history = await prisma.topicHistory.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 500,
      select: {
        normalizedTopic: true,
        originalTopic: true,
        category: true,
        topicFingerprint: true,
        tags: true,
      },
    });

    return evaluateTopicAgainstHistory(candidate, history);
  },

  async getRecentTopicsSummary(limit = 50): Promise<string[]> {
    const history = await prisma.topicHistory.findMany({
      orderBy: { publishedAt: 'desc' },
      take: limit,
      select: { originalTopic: true, category: true },
    });
    return history.map((h) => `[${h.category}] ${h.originalTopic}`);
  },
};
