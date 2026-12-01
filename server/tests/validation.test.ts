import { describe, expect, it } from 'vitest';
import {
  extractJsonFromText,
  validateGeneratedArticle,
} from '../src/validators/articleSchema.js';

describe('Article Schema & AI Response Validation', () => {
  it('extracts JSON wrapped in markdown code fences', () => {
    const raw = '```json\n{"title": "Test", "ok": true}\n```';
    expect(extractJsonFromText(raw)).toEqual({ title: 'Test', ok: true });
  });

  it('throws on invalid JSON', () => {
    expect(() => extractJsonFromText('not json at all')).toThrow();
  });

  it('validates a complete DISPATCH article with dated sources', () => {
    const result = validateGeneratedArticle(
      {
        title: 'Linux Kernel 6.12 Mainlines Real-Time Support',
        slug: 'linux-kernel-6-12-rt',
        category: 'DISPATCH',
        summary: 'After twenty years of development, PREEMPT_RT is now in mainline Linux.',
        difficulty: 'Beginner',
        estimatedReadingMinutes: 4,
        tags: ['linux', 'kernel'],
        sources: [
          {
            title: 'Linux 6.12 Release Notes',
            url: 'https://kernelnewbies.org/Linux_6.12',
            publisher: 'Kernel Newbies',
            publishedDate: '2024-11-17',
          },
        ],
        content: {
          introduction: 'Linux 6.12 brings real-time preemption to mainline.',
          bodyMarkdown: 'Detailed explanation of what happened and why it matters.',
          keyTakeaways: ['PREEMPT_RT merged', 'Lower latency for embedded systems'],
        },
      },
      'DISPATCH'
    );
    expect(result.valid).toBe(true);
  });

  it('rejects a DISPATCH article missing source publication dates', () => {
    const result = validateGeneratedArticle(
      {
        title: 'Linux Kernel 6.12 Mainlines Real-Time Support',
        slug: 'linux-kernel-6-12-rt',
        category: 'DISPATCH',
        summary: 'After twenty years of development, PREEMPT_RT is now in mainline Linux.',
        difficulty: 'Beginner',
        estimatedReadingMinutes: 4,
        tags: ['linux'],
        sources: [
          {
            title: 'Linux 6.12 Release Notes',
            url: 'https://kernelnewbies.org/Linux_6.12',
          },
        ],
        content: {
          introduction: 'Linux 6.12 brings real-time preemption to mainline.',
          bodyMarkdown: 'Detailed explanation.',
          keyTakeaways: ['Takeaway one', 'Takeaway two'],
        },
      },
      'DISPATCH'
    );
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.some((e) => e.includes('publication date'))).toBe(true);
    }
  });

  it('rejects a RIDDLE article missing the riddle payload', () => {
    const result = validateGeneratedArticle(
      {
        title: 'SQL Null Trap',
        slug: 'sql-null-trap',
        category: 'RIDDLE',
        summary: 'Predict the output of a NOT IN subquery with NULL.',
        difficulty: 'Intermediate',
        estimatedReadingMinutes: 3,
        tags: ['sql'],
        sources: [{ title: 'PostgreSQL Docs', url: 'https://www.postgresql.org/docs/' }],
        content: {
          introduction: 'A classic SQL three-valued logic puzzle.',
          bodyMarkdown: '',
          keyTakeaways: ['NULL propagates as UNKNOWN', 'Prefer NOT EXISTS'],
        },
      },
      'RIDDLE'
    );
    expect(result.valid).toBe(false);
  });
});
