import { ArticleCategory, ArticleDetail, ArticleSummary, EditionDto, TodayEditionResponse } from '../types/lore';

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    query?: string;
  };
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<ApiSuccess<T>> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  let body: ApiSuccess<T> | ApiFailure;
  try {
    body = (await res.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    throw new ApiClientError(res.status, 'INVALID_RESPONSE', 'Unexpected server response.');
  }

  if (!res.ok || !body.success) {
    const errBody = body as ApiFailure;
    throw new ApiClientError(
      res.status,
      errBody?.error?.code ?? 'REQUEST_FAILED',
      errBody?.error?.message ?? 'Request failed.'
    );
  }

  return body;
}

export const loreApi = {
  getTodaysEdition() {
    return request<TodayEditionResponse>('/api/v1/editions/today');
  },

  getEditionByDate(date: string) {
    return request<EditionDto>(`/api/v1/editions/${encodeURIComponent(date)}`);
  },

  listEditions(page = 1, limit = 10) {
    return request<EditionDto[]>(`/api/v1/editions?page=${page}&limit=${limit}`);
  },

  getArticleBySlug(slug: string) {
    return request<ArticleDetail>(`/api/v1/articles/${encodeURIComponent(slug)}`);
  },

  listArticles(params: { category?: ArticleCategory; page?: number; limit?: number }) {
    const searchParams = new URLSearchParams();
    if (params.category) searchParams.set('category', params.category);
    searchParams.set('page', String(params.page ?? 1));
    searchParams.set('limit', String(params.limit ?? 12));
    return request<ArticleSummary[]>(`/api/v1/articles?${searchParams.toString()}`);
  },

  searchArticles(params: { q: string; category?: ArticleCategory; page?: number; limit?: number }) {
    const searchParams = new URLSearchParams();
    searchParams.set('q', params.q);
    if (params.category) searchParams.set('category', params.category);
    searchParams.set('page', String(params.page ?? 1));
    searchParams.set('limit', String(params.limit ?? 12));
    return request<ArticleSummary[]>(`/api/v1/search?${searchParams.toString()}`);
  },
};
