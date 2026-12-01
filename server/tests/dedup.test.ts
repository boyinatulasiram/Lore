import { describe, expect, it } from 'vitest';
import {
  evaluateTopicAgainstHistory,
  normalizeTopic,
} from '../src/services/dedupService.js';
import { createTopicFingerprint } from '../src/utils/crypto.js';

describe('Deduplication Service', () => {
  const history = [
    {
      normalizedTopic: normalizeTopic('How TCP works'),
      originalTopic: 'How TCP works',
      category: 'CORE' as const,
      topicFingerprint: createTopicFingerprint(normalizeTopic('How TCP works')),
      tags: ['networking', 'tcp', 'protocols'],
    },
    {
      normalizedTopic: normalizeTopic('How Distributed Caches Handle Hot Keys'),
      originalTopic: 'How Distributed Caches Handle Hot Keys',
      category: 'BLUEPRINT' as const,
      topicFingerprint: createTopicFingerprint(
        normalizeTopic('How Distributed Caches Handle Hot Keys')
      ),
      tags: ['caching', 'redis', 'system-design'],
    },
  ];

  it('rejects exact topic matches regardless of casing or punctuation', () => {
    const result = evaluateTopicAgainstHistory(
      {
        title: 'How TCP Works!',
        category: 'CORE',
        tags: ['networking'],
      },
      history
    );
    expect(result.isDuplicate).toBe(true);
    expect(result.similarityScore).toBe(1);
  });

  it('allows related topics that teach a genuinely different level of detail', () => {
    const result = evaluateTopicAgainstHistory(
      {
        title: 'How TCP congestion control works',
        category: 'CORE',
        tags: ['networking', 'congestion-control'],
      },
      history
    );
    expect(result.isDuplicate).toBe(false);
  });

  it('rejects near-duplicate paraphrases in the same category', () => {
    const result = evaluateTopicAgainstHistory(
      {
        title: 'How Distributed Caches Handle Hot Keys',
        category: 'BLUEPRINT',
        tags: ['caching', 'redis'],
      },
      history
    );
    expect(result.isDuplicate).toBe(true);
  });
});
