import { ArticleCategory } from '@prisma/client';

export const ORDERED_CATEGORIES: ArticleCategory[] = [
  'BLUEPRINT',
  'CORE',
  'UNDER_SURFACE',
  'CURIOSITY',
  'DISPATCH',
  'RIDDLE',
];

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
