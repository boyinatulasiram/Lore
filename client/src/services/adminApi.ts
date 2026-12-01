import { ApiClientError, ApiFailure, ApiSuccess } from './api';
import { ArticleCategory, StructuredArticleContent, ArticleSource } from '../types/lore';

export interface AdminUserDto {
  id: string;
  username: string;
}

export interface AdminArticleDto {
  id: string;
  slug: string;
  title: string;
  category: ArticleCategory;
  summary: string;
  content: StructuredArticleContent;
  difficulty: string;
  estimatedReadingMinutes: number;
  tags: string[];
  sources: ArticleSource[];
  status: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'REJECTED';
  rejectionReason: string | null;
}

export interface AdminEditionDto {
  id: string;
  editionDate: string;
  editionNumber: number;
  status: 'GENERATING' | 'IN_REVIEW' | 'READY' | 'PUBLISHED' | 'FAILED';
  publishedAt: string | null;
  articles: Array<{
    displayOrder: number;
    category: ArticleCategory;
    article: AdminArticleDto;
  }>;
}

export interface GenerationJobDto {
  id: string;
  editionDate: string;
  jobType: string;
  status: string;
  attemptCount: number;
  aiProvider: string | null;
  modelId: string | null;
  lastError: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

async function adminRequest<T>(url: string, options?: RequestInit): Promise<ApiSuccess<T>> {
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

export const adminApi = {
  me() {
    return adminRequest<{ admin: AdminUserDto }>('/api/v1/admin/me');
  },
  login(username: string, password: string) {
    return adminRequest<{ admin: AdminUserDto }>('/api/v1/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  logout() {
    return adminRequest<{ loggedOut: boolean }>('/api/v1/admin/logout', {
      method: 'POST',
    });
  },
  listEditions() {
    return adminRequest<AdminEditionDto[]>('/api/v1/admin/editions');
  },
  getEdition(id: string) {
    return adminRequest<AdminEditionDto>(`/api/v1/admin/editions/${encodeURIComponent(id)}`);
  },
  updateArticle(id: string, data: Partial<AdminArticleDto>) {
    return adminRequest<AdminArticleDto>(`/api/v1/admin/articles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  approveArticle(id: string) {
    return adminRequest<AdminArticleDto>(
      `/api/v1/admin/articles/${encodeURIComponent(id)}/approve`,
      { method: 'POST' }
    );
  },
  rejectArticle(id: string, reason: string) {
    return adminRequest<AdminArticleDto>(
      `/api/v1/admin/articles/${encodeURIComponent(id)}/reject`,
      { method: 'POST', body: JSON.stringify({ reason }) }
    );
  },
  publishEdition(id: string) {
    return adminRequest<AdminEditionDto>(
      `/api/v1/admin/editions/${encodeURIComponent(id)}/publish`,
      { method: 'POST' }
    );
  },
  listGenerationJobs() {
    return adminRequest<GenerationJobDto[]>('/api/v1/admin/generation-jobs');
  },
  triggerGeneration(editionDate: string) {
    return adminRequest<GenerationJobDto>('/api/v1/admin/generation-jobs', {
      method: 'POST',
      body: JSON.stringify({ editionDate }),
    });
  },
  retryGeneration(jobId: string) {
    return adminRequest<GenerationJobDto>(
      `/api/v1/admin/generation-jobs/${encodeURIComponent(jobId)}/retry`,
      { method: 'POST' }
    );
  },
};
