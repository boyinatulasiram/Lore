import { describe, expect, it } from 'vitest';
import { ArticleCategory, ArticleStatus } from '@prisma/client';
import { validateEditionReadiness } from '../src/services/publishingService.js';
import { ORDERED_CATEGORIES } from '../src/types/content.js';

function makeSixArticles(overrides?: Partial<Record<number, { status?: ArticleStatus; category?: ArticleCategory; id?: string }>>) {
  return ORDERED_CATEGORIES.map((category, idx) => ({
    category: overrides?.[idx]?.category ?? category,
    article: {
      id: overrides?.[idx]?.id ?? `art-${idx}`,
      status: overrides?.[idx]?.status ?? ArticleStatus.APPROVED,
      title: `Article ${idx}`,
    },
  }));
}

describe('Publishing Readiness Validation', () => {
  it('passes when all 6 distinct categories are APPROVED', () => {
    const result = validateEditionReadiness(makeSixArticles());
    expect(result.valid).toBe(true);
  });

  it('fails when an edition has fewer than 6 articles', () => {
    const result = validateEditionReadiness(makeSixArticles().slice(0, 5));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('exactly 6');
  });

  it('fails when any article is not APPROVED', () => {
    const result = validateEditionReadiness(
      makeSixArticles({ 3: { status: ArticleStatus.IN_REVIEW } })
    );
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('IN_REVIEW');
  });

  it('fails when two articles share the same category', () => {
    const result = validateEditionReadiness(
      makeSixArticles({ 1: { category: ArticleCategory.BLUEPRINT } })
    );
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('Duplicate category');
  });

  it('fails when the same article is assigned twice', () => {
    const result = validateEditionReadiness(
      makeSixArticles({ 1: { id: 'art-0' } })
    );
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('assigned twice');
  });
});
