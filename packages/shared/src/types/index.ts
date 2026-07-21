// Interest (subreddit subscription)
export interface Interest {
  id: number;
  subreddit: string;
  active: boolean;
  keywords: string[];
  priority: number; // 1-5
  createdAt: string; // ISO UTC
  updatedAt: string; // ISO UTC
}

export interface CreateInterestDto {
  subreddit: string;
  keywords?: string[];
  priority?: number; // 1-5, default 3
}

export interface UpdateInterestDto {
  subreddit?: string;
  active?: boolean;
  keywords?: string[];
  priority?: number;
}

// Post
export interface Post {
  id: number;
  externalId: string;
  subreddit: string;
  title: string;
  body: string | null;
  author: string | null;
  url: string;
  score: number;
  numComments: number;
  publishedAt: string; // ISO UTC
  collectedAt: string; // ISO UTC
  read: boolean;
  relevanceScore: number;
}

export interface PostsQuery {
  subreddit?: string;
  read?: boolean;
  from?: string; // ISO date
  to?: string;   // ISO date
  orderBy?: 'relevance' | 'date' | 'score';
  page?: number;
  limit?: number;
}

export interface PaginatedPosts {
  data: Post[];
  total: number;
  page: number;
  limit: number;
}

// IngestionRun
export interface IngestionRun {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: 'running' | 'success' | 'partial' | 'failed';
  fetched: number;
  saved: number;
  skipped: number;
  errors: string[];
}

// Digest
export interface Digest {
  id: number;
  generatedAt: string;
  summary: string;
  maxItems: number;
  items: DigestItem[];
}

export interface DigestItem {
  id: number;
  digestId: number;
  postId: number;
  title: string;
  subreddit: string;
  url: string;
  summary: string;
  relevanceScore: number;
}

// Settings
export interface ApplicationSetting {
  key: string;
  value: string;
  description: string | null;
  updatedAt: string;
}

export interface UpdateSettingDto {
  value: string;
}

// Health
export interface HealthStatus {
  status: 'ok' | 'error';
  uptime: number;
  timestamp: string;
  database: 'ok' | 'error';
}
