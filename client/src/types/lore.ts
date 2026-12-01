export type ArticleCategory =
  | 'BLUEPRINT'
  | 'CORE'
  | 'UNDER_SURFACE'
  | 'CURIOSITY'
  | 'DISPATCH'
  | 'RIDDLE';

export interface ArticleSource {
  title: string;
  url: string;
  publisher?: string;
  publishedDate?: string;
}

export interface RiddleOption {
  id: string;
  label: string;
}

export interface RiddleContent {
  promptMarkdown: string;
  codeSnippet?: {
    language: string;
    code: string;
  };
  options: RiddleOption[];
  correctOptionId: string;
  explanationMarkdown: string;
}

export interface StructuredArticleContent {
  introduction: string;
  bodyMarkdown: string;
  mermaidDiagram?: {
    title?: string;
    code: string;
  };
  keyTakeaways: string[];
  riddle?: RiddleContent;
}

export interface ArticleSummary {
  id: string;
  slug: string;
  title: string;
  category: ArticleCategory;
  displayOrder?: number;
  summary: string;
  difficulty: string;
  estimatedReadingMinutes: number;
  tags: string[];
  publishedAt?: string | null;
}

export interface ArticleDetail extends ArticleSummary {
  content: StructuredArticleContent;
  sources: ArticleSource[];
  editionContext: {
    editionNumber: number;
    editionDate: string;
    previousArticle: { slug: string; title: string; category: ArticleCategory } | null;
    nextArticle: { slug: string; title: string; category: ArticleCategory } | null;
  } | null;
}

export interface EditionDto {
  id: string;
  editionDate: string;
  editionNumber: number;
  status?: string;
  publishedAt: string | null;
  totalReadingMinutes: number;
  articles: ArticleSummary[];
}

export interface TodayEditionResponse {
  edition: EditionDto | null;
  isFallback: boolean;
  requestedDate: string;
}
