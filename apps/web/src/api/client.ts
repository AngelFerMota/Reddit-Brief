const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

// Types inline for frontend use
export interface Interest {
  id: number; subreddit: string; active: boolean;
  keywords: string; priority: number;
  createdAt: string; updatedAt: string;
}

export interface Post {
  id: number; externalId: string; subreddit: string;
  title: string; body: string | null; author: string | null;
  url: string; score: number; numComments: number;
  publishedAt: string; collectedAt: string;
  read: boolean; relevanceScore: number;
}

export interface PaginatedPosts {
  data: Post[]; total: number; page: number; limit: number;
}

export interface IngestionRun {
  id: number; startedAt: string; finishedAt: string | null;
  status: string; fetched: number; saved: number;
  skipped: number; errors: string;
}

export interface DigestItem {
  id: number; digestId: number; postId: number;
  title: string; subreddit: string; url: string;
  summary: string; relevanceScore: number;
}

export interface Digest {
  id: number; generatedAt: string; summary: string;
  maxItems: number; items: DigestItem[];
}

export const api = {
  interests: {
    list: () => request<Interest[]>('/interests'),
    create: (data: { subreddit: string; keywords?: string[]; priority?: number }) =>
      request<Interest>('/interests', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Partial<{ active: boolean; keywords: string[]; priority: number }>) =>
      request<Interest>(`/interests/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: number) => request<void>(`/interests/${id}`, { method: 'DELETE' }),
  },
  posts: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<PaginatedPosts>(`/posts${qs}`);
    },
    updateReadStatus: (id: number, read: boolean) =>
      request<Post>(`/posts/${id}/read-status`, { method: 'PATCH', body: JSON.stringify({ read }) }),
  },
  ingestion: {
    run: () => request<IngestionRun>('/ingestion-runs', { method: 'POST' }),
    list: () => request<IngestionRun[]>('/ingestion-runs'),
  },
  digests: {
    generate: () => request<Digest>('/digests', { method: 'POST' }),
    list: () => request<Digest[]>('/digests'),
    get: (id: number) => request<Digest>(`/digests/${id}`),
  },
};
