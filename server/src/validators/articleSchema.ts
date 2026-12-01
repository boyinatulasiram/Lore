import { ArticleCategory } from '@prisma/client';
import { z } from 'zod';

const sourceSchema = z.object({
  title: z.string().min(2),
  url: z
    .string()
    .url()
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
      message: 'Source URL must use http or https protocol.',
    }),
  publisher: z.string().optional(),
  publishedDate: z.string().optional(),
});

const riddleSchema = z
  .object({
    promptMarkdown: z.string().min(10),
    codeSnippet: z
      .object({
        language: z.string().min(1),
        code: z.string().min(1),
      })
      .optional(),
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
        })
      )
      .min(2)
      .max(6),
    correctOptionId: z.string().min(1),
    explanationMarkdown: z.string().min(20),
  })
  .refine((r) => r.options.some((o) => o.id === r.correctOptionId), {
    message: 'correctOptionId must match one of the provided options.',
  });

export const generatedArticleSchema = z.object({
  title: z.string().min(5).max(180),
  slug: z
    .string()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens.'),
  category: z.nativeEnum(ArticleCategory),
  summary: z.string().min(20).max(400),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  estimatedReadingMinutes: z.number().int().min(1).max(30),
  tags: z.array(z.string().min(1).max(40)).min(1).max(8),
  sources: z.array(sourceSchema).min(1),
  content: z.object({
    introduction: z.string().min(20),
    bodyMarkdown: z.string(),
    mermaidDiagram: z
      .object({
        title: z.string().optional(),
        code: z.string().min(10),
      })
      .optional(),
    keyTakeaways: z.array(z.string().min(5)).min(2).max(6),
    riddle: riddleSchema.optional(),
  }),
});

export type GeneratedArticlePayload = z.infer<typeof generatedArticleSchema>;

export function extractJsonFromText(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Attempt safe extraction from markdown code fences
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }
    throw new Error('AI response is not valid JSON.');
  }
}

export function normalizeRawArticlePayload(rawInput: unknown): unknown {
  if (typeof rawInput !== 'object' || rawInput === null || Array.isArray(rawInput)) {
    return rawInput;
  }
  const obj = { ...(rawInput as Record<string, unknown>) };

  if (typeof obj.slug === 'string') {
    obj.slug = obj.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  if (typeof obj.difficulty === 'string') {
    const d = obj.difficulty.trim().toLowerCase();
    if (d === 'beginner') obj.difficulty = 'Beginner';
    else if (d === 'intermediate') obj.difficulty = 'Intermediate';
    else if (d === 'advanced') obj.difficulty = 'Advanced';
  }

  if (typeof obj.content === 'object' && obj.content !== null && !Array.isArray(obj.content)) {
    const content = { ...(obj.content as Record<string, unknown>) };
    if (!content.keyTakeaways && Array.isArray(obj.keyTakeaways)) {
      content.keyTakeaways = obj.keyTakeaways;
    }
    obj.content = content;
  }

  return obj;
}

export function validateGeneratedArticle(
  rawInput: unknown,
  expectedCategory?: ArticleCategory
): { valid: true; data: GeneratedArticlePayload } | { valid: false; errors: string[] } {
  const normalized = normalizeRawArticlePayload(rawInput);
  const parsed = generatedArticleSchema.safeParse(normalized);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }

  const article = parsed.data;
  const errors: string[] = [];

  if (expectedCategory && article.category !== expectedCategory) {
    errors.push(`Expected category ${expectedCategory} but got ${article.category}.`);
  }

  // Category-specific quality rules
  if (article.category === 'BLUEPRINT') {
    const bodyLower = article.content.bodyMarkdown.toLowerCase();
    if (
      !bodyLower.includes('requirement') &&
      !bodyLower.includes('constraint') &&
      !bodyLower.includes('goal')
    ) {
      errors.push('BLUEPRINT article must discuss requirements.');
    }
    if (
      !bodyLower.includes('trade-off') &&
      !bodyLower.includes('tradeoff') &&
      !bodyLower.includes('trade off') &&
      !bodyLower.includes('pros and cons') &&
      !bodyLower.includes('compromise') &&
      !bodyLower.includes('alternative')
    ) {
      errors.push('BLUEPRINT article must discuss engineering trade-offs.');
    }
    if (
      !bodyLower.includes('bottleneck') &&
      !bodyLower.includes('failure') &&
      !bodyLower.includes('single point') &&
      !bodyLower.includes('overload')
    ) {
      errors.push('BLUEPRINT article must identify bottlenecks or failure scenarios.');
    }
    if (article.content.bodyMarkdown.length < 250) {
      errors.push('BLUEPRINT bodyMarkdown is too brief.');
    }
  }

  if (article.category === 'CORE') {
    if (article.content.bodyMarkdown.length < 200) {
      errors.push('CORE article must provide a thorough explanation and example.');
    }
  }

  if (article.category === 'DISPATCH') {
    const hasPublishedDate = article.sources.some((s) => Boolean(s.publishedDate));
    if (!hasPublishedDate) {
      errors.push('DISPATCH article must include at least one source with a publication date.');
    }
  }

  if (article.category === 'RIDDLE') {
    if (!article.content.riddle) {
      errors.push('RIDDLE article must include a structured riddle challenge.');
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: article };
}
